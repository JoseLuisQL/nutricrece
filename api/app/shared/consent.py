"""Consent validation utilities for GDPR compliance."""

import uuid
from typing import Annotated

from fastapi import Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models.child import Child
from ..models.user import User


def require_user_consent(user: User) -> None:
    """Validate that a user has given consent.

    Args:
        user: The user to check.

    Raises:
        HTTPException: If user has not given consent.
    """
    if not user.consent_given:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User must give consent before performing this action",
        )


async def get_child_with_consent(
    child_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Child:
    """Get a child by ID and validate that consent has been given.

    This dependency should be used for operations that require child consent,
    such as creating evaluations.

    Args:
        child_id: The UUID of the child.
        db: Database session.

    Returns:
        The Child model instance.

    Raises:
        HTTPException: If child not found, deleted, or consent not given.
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

    if not child.consent_given:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Consent must be given for the child before creating evaluations",
        )

    return child
