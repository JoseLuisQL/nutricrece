"""Router for educational content (public + admin management)."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models.education_content import (
    EducationFaq,
    EducationGlossaryTerm,
    EducationSource,
    EducationVideo,
)
from ..models.user import User
from ..shared.audit import log_action
from ..shared.security import require_admin
from .schemas import (
    EducationContentResponse,
    EducationFaqCreate,
    EducationFaqResponse,
    EducationFaqUpdate,
    EducationGlossaryCreate,
    EducationGlossaryResponse,
    EducationGlossaryUpdate,
    EducationMethodUpdateRequest,
    EducationPublicResponse,
    EducationSectionToggleRequest,
    EducationSimpleStatusResponse,
    EducationSourceCreate,
    EducationSourceResponse,
    EducationSourceUpdate,
    EducationVideoCreate,
    EducationVideoResponse,
    EducationVideoUpdate,
)
from .service import get_or_create_education_content, increment_version

router = APIRouter(tags=["education"])


def _build_public_response(content) -> EducationPublicResponse:
    return EducationPublicResponse(
        title=content.title,
        intro_text=content.intro_text,
        method_sections=[
            {"key": "what_is_study", "title": "Que es un estudio preventivo no invasivo", "content": content.what_is_study},
            {"key": "how_analysis_works", "title": "Como funciona el analisis", "content": content.how_analysis_works},
            {"key": "advantages", "title": "Ventajas", "content": content.advantages_text},
            {"key": "limitations", "title": "Limitaciones", "content": content.limitations_text},
        ],
        videos_enabled=content.videos_enabled,
        faq_enabled=content.faq_enabled,
        glossary_enabled=content.glossary_enabled,
        sources_enabled=content.sources_enabled,
        videos=[item for item in content.videos if item.is_active],
        faqs=[item for item in content.faqs if item.is_active],
        glossary_terms=[item for item in content.glossary_terms if item.is_active],
        sources=[item for item in content.sources if item.is_active],
        version=content.version,
        updated_at=content.updated_at,
    )


@router.get("/api/v1/education/public", response_model=EducationPublicResponse)
async def get_public_education_content(
    db: Annotated[AsyncSession, Depends(get_db)],
) -> EducationPublicResponse:
    """Return public active educational content for parents/professionals."""
    content = await get_or_create_education_content(db)
    if not content.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="El contenido educativo no está disponible actualmente",
        )

    return _build_public_response(content)


@router.get("/api/v1/admin/education", response_model=EducationContentResponse)
async def get_admin_education_content(
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> EducationContentResponse:
    """Get full educational content for admin editor."""
    content = await get_or_create_education_content(db)
    return content


@router.put("/api/v1/admin/education/method", response_model=EducationSimpleStatusResponse)
async def update_education_method(
    http_request: Request,
    payload: EducationMethodUpdateRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> EducationSimpleStatusResponse:
    """Update core educational method text and section toggles."""
    content = await get_or_create_education_content(db)

    old_values = {
        "title": content.title,
        "version": content.version,
        "is_active": content.is_active,
    }

    content.title = payload.title
    content.intro_text = payload.intro_text
    content.what_is_study = payload.what_is_study
    content.how_analysis_works = payload.how_analysis_works
    content.advantages_text = payload.advantages_text
    content.limitations_text = payload.limitations_text
    content.is_active = payload.is_active
    content.videos_enabled = payload.videos_enabled
    content.faq_enabled = payload.faq_enabled
    content.glossary_enabled = payload.glossary_enabled
    content.sources_enabled = payload.sources_enabled
    content.updated_by = admin.id
    increment_version(content)

    await log_action(
        db=db,
        request=http_request,
        action="update",
        user_id=admin.id,
        entity_type="education_content",
        entity_id=content.id,
        old_values=old_values,
        new_values={"title": payload.title, "version": content.version},
    )

    await db.commit()

    return EducationSimpleStatusResponse(
        message="Contenido educativo actualizado",
        version=content.version,
    )


@router.patch("/api/v1/admin/education/sections/{section_key}", response_model=EducationSimpleStatusResponse)
async def toggle_education_section(
    http_request: Request,
    section_key: str,
    payload: EducationSectionToggleRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> EducationSimpleStatusResponse:
    """Enable or disable a whole section."""
    content = await get_or_create_education_content(db)

    section_map = {
        "content": "is_active",
        "videos": "videos_enabled",
        "faq": "faq_enabled",
        "glossary": "glossary_enabled",
        "sources": "sources_enabled",
    }

    field_name = section_map.get(section_key)
    if field_name is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Section not found")

    setattr(content, field_name, payload.is_active)
    content.updated_by = admin.id
    increment_version(content)

    await log_action(
        db=db,
        request=http_request,
        action="update",
        user_id=admin.id,
        entity_type="education_content",
        entity_id=content.id,
        new_values={"section": section_key, "is_active": payload.is_active, "version": content.version},
    )

    await db.commit()

    return EducationSimpleStatusResponse(
        message="Seccion actualizada",
        version=content.version,
    )


@router.post("/api/v1/admin/education/videos", response_model=EducationVideoResponse, status_code=status.HTTP_201_CREATED)
async def create_video(
    http_request: Request,
    payload: EducationVideoCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> EducationVideo:
    content = await get_or_create_education_content(db)

    item = EducationVideo(content_id=content.id, **payload.model_dump(mode="json"))
    db.add(item)
    content.updated_by = admin.id
    increment_version(content)

    await log_action(
        db=db,
        request=http_request,
        action="create",
        user_id=admin.id,
        entity_type="education_video",
        entity_id=item.id,
        new_values={"title": payload.title, "version": content.version},
    )

    await db.commit()
    await db.refresh(item)
    return item


@router.put("/api/v1/admin/education/videos/{video_id}", response_model=EducationVideoResponse)
async def update_video(
    http_request: Request,
    video_id: uuid.UUID,
    payload: EducationVideoUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> EducationVideo:
    content = await get_or_create_education_content(db)

    item = next((video for video in content.videos if video.id == video_id), None)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Video not found")

    for key, value in payload.model_dump(exclude_none=True, mode="json").items():
        setattr(item, key, value)

    content.updated_by = admin.id
    increment_version(content)

    await log_action(
        db=db,
        request=http_request,
        action="update",
        user_id=admin.id,
        entity_type="education_video",
        entity_id=item.id,
        new_values={"version": content.version},
    )

    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/api/v1/admin/education/videos/{video_id}", response_model=EducationSimpleStatusResponse)
async def delete_video(
    http_request: Request,
    video_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> EducationSimpleStatusResponse:
    content = await get_or_create_education_content(db)

    item = next((video for video in content.videos if video.id == video_id), None)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Video not found")

    await db.delete(item)
    content.updated_by = admin.id
    increment_version(content)

    await log_action(
        db=db,
        request=http_request,
        action="delete",
        user_id=admin.id,
        entity_type="education_video",
        entity_id=video_id,
        new_values={"version": content.version},
    )

    await db.commit()

    return EducationSimpleStatusResponse(message="Video eliminado", version=content.version)


@router.post("/api/v1/admin/education/faqs", response_model=EducationFaqResponse, status_code=status.HTTP_201_CREATED)
async def create_faq(
    http_request: Request,
    payload: EducationFaqCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> EducationFaq:
    content = await get_or_create_education_content(db)

    item = EducationFaq(content_id=content.id, **payload.model_dump())
    db.add(item)
    content.updated_by = admin.id
    increment_version(content)

    await log_action(
        db=db,
        request=http_request,
        action="create",
        user_id=admin.id,
        entity_type="education_faq",
        entity_id=item.id,
        new_values={"question": payload.question, "version": content.version},
    )

    await db.commit()
    await db.refresh(item)
    return item


@router.put("/api/v1/admin/education/faqs/{faq_id}", response_model=EducationFaqResponse)
async def update_faq(
    http_request: Request,
    faq_id: uuid.UUID,
    payload: EducationFaqUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> EducationFaq:
    content = await get_or_create_education_content(db)
    item = next((faq for faq in content.faqs if faq.id == faq_id), None)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="FAQ not found")

    for key, value in payload.model_dump(exclude_none=True, mode="json").items():
        setattr(item, key, value)

    content.updated_by = admin.id
    increment_version(content)

    await log_action(
        db=db,
        request=http_request,
        action="update",
        user_id=admin.id,
        entity_type="education_faq",
        entity_id=item.id,
        new_values={"version": content.version},
    )

    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/api/v1/admin/education/faqs/{faq_id}", response_model=EducationSimpleStatusResponse)
async def delete_faq(
    http_request: Request,
    faq_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> EducationSimpleStatusResponse:
    content = await get_or_create_education_content(db)
    item = next((faq for faq in content.faqs if faq.id == faq_id), None)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="FAQ not found")

    await db.delete(item)
    content.updated_by = admin.id
    increment_version(content)

    await log_action(
        db=db,
        request=http_request,
        action="delete",
        user_id=admin.id,
        entity_type="education_faq",
        entity_id=faq_id,
        new_values={"version": content.version},
    )

    await db.commit()

    return EducationSimpleStatusResponse(message="FAQ eliminada", version=content.version)


@router.post("/api/v1/admin/education/glossary", response_model=EducationGlossaryResponse, status_code=status.HTTP_201_CREATED)
async def create_glossary_term(
    http_request: Request,
    payload: EducationGlossaryCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> EducationGlossaryTerm:
    content = await get_or_create_education_content(db)

    item = EducationGlossaryTerm(content_id=content.id, **payload.model_dump())
    db.add(item)
    content.updated_by = admin.id
    increment_version(content)

    await log_action(
        db=db,
        request=http_request,
        action="create",
        user_id=admin.id,
        entity_type="education_glossary",
        entity_id=item.id,
        new_values={"term": payload.term, "version": content.version},
    )

    await db.commit()
    await db.refresh(item)
    return item


@router.put("/api/v1/admin/education/glossary/{term_id}", response_model=EducationGlossaryResponse)
async def update_glossary_term(
    http_request: Request,
    term_id: uuid.UUID,
    payload: EducationGlossaryUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> EducationGlossaryTerm:
    content = await get_or_create_education_content(db)
    item = next((term for term in content.glossary_terms if term.id == term_id), None)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Term not found")

    for key, value in payload.model_dump(exclude_none=True, mode="json").items():
        setattr(item, key, value)

    content.updated_by = admin.id
    increment_version(content)

    await log_action(
        db=db,
        request=http_request,
        action="update",
        user_id=admin.id,
        entity_type="education_glossary",
        entity_id=item.id,
        new_values={"version": content.version},
    )

    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/api/v1/admin/education/glossary/{term_id}", response_model=EducationSimpleStatusResponse)
async def delete_glossary_term(
    http_request: Request,
    term_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> EducationSimpleStatusResponse:
    content = await get_or_create_education_content(db)
    item = next((term for term in content.glossary_terms if term.id == term_id), None)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Term not found")

    await db.delete(item)
    content.updated_by = admin.id
    increment_version(content)

    await log_action(
        db=db,
        request=http_request,
        action="delete",
        user_id=admin.id,
        entity_type="education_glossary",
        entity_id=term_id,
        new_values={"version": content.version},
    )

    await db.commit()

    return EducationSimpleStatusResponse(message="Termino eliminado", version=content.version)


@router.post("/api/v1/admin/education/sources", response_model=EducationSourceResponse, status_code=status.HTTP_201_CREATED)
async def create_source(
    http_request: Request,
    payload: EducationSourceCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> EducationSource:
    content = await get_or_create_education_content(db)

    item = EducationSource(content_id=content.id, **payload.model_dump(mode="json"))
    db.add(item)
    content.updated_by = admin.id
    increment_version(content)

    await log_action(
        db=db,
        request=http_request,
        action="create",
        user_id=admin.id,
        entity_type="education_source",
        entity_id=item.id,
        new_values={"title": payload.title, "version": content.version},
    )

    await db.commit()
    await db.refresh(item)
    return item


@router.put("/api/v1/admin/education/sources/{source_id}", response_model=EducationSourceResponse)
async def update_source(
    http_request: Request,
    source_id: uuid.UUID,
    payload: EducationSourceUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> EducationSource:
    content = await get_or_create_education_content(db)
    item = next((source for source in content.sources if source.id == source_id), None)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Source not found")

    for key, value in payload.model_dump(exclude_none=True, mode="json").items():
        setattr(item, key, value)

    content.updated_by = admin.id
    increment_version(content)

    await log_action(
        db=db,
        request=http_request,
        action="update",
        user_id=admin.id,
        entity_type="education_source",
        entity_id=item.id,
        new_values={"version": content.version},
    )

    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/api/v1/admin/education/sources/{source_id}", response_model=EducationSimpleStatusResponse)
async def delete_source(
    http_request: Request,
    source_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> EducationSimpleStatusResponse:
    content = await get_or_create_education_content(db)
    item = next((source for source in content.sources if source.id == source_id), None)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Source not found")

    await db.delete(item)
    content.updated_by = admin.id
    increment_version(content)

    await log_action(
        db=db,
        request=http_request,
        action="delete",
        user_id=admin.id,
        entity_type="education_source",
        entity_id=source_id,
        new_values={"version": content.version},
    )

    await db.commit()

    return EducationSimpleStatusResponse(message="Fuente eliminada", version=content.version)
