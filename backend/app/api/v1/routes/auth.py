
import hashlib
import hmac
import logging
import secrets
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import bearer_scheme, get_current_user
from app.core.config import settings
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
)
from app.db.session import get_db
from app.models.user import User
from app.models.user_session import UserSession
from app.models.password_reset_otp import PasswordResetOTP
from app.schemas.auth import (
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
)
from app.services.auth import authenticate_user, register_user
from app.services.notifications import (
    notify_admins,
    send_admin_email,
    send_password_reset_otp,
)


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)

OTP_EXPIRY_MINUTES = 5
OTP_RESEND_COOLDOWN_SECONDS = 60
OTP_MAX_REQUESTS_PER_HOUR = 3
OTP_MAX_VERIFICATION_ATTEMPTS = 5
OTP_LENGTH = 6


def _hash_reset_otp(otp: str) -> str:
    """Hash an OTP using the application's secret key."""
    secret = settings.JWT_SECRET_KEY.encode("utf-8")

    return hmac.new(
        secret,
        otp.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _make_timezone_aware(value: datetime) -> datetime:
    """Handle timestamps returned without timezone information."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value


def _get_user_by_email(
    db: Session,
    email: str,
    lock: bool = False,
):
    """Find a user by normalized email, optionally locking the row."""
    statement = select(User).where(
        func.lower(User.email) == email
    )

    if lock:
        statement = statement.with_for_update()

    return db.scalar(statement)


# ============================================================
# REGISTER
# ============================================================

@router.post(
    "/register",
    status_code=status.HTTP_201_CREATED,
)
def register(
    register_data: RegisterRequest,
    db: Session = Depends(get_db),
):
    try:
        user = register_user(
            db=db,
            full_name=register_data.full_name,
            username=register_data.username,
            email=register_data.email,
            phone=register_data.phone,
            password=register_data.password,
            role_name=register_data.role,
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration details are already in use",
        ) from exc

    notification_title = "New Registration Pending Approval"

    notification_message = (
        f"{user.full_name} ({user.username}) has registered "
        "and is awaiting administrator approval."
    )

    # Create in-app notifications for approved administrators.
    try:
        notify_admins(
            db=db,
            title=notification_title,
            message=notification_message,
            kind="registration",
        )

        db.commit()

    except Exception:
        db.rollback()

        logger.exception(
            "Failed to create administrator notifications "
            "for user ID %s",
            user.id,
        )

    # Send email notifications to approved administrators.
    try:
        send_admin_email(
            db=db,
            subject=notification_title,
            body=(
                "A new account registration requires your approval.\n\n"
                f"Name: {user.full_name}\n"
                f"Username: {user.username}\n"
                f"Email: {user.email}\n"
                f"Phone: {user.phone}\n"
                f"Requested role: {register_data.role}\n"
                f"Account status: {user.status}\n\n"
                "Please log in to FreshFlow to review this registration."
            ),
        )

    except Exception:
        logger.exception(
            "Failed to send administrator registration emails "
            "for user ID %s",
            user.id,
        )

    return {
        "message": (
            "Registration submitted successfully. "
            "Awaiting administrator approval."
        ),
        "user_id": user.id,
        "username": user.username,
        "role": user.role.name,
        "status": user.status,
    }


# ============================================================
# LOGIN
# ============================================================

@router.post(
    "/login",
    response_model=TokenResponse,
)
def login(
    login_data: LoginRequest,
    db: Session = Depends(get_db),
):
    user = authenticate_user(
        db=db,
        email=login_data.email,
        password=login_data.password,
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    now = _utc_now()

    expires_at = now + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )

    session_id = uuid4().hex

    user_session = UserSession(
        user_id=user.id,
        session_id=session_id,
        last_seen_at=now,
        expires_at=expires_at,
    )

    try:
        db.add(user_session)
        db.flush()

        access_token = create_access_token(
            subject=str(user.id),
            expires_delta=timedelta(
                minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
            ),
            extra_claims={"sid": session_id},
        )

        db.commit()

    except Exception:
        db.rollback()
        raise

    return {
        "access_token": access_token,
        "token_type": "bearer",
    }


# ============================================================
# FORGOT PASSWORD — REQUEST OTP
# ============================================================

@router.post("/forgot-password")
def forgot_password(
    request: ForgotPasswordRequest,
    db: Session = Depends(get_db),
):
    """
    Generate and email a six-digit password-reset OTP.

    The same response is returned whether or not the email exists.
    """

    generic_response = {
        "message": (
            "If an account exists with this email address, "
            "a password reset OTP will be sent."
        )
    }

    normalized_email = request.email.strip().lower()

    if not normalized_email:
        return generic_response

    try:
        # Lock the user row so simultaneous OTP requests for the
        # same account are processed sequentially.
        user = _get_user_by_email(
            db=db,
            email=normalized_email,
            lock=True,
        )

        # Do not disclose whether an account exists.
        if user is None:
            return generic_response

        now = _utc_now()
        one_hour_ago = now - timedelta(hours=1)

        recent_requests = db.scalar(
            select(func.count(PasswordResetOTP.id)).where(
                PasswordResetOTP.user_id == user.id,
                PasswordResetOTP.created_at >= one_hour_ago,
            )
        ) or 0

        if recent_requests >= OTP_MAX_REQUESTS_PER_HOUR:
            db.rollback()
            return generic_response

        latest_otp = db.scalar(
            select(PasswordResetOTP)
            .where(
                PasswordResetOTP.user_id == user.id,
            )
            .order_by(PasswordResetOTP.created_at.desc())
            .limit(1)
        )

        if latest_otp is not None:
            latest_created_at = _make_timezone_aware(
                latest_otp.created_at
            )

            elapsed_seconds = (
                now - latest_created_at
            ).total_seconds()

            if elapsed_seconds < OTP_RESEND_COOLDOWN_SECONDS:
                db.rollback()
                return generic_response

        otp = (
            f"{secrets.randbelow(10 ** OTP_LENGTH):0{OTP_LENGTH}d}"
        )

        # Invalidate any previous unused OTP.
        db.query(PasswordResetOTP).filter(
            PasswordResetOTP.user_id == user.id,
            PasswordResetOTP.consumed_at.is_(None),
        ).update(
            {"consumed_at": now},
            synchronize_session=False,
        )

        otp_record = PasswordResetOTP(
            user_id=user.id,
            otp_hash=_hash_reset_otp(otp),
            expires_at=now + timedelta(
                minutes=OTP_EXPIRY_MINUTES
            ),
            attempts=0,
            created_at=now,
        )

        db.add(otp_record)
        db.flush()

        # Keep the user-row lock until the request is completed.
        send_password_reset_otp(
            recipient=user.email,
            otp=otp,
        )

        db.commit()

    except Exception:
        db.rollback()

        logger.exception(
            "Failed to process password-reset OTP request"
        )

        # Keep the response generic.
        return generic_response

    return generic_response


# ============================================================
# RESET PASSWORD — VERIFY OTP AND SAVE NEW PASSWORD
# ============================================================

@router.post("/reset-password")
def reset_password(
    request: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    """
    Verify the OTP and update the account password.

    The OTP is single-use and expires after five minutes.
    All active sessions are revoked after a successful reset.
    """

    normalized_email = request.email.strip().lower()

    if (
        not normalized_email
        or len(request.otp) != OTP_LENGTH
        or not request.otp.isdigit()
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP",
        )

    if (
        len(request.new_password) < 8
        or len(request.new_password) > 128
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must contain between 8 and 128 characters",
        )

    try:
        # Lock the user row to coordinate password resets with
        # simultaneous OTP requests and other reset attempts.
        user = _get_user_by_email(
            db=db,
            email=normalized_email,
            lock=True,
        )

        if user is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired OTP",
            )

        now = _utc_now()

        otp_record = db.scalar(
            select(PasswordResetOTP)
            .where(
                PasswordResetOTP.user_id == user.id,
                PasswordResetOTP.consumed_at.is_(None),
            )
            .order_by(PasswordResetOTP.created_at.desc())
            .limit(1)
            .with_for_update()
        )

        if otp_record is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired OTP",
            )

        expires_at = _make_timezone_aware(
            otp_record.expires_at
        )

        if expires_at <= now:
            otp_record.consumed_at = now
            db.commit()

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired OTP",
            )

        if otp_record.attempts >= OTP_MAX_VERIFICATION_ATTEMPTS:
            otp_record.consumed_at = now
            db.commit()

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired OTP",
            )

        submitted_hash = _hash_reset_otp(request.otp)

        if not hmac.compare_digest(
            otp_record.otp_hash,
            submitted_hash,
        ):
            otp_record.attempts += 1

            if (
                otp_record.attempts
                >= OTP_MAX_VERIFICATION_ATTEMPTS
            ):
                otp_record.consumed_at = now

            db.commit()

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired OTP",
            )

        # Save the new password using the existing Argon2 helper.
        user.password_hash = hash_password(
            request.new_password
        )

        # Consume the OTP so it cannot be reused.
        otp_record.consumed_at = now

        # Revoke every active session belonging to this account.
        active_sessions = db.scalars(
            select(UserSession).where(
                UserSession.user_id == user.id,
                UserSession.revoked_at.is_(None),
            )
        ).all()

        for user_session in active_sessions:
            user_session.revoked_at = now
            user_session.last_seen_at = now

        # Invalidate any other unused OTP records.
        db.query(PasswordResetOTP).filter(
            PasswordResetOTP.user_id == user.id,
            PasswordResetOTP.id != otp_record.id,
            PasswordResetOTP.consumed_at.is_(None),
        ).update(
            {"consumed_at": now},
            synchronize_session=False,
        )

        db.commit()

    except HTTPException:
        raise

    except Exception:
        db.rollback()

        logger.exception(
            "Password reset failed"
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to reset password. Please try again.",
        )

    return {
        "message": (
            "Password reset successfully. "
            "Please log in using your new password."
        )
    }


# ============================================================
# CURRENT USER
# ============================================================

@router.get("/me")
def get_me(
    current_user: User = Depends(get_current_user),
):
    return {
        "id": current_user.id,
        "username": current_user.username,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "phone": current_user.phone,
        "role": current_user.role.name,
        "status": current_user.status,
        "email_verified": current_user.email_verified,
        "mfa_enabled": current_user.mfa_enabled,
        "created_at": current_user.created_at,
        "approved_at": current_user.approved_at,
        "approved_by": current_user.approved_by,
    }


# ============================================================
# HEARTBEAT
# ============================================================

@router.post("/heartbeat")
def heartbeat(
    credentials: HTTPAuthorizationCredentials = Depends(
        bearer_scheme
    ),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payload = decode_access_token(
        credentials.credentials
    )

    session_id = payload.get("sid")

    user_session = db.scalar(
        select(UserSession).where(
            UserSession.session_id == session_id,
            UserSession.user_id == current_user.id,
            UserSession.revoked_at.is_(None),
        )
    )

    if user_session is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Active session not found",
        )

    user_session.last_seen_at = _utc_now()
    db.commit()

    return {
        "message": "User activity recorded"
    }


# ============================================================
# LOGOUT
# ============================================================

@router.post("/logout")
def logout(
    credentials: HTTPAuthorizationCredentials = Depends(
        bearer_scheme
    ),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payload = decode_access_token(
        credentials.credentials
    )

    session_id = payload.get("sid")

    user_session = db.scalar(
        select(UserSession).where(
            UserSession.session_id == session_id,
            UserSession.user_id == current_user.id,
            UserSession.revoked_at.is_(None),
        )
    )

    if user_session is not None:
        now = _utc_now()
        user_session.revoked_at = now
        user_session.last_seen_at = now
        db.commit()

    return {
        "message": "Logged out successfully"
    }
