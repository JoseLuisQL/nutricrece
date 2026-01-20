"""Tests for consent validation utilities."""

import uuid
from datetime import UTC, date, datetime, timedelta

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.child import Child, Gender
from app.models.user import User
from app.shared.consent import get_child_with_consent, require_user_consent
from app.shared.security import hash_password


async def create_test_user(
    db: AsyncSession,
    email: str = "user@example.com",
    consent_given: bool = True,
) -> User:
    """Create a test user and return it."""
    user = User(
        email=email,
        password_hash=hash_password("testpassword123"),
        first_name="Test",
        last_name="User",
        consent_given=consent_given,
        consent_date=datetime.now(UTC) if consent_given else None,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def create_test_child(
    db: AsyncSession,
    parent_id: uuid.UUID,
    name: str = "TestChild",
    consent_given: bool = True,
    deleted_at: datetime | None = None,
) -> Child:
    """Create a test child and return it."""
    birth_date = date.today() - timedelta(days=5 * 365)
    child = Child(
        parent_id=parent_id,
        created_by=parent_id,
        name=name,
        birth_date=birth_date,
        gender=Gender.male,
        is_active=True,
        consent_given=consent_given,
        consent_date=datetime.now(UTC) if consent_given else None,
        deleted_at=deleted_at,
    )
    db.add(child)
    await db.commit()
    await db.refresh(child)
    return child


class TestRequireUserConsent:
    """Tests for require_user_consent function."""

    @pytest.mark.asyncio
    async def test_require_user_consent_passes_with_consent(
        self, test_db: AsyncSession
    ):
        """Test that require_user_consent passes when user has consent."""
        user = await create_test_user(test_db, consent_given=True)

        # Should not raise
        require_user_consent(user)

    @pytest.mark.asyncio
    async def test_require_user_consent_raises_without_consent(
        self, test_db: AsyncSession
    ):
        """Test that require_user_consent raises HTTPException without consent."""
        from fastapi import HTTPException

        user = await create_test_user(test_db, consent_given=False)

        with pytest.raises(HTTPException) as exc_info:
            require_user_consent(user)

        assert exc_info.value.status_code == 403
        assert "User must give consent" in exc_info.value.detail


class TestGetChildWithConsent:
    """Tests for get_child_with_consent function."""

    @pytest.mark.asyncio
    async def test_get_child_with_consent_returns_child(
        self, test_db: AsyncSession
    ):
        """Test that get_child_with_consent returns child when consent is given."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id, consent_given=True)

        result = await get_child_with_consent(child.id, test_db)

        assert result.id == child.id
        assert result.name == child.name

    @pytest.mark.asyncio
    async def test_get_child_with_consent_raises_when_no_consent(
        self, test_db: AsyncSession
    ):
        """Test that get_child_with_consent raises HTTPException when no consent."""
        from fastapi import HTTPException

        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id, consent_given=False)

        with pytest.raises(HTTPException) as exc_info:
            await get_child_with_consent(child.id, test_db)

        assert exc_info.value.status_code == 403
        assert "Consent must be given for the child" in exc_info.value.detail

    @pytest.mark.asyncio
    async def test_get_child_with_consent_raises_when_not_found(
        self, test_db: AsyncSession
    ):
        """Test get_child_with_consent raises HTTPException when child not found."""
        from fastapi import HTTPException

        random_id = uuid.uuid4()

        with pytest.raises(HTTPException) as exc_info:
            await get_child_with_consent(random_id, test_db)

        assert exc_info.value.status_code == 404
        assert "Child not found" in exc_info.value.detail

    @pytest.mark.asyncio
    async def test_get_child_with_consent_raises_when_deleted(
        self, test_db: AsyncSession
    ):
        """Test get_child_with_consent raises HTTPException when child is deleted."""
        from fastapi import HTTPException

        user = await create_test_user(test_db)
        child = await create_test_child(
            test_db, user.id, consent_given=True, deleted_at=datetime.now(UTC)
        )

        with pytest.raises(HTTPException) as exc_info:
            await get_child_with_consent(child.id, test_db)

        assert exc_info.value.status_code == 404
        assert "Child not found" in exc_info.value.detail
