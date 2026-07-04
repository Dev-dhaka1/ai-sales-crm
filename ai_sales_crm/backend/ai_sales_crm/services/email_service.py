"""
Email delivery service.
Supports Resend API (primary) with SMTP fallback.
"""

import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional
import httpx

from ai_sales_crm.config.settings import settings


async def send_email(to: str, subject: str, html_body: str) -> bool:
    """Send an email using Resend or SMTP."""
    if settings.RESEND_API_KEY:
        return await _send_via_resend(to, subject, html_body)
    elif settings.SMTP_HOST:
        return _send_via_smtp(to, subject, html_body)
    else:
        print(f"[EMAIL MOCK] To: {to} | Subject: {subject}")
        return True


async def _send_via_resend(to: str, subject: str, html_body: str) -> bool:
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {settings.RESEND_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "from": settings.FROM_EMAIL,
                "to": [to],
                "subject": subject,
                "html": html_body,
            }
        )
        return response.status_code == 200


def _send_via_smtp(to: str, subject: str, html_body: str) -> bool:
    try:
        msg = MIMEMultipart("alternative")
        msg["From"] = settings.FROM_EMAIL
        msg["To"] = to
        msg["Subject"] = subject
        msg.attach(MIMEText(html_body, "html"))

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
            server.starttls()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.sendmail(settings.FROM_EMAIL, to, msg.as_string())
        return True
    except Exception as e:
        print(f"[SMTP ERROR] {e}")
        return False


async def send_password_reset_email(email: str, token: str, name: str) -> None:
    reset_url = f"{settings.FRONTEND_URL}/reset-password?token={token}"
    html = f"""
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px">
      <h2 style="color:#6366f1">Reset Your Password</h2>
      <p>Hi {name},</p>
      <p>Click the button below to reset your password. This link expires in 1 hour.</p>
      <a href="{reset_url}"
         style="display:inline-block;background:#6366f1;color:#fff;
                padding:12px 24px;border-radius:8px;text-decoration:none;margin:16px 0">
        Reset Password
      </a>
      <p style="color:#888;font-size:13px">If you didn't request this, ignore this email.</p>
    </div>
    """
    await send_email(email, "Reset your AI Sales CRM password", html)


async def send_outreach_email(
    to: str,
    subject: str,
    body: str,
    from_name: Optional[str] = None
) -> bool:
    """Send an AI-generated outreach email to a lead."""
    html = f"""
    <div style="font-family:sans-serif;max-width:600px;margin:auto;padding:16px">
      {body.replace(chr(10), '<br>')}
    </div>
    """
    return await send_email(to, subject, html)