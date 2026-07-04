"""
Lead management: CRUD, CSV import, pagination, filtering.
"""

import csv
import io
from typing import Optional, List
from uuid import UUID
from math import ceil

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from fastapi import HTTPException, UploadFile

from ai_sales_crm.database.models import Lead, LeadSource, LeadStatus
from ai_sales_crm.database.schemas import LeadCreate, LeadUpdate


class LeadService:

    async def create_lead(
        self, db: AsyncSession, data: LeadCreate, owner_id: UUID
    ) -> Lead:
        lead = Lead(**data.model_dump(), owner_id=owner_id)
        db.add(lead)
        await db.commit()
        await db.refresh(lead)
        return lead

    async def get_leads(
        self,
        db: AsyncSession,
        owner_id: UUID,
        page: int = 1,
        per_page: int = 20,
        status: Optional[str] = None,
        search: Optional[str] = None,
    ) -> dict:
        query = select(Lead).where(Lead.owner_id == owner_id)

        if status:
            query = query.where(Lead.status == status)

        if search:
            query = query.where(
                or_(
                    Lead.first_name.ilike(f"%{search}%"),
                    Lead.last_name.ilike(f"%{search}%"),
                    Lead.email.ilike(f"%{search}%"),
                    Lead.company.ilike(f"%{search}%"),
                )
            )

        count_query = select(func.count()).select_from(query.subquery())
        total_result = await db.execute(count_query)
        total = total_result.scalar()

        offset = (page - 1) * per_page
        query = query.offset(offset).limit(per_page).order_by(Lead.created_at.desc())
        result = await db.execute(query)
        leads = result.scalars().all()

        return {
            "leads": leads,
            "total": total,
            "page": page,
            "per_page": per_page,
            "pages": ceil(total / per_page) if total > 0 else 1,
        }

    async def get_lead(self, db: AsyncSession, lead_id: UUID, owner_id: UUID) -> Lead:
        result = await db.execute(
            select(Lead).where(Lead.id == lead_id, Lead.owner_id == owner_id)
        )
        lead = result.scalar_one_or_none()
        if not lead:
            raise HTTPException(status_code=404, detail="Lead not found.")
        return lead

    async def update_lead(
        self, db: AsyncSession, lead_id: UUID, data: LeadUpdate, owner_id: UUID
    ) -> Lead:
        lead = await self.get_lead(db, lead_id, owner_id)
        for field, value in data.model_dump(exclude_none=True).items():
            setattr(lead, field, value)
        await db.commit()
        await db.refresh(lead)
        return lead

    async def delete_lead(self, db: AsyncSession, lead_id: UUID, owner_id: UUID) -> None:
        lead = await self.get_lead(db, lead_id, owner_id)
        await db.delete(lead)
        await db.commit()

    async def bulk_delete(
        self, db: AsyncSession, lead_ids: List[UUID], owner_id: UUID
    ) -> int:
        count = 0
        for lead_id in lead_ids:
            result = await db.execute(
                select(Lead).where(Lead.id == lead_id, Lead.owner_id == owner_id)
            )
            lead = result.scalar_one_or_none()
            if lead:
                await db.delete(lead)
                count += 1
        await db.commit()
        return count

    async def import_csv(
        self, db: AsyncSession, file: UploadFile, owner_id: UUID
    ) -> dict:
        """Parse a CSV file and bulk-insert leads."""
        content = await file.read()

        # Try different encodings
        text = None
        for encoding in ["utf-8-sig", "utf-8", "latin-1", "cp1252"]:
            try:
                text = content.decode(encoding)
                break
            except Exception:
                continue

        if not text:
            raise HTTPException(status_code=400, detail="Could not read CSV file.")

        # Remove BOM if present
        text = text.lstrip("\ufeff")

        print(f"[CSV] Raw content preview: {text[:200]}")

        reader = csv.DictReader(io.StringIO(text))

        if not reader.fieldnames:
            raise HTTPException(status_code=400, detail="CSV has no headers.")

        # Normalize all headers to lowercase and strip spaces
        normalized_fields = [f.lower().strip().replace(" ", "_") for f in reader.fieldnames]
        print(f"[CSV] Headers found: {normalized_fields}")

        created = 0
        skipped = 0
        errors = []

        for i, row in enumerate(reader):
            try:
                # Normalize row keys
                normalized_row = {}
                for key, value in row.items():
                    if key:
                        norm_key = key.lower().strip().replace(" ", "_")
                        normalized_row[norm_key] = (value or "").strip()

                print(f"[CSV] Row {i+1}: {normalized_row}")

                # Get first name — try multiple column names
                first_name = (
                    normalized_row.get("first_name") or
                    normalized_row.get("firstname") or
                    normalized_row.get("first") or
                    ""
                )

                # If no first_name column, try splitting "name" column
                if not first_name:
                    full_name = normalized_row.get("name") or normalized_row.get("full_name") or ""
                    if full_name:
                        parts = full_name.strip().split(" ", 1)
                        first_name = parts[0]

                if not first_name:
                    print(f"[CSV] Row {i+1} skipped — no first name found")
                    skipped += 1
                    continue

                # Get last name
                last_name = (
                    normalized_row.get("last_name") or
                    normalized_row.get("lastname") or
                    normalized_row.get("last") or
                    ""
                )
                if not last_name:
                    full_name = normalized_row.get("name") or ""
                    if " " in full_name:
                        last_name = full_name.split(" ", 1)[1]

                lead = Lead(
                    owner_id=owner_id,
                    first_name=first_name,
                    last_name=last_name or None,
                    email=normalized_row.get("email") or None,
                    phone=normalized_row.get("phone") or normalized_row.get("phone_number") or None,
                    company=normalized_row.get("company") or normalized_row.get("company_name") or None,
                    job_title=normalized_row.get("job_title") or normalized_row.get("title") or normalized_row.get("position") or None,
                    industry=normalized_row.get("industry") or normalized_row.get("sector") or None,
                    website=normalized_row.get("website") or normalized_row.get("url") or None,
                    linkedin_url=normalized_row.get("linkedin_url") or normalized_row.get("linkedin") or None,
                    location=normalized_row.get("location") or normalized_row.get("city") or normalized_row.get("country") or None,
                    notes=normalized_row.get("notes") or normalized_row.get("note") or None,
                    source=LeadSource.CSV_UPLOAD,
                    status=LeadStatus.NEW,
                )
                db.add(lead)
                created += 1

            except Exception as e:
                print(f"[CSV] Row {i+1} error: {e}")
                errors.append(str(e))
                skipped += 1

        await db.commit()
        print(f"[CSV] Import done: {created} created, {skipped} skipped")
        return {
            "created": created,
            "skipped": skipped,
            "errors": errors[:5] if errors else []
        }


lead_service = LeadService()