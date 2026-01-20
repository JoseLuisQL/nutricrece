"""Evaluations router for anemia evaluation management."""

import uuid
from typing import Annotated

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
    status,
)
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import settings
from ..database import get_db
from ..ml import simulate_evaluation
from ..models.child import Child
from ..models.evaluation import Evaluation
from ..models.user import User
from ..shared.security import get_current_user
from .schemas import EvaluationResponse, EvaluationsListResponse
from .storage import save_image_to_storage

router = APIRouter(prefix="/api/v1/evaluations", tags=["evaluations"])


async def get_child_with_validation(
    child_id: uuid.UUID,
    user: User,
    db: AsyncSession,
) -> Child:
    """Get and validate a child for evaluation.

    Validates that:
    - The child exists and is not deleted
    - The child belongs to the current user
    - The child has consent given

    Args:
        child_id: The UUID of the child.
        user: The authenticated user.
        db: Database session.

    Returns:
        The validated Child model.

    Raises:
        HTTPException: If validation fails.
    """
    result = await db.execute(
        select(Child).where(
            Child.id == child_id,
            Child.deleted_at.is_(None),
        )
    )
    child = result.scalar_one_or_none()

    if child is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Child not found",
        )

    # Validate ownership
    if child.parent_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to create evaluations for this child",
        )

    # Validate consent
    if not child.consent_given:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Consent must be given for the child before creating evaluations",
        )

    return child


def get_file_extension(filename: str | None, content_type: str | None) -> str:
    """Get file extension from filename or content type.

    Args:
        filename: Original filename.
        content_type: MIME content type.

    Returns:
        File extension without dot.
    """
    if filename and "." in filename:
        return filename.rsplit(".", 1)[1].lower()

    # Fallback to content type mapping
    content_type_map = {
        "image/jpeg": "jpg",
        "image/jpg": "jpg",
        "image/png": "png",
        "image/gif": "gif",
        "image/webp": "webp",
    }

    if content_type:
        return content_type_map.get(content_type, "jpg")

    return "jpg"


def validate_image_file(file: UploadFile) -> None:
    """Validate that the uploaded file is an image.

    Args:
        file: The uploaded file.

    Raises:
        HTTPException: If the file is not a valid image.
    """
    allowed_types = {
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/gif",
        "image/webp",
    }

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file type. Allowed types: {', '.join(allowed_types)}",
        )


@router.post(
    "",
    response_model=EvaluationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_evaluation(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    child_id: uuid.UUID = Form(...),
    image: UploadFile = File(...),
) -> Evaluation:
    """Create a new anemia evaluation for a child.

    This endpoint receives a child_id and an image file, saves the image to
    local storage, runs the evaluation (simulation mode for now), and
    returns the evaluation result.

    Args:
        db: Database session.
        current_user: The authenticated user.
        child_id: UUID of the child to evaluate (form field).
        image: Image file for evaluation (multipart file upload).

    Returns:
        The created evaluation with diagnosis, probability, and risk_level.

    Raises:
        HTTPException: If child not found, unauthorized, or invalid image.
    """
    # Validate user consent
    if not current_user.consent_given:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User must give consent before creating evaluations",
        )

    # Validate child
    child = await get_child_with_validation(child_id, current_user, db)

    # Validate image file
    validate_image_file(image)

    # Read image data
    image_data = await image.read()

    if len(image_data) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image file is empty",
        )

    # Get file extension
    extension = get_file_extension(image.filename, image.content_type)

    # Save image to storage
    image_path = await save_image_to_storage(image_data, child.id, extension)

    # Run evaluation (simulation mode for now)
    if settings.simulation_mode:
        simulation_result = simulate_evaluation()

        # Create evaluation record
        evaluation = Evaluation(
            child_id=child.id,
            user_id=current_user.id,
            image_path=image_path,
            diagnosis=simulation_result.diagnosis,
            probability=simulation_result.probability,
            risk_level=simulation_result.risk_level,
            is_simulation=simulation_result.is_simulation,
            evaluated_at=simulation_result.evaluated_at,
        )
    else:
        # TODO: Implement real ML model inference
        # For now, fall back to simulation
        simulation_result = simulate_evaluation()

        evaluation = Evaluation(
            child_id=child.id,
            user_id=current_user.id,
            image_path=image_path,
            diagnosis=simulation_result.diagnosis,
            probability=simulation_result.probability,
            risk_level=simulation_result.risk_level,
            is_simulation=True,  # Mark as simulation since ML model not ready
            evaluated_at=simulation_result.evaluated_at,
        )

    db.add(evaluation)
    await db.commit()
    await db.refresh(evaluation)

    return evaluation


@router.get(
    "",
    response_model=EvaluationsListResponse,
)
async def list_evaluations(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    child_id: uuid.UUID | None = Query(
        default=None, description="Filter by child ID"
    ),
    skip: int = Query(default=0, ge=0, description="Number of records to skip"),
    limit: int = Query(
        default=10, ge=1, le=100, description="Max number of records to return"
    ),
) -> EvaluationsListResponse:
    """List evaluations for the authenticated user's children.

    Returns evaluations ordered by evaluated_at descending (newest first).
    Only returns evaluations for children belonging to the current user.

    Args:
        db: Database session.
        current_user: The authenticated user.
        child_id: Optional filter by child ID.
        skip: Number of records to skip (for pagination).
        limit: Maximum number of records to return (1-100).

    Returns:
        List of evaluations with pagination metadata.

    Raises:
        HTTPException: If child_id is provided but not found or not owned by user.
    """
    # Get all children IDs for the current user
    children_query = select(Child.id).where(
        Child.parent_id == current_user.id,
        Child.deleted_at.is_(None),
    )

    if child_id is not None:
        # If child_id is provided, validate it exists and belongs to user
        result = await db.execute(
            select(Child).where(
                Child.id == child_id,
                Child.deleted_at.is_(None),
            )
        )
        child = result.scalar_one_or_none()

        if child is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Child not found",
            )

        if child.parent_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to view evaluations for this child",
            )

        # Filter by specific child
        children_ids = [child_id]
    else:
        # Get all children IDs for the user
        result = await db.execute(children_query)
        children_ids = list(result.scalars().all())

    # Base query: filter by children IDs and not deleted
    base_query = select(Evaluation).where(
        Evaluation.child_id.in_(children_ids),
        Evaluation.deleted_at.is_(None),
    )

    # Get total count
    count_query = select(func.count()).select_from(base_query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Get paginated results ordered by evaluated_at descending
    evaluations_query = (
        base_query.order_by(Evaluation.evaluated_at.desc()).offset(skip).limit(limit)
    )
    result = await db.execute(evaluations_query)
    evaluations = result.scalars().all()

    return EvaluationsListResponse(
        evaluations=list(evaluations),
        total=total,
        skip=skip,
        limit=limit,
    )
