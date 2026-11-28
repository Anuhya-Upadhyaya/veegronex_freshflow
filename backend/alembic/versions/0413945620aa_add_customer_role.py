
"""Add customer role.

Revision ID: 5f8a2c9d41b7
Revises: 213268264529
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "5f8a2c9d41b7"
down_revision: Union[str, Sequence[str], None] = "213268264529"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        sa.text("""
            INSERT INTO roles (name)
            VALUES ('customer')
            ON CONFLICT (name) DO NOTHING
        """)
    )


def downgrade() -> None:
    op.execute(
        sa.text("""
            DELETE FROM roles
            WHERE name = 'customer'
              AND NOT EXISTS (
                  SELECT 1
                  FROM users
                  WHERE users.role_id = roles.id
              )
        """)
    )
