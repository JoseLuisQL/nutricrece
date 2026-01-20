"""Evaluation schemas for request/response validation."""

import uuid
from datetime import datetime

from pydantic import BaseModel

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
