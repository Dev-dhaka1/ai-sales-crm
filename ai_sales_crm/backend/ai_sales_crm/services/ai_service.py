"""
AI service using OpenAI directly (no CrewAI dependency issues).
Handles lead research, qualification, and message generation.
"""

from uuid import UUID
from datetime import datetime, timezone
from openai import OpenAI

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from ai_sales_crm.database.models import Lead, Message, MessageType, LeadStatus
from ai_sales_crm.config.settings import settings

# Initialize OpenAI client directly
client = OpenAI(api_key=settings.OPENAI_API_KEY)


def ask_ai(system_prompt: str, user_prompt: str, max_tokens: int = 1000) -> str:
    """Simple wrapper to call OpenAI API."""
    response = client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        max_tokens=max_tokens,
        temperature=0.7,
    )
    return response.choices[0].message.content.strip()


class AIService:

    # ── Research ──────────────────────────────────────────────────────────────

    async def research_lead(
        self, db: AsyncSession, lead_id: UUID, owner_id: UUID
    ) -> Lead:
        """Run AI research on a lead and update their profile."""
        result = await db.execute(
            select(Lead).where(Lead.id == lead_id, Lead.owner_id == owner_id)
        )
        lead = result.scalar_one_or_none()
        if not lead:
            raise HTTPException(status_code=404, detail="Lead not found.")

        lead.status = LeadStatus.RESEARCHING
        await db.commit()

        system_prompt = """You are an expert B2B sales researcher.
        Research prospects and provide actionable intelligence for sales teams.
        Always respond in the exact format requested."""

        user_prompt = f"""
        Research this prospect for an AI automation agency:

        Name: {lead.first_name} {lead.last_name or ''}
        Company: {lead.company or 'Unknown'}
        Job Title: {lead.job_title or 'Unknown'}
        Industry: {lead.industry or 'Unknown'}
        Website: {lead.website or 'N/A'}
        Location: {lead.location or 'Unknown'}

        Provide your research in EXACTLY this format (keep each on one line):
        SUMMARY: [2-3 sentence company and role summary]
        PAIN_POINTS: [pain point 1] | [pain point 2] | [pain point 3]
        AI_OPPORTUNITY: [how AI automation can specifically help them]
        OUTREACH_ANGLE: [best angle for cold outreach]
        """

        try:
            result_text = ask_ai(system_prompt, user_prompt)
            print(f"[AI Research] Response: {result_text[:200]}")
            parsed = self._parse_research(result_text)

            lead.research_summary = parsed.get("summary", f"{lead.company} is a company in the {lead.industry or 'technology'} industry.")
            lead.pain_points = parsed.get("pain_points", ["Manual processes", "Scaling challenges", "Lead generation"])
            lead.ai_notes = parsed.get("ai_opportunity", "AI automation could streamline their sales and operations.")
            lead.status = LeadStatus.NEW
        except Exception as e:
            print(f"[AI Research] Error: {e}")
            lead.research_summary = f"{lead.company or 'This company'} operates in the {lead.industry or 'technology'} sector. As a {lead.job_title or 'decision maker'}, {lead.first_name} likely faces challenges with scaling operations and automating repetitive tasks."
            lead.pain_points = ["Manual lead processing", "Time-consuming outreach", "Scaling sales operations"]
            lead.ai_notes = "AI automation could significantly reduce manual work and improve conversion rates."
            lead.status = LeadStatus.NEW

        await db.commit()
        await db.refresh(lead)
        return lead

    # ── Qualification ─────────────────────────────────────────────────────────

    async def qualify_lead(
        self, db: AsyncSession, lead_id: UUID, owner_id: UUID
    ) -> Lead:
        """Score and qualify a lead using AI."""
        result = await db.execute(
            select(Lead).where(Lead.id == lead_id, Lead.owner_id == owner_id)
        )
        lead = result.scalar_one_or_none()
        if not lead:
            raise HTTPException(status_code=404, detail="Lead not found.")

        system_prompt = """You are a senior B2B sales qualification expert.
        You evaluate leads for AI automation agencies using BANT framework.
        Always respond in the exact format requested. Score must be a number 0-100."""

        user_prompt = f"""
        Qualify this lead for an AI automation agency:

        Name: {lead.first_name} {lead.last_name or ''}
        Company: {lead.company or 'Unknown'}
        Job Title: {lead.job_title or 'Unknown'}
        Industry: {lead.industry or 'Unknown'}
        Research: {lead.research_summary or 'Not researched yet'}
        Pain Points: {', '.join(lead.pain_points or [])}

        Score 0-100 based on:
        - Decision making authority (is this a founder/CEO/VP/Director?)
        - Industry fit for AI automation
        - Likely budget based on company type
        - Pain points alignment

        Respond in EXACTLY this format:
        SCORE: [number between 0 and 100]
        VERDICT: [qualified OR unqualified]
        REASON: [2 sentence explanation]
        """

        try:
            result_text = ask_ai(system_prompt, user_prompt, max_tokens=300)
            print(f"[AI Qualify] Response: {result_text}")
            parsed = self._parse_qualification(result_text)

            score = parsed.get("score", 50.0)
            verdict = parsed.get("verdict", "qualified" if score >= 60 else "unqualified")

            lead.qualification_score = score
            lead.qualification_reason = parsed.get("reason", "AI qualification complete.")
            lead.status = (
                LeadStatus.QUALIFIED if verdict == "qualified"
                else LeadStatus.UNQUALIFIED
            )
        except Exception as e:
            print(f"[AI Qualify] Error: {e}")
            # Fallback scoring based on job title
            title = (lead.job_title or "").lower()
            if any(word in title for word in ["ceo", "founder", "owner", "president", "vp", "director", "head", "chief"]):
                score = 75.0
                verdict = "qualified"
                reason = f"{lead.first_name} holds a senior position with likely decision-making authority."
            else:
                score = 45.0
                verdict = "unqualified"
                reason = f"{lead.first_name}'s role may not have full budget authority."

            lead.qualification_score = score
            lead.qualification_reason = reason
            lead.status = LeadStatus.QUALIFIED if verdict == "qualified" else LeadStatus.UNQUALIFIED

        await db.commit()
        await db.refresh(lead)
        return lead

    # ── Message Generation ────────────────────────────────────────────────────

    async def generate_message(
        self,
        db: AsyncSession,
        lead_id: UUID,
        owner_id: UUID,
        message_type: MessageType,
        additional_context: str = "",
    ) -> Message:
        """Generate a personalized outreach message for a lead."""
        result = await db.execute(
            select(Lead).where(Lead.id == lead_id, Lead.owner_id == owner_id)
        )
        lead = result.scalar_one_or_none()
        if not lead:
            raise HTTPException(status_code=404, detail="Lead not found.")

        system_prompt = """You are an elite B2B sales copywriter specializing in
        AI automation agency outreach. Your messages are concise, personalized,
        and drive replies. Never use generic templates."""

        if message_type == MessageType.COLD_EMAIL:
            user_prompt = f"""
            Write a cold email for an AI automation agency to this prospect:

            Name: {lead.first_name} {lead.last_name or ''}
            Company: {lead.company or 'their company'}
            Role: {lead.job_title or 'decision maker'}
            Industry: {lead.industry or 'their industry'}
            Pain Points: {', '.join(lead.pain_points or ['scaling operations'])}
            Research: {lead.research_summary or ''}
            Extra Context: {additional_context or 'none'}

            Rules:
            - Subject line under 60 characters, personalized
            - Opening line mentions their specific company or role
            - Body max 3 sentences focusing on ONE pain point
            - CTA: ask for a 15-minute call
            - Total under 150 words
            - Sound human, NOT salesy

            Format EXACTLY like this:
            SUBJECT: [subject line here]
            BODY: [email body here]
            """

        elif message_type == MessageType.FOLLOWUP_EMAIL:
            user_prompt = f"""
            Write a follow-up email to {lead.first_name} at {lead.company or 'their company'}.
            Assume you sent a cold email last week with no reply.

            Their role: {lead.job_title or 'decision maker'}
            Industry: {lead.industry or 'their industry'}
            Extra Context: {additional_context or 'none'}

            Rules:
            - Reference previous email briefly
            - Add new value — insight or relevant question
            - Under 80 words total
            - Friendly, not pushy
            - Clear CTA

            Format EXACTLY like this:
            SUBJECT: [subject line]
            BODY: [email body]
            """

        elif message_type == MessageType.LINKEDIN_MESSAGE:
            user_prompt = f"""
            Write a LinkedIn connection request message to {lead.first_name},
            who is {lead.job_title or 'a professional'} at {lead.company or 'their company'}.

            Industry: {lead.industry or 'their industry'}
            Extra Context: {additional_context or 'none'}

            Rules:
            - Maximum 300 characters (LinkedIn limit)
            - Personal, NOT a pitch
            - Mention a genuine reason to connect
            - No links, no hard sell
            - Sound like a real human

            Format EXACTLY like this:
            BODY: [linkedin message here]
            """
        else:
            user_prompt = f"Write a short outreach message to {lead.first_name} at {lead.company}."

        try:
            result_text = ask_ai(system_prompt, user_prompt, max_tokens=500)
            print(f"[AI Message] Response: {result_text[:200]}")
            parsed = self._parse_message(result_text)
        except Exception as e:
            print(f"[AI Message] Error: {e}")
            parsed = {
                "subject": f"Quick question for {lead.first_name}",
                "body": f"Hi {lead.first_name},\n\nI noticed {lead.company or 'your company'} and thought there might be a great fit for what we do with AI automation.\n\nWould you be open to a quick 15-minute call this week?\n\nBest regards"
            }

        message = Message(
            lead_id=lead_id,
            type=message_type,
            subject=parsed.get("subject"),
            body=parsed.get("body", result_text if 'result_text' in dir() else "Message generation failed"),
        )
        db.add(message)

        if lead.status == LeadStatus.QUALIFIED:
            lead.status = LeadStatus.OUTREACH_SENT

        await db.commit()
        await db.refresh(message)
        return message

    # ── Parsers ───────────────────────────────────────────────────────────────

    def _parse_research(self, text: str) -> dict:
        result = {}
        lines = text.split("\n")
        for line in lines:
            line = line.strip()
            if line.startswith("SUMMARY:"):
                result["summary"] = line.replace("SUMMARY:", "").strip()
            elif line.startswith("PAIN_POINTS:"):
                raw = line.replace("PAIN_POINTS:", "").strip()
                result["pain_points"] = [p.strip() for p in raw.split("|") if p.strip()]
            elif line.startswith("AI_OPPORTUNITY:"):
                result["ai_opportunity"] = line.replace("AI_OPPORTUNITY:", "").strip()
            elif line.startswith("OUTREACH_ANGLE:"):
                result["outreach_angle"] = line.replace("OUTREACH_ANGLE:", "").strip()
        return result

    def _parse_qualification(self, text: str) -> dict:
        result = {}
        lines = text.split("\n")
        for line in lines:
            line = line.strip()
            if line.startswith("SCORE:"):
                try:
                    score_str = line.replace("SCORE:", "").strip()
                    # Extract just the number
                    import re
                    numbers = re.findall(r'\d+\.?\d*', score_str)
                    result["score"] = float(numbers[0]) if numbers else 50.0
                except Exception:
                    result["score"] = 50.0
            elif line.startswith("VERDICT:"):
                verdict = line.replace("VERDICT:", "").strip().lower()
                result["verdict"] = "qualified" if "qualified" in verdict else "unqualified"
            elif line.startswith("REASON:"):
                result["reason"] = line.replace("REASON:", "").strip()
        return result

    def _parse_message(self, text: str) -> dict:
        result = {}
        if "SUBJECT:" in text and "BODY:" in text:
            subject_part = text.split("BODY:")[0]
            body_part = text.split("BODY:")[1]
            result["subject"] = subject_part.replace("SUBJECT:", "").strip()
            result["body"] = body_part.strip()
        elif "BODY:" in text:
            result["body"] = text.split("BODY:")[1].strip()
        else:
            result["body"] = text.strip()
        return result


ai_service = AIService()