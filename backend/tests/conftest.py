import os
import pytest

# Ensure imports/configuration never use a developer's real database or secrets.
os.environ.setdefault("DATABASE_URL", "sqlite+pysqlite:///:memory:")
os.environ.setdefault("JWT_SECRET_KEY", "testing-only-secret-change-me-32-bytes-minimum")
os.environ.setdefault("DEBUG", "false")

@pytest.fixture
def fake_price_entry():
    from datetime import date, datetime, timezone
    from decimal import Decimal
    from types import SimpleNamespace
    return SimpleNamespace(
        id=1, vegetable="Onion", price=Decimal("42.50"), unit="kg",
        entry_date=date(2026, 12, 1), is_updated=False,
        created_at=datetime(2026, 12, 1, tzinfo=timezone.utc),
    )
