
"""add customer status history and order requests

Revision ID: 8f3c2a91d6b4
Revises: 40c65f695ee1
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "8f3c2a91d6b4"
down_revision: Union[str, Sequence[str], None] = "40c65f695ee1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "customer_status_history",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("customer_type", sa.String(length=20), nullable=False),
        sa.Column("customer_id", sa.Integer(), nullable=False),
        sa.Column(
            "status",
            sa.String(length=30),
            nullable=False,
        ),
        sa.Column(
            "changed_by_user_id",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "changed_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )

    op.create_index(
        "ix_customer_status_history_id",
        "customer_status_history",
        ["id"],
    )
    op.create_index(
        "ix_customer_status_history_customer_type",
        "customer_status_history",
        ["customer_type"],
    )
    op.create_index(
        "ix_customer_status_history_customer_id",
        "customer_status_history",
        ["customer_id"],
    )
    op.create_index(
        "ix_customer_status_history_changed_by_user_id",
        "customer_status_history",
        ["changed_by_user_id"],
    )
    op.create_index(
        "ix_customer_status_history_changed_at",
        "customer_status_history",
        ["changed_at"],
    )
    op.create_index(
        "ix_customer_status_history_customer",
        "customer_status_history",
        ["customer_type", "customer_id", "changed_at"],
    )

    op.create_table(
        "customer_order_requests",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("customer_type", sa.String(length=20), nullable=False),
        sa.Column("customer_id", sa.Integer(), nullable=False),
        sa.Column(
            "requested_by_user_id",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "vegetable_name",
            sa.String(length=150),
            nullable=False,
        ),
        sa.Column(
            "quantity_kg",
            sa.Numeric(12, 2),
            nullable=False,
        ),
        sa.Column(
            "warehouse_id",
            sa.Integer(),
            sa.ForeignKey("warehouses.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "delivery_location",
            sa.Text(),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )

    op.create_index(
        "ix_customer_order_requests_id",
        "customer_order_requests",
        ["id"],
    )
    op.create_index(
        "ix_customer_order_requests_customer_type",
        "customer_order_requests",
        ["customer_type"],
    )
    op.create_index(
        "ix_customer_order_requests_customer_id",
        "customer_order_requests",
        ["customer_id"],
    )
    op.create_index(
        "ix_customer_order_requests_requested_by_user_id",
        "customer_order_requests",
        ["requested_by_user_id"],
    )
    op.create_index(
        "ix_customer_order_requests_warehouse_id",
        "customer_order_requests",
        ["warehouse_id"],
    )
    op.create_index(
        "ix_customer_order_requests_created_at",
        "customer_order_requests",
        ["created_at"],
    )
    op.create_index(
        "ix_customer_order_requests_customer",
        "customer_order_requests",
        ["customer_type", "customer_id", "created_at"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_customer_order_requests_customer",
        table_name="customer_order_requests",
    )
    op.drop_index(
        "ix_customer_order_requests_created_at",
        table_name="customer_order_requests",
    )
    op.drop_index(
        "ix_customer_order_requests_warehouse_id",
        table_name="customer_order_requests",
    )
    op.drop_index(
        "ix_customer_order_requests_requested_by_user_id",
        table_name="customer_order_requests",
    )
    op.drop_index(
        "ix_customer_order_requests_customer_id",
        table_name="customer_order_requests",
    )
    op.drop_index(
        "ix_customer_order_requests_customer_type",
        table_name="customer_order_requests",
    )
    op.drop_index(
        "ix_customer_order_requests_id",
        table_name="customer_order_requests",
    )
    op.drop_table("customer_order_requests")

    op.drop_index(
        "ix_customer_status_history_customer",
        table_name="customer_status_history",
    )
    op.drop_index(
        "ix_customer_status_history_changed_at",
        table_name="customer_status_history",
    )
    op.drop_index(
        "ix_customer_status_history_changed_by_user_id",
        table_name="customer_status_history",
    )
    op.drop_index(
        "ix_customer_status_history_customer_id",
        table_name="customer_status_history",
    )
    op.drop_index(
        "ix_customer_status_history_customer_type",
        table_name="customer_status_history",
    )
    op.drop_index(
        "ix_customer_status_history_id",
        table_name="customer_status_history",
    )
    op.drop_table("customer_status_history")
