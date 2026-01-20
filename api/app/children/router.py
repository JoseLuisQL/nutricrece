"""Children router for child (patient) management."""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models.child import Child
from ..models.user import User
from ..shared.security import get_current_user
from .schemas import ChildResponse, CreateChildRequest

router = APIRouter(prefix="/api/v1/children", tags=["children"])


@router.post(
    "",
    response_model=ChildResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_child(
    request: CreateChildRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> Child:
    """Register a new child (patient) for the authenticated user.

    Args:
        request: Child data with name, birth_date, gender, and consent_given.
        db: Database session.
        current_user: The authenticated parent user.

    Returns:
        The created child data.
    """
    # Create new child associated with the current user
    child = Child(
        parent_id=current_user.id,
        created_by=current_user.id,
        name=request.name,
        birth_date=request.birth_date,
        gender=request.gender,
        consent_given=request.consent_given,
        consent_date=datetime.now(UTC) if request.consent_given else None,
    )

    db.add(child)
    await db.commit()
    await db.refresh(child)

    return child
