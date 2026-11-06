"""Admin and FPO Analytics API endpoints."""
import csv
import io
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.user import User, UserRole
from app.models.profile import FarmerProfile, BuyerProfile, FPOProfile
from app.models.listing import CropListing, ListingStatus
from app.models.offer import Offer, OfferStatus
from app.models.deal_room import DealRoom
from app.models.agreement import Agreement
from app.models.transaction import Transaction
from app.models.support import SupportTicket
from app.models.audit import AuditLog
from app.models.notification import Notification
from app.models.auction import Auction, AuctionStatus, Bid
from app.models.buyer_request import BuyerRequest, BuyerRequestStatus

router = APIRouter()


@router.get("/dashboard")
def admin_dashboard(
    current_user: User = Depends(require_role("admin", "fpo_admin")),
    db: Session = Depends(get_db),
):
    """Get FPO & Admin dashboard analytics calculated from real database records."""
    farmers_count = db.query(User).filter(User.role == UserRole.FARMER).count()
    buyers_count = db.query(User).filter(User.role == UserRole.BUYER).count()
    fpo_admins_count = db.query(User).filter(User.role == UserRole.FPO_ADMIN).count()
    active_users = db.query(User).filter(User.is_active == True).count()

    # State-wise registration breakdown from real profile records
    farmer_states = (
        db.query(FarmerProfile.state, func.count(FarmerProfile.id))
        .filter(FarmerProfile.state.isnot(None))
        .group_by(FarmerProfile.state)
        .all()
    )
    buyer_states = (
        db.query(BuyerProfile.state, func.count(BuyerProfile.id))
        .filter(BuyerProfile.state.isnot(None))
        .group_by(BuyerProfile.state)
        .all()
    )

    state_counts: dict[str, dict[str, int]] = {}
    for state, count in farmer_states:
        s = state.strip()
        if s not in state_counts:
            state_counts[s] = {"farmers": 0, "traders": 0, "total": 0}
        state_counts[s]["farmers"] += count
        state_counts[s]["total"] += count

    for state, count in buyer_states:
        s = state.strip()
        if s not in state_counts:
            state_counts[s] = {"farmers": 0, "traders": 0, "total": 0}
        state_counts[s]["traders"] += count
        state_counts[s]["total"] += count

    state_breakdown = [
        {"state": s, "farmers": d["farmers"], "traders": d["traders"], "total": d["total"]}
        for s, d in sorted(state_counts.items(), key=lambda x: x[1]["total"], reverse=True)
    ]

    # Crop listings statistics
    total_listings = db.query(CropListing).count()
    active_listings = db.query(CropListing).filter(CropListing.status == ListingStatus.ACTIVE).count()
    sold_listings = db.query(CropListing).filter(CropListing.status == ListingStatus.SOLD).count()
    draft_listings = db.query(CropListing).filter(CropListing.status == ListingStatus.DRAFT).count()

    # Auction statistics
    total_auctions = db.query(Auction).count()
    live_auctions = db.query(Auction).filter(Auction.status == AuctionStatus.LIVE).count()
    scheduled_auctions = db.query(Auction).filter(Auction.status == AuctionStatus.SCHEDULED).count()
    completed_auctions = db.query(Auction).filter(Auction.status == AuctionStatus.COMPLETED).count()
    total_bids = db.query(Bid).count()

    # Buyer requests statistics
    total_buyer_requests = db.query(BuyerRequest).count()
    open_buyer_requests = db.query(BuyerRequest).filter(BuyerRequest.status == BuyerRequestStatus.OPEN).count()
    fulfilled_buyer_requests = db.query(BuyerRequest).filter(BuyerRequest.status == BuyerRequestStatus.FULFILLED).count()

    return {
        "users": {
            "total": db.query(User).count(),
            "farmers": farmers_count,
            "traders": buyers_count,
            "fpo_admins": fpo_admins_count,
            "active": active_users,
        },
        "state_breakdown": state_breakdown,
        "listings": {
            "total": total_listings,
            "active": active_listings,
            "sold": sold_listings,
            "draft": draft_listings,
        },
        "auctions": {
            "total": total_auctions,
            "live": live_auctions,
            "scheduled": scheduled_auctions,
            "completed": completed_auctions,
            "total_bids": total_bids,
        },
        "buyer_requests": {
            "total": total_buyer_requests,
            "open": open_buyer_requests,
            "fulfilled": fulfilled_buyer_requests,
        },
        "offers": {
            "total": db.query(Offer).count(),
            "pending": db.query(Offer).filter(Offer.status == OfferStatus.PENDING).count(),
            "accepted": db.query(Offer).filter(Offer.status == OfferStatus.ACCEPTED).count(),
        },
        "deal_rooms": db.query(DealRoom).count(),
        "agreements": db.query(Agreement).count(),
        "transactions": db.query(Transaction).count(),
        "support_tickets": {
            "total": db.query(SupportTicket).count(),
            "open": db.query(SupportTicket).filter(SupportTicket.status == "open").count(),
        },
    }


@router.get("/users")
def list_users(
    role: str = Query(None),
    is_active: bool = Query(None),
    q: str = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(require_role("admin", "fpo_admin")),
    db: Session = Depends(get_db),
):
    """List all registered users with filters (real PostgreSQL records)."""
    query = db.query(User)
    if role:
        role_lower = role.lower()
        if role_lower in ("trader", "buyer"):
            query = query.filter(User.role == UserRole.BUYER)
        elif role_lower == "farmer":
            query = query.filter(User.role == UserRole.FARMER)
        elif role_lower in ("fpo_admin", "fpoadmin"):
            query = query.filter(User.role == UserRole.FPO_ADMIN)
        else:
            query = query.filter(User.role == UserRole(role))

    if is_active is not None:
        query = query.filter(User.is_active == is_active)
    if q:
        search = f"%{q}%"
        query = query.filter(
            (User.full_name.ilike(search)) | (User.email.ilike(search)) | (User.phone.ilike(search))
        )

    total = query.count()
    users = query.order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    return {
        "items": [
            {
                "id": u.id,
                "email": u.email,
                "phone": u.phone,
                "full_name": u.full_name,
                "role": "trader" if u.role == UserRole.BUYER else u.role.value,
                "is_active": u.is_active,
                "is_verified": u.is_verified,
                "language_pref": u.language_pref,
                "created_at": u.created_at.isoformat() if u.created_at else None,
                "last_login": u.last_login.isoformat() if u.last_login else None,
            }
            for u in users
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.patch("/users/{user_id}")
def update_user_admin(
    user_id: int,
    is_active: bool = Query(None),
    is_verified: bool = Query(None),
    role: str = Query(None),
    current_user: User = Depends(require_role("admin", "fpo_admin")),
    db: Session = Depends(get_db),
):
    """Admin/FPO update of user status and verification."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot modify your own account this way")

    if is_active is not None:
        user.is_active = is_active
    if is_verified is not None:
        user.is_verified = is_verified
    if role:
        r = role.lower()
        if r in ("trader", "buyer"):
            user.role = UserRole.BUYER
        elif r == "farmer":
            user.role = UserRole.FARMER
        elif r in ("fpo_admin", "fpoadmin"):
            user.role = UserRole.FPO_ADMIN
        else:
            user.role = UserRole(role)

    log = AuditLog(
        user_id=current_user.id,
        action="admin.user_update",
        resource_type="user",
        resource_id=user_id,
        details=f"Updated: is_active={is_active}, is_verified={is_verified}, role={role}",
    )
    db.add(log)
    db.commit()

    return {"detail": "User updated", "user_id": user_id}


@router.get("/export/users.csv")
def export_users_csv(
    current_user: User = Depends(require_role("admin", "fpo_admin")),
    db: Session = Depends(get_db),
):
    """Export real users from PostgreSQL database to CSV."""
    users = db.query(User).order_by(User.id.asc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Full Name", "Email", "Phone", "Role", "Active", "Verified", "Language", "Created At"])

    for u in users:
        writer.writerow([
            u.id,
            u.full_name,
            u.email,
            u.phone or "",
            "trader" if u.role == UserRole.BUYER else u.role.value,
            u.is_active,
            u.is_verified,
            u.language_pref,
            u.created_at.strftime("%Y-%m-%d %H:%M:%S") if u.created_at else "",
        ])

    csv_data = output.getvalue()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="krishisetu_users.csv"'},
    )


@router.get("/export/listings.csv")
def export_listings_csv(
    current_user: User = Depends(require_role("admin", "fpo_admin")),
    db: Session = Depends(get_db),
):
    """Export real crop listings from PostgreSQL database to CSV."""
    listings = db.query(CropListing).order_by(CropListing.id.asc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Listing ID", "Seller ID", "Crop Name", "Variety", "Category", "Quantity",
        "Unit", "Asking Price", "Currency", "Location", "District", "State", "Status", "Created At",
    ])

    for l in listings:
        writer.writerow([
            l.id,
            l.seller_id,
            l.crop_name,
            l.crop_variety or "",
            l.category or "",
            l.quantity,
            l.unit,
            l.asking_price,
            l.price_currency,
            l.location or "",
            l.district or "",
            l.state or "",
            l.status.value if l.status else "",
            l.created_at.strftime("%Y-%m-%d %H:%M:%S") if l.created_at else "",
        ])

    csv_data = output.getvalue()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="krishisetu_listings.csv"'},
    )


@router.get("/audit-logs")
def get_audit_logs(
    action: str = Query(None),
    user_id: int = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    current_user: User = Depends(require_role("admin", "fpo_admin")),
    db: Session = Depends(get_db),
):
    """View audit logs."""
    query = db.query(AuditLog)
    if action:
        query = query.filter(AuditLog.action.ilike(f"%{action}%"))
    if user_id:
        query = query.filter(AuditLog.user_id == user_id)

    total = query.count()
    logs = query.order_by(AuditLog.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    return {
        "items": [
            {
                "id": l.id,
                "user_id": l.user_id,
                "action": l.action,
                "resource_type": l.resource_type,
                "resource_id": l.resource_id,
                "details": l.details,
                "created_at": l.created_at.isoformat() if l.created_at else None,
            }
            for l in logs
        ],
        "total": total,
    }
