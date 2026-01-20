"""Users router for user management."""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth.schemas import UserResponse
from ..database import get_db
from ..models.user import User
from ..shared.security import get_current_user
from .schemas import UpdateConsentRequest

router = APIRouter(prefix="/api/v1/users", tags=["users"])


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
