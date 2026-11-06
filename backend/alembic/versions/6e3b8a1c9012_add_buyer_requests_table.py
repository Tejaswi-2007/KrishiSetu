"""Add buyer_requests table.

Revision ID: 6e3b8a1c9012
Revises: 5d2a91c7b840
Create Date: 2026-11-01 22:00:00
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "6e3b8a1c9012"
down_revision: Union[str, None] = "5d2a91c7b840"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create buyer_requests table
    op.create_table(
        "buyer_requests",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("buyer_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("crop_name", sa.String(length=255), nullable=False),
        sa.Column("quantity", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column("unit", sa.String(length=20), nullable=False, server_default="kg"),
        sa.Column("max_price", sa.Numeric(precision=12, scale=2), nullable=True),
        sa.Column("location", sa.String(length=255), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("status", sa.Enum("open", "fulfilled", "cancelled", "expired", name="buyerrequeststatus"), nullable=False, server_default="open"),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
    )
    op.create_index("ix_buyer_request_buyer", "buyer_requests", ["buyer_id"])
    op.create_index("ix_buyer_request_status", "buyer_requests", ["status"])
    op.create_index("ix_buyer_request_crop", "buyer_requests", ["crop_name"])


def downgrade() -> None:
    op.drop_index("ix_buyer_request_crop", table_name="buyer_requests")
    op.drop_index("ix_buyer_request_status", table_name="buyer_requests")
    op.drop_index("ix_buyer_request_buyer", table_name="buyer_requests")
    op.drop_table("buyer_requests")
    op.execute("DROP TYPE IF EXISTS buyerrequeststatus")
