"""Tests for users endpoints."""

from datetime import UTC, datetime

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User
from app.shared.security import create_access_token, hash_password


async def create_test_user(
    db: AsyncSession,
    email: str = "user@example.com",
    consent_given: bool = False,
    consent_date: datetime | None = None,
) -> User:
    """Create a test user and return it."""
    user = User(
        email=email,
        password_hash=hash_password("testpassword123"),
        first_name="Test",
        last_name="User",
        consent_given=consent_given,
        consent_date=consent_date,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


def get_auth_header(user: User) -> dict[str, str]:
    """Get authorization header for a user."""
    token = create_access_token(data={"sub": str(user.id)})
    return {"Authorization": f"Bearer {token}"}


class TestUpdateConsent:
    """Tests for PUT /api/v1/users/me/consent endpoint."""

    @pytest.mark.asyncio
    async def test_update_consent_give_consent_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test giving consent updates consent_given and sets consent_date."""
        user = await create_test_user(test_db, consent_given=False)

        response = await client.put(
            "/api/v1/users/me/consent",
            json={"consent_given": True},
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["consent_given"] is True
        assert data["consent_date"] is not None

    @pytest.mark.asyncio
    async def test_update_consent_revoke_consent_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test revoking consent updates consent_given and clears consent_date."""
        user = await create_test_user(
            test_db, consent_given=True, consent_date=datetime.now(UTC)
        )

        response = await client.put(
            "/api/v1/users/me/consent",
            json={"consent_given": False},
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["consent_given"] is False
        assert data["consent_date"] is None

    @pytest.mark.asyncio
    async def test_update_consent_persists_to_database(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that consent updates are persisted to database."""
        user = await create_test_user(test_db, consent_given=False)

        await client.put(
            "/api/v1/users/me/consent",
            json={"consent_given": True},
            headers=get_auth_header(user),
        )

        # Refresh from database
        await test_db.refresh(user)

        assert user.consent_given is True
        assert user.consent_date is not None

    @pytest.mark.asyncio
    async def test_update_consent_unauthenticated_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that updating consent without authentication fails."""
        response = await client.put(
            "/api/v1/users/me/consent",
            json={"consent_given": True},
        )

        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_update_consent_invalid_token_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that updating consent with invalid token fails."""
        response = await client.put(
            "/api/v1/users/me/consent",
            json={"consent_given": True},
            headers={"Authorization": "Bearer invalid_token"},
        )

        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_update_consent_missing_consent_given_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that consent_given field is required."""
        user = await create_test_user(test_db)

        response = await client.put(
            "/api/v1/users/me/consent",
            json={},
            headers=get_auth_header(user),
        )

        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_update_consent_returns_full_user_data(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that response includes all user fields."""
        user = await create_test_user(test_db, consent_given=False)

        response = await client.put(
            "/api/v1/users/me/consent",
            json={"consent_given": True},
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert "email" in data
        assert "role" in data
        assert "first_name" in data
        assert "last_name" in data
        assert "is_active" in data
        assert "consent_given" in data
        assert "consent_date" in data
