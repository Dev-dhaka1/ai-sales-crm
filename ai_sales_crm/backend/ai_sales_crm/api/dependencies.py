"""
FastAPI dependency injection helpers — current user, pagination, etc.
"""

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession

from ai_sales_crm.database.database import get_db
from ai_sales_crm.database.models import User
from ai_sales_crm.services.auth_service import auth_service

bearer_scheme = HTTPBearer()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Extract and validate bearer token; return current user."""
    return await auth_service.get_current_user(db, credentials.credentials)