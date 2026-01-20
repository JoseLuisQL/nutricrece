"""Tests for auth endpoints."""

import pytest
from httpx import AsyncClient
from jose import jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.refresh_token import RefreshToken
from app.models.user import User, UserRole
from app.shared.security import hash_password


class TestRegister:
    """Tests for POST /api/v1/auth/register endpoint."""

    @pytest.mark.asyncio
    async def test_register_success(self, client: AsyncClient, test_db: AsyncSession):
        """Test successful user registration."""
        response = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "password": "securepassword123",
                "first_name": "John",
                "last_name": "Doe",
            },
        )

        assert response.status_code == 201
        data = response.json()
        assert data["email"] == "test@example.com"
        assert data["first_name"] == "John"
        assert data["last_name"] == "Doe"
        assert data["role"] == UserRole.parent.value
        assert data["is_active"] is True
        assert data["consent_given"] is False
        assert "password" not in data
        assert "password_hash" not in data
        assert "id" in data

    @pytest.mark.asyncio
    async def test_register_creates_user_in_database(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that registration creates user in the database."""
        response = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "dbtest@example.com",
                "password": "securepassword123",
                "first_name": "Jane",
                "last_name": "Doe",
            },
        )

        assert response.status_code == 201

        # Verify user exists in database
        result = await test_db.execute(
            select(User).where(User.email == "dbtest@example.com")
        )
        user = result.scalar_one_or_none()

        assert user is not None
        assert user.email == "dbtest@example.com"
        assert user.first_name == "Jane"
        assert user.last_name == "Doe"
        assert user.password_hash.startswith("$2b$")  # bcrypt hash

    @pytest.mark.asyncio
    async def test_register_duplicate_email_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that registering with existing email fails."""
        # Create first user
        response1 = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "duplicate@example.com",
                "password": "password123",
                "first_name": "First",
                "last_name": "User",
            },
        )
        assert response1.status_code == 201

        # Try to create second user with same email
        response2 = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "duplicate@example.com",
                "password": "different_password",
                "first_name": "Second",
                "last_name": "User",
            },
        )

        assert response2.status_code == 400
        assert response2.json()["detail"] == "Email already registered"

    @pytest.mark.asyncio
    async def test_register_invalid_email_fails(self, client: AsyncClient):
        """Test that invalid email format is rejected."""
        response = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "not-an-email",
                "password": "password123",
                "first_name": "Test",
                "last_name": "User",
            },
        )

        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    async def test_register_short_password_fails(self, client: AsyncClient):
        """Test that password shorter than 8 chars is rejected."""
        response = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "password": "short",
                "first_name": "Test",
                "last_name": "User",
            },
        )

        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    async def test_register_empty_first_name_fails(self, client: AsyncClient):
        """Test that empty first name is rejected."""
        response = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "password": "password123",
                "first_name": "",
                "last_name": "User",
            },
        )

        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    async def test_register_empty_last_name_fails(self, client: AsyncClient):
        """Test that empty last name is rejected."""
        response = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "password": "password123",
                "first_name": "Test",
                "last_name": "",
            },
        )

        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    async def test_register_missing_fields_fails(self, client: AsyncClient):
        """Test that missing required fields are rejected."""
        response = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
            },
        )

        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    async def test_register_password_is_hashed(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that password is hashed, not stored in plain text."""
        plain_password = "myplainpassword"

        response = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "hashtest@example.com",
                "password": plain_password,
                "first_name": "Hash",
                "last_name": "Test",
            },
        )

        assert response.status_code == 201

        # Get user from database
        result = await test_db.execute(
            select(User).where(User.email == "hashtest@example.com")
        )
        user = result.scalar_one_or_none()

        assert user is not None
        assert user.password_hash != plain_password
        assert user.password_hash.startswith("$2b$")  # bcrypt hash

    @pytest.mark.asyncio
    async def test_register_default_role_is_parent(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that new users get 'parent' role by default."""
        response = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "roletest@example.com",
                "password": "password123",
                "first_name": "Role",
                "last_name": "Test",
            },
        )

        assert response.status_code == 201
        data = response.json()
        assert data["role"] == "parent"


class TestLogin:
    """Tests for POST /api/v1/auth/login endpoint."""

    @pytest.mark.asyncio
    async def test_login_success(self, client: AsyncClient, test_db: AsyncSession):
        """Test successful user login."""
        # First register a user
        await client.post(
            "/api/v1/auth/register",
            json={
                "email": "logintest@example.com",
                "password": "securepassword123",
                "first_name": "Login",
                "last_name": "Test",
            },
        )

        # Then login
        response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "logintest@example.com",
                "password": "securepassword123",
            },
        )

        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "refresh_token" in data
        assert data["token_type"] == "bearer"

    @pytest.mark.asyncio
    async def test_login_returns_valid_jwt_tokens(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that login returns valid JWT tokens."""
        # Register a user
        await client.post(
            "/api/v1/auth/register",
            json={
                "email": "jwttest@example.com",
                "password": "securepassword123",
                "first_name": "JWT",
                "last_name": "Test",
            },
        )

        # Login
        response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "jwttest@example.com",
                "password": "securepassword123",
            },
        )

        data = response.json()

        # Verify access token is valid JWT
        access_payload = jwt.decode(
            data["access_token"],
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        assert "sub" in access_payload
        assert access_payload["type"] == "access"

        # Verify refresh token is valid JWT
        refresh_payload = jwt.decode(
            data["refresh_token"],
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        assert "sub" in refresh_payload
        assert refresh_payload["type"] == "refresh"
        assert "jti" in refresh_payload

    @pytest.mark.asyncio
    async def test_login_stores_refresh_token_in_database(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that login stores the refresh token in the database."""
        # Register a user
        await client.post(
            "/api/v1/auth/register",
            json={
                "email": "refreshdb@example.com",
                "password": "securepassword123",
                "first_name": "Refresh",
                "last_name": "DB",
            },
        )

        # Login
        response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "refreshdb@example.com",
                "password": "securepassword123",
            },
        )

        data = response.json()

        # Decode refresh token to get jti
        refresh_payload = jwt.decode(
            data["refresh_token"],
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        jti = refresh_payload.get("jti")

        # Check that refresh token is stored in database
        result = await test_db.execute(
            select(RefreshToken).where(RefreshToken.token_hash == jti)
        )
        db_token = result.scalar_one_or_none()

        assert db_token is not None
        assert db_token.revoked_at is None

    @pytest.mark.asyncio
    async def test_login_updates_last_login(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that login updates the user's last_login field."""
        # Register a user
        await client.post(
            "/api/v1/auth/register",
            json={
                "email": "lastlogin@example.com",
                "password": "securepassword123",
                "first_name": "Last",
                "last_name": "Login",
            },
        )

        # Verify last_login is initially None
        result = await test_db.execute(
            select(User).where(User.email == "lastlogin@example.com")
        )
        user_before = result.scalar_one_or_none()
        assert user_before.last_login is None

        # Login
        await client.post(
            "/api/v1/auth/login",
            json={
                "email": "lastlogin@example.com",
                "password": "securepassword123",
            },
        )

        # Refresh the session to get updated user
        await test_db.refresh(user_before)

        # Verify last_login is now set
        assert user_before.last_login is not None

    @pytest.mark.asyncio
    async def test_login_wrong_email_fails(self, client: AsyncClient):
        """Test that login with non-existent email fails."""
        response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "nonexistent@example.com",
                "password": "password123",
            },
        )

        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid email or password"

    @pytest.mark.asyncio
    async def test_login_wrong_password_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that login with wrong password fails."""
        # Register a user
        await client.post(
            "/api/v1/auth/register",
            json={
                "email": "wrongpass@example.com",
                "password": "correctpassword",
                "first_name": "Wrong",
                "last_name": "Pass",
            },
        )

        # Try to login with wrong password
        response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "wrongpass@example.com",
                "password": "incorrectpassword",
            },
        )

        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid email or password"

    @pytest.mark.asyncio
    async def test_login_inactive_user_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that login with inactive user fails."""
        # Create an inactive user directly in the database
        user = User(
            email="inactive@example.com",
            password_hash=hash_password("password123"),
            first_name="Inactive",
            last_name="User",
            is_active=False,
        )
        test_db.add(user)
        await test_db.commit()

        # Try to login
        response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "inactive@example.com",
                "password": "password123",
            },
        )

        assert response.status_code == 401
        assert response.json()["detail"] == "User account is inactive"

    @pytest.mark.asyncio
    async def test_login_deleted_user_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that login with soft-deleted user fails."""
        from datetime import UTC, datetime

        # Create a deleted user directly in the database
        user = User(
            email="deleted@example.com",
            password_hash=hash_password("password123"),
            first_name="Deleted",
            last_name="User",
            deleted_at=datetime.now(UTC),
        )
        test_db.add(user)
        await test_db.commit()

        # Try to login
        response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "deleted@example.com",
                "password": "password123",
            },
        )

        assert response.status_code == 401
        assert response.json()["detail"] == "User account has been deleted"

    @pytest.mark.asyncio
    async def test_login_invalid_email_format_fails(self, client: AsyncClient):
        """Test that login with invalid email format fails."""
        response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "not-an-email",
                "password": "password123",
            },
        )

        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    async def test_login_missing_fields_fails(self, client: AsyncClient):
        """Test that login with missing fields fails."""
        response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "test@example.com",
            },
        )

        assert response.status_code == 422  # Validation error


class TestRefresh:
    """Tests for POST /api/v1/auth/refresh endpoint."""

    @pytest.mark.asyncio
    async def test_refresh_success(self, client: AsyncClient, test_db: AsyncSession):
        """Test successful token refresh."""
        # Register and login a user
        await client.post(
            "/api/v1/auth/register",
            json={
                "email": "refresh@example.com",
                "password": "securepassword123",
                "first_name": "Refresh",
                "last_name": "Test",
            },
        )

        login_response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "refresh@example.com",
                "password": "securepassword123",
            },
        )
        tokens = login_response.json()

        # Refresh tokens
        response = await client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": tokens["refresh_token"]},
        )

        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "refresh_token" in data
        assert data["token_type"] == "bearer"
        # New refresh token should have a different JTI (even if created in same second)
        old_payload = jwt.decode(
            tokens["refresh_token"],
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        new_payload = jwt.decode(
            data["refresh_token"],
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        assert new_payload["jti"] != old_payload["jti"]

    @pytest.mark.asyncio
    async def test_refresh_returns_valid_jwt_tokens(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that refresh returns valid JWT tokens."""
        # Register and login
        await client.post(
            "/api/v1/auth/register",
            json={
                "email": "refreshjwt@example.com",
                "password": "securepassword123",
                "first_name": "Refresh",
                "last_name": "JWT",
            },
        )

        login_response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "refreshjwt@example.com",
                "password": "securepassword123",
            },
        )
        tokens = login_response.json()

        # Refresh tokens
        response = await client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": tokens["refresh_token"]},
        )

        data = response.json()

        # Verify access token is valid JWT
        access_payload = jwt.decode(
            data["access_token"],
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        assert "sub" in access_payload
        assert access_payload["type"] == "access"

        # Verify refresh token is valid JWT
        refresh_payload = jwt.decode(
            data["refresh_token"],
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        assert "sub" in refresh_payload
        assert refresh_payload["type"] == "refresh"
        assert "jti" in refresh_payload

    @pytest.mark.asyncio
    async def test_refresh_revokes_old_token(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that refresh revokes the old refresh token."""
        # Register and login
        await client.post(
            "/api/v1/auth/register",
            json={
                "email": "revoketest@example.com",
                "password": "securepassword123",
                "first_name": "Revoke",
                "last_name": "Test",
            },
        )

        login_response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "revoketest@example.com",
                "password": "securepassword123",
            },
        )
        tokens = login_response.json()

        # Decode to get jti
        old_payload = jwt.decode(
            tokens["refresh_token"],
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        old_jti = old_payload.get("jti")

        # Refresh tokens
        await client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": tokens["refresh_token"]},
        )

        # Check that old token is revoked in database
        result = await test_db.execute(
            select(RefreshToken).where(RefreshToken.token_hash == old_jti)
        )
        old_db_token = result.scalar_one_or_none()

        assert old_db_token is not None
        assert old_db_token.revoked_at is not None

    @pytest.mark.asyncio
    async def test_refresh_stores_new_token_in_database(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that refresh stores the new refresh token in the database."""
        # Register and login
        await client.post(
            "/api/v1/auth/register",
            json={
                "email": "newtoken@example.com",
                "password": "securepassword123",
                "first_name": "New",
                "last_name": "Token",
            },
        )

        login_response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "newtoken@example.com",
                "password": "securepassword123",
            },
        )
        tokens = login_response.json()

        # Refresh tokens
        response = await client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": tokens["refresh_token"]},
        )

        new_tokens = response.json()

        # Decode to get new jti
        new_payload = jwt.decode(
            new_tokens["refresh_token"],
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        new_jti = new_payload.get("jti")

        # Check new token exists in database
        result = await test_db.execute(
            select(RefreshToken).where(RefreshToken.token_hash == new_jti)
        )
        new_db_token = result.scalar_one_or_none()

        assert new_db_token is not None
        assert new_db_token.revoked_at is None

    @pytest.mark.asyncio
    async def test_refresh_with_revoked_token_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that using a revoked refresh token fails."""
        # Register and login
        await client.post(
            "/api/v1/auth/register",
            json={
                "email": "revokedtoken@example.com",
                "password": "securepassword123",
                "first_name": "Revoked",
                "last_name": "Token",
            },
        )

        login_response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "revokedtoken@example.com",
                "password": "securepassword123",
            },
        )
        tokens = login_response.json()
        old_refresh_token = tokens["refresh_token"]

        # Refresh tokens once (revokes old token)
        await client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": old_refresh_token},
        )

        # Try to use the old (now revoked) token again
        response = await client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": old_refresh_token},
        )

        assert response.status_code == 401
        assert response.json()["detail"] == "Refresh token not found or already revoked"

    @pytest.mark.asyncio
    async def test_refresh_with_invalid_token_fails(self, client: AsyncClient):
        """Test that refresh with invalid token fails."""
        response = await client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": "invalid.token.here"},
        )

        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid or expired refresh token"

    @pytest.mark.asyncio
    async def test_refresh_with_access_token_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that using an access token for refresh fails."""
        # Register and login
        await client.post(
            "/api/v1/auth/register",
            json={
                "email": "accesstoken@example.com",
                "password": "securepassword123",
                "first_name": "Access",
                "last_name": "Token",
            },
        )

        login_response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "accesstoken@example.com",
                "password": "securepassword123",
            },
        )
        tokens = login_response.json()

        # Try to use access token as refresh token
        response = await client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": tokens["access_token"]},
        )

        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid or expired refresh token"

    @pytest.mark.asyncio
    async def test_refresh_with_inactive_user_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that refresh fails if user is now inactive."""
        # Create user and login
        await client.post(
            "/api/v1/auth/register",
            json={
                "email": "inactiverefresh@example.com",
                "password": "securepassword123",
                "first_name": "Inactive",
                "last_name": "Refresh",
            },
        )

        login_response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "inactiverefresh@example.com",
                "password": "securepassword123",
            },
        )
        tokens = login_response.json()

        # Deactivate the user
        result = await test_db.execute(
            select(User).where(User.email == "inactiverefresh@example.com")
        )
        user = result.scalar_one_or_none()
        user.is_active = False
        await test_db.commit()

        # Try to refresh
        response = await client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": tokens["refresh_token"]},
        )

        assert response.status_code == 401
        assert response.json()["detail"] == "User account is inactive"

    @pytest.mark.asyncio
    async def test_refresh_with_deleted_user_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that refresh fails if user is now deleted."""
        from datetime import UTC, datetime

        # Create user and login
        await client.post(
            "/api/v1/auth/register",
            json={
                "email": "deletedrefresh@example.com",
                "password": "securepassword123",
                "first_name": "Deleted",
                "last_name": "Refresh",
            },
        )

        login_response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "deletedrefresh@example.com",
                "password": "securepassword123",
            },
        )
        tokens = login_response.json()

        # Soft-delete the user
        result = await test_db.execute(
            select(User).where(User.email == "deletedrefresh@example.com")
        )
        user = result.scalar_one_or_none()
        user.deleted_at = datetime.now(UTC)
        await test_db.commit()

        # Try to refresh
        response = await client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": tokens["refresh_token"]},
        )

        assert response.status_code == 401
        assert response.json()["detail"] == "User account has been deleted"

    @pytest.mark.asyncio
    async def test_refresh_missing_refresh_token_fails(self, client: AsyncClient):
        """Test that refresh with missing token fails."""
        response = await client.post(
            "/api/v1/auth/refresh",
            json={},
        )

        assert response.status_code == 422  # Validation error
