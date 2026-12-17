
"""Create password reset OTPs.

Revision ID: 5af59aa8a76d
Revises: c7e4b1a9d203
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# Revision identifiers, used by Alembic.
revision: str = "5af59aa8a76d"
down_revision: Union[str, Sequence[str], None] = "c7e4b1a9d203"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create the password reset OTP table."""

    op.create_table(
        "password_reset_otps",
        sa.Column(
            "id",
            sa.Integer(),
            primary_key=True,
            nullable=False,
        ),
        sa.Column(
            "user_id",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "otp_hash",
            sa.String(length=255),
            nullable=False,
        ),
        sa.Column(
            "expires_at",
            sa.DateTime(timezone=True),
            nullable=False,
        ),
        sa.Column(
            "attempts",
            sa.Integer(),
            nullable=False,
            server_default="0",
        ),
        sa.Column(
            "consumed_at",
            sa.DateTime(timezone=True),
            nullable=True,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )

    # Index for finding OTP records by user.
    op.create_index(
        "ix_password_reset_otps_user_id",
        "password_reset_otps",
        ["user_id"],
        unique=False,
    )

    # Composite index for retrieving a user's recent OTP records.
    op.create_index(
        "ix_password_reset_otps_user_created",
        "password_reset_otps",
        ["user_id", "created_at"],
        unique=False,
    )


def downgrade() -> None:
    """Remove the password reset OTP table."""

    op.drop_index(
        "ix_password_reset_otps_user_created",
        table_name="password_reset_otps",
    )

    op.drop_index(
        "ix_password_reset_otps_user_id",
        table_name="password_reset_otps",
    )

    op.drop_table("password_reset_otps")
