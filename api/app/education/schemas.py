"""Schemas for educational content management."""

import uuid
from datetime import datetime

from pydantic import BaseModel, Field, HttpUrl


class EducationVideoBase(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    description: str | None = Field(default=None, max_length=1000)
    external_url: HttpUrl
    sort_order: int = Field(default=0, ge=0, le=999)
    is_active: bool = True


class EducationVideoCreate(EducationVideoBase):
    pass


class EducationVideoUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=180)
    description: str | None = Field(default=None, max_length=1000)
    external_url: HttpUrl | None = None
    sort_order: int | None = Field(default=None, ge=0, le=999)
    is_active: bool | None = None


class EducationVideoResponse(EducationVideoBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class EducationFaqBase(BaseModel):
    question: str = Field(min_length=6, max_length=280)
    answer: str = Field(min_length=8, max_length=3000)
    sort_order: int = Field(default=0, ge=0, le=999)
    is_active: bool = True


class EducationFaqCreate(EducationFaqBase):
    pass


class EducationFaqUpdate(BaseModel):
    question: str | None = Field(default=None, min_length=6, max_length=280)
    answer: str | None = Field(default=None, min_length=8, max_length=3000)
    sort_order: int | None = Field(default=None, ge=0, le=999)
    is_active: bool | None = None


class EducationFaqResponse(EducationFaqBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class EducationGlossaryBase(BaseModel):
    term: str = Field(min_length=2, max_length=140)
    definition: str = Field(min_length=4, max_length=1500)
    sort_order: int = Field(default=0, ge=0, le=999)
    is_active: bool = True


class EducationGlossaryCreate(EducationGlossaryBase):
    pass


class EducationGlossaryUpdate(BaseModel):
    term: str | None = Field(default=None, min_length=2, max_length=140)
    definition: str | None = Field(default=None, min_length=4, max_length=1500)
    sort_order: int | None = Field(default=None, ge=0, le=999)
    is_active: bool | None = None


class EducationGlossaryResponse(EducationGlossaryBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class EducationSourceBase(BaseModel):
    title: str = Field(min_length=3, max_length=220)
    citation: str | None = Field(default=None, max_length=2000)
    external_url: HttpUrl
    sort_order: int = Field(default=0, ge=0, le=999)
    is_active: bool = True


class EducationSourceCreate(EducationSourceBase):
    pass


class EducationSourceUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=220)
    citation: str | None = Field(default=None, max_length=2000)
    external_url: HttpUrl | None = None
    sort_order: int | None = Field(default=None, ge=0, le=999)
    is_active: bool | None = None


class EducationSourceResponse(EducationSourceBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class EducationMethodUpdateRequest(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    intro_text: str = Field(min_length=8, max_length=5000)
    what_is_study: str = Field(min_length=8, max_length=5000)
    how_analysis_works: str = Field(min_length=8, max_length=5000)
    advantages_text: str = Field(min_length=8, max_length=5000)
    limitations_text: str = Field(min_length=8, max_length=5000)
    is_active: bool = True
    videos_enabled: bool = True
    faq_enabled: bool = True
    glossary_enabled: bool = True
    sources_enabled: bool = True


class EducationSectionToggleRequest(BaseModel):
    is_active: bool


class EducationContentResponse(BaseModel):
    id: uuid.UUID
    title: str
    intro_text: str
    what_is_study: str
    how_analysis_works: str
    advantages_text: str
    limitations_text: str
    is_active: bool
    videos_enabled: bool
    faq_enabled: bool
    glossary_enabled: bool
    sources_enabled: bool
    version: int
    published_at: datetime
    updated_at: datetime
    videos: list[EducationVideoResponse]
    faqs: list[EducationFaqResponse]
    glossary_terms: list[EducationGlossaryResponse]
    sources: list[EducationSourceResponse]

    model_config = {"from_attributes": True}


class EducationPublicResponse(BaseModel):
    title: str
    intro_text: str
    method_sections: list[dict[str, str]]
    videos_enabled: bool
    faq_enabled: bool
    glossary_enabled: bool
    sources_enabled: bool
    videos: list[EducationVideoResponse]
    faqs: list[EducationFaqResponse]
    glossary_terms: list[EducationGlossaryResponse]
    sources: list[EducationSourceResponse]
    version: int
    updated_at: datetime


class EducationSimpleStatusResponse(BaseModel):
    message: str
    version: int
