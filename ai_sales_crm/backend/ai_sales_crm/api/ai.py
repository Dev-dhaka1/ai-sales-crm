"""
AI feature API: research, qualify, generate messages, send outreach.
"""

from uuid import UUID
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from ai_sales_crm.database.database import get_db
from ai_sales_crm.database.models import User, Message
from ai_sales_crm.database.schemas import (
    LeadOut, MessageOut, GenerateMessageRequest, SendMessageRequest, MessageResponse
)
from ai_sales_crm.services.ai_service import ai_service
from ai_sales_crm.services.email_service import send_outreach_email
from ai_sales_crm.api.dependencies import get_current_user

router = APIRouter(prefix="/ai", tags=["AI"])


@router.post("/research/{lead_id}", response_model=LeadOut)
async def research_lead(
    lead_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Run AI research on a lead and enrich their profile."""
    return await ai_service.research_lead(db, lead_id, current_user.id)


@router.post("/qualify/{lead_id}", response_model=LeadOut)
async def qualify_lead(
    lead_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """AI-qualify a lead and score them 0–100."""
    return await ai_service.qualify_lead(db, lead_id, current_user.id)


@router.post("/generate-message", response_model=MessageOut)
async def generate_message(
    data: GenerateMessageRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generate a personalized outreach message for a lead."""
    return await ai_service.generate_message(
        db, data.lead_id, current_user.id,
        data.type, data.additional_context or ""
    )


@router.post("/send-message", response_model=MessageResponse)
async def send_message(
    data: SendMessageRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Send a generated email message to the lead."""
    result = await db.execute(
        select(Message).where(Message.id == data.message_id)
    )
    message = result.scalar_one_or_none()
    if not message:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Message not found.")

    lead_result = await db.execute(
        select(Message).where(Message.id == data.message_id)
    )

    # Send email
    success = await send_outreach_email(
        to=message.lead.email if hasattr(message, 'lead') and message.lead else "",
        subject=message.subject or "Following up",
        body=message.body,
    )

    if success:
        message.is_sent = True
        message.sent_at = datetime.now(timezone.utc)
        await db.commit()
        return {"message": "Email sent successfully."}

    return {"message": "Failed to send email. Check SMTP/Resend configuration."}


@router.get("/messages/{lead_id}", response_model=list[MessageOut])
async def get_lead_messages(
    lead_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all AI-generated messages for a lead."""
    result = await db.execute(
        select(Message).where(Message.lead_id == lead_id).order_by(Message.created_at.desc())
    )
    return result.scalars().all()