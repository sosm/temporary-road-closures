from datetime import datetime, timezone
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.api.deps import get_current_moderator
from app.core.database import get_db
from app.models.system_message import SystemMessage
from app.models.user import User

router = APIRouter()


class MessageInput(BaseModel):
    """Payload for creating or updating a system message."""

    type: Literal["info", "operational"] = Field(
        description="Message category: informational or operational."
    )
    message: str = Field(
        min_length=1, max_length=5000, description="Message text; cannot be blank."
    )
    end_date: Optional[datetime] = Field(
        default=None,
        description="Optional timezone-aware expiry time. Expired messages are hidden from public display.",
    )

    @field_validator("message")
    @classmethod
    def message_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Message cannot be blank")
        return value

    @field_validator("end_date")
    @classmethod
    def end_date_has_timezone(cls, value: Optional[datetime]) -> Optional[datetime]:
        if value is not None and value.utcoffset() is None:
            raise ValueError("End date must include a timezone")
        return value


class MessageResponse(BaseModel):
    """A system message returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Unique message identifier.")
    type: Literal["info", "operational"] = Field(description="Message category.")
    message: str = Field(description="Message text.")
    end_date: Optional[datetime] = Field(description="Optional expiry time.")
    created_at: datetime = Field(description="Time the message was created.")


@router.get(
    "",
    response_model=list[MessageResponse],
    summary="List active system messages",
    description="Returns messages that have no expiry time or have not yet expired.",
    response_description="Active messages, ordered newest first.",
)
def active_messages(response: Response, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    now = datetime.now(timezone.utc)
    return (
        db.query(SystemMessage)
        .filter(or_(SystemMessage.end_date.is_(None), SystemMessage.end_date > now))
        .order_by(SystemMessage.created_at.desc(), SystemMessage.id.desc())
        .all()
    )


@router.get(
    "/manage",
    response_model=list[MessageResponse],
    summary="List all system messages",
    description="Moderator-only endpoint. Includes expired messages.",
    response_description="All messages, ordered newest first.",
    responses={
        401: {"description": "Authentication required."},
        403: {"description": "Moderator privileges required."},
    },
)
def manage_messages(
    db: Session = Depends(get_db), moderator: User = Depends(get_current_moderator)
):
    return (
        db.query(SystemMessage)
        .order_by(SystemMessage.created_at.desc(), SystemMessage.id.desc())
        .all()
    )


@router.post(
    "",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a system message",
    description="Moderator-only endpoint.",
    response_description="The created message.",
    responses={
        401: {"description": "Authentication required."},
        403: {"description": "Moderator privileges required."},
    },
)
def create_message(
    data: MessageInput,
    db: Session = Depends(get_db),
    moderator: User = Depends(get_current_moderator),
):
    message = SystemMessage(**data.model_dump())
    db.add(message)
    db.commit()
    db.refresh(message)
    return message


def find_message(db: Session, message_id: int) -> SystemMessage:
    message = db.query(SystemMessage).filter(SystemMessage.id == message_id).first()
    if message is None:
        raise HTTPException(status_code=404, detail="Message not found")
    return message


@router.put(
    "/{message_id}",
    response_model=MessageResponse,
    summary="Update a system message",
    description="Moderator-only endpoint. Replaces the message fields.",
    response_description="The updated message.",
    responses={
        401: {"description": "Authentication required."},
        403: {"description": "Moderator privileges required."},
        404: {"description": "Message not found."},
    },
)
def update_message(
    message_id: int,
    data: MessageInput,
    db: Session = Depends(get_db),
    moderator: User = Depends(get_current_moderator),
):
    message = find_message(db, message_id)
    for key, value in data.model_dump().items():
        setattr(message, key, value)
    db.commit()
    db.refresh(message)
    return message


@router.delete(
    "/{message_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a system message",
    description="Moderator-only endpoint.",
    response_description="Message deleted.",
    responses={
        401: {"description": "Authentication required."},
        403: {"description": "Moderator privileges required."},
        404: {"description": "Message not found."},
    },
)
def delete_message(
    message_id: int,
    db: Session = Depends(get_db),
    moderator: User = Depends(get_current_moderator),
):
    message = find_message(db, message_id)
    db.delete(message)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
