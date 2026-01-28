"""Users router for user management."""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth.schemas import UserResponse
from ..database import get_db
from ..models.user import User
from ..shared.security import get_current_user, hash_password, verify_password
from .schemas import ChangePasswordRequest, UpdateConsentRequest, UpdateProfileRequest

router = APIRouter(prefix="/api/v1/users", tags=["users"])


@router.get(
    "/me",
    response_model=UserResponse,
)
async def get_current_user_profile(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    """Get the current authenticated user's profile.

    Args:
        current_user: The authenticated user.

    Returns:
        The user data.
    """
    return current_user


@router.put(
    "/me/consent",
    response_model=UserResponse,
)
async def update_consent(
    request: UpdateConsentRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    """Update the current user's consent status.

    When consent is given, the consent_date is automatically set to the current time.
    When consent is revoked, the consent_date is cleared.

    Args:
        request: Consent update data.
        db: Database session.
        current_user: The authenticated user.

    Returns:
        The updated user data.
    """
    current_user.consent_given = request.consent_given

    if request.consent_given:
        # Set consent_date when consent is given
        current_user.consent_date = datetime.now(UTC)
    else:
        # Clear consent_date when consent is revoked
        current_user.consent_date = None

    await db.commit()
    await db.refresh(current_user)

    return current_user


@router.put(
    "/me",
    response_model=UserResponse,
)
async def update_profile(
    request: UpdateProfileRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    """Update the current user's profile information.

    Args:
        request: Profile update data (first_name and/or last_name).
        db: Database session.
        current_user: The authenticated user.

    Returns:
        The updated user data.
    """
    if request.first_name is not None:
        current_user.first_name = request.first_name
    if request.last_name is not None:
        current_user.last_name = request.last_name

    await db.commit()
    await db.refresh(current_user)

    return current_user


@router.put(
    "/me/password",
    response_model=UserResponse,
)
async def change_password(
    request: ChangePasswordRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    """Change the current user's password.

    Args:
        request: Password change data with current and new password.
        db: Database session.
        current_user: The authenticated user.

    Returns:
        The updated user data.

    Raises:
        HTTPException: If the current password is incorrect.
    """
    # Verify current password
    if not verify_password(request.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )

    # Hash and set new password
    current_user.password_hash = hash_password(request.new_password)

    await db.commit()
    await db.refresh(current_user)

    return current_user
