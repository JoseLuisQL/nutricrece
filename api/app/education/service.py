"""Service helpers for educational content domain."""

from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..models.education_content import EducationContent


DEFAULT_EDUCATION_PAYLOAD = {
    "title": "Acerca del Metodo",
    "intro_text": "NutriCrece utiliza un enfoque preventivo no invasivo para apoyar la deteccion temprana de riesgo de anemia.",
    "what_is_study": "Es una evaluacion preventiva no invasiva que usa analisis de imagen para estimar riesgo.",
    "how_analysis_works": "El sistema procesa imagenes con un modelo de IA entrenado y devuelve una probabilidad de riesgo para apoyar decisiones de seguimiento.",
    "advantages_text": "No invasivo, rapido, orientado a prevencion y apoyo educativo para familias y profesionales.",
    "limitations_text": "No reemplaza examen clinico ni laboratorio. Debe usarse como apoyo y siempre validarse con personal de salud.",
    "is_active": True,
    "videos_enabled": True,
    "faq_enabled": True,
    "glossary_enabled": True,
    "sources_enabled": True,
}


async def get_education_content(db: AsyncSession) -> EducationContent | None:
    """Get the latest education content with all child sections preloaded."""
    result = await db.execute(
        select(EducationContent)
        .options(
            selectinload(EducationContent.videos),
            selectinload(EducationContent.faqs),
            selectinload(EducationContent.glossary_terms),
            selectinload(EducationContent.sources),
        )
        .order_by(EducationContent.updated_at.desc())
        .limit(1)
    )
    return result.scalar_one_or_none()


async def get_or_create_education_content(db: AsyncSession) -> EducationContent:
    """Get content or create default content if not exists."""
    content = await get_education_content(db)
    if content is not None:
        return content

    content = EducationContent(
        **DEFAULT_EDUCATION_PAYLOAD,
        published_at=datetime.now(UTC),
        version=1,
    )
    db.add(content)
    await db.commit()
    await db.refresh(content)

    return await get_education_content(db) or content


def increment_version(content: EducationContent) -> None:
    """Increase content version and update publication timestamp."""
    content.version += 1
    content.published_at = datetime.now(UTC)
