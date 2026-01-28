"""Service layer for ML model business logic."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.ml_model import MLModel, MLModelTest
from ..models.user import User
from .inference import run_inference, validate_model_file
from .schemas import CreateMLModelRequest, UpdateMLModelRequest


async def get_active_model(db: AsyncSession) -> MLModel | None:
    """Get the currently active ML model.

    Args:
        db: Database session.

    Returns:
        The active MLModel or None if no model is active.
    """
    result = await db.execute(
        select(MLModel).where(
            MLModel.is_active == True,
            MLModel.deleted_at.is_(None),
        )
    )
    return result.scalar_one_or_none()


async def get_model_by_id(db: AsyncSession, model_id: uuid.UUID) -> MLModel | None:
    """Get an ML model by ID.

    Args:
        db: Database session.
        model_id: The model UUID.

    Returns:
        The MLModel or None if not found.
    """
    result = await db.execute(
        select(MLModel).where(
            MLModel.id == model_id,
            MLModel.deleted_at.is_(None),
        )
    )
    return result.scalar_one_or_none()


async def list_models(
    db: AsyncSession,
    skip: int = 0,
    limit: int = 10,
    include_deleted: bool = False,
) -> tuple[list[MLModel], int]:
    """List all ML models with pagination.

    Args:
        db: Database session.
        skip: Number of records to skip.
        limit: Maximum number of records to return.
        include_deleted: Whether to include soft-deleted models.

    Returns:
        Tuple of (models list, total count).
    """
    base_query = select(MLModel)

    if not include_deleted:
        base_query = base_query.where(MLModel.deleted_at.is_(None))

    # Get total count
    count_query = select(func.count()).select_from(base_query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Get paginated results
    models_query = (
        base_query.order_by(MLModel.created_at.desc()).offset(skip).limit(limit)
    )
    result = await db.execute(models_query)
    models = list(result.scalars().all())

    return models, total


async def create_model(
    db: AsyncSession,
    request: CreateMLModelRequest,
    file_path: str,
    file_size: int,
    file_hash: str,
    user: User,
) -> MLModel:
    """Create a new ML model.

    Args:
        db: Database session.
        request: Model creation request data.
        file_path: Path to the saved model file.
        file_size: Size of the model file in bytes.
        file_hash: SHA256 hash of the model file.
        user: The user creating the model.

    Returns:
        The created MLModel.
    """
    model = MLModel(
        name=request.name,
        description=request.description,
        version=request.version,
        model_type=request.model_type,
        model_format=request.model_format,
        file_path=file_path,
        file_size=file_size,
        file_hash=file_hash,
        input_shape=request.input_shape.model_dump(),
        labels=request.labels,
        preprocessing=request.preprocessing.model_dump() if request.preprocessing else None,
        offline_enabled=request.offline_enabled,
        accuracy=request.accuracy,
        precision_score=request.precision_score,
        recall=request.recall,
        f1_score=request.f1_score,
        training_date=request.training_date,
        is_active=False,
        created_by=user.id,
    )

    db.add(model)
    await db.flush()
    await db.refresh(model)

    return model


async def update_model(
    db: AsyncSession,
    model: MLModel,
    request: UpdateMLModelRequest,
) -> MLModel:
    """Update an existing ML model.

    Args:
        db: Database session.
        model: The model to update.
        request: Update request data.

    Returns:
        The updated MLModel.
    """
    if request.name is not None:
        model.name = request.name
    if request.description is not None:
        model.description = request.description
    if request.version is not None:
        model.version = request.version
    if request.labels is not None:
        model.labels = request.labels
    if request.preprocessing is not None:
        model.preprocessing = request.preprocessing.model_dump()
    if request.offline_enabled is not None:
        model.offline_enabled = request.offline_enabled
    if request.accuracy is not None:
        model.accuracy = request.accuracy
    if request.precision_score is not None:
        model.precision_score = request.precision_score
    if request.recall is not None:
        model.recall = request.recall
    if request.f1_score is not None:
        model.f1_score = request.f1_score
    if request.training_date is not None:
        model.training_date = request.training_date

    await db.flush()
    await db.refresh(model)

    return model


async def activate_model(db: AsyncSession, model: MLModel) -> MLModel:
    """Activate a model, deactivating any other active model.

    Args:
        db: Database session.
        model: The model to activate.

    Returns:
        The activated MLModel.
    """
    # Deactivate all other models
    await db.execute(
        update(MLModel)
        .where(MLModel.id != model.id, MLModel.deleted_at.is_(None))
        .values(is_active=False)
    )

    # Activate this model
    model.is_active = True
    await db.flush()
    await db.refresh(model)

    return model


async def deactivate_model(db: AsyncSession, model: MLModel) -> MLModel:
    """Deactivate a model.

    Args:
        db: Database session.
        model: The model to deactivate.

    Returns:
        The deactivated MLModel.
    """
    model.is_active = False
    await db.flush()
    await db.refresh(model)

    return model


async def delete_model(db: AsyncSession, model: MLModel) -> None:
    """Soft delete a model.

    Args:
        db: Database session.
        model: The model to delete.
    """
    model.deleted_at = datetime.now(UTC)
    model.is_active = False
    await db.flush()


async def test_model(
    db: AsyncSession,
    model: MLModel,
    image_path: str,
    expected_label: str | None,
    user: User,
) -> MLModelTest:
    """Test a model with an image and save the result.

    Args:
        db: Database session.
        model: The model to test.
        image_path: Path to the test image.
        expected_label: Expected label for accuracy tracking.
        user: The user performing the test.

    Returns:
        The MLModelTest result.
    """
    # Run inference
    result = run_inference(
        model_path=model.file_path,
        model_format=model.model_format,
        image_path=image_path,
        input_shape=model.input_shape,
        labels=model.labels,
        preprocessing=model.preprocessing,
    )

    # Create test record
    test = MLModelTest(
        model_id=model.id,
        test_image_path=image_path,
        expected_label=expected_label,
        predicted_label=result.predicted_label,
        confidence=result.confidence,
        all_predictions=result.all_predictions,
        inference_time_ms=result.inference_time_ms,
        tested_by=user.id,
    )

    db.add(test)

    # Update model test results
    await update_model_test_stats(db, model)

    await db.flush()
    await db.refresh(test)

    return test


async def update_model_test_stats(db: AsyncSession, model: MLModel) -> None:
    """Update model's aggregate test statistics.

    Args:
        db: Database session.
        model: The model to update stats for.
    """
    # Get all tests for this model
    result = await db.execute(
        select(MLModelTest).where(MLModelTest.model_id == model.id)
    )
    tests = list(result.scalars().all())

    if not tests:
        return

    # Calculate stats
    total = len(tests)
    correct = sum(
        1
        for t in tests
        if t.expected_label and t.expected_label == t.predicted_label
    )
    accuracy = (correct / total * 100) if total > 0 else 0

    model.test_results = {
        "samples_tested": total,
        "correct": correct,
        "accuracy": round(accuracy, 2),
    }
    model.last_tested_at = datetime.now(UTC)


async def list_model_tests(
    db: AsyncSession,
    model_id: uuid.UUID,
    skip: int = 0,
    limit: int = 10,
) -> tuple[list[MLModelTest], int]:
    """List tests for a specific model.

    Args:
        db: Database session.
        model_id: The model UUID.
        skip: Number of records to skip.
        limit: Maximum number of records to return.

    Returns:
        Tuple of (tests list, total count).
    """
    base_query = select(MLModelTest).where(MLModelTest.model_id == model_id)

    # Get total count
    count_query = select(func.count()).select_from(base_query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Get paginated results
    tests_query = (
        base_query.order_by(MLModelTest.created_at.desc()).offset(skip).limit(limit)
    )
    result = await db.execute(tests_query)
    tests = list(result.scalars().all())

    return tests, total
