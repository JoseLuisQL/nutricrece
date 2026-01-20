"""Evaluations router for anemia evaluation management."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import settings
from ..database import get_db
from ..ml import simulate_evaluation
from ..models.child import Child
from ..models.evaluation import Evaluation
from ..models.user import User
from ..shared.security import get_current_user
from .schemas import EvaluationResponse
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
