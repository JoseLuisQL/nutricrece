"""Pydantic schemas for ML Models API."""

import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class InputShapeSchema(BaseModel):
    """Schema for model input shape configuration."""

    width: int = Field(..., ge=1, le=4096, description="Input image width")
    height: int = Field(..., ge=1, le=4096, description="Input image height")
    channels: int = Field(default=3, ge=1, le=4, description="Number of color channels")


class PreprocessingSchema(BaseModel):
    """Schema for model preprocessing configuration."""

    normalize: bool = Field(default=True, description="Whether to normalize pixel values")
    mean: list[float] | None = Field(
        default=None, description="Mean values for normalization (per channel)"
    )
    std: list[float] | None = Field(
        default=None, description="Std values for normalization (per channel)"
    )
    resize_mode: str = Field(
        default="bilinear",
        description="Resize interpolation mode: bilinear, nearest, bicubic",
    )


class MetricsSchema(BaseModel):
    """Schema for model training metrics."""

    accuracy: float | None = Field(default=None, ge=0, le=100)
    precision_score: float | None = Field(default=None, ge=0, le=100)
    recall: float | None = Field(default=None, ge=0, le=100)
    f1_score: float | None = Field(default=None, ge=0, le=100)
    training_date: datetime | None = None


class TestResultsSchema(BaseModel):
    """Schema for model test results summary."""

    samples_tested: int = Field(default=0, ge=0)
    correct: int = Field(default=0, ge=0)
    accuracy: float = Field(default=0, ge=0, le=100)


class PredictionItemSchema(BaseModel):
    """Schema for a single prediction result."""

    label: str
    confidence: float = Field(..., ge=0, le=100)


# Request Schemas


class CreateMLModelRequest(BaseModel):
    """Request schema for creating a new ML model."""

    name: str = Field(..., min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=2000)
    version: str = Field(..., min_length=1, max_length=50)
    model_type: str = Field(..., description="classification, detection, segmentation")
    model_format: str = Field(..., description="onnx, tflite, pytorch, tensorflow, coreml, torchscript")
    input_shape: InputShapeSchema
    labels: list[str] = Field(..., min_length=1, max_length=100)
    preprocessing: PreprocessingSchema | None = None
    offline_enabled: bool = Field(default=False)
    # Optional metrics
    accuracy: float | None = Field(default=None, ge=0, le=100)
    precision_score: float | None = Field(default=None, ge=0, le=100)
    recall: float | None = Field(default=None, ge=0, le=100)
    f1_score: float | None = Field(default=None, ge=0, le=100)
    training_date: datetime | None = None


class UpdateMLModelRequest(BaseModel):
    """Request schema for updating an ML model."""

    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=2000)
    version: str | None = Field(default=None, min_length=1, max_length=50)
    labels: list[str] | None = Field(default=None, min_length=1, max_length=100)
    preprocessing: PreprocessingSchema | None = None
    offline_enabled: bool | None = None
    accuracy: float | None = Field(default=None, ge=0, le=100)
    precision_score: float | None = Field(default=None, ge=0, le=100)
    recall: float | None = Field(default=None, ge=0, le=100)
    f1_score: float | None = Field(default=None, ge=0, le=100)
    training_date: datetime | None = None


class TestModelRequest(BaseModel):
    """Request schema for testing a model with an image."""

    expected_label: str | None = Field(
        default=None, description="Expected label for accuracy calculation"
    )


# Response Schemas


class MLModelResponse(BaseModel):
    """Response schema for ML model data."""

    id: uuid.UUID
    name: str
    description: str | None
    version: str
    model_type: str
    model_format: str
    file_path: str
    file_size: int
    file_hash: str
    input_shape: dict
    labels: list[str]
    preprocessing: dict | None
    is_active: bool
    offline_enabled: bool
    accuracy: float | None
    precision_score: float | None
    recall: float | None
    f1_score: float | None
    training_date: datetime | None
    test_results: dict | None
    last_tested_at: datetime | None
    created_by: uuid.UUID | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class MLModelListResponse(BaseModel):
    """Response schema for listing ML models."""

    models: list[MLModelResponse]
    total: int
    skip: int
    limit: int


class MLModelTestResponse(BaseModel):
    """Response schema for ML model test result."""

    id: uuid.UUID
    model_id: uuid.UUID
    test_image_path: str
    expected_label: str | None
    predicted_label: str
    confidence: float
    all_predictions: list[dict]
    inference_time_ms: int | None
    tested_by: uuid.UUID | None
    created_at: datetime

    model_config = {"from_attributes": True}


class MLModelTestListResponse(BaseModel):
    """Response schema for listing ML model tests."""

    tests: list[MLModelTestResponse]
    total: int
    skip: int
    limit: int


class ModelDownloadResponse(BaseModel):
    """Response schema for model download info."""

    id: uuid.UUID
    name: str
    version: str
    model_format: str
    file_size: int
    file_hash: str
    download_url: str
    input_shape: dict
    labels: list[str]
    preprocessing: dict | None


class ActiveModelResponse(BaseModel):
    """Response schema for active model info."""

    has_active_model: bool
    model: MLModelResponse | None = None
    simulation_mode: bool = False


class InferenceResultResponse(BaseModel):
    """Response schema for inference result."""

    predicted_label: str
    confidence: float
    all_predictions: list[PredictionItemSchema]
    inference_time_ms: int
