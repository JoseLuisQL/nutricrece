"""Tests for admin endpoints."""

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, UserRole
from app.shared.security import hash_password


class TestAdminCreateUser:
    """Tests for POST /api/v1/admin/users endpoint."""

    async def _create_admin_user(self, test_db: AsyncSession) -> tuple[User, str]:
        """Helper to create an admin user and get their auth token."""
        from app.shared.security import create_access_token

        admin = User(
            email="admin@example.com",
            password_hash=hash_password("adminpassword"),
            first_name="Admin",
            last_name="User",
            role=UserRole.admin,
        )
        test_db.add(admin)
        await test_db.commit()
        await test_db.refresh(admin)

        token = create_access_token(data={"sub": str(admin.id)})
        return admin, token

    async def _create_regular_user(self, test_db: AsyncSession) -> tuple[User, str]:
        """Helper to create a regular (parent) user and get their auth token."""
        from app.shared.security import create_access_token

        user = User(
            email="parent@example.com",
            password_hash=hash_password("parentpassword"),
            first_name="Parent",
            last_name="User",
            role=UserRole.parent,
        )
        test_db.add(user)
        await test_db.commit()
        await test_db.refresh(user)

        token = create_access_token(data={"sub": str(user.id)})
        return user, token

    @pytest.mark.asyncio
    async def test_create_health_tech_user_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test successful creation of health_tech user by admin."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "healthtech@example.com",
                "password": "securepassword123",
                "first_name": "Health",
                "last_name": "Tech",
                "role": "health_tech",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 201
        data = response.json()
        assert data["email"] == "healthtech@example.com"
        assert data["first_name"] == "Health"
        assert data["last_name"] == "Tech"
        assert data["role"] == "health_tech"
        assert data["is_active"] is True
        assert "password" not in data
        assert "password_hash" not in data
        assert "id" in data

    @pytest.mark.asyncio
    async def test_create_nutritionist_user_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test successful creation of nutritionist user by admin."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "nutritionist@example.com",
                "password": "securepassword123",
                "first_name": "Nutri",
                "last_name": "Expert",
                "role": "nutritionist",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 201
        data = response.json()
        assert data["role"] == "nutritionist"

    @pytest.mark.asyncio
    async def test_create_researcher_user_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test successful creation of researcher user by admin."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "researcher@example.com",
                "password": "securepassword123",
                "first_name": "Research",
                "last_name": "Scientist",
                "role": "researcher",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 201
        data = response.json()
        assert data["role"] == "researcher"

    @pytest.mark.asyncio
    async def test_create_user_stores_in_database(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that created user is stored in the database with correct data."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "dbtest@example.com",
                "password": "securepassword123",
                "first_name": "DB",
                "last_name": "Test",
                "role": "health_tech",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 201

        # Verify user exists in database
        result = await test_db.execute(
            select(User).where(User.email == "dbtest@example.com")
        )
        user = result.scalar_one_or_none()

        assert user is not None
        assert user.email == "dbtest@example.com"
        assert user.first_name == "DB"
        assert user.last_name == "Test"
        assert user.role == UserRole.health_tech
        assert user.password_hash.startswith("$2b$")  # bcrypt hash

    @pytest.mark.asyncio
    async def test_create_user_requires_admin_role(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that non-admin users cannot create technical users."""
        _user, token = await self._create_regular_user(test_db)

        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "newuser@example.com",
                "password": "securepassword123",
                "first_name": "New",
                "last_name": "User",
                "role": "health_tech",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 403
        assert response.json()["detail"] == "Admin access required"

    @pytest.mark.asyncio
    async def test_create_user_requires_authentication(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that unauthenticated users cannot create technical users."""
        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "newuser@example.com",
                "password": "securepassword123",
                "first_name": "New",
                "last_name": "User",
                "role": "health_tech",
            },
        )

        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_create_user_duplicate_email_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that creating a user with an existing email fails."""
        _admin, token = await self._create_admin_user(test_db)

        # Create first user
        await client.post(
            "/api/v1/admin/users",
            json={
                "email": "duplicate@example.com",
                "password": "securepassword123",
                "first_name": "First",
                "last_name": "User",
                "role": "health_tech",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        # Try to create second user with same email
        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "duplicate@example.com",
                "password": "differentpassword",
                "first_name": "Second",
                "last_name": "User",
                "role": "nutritionist",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 400
        assert response.json()["detail"] == "Email already registered"

    @pytest.mark.asyncio
    async def test_create_user_invalid_role_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that creating a user with invalid role fails (e.g., parent, admin)."""
        _admin, token = await self._create_admin_user(test_db)

        # Try to create user with 'parent' role (not allowed via admin endpoint)
        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "parentrole@example.com",
                "password": "securepassword123",
                "first_name": "Parent",
                "last_name": "Role",
                "role": "parent",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    async def test_create_user_admin_role_not_allowed(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that creating an admin user via this endpoint is not allowed."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "adminrole@example.com",
                "password": "securepassword123",
                "first_name": "Admin",
                "last_name": "Role",
                "role": "admin",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    async def test_create_user_invalid_email_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that invalid email format is rejected."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "not-an-email",
                "password": "securepassword123",
                "first_name": "Test",
                "last_name": "User",
                "role": "health_tech",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    async def test_create_user_short_password_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that password shorter than 8 chars is rejected."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "test@example.com",
                "password": "short",
                "first_name": "Test",
                "last_name": "User",
                "role": "health_tech",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    async def test_create_user_empty_first_name_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that empty first name is rejected."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "test@example.com",
                "password": "securepassword123",
                "first_name": "",
                "last_name": "User",
                "role": "health_tech",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    async def test_create_user_missing_fields_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that missing required fields are rejected."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "test@example.com",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    async def test_create_user_password_is_hashed(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that password is hashed, not stored in plain text."""
        _admin, token = await self._create_admin_user(test_db)
        plain_password = "myplainpassword"

        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "hashtest@example.com",
                "password": plain_password,
                "first_name": "Hash",
                "last_name": "Test",
                "role": "health_tech",
            },
            headers={"Authorization": f"Bearer {token}"},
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
    async def test_health_tech_user_cannot_create_users(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that health_tech users cannot create other users."""
        from app.shared.security import create_access_token

        health_tech = User(
            email="healthtech@example.com",
            password_hash=hash_password("password123"),
            first_name="Health",
            last_name="Tech",
            role=UserRole.health_tech,
        )
        test_db.add(health_tech)
        await test_db.commit()
        await test_db.refresh(health_tech)

        token = create_access_token(data={"sub": str(health_tech.id)})

        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "newuser@example.com",
                "password": "securepassword123",
                "first_name": "New",
                "last_name": "User",
                "role": "nutritionist",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 403
        assert response.json()["detail"] == "Admin access required"

    @pytest.mark.asyncio
    async def test_nutritionist_cannot_create_users(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that nutritionist users cannot create other users."""
        from app.shared.security import create_access_token

        nutritionist = User(
            email="nutri@example.com",
            password_hash=hash_password("password123"),
            first_name="Nutri",
            last_name="User",
            role=UserRole.nutritionist,
        )
        test_db.add(nutritionist)
        await test_db.commit()
        await test_db.refresh(nutritionist)

        token = create_access_token(data={"sub": str(nutritionist.id)})

        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "newuser@example.com",
                "password": "securepassword123",
                "first_name": "New",
                "last_name": "User",
                "role": "researcher",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 403
        assert response.json()["detail"] == "Admin access required"

    @pytest.mark.asyncio
    async def test_researcher_cannot_create_users(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that researcher users cannot create other users."""
        from app.shared.security import create_access_token

        researcher = User(
            email="researcher@example.com",
            password_hash=hash_password("password123"),
            first_name="Research",
            last_name="User",
            role=UserRole.researcher,
        )
        test_db.add(researcher)
        await test_db.commit()
        await test_db.refresh(researcher)

        token = create_access_token(data={"sub": str(researcher.id)})

        response = await client.post(
            "/api/v1/admin/users",
            json={
                "email": "newuser@example.com",
                "password": "securepassword123",
                "first_name": "New",
                "last_name": "User",
                "role": "health_tech",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 403
        assert response.json()["detail"] == "Admin access required"
