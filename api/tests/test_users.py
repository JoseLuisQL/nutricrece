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


class TestUpdateProfile:
    """Tests for PUT /api/v1/users/me endpoint."""

    @pytest.mark.asyncio
    async def test_update_profile_first_name_only(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test updating only first_name."""
        user = await create_test_user(test_db)

        response = await client.put(
            "/api/v1/users/me",
            json={"first_name": "NewName"},
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["first_name"] == "NewName"
        assert data["last_name"] == "User"  # Unchanged

    @pytest.mark.asyncio
    async def test_update_profile_last_name_only(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test updating only last_name."""
        user = await create_test_user(test_db)

        response = await client.put(
            "/api/v1/users/me",
            json={"last_name": "NewLast"},
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["first_name"] == "Test"  # Unchanged
        assert data["last_name"] == "NewLast"

    @pytest.mark.asyncio
    async def test_update_profile_both_names(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test updating both first_name and last_name."""
        user = await create_test_user(test_db)

        response = await client.put(
            "/api/v1/users/me",
            json={"first_name": "NewFirst", "last_name": "NewLast"},
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["first_name"] == "NewFirst"
        assert data["last_name"] == "NewLast"

    @pytest.mark.asyncio
    async def test_update_profile_persists_to_database(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that profile updates are persisted to database."""
        user = await create_test_user(test_db)

        await client.put(
            "/api/v1/users/me",
            json={"first_name": "Updated"},
            headers=get_auth_header(user),
        )

        # Refresh from database
        await test_db.refresh(user)
        assert user.first_name == "Updated"

    @pytest.mark.asyncio
    async def test_update_profile_empty_name_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that empty name fails validation."""
        user = await create_test_user(test_db)

        response = await client.put(
            "/api/v1/users/me",
            json={"first_name": ""},
            headers=get_auth_header(user),
        )

        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_update_profile_unauthenticated_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that updating profile without authentication fails."""
        response = await client.put(
            "/api/v1/users/me",
            json={"first_name": "NewName"},
        )

        assert response.status_code == 401


class TestChangePassword:
    """Tests for PUT /api/v1/users/me/password endpoint."""

    @pytest.mark.asyncio
    async def test_change_password_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test changing password successfully."""
        user = await create_test_user(test_db)

        response = await client.put(
            "/api/v1/users/me/password",
            json={"current_password": "testpassword123", "new_password": "newpassword456"},
            headers=get_auth_header(user),
        )

        assert response.status_code == 200

    @pytest.mark.asyncio
    async def test_change_password_wrong_current_password(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that wrong current password fails."""
        user = await create_test_user(test_db)

        response = await client.put(
            "/api/v1/users/me/password",
            json={"current_password": "wrongpassword", "new_password": "newpassword456"},
            headers=get_auth_header(user),
        )

        assert response.status_code == 400
        assert response.json()["detail"] == "Current password is incorrect"

    @pytest.mark.asyncio
    async def test_change_password_new_password_too_short(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that new password must be at least 8 characters."""
        user = await create_test_user(test_db)

        response = await client.put(
            "/api/v1/users/me/password",
            json={"current_password": "testpassword123", "new_password": "short"},
            headers=get_auth_header(user),
        )

        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_change_password_can_login_with_new_password(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that after changing password, user can login with new password."""
        user = await create_test_user(test_db, email="changepass@example.com")

        # Change password
        await client.put(
            "/api/v1/users/me/password",
            json={"current_password": "testpassword123", "new_password": "newpassword456"},
            headers=get_auth_header(user),
        )

        # Login with new password
        response = await client.post(
            "/api/v1/auth/login",
            json={"email": "changepass@example.com", "password": "newpassword456"},
        )

        assert response.status_code == 200
        assert "access_token" in response.json()

    @pytest.mark.asyncio
    async def test_change_password_old_password_no_longer_works(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that after changing password, old password no longer works."""
        user = await create_test_user(test_db, email="oldpass@example.com")

        # Change password
        await client.put(
            "/api/v1/users/me/password",
            json={"current_password": "testpassword123", "new_password": "newpassword456"},
            headers=get_auth_header(user),
        )

        # Try to login with old password
        response = await client.post(
            "/api/v1/auth/login",
            json={"email": "oldpass@example.com", "password": "testpassword123"},
        )

        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_change_password_unauthenticated_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that changing password without authentication fails."""
        response = await client.put(
            "/api/v1/users/me/password",
            json={"current_password": "testpassword123", "new_password": "newpassword456"},
        )

        assert response.status_code == 401
