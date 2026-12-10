"""
Per-user confirmation (+1) / dispute (-1) votes on closures.
"""

from sqlalchemy import (
    CheckConstraint,
    Column,
    ForeignKey,
    Integer,
    SmallInteger,
    UniqueConstraint,
)

from app.models.base import BaseModel


class ClosureVote(BaseModel):
    """A single user's vote on a closure; at most one per (closure, user)."""

    __tablename__ = "closure_votes"
    __table_args__ = (
        UniqueConstraint("closure_id", "user_id", name="uq_closure_votes_closure_user"),
        CheckConstraint("value IN (-1, 1)", name="ck_closure_votes_value"),
    )

    id = Column(Integer, primary_key=True)
    closure_id = Column(
        Integer, ForeignKey("closures.id", ondelete="CASCADE"), nullable=False
    )
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    value = Column(SmallInteger, nullable=False, doc="+1 confirm, -1 dispute")
