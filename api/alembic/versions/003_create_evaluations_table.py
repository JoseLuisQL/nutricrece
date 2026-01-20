"""Create evaluations table.

Revision ID: 003
Revises: 002
Create Date: 2026-01-20

"""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "003"
down_revision: str | None = "002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Create evaluations table with diagnosis and risk_level enums."""
    # Create diagnosis enum type
    diagnosis = postgresql.ENUM(
        "positive",
        "negative",
        name="diagnosis",
    )
    diagnosis.create(op.get_bind())

    # Create risk_level enum type
    risk_level = postgresql.ENUM(
        "very_low",
        "low",
        "medium",
        "high",
        name="risk_level",
    )
    risk_level.create(op.get_bind())

    # Create evaluations table
    op.create_table(
        "evaluations",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "child_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("children.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
            index=True,
        ),
        sa.Column("image_path", sa.String(500), nullable=False),
        sa.Column(
            "diagnosis",
            postgresql.ENUM(
                "positive",
                "negative",
                name="diagnosis",
                create_type=False,
            ),
            nullable=False,
        ),
        sa.Column("probability", sa.Float(), nullable=False),
        sa.Column(
            "risk_level",
            postgresql.ENUM(
                "very_low",
                "low",
                "medium",
                "high",
                name="risk_level",
                create_type=False,
            ),
            nullable=False,
        ),
        sa.Column(
            "is_simulation", sa.Boolean(), nullable=False, server_default="false"
        ),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("evaluated_at", sa.DateTime(timezone=True), nullable=False),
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
        ),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    """Drop evaluations table and related enums."""
    op.drop_table("evaluations")

    # Drop enum types
    risk_level = postgresql.ENUM(name="risk_level")
    risk_level.drop(op.get_bind())

    diagnosis = postgresql.ENUM(name="diagnosis")
    diagnosis.drop(op.get_bind())
