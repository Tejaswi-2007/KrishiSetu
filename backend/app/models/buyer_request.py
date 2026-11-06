"""BuyerRequest model — purchase requests created by traders/buyers."""
import enum
from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, Text, Numeric, DateTime, Enum, ForeignKey, Index,
)
from app.core.database import Base


class BuyerRequestStatus(str, enum.Enum):
    OPEN = "open"
    FULFILLED = "fulfilled"
    CANCELLED = "cancelled"
    EXPIRED = "expired"


class BuyerRequest(Base):
    """A trader's purchase request visible to farmers."""
    __tablename__ = "buyer_requests"

    id = Column(Integer, primary_key=True, autoincrement=True)
    buyer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    crop_name = Column(String(255), nullable=False)
    quantity = Column(Numeric(12, 2), nullable=False)
    unit = Column(String(20), nullable=False, default="kg")
    max_price = Column(Numeric(12, 2), nullable=True)
    location = Column(String(255), nullable=True)
    notes = Column(Text, nullable=True)
    status = Column(Enum(BuyerRequestStatus), default=BuyerRequestStatus.OPEN, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    __table_args__ = (
        Index("ix_buyer_request_buyer", "buyer_id"),
        Index("ix_buyer_request_status", "status"),
        Index("ix_buyer_request_crop", "crop_name"),
    )

