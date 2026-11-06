"""Pydantic schemas for buyer requests."""
from datetime import datetime
from decimal import Decimal
from typing import Optional, List
from pydantic import BaseModel, Field


class BuyerRequestCreate(BaseModel):
    crop_name: str = Field(..., min_length=1, max_length=255)
    quantity: Decimal = Field(..., gt=0, max_digits=12, decimal_places=2)
    unit: str = Field(default="kg", max_length=20)
    max_price: Optional[Decimal] = Field(None, gt=0, max_digits=12, decimal_places=2)
    location: Optional[str] = Field(None, max_length=255)
    notes: Optional[str] = None
    expires_at: Optional[datetime] = None


class BuyerRequestUpdate(BaseModel):
    quantity: Optional[Decimal] = Field(None, gt=0, max_digits=12, decimal_places=2)
    unit: Optional[str] = Field(None, max_length=20)
    max_price: Optional[Decimal] = Field(None, gt=0, max_digits=12, decimal_places=2)
    location: Optional[str] = None
    notes: Optional[str] = None
    expires_at: Optional[datetime] = None


class BuyerRequestResponse(BaseModel):
    id: int
    buyer_id: int
    crop_name: str
    quantity: Decimal
    unit: str
    max_price: Optional[Decimal] = None
    location: Optional[str] = None
    notes: Optional[str] = None
    status: str
    expires_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    buyer_name: Optional[str] = None

    model_config = {"from_attributes": True}


class BuyerRequestRespond(BaseModel):
    offered_price: Optional[Decimal] = Field(None, gt=0, max_digits=12, decimal_places=2)
    quantity: Optional[Decimal] = Field(None, gt=0, max_digits=12, decimal_places=2)
    notes: str = Field(..., min_length=2, max_length=2000)
    create_deal_room: bool = False


class PaginatedBuyerRequests(BaseModel):
    items: List[BuyerRequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

