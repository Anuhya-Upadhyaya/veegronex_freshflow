
"""rename alternate phone to phone

Revision ID: 213268264529
Revises: 4450c1957a02
Create Date: 2026-11-13 10:03:19.338544
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "213268264529"
down_revision: Union[str, Sequence[str], None] = "4450c1957a02"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Rename alternate_phone to phone without losing existing data."""

    # Rename the existing column.
    op.alter_column(
        "customer_profiles",
        "alternate_phone",
        new_column_name="phone",
        existing_type=sa.String(length=20),
        existing_nullable=True,
    )

    # Make phone non-nullable to match the SQLAlchemy model.
    op.alter_column(
        "customer_profiles",
        "phone",
        existing_type=sa.String(length=20),
        existing_nullable=True,
        nullable=False,
    )


def downgrade() -> None:
    """Restore the original alternate_phone column."""

    # Restore nullable status before renaming.
    op.alter_column(
        "customer_profiles",
        "phone",
        existing_type=sa.String(length=20),
        existing_nullable=False,
        nullable=True,
    )

    # Rename phone back to alternate_phone.
    op.alter_column(
        "customer_profiles",
        "phone",
        new_column_name="alternate_phone",
        existing_type=sa.String(length=20),
        existing_nullable=True,
    )
