"""Middleware for the API."""

import uuid
from collections.abc import Awaitable, Callable

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp

from ..database import async_session_maker
from .audit import create_audit_log

# Actions to audit based on route patterns and methods
# For unauthenticated actions or when we can get user info from response
AUDIT_ROUTES: dict[tuple[str, str], tuple[str, str]] = {
    # (method, route) -> (action, entity_type)
    ("POST", "/api/v1/auth/login"): ("login", "user"),
    ("POST", "/api/v1/auth/register"): ("create", "user"),
    ("POST", "/api/v1/auth/logout"): ("logout", "user"),
}


def get_action_for_route(method: str, path: str) -> tuple[str, str] | None:
    """Determine the audit action for a given route.

    Args:
        method: HTTP method (GET, POST, PUT, DELETE, etc.).
        path: Request path.

    Returns:
        Tuple of (action, entity_type) if the route should be audited, None otherwise.
    """
    return AUDIT_ROUTES.get((method, path))


def get_client_ip(request: Request) -> str | None:
    """Extract client IP address from request.

    Handles X-Forwarded-For header for proxied requests.

    Args:
        request: The incoming request.

    Returns:
        Client IP address or None.
    """
    x_forwarded_for = request.headers.get("x-forwarded-for")
    if x_forwarded_for:
        return x_forwarded_for.split(",")[0].strip()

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


class AuditMiddleware(BaseHTTPMiddleware):
    """Middleware to log authentication-related actions for audit purposes.

    This middleware captures login, logout, and register actions.
    Other sensitive actions (create, update, delete) are logged by
    the endpoints themselves using the audit service.
    """

    def __init__(self, app: ASGIApp) -> None:
        """Initialize the audit middleware.

        Args:
            app: The ASGI application.
        """
        super().__init__(app)

    async def dispatch(
        self, request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        """Process the request and log audit events for auth actions.

        Args:
            request: The incoming request.
            call_next: The next middleware/route handler.

        Returns:
            The response from the route handler.
        """
        # Determine if this route should be audited
        method = request.method
        path = request.url.path
        route_info = get_action_for_route(method, path)

        # If not an auditable action, just pass through
        if route_info is None:
            return await call_next(request)

        action, entity_type = route_info

        # Extract request metadata before calling handler
        ip_address = get_client_ip(request)
        user_agent = get_user_agent(request)

        # Call the actual handler
        response = await call_next(request)

        # Only log if the request was successful (2xx status)
        if 200 <= response.status_code < 300:
            # For auth actions, we log without user_id (for login/register)
            # or with user_id if available in request state (for logout)
            user_id: uuid.UUID | None = None
            if hasattr(request.state, "user_id"):
                user_id = request.state.user_id

            # Create audit log entry asynchronously
            try:
                async with async_session_maker() as db:
                    await create_audit_log(
                        db=db,
                        action=action,
                        user_id=user_id,
                        entity_type=entity_type,
                        ip_address=ip_address,
                        user_agent=user_agent,
                    )
                    await db.commit()
            except Exception:
                # Silently fail - don't break the response if audit logging fails
                pass

        return response
