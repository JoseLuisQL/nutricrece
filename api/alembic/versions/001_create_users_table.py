"""Create users table.

Revision ID: 001
Revises:
Create Date: 2026-01-20

"""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Create users table and user_role enum."""
    # Create user_role enum type
    user_role = postgresql.ENUM(
        "parent",
        "health_tech",
        "nutritionist",
        "researcher",
        "admin",
        name="user_role",
    )
    user_role.create(op.get_bind())

    # Create users table
    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("email", sa.String(255), nullable=False, unique=True, index=True),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column(
            "role",
            postgresql.ENUM(
                "parent",
                "health_tech",
                "nutritionist",
                "researcher",
                "admin",
                name="user_role",
                create_type=False,
            ),
            nullable=False,
            server_default="parent",
        ),
        sa.Column("first_name", sa.String(100), nullable=False),
        sa.Column("last_name", sa.String(100), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column(
            "consent_given", sa.Boolean(), nullable=False, server_default="false"
        ),
        sa.Column("consent_date", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_login", sa.DateTime(timezone=True), nullable=True),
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
    """Drop users table and user_role enum."""
    op.drop_table("users")

    # Drop enum type
    user_role = postgresql.ENUM(name="user_role")
    user_role.drop(op.get_bind())
