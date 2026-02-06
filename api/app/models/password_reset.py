"""Password reset token model."""

import secrets
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin


def generate_reset_code() -> str:
    """Generate a 6-digit reset code."""
    return f"{secrets.randbelow(1000000):06d}"


class PasswordResetToken(TimestampMixin, Base):
    """Password reset token for recovery flow."""

    __tablename__ = "password_reset_tokens"

    user_id: Mapped[str] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    code: Mapped[str] = mapped_column(
        String(6),
        nullable=False,
        default=generate_reset_code,
    )
    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )
    used_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    # Relationships
    user = relationship("User", backref="password_reset_tokens")

    def is_valid(self) -> bool:
        """Check if the token is still valid (not expired and not used)."""
        from datetime import UTC
        
        if self.used_at is not None:
            return False
        
        now = datetime.now(UTC)
        expires = self.expires_at
        if expires.tzinfo is None:
            from datetime import timezone
            expires = expires.replace(tzinfo=timezone.utc)
        
        return now < expires

    def __repr__(self) -> str:
        """Return string representation."""
        return f"<PasswordResetToken user_id={self.user_id}>"
