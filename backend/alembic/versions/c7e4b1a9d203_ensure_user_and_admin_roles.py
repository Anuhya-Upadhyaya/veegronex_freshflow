
"""Ensure user and admin roles exist.

Revision ID: c7e4b1a9d203
Revises: 8f3c2a91d6b4
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c7e4b1a9d203"
down_revision: Union[str, Sequence[str], None] = "8f3c2a91d6b4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        sa.text("""
            INSERT INTO roles (name)
            VALUES ('user'), ('admin')
            ON CONFLICT (name) DO NOTHING
        """)
    )


def downgrade() -> None:
    # Keep roles during downgrade because existing user accounts
    # may depend on them.
    pass
