"""
Analytics service: dashboard metrics, lead funnel, activity summaries.
"""

from uuid import UUID
from datetime import datetime, timedelta, timezone

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from ai_sales_crm.database.models import Lead, Message, Appointment, LeadStatus


class AnalyticsService:

    async def get_summary(self, db: AsyncSession, owner_id: UUID) -> dict:
        """Return dashboard analytics summary for a user."""
        # Total leads
        total_leads = await self._count(db, Lead, Lead.owner_id == owner_id)

        # Qualified leads
        qualified_leads = await self._count(
            db, Lead,
            Lead.owner_id == owner_id,
            Lead.status.in_([
                LeadStatus.QUALIFIED, LeadStatus.OUTREACH_SENT,
                LeadStatus.REPLIED, LeadStatus.MEETING_BOOKED,
                LeadStatus.CLOSED_WON,
            ])
        )

        # Emails sent
        emails_sent = await db.execute(
            select(func.count(Message.id))
            .join(Lead, Message.lead_id == Lead.id)
            .where(Lead.owner_id == owner_id, Message.is_sent == True)
        )
        emails_sent = emails_sent.scalar() or 0

        # Meetings booked
        meetings_booked = await self._count(
            db, Lead,
            Lead.owner_id == owner_id,
            Lead.status == LeadStatus.MEETING_BOOKED,
        )

        # Leads this week
        week_ago = datetime.now(timezone.utc) - timedelta(days=7)
        leads_this_week = await self._count(
            db, Lead,
            Lead.owner_id == owner_id,
            Lead.created_at >= week_ago,
        )

        # Status breakdown
        status_result = await db.execute(
            select(Lead.status, func.count(Lead.id))
            .where(Lead.owner_id == owner_id)
            .group_by(Lead.status)
        )
        leads_by_status = {str(row[0].value): row[1] for row in status_result}

        # Rates
        qualification_rate = (
            round((qualified_leads / total_leads) * 100, 1) if total_leads > 0 else 0
        )

        replied_count = await self._count(
            db, Lead,
            Lead.owner_id == owner_id,
            Lead.status.in_([LeadStatus.REPLIED, LeadStatus.MEETING_BOOKED, LeadStatus.CLOSED_WON])
        )
        response_rate = (
            round((replied_count / emails_sent) * 100, 1) if emails_sent > 0 else 0
        )

        return {
            "total_leads": total_leads,
            "qualified_leads": qualified_leads,
            "emails_sent": emails_sent,
            "meetings_booked": meetings_booked,
            "qualification_rate": qualification_rate,
            "response_rate": response_rate,
            "leads_by_status": leads_by_status,
            "leads_added_this_week": leads_this_week,
            "ai_runs_used": 0,  # extend with usage tracking
        }

    async def _count(self, db: AsyncSession, model, *conditions) -> int:
        query = select(func.count(model.id)).where(*conditions)
        result = await db.execute(query)
        return result.scalar() or 0


analytics_service = AnalyticsService()