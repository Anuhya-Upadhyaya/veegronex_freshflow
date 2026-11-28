
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Index, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def utc_now():
    return datetime.now(timezone.utc)


class CustomerStatusHistory(Base):
    __tablename__ = "customer_status_history"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    # "customer" = customers table
    # "profile" = customer_profiles table
    customer_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        index=True,
    )

    customer_id: Mapped[int] = mapped_column(
        nullable=False,
        index=True,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    changed_by_user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    changed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
        index=True,
    )

    __table_args__ = (
        Index(
            "ix_customer_status_history_customer",
            "customer_type",
            "customer_id",
            "changed_at",
        ),
    )


class CustomerOrderRequest(Base):
    __tablename__ = "customer_order_requests"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    # "customer" = customers table
    # "profile" = customer_profiles table
    customer_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        index=True,
    )

    customer_id: Mapped[int] = mapped_column(
        nullable=False,
        index=True,
    )

    requested_by_user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    vegetable_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    quantity_kg: Mapped[float] = mapped_column(
        Numeric(12, 2),
        nullable=False,
    )

    # Existing warehouse selected by the user, if applicable.
    warehouse_id: Mapped[int | None] = mapped_column(
        ForeignKey("warehouses.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # Snapshot of the delivery location at the time of the order.
    # This preserves the location even if the warehouse is later changed.
    delivery_location: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
        index=True,
    )

    __table_args__ = (
        Index(
            "ix_customer_order_requests_customer",
            "customer_type",
            "customer_id",
            "created_at",
        ),
    )
