"""
Authentication API routes: register, login, refresh, forgot/reset password, Google OAuth.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from ai_sales_crm.database.database import get_db
from ai_sales_crm.database.schemas import (
    UserRegister, UserLogin, TokenResponse,
    ForgotPasswordRequest, ResetPasswordRequest, MessageResponse
)
from ai_sales_crm.services.auth_service import auth_service
from ai_sales_crm.auth.oauth import get_google_auth_url, exchange_code_for_token, get_google_user_info
from ai_sales_crm.database.models import User, UserSettings
from ai_sales_crm.auth.password import hash_password
from sqlalchemy import select

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=201)
async def register(data: UserRegister, db: AsyncSession = Depends(get_db)):
    """Register a new user account."""
    return await auth_service.register(db, data)


@router.post("/login", response_model=TokenResponse)
async def login(data: UserLogin, db: AsyncSession = Depends(get_db)):
    """Authenticate and receive JWT tokens."""
    return await auth_service.login(db, data.email, data.password)


@router.post("/refresh", response_model=TokenResponse)
async def refresh(refresh_token: str, db: AsyncSession = Depends(get_db)):
    """Exchange a refresh token for a new access token."""
    return await auth_service.refresh_token(db, refresh_token)


@router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(data: ForgotPasswordRequest, db: AsyncSession = Depends(get_db)):
    """Send a password reset email."""
    await auth_service.forgot_password(db, data.email)
    return {"message": "If this email is registered, a reset link has been sent."}


@router.post("/reset-password", response_model=MessageResponse)
async def reset_password(data: ResetPasswordRequest, db: AsyncSession = Depends(get_db)):
    """Reset password using a valid token."""
    await auth_service.reset_password(db, data.token, data.new_password)
    return {"message": "Password reset successfully."}


@router.get("/google")
async def google_login():
    """Redirect URL for Google OAuth2."""
    url = get_google_auth_url()
    return {"url": url}


@router.get("/google/callback")
async def google_callback(code: str, db: AsyncSession = Depends(get_db)):
    """Handle Google OAuth2 callback and return tokens."""
    token_data = await exchange_code_for_token(code)
    if not token_data:
        raise HTTPException(status_code=400, detail="Google OAuth failed.")

    user_info = await get_google_user_info(token_data["access_token"])
    if not user_info:
        raise HTTPException(status_code=400, detail="Failed to get Google user info.")

    # Find or create user
    result = await db.execute(select(User).where(User.email == user_info["email"]))
    user = result.scalar_one_or_none()

    if not user:
        user = User(
            email=user_info["email"],
            full_name=user_info.get("name", ""),
            google_id=user_info.get("id"),
            avatar_url=user_info.get("picture"),
            is_active=True,
            is_verified=True,
        )
        db.add(user)
        await db.flush()
        db.add(UserSettings(user_id=user.id))
        await db.commit()
        await db.refresh(user)
    else:
        user.google_id = user_info.get("id")
        user.avatar_url = user_info.get("picture")
        await db.commit()

    return auth_service._generate_tokens(user)