"""Evaluation model and related enums."""

import enum
import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, Float, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin


class Diagnosis(str, enum.Enum):
    """Diagnosis result enumeration."""

    positive = "positive"
    negative = "negative"


class RiskLevel(str, enum.Enum):
    """Risk level enumeration."""

    very_low = "very_low"
    low = "low"
    medium = "medium"
    high = "high"


class Evaluation(TimestampMixin, Base):
    """Evaluation model for anemia detection results."""

    __tablename__ = "evaluations"

    child_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("children.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    image_path: Mapped[str] = mapped_column(
        String(500),
        nullable=False,
    )
    diagnosis: Mapped[Diagnosis] = mapped_column(
        Enum(Diagnosis, name="diagnosis"),
        nullable=False,
    )
    probability: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )
    risk_level: Mapped[RiskLevel] = mapped_column(
        Enum(RiskLevel, name="risk_level"),
        nullable=False,
    )
    is_simulation: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )
    notes: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
    evaluated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )
    deleted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    # Relationships
    child = relationship("Child", backref="evaluations")
    user = relationship("User", backref="evaluations")

    def __repr__(self) -> str:
        """Return string representation."""
        return f"<Evaluation {self.id} - {self.diagnosis.value}>"
