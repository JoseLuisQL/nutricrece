"""Child schemas for request/response validation."""

import uuid
from datetime import date, datetime

from pydantic import BaseModel, Field, field_validator

from ..models.child import Gender


class CreateChildRequest(BaseModel):
    """Request schema for creating a child."""

    name: str = Field(min_length=1, max_length=100)
    birth_date: date
    gender: Gender
    consent_given: bool

    @field_validator("birth_date")
    @classmethod
    def validate_age(cls, v: date) -> date:
        """Validate that the child's age is between 2 and 18 years."""
        today = date.today()
        # Calculate age
        age = today.year - v.year - ((today.month, today.day) < (v.month, v.day))

        if age < 2:
            raise ValueError("Child must be at least 2 years old")
        if age > 18:
            raise ValueError("Child must be at most 18 years old")

        return v

    @field_validator("consent_given")
    @classmethod
    def validate_consent(cls, v: bool) -> bool:
        """Validate that consent is given."""
        if not v:
            raise ValueError("Consent must be given to register a child")
        return v


class ChildResponse(BaseModel):
    """Response schema for child data."""

    id: uuid.UUID
    parent_id: uuid.UUID
    name: str
    birth_date: date
    gender: Gender
    is_active: bool
    consent_given: bool
    consent_date: datetime | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ChildrenListResponse(BaseModel):
    """Response schema for list of children with pagination metadata."""

    children: list[ChildResponse]
    total: int
    skip: int
    limit: int


class UpdateChildRequest(BaseModel):
    """Request schema for updating a child."""

    name: str | None = Field(default=None, min_length=1, max_length=100)
    birth_date: date | None = None
    gender: Gender | None = None

    @field_validator("birth_date")
    @classmethod
    def validate_age(cls, v: date | None) -> date | None:
        """Validate that the child's age is between 2 and 18 years."""
        if v is None:
            return v
        today = date.today()
        age = today.year - v.year - ((today.month, today.day) < (v.month, v.day))

        if age < 2:
            raise ValueError("Child must be at least 2 years old")
        if age > 18:
            raise ValueError("Child must be at most 18 years old")

        return v


class ChildImportRowErrorResponse(BaseModel):
    """Validation error for one row in a children import file."""

    row: int
    message: str


class ChildrenImportResponse(BaseModel):
    """Summary returned after processing a children import file."""

    total_rows: int
    created_count: int
    updated_count: int
    error_count: int
    errors: list[ChildImportRowErrorResponse]
