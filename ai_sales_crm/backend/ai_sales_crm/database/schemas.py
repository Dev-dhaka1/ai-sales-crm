"""
Pydantic schemas for request/response validation and serialization.
"""

from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import Optional, List, Any
from datetime import datetime
from uuid import UUID
from ai_sales_crm.database.models import (
    LeadStatus, LeadSource, MessageType, AppointmentStatus
)


# ─────────────────────────────────────────────
# Auth Schemas
# ─────────────────────────────────────────────

class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str = Field(min_length=2)
    company: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=8)


# ─────────────────────────────────────────────
# User Schemas
# ─────────────────────────────────────────────

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    full_name: str
    company: Optional[str]
    role: Optional[str]
    avatar_url: Optional[str]
    plan: str
    leads_quota: int
    ai_runs_quota: int
    is_active: bool
    is_verified: bool
    created_at: datetime
    last_login: Optional[datetime]

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    company: Optional[str] = None
    role: Optional[str] = None
    avatar_url: Optional[str] = None

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)


# ─────────────────────────────────────────────
# Lead Schemas
# ─────────────────────────────────────────────

class LeadCreate(BaseModel):
    first_name: str
    last_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    company: Optional[str] = None
    job_title: Optional[str] = None
    industry: Optional[str] = None
    website: Optional[str] = None
    linkedin_url: Optional[str] = None
    location: Optional[str] = None
    notes: Optional[str] = None
    tags: Optional[List[str]] = None
    source: LeadSource = LeadSource.MANUAL

class LeadUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    company: Optional[str] = None
    job_title: Optional[str] = None
    industry: Optional[str] = None
    website: Optional[str] = None
    linkedin_url: Optional[str] = None
    location: Optional[str] = None
    status: Optional[LeadStatus] = None
    notes: Optional[str] = None
    tags: Optional[List[str]] = None

class LeadOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    first_name: str
    last_name: Optional[str]
    email: Optional[str]
    phone: Optional[str]
    company: Optional[str]
    job_title: Optional[str]
    industry: Optional[str]
    website: Optional[str]
    linkedin_url: Optional[str]
    location: Optional[str]
    status: LeadStatus
    source: LeadSource
    qualification_score: Optional[float]
    qualification_reason: Optional[str]
    research_summary: Optional[str]
    pain_points: Optional[List[str]]
    ai_notes: Optional[str]
    notes: Optional[str]
    tags: Optional[List[str]]
    created_at: datetime
    updated_at: Optional[datetime]
    last_contacted_at: Optional[datetime]

class LeadListResponse(BaseModel):
    leads: List[LeadOut]
    total: int
    page: int
    per_page: int
    pages: int


# ─────────────────────────────────────────────
# Message Schemas
# ─────────────────────────────────────────────

class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    lead_id: UUID
    type: MessageType
    subject: Optional[str]
    body: str
    is_sent: bool
    sent_at: Optional[datetime]
    created_at: datetime

class GenerateMessageRequest(BaseModel):
    lead_id: UUID
    type: MessageType
    additional_context: Optional[str] = None

class SendMessageRequest(BaseModel):
    message_id: UUID


# ─────────────────────────────────────────────
# Appointment Schemas
# ─────────────────────────────────────────────

class AppointmentCreate(BaseModel):
    title: str
    description: Optional[str] = None
    start_time: datetime
    end_time: datetime
    location: Optional[str] = None
    meeting_url: Optional[str] = None
    lead_id: Optional[UUID] = None

class AppointmentUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    location: Optional[str] = None
    meeting_url: Optional[str] = None
    status: Optional[AppointmentStatus] = None

class AppointmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    owner_id: UUID
    lead_id: Optional[UUID]
    title: str
    description: Optional[str]
    start_time: datetime
    end_time: datetime
    location: Optional[str]
    meeting_url: Optional[str]
    status: AppointmentStatus
    created_at: datetime


# ─────────────────────────────────────────────
# Analytics Schemas
# ─────────────────────────────────────────────

class AnalyticsSummary(BaseModel):
    total_leads: int
    qualified_leads: int
    emails_sent: int
    meetings_booked: int
    qualification_rate: float
    response_rate: float
    leads_by_status: dict
    leads_added_this_week: int
    ai_runs_used: int


# ─────────────────────────────────────────────
# Settings Schemas
# ─────────────────────────────────────────────

class UserSettingsUpdate(BaseModel):
    email_signature: Optional[str] = None
    default_from_name: Optional[str] = None
    smtp_host: Optional[str] = None
    smtp_port: Optional[int] = None
    smtp_user: Optional[str] = None
    smtp_password: Optional[str] = None
    ai_tone: Optional[str] = None
    ai_language: Optional[str] = None
    qualification_threshold: Optional[float] = None
    email_notifications: Optional[bool] = None
    weekly_report: Optional[bool] = None

class UserSettingsOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    email_signature: Optional[str]
    default_from_name: Optional[str]
    ai_tone: str
    ai_language: str
    qualification_threshold: float
    email_notifications: bool
    weekly_report: bool


# ─────────────────────────────────────────────
# Generic
# ─────────────────────────────────────────────

class MessageResponse(BaseModel):
    message: str

class ErrorResponse(BaseModel):
    detail: str