"""User schemas for request/response validation."""

from pydantic import BaseModel, Field


class UpdateConsentRequest(BaseModel):
    """Request schema for updating user consent."""

    consent_given: bool


class UpdateProfileRequest(BaseModel):
    """Request schema for updating user profile."""

    first_name: str | None = Field(None, min_length=1, max_length=100)
    last_name: str | None = Field(None, min_length=1, max_length=100)


class ChangePasswordRequest(BaseModel):
    """Request schema for changing user password."""

    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8, max_length=128)
