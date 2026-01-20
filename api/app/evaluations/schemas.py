"""Evaluation schemas for request/response validation."""

import uuid
from datetime import datetime
from enum import Enum

from pydantic import BaseModel, Field

from ..models.evaluation import Diagnosis, RiskLevel


class CreateEvaluationRequest(BaseModel):
    """Request schema for creating an evaluation.

    The image file is sent separately as form data, not in this schema.
    """

    child_id: uuid.UUID


class EvaluationResponse(BaseModel):
    """Response schema for evaluation data."""

    id: uuid.UUID
    child_id: uuid.UUID
    user_id: uuid.UUID | None
    image_path: str
    diagnosis: Diagnosis
    probability: float
    risk_level: RiskLevel
    is_simulation: bool
    notes: str | None
    evaluated_at: datetime
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class EvaluationsListResponse(BaseModel):
    """Response schema for list of evaluations with pagination metadata."""

    evaluations: list[EvaluationResponse]
    total: int
    skip: int
    limit: int


# Sync schemas for offline synchronization


class SyncEvaluationItem(BaseModel):
    """A single evaluation item in a sync request."""

    local_id: str = Field(..., description="Client-side unique identifier")
    child_id: uuid.UUID
    diagnosis: Diagnosis
    probability: float = Field(..., ge=0, le=100)
    risk_level: RiskLevel
    is_simulation: bool
    notes: str | None = None
    evaluated_at: datetime
    image_base64: str = Field(..., description="Base64-encoded image data")


class BatchSyncRequest(BaseModel):
    """Request schema for batch synchronization of offline evaluations."""

    evaluations: list[SyncEvaluationItem] = Field(
        ..., min_length=1, max_length=50
    )


class SyncStatus(str, Enum):
    """Status of a sync operation for a single evaluation."""

    created = "created"
    conflict = "conflict"
    error = "error"


class SyncResultItem(BaseModel):
    """Result of syncing a single evaluation."""

    local_id: str
    server_id: str | None = None
    status: SyncStatus
    server_data: EvaluationResponse | None = None
    error: str | None = None


class BatchSyncResponse(BaseModel):
    """Response schema for batch synchronization."""

    results: list[SyncResultItem]
    synced_count: int
    conflict_count: int
    error_count: int
