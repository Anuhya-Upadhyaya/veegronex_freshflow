
import pytest
from pydantic import ValidationError

from app.schemas.auth import AdminCreateRequest


def valid_admin_data():
    return {
        "full_name": "FreshFlow Administrator",
        "username": "freshflow_admin",
        "email": "admin@example.com",
        "phone": "9876543210",
        "password": "FreshFlow@Admin2026",
        "confirm_password": "FreshFlow@Admin2026",
    }


def test_admin_create_request_accepts_valid_data():
    admin = AdminCreateRequest(**valid_admin_data())

    assert admin.full_name == "FreshFlow Administrator"
    assert admin.username == "freshflow_admin"
    assert admin.email == "admin@example.com"
    assert admin.phone == "9876543210"
    assert admin.password == admin.confirm_password


def test_admin_create_request_rejects_password_mismatch():
    data = valid_admin_data()
    data["confirm_password"] = "DifferentPassword@2026"

    with pytest.raises(ValidationError):
        AdminCreateRequest(**data)


def test_admin_create_request_rejects_password_shorter_than_12_characters():
    data = valid_admin_data()
    data["password"] = "Short@123"
    data["confirm_password"] = "Short@123"

    with pytest.raises(ValidationError):
        AdminCreateRequest(**data)
