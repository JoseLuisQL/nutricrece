"""Tests for auth endpoints."""

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, UserRole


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
