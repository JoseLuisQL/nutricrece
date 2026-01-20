"""Children router for child (patient) management."""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models.child import Child
from ..models.user import User
from ..shared.audit import log_action
from ..shared.security import get_current_user
from .schemas import ChildrenListResponse, ChildResponse, CreateChildRequest

router = APIRouter(prefix="/api/v1/children", tags=["children"])


@router.post(
    "",
    response_model=ChildResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_child(
    request: Request,
    child_data: CreateChildRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> Child:
    """Register a new child (patient) for the authenticated user.

    Args:
        request: The FastAPI request object.
        child_data: Child data with name, birth_date, gender, and consent_given.
        db: Database session.
        current_user: The authenticated parent user.

    Returns:
        The created child data.

    Raises:
        HTTPException: If user has not given consent.
    """
    # Validate user consent before creating a child
    if not current_user.consent_given:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User must give consent before registering children",
        )

    # Create new child associated with the current user
    child = Child(
        parent_id=current_user.id,
        created_by=current_user.id,
        name=child_data.name,
        birth_date=child_data.birth_date,
        gender=child_data.gender,
        consent_given=child_data.consent_given,
        consent_date=datetime.now(UTC) if child_data.consent_given else None,
    )

    db.add(child)

    # Log the create action for audit
    await log_action(
        db=db,
        request=request,
        action="create",
        user_id=current_user.id,
        entity_type="child",
        entity_id=child.id,
        new_values={
            "name": child_data.name,
            "birth_date": str(child_data.birth_date),
            "gender": child_data.gender.value,
        },
    )

    await db.commit()
    await db.refresh(child)

    return child


@router.get(
    "",
    response_model=ChildrenListResponse,
)
async def list_children(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(default=0, ge=0, description="Number of records to skip"),
    limit: int = Query(
        default=10, ge=1, le=100, description="Max number of records to return"
    ),
) -> ChildrenListResponse:
    """List all children (patients) for the authenticated user.

    Only returns active children (is_active=True, deleted_at=None).

    Args:
        db: Database session.
        current_user: The authenticated parent user.
        skip: Number of records to skip (for pagination).
        limit: Maximum number of records to return (1-100).

    Returns:
        List of children with pagination metadata.
    """
    # Base query: filter by parent_id, active, and not deleted
    base_query = select(Child).where(
        Child.parent_id == current_user.id,
        Child.is_active == True,  # noqa: E712
        Child.deleted_at.is_(None),
    )

    # Get total count
    count_query = select(func.count()).select_from(base_query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Get paginated results ordered by creation date (newest first)
    children_query = (
        base_query.order_by(Child.created_at.desc()).offset(skip).limit(limit)
    )
    result = await db.execute(children_query)
    children = result.scalars().all()

    return ChildrenListResponse(
        children=list(children),
        total=total,
        skip=skip,
        limit=limit,
    )
