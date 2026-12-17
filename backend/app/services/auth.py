
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.models.role import Role
from app.models.user import User


def authenticate_user(
    db: Session,
    email: str,
    password: str,
) -> User | None:
    """
    Authenticate a user using email and password.

    Email comparison is case-insensitive.
    Only approved accounts are allowed to log in.
    """

    normalized_email = email.strip().lower()

    statement = select(User).where(
        func.lower(User.email) == normalized_email
    )

    user = db.scalar(statement)

    if user is None:
        return None

    # Verify the submitted password against the stored password hash.
    if not verify_password(password, user.password_hash):
        return None

    # Only approved accounts can access the application.
    if user.status != "approved":
        return None

    return user


def register_user(
    db: Session,
    *,
    full_name: str,
    username: str,
    email: str,
    phone: str,
    password: str,
    role_name: str = "user",
) -> User:
    """
    Register a new employee/user account.

    Public registration is restricted to user accounts.
    Newly registered accounts require administrator approval.
    """

    role_name = role_name.strip().lower()
    normalized_email = email.strip().lower()

    if role_name != "user":
        raise ValueError(
            "Only Employee/User registration is available."
        )

    # Check whether username already exists.
    existing_username = db.scalar(
        select(User).where(User.username == username)
    )

    if existing_username is not None:
        raise ValueError("Username is already registered")

    # Check email without considering capitalization.
    existing_email = db.scalar(
        select(User).where(
            func.lower(User.email) == normalized_email
        )
    )

    if existing_email is not None:
        raise ValueError("Email is already registered")

    # Check whether phone number already exists.
    existing_phone = db.scalar(
        select(User).where(User.phone == phone)
    )

    if existing_phone is not None:
        raise ValueError("Phone number is already registered")

    # Retrieve the user role.
    selected_role = db.scalar(
        select(Role).where(Role.name == "user")
    )

    if selected_role is None:
        raise ValueError(
            "User role is not configured. "
            "Please contact the administrator."
        )

    # Create the new user account.
    user = User(
        full_name=full_name,
        username=username,
        email=normalized_email,
        phone=phone,
        password_hash=hash_password(password),
        role_id=selected_role.id,
        status="pending",
        email_verified=False,
        mfa_enabled=False,
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


def approve_user(
    db: Session,
    *,
    user_id: int,
    admin_user_id: int,
) -> User:
    """
    Approve a pending user account.
    """

    user = db.get(User, user_id)

    if user is None:
        raise ValueError("User not found")

    if user.status != "pending":
        raise ValueError(
            f"User cannot be approved because their current "
            f"status is '{user.status}'"
        )

    user.status = "approved"
    user.approved_at = datetime.now(timezone.utc)
    user.approved_by = admin_user_id

    db.commit()
    db.refresh(user)

    return user


def get_all_users(
    db: Session,
) -> list[User]:
    """
    Retrieve all registered users.
    """

    statement = (
        select(User)
        .order_by(User.created_at.desc())
    )

    return list(db.scalars(statement).all())


def delete_user(
    db: Session,
    *,
    user_id: int,
    admin_user_id: int,
) -> User:
    """
    Delete a non-admin account while preserving valid
    approver references and historical price entries.
    """

    user = db.get(User, user_id)

    if user is None:
        raise ValueError("User not found")

    if user.id == admin_user_id:
        raise ValueError(
            "You cannot remove your own administrator account"
        )

    if user.role is not None and user.role.name.lower() == "admin":
        raise ValueError(
            "Administrator accounts cannot be removed here"
        )

    # Clear references where this user approved other accounts.
    approved_users = db.scalars(
        select(User).where(User.approved_by == user_id)
    ).all()

    for approved_user in approved_users:
        approved_user.approved_by = None

    # Delete the user.
    # Historical price entries should remain preserved through
    # the configured ON DELETE SET NULL foreign-key behaviour.
    db.delete(user)
    db.commit()

    return user
