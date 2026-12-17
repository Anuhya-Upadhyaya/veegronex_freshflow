
import os
from datetime import date, datetime, timezone
from decimal import Decimal

import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session


TEST_DATABASE_NAME = "freshflow_test"


@pytest.fixture
def postgres_engine():
    database_url = os.getenv("FRESHFLOW_TEST_DATABASE_URL")
    container = None

    if database_url:
        try:
            parsed_url = make_url(database_url)
        except Exception as exc:
            pytest.fail(
                f"Invalid FRESHFLOW_TEST_DATABASE_URL: {exc}"
            )

        if parsed_url.database != TEST_DATABASE_NAME:
            pytest.fail(
                f"Integration tests are allowed only on "
                f"'{TEST_DATABASE_NAME}'. "
                f"Configured database: {parsed_url.database}"
            )

        engine = create_engine(database_url)

        try:
            with engine.connect() as connection:
                connection.exec_driver_sql("SELECT 1")

        except Exception as exc:
            engine.dispose()
            pytest.fail(
                f"Could not connect to the configured test database: {exc}"
            )

    else:
        try:
            from testcontainers.postgres import PostgresContainer
        except ImportError:
            pytest.skip(
                "Testcontainers is unavailable and "
                "FRESHFLOW_TEST_DATABASE_URL is not configured."
            )

        container = PostgresContainer(
            "postgres:16-alpine",
            username="freshflow",
            password="testpass",
            dbname=TEST_DATABASE_NAME,
        )

        try:
            container.start()
        except Exception as exc:
            pytest.skip(
                f"PostgreSQL Testcontainer could not start. "
                f"Docker may be unavailable: {exc}"
            )

        engine = create_engine(container.get_connection_url())

    try:
        yield engine
    finally:
        engine.dispose()

        if container is not None:
            container.stop()


@pytest.mark.integration
def test_price_entry_persists_and_can_be_read_from_postgres(
    postgres_engine,
):
    from app.db.base import Base
    import app.models
    from app.models.price_entry import PriceEntry
    from app.models.user import User
    from app.models.role import Role

    Base.metadata.create_all(postgres_engine)

    with Session(postgres_engine) as session:
        role = Role(name="user")
        session.add(role)
        session.flush()

        user = User(
            full_name="Integration User",
            username="integration-user",
            email="integration@example.com",
            phone="9000000000",
            password_hash="not-a-real-password-hash",
            role_id=role.id,
            status="approved",
            email_verified=False,
            mfa_enabled=False,
        )

        session.add(user)
        session.flush()

        entry = PriceEntry(
            user_id=user.id,
            submitter_name="Integration User",
            vegetable="Onion",
            price=Decimal("42.50"),
            unit="kg",
            entry_date=date(2026, 12, 1),
            created_at=datetime.now(timezone.utc),
            is_updated=False,
        )

        session.add(entry)
        session.commit()

        stored = session.scalar(
            select(PriceEntry).where(
                PriceEntry.vegetable == "Onion"
            )
        )

        assert stored is not None
        assert stored.price == Decimal("42.50")
        assert stored.unit == "kg"
        assert stored.user_id == user.id
