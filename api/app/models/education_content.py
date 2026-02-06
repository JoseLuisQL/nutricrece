"""Education content models for dynamic educational information management."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin


class EducationContent(TimestampMixin, Base):
    """Root educational content entity with versioning and section toggles."""

    __tablename__ = "education_content"

    title: Mapped[str] = mapped_column(String(180), nullable=False, default="Acerca del Metodo")
    intro_text: Mapped[str] = mapped_column(Text, nullable=False)
    what_is_study: Mapped[str] = mapped_column(Text, nullable=False)
    how_analysis_works: Mapped[str] = mapped_column(Text, nullable=False)
    advantages_text: Mapped[str] = mapped_column(Text, nullable=False)
    limitations_text: Mapped[str] = mapped_column(Text, nullable=False)

    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    videos_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    faq_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    glossary_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    sources_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    published_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(UTC),
    )
    updated_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    videos: Mapped[list["EducationVideo"]] = relationship(
        "EducationVideo",
        back_populates="content",
        cascade="all, delete-orphan",
        order_by="EducationVideo.sort_order",
    )
    faqs: Mapped[list["EducationFaq"]] = relationship(
        "EducationFaq",
        back_populates="content",
        cascade="all, delete-orphan",
        order_by="EducationFaq.sort_order",
    )
    glossary_terms: Mapped[list["EducationGlossaryTerm"]] = relationship(
        "EducationGlossaryTerm",
        back_populates="content",
        cascade="all, delete-orphan",
        order_by="EducationGlossaryTerm.sort_order",
    )
    sources: Mapped[list["EducationSource"]] = relationship(
        "EducationSource",
        back_populates="content",
        cascade="all, delete-orphan",
        order_by="EducationSource.sort_order",
    )


class EducationVideo(TimestampMixin, Base):
    """Tutorial video configured by admin using external URLs."""

    __tablename__ = "education_videos"

    content_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("education_content.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    external_url: Mapped[str] = mapped_column(String(500), nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    content: Mapped[EducationContent] = relationship("EducationContent", back_populates="videos")


class EducationFaq(TimestampMixin, Base):
    """FAQ item configured by admin."""

    __tablename__ = "education_faqs"

    content_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("education_content.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    question: Mapped[str] = mapped_column(String(280), nullable=False)
    answer: Mapped[str] = mapped_column(Text, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    content: Mapped[EducationContent] = relationship("EducationContent", back_populates="faqs")


class EducationGlossaryTerm(TimestampMixin, Base):
    """Glossary term configured by admin."""

    __tablename__ = "education_glossary_terms"

    content_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("education_content.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    term: Mapped[str] = mapped_column(String(140), nullable=False)
    definition: Mapped[str] = mapped_column(Text, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    content: Mapped[EducationContent] = relationship("EducationContent", back_populates="glossary_terms")


class EducationSource(TimestampMixin, Base):
    """Scientific source link configured by admin."""

    __tablename__ = "education_sources"

    content_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("education_content.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(220), nullable=False)
    citation: Mapped[str | None] = mapped_column(Text, nullable=True)
    external_url: Mapped[str] = mapped_column(String(500), nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    content: Mapped[EducationContent] = relationship("EducationContent", back_populates="sources")
