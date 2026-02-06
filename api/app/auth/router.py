"""Authentication router for user registration and login."""

from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from jose import jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import settings
from ..database import get_db
from ..models.password_reset import PasswordResetToken
from ..models.refresh_token import RefreshToken
from ..models.user import User
from ..shared.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    verify_password,
    verify_token,
)
from .schemas import (
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserResponse,
)

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])

PASSWORD_RESET_EXPIRY_MINUTES = 15


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
async def register(
    request: RegisterRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> User:
    """Register a new user.

    Args:
        request: Registration data with email, password, first_name, last_name.
        db: Database session.

    Returns:
        The created user data (without password).

    Raises:
        HTTPException: If email is already registered.
    """
    # Check if email already exists
    result = await db.execute(select(User).where(User.email == request.email))
    existing_user = result.scalar_one_or_none()

    if existing_user is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    # Create new user with hashed password
    user = User(
        email=request.email,
        password_hash=hash_password(request.password),
        first_name=request.first_name,
        last_name=request.last_name,
        consent_given=request.consent_given,
        consent_date=datetime.now(UTC) if request.consent_given else None,
    )

    db.add(user)
    await db.commit()
    await db.refresh(user)

    return user


@router.post(
    "/login",
    response_model=TokenResponse,
)
async def login(
    request: LoginRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> TokenResponse:
    """Login a user and return authentication tokens.

    Args:
        request: Login data with email and password.
        db: Database session.

    Returns:
        TokenResponse with access_token and refresh_token.

    Raises:
        HTTPException: If credentials are invalid.
    """
    # Find user by email
    result = await db.execute(select(User).where(User.email == request.email))
    user = result.scalar_one_or_none()

    if user is None or not verify_password(request.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Check if user is active
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is inactive",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Check if user is deleted
    if user.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account has been deleted",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Create tokens
    access_token = create_access_token(data={"sub": str(user.id)})
    refresh_token = create_refresh_token(data={"sub": str(user.id)})

    # Decode refresh token to get jti and expiration
    refresh_payload = jwt.decode(
        refresh_token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm]
    )
    refresh_jti = refresh_payload.get("jti")
    refresh_exp = datetime.fromtimestamp(refresh_payload.get("exp"), tz=UTC)

    # Store refresh token in database
    db_refresh_token = RefreshToken(
        user_id=user.id,
        token_hash=refresh_jti,  # Store JTI as the token identifier
        expires_at=refresh_exp,
    )
    db.add(db_refresh_token)

    # Update last_login
    user.last_login = datetime.now(UTC)

    await db.commit()

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
    )


@router.post(
    "/refresh",
    response_model=TokenResponse,
)
async def refresh(
    request: RefreshRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> TokenResponse:
    """Refresh authentication tokens using a valid refresh token.

    This endpoint implements token rotation: the old refresh token is revoked
    and a new one is issued along with a new access token.

    Args:
        request: Refresh token data.
        db: Database session.

    Returns:
        TokenResponse with new access_token and refresh_token.

    Raises:
        HTTPException: If the refresh token is invalid, expired, or revoked.
    """
    # Verify and decode the refresh token
    try:
        payload = verify_token(request.refresh_token, token_type="refresh")
    except HTTPException:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = payload.get("sub")
    jti = payload.get("jti")

    if not user_id or not jti:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Find the refresh token in the database
    result = await db.execute(
        select(RefreshToken).where(
            RefreshToken.token_hash == jti,
            RefreshToken.revoked_at.is_(None),
        )
    )
    db_token = result.scalar_one_or_none()

    if db_token is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token not found or already revoked",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Check if token has expired
    # Replace timezone for comparison (database may return naive datetime)
    expires_at = db_token.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=UTC)
    if expires_at < datetime.now(UTC):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token has expired",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Verify user still exists and is active
    user_result = await db.execute(
        select(User).where(User.id == db_token.user_id)
    )
    user = user_result.scalar_one_or_none()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is inactive",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if user.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account has been deleted",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Revoke the old refresh token (token rotation)
    db_token.revoked_at = datetime.now(UTC)

    # Create new tokens
    new_access_token = create_access_token(data={"sub": str(user.id)})
    new_refresh_token = create_refresh_token(data={"sub": str(user.id)})

    # Decode new refresh token to get jti and expiration
    new_refresh_payload = jwt.decode(
        new_refresh_token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm]
    )
    new_jti = new_refresh_payload.get("jti")
    new_exp = datetime.fromtimestamp(new_refresh_payload.get("exp"), tz=UTC)

    # Store new refresh token in database
    new_db_token = RefreshToken(
        user_id=user.id,
        token_hash=new_jti,
        expires_at=new_exp,
    )
    db.add(new_db_token)

    await db.commit()

    return TokenResponse(
        access_token=new_access_token,
        refresh_token=new_refresh_token,
    )


@router.post(
    "/forgot-password",
    response_model=ForgotPasswordResponse,
)
async def forgot_password(
    request: ForgotPasswordRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ForgotPasswordResponse:
    """Request a password reset code.

    Sends a 6-digit code to the user's email for password reset.
    The code expires in 15 minutes.

    Args:
        request: Email address for password reset.
        db: Database session.

    Returns:
        Confirmation message (always success to prevent email enumeration).
    """
    result = await db.execute(select(User).where(User.email == request.email))
    user = result.scalar_one_or_none()

    if user is not None and user.is_active and user.deleted_at is None:
        # Invalidate any existing reset tokens for this user
        existing_tokens = await db.execute(
            select(PasswordResetToken).where(
                PasswordResetToken.user_id == user.id,
                PasswordResetToken.used_at.is_(None),
            )
        )
        for token in existing_tokens.scalars():
            token.used_at = datetime.now(UTC)

        # Create new reset token
        reset_token = PasswordResetToken(
            user_id=user.id,
            expires_at=datetime.now(UTC) + timedelta(minutes=PASSWORD_RESET_EXPIRY_MINUTES),
        )
        db.add(reset_token)
        await db.commit()

        # TODO: Send email with reset code
        # For now, log the code (in production, send via email service)
        print(f"[PASSWORD RESET] Code for {request.email}: {reset_token.code}")

    # Always return success to prevent email enumeration
    return ForgotPasswordResponse(
        message="Si el correo existe, recibirás un código de recuperación",
        expires_in_minutes=PASSWORD_RESET_EXPIRY_MINUTES,
    )


@router.post(
    "/reset-password",
    response_model=UserResponse,
)
async def reset_password(
    request: ResetPasswordRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> User:
    """Reset password using the verification code.

    Args:
        request: Email, verification code, and new password.
        db: Database session.

    Returns:
        Updated user data.

    Raises:
        HTTPException: If code is invalid or expired.
    """
    # Find user
    result = await db.execute(select(User).where(User.email == request.email))
    user = result.scalar_one_or_none()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Código inválido o expirado",
        )

    # Find valid reset token
    token_result = await db.execute(
        select(PasswordResetToken).where(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.code == request.code,
            PasswordResetToken.used_at.is_(None),
        )
    )
    reset_token = token_result.scalar_one_or_none()

    if reset_token is None or not reset_token.is_valid():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Código inválido o expirado",
        )

    # Update password
    user.password_hash = hash_password(request.new_password)
    reset_token.used_at = datetime.now(UTC)

    await db.commit()
    await db.refresh(user)

    return user
