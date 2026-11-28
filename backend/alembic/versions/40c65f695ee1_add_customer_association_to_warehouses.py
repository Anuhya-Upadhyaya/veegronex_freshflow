
"""add customer association to warehouses

Revision ID: 40c65f695ee1
Revises: 9d720260284b
Create Date: 2026-11-17 20:22:19.307138
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "40c65f695ee1"
down_revision: Union[str, Sequence[str], None] = "9d720260284b"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add customer association to warehouses."""

    op.add_column(
        "warehouses",
        sa.Column("customer_id", sa.Integer(), nullable=True),
    )

    op.create_index(
        "ix_warehouses_customer_id",
        "warehouses",
        ["customer_id"],
        unique=False,
    )

    op.create_foreign_key(
        "fk_warehouses_customer_id_customers",
        "warehouses",
        "customers",
        ["customer_id"],
        ["id"],
        ondelete="CASCADE",
    )


def downgrade() -> None:
    """Remove customer association from warehouses."""

    op.drop_constraint(
        "fk_warehouses_customer_id_customers",
        "warehouses",
        type_="foreignkey",
    )

    op.drop_index(
        "ix_warehouses_customer_id",
        table_name="warehouses",
    )

    op.drop_column("warehouses", "customer_id")
