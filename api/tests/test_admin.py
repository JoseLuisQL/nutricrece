"""Tests for admin endpoints."""

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.system_config import SystemConfig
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
    async def test_create_parent_user_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that administrators can create parent users."""
        _admin, token = await self._create_admin_user(test_db)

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

        assert response.status_code == 201
        data = response.json()
        assert data["email"] == "parentrole@example.com"
        assert data["role"] == "parent"

        result = await test_db.execute(
            select(User).where(User.email == "parentrole@example.com")
        )
        user = result.scalar_one_or_none()
        assert user is not None
        assert user.role == UserRole.parent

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


class TestAdminListUsers:
    """Tests for GET /api/v1/admin/users endpoint."""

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

    async def _create_test_users(self, test_db: AsyncSession) -> list[User]:
        """Helper to create multiple test users."""
        users = []
        roles = [UserRole.parent, UserRole.health_tech, UserRole.nutritionist]
        for i, role in enumerate(roles):
            user = User(
                email=f"user{i}@example.com",
                password_hash=hash_password("password123"),
                first_name=f"User{i}",
                last_name="Test",
                role=role,
            )
            test_db.add(user)
            users.append(user)
        await test_db.commit()
        for user in users:
            await test_db.refresh(user)
        return users

    @pytest.mark.asyncio
    async def test_list_users_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test successful listing of users by admin."""
        _admin, token = await self._create_admin_user(test_db)
        await self._create_test_users(test_db)

        response = await client.get(
            "/api/v1/admin/users",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert "users" in data
        assert "total" in data
        assert "skip" in data
        assert "limit" in data
        assert data["total"] == 4  # admin + 3 test users

    @pytest.mark.asyncio
    async def test_list_users_pagination(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test pagination works correctly."""
        _admin, token = await self._create_admin_user(test_db)
        await self._create_test_users(test_db)

        response = await client.get(
            "/api/v1/admin/users?skip=0&limit=2",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert len(data["users"]) == 2
        assert data["total"] == 4
        assert data["skip"] == 0
        assert data["limit"] == 2

    @pytest.mark.asyncio
    async def test_list_users_filter_by_role(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test filtering users by role."""
        _admin, token = await self._create_admin_user(test_db)
        await self._create_test_users(test_db)

        response = await client.get(
            "/api/v1/admin/users?role=health_tech",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1
        assert data["users"][0]["role"] == "health_tech"

    @pytest.mark.asyncio
    async def test_list_users_filter_by_active_status(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test filtering users by active status."""
        _admin, token = await self._create_admin_user(test_db)
        users = await self._create_test_users(test_db)

        # Deactivate one user
        users[0].is_active = False
        await test_db.commit()

        response = await client.get(
            "/api/v1/admin/users?is_active=false",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1
        assert data["users"][0]["is_active"] is False

    @pytest.mark.asyncio
    async def test_list_users_search(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test searching users by name or email."""
        _admin, token = await self._create_admin_user(test_db)
        await self._create_test_users(test_db)

        response = await client.get(
            "/api/v1/admin/users?search=User1",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1
        assert data["users"][0]["first_name"] == "User1"

    @pytest.mark.asyncio
    async def test_list_users_excludes_deleted_by_default(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that deleted users are excluded by default."""
        from datetime import UTC, datetime

        _admin, token = await self._create_admin_user(test_db)
        users = await self._create_test_users(test_db)

        # Soft delete one user
        users[0].deleted_at = datetime.now(UTC)
        await test_db.commit()

        response = await client.get(
            "/api/v1/admin/users",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 3  # admin + 2 non-deleted users

    @pytest.mark.asyncio
    async def test_list_users_include_deleted(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test including deleted users when flag is set."""
        from datetime import UTC, datetime

        _admin, token = await self._create_admin_user(test_db)
        users = await self._create_test_users(test_db)

        # Soft delete one user
        users[0].deleted_at = datetime.now(UTC)
        await test_db.commit()

        response = await client.get(
            "/api/v1/admin/users?include_deleted=true",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 4  # admin + 3 test users (including deleted)

    @pytest.mark.asyncio
    async def test_list_users_requires_admin(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that non-admin users cannot list users."""
        from app.shared.security import create_access_token

        parent = User(
            email="parent@example.com",
            password_hash=hash_password("password123"),
            first_name="Parent",
            last_name="User",
            role=UserRole.parent,
        )
        test_db.add(parent)
        await test_db.commit()
        await test_db.refresh(parent)

        token = create_access_token(data={"sub": str(parent.id)})

        response = await client.get(
            "/api/v1/admin/users",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 403


class TestAdminGetUser:
    """Tests for GET /api/v1/admin/users/{id} endpoint."""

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

    @pytest.mark.asyncio
    async def test_get_user_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test successful retrieval of a user by ID."""
        _admin, token = await self._create_admin_user(test_db)

        target_user = User(
            email="target@example.com",
            password_hash=hash_password("password123"),
            first_name="Target",
            last_name="User",
            role=UserRole.health_tech,
        )
        test_db.add(target_user)
        await test_db.commit()
        await test_db.refresh(target_user)

        response = await client.get(
            f"/api/v1/admin/users/{target_user.id}",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "target@example.com"
        assert data["first_name"] == "Target"
        assert data["role"] == "health_tech"

    @pytest.mark.asyncio
    async def test_get_user_not_found(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test getting a non-existent user returns 404."""
        import uuid

        _admin, token = await self._create_admin_user(test_db)

        response = await client.get(
            f"/api/v1/admin/users/{uuid.uuid4()}",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 404
        assert response.json()["detail"] == "User not found"

    @pytest.mark.asyncio
    async def test_get_user_requires_admin(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that non-admin users cannot get user details."""
        from app.shared.security import create_access_token

        parent = User(
            email="parent@example.com",
            password_hash=hash_password("password123"),
            first_name="Parent",
            last_name="User",
            role=UserRole.parent,
        )
        test_db.add(parent)
        await test_db.commit()
        await test_db.refresh(parent)

        token = create_access_token(data={"sub": str(parent.id)})

        response = await client.get(
            f"/api/v1/admin/users/{parent.id}",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 403


class TestAdminUpdateUser:
    """Tests for PUT /api/v1/admin/users/{id} endpoint."""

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

    @pytest.mark.asyncio
    async def test_update_user_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test successful update of a user."""
        _admin, token = await self._create_admin_user(test_db)

        target_user = User(
            email="target@example.com",
            password_hash=hash_password("password123"),
            first_name="Target",
            last_name="User",
            role=UserRole.health_tech,
        )
        test_db.add(target_user)
        await test_db.commit()
        await test_db.refresh(target_user)

        response = await client.put(
            f"/api/v1/admin/users/{target_user.id}",
            json={
                "first_name": "Updated",
                "last_name": "Name",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["first_name"] == "Updated"
        assert data["last_name"] == "Name"

    @pytest.mark.asyncio
    async def test_update_user_email(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test updating user email."""
        _admin, token = await self._create_admin_user(test_db)

        target_user = User(
            email="target@example.com",
            password_hash=hash_password("password123"),
            first_name="Target",
            last_name="User",
            role=UserRole.health_tech,
        )
        test_db.add(target_user)
        await test_db.commit()
        await test_db.refresh(target_user)

        response = await client.put(
            f"/api/v1/admin/users/{target_user.id}",
            json={"email": "newemail@example.com"},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "newemail@example.com"

    @pytest.mark.asyncio
    async def test_update_user_duplicate_email_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test updating user with an existing email fails."""
        _admin, token = await self._create_admin_user(test_db)

        user1 = User(
            email="user1@example.com",
            password_hash=hash_password("password123"),
            first_name="User1",
            last_name="Test",
            role=UserRole.health_tech,
        )
        user2 = User(
            email="user2@example.com",
            password_hash=hash_password("password123"),
            first_name="User2",
            last_name="Test",
            role=UserRole.health_tech,
        )
        test_db.add(user1)
        test_db.add(user2)
        await test_db.commit()
        await test_db.refresh(user1)
        await test_db.refresh(user2)

        response = await client.put(
            f"/api/v1/admin/users/{user1.id}",
            json={"email": "user2@example.com"},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 400
        assert response.json()["detail"] == "Email already registered"

    @pytest.mark.asyncio
    async def test_update_user_role(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test updating user role."""
        _admin, token = await self._create_admin_user(test_db)

        target_user = User(
            email="target@example.com",
            password_hash=hash_password("password123"),
            first_name="Target",
            last_name="User",
            role=UserRole.health_tech,
        )
        test_db.add(target_user)
        await test_db.commit()
        await test_db.refresh(target_user)

        response = await client.put(
            f"/api/v1/admin/users/{target_user.id}",
            json={"role": "nutritionist"},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["role"] == "nutritionist"

    @pytest.mark.asyncio
    async def test_update_user_deactivate(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test deactivating a user."""
        _admin, token = await self._create_admin_user(test_db)

        target_user = User(
            email="target@example.com",
            password_hash=hash_password("password123"),
            first_name="Target",
            last_name="User",
            role=UserRole.health_tech,
        )
        test_db.add(target_user)
        await test_db.commit()
        await test_db.refresh(target_user)

        response = await client.put(
            f"/api/v1/admin/users/{target_user.id}",
            json={"is_active": False},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["is_active"] is False

    @pytest.mark.asyncio
    async def test_update_user_cannot_deactivate_self(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that admin cannot deactivate themselves."""
        admin, token = await self._create_admin_user(test_db)

        response = await client.put(
            f"/api/v1/admin/users/{admin.id}",
            json={"is_active": False},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 400
        assert response.json()["detail"] == "Cannot deactivate your own account"

    @pytest.mark.asyncio
    async def test_update_user_not_found(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test updating a non-existent user returns 404."""
        import uuid

        _admin, token = await self._create_admin_user(test_db)

        response = await client.put(
            f"/api/v1/admin/users/{uuid.uuid4()}",
            json={"first_name": "Updated"},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 404
        assert response.json()["detail"] == "User not found"

    @pytest.mark.asyncio
    async def test_update_user_requires_admin(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that non-admin users cannot update users."""
        from app.shared.security import create_access_token

        parent = User(
            email="parent@example.com",
            password_hash=hash_password("password123"),
            first_name="Parent",
            last_name="User",
            role=UserRole.parent,
        )
        test_db.add(parent)
        await test_db.commit()
        await test_db.refresh(parent)

        token = create_access_token(data={"sub": str(parent.id)})

        response = await client.put(
            f"/api/v1/admin/users/{parent.id}",
            json={"first_name": "Updated"},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 403


class TestAdminDeleteUser:
    """Tests for DELETE /api/v1/admin/users/{id} endpoint."""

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

    @pytest.mark.asyncio
    async def test_delete_user_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test successful soft deletion of a user."""
        _admin, token = await self._create_admin_user(test_db)

        target_user = User(
            email="target@example.com",
            password_hash=hash_password("password123"),
            first_name="Target",
            last_name="User",
            role=UserRole.health_tech,
        )
        test_db.add(target_user)
        await test_db.commit()
        await test_db.refresh(target_user)

        response = await client.delete(
            f"/api/v1/admin/users/{target_user.id}",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 204

        # Verify user is soft deleted
        await test_db.refresh(target_user)
        assert target_user.deleted_at is not None
        assert target_user.is_active is False

    @pytest.mark.asyncio
    async def test_delete_user_cannot_delete_self(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that admin cannot delete themselves."""
        admin, token = await self._create_admin_user(test_db)

        response = await client.delete(
            f"/api/v1/admin/users/{admin.id}",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 400
        assert response.json()["detail"] == "Cannot delete your own account"

    @pytest.mark.asyncio
    async def test_delete_user_not_found(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test deleting a non-existent user returns 404."""
        import uuid

        _admin, token = await self._create_admin_user(test_db)

        response = await client.delete(
            f"/api/v1/admin/users/{uuid.uuid4()}",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 404
        assert response.json()["detail"] == "User not found"

    @pytest.mark.asyncio
    async def test_delete_user_requires_admin(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that non-admin users cannot delete users."""
        from app.shared.security import create_access_token

        parent = User(
            email="parent@example.com",
            password_hash=hash_password("password123"),
            first_name="Parent",
            last_name="User",
            role=UserRole.parent,
        )
        test_db.add(parent)
        await test_db.commit()
        await test_db.refresh(parent)

        token = create_access_token(data={"sub": str(parent.id)})

        response = await client.delete(
            f"/api/v1/admin/users/{parent.id}",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 403

    @pytest.mark.asyncio
    async def test_delete_user_is_soft_delete(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that delete is a soft delete, not hard delete."""
        from sqlalchemy import select

        _admin, token = await self._create_admin_user(test_db)

        target_user = User(
            email="target@example.com",
            password_hash=hash_password("password123"),
            first_name="Target",
            last_name="User",
            role=UserRole.health_tech,
        )
        test_db.add(target_user)
        await test_db.commit()
        await test_db.refresh(target_user)

        user_id = target_user.id

        response = await client.delete(
            f"/api/v1/admin/users/{user_id}",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 204

        # Verify user still exists in database with deleted_at set
        result = await test_db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        assert user is not None
        assert user.deleted_at is not None


class TestAdminListConfigs:
    """Tests for GET /api/v1/admin/config endpoint."""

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

    @pytest.mark.asyncio
    async def test_list_configs_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test successful listing of system configs by admin."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.get(
            "/api/v1/admin/config",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert "configs" in data
        assert isinstance(data["configs"], list)

    @pytest.mark.asyncio
    async def test_list_configs_with_existing_configs(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test listing returns existing configs."""
        admin, token = await self._create_admin_user(test_db)

        # Create a config
        config = SystemConfig(
            key="test_config",
            value={"enabled": True},
            description="Test configuration",
            updated_by=admin.id,
        )
        test_db.add(config)
        await test_db.commit()

        response = await client.get(
            "/api/v1/admin/config",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert len(data["configs"]) >= 1
        assert any(c["key"] == "test_config" for c in data["configs"])

    @pytest.mark.asyncio
    async def test_list_configs_requires_admin(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that non-admin users cannot list configs."""
        from app.shared.security import create_access_token

        parent = User(
            email="parent@example.com",
            password_hash=hash_password("password123"),
            first_name="Parent",
            last_name="User",
            role=UserRole.parent,
        )
        test_db.add(parent)
        await test_db.commit()
        await test_db.refresh(parent)

        token = create_access_token(data={"sub": str(parent.id)})

        response = await client.get(
            "/api/v1/admin/config",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 403

    @pytest.mark.asyncio
    async def test_list_configs_requires_auth(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that unauthenticated users cannot list configs."""
        response = await client.get("/api/v1/admin/config")
        assert response.status_code == 401


class TestAdminUpdateConfig:
    """Tests for PUT /api/v1/admin/config/{key} endpoint."""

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

    @pytest.mark.asyncio
    async def test_create_config_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test successful creation of a new config."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.put(
            "/api/v1/admin/config/simulation_mode",
            json={"value": True},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["key"] == "simulation_mode"
        assert data["value"] is True
        assert data["description"] is not None

    @pytest.mark.asyncio
    async def test_update_existing_config(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test updating an existing config."""
        admin, token = await self._create_admin_user(test_db)

        # Create a config first
        config = SystemConfig(
            key="simulation_mode",
            value=False,
            description="Test",
            updated_by=admin.id,
        )
        test_db.add(config)
        await test_db.commit()

        # Update it
        response = await client.put(
            "/api/v1/admin/config/simulation_mode",
            json={"value": True},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["value"] is True
        assert data["updated_by"] == str(admin.id)

    @pytest.mark.asyncio
    async def test_update_config_with_description(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test updating config with a custom description."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.put(
            "/api/v1/admin/config/custom_setting",
            json={
                "value": {"key": "value"},
                "description": "Custom configuration",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["description"] == "Custom configuration"

    @pytest.mark.asyncio
    async def test_update_ml_threshold_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test updating ml_threshold with valid value."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.put(
            "/api/v1/admin/config/ml_threshold",
            json={"value": 75.5},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["value"] == 75.5

    @pytest.mark.asyncio
    async def test_update_ml_threshold_below_min_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that ml_threshold below 0 is rejected."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.put(
            "/api/v1/admin/config/ml_threshold",
            json={"value": -5.0},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 400
        assert "must be >=" in response.json()["detail"]

    @pytest.mark.asyncio
    async def test_update_ml_threshold_above_max_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that ml_threshold above 100 is rejected."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.put(
            "/api/v1/admin/config/ml_threshold",
            json={"value": 150.0},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 400
        assert "must be <=" in response.json()["detail"]

    @pytest.mark.asyncio
    async def test_update_simulation_mode_invalid_type_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that simulation_mode with non-boolean value is rejected."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.put(
            "/api/v1/admin/config/simulation_mode",
            json={"value": "not_a_boolean"},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 400
        assert "must be a boolean" in response.json()["detail"]

    @pytest.mark.asyncio
    async def test_update_max_evaluations_per_day_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test updating max_evaluations_per_day with valid value."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.put(
            "/api/v1/admin/config/max_evaluations_per_day",
            json={"value": 10},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["value"] == 10

    @pytest.mark.asyncio
    async def test_update_max_evaluations_per_day_invalid_type_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that max_evaluations_per_day with float value is rejected."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.put(
            "/api/v1/admin/config/max_evaluations_per_day",
            json={"value": 10.5},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 400
        assert "must be an integer" in response.json()["detail"]

    @pytest.mark.asyncio
    async def test_update_data_retention_days_below_min_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that data_retention_days below minimum is rejected."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.put(
            "/api/v1/admin/config/data_retention_days",
            json={"value": 10},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 400
        assert "must be >=" in response.json()["detail"]

    @pytest.mark.asyncio
    async def test_update_require_consent_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test updating require_consent setting."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.put(
            "/api/v1/admin/config/require_consent",
            json={"value": True},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["value"] is True

    @pytest.mark.asyncio
    async def test_update_config_requires_admin(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that non-admin users cannot update configs."""
        from app.shared.security import create_access_token

        parent = User(
            email="parent@example.com",
            password_hash=hash_password("password123"),
            first_name="Parent",
            last_name="User",
            role=UserRole.parent,
        )
        test_db.add(parent)
        await test_db.commit()
        await test_db.refresh(parent)

        token = create_access_token(data={"sub": str(parent.id)})

        response = await client.put(
            "/api/v1/admin/config/simulation_mode",
            json={"value": True},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 403

    @pytest.mark.asyncio
    async def test_update_config_requires_auth(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that unauthenticated users cannot update configs."""
        response = await client.put(
            "/api/v1/admin/config/simulation_mode",
            json={"value": True},
        )
        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_update_config_stores_updated_by(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that updated_by is correctly set to admin user ID."""
        admin, token = await self._create_admin_user(test_db)

        response = await client.put(
            "/api/v1/admin/config/simulation_mode",
            json={"value": True},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200

        # Verify in database
        result = await test_db.execute(
            select(SystemConfig).where(SystemConfig.key == "simulation_mode")
        )
        config = result.scalar_one_or_none()

        assert config is not None
        assert config.updated_by == admin.id
        assert config.updated_at is not None

    @pytest.mark.asyncio
    async def test_update_config_unknown_key_allowed(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that unknown config keys are allowed with any value."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.put(
            "/api/v1/admin/config/unknown_custom_key",
            json={"value": {"anything": "goes", "nested": [1, 2, 3]}},
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["key"] == "unknown_custom_key"
        assert data["value"] == {"anything": "goes", "nested": [1, 2, 3]}


class TestAdminAuditLogs:
    """Tests for GET /api/v1/admin/audit-logs endpoint."""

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

    async def _create_audit_log(
        self,
        test_db: AsyncSession,
        action: str,
        user_id=None,
        entity_type: str | None = None,
        entity_id=None,
        ip_address: str | None = None,
        user_agent: str | None = None,
        old_values: dict | None = None,
        new_values: dict | None = None,
    ):
        """Helper to create an audit log entry directly in the database."""
        from app.models.audit_log import AuditLog

        audit_log = AuditLog(
            action=action,
            user_id=user_id,
            entity_type=entity_type,
            entity_id=entity_id,
            ip_address=ip_address,
            user_agent=user_agent,
            old_values=old_values,
            new_values=new_values,
        )
        test_db.add(audit_log)
        await test_db.commit()
        await test_db.refresh(audit_log)
        return audit_log

    @pytest.mark.asyncio
    async def test_list_audit_logs_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test successful listing of audit logs by admin."""
        admin, token = await self._create_admin_user(test_db)

        # Create some audit logs
        await self._create_audit_log(
            test_db,
            action="login",
            user_id=admin.id,
            ip_address="192.168.1.1",
        )
        await self._create_audit_log(
            test_db,
            action="create",
            user_id=admin.id,
            entity_type="user",
            new_values={"email": "test@example.com"},
        )

        response = await client.get(
            "/api/v1/admin/audit-logs",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert "logs" in data
        assert "total" in data
        assert "skip" in data
        assert "limit" in data
        assert data["total"] >= 2
        assert len(data["logs"]) >= 2

    @pytest.mark.asyncio
    async def test_list_audit_logs_unauthorized(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that non-admin users cannot access audit logs."""
        _user, token = await self._create_regular_user(test_db)

        response = await client.get(
            "/api/v1/admin/audit-logs",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 403

    @pytest.mark.asyncio
    async def test_list_audit_logs_no_auth(
        self, client: AsyncClient
    ):
        """Test that unauthenticated users cannot access audit logs."""
        response = await client.get("/api/v1/admin/audit-logs")

        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_list_audit_logs_filter_by_user_id(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test filtering audit logs by user_id."""
        admin, token = await self._create_admin_user(test_db)

        # Create another user
        other_user = User(
            email="other@example.com",
            password_hash=hash_password("otherpassword"),
            first_name="Other",
            last_name="User",
            role=UserRole.parent,
        )
        test_db.add(other_user)
        await test_db.commit()
        await test_db.refresh(other_user)

        # Create audit logs for different users
        await self._create_audit_log(
            test_db, action="login", user_id=admin.id
        )
        await self._create_audit_log(
            test_db, action="login", user_id=other_user.id
        )

        response = await client.get(
            f"/api/v1/admin/audit-logs?user_id={admin.id}",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        # All logs should be for the admin user
        for log in data["logs"]:
            assert log["user_id"] == str(admin.id)

    @pytest.mark.asyncio
    async def test_list_audit_logs_filter_by_action(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test filtering audit logs by action type."""
        admin, token = await self._create_admin_user(test_db)

        # Create audit logs with different actions
        await self._create_audit_log(
            test_db, action="login", user_id=admin.id
        )
        await self._create_audit_log(
            test_db, action="create", user_id=admin.id
        )
        await self._create_audit_log(
            test_db, action="update", user_id=admin.id
        )

        response = await client.get(
            "/api/v1/admin/audit-logs?action=login",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        # All logs should have action "login"
        for log in data["logs"]:
            assert log["action"] == "login"

    @pytest.mark.asyncio
    async def test_list_audit_logs_filter_by_entity_type(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test filtering audit logs by entity_type."""
        admin, token = await self._create_admin_user(test_db)

        # Create audit logs with different entity types
        await self._create_audit_log(
            test_db, action="create", user_id=admin.id, entity_type="user"
        )
        await self._create_audit_log(
            test_db, action="create", user_id=admin.id, entity_type="child"
        )
        await self._create_audit_log(
            test_db, action="create", user_id=admin.id, entity_type="evaluation"
        )

        response = await client.get(
            "/api/v1/admin/audit-logs?entity_type=user",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        # All logs should have entity_type "user"
        for log in data["logs"]:
            assert log["entity_type"] == "user"

    @pytest.mark.asyncio
    async def test_list_audit_logs_filter_by_date_range(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test filtering audit logs by date range."""
        from datetime import UTC, datetime, timedelta
        from urllib.parse import quote

        admin, token = await self._create_admin_user(test_db)

        # Create an audit log
        await self._create_audit_log(
            test_db, action="login", user_id=admin.id
        )

        # Get logs from the last hour (use UTC for consistency)
        date_from = quote((datetime.now(UTC) - timedelta(hours=1)).isoformat())
        date_to = quote((datetime.now(UTC) + timedelta(hours=1)).isoformat())

        response = await client.get(
            f"/api/v1/admin/audit-logs?date_from={date_from}&date_to={date_to}",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] >= 1

    @pytest.mark.asyncio
    async def test_list_audit_logs_pagination(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test pagination of audit logs."""
        admin, token = await self._create_admin_user(test_db)

        # Create 5 audit logs
        for i in range(5):
            await self._create_audit_log(
                test_db, action=f"action_{i}", user_id=admin.id
            )

        # Get first page with limit 2
        response = await client.get(
            "/api/v1/admin/audit-logs?skip=0&limit=2",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert len(data["logs"]) == 2
        assert data["skip"] == 0
        assert data["limit"] == 2
        assert data["total"] >= 5

        # Get second page
        response = await client.get(
            "/api/v1/admin/audit-logs?skip=2&limit=2",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert len(data["logs"]) == 2
        assert data["skip"] == 2
        assert data["limit"] == 2

    @pytest.mark.asyncio
    async def test_list_audit_logs_response_fields(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that audit log response contains all expected fields."""
        import uuid

        admin, token = await self._create_admin_user(test_db)
        entity_id = uuid.uuid4()

        await self._create_audit_log(
            test_db,
            action="update",
            user_id=admin.id,
            entity_type="user",
            entity_id=entity_id,
            ip_address="10.0.0.1",
            user_agent="TestAgent/1.0",
            old_values={"email": "old@example.com"},
            new_values={"email": "new@example.com"},
        )

        response = await client.get(
            "/api/v1/admin/audit-logs",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert len(data["logs"]) >= 1

        # Find our specific log
        log = next(
            (entry for entry in data["logs"] if entry["entity_id"] == str(entity_id)),
            None,
        )
        assert log is not None
        assert "id" in log
        assert log["user_id"] == str(admin.id)
        assert log["action"] == "update"
        assert log["entity_type"] == "user"
        assert log["entity_id"] == str(entity_id)
        assert log["ip_address"] == "10.0.0.1"
        assert log["user_agent"] == "TestAgent/1.0"
        assert log["old_values"] == {"email": "old@example.com"}
        assert log["new_values"] == {"email": "new@example.com"}
        assert "created_at" in log

    @pytest.mark.asyncio
    async def test_list_audit_logs_ordered_by_newest_first(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that audit logs are ordered by created_at descending."""
        from datetime import datetime

        admin, token = await self._create_admin_user(test_db)

        # Create logs
        await self._create_audit_log(
            test_db, action="test_order_1", user_id=admin.id
        )
        await self._create_audit_log(
            test_db, action="test_order_2", user_id=admin.id
        )
        await self._create_audit_log(
            test_db, action="test_order_3", user_id=admin.id
        )

        response = await client.get(
            "/api/v1/admin/audit-logs",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()

        # Find our test logs
        our_logs = [
            entry for entry in data["logs"]
            if entry["action"] in ("test_order_1", "test_order_2", "test_order_3")
        ]

        assert len(our_logs) == 3

        # Verify that logs are sorted by created_at descending
        parsed_dates = [
            datetime.fromisoformat(log["created_at"].replace("Z", "+00:00"))
            for log in our_logs
        ]
        assert parsed_dates == sorted(parsed_dates, reverse=True)

    @pytest.mark.asyncio
    async def test_list_audit_logs_multiple_filters(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test combining multiple filters."""
        admin, token = await self._create_admin_user(test_db)

        # Create various audit logs
        await self._create_audit_log(
            test_db, action="create", user_id=admin.id, entity_type="user"
        )
        await self._create_audit_log(
            test_db, action="update", user_id=admin.id, entity_type="user"
        )
        await self._create_audit_log(
            test_db, action="create", user_id=admin.id, entity_type="child"
        )

        response = await client.get(
            f"/api/v1/admin/audit-logs?action=create&entity_type=user&user_id={admin.id}",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        # Should only get logs that match ALL filters
        for log in data["logs"]:
            assert log["action"] == "create"
            assert log["entity_type"] == "user"
            assert log["user_id"] == str(admin.id)

    @pytest.mark.asyncio
    async def test_list_audit_logs_empty_result(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test response when no audit logs match the filters."""
        admin, token = await self._create_admin_user(test_db)

        response = await client.get(
            "/api/v1/admin/audit-logs?action=nonexistent_action",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["logs"] == []
        assert data["total"] == 0

    @pytest.mark.asyncio
    async def test_list_audit_logs_limit_validation(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that limit is validated (1-100)."""
        _admin, token = await self._create_admin_user(test_db)

        # Test limit > 100
        response = await client.get(
            "/api/v1/admin/audit-logs?limit=101",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 422

        # Test limit < 1
        response = await client.get(
            "/api/v1/admin/audit-logs?limit=0",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_list_audit_logs_skip_validation(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that skip is validated (>= 0)."""
        _admin, token = await self._create_admin_user(test_db)

        response = await client.get(
            "/api/v1/admin/audit-logs?skip=-1",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 422
