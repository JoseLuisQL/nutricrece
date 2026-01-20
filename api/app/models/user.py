"""User model and UserRole enum."""

import enum
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin


class UserRole(str, enum.Enum):
    """User role enumeration."""

    parent = "parent"
    health_tech = "health_tech"
    nutritionist = "nutritionist"
    researcher = "researcher"
    admin = "admin"


class User(TimestampMixin, Base):
    """User model for authentication and authorization."""

    __tablename__ = "users"

    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
        index=True,
    )
    password_hash: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, name="user_role"),
        nullable=False,
        default=UserRole.parent,
    )
    first_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )
    last_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
    )
    consent_given: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )
    consent_date: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    last_login: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    deleted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    # Relationships
    audit_logs = relationship("AuditLog", back_populates="user")
    config_updates = relationship("SystemConfig", back_populates="updater")
    refresh_tokens = relationship("RefreshToken", back_populates="user")

    def __repr__(self) -> str:
        """Return string representation."""
        return f"<User {self.email}>"
