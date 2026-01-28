"""Router for ML Models API endpoints."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import settings
from ..database import get_db
from ..models.user import User
from ..shared.audit import log_action
from ..shared.security import require_admin
from .schemas import (
    ActiveModelResponse,
    CreateMLModelRequest,
    MLModelListResponse,
    MLModelResponse,
    MLModelTestListResponse,
    MLModelTestResponse,
    ModelDownloadResponse,
    TestModelRequest,
    UpdateMLModelRequest,
)
from .service import (
    activate_model,
    create_model,
    deactivate_model,
    delete_model,
    get_active_model,
    get_model_by_id,
    list_model_tests,
    list_models,
    test_model,
    update_model,
)
from .storage import delete_model_file, get_model_download_path, save_model_file, save_test_image

router = APIRouter(prefix="/api/v1/ml-models", tags=["ml-models"])


@router.get(
    "",
    response_model=MLModelListResponse,
)
async def list_ml_models(
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
    skip: int = Query(default=0, ge=0, description="Number of records to skip"),
    limit: int = Query(
        default=10, ge=1, le=100, description="Max number of records to return"
    ),
    include_deleted: bool = Query(default=False, description="Include deleted models"),
) -> MLModelListResponse:
    """List all ML models.

    This endpoint is only accessible by admin users.
    """
    models, total = await list_models(db, skip, limit, include_deleted)

    return MLModelListResponse(
        models=[MLModelResponse.model_validate(m) for m in models],
        total=total,
        skip=skip,
        limit=limit,
    )


@router.post(
    "",
    response_model=MLModelResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_ml_model(
    http_request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
    # Form fields for model metadata
    name: str = Form(...),
    version: str = Form(...),
    model_type: str = Form(...),
    model_format: str = Form(...),
    input_width: int = Form(...),
    input_height: int = Form(...),
    input_channels: int = Form(default=3),
    labels: str = Form(..., description="Comma-separated list of labels"),
    description: str | None = Form(default=None),
    offline_enabled: bool = Form(default=False),
    accuracy: float | None = Form(default=None),
    precision_score: float | None = Form(default=None),
    recall: float | None = Form(default=None),
    f1_score: float | None = Form(default=None),
    # Model file
    model_file: UploadFile = File(...),
) -> MLModelResponse:
    """Create a new ML model with file upload.

    This endpoint is only accessible by admin users.
    """
    # Validate model_type
    valid_types = {"classification", "detection", "segmentation"}
    if model_type not in valid_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid model_type. Must be one of: {', '.join(valid_types)}",
        )

    # Validate model_format
    valid_formats = {"onnx", "tflite", "pytorch", "tensorflow", "coreml", "torchscript"}
    if model_format not in valid_formats:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid model_format. Must be one of: {', '.join(valid_formats)}",
        )

    # Parse labels
    label_list = [l.strip() for l in labels.split(",") if l.strip()]
    if not label_list:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one label is required",
        )

    # Save model file
    try:
        file_path, file_size, file_hash = await save_model_file(model_file, model_format)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    # Create request object
    from .schemas import InputShapeSchema

    request = CreateMLModelRequest(
        name=name,
        description=description,
        version=version,
        model_type=model_type,
        model_format=model_format,
        input_shape=InputShapeSchema(
            width=input_width,
            height=input_height,
            channels=input_channels,
        ),
        labels=label_list,
        offline_enabled=offline_enabled,
        accuracy=accuracy,
        precision_score=precision_score,
        recall=recall,
        f1_score=f1_score,
    )

    # Create model in database
    model = await create_model(db, request, file_path, file_size, file_hash, admin)

    # Log action
    await log_action(
        db=db,
        request=http_request,
        action="create",
        user_id=admin.id,
        entity_type="ml_model",
        entity_id=model.id,
        new_values={
            "name": name,
            "version": version,
            "model_format": model_format,
        },
    )

    await db.commit()
    await db.refresh(model)

    return MLModelResponse.model_validate(model)


@router.get(
    "/active",
    response_model=ActiveModelResponse,
)
async def get_active_ml_model(
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> ActiveModelResponse:
    """Get the currently active ML model.

    Returns simulation_mode=True if no model is active and debug mode is on.
    """
    model = await get_active_model(db)

    if model:
        return ActiveModelResponse(
            has_active_model=True,
            model=MLModelResponse.model_validate(model),
            simulation_mode=False,
        )

    return ActiveModelResponse(
        has_active_model=False,
        model=None,
        simulation_mode=settings.debug and settings.simulation_mode,
    )


@router.get(
    "/{model_id}",
    response_model=MLModelResponse,
)
async def get_ml_model(
    model_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> MLModelResponse:
    """Get a specific ML model by ID."""
    model = await get_model_by_id(db, model_id)

    if not model:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model not found",
        )

    return MLModelResponse.model_validate(model)


@router.put(
    "/{model_id}",
    response_model=MLModelResponse,
)
async def update_ml_model(
    http_request: Request,
    model_id: uuid.UUID,
    update_data: UpdateMLModelRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> MLModelResponse:
    """Update an ML model's metadata."""
    model = await get_model_by_id(db, model_id)

    if not model:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model not found",
        )

    # Store old values for audit
    old_values = {
        "name": model.name,
        "version": model.version,
        "offline_enabled": model.offline_enabled,
    }

    model = await update_model(db, model, update_data)

    # Log action
    await log_action(
        db=db,
        request=http_request,
        action="update",
        user_id=admin.id,
        entity_type="ml_model",
        entity_id=model_id,
        old_values=old_values,
        new_values=update_data.model_dump(exclude_unset=True),
    )

    await db.commit()
    await db.refresh(model)

    return MLModelResponse.model_validate(model)


@router.delete(
    "/{model_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_ml_model(
    http_request: Request,
    model_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> None:
    """Soft delete an ML model."""
    model = await get_model_by_id(db, model_id)

    if not model:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model not found",
        )

    await delete_model(db, model)

    # Log action
    await log_action(
        db=db,
        request=http_request,
        action="delete",
        user_id=admin.id,
        entity_type="ml_model",
        entity_id=model_id,
    )

    await db.commit()


@router.post(
    "/{model_id}/activate",
    response_model=MLModelResponse,
)
async def activate_ml_model(
    http_request: Request,
    model_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> MLModelResponse:
    """Activate an ML model, deactivating any other active model."""
    model = await get_model_by_id(db, model_id)

    if not model:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model not found",
        )

    model = await activate_model(db, model)

    # Log action
    await log_action(
        db=db,
        request=http_request,
        action="activate",
        user_id=admin.id,
        entity_type="ml_model",
        entity_id=model_id,
    )

    await db.commit()
    await db.refresh(model)

    return MLModelResponse.model_validate(model)


@router.post(
    "/{model_id}/deactivate",
    response_model=MLModelResponse,
)
async def deactivate_ml_model(
    http_request: Request,
    model_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> MLModelResponse:
    """Deactivate an ML model."""
    model = await get_model_by_id(db, model_id)

    if not model:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model not found",
        )

    model = await deactivate_model(db, model)

    # Log action
    await log_action(
        db=db,
        request=http_request,
        action="deactivate",
        user_id=admin.id,
        entity_type="ml_model",
        entity_id=model_id,
    )

    await db.commit()
    await db.refresh(model)

    return MLModelResponse.model_validate(model)


@router.post(
    "/{model_id}/test",
    response_model=MLModelTestResponse,
)
async def test_ml_model(
    model_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
    image: UploadFile = File(...),
    expected_label: str | None = Form(default=None),
) -> MLModelTestResponse:
    """Test an ML model with an image.

    Upload an image and run inference to test the model.
    """
    model = await get_model_by_id(db, model_id)

    if not model:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model not found",
        )

    # Save test image
    try:
        image_path = await save_test_image(image, model_id)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    # Run test
    try:
        test_result = await test_model(db, model, image_path, expected_label, admin)
    except RuntimeError as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )
    except FileNotFoundError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    await db.commit()
    await db.refresh(test_result)

    return MLModelTestResponse.model_validate(test_result)


@router.get(
    "/{model_id}/tests",
    response_model=MLModelTestListResponse,
)
async def list_ml_model_tests(
    model_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
) -> MLModelTestListResponse:
    """List test results for a specific model."""
    model = await get_model_by_id(db, model_id)

    if not model:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model not found",
        )

    tests, total = await list_model_tests(db, model_id, skip, limit)

    return MLModelTestListResponse(
        tests=[MLModelTestResponse.model_validate(t) for t in tests],
        total=total,
        skip=skip,
        limit=limit,
    )


@router.get(
    "/{model_id}/download",
    response_class=FileResponse,
)
async def download_ml_model(
    model_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> FileResponse:
    """Download an ML model file.

    This endpoint is used to download models for offline use.
    """
    model = await get_model_by_id(db, model_id)

    if not model:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model not found",
        )

    file_path = get_model_download_path(model.file_path)

    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model file not found on server",
        )

    # Determine content type based on format
    content_type_map = {
        "onnx": "application/octet-stream",
        "tflite": "application/octet-stream",
        "pytorch": "application/octet-stream",
        "tensorflow": "application/octet-stream",
        "coreml": "application/octet-stream",
        "torchscript": "application/octet-stream",
    }
    content_type = content_type_map.get(model.model_format, "application/octet-stream")

    filename = f"{model.name}_v{model.version}.{model.model_format}"

    return FileResponse(
        path=file_path,
        media_type=content_type,
        filename=filename,
        headers={
            "X-Model-Hash": model.file_hash,
            "X-Model-Size": str(model.file_size),
        },
    )


@router.get(
    "/{model_id}/download-info",
    response_model=ModelDownloadResponse,
)
async def get_ml_model_download_info(
    model_id: uuid.UUID,
    http_request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> ModelDownloadResponse:
    """Get download information for an ML model.

    Returns metadata needed for downloading and verifying the model.
    """
    model = await get_model_by_id(db, model_id)

    if not model:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model not found",
        )

    # Construct download URL
    base_url = str(http_request.base_url).rstrip("/")
    download_url = f"{base_url}/api/v1/ml-models/{model_id}/download"

    return ModelDownloadResponse(
        id=model.id,
        name=model.name,
        version=model.version,
        model_format=model.model_format,
        file_size=model.file_size,
        file_hash=model.file_hash,
        download_url=download_url,
        input_shape=model.input_shape,
        labels=model.labels,
        preprocessing=model.preprocessing,
    )
