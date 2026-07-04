"""
Authentication business logic: register, login, OAuth, password reset.
"""

from datetime import datetime, timezone
from typing import Optional
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status

from ai_sales_crm.database.models import User, UserSettings
from ai_sales_crm.database.schemas import UserRegister
from ai_sales_crm.auth.password import hash_password, verify_password
from ai_sales_crm.auth.jwt_handler import (
    create_access_token, create_refresh_token,
    create_reset_token, decode_token
)
from ai_sales_crm.services.email_service import send_password_reset_email


class AuthService:

    async def register(self, db: AsyncSession, data: UserRegister) -> dict:
        """Register a new user and return tokens."""
        # Check duplicate
        result = await db.execute(select(User).where(User.email == data.email))
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already registered."
            )

        user = User(
            email=data.email,
            hashed_password=hash_password(data.password),
            full_name=data.full_name,
            company=data.company,
            is_active=True,
            is_verified=False,
        )
        db.add(user)
        await db.flush()  # get user.id before creating settings

        # Create default settings
        user_settings = UserSettings(user_id=user.id)
        db.add(user_settings)
        await db.commit()
        await db.refresh(user)

        return self._generate_tokens(user)

    async def login(self, db: AsyncSession, email: str, password: str) -> dict:
        """Authenticate user and return tokens."""
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()

        if not user or not user.hashed_password:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid credentials."
            )
        if not verify_password(password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid credentials."
            )
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is disabled."
            )

        # Update last login
        user.last_login = datetime.now(timezone.utc)
        await db.commit()

        return self._generate_tokens(user)

    async def refresh_token(self, db: AsyncSession, refresh_token: str) -> dict:
        """Issue new access token using refresh token."""
        payload = decode_token(refresh_token)
        if not payload or payload.get("type") != "refresh":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid refresh token."
            )

        result = await db.execute(
            select(User).where(User.id == UUID(payload["sub"]))
        )
        user = result.scalar_one_or_none()
        if not user or not user.is_active:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found.")

        return self._generate_tokens(user)

    async def forgot_password(self, db: AsyncSession, email: str) -> None:
        """Send password reset email (silently succeed even if not found)."""
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        if user:
            token = create_reset_token(email)
            await send_password_reset_email(email, token, user.full_name)

    async def reset_password(self, db: AsyncSession, token: str, new_password: str) -> None:
        """Reset password using a valid reset token."""
        payload = decode_token(token)
        if not payload or payload.get("type") != "reset":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired reset token."
            )

        email = payload["sub"]
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

        user.hashed_password = hash_password(new_password)
        await db.commit()

    async def get_current_user(self, db: AsyncSession, token: str) -> User:
        """Validate access token and return the current user."""
        payload = decode_token(token)
        if not payload or payload.get("type") != "access":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token.",
                headers={"WWW-Authenticate": "Bearer"},
            )

        result = await db.execute(
            select(User).where(User.id == UUID(payload["sub"]))
        )
        user = result.scalar_one_or_none()
        if not user or not user.is_active:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found.")
        return user

    def _generate_tokens(self, user: User) -> dict:
        return {
            "access_token": create_access_token(str(user.id)),
            "refresh_token": create_refresh_token(str(user.id)),
            "token_type": "bearer",
        }


auth_service = AuthService()