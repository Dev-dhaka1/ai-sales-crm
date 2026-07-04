"""
Calendar / appointment management API.
"""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from ai_sales_crm.database.database import get_db
from ai_sales_crm.database.models import User, Appointment
from ai_sales_crm.database.schemas import (
    AppointmentCreate, AppointmentUpdate, AppointmentOut, MessageResponse
)
from ai_sales_crm.api.dependencies import get_current_user

router = APIRouter(prefix="/calendar", tags=["Calendar"])


@router.get("", response_model=list[AppointmentOut])
async def list_appointments(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all appointments for the current user."""
    result = await db.execute(
        select(Appointment)
        .where(Appointment.owner_id == current_user.id)
        .order_by(Appointment.start_time.asc())
    )
    return result.scalars().all()


@router.post("", response_model=AppointmentOut, status_code=201)
async def create_appointment(
    data: AppointmentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new appointment."""
    appointment = Appointment(**data.model_dump(), owner_id=current_user.id)
    db.add(appointment)
    await db.commit()
    await db.refresh(appointment)
    return appointment


@router.patch("/{appointment_id}", response_model=AppointmentOut)
async def update_appointment(
    appointment_id: UUID,
    data: AppointmentUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update an appointment."""
    result = await db.execute(
        select(Appointment).where(
            Appointment.id == appointment_id,
            Appointment.owner_id == current_user.id
        )
    )
    appt = result.scalar_one_or_none()
    if not appt:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Appointment not found.")

    for field, value in data.model_dump(exclude_none=True).items():
        setattr(appt, field, value)
    await db.commit()
    await db.refresh(appt)
    return appt


@router.delete("/{appointment_id}", response_model=MessageResponse)
async def delete_appointment(
    appointment_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete an appointment."""
    result = await db.execute(
        select(Appointment).where(
            Appointment.id == appointment_id,
            Appointment.owner_id == current_user.id
        )
    )
    appt = result.scalar_one_or_none()
    if not appt:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Appointment not found.")
    await db.delete(appt)
    await db.commit()
    return {"message": "Appointment deleted."}