
import logging
import smtplib

from email.message import EmailMessage

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.notification import Notification
from app.models.user import User


logger = logging.getLogger(__name__)


# ============================================================
# IN-APP NOTIFICATIONS
# ============================================================

def notify_user(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    kind: str = "general",
) -> Notification:
    """Create an in-app notification for a specific user."""

    item = Notification(
        recipient_user_id=user_id,
        title=title,
        message=message,
        kind=kind,
    )

    db.add(item)

    return item


def get_approved_admin_emails(db: Session) -> list[str]:
    """
    Return unique email addresses belonging to approved administrators.
    """

    statement = (
        select(User.email)
        .where(
            User.status == "approved",
            User.role.has(name="admin"),
            User.email.is_not(None),
        )
        .distinct()
    )

    emails = db.scalars(statement).all()

    return list(
        dict.fromkeys(
            email.strip()
            for email in emails
            if email and email.strip()
        )
    )


def notify_admins(
    db: Session,
    title: str,
    message: str,
    kind: str = "general",
) -> None:
    """
    Create an in-app notification for every approved administrator.

    The caller is responsible for committing the transaction.
    """

    admins = db.scalars(
        select(User).where(
            User.status == "approved",
            User.role.has(name="admin"),
        )
    ).all()

    for admin in admins:
        notify_user(
            db=db,
            user_id=admin.id,
            title=title,
            message=message,
            kind=kind,
        )


# ============================================================
# SMTP CONFIGURATION
# ============================================================

def _get_smtp_settings() -> dict:
    """
    Validate SMTP configuration and return the required settings.
    """

    required_settings = {
        "SMTP_HOST": settings.SMTP_HOST,
        "SMTP_FROM_EMAIL": settings.SMTP_FROM_EMAIL,
        "SMTP_USERNAME": settings.SMTP_USERNAME,
        "SMTP_PASSWORD": settings.SMTP_PASSWORD,
    }

    missing_settings = [
        name
        for name, value in required_settings.items()
        if not value
    ]

    if missing_settings:
        raise RuntimeError(
            "Email service is not configured. Missing settings: "
            + ", ".join(missing_settings)
        )

    return {
        "host": settings.SMTP_HOST,
        "port": settings.SMTP_PORT,
        "from_email": settings.SMTP_FROM_EMAIL,
        "username": settings.SMTP_USERNAME,
        "password": settings.SMTP_PASSWORD,
        "use_tls": settings.SMTP_USE_TLS,
    }


# ============================================================
# GENERIC EMAIL DELIVERY
# ============================================================

def send_email(
    recipient: str,
    subject: str,
    body: str,
) -> None:
    """
    Send an email to one recipient using the configured SMTP server.

    Raises RuntimeError if configuration or delivery fails.
    """

    if not recipient or not recipient.strip():
        raise ValueError("A valid email recipient is required.")

    smtp_settings = _get_smtp_settings()

    email = EmailMessage()
    email["Subject"] = subject
    email["From"] = smtp_settings["from_email"]
    email["To"] = recipient.strip()
    email.set_content(body)

    try:
        with smtplib.SMTP(
            smtp_settings["host"],
            smtp_settings["port"],
            timeout=20,
        ) as server:

            server.ehlo()

            if smtp_settings["use_tls"]:
                server.starttls()
                server.ehlo()

            server.login(
                smtp_settings["username"],
                smtp_settings["password"],
            )

            server.send_message(email)

        logger.info(
            "Email successfully sent to %s: %s",
            recipient.strip(),
            subject,
        )

    except (OSError, smtplib.SMTPException):
        logger.exception(
            "Email delivery failed for recipient %s.",
            recipient.strip(),
        )

        raise RuntimeError(
            "Unable to deliver the email. Please try again later."
        ) from None


# ============================================================
# PASSWORD RESET OTP EMAIL
# ============================================================

def send_password_reset_otp(
    recipient: str,
    otp: str,
) -> None:
    """
    Send a password reset OTP to the registered email address.

    The OTP itself is never written to application logs.

    OTP generation, hashing, expiry, attempt limits, and verification
    must be implemented by the authentication service/route.
    """

    if not otp or not otp.isdigit() or len(otp) != 6:
        raise ValueError("Password reset OTP must contain six digits.")

    subject = "Your Veegronex FreshFlow Password Reset OTP"

    body = f"""
Hello,

We received a request to reset the password associated with
your Veegronex FreshFlow account.

Your one-time password (OTP) is:

{otp}

This OTP is valid for 5 minutes.

For your security:
- Do not share this OTP with anyone.
- FreshFlow administrators will never ask you to disclose it.
- If you did not request a password reset, you can ignore this email.

Regards,
Veegronex Global Trade
FreshFlow Security Team
""".strip()

    send_email(
        recipient=recipient,
        subject=subject,
        body=body,
    )


# ============================================================
# ADMINISTRATOR EMAIL NOTIFICATIONS
# ============================================================

def send_admin_email(
    db: Session,
    subject: str,
    body: str,
) -> None:
    """
    Send an individual email to every approved administrator.

    Administrator addresses are retrieved from the database.

    Raises RuntimeError when email delivery fails.
    """

    recipients = get_approved_admin_emails(db)

    if not recipients:
        logger.warning(
            "No approved administrators found. "
            "Email notification was not sent: %s",
            subject,
        )
        return

    failed_recipients = []

    for recipient in recipients:
        try:
            send_email(
                recipient=recipient,
                subject=subject,
                body=body,
            )

        except (RuntimeError, ValueError):
            failed_recipients.append(recipient)

            logger.exception(
                "Failed to send administrator notification to %s.",
                recipient,
            )

    if failed_recipients:
        raise RuntimeError(
            "Failed to send administrator email notification to "
            f"{len(failed_recipients)} administrator(s)."
        )
