"""Create education content management tables.

Revision ID: 007
Revises: 006
Create Date: 2026-02-06
"""

from typing import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "007"
down_revision: str | None = "006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Create education content tables."""
    op.create_table(
        "education_content",
        sa.Column("id", sa.UUID(), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("title", sa.String(length=180), nullable=False, server_default="Acerca del Metodo"),
        sa.Column("intro_text", sa.Text(), nullable=False),
        sa.Column("what_is_study", sa.Text(), nullable=False),
        sa.Column("how_analysis_works", sa.Text(), nullable=False),
        sa.Column("advantages_text", sa.Text(), nullable=False),
        sa.Column("limitations_text", sa.Text(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("videos_enabled", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("faq_enabled", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("glossary_enabled", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("sources_enabled", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("version", sa.Integer(), nullable=False, server_default=sa.text("1")),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_by", sa.UUID(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
    )

    op.create_table(
        "education_videos",
        sa.Column("id", sa.UUID(), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("content_id", sa.UUID(), sa.ForeignKey("education_content.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(length=180), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("external_url", sa.String(length=500), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
    )
    op.create_index("ix_education_videos_content_id", "education_videos", ["content_id"])

    op.create_table(
        "education_faqs",
        sa.Column("id", sa.UUID(), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("content_id", sa.UUID(), sa.ForeignKey("education_content.id", ondelete="CASCADE"), nullable=False),
        sa.Column("question", sa.String(length=280), nullable=False),
        sa.Column("answer", sa.Text(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
    )
    op.create_index("ix_education_faqs_content_id", "education_faqs", ["content_id"])

    op.create_table(
        "education_glossary_terms",
        sa.Column("id", sa.UUID(), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("content_id", sa.UUID(), sa.ForeignKey("education_content.id", ondelete="CASCADE"), nullable=False),
        sa.Column("term", sa.String(length=140), nullable=False),
        sa.Column("definition", sa.Text(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
    )
    op.create_index("ix_education_glossary_terms_content_id", "education_glossary_terms", ["content_id"])

    op.create_table(
        "education_sources",
        sa.Column("id", sa.UUID(), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("content_id", sa.UUID(), sa.ForeignKey("education_content.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(length=220), nullable=False),
        sa.Column("citation", sa.Text(), nullable=True),
        sa.Column("external_url", sa.String(length=500), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
    )
    op.create_index("ix_education_sources_content_id", "education_sources", ["content_id"])


def downgrade() -> None:
    """Drop education content tables."""
    op.drop_index("ix_education_sources_content_id", table_name="education_sources")
    op.drop_table("education_sources")

    op.drop_index("ix_education_glossary_terms_content_id", table_name="education_glossary_terms")
    op.drop_table("education_glossary_terms")

    op.drop_index("ix_education_faqs_content_id", table_name="education_faqs")
    op.drop_table("education_faqs")

    op.drop_index("ix_education_videos_content_id", table_name="education_videos")
    op.drop_table("education_videos")

    op.drop_table("education_content")
