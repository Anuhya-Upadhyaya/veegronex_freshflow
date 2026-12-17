import pytest
from pydantic import ValidationError
from app.schemas.auth import RegisterRequest, LoginRequest

@pytest.mark.unit
def test_register_accepts_valid_employee():
    data = RegisterRequest(
        full_name="Test Employee", username="tester", email="tester@example.com",
        phone="9876543210", password="StrongPass123", confirm_password="StrongPass123",
        role="user",
    )
    assert data.role == "user"

@pytest.mark.unit
def test_register_accepts_customer_role():
    data = RegisterRequest(
        full_name="Test Customer", username="buyer1", email="buyer@example.com",
        phone="9876543211", password="StrongPass123", confirm_password="StrongPass123",
        role="customer",
    )
    assert data.role == "customer"

@pytest.mark.unit
def test_register_rejects_admin_role():
    with pytest.raises(ValidationError):
        RegisterRequest(
            full_name="Test Admin", username="admin1", email="admin@example.com",
            phone="9876543212", password="StrongPass123", confirm_password="StrongPass123",
            role="admin",
        )

@pytest.mark.unit
def test_register_rejects_password_mismatch():
    with pytest.raises(ValidationError, match="Passwords do not match"):
        RegisterRequest(
            full_name="Test Employee", username="tester2", email="tester2@example.com",
            phone="9876543213", password="StrongPass123", confirm_password="Different123",
        )

@pytest.mark.unit
def test_register_rejects_short_password():
    with pytest.raises(ValidationError):
        RegisterRequest(
            full_name="Test Employee", username="tester3", email="tester3@example.com",
            phone="9876543214", password="short", confirm_password="short",
        )

@pytest.mark.unit
def test_login_rejects_invalid_email():
    with pytest.raises(ValidationError):
        LoginRequest(email="not-an-email", password="anything")
