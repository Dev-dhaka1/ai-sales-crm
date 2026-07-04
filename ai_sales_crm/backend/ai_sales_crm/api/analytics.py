"""
Analytics API endpoints.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from ai_sales_crm.database.database import get_db
from ai_sales_crm.database.models import User
from ai_sales_crm.database.schemas import AnalyticsSummary
from ai_sales_crm.services.analytics_service import analytics_service
from ai_sales_crm.api.dependencies import get_current_user

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/summary", response_model=AnalyticsSummary)
async def get_analytics_summary(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get dashboard analytics summary."""
    return await analytics_service.get_summary(db, current_user.id)