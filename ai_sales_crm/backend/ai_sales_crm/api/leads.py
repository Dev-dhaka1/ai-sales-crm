"""
Lead management API: CRUD, CSV upload, bulk actions.
"""

from typing import Optional, List
from uuid import UUID

from fastapi import APIRouter, Depends, Query, UploadFile, File, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from ai_sales_crm.database.database import get_db
from ai_sales_crm.database.models import User
from ai_sales_crm.database.schemas import (
    LeadCreate, LeadUpdate, LeadOut, LeadListResponse, MessageResponse
)
from ai_sales_crm.services.lead_service import lead_service
from ai_sales_crm.api.dependencies import get_current_user

router = APIRouter(prefix="/leads", tags=["Leads"])


@router.get("", response_model=LeadListResponse)
async def list_leads(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List leads with pagination, filtering, and search."""
    return await lead_service.get_leads(
        db, current_user.id, page, per_page, status, search
    )


@router.post("", response_model=LeadOut, status_code=201)
async def create_lead(
    data: LeadCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new lead manually."""
    return await lead_service.create_lead(db, data, current_user.id)


@router.get("/{lead_id}", response_model=LeadOut)
async def get_lead(
    lead_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a single lead."""
    return await lead_service.get_lead(db, lead_id, current_user.id)


@router.patch("/{lead_id}", response_model=LeadOut)
async def update_lead(
    lead_id: UUID,
    data: LeadUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a lead's details."""
    return await lead_service.update_lead(db, lead_id, data, current_user.id)


@router.delete("/{lead_id}", response_model=MessageResponse)
async def delete_lead(
    lead_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a lead."""
    await lead_service.delete_lead(db, lead_id, current_user.id)
    return {"message": "Lead deleted successfully."}


@router.post("/import/csv", response_model=dict)
async def import_csv(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Import leads from a CSV file."""
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are accepted.")
    return await lead_service.import_csv(db, file, current_user.id)


@router.delete("", response_model=dict)
async def bulk_delete(
    lead_ids: List[UUID],
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Bulk delete leads by IDs."""
    count = await lead_service.bulk_delete(db, lead_ids, current_user.id)
    return {"deleted": count}