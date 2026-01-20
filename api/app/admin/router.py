"""Admin router for user management by administrators."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models.user import User, UserRole
from ..shared.security import hash_password, require_admin
from .schemas import AdminUserResponse, CreateUserRequest

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])


@router.post(
    "/users",
    response_model=AdminUserResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_user(
    request: CreateUserRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> User:
    """Create a new technical user (health_tech, nutritionist, researcher).

    This endpoint is only accessible by admin users.

    Args:
        request: User creation data with email, password, names, and role.
        db: Database session.
        _admin: The authenticated admin user (validated by require_admin dependency).

    Returns:
        The created user data.

    Raises:
        HTTPException: If email is already registered.
    """
    # Check if email already exists
    result = await db.execute(select(User).where(User.email == request.email))
    existing_user = result.scalar_one_or_none()

    if existing_user is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    # Create new user with the specified role
    user = User(
        email=request.email,
        password_hash=hash_password(request.password),
        first_name=request.first_name,
        last_name=request.last_name,
        role=UserRole(request.role.value),  # Convert TechnicalUserRole to UserRole
    )

    db.add(user)
    await db.commit()
    await db.refresh(user)

    return user
