from sqlalchemy import Column, DateTime, Integer, String, Text

from app.models.base import BaseModel


class SystemMessage(BaseModel):
    __tablename__ = "system_messages"

    id = Column(Integer, primary_key=True)
    type = Column(String(20), nullable=False)
    message = Column(Text, nullable=False)
    end_date = Column(DateTime(timezone=True), nullable=True)
