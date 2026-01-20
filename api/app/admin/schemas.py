"""Admin schemas for request/response validation."""

import uuid
from datetime import datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, EmailStr, Field

from ..models.user import UserRole


class TechnicalUserRole(str, Enum):
    """Allowed roles for technical users created by admin."""

    health_tech = "health_tech"
    nutritionist = "nutritionist"
    researcher = "researcher"


class CreateUserRequest(BaseModel):
    """Request schema for admin user creation."""

    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    role: TechnicalUserRole


class AdminUserResponse(BaseModel):
    """Response schema for admin user data."""

    id: uuid.UUID
    email: str
    role: UserRole
    first_name: str
    last_name: str
    is_active: bool
    consent_given: bool
    consent_date: datetime | None
    last_login: datetime | None
    created_at: datetime
    updated_at: datetime
    deleted_at: datetime | None = None

    model_config = {"from_attributes": True}


class UpdateUserRequest(BaseModel):
    """Request schema for updating a user."""

    email: EmailStr | None = None
    first_name: str | None = Field(default=None, min_length=1, max_length=100)
    last_name: str | None = Field(default=None, min_length=1, max_length=100)
    role: UserRole | None = None
    is_active: bool | None = None


class UsersListResponse(BaseModel):
    """Response schema for paginated users list."""

    users: list[AdminUserResponse]
    total: int
    skip: int
    limit: int


# System Configuration Schemas


class SystemConfigResponse(BaseModel):
    """Response schema for a single system configuration."""

    id: uuid.UUID
    key: str
    value: Any
    description: str | None
    updated_by: uuid.UUID | None
    updated_at: datetime | None

    model_config = {"from_attributes": True}


class SystemConfigListResponse(BaseModel):
    """Response schema for list of system configurations."""

    configs: list[SystemConfigResponse]


class UpdateConfigRequest(BaseModel):
    """Request schema for updating a system configuration value."""

    value: Any = Field(..., description="The new value for the configuration")
    description: str | None = Field(
        default=None,
        max_length=500,
        description="Optional description for the configuration",
    )
