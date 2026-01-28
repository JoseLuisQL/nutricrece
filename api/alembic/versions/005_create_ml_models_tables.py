"""Create ML models tables for AI model management.

Revision ID: 005
Revises: 004
Create Date: 2026-01-28

"""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "005"
down_revision: str | None = "004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Create ml_models and ml_model_tests tables."""
    # Create ml_models table
    op.create_table(
        "ml_models",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("version", sa.String(50), nullable=False),
        # Model type and format
        sa.Column("model_type", sa.String(50), nullable=False),
        sa.Column("model_format", sa.String(20), nullable=False),
        # Model file
        sa.Column("file_path", sa.String(500), nullable=False),
        sa.Column("file_size", sa.BigInteger(), nullable=False),
        sa.Column("file_hash", sa.String(64), nullable=False),
        # Model configuration
        sa.Column("input_shape", postgresql.JSONB, nullable=False),
        sa.Column("labels", postgresql.JSONB, nullable=False),
        sa.Column("preprocessing", postgresql.JSONB, nullable=True),
        # Status and offline mode
        sa.Column("is_active", sa.Boolean(), default=False, nullable=False),
        sa.Column("offline_enabled", sa.Boolean(), default=False, nullable=False),
        # Model metrics from training
        sa.Column("accuracy", sa.Float(), nullable=True),
        sa.Column("precision_score", sa.Float(), nullable=True),
        sa.Column("recall", sa.Float(), nullable=True),
        sa.Column("f1_score", sa.Float(), nullable=True),
        sa.Column("training_date", sa.DateTime(timezone=True), nullable=True),
        # Testing results
        sa.Column("test_results", postgresql.JSONB, nullable=True),
        sa.Column("last_tested_at", sa.DateTime(timezone=True), nullable=True),
        # Metadata
        sa.Column(
            "created_by",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
            onupdate=sa.func.now(),
        ),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
    )

    # Create partial unique index: only one active model allowed
    op.create_index(
        "idx_ml_models_active_unique",
        "ml_models",
        ["is_active"],
        unique=True,
        postgresql_where=sa.text("is_active = TRUE AND deleted_at IS NULL"),
    )

    # Create index for quick lookup of active model
    op.create_index(
        "idx_ml_models_active",
        "ml_models",
        ["is_active"],
        postgresql_where=sa.text("deleted_at IS NULL"),
    )

    # Create ml_model_tests table
    op.create_table(
        "ml_model_tests",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "model_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("ml_models.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        # Test image
        sa.Column("test_image_path", sa.String(500), nullable=False),
        sa.Column("expected_label", sa.String(100), nullable=True),
        # Inference result
        sa.Column("predicted_label", sa.String(100), nullable=False),
        sa.Column("confidence", sa.Float(), nullable=False),
        sa.Column("all_predictions", postgresql.JSONB, nullable=False),
        sa.Column("inference_time_ms", sa.Integer(), nullable=True),
        # Metadata
        sa.Column(
            "tested_by",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )


def downgrade() -> None:
    """Drop ml_models and ml_model_tests tables."""
    op.drop_table("ml_model_tests")
    op.drop_index("idx_ml_models_active", table_name="ml_models")
    op.drop_index("idx_ml_models_active_unique", table_name="ml_models")
    op.drop_table("ml_models")
