"""Buyer Requests API endpoints."""
import math
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User, UserRole
from app.models.buyer_request import BuyerRequest, BuyerRequestStatus
from app.models.notification import Notification, NotificationType
from app.models.deal_room import DealRoom, DealRoomParticipant, ParticipantRole, DealRoomStatus
from app.schemas.buyer_request import (
    BuyerRequestCreate, BuyerRequestUpdate, BuyerRequestResponse, BuyerRequestRespond, PaginatedBuyerRequests,
)

router = APIRouter()


def _to_response(req: BuyerRequest, buyer: User = None) -> BuyerRequestResponse:
    return BuyerRequestResponse(
        id=req.id,
        buyer_id=req.buyer_id,
        crop_name=req.crop_name,
        quantity=req.quantity,
        unit=req.unit,
        max_price=req.max_price,
        location=req.location,
        notes=req.notes,
        status=req.status.value,
        expires_at=req.expires_at,
        created_at=req.created_at,
        updated_at=req.updated_at,
        buyer_name=buyer.full_name if buyer else None,
    )


@router.get("", response_model=PaginatedBuyerRequests)
def list_buyer_requests(
    crop_name: str = Query(None),
    location: str = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Public list of open buyer requests (visible to all logged-in users)."""
    query = db.query(BuyerRequest).filter(BuyerRequest.status == BuyerRequestStatus.OPEN)
    if crop_name:
        query = query.filter(BuyerRequest.crop_name.ilike(f"%{crop_name}%"))
    if location:
        query = query.filter(BuyerRequest.location.ilike(f"%{location}%"))

    total = query.count()
    items_db = query.order_by(BuyerRequest.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    buyer_ids = {r.buyer_id for r in items_db}
    buyers = {u.id: u for u in db.query(User).filter(User.id.in_(buyer_ids)).all()} if buyer_ids else {}

    return PaginatedBuyerRequests(
        items=[_to_response(r, buyers.get(r.buyer_id)) for r in items_db],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=math.ceil(total / page_size) if total > 0 else 0,
    )


@router.get("/my", response_model=PaginatedBuyerRequests)
def my_buyer_requests(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get the current buyer/trader's own requests."""
    query = db.query(BuyerRequest).filter(BuyerRequest.buyer_id == current_user.id)
    total = query.count()
    items_db = query.order_by(BuyerRequest.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return PaginatedBuyerRequests(
        items=[_to_response(r, current_user) for r in items_db],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=math.ceil(total / page_size) if total > 0 else 0,
    )


@router.post("", response_model=BuyerRequestResponse, status_code=status.HTTP_201_CREATED)
def create_buyer_request(
    data: BuyerRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new buyer request. Only traders/buyers can create."""
    if current_user.role not in (UserRole.BUYER, UserRole.TRADER):
        raise HTTPException(status_code=403, detail="Only traders and buyers can create purchase requests")

    req = BuyerRequest(
        buyer_id=current_user.id,
        crop_name=data.crop_name,
        quantity=data.quantity,
        unit=data.unit,
        max_price=data.max_price,
        location=data.location,
        notes=data.notes,
        expires_at=data.expires_at,
        status=BuyerRequestStatus.OPEN,
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return _to_response(req, current_user)


@router.patch("/{request_id}", response_model=BuyerRequestResponse)
def update_buyer_request(
    request_id: int,
    data: BuyerRequestUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update own buyer request."""
    req = db.query(BuyerRequest).filter(BuyerRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.buyer_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only edit your own requests")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(req, field, value)

    db.commit()
    db.refresh(req)
    return _to_response(req, current_user)


@router.delete("/{request_id}", status_code=status.HTTP_204_NO_CONTENT)
def cancel_buyer_request(
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Cancel/delete own buyer request."""
    req = db.query(BuyerRequest).filter(BuyerRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.buyer_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="You can only cancel your own requests")

    req.status = BuyerRequestStatus.CANCELLED
    db.commit()
    return None


@router.post("/{request_id}/respond", status_code=status.HTTP_200_OK)
def respond_to_buyer_request(
    request_id: int,
    data: BuyerRequestRespond,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Farmer responds to a purchase request."""
    import uuid
    req = db.query(BuyerRequest).filter(BuyerRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.status != BuyerRequestStatus.OPEN:
        raise HTTPException(status_code=400, detail="This request is no longer open")
    if req.buyer_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot respond to your own purchase request")

    deal_room_id = None
    if data.create_deal_room:
        room = DealRoom(
            title=f"Deal Room: {req.crop_name} (Request #{req.id})",
            description=f"Negotiation between {current_user.full_name} and buyer for {req.crop_name}.",
            created_by=current_user.id,
            jitsi_room_name=f"krishisetu-{uuid.uuid4().hex[:12]}",
            video_enabled=True,
            status=DealRoomStatus.ACTIVE,
        )
        db.add(room)
        db.flush()
        db.add(DealRoomParticipant(room_id=room.id, user_id=current_user.id, role=ParticipantRole.HOST))
        db.add(DealRoomParticipant(room_id=room.id, user_id=req.buyer_id, role=ParticipantRole.PARTICIPANT))
        deal_room_id = room.id

    # Create notification for buyer
    notif_msg = f"{current_user.full_name} responded to your request for {req.crop_name}."
    if data.offered_price:
        notif_msg += f" Offered price: ₹{data.offered_price}."
    if data.notes:
        notif_msg += f" Note: {data.notes}"

    notif = Notification(
        user_id=req.buyer_id,
        type=NotificationType.SYSTEM,
        title=f"New Response on Purchase Request #{req.id}",
        message=notif_msg,
        link="/trader" if not deal_room_id else f"/deal-rooms/{deal_room_id}",
        related_id=req.id,
        related_type="buyer_request",
    )
    db.add(notif)
    db.commit()

    return {
        "detail": "Response sent successfully to buyer",
        "request_id": req.id,
        "deal_room_id": deal_room_id,
    }

