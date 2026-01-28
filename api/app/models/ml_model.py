"""ML Model SQLAlchemy models for AI model management."""

import uuid
from datetime import datetime
from enum import Enum
from typing import TYPE_CHECKING

from sqlalchemy import BigInteger, Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin

if TYPE_CHECKING:
    from .user import User


class ModelType(str, Enum):
    """Types of ML models supported."""

    CLASSIFICATION = "classification"
    DETECTION = "detection"
    SEGMENTATION = "segmentation"


class ModelFormat(str, Enum):
    """Supported ML model file formats."""

    ONNX = "onnx"
    TFLITE = "tflite"
    PYTORCH = "pytorch"
    TENSORFLOW = "tensorflow"
    COREML = "coreml"
    TORCHSCRIPT = "torchscript"


# File extensions for each format
MODEL_FORMAT_EXTENSIONS = {
    ModelFormat.ONNX: [".onnx"],
    ModelFormat.TFLITE: [".tflite"],
    ModelFormat.PYTORCH: [".pt", ".pth"],
    ModelFormat.TENSORFLOW: [".pb", ".h5"],
    ModelFormat.COREML: [".mlmodel", ".mlpackage"],
    ModelFormat.TORCHSCRIPT: [".pt"],
}


class MLModel(Base, TimestampMixin):
    """ML Model entity for storing AI model configurations."""

    __tablename__ = "ml_models"

    # Basic info
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    version: Mapped[str] = mapped_column(String(50), nullable=False)

    # Model type and format
    model_type: Mapped[str] = mapped_column(String(50), nullable=False)
    model_format: Mapped[str] = mapped_column(String(20), nullable=False)

    # Model file
    file_path: Mapped[str] = mapped_column(String(500), nullable=False)
    file_size: Mapped[int] = mapped_column(BigInteger, nullable=False)
    file_hash: Mapped[str] = mapped_column(String(64), nullable=False)

    # Model configuration
    input_shape: Mapped[dict] = mapped_column(JSONB, nullable=False)
    labels: Mapped[list] = mapped_column(JSONB, nullable=False)
    preprocessing: Mapped[dict | None] = mapped_column(JSONB, nullable=True)

    # Status and offline mode
    is_active: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    offline_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Model metrics from training
    accuracy: Mapped[float | None] = mapped_column(Float, nullable=True)
    precision_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    recall: Mapped[float | None] = mapped_column(Float, nullable=True)
    f1_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    training_date: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Testing results
    test_results: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    last_tested_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Metadata
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    deleted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Relationships
    creator: Mapped["User | None"] = relationship("User", foreign_keys=[created_by])
    tests: Mapped[list["MLModelTest"]] = relationship(
        "MLModelTest", back_populates="model", cascade="all, delete-orphan"
    )


class MLModelTest(Base):
    """ML Model Test entity for storing model test results."""

    __tablename__ = "ml_model_tests"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    # Model reference
    model_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("ml_models.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Test image
    test_image_path: Mapped[str] = mapped_column(String(500), nullable=False)
    expected_label: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Inference result
    predicted_label: Mapped[str] = mapped_column(String(100), nullable=False)
    confidence: Mapped[float] = mapped_column(Float, nullable=False)
    all_predictions: Mapped[list] = mapped_column(JSONB, nullable=False)
    inference_time_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)

    # Metadata
    tested_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default="now()",
    )

    # Relationships
    model: Mapped["MLModel"] = relationship("MLModel", back_populates="tests")
    tester: Mapped["User | None"] = relationship("User", foreign_keys=[tested_by])
