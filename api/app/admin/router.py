"""Admin router for user management by administrators."""

import uuid
from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models.audit_log import AuditLog
from ..models.system_config import SystemConfig
from ..models.user import User, UserRole
from ..shared.audit import log_action
from ..shared.security import hash_password, require_admin
from .schemas import (
    AdminUserResponse,
    AuditLogsListResponse,
    CreateUserRequest,
    SystemConfigListResponse,
    SystemConfigResponse,
    UpdateConfigRequest,
    UpdateUserRequest,
    UsersListResponse,
)

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])


@router.post(
    "/users",
    response_model=AdminUserResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_user(
    http_request: Request,
    user_data: CreateUserRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> User:
    """Create a new technical user (health_tech, nutritionist, researcher).

    This endpoint is only accessible by admin users.

    Args:
        http_request: The FastAPI request object.
        user_data: User creation data with email, password, names, and role.
        db: Database session.
        admin: The authenticated admin user (validated by require_admin dependency).

    Returns:
        The created user data.

    Raises:
        HTTPException: If email is already registered.
    """
    # Check if email already exists
    result = await db.execute(select(User).where(User.email == user_data.email))
    existing_user = result.scalar_one_or_none()

    if existing_user is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    # Create new user with the specified role
    user = User(
        email=user_data.email,
        password_hash=hash_password(user_data.password),
        first_name=user_data.first_name,
        last_name=user_data.last_name,
        role=UserRole(user_data.role.value),  # Convert TechnicalUserRole to UserRole
    )

    db.add(user)

    # Log the create action for audit
    await log_action(
        db=db,
        request=http_request,
        action="create",
        user_id=admin.id,
        entity_type="user",
        entity_id=user.id,
        new_values={
            "email": user_data.email,
            "first_name": user_data.first_name,
            "last_name": user_data.last_name,
            "role": user_data.role.value,
        },
    )

    await db.commit()
    await db.refresh(user)

    return user


@router.get(
    "/users",
    response_model=UsersListResponse,
)
async def list_users(
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
    skip: int = Query(default=0, ge=0, description="Number of records to skip"),
    limit: int = Query(
        default=10, ge=1, le=100, description="Max number of records to return"
    ),
    role: UserRole | None = Query(default=None, description="Filter by user role"),
    is_active: bool | None = Query(default=None, description="Filter by active status"),
    include_deleted: bool = Query(
        default=False, description="Include soft-deleted users"
    ),
    search: str | None = Query(
        default=None, description="Search by email, first name, or last name"
    ),
) -> UsersListResponse:
    """List all users with pagination and filters.

    This endpoint is only accessible by admin users.

    Args:
        db: Database session.
        _admin: The authenticated admin user.
        skip: Number of records to skip (for pagination).
        limit: Maximum number of records to return (1-100).
        role: Optional filter by user role.
        is_active: Optional filter by active status.
        include_deleted: Whether to include soft-deleted users.
        search: Optional search term for email, first name, or last name.

    Returns:
        List of users with pagination metadata.
    """
    # Build base query
    base_query = select(User)

    # Apply filters
    if not include_deleted:
        base_query = base_query.where(User.deleted_at.is_(None))

    if role is not None:
        base_query = base_query.where(User.role == role)

    if is_active is not None:
        base_query = base_query.where(User.is_active == is_active)

    if search:
        search_term = f"%{search}%"
        base_query = base_query.where(
            or_(
                User.email.ilike(search_term),
                User.first_name.ilike(search_term),
                User.last_name.ilike(search_term),
            )
        )

    # Get total count
    count_query = select(func.count()).select_from(base_query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Get paginated results ordered by creation date (newest first)
    users_query = base_query.order_by(User.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(users_query)
    users = result.scalars().all()

    return UsersListResponse(
        users=list(users),
        total=total,
        skip=skip,
        limit=limit,
    )


@router.get(
    "/users/{user_id}",
    response_model=AdminUserResponse,
)
async def get_user(
    user_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> User:
    """Get a specific user by ID.

    This endpoint is only accessible by admin users.

    Args:
        user_id: The UUID of the user to retrieve.
        db: Database session.
        _admin: The authenticated admin user.

    Returns:
        The user data.

    Raises:
        HTTPException: If user is not found.
    """
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    return user


@router.put(
    "/users/{user_id}",
    response_model=AdminUserResponse,
)
async def update_user(
    http_request: Request,
    user_id: uuid.UUID,
    update_data: UpdateUserRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> User:
    """Update a user's information.

    This endpoint is only accessible by admin users.

    Args:
        http_request: The FastAPI request object.
        user_id: The UUID of the user to update.
        update_data: The update data.
        db: Database session.
        admin: The authenticated admin user.

    Returns:
        The updated user data.

    Raises:
        HTTPException: If user is not found or email is already taken.
    """
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    # Capture old values for audit log
    old_values: dict[str, object] = {
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "role": user.role.value if user.role else None,
        "is_active": user.is_active,
    }

    # Prevent admin from deactivating themselves
    if update_data.is_active is False and user.id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot deactivate your own account",
        )

    # Track new values for audit
    new_values: dict[str, object] = {}

    # Check if email is being changed and if it's already taken
    if update_data.email is not None and update_data.email != user.email:
        existing_result = await db.execute(
            select(User).where(User.email == update_data.email)
        )
        existing_user = existing_result.scalar_one_or_none()
        if existing_user is not None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered",
            )
        user.email = update_data.email
        new_values["email"] = update_data.email

    # Update other fields if provided
    if update_data.first_name is not None:
        user.first_name = update_data.first_name
        new_values["first_name"] = update_data.first_name

    if update_data.last_name is not None:
        user.last_name = update_data.last_name
        new_values["last_name"] = update_data.last_name

    if update_data.role is not None:
        user.role = update_data.role
        new_values["role"] = update_data.role.value

    if update_data.is_active is not None:
        user.is_active = update_data.is_active
        new_values["is_active"] = update_data.is_active

    # Log the update action for audit
    await log_action(
        db=db,
        request=http_request,
        action="update",
        user_id=admin.id,
        entity_type="user",
        entity_id=user_id,
        old_values=old_values,
        new_values=new_values,
    )

    await db.commit()
    await db.refresh(user)

    return user


@router.delete(
    "/users/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_user(
    http_request: Request,
    user_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> None:
    """Soft delete a user.

    This endpoint is only accessible by admin users.
    Sets deleted_at timestamp instead of actually deleting the user.

    Args:
        http_request: The FastAPI request object.
        user_id: The UUID of the user to delete.
        db: Database session.
        admin: The authenticated admin user.

    Raises:
        HTTPException: If user is not found or trying to delete self.
    """
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    # Prevent admin from deleting themselves
    if user.id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your own account",
        )

    # Soft delete by setting deleted_at
    user.deleted_at = datetime.now(UTC)
    user.is_active = False

    # Log the delete action for audit
    await log_action(
        db=db,
        request=http_request,
        action="delete",
        user_id=admin.id,
        entity_type="user",
        entity_id=user_id,
    )

    await db.commit()


# System Configuration Endpoints

# Define valid configuration keys and their value validators
VALID_CONFIG_KEYS = {
    "simulation_mode": {
        "type": bool,
        "description": "Enable/disable simulation mode for evaluations",
    },
    "ml_threshold": {
        "type": float,
        "description": "ML model probability threshold for positive diagnosis (0-100)",
        "min": 0.0,
        "max": 100.0,
    },
    "max_evaluations_per_day": {
        "type": int,
        "description": "Maximum evaluations per child per day",
        "min": 1,
        "max": 100,
    },
    "data_retention_days": {
        "type": int,
        "description": "Number of days to retain evaluation data",
        "min": 30,
        "max": 3650,
    },
    "require_consent": {
        "type": bool,
        "description": "Require consent before evaluations",
    },
}


def validate_config_value(key: str, value: object) -> tuple[bool, str]:
    """Validate a configuration value against its expected type and constraints.

    Args:
        key: The configuration key.
        value: The value to validate.

    Returns:
        Tuple of (is_valid, error_message).
    """
    if key not in VALID_CONFIG_KEYS:
        return True, ""  # Unknown keys are allowed with any value

    config_spec = VALID_CONFIG_KEYS[key]
    expected_type = config_spec["type"]

    # Type validation
    if expected_type is bool:
        if not isinstance(value, bool):
            return False, f"Value must be a boolean for key '{key}'"
    elif expected_type is int:
        if not isinstance(value, int) or isinstance(value, bool):
            return False, f"Value must be an integer for key '{key}'"
    elif expected_type is float:
        if not isinstance(value, (int, float)) or isinstance(value, bool):
            return False, f"Value must be a number for key '{key}'"

    # Range validation for numeric types
    if expected_type in (int, float) and isinstance(value, (int, float)):
        if "min" in config_spec and value < config_spec["min"]:
            return False, f"Value must be >= {config_spec['min']} for key '{key}'"
        if "max" in config_spec and value > config_spec["max"]:
            return False, f"Value must be <= {config_spec['max']} for key '{key}'"

    return True, ""


@router.get(
    "/config",
    response_model=SystemConfigListResponse,
)
async def list_configs(
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> SystemConfigListResponse:
    """List all system configurations.

    This endpoint is only accessible by admin users.

    Args:
        db: Database session.
        _admin: The authenticated admin user.

    Returns:
        List of all system configurations.
    """
    result = await db.execute(select(SystemConfig).order_by(SystemConfig.key))
    configs = result.scalars().all()

    return SystemConfigListResponse(configs=list(configs))


@router.put(
    "/config/{key}",
    response_model=SystemConfigResponse,
)
async def update_config(
    http_request: Request,
    key: str,
    config_data: UpdateConfigRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
) -> SystemConfig:
    """Update or create a system configuration value.

    This endpoint is only accessible by admin users.

    Args:
        http_request: The FastAPI request object.
        key: The configuration key to update.
        config_data: The update request with new value and optional description.
        db: Database session.
        admin: The authenticated admin user.

    Returns:
        The updated or created configuration.

    Raises:
        HTTPException: If the value is invalid for the key.
    """
    # Validate the value
    is_valid, error_message = validate_config_value(key, config_data.value)
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=error_message,
        )

    # Try to find existing config
    result = await db.execute(select(SystemConfig).where(SystemConfig.key == key))
    config = result.scalar_one_or_none()

    old_value = None
    if config is None:
        # Create new config
        description = config_data.description
        if description is None and key in VALID_CONFIG_KEYS:
            description = VALID_CONFIG_KEYS[key]["description"]

        config = SystemConfig(
            key=key,
            value=config_data.value,
            description=description,
            updated_by=admin.id,
            updated_at=datetime.now(UTC),
        )
        db.add(config)
    else:
        # Update existing config
        old_value = config.value
        config.value = config_data.value
        if config_data.description is not None:
            config.description = config_data.description
        config.updated_by = admin.id
        config.updated_at = datetime.now(UTC)

    # Log the update action for audit
    await log_action(
        db=db,
        request=http_request,
        action="update",
        user_id=admin.id,
        entity_type="system_config",
        old_values={"value": old_value} if old_value is not None else None,
        new_values={"key": key, "value": config_data.value},
    )

    await db.commit()
    await db.refresh(config)

    return config


# Audit Log Endpoints


@router.get(
    "/audit-logs",
    response_model=AuditLogsListResponse,
)
async def list_audit_logs(
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
    skip: int = Query(default=0, ge=0, description="Number of records to skip"),
    limit: int = Query(
        default=10, ge=1, le=100, description="Max number of records to return"
    ),
    user_id: uuid.UUID | None = Query(
        default=None, description="Filter by user ID who performed the action"
    ),
    action: str | None = Query(
        default=None, description="Filter by action type (login, logout, create, etc.)"
    ),
    entity_type: str | None = Query(
        default=None, description="Filter by entity type (user, child, etc.)"
    ),
    date_from: datetime | None = Query(
        default=None, description="Filter logs from this date (inclusive)"
    ),
    date_to: datetime | None = Query(
        default=None, description="Filter logs until this date (inclusive)"
    ),
) -> AuditLogsListResponse:
    """List audit logs with filters and pagination.

    This endpoint is only accessible by admin users.

    Args:
        db: Database session.
        _admin: The authenticated admin user.
        skip: Number of records to skip (for pagination).
        limit: Maximum number of records to return (1-100).
        user_id: Optional filter by user who performed the action.
        action: Optional filter by action type.
        entity_type: Optional filter by entity type.
        date_from: Optional filter for logs from this date.
        date_to: Optional filter for logs until this date.

    Returns:
        List of audit logs with pagination metadata.
    """
    # Build base query
    base_query = select(AuditLog)

    # Apply filters
    if user_id is not None:
        base_query = base_query.where(AuditLog.user_id == user_id)

    if action is not None:
        base_query = base_query.where(AuditLog.action == action)

    if entity_type is not None:
        base_query = base_query.where(AuditLog.entity_type == entity_type)

    if date_from is not None:
        base_query = base_query.where(AuditLog.created_at >= date_from)

    if date_to is not None:
        base_query = base_query.where(AuditLog.created_at <= date_to)

    # Get total count
    count_query = select(func.count()).select_from(base_query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Get paginated results ordered by creation date (newest first)
    logs_query = (
        base_query.order_by(AuditLog.created_at.desc()).offset(skip).limit(limit)
    )
    result = await db.execute(logs_query)
    logs = result.scalars().all()

    return AuditLogsListResponse(
        logs=list(logs),
        total=total,
        skip=skip,
        limit=limit,
    )
