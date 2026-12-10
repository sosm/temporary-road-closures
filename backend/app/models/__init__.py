"""
Models package initialization.
Import all models here to ensure they are registered with SQLAlchemy.
"""

# Import base first
from app.models.base import BaseModel

# Import all models to register them with SQLAlchemy
from app.models.user import User
from app.models.closure import Closure, ClosureType, ClosureStatus
from app.models.closure_vote import ClosureVote
from app.models.auth import AuthSession, AuthEvent, OAuthState
from app.models.system_message import SystemMessage

# Export models for easy importing
__all__ = [
    "BaseModel",
    "User",
    "Closure",
    "ClosureType",
    "ClosureStatus",
    "ClosureVote",
    "AuthSession",
    "AuthEvent",
    "OAuthState",
    "SystemMessage",
]
