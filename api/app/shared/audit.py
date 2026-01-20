"""Audit logging service for tracking user actions."""

import uuid
from typing import Any

from fastapi import Request
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.audit_log import AuditLog

# Sensitive fields that should never be logged
SENSITIVE_FIELDS = frozenset({
    "password",
    "password_hash",
    "new_password",
    "old_password",
    "confirm_password",
    "token",
    "access_token",
    "refresh_token",
    "secret",
    "api_key",
    "authorization",
    "cookie",
    "session_id",
    "credit_card",
    "ssn",
    "social_security",
})


def sanitize_dict(data: dict[str, Any] | None) -> dict[str, Any] | None:
    """Remove sensitive fields from a dictionary.

    Args:
        data: Dictionary that may contain sensitive data.

    Returns:
        Sanitized dictionary with sensitive fields replaced by "[REDACTED]".
    """
    if data is None:
        return None

    sanitized = {}
    for key, value in data.items():
        key_lower = key.lower()
        if any(sensitive in key_lower for sensitive in SENSITIVE_FIELDS):
            sanitized[key] = "[REDACTED]"
        elif isinstance(value, dict):
            sanitized[key] = sanitize_dict(value)
        else:
            sanitized[key] = value
    return sanitized


def get_client_ip(request: Request) -> str | None:
    """Extract client IP address from request.

    Handles X-Forwarded-For header for proxied requests.

    Args:
        request: The incoming request.

    Returns:
        Client IP address or None.
    """
    # Check for X-Forwarded-For header (common with proxies/load balancers)
    x_forwarded_for = request.headers.get("x-forwarded-for")
    if x_forwarded_for:
        # Take the first IP in the chain (original client)
        return x_forwarded_for.split(",")[0].strip()

    # Fall back to direct client host
    if request.client:
        return request.client.host
    return None


def get_user_agent(request: Request) -> str | None:
    """Extract User-Agent header from request.

    Args:
        request: The incoming request.

    Returns:
        User-Agent string or None.
    """
    return request.headers.get("user-agent")


async def create_audit_log(
    db: AsyncSession,
    action: str,
    user_id: uuid.UUID | None = None,
    entity_type: str | None = None,
    entity_id: uuid.UUID | None = None,
    old_values: dict[str, Any] | None = None,
    new_values: dict[str, Any] | None = None,
    ip_address: str | None = None,
    user_agent: str | None = None,
) -> AuditLog:
    """Create an audit log entry.

    Args:
        db: Database session.
        action: The action being performed (login, logout, create, update, delete).
        user_id: ID of the user performing the action.
        entity_type: Type of entity being acted upon.
        entity_id: ID of the entity being acted upon.
        old_values: Previous values (for updates/deletes). Sensitive data is filtered.
        new_values: New values (for creates/updates). Sensitive data is filtered.
        ip_address: Client IP address.
        user_agent: Client User-Agent string.

    Returns:
        The created AuditLog instance.
    """
    # Sanitize values to remove sensitive data
    safe_old_values = sanitize_dict(old_values)
    safe_new_values = sanitize_dict(new_values)

    audit_log = AuditLog(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        old_values=safe_old_values,
        new_values=safe_new_values,
        ip_address=ip_address,
        user_agent=user_agent,
    )

    db.add(audit_log)
    # Note: We don't commit here - let the caller handle the transaction
    # This allows the audit log to be part of the same transaction as the action

    return audit_log


async def log_action(
    db: AsyncSession,
    request: Request,
    action: str,
    user_id: uuid.UUID | None = None,
    entity_type: str | None = None,
    entity_id: uuid.UUID | None = None,
    old_values: dict[str, Any] | None = None,
    new_values: dict[str, Any] | None = None,
) -> AuditLog:
    """Convenience function to log an action with request context.

    This function extracts IP address and User-Agent from the request
    and creates an audit log entry.

    Args:
        db: Database session.
        request: The FastAPI request object.
        action: The action being performed.
        user_id: ID of the user performing the action.
        entity_type: Type of entity being acted upon.
        entity_id: ID of the entity being acted upon.
        old_values: Previous values (for updates/deletes).
        new_values: New values (for creates/updates).

    Returns:
        The created AuditLog instance.
    """
    ip_address = get_client_ip(request)
    user_agent = get_user_agent(request)

    return await create_audit_log(
        db=db,
        action=action,
        user_id=user_id,
        entity_type=entity_type,
        entity_id=entity_id,
        old_values=old_values,
        new_values=new_values,
        ip_address=ip_address,
        user_agent=user_agent,
    )
