
from getpass import getpass

from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.role import Role
from app.models.user import User


def get_required_input(prompt: str) -> str:
    while True:
        value = input(prompt).strip()
        if value:
            return value
        print("This field is required.")


def update_admin_email(db, admin_role):
    print("\n=== Update Existing Administrator Email ===\n")

    identifier = get_required_input(
        "Enter existing administrator username or current email: "
    )

    admin = db.scalar(
        select(User)
        .join(Role, User.role_id == Role.id)
        .where(
            Role.name == "admin",
            or_(
                User.username == identifier,
                User.email == identifier.lower(),
            ),
        )
    )

    if admin is None:
        print("Error: administrator account not found.")
        return

    print(f"\nUsername: {admin.username}")
    print(f"Current email: {admin.email}")

    new_email = get_required_input("Enter new email address: ").lower()
    confirmation = get_required_input("Confirm new email address: ").lower()

    if new_email != confirmation:
        print("Error: email addresses do not match.")
        return

    if new_email == admin.email.lower():
        print("The administrator already uses this email address.")
        return

    existing_user = db.scalar(
        select(User).where(User.email == new_email)
    )

    if existing_user is not None:
        print("Error: this email address is already in use.")
        return

    print(f"\nNew email: {new_email}")
    confirm = input("Confirm email update? (yes/no): ").strip().lower()

    if confirm != "yes":
        print("Email update cancelled.")
        return

    admin.email = new_email

    # Require email verification again for the new address.
    admin.email_verified = False

    db.commit()

    print("\nAdministrator email updated successfully.")
    print(f"Username: {admin.username}")
    print(f"New email: {admin.email}")
    print(f"Status: {admin.status}")


def add_new_admin(db, admin_role):
    print("\n=== Add New Administrator ===\n")

    full_name = get_required_input("Full name: ")
    username = get_required_input("Username: ")
    email = get_required_input("Email: ").lower()
    phone = get_required_input("Phone number: ")

    password = getpass("Enter password: ")
    confirm_password = getpass("Confirm password: ")

    if password != confirm_password:
        print("Error: passwords do not match.")
        return

    if len(password) < 12:
        print("Error: password must contain at least 12 characters.")
        return

    if len(password) > 128:
        print("Error: password cannot exceed 128 characters.")
        return

    existing_user = db.scalar(
        select(User).where(
            or_(
                User.username == username,
                User.email == email,
                User.phone == phone,
            )
        )
    )

    if existing_user is not None:
        print("Error: username, email, or phone number already exists.")
        return

    admin = User(
        username=username,
        full_name=full_name,
        email=email,
        phone=phone,
        password_hash=hash_password(password),
        role_id=admin_role.id,
        status="approved",
        email_verified=False,
        mfa_enabled=False,
    )

    db.add(admin)
    db.commit()
    db.refresh(admin)

    print("\nNew administrator created successfully.")
    print(f"User ID: {admin.id}")
    print(f"Username: {admin.username}")
    print(f"Email: {admin.email}")
    print(f"Role: {admin.role.name}")
    print(f"Status: {admin.status}")


def main():
    print("\n=== FreshFlow Administrator Management ===")
    print("1. Update existing administrator email")
    print("2. Add a new administrator")
    print("3. Exit")

    choice = input("\nSelect an option: ").strip()

    if choice == "3":
        print("Exiting.")
        return

    if choice not in ("1", "2"):
        print("Invalid option.")
        return

    try:
        with SessionLocal() as db:
            admin_role = db.scalar(
                select(Role).where(Role.name == "admin")
            )

            if admin_role is None:
                print(
                    "Error: admin role is not configured. "
                    "Run database migrations first."
                )
                return

            if choice == "1":
                update_admin_email(db, admin_role)
            else:
                add_new_admin(db, admin_role)

    except IntegrityError:
        print(
            "Database conflict: one or more account details "
            "already exist. No changes were confirmed."
        )
    except Exception:
        print(
            "An unexpected error occurred. "
            "Check the backend logs for details."
        )


if __name__ == "__main__":
    main()
