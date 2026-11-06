
"""Auction API endpoints."""

from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User, UserRole
from app.models.auction import Auction, Bid, AuctionStatus
from app.models.notification import Notification, NotificationType
from app.models.listing import CropListing, ListingStatus
from app.schemas.auction import (
    AuctionCreate,
    AuctionOut,
    BidCreate,
    BidOut,
    MyBidOut,
    PaginatedAuctions,
)

router = APIRouter()


def get_bid_summary(db: Session, auction_id: int):
    """Return the highest bid and total number of bids."""
    highest = (
        db.query(Bid.amount)
        .filter(Bid.auction_id == auction_id)
        .order_by(Bid.amount.desc())
        .first()
    )
    count = db.query(Bid).filter(Bid.auction_id == auction_id).count()
    return (highest[0] if highest else None), count


def _update_auction_statuses(db: Session) -> None:
    """Move scheduled auctions live when their window opens and complete expired ones."""
    now = datetime.now(timezone.utc)
    changed = False

    auctions = db.query(Auction).filter(
        Auction.status.in_([AuctionStatus.SCHEDULED, AuctionStatus.LIVE])
    ).all()

    for auction in auctions:
        start_time = auction.start_time
        end_time = auction.end_time
        if start_time.tzinfo is None:
            start_time = start_time.replace(tzinfo=timezone.utc)
        if end_time.tzinfo is None:
            end_time = end_time.replace(tzinfo=timezone.utc)

        new_status = auction.status
        if now < start_time:
            new_status = AuctionStatus.SCHEDULED
        elif now <= end_time:
            new_status = AuctionStatus.LIVE
        else:
            new_status = AuctionStatus.COMPLETED

        if auction.status != new_status:
            auction.status = new_status
            changed = True

    if changed:
        try:
            db.commit()
        except SQLAlchemyError:
            db.rollback()
            raise



@router.post(
    "/",
    response_model=AuctionOut,
    status_code=status.HTTP_201_CREATED,
)
def create_auction(
    auction_in: AuctionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create an auction for the authenticated user. Only farmers can create auctions."""
    if current_user.role not in (UserRole.FARMER, UserRole.FPO_ADMIN):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only farmers can create auctions",
        )
    if auction_in.start_time >= auction_in.end_time:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="start_time must be before end_time",
        )

    db_auction = Auction(
        seller_id=current_user.id,
        crop_name=auction_in.crop_name,
        crop_variety=auction_in.crop_variety,
        category=auction_in.category,
        quantity=auction_in.quantity,
        unit=auction_in.unit,
        starting_price=auction_in.starting_price,
        expected_price=auction_in.expected_price,
        location=auction_in.location,
        start_time=auction_in.start_time,
        end_time=auction_in.end_time,
        status=AuctionStatus.SCHEDULED,
    )

    try:
        db.add(db_auction)
        db.commit()
        db.refresh(db_auction)
        return db_auction
    except SQLAlchemyError:
        db.rollback()
        # Keep database details in the backend logs, not the API response.
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not save auction. Check backend logs for the database error.",
        )


@router.get("/", response_model=PaginatedAuctions)
def list_auctions(
    page: int = 1,
    page_size: int = 20,
    db: Session = Depends(get_db),
):
    """Return a paginated list of auctions."""
    if page < 1 or page_size < 1 or page_size > 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="page must be >= 1 and page_size must be between 1 and 100",
        )

    _update_auction_statuses(db)

    total = db.query(Auction).count()
    auctions = (
        db.query(Auction)
        .order_by(Auction.start_time.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    seller_ids = {a.seller_id for a in auctions}
    sellers = {u.id: u.full_name for u in db.query(User).filter(User.id.in_(seller_ids)).all()} if seller_ids else {}

    items = []
    for auction in auctions:
        out = AuctionOut.model_validate(auction)
        highest, count = get_bid_summary(db, auction.id)
        out.highest_bid = highest
        out.bid_count = count
        out.seller_name = sellers.get(auction.seller_id)
        items.append(out)

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


@router.get("/my/bids", response_model=List[MyBidOut])
def get_my_bids(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return all bids placed by the authenticated trader/user."""
    _update_auction_statuses(db)
    bids = (
        db.query(Bid)
        .filter(Bid.bidder_id == current_user.id)
        .order_by(Bid.created_at.desc())
        .all()
    )
    results = []
    for bid in bids:
        auction = db.query(Auction).filter(Auction.id == bid.auction_id).first()
        if not auction:
            continue
        highest, _ = get_bid_summary(db, auction.id)
        seller = db.query(User).filter(User.id == auction.seller_id).first()
        results.append(MyBidOut(
            id=bid.id,
            auction_id=auction.id,
            amount=bid.amount,
            created_at=bid.created_at,
            crop_name=auction.crop_name,
            quantity=auction.quantity,
            unit=auction.unit,
            starting_price=auction.starting_price,
            auction_status=auction.status.value,
            highest_bid=highest,
            seller_name=seller.full_name if seller else None,
            is_winning=(highest is not None and bid.amount == highest),
        ))
    return results


@router.get("/{auction_id}", response_model=AuctionOut)
def get_auction(
    auction_id: int,
    db: Session = Depends(get_db),
):
    """Return details for one auction."""
    _update_auction_statuses(db)
    auction = db.query(Auction).filter(Auction.id == auction_id).first()

    if not auction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auction not found",
        )

    out = AuctionOut.model_validate(auction)
    highest, count = get_bid_summary(db, auction.id)
    out.highest_bid = highest
    out.bid_count = count
    seller = db.query(User).filter(User.id == auction.seller_id).first()
    out.seller_name = seller.full_name if seller else None
    return out


@router.get("/{auction_id}/bids", response_model=List[BidOut])
def get_auction_bids(
    auction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return all bids for an auction."""
    auction = db.query(Auction).filter(Auction.id == auction_id).first()
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")

    bids = (
        db.query(Bid)
        .filter(Bid.auction_id == auction_id)
        .order_by(Bid.amount.desc())
        .all()
    )
    highest = bids[0].amount if bids else None

    bidder_ids = {b.bidder_id for b in bids}
    bidders = {u.id: u.full_name for u in db.query(User).filter(User.id.in_(bidder_ids)).all()} if bidder_ids else {}

    items = []
    for b in bids:
        out = BidOut.model_validate(b)
        if current_user.id == auction.seller_id or current_user.id == b.bidder_id or current_user.role == UserRole.ADMIN:
            out.bidder_name = bidders.get(b.bidder_id, "Bidder")
        else:
            out.bidder_name = f"Bidder #{b.bidder_id}"
        out.is_highest = (highest is not None and b.amount == highest)
        items.append(out)
    return items


@router.post(
    "/{auction_id}/bid",
    response_model=BidOut,
    status_code=status.HTTP_201_CREATED,
)
def place_bid(
    auction_id: int,
    bid_in: BidCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Place a bid on an active auction."""
    auction = (
        db.query(Auction)
        .filter(Auction.id == auction_id)
        .with_for_update()
        .first()
    )

    if not auction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auction not found",
        )

    now = datetime.now(timezone.utc)

    start_time = auction.start_time
    end_time = auction.end_time

    if start_time.tzinfo is None:
        start_time = start_time.replace(tzinfo=timezone.utc)
    if end_time.tzinfo is None:
        end_time = end_time.replace(tzinfo=timezone.utc)

    if not (start_time <= now <= end_time):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Auction is outside its bidding time window",
        )

    if auction.status != AuctionStatus.LIVE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Auction is not live",
        )

    if auction.seller_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Seller cannot bid on own auction",
        )

    highest, _ = get_bid_summary(db, auction.id)

    minimum = highest if highest is not None else auction.starting_price
    if bid_in.amount <= minimum:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Bid must be higher than the current highest bid or starting price",
        )

    db_bid = Bid(
        auction_id=auction.id,
        bidder_id=current_user.id,
        amount=bid_in.amount,
    )

    try:
        db.add(db_bid)

        # Send notification to seller
        notif = Notification(
            user_id=auction.seller_id,
            type=NotificationType.SYSTEM,
            title="New Bid Received",
            message=f"A new bid of ₹{bid_in.amount:,.2f} was placed on your auction for {auction.crop_name}.",
            link="/farmer/auctions",
            related_id=auction.id,
            related_type="auction",
        )
        db.add(notif)

        db.commit()
        db.refresh(db_bid)
        out = BidOut.model_validate(db_bid)
        out.bidder_name = current_user.full_name
        out.is_highest = True
        return out
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not save bid. Check backend logs for the database error.",
        )


@router.post("/{auction_id}/bids/{bid_id}/accept", response_model=AuctionOut)
def accept_auction_bid(
    auction_id: int,
    bid_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Farmer accepts a bid to complete the auction."""
    auction = db.query(Auction).filter(Auction.id == auction_id).with_for_update().first()
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")
    if auction.seller_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only the auction seller can accept a bid")
    if auction.status == AuctionStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Auction is already completed")

    bid = db.query(Bid).filter(Bid.id == bid_id, Bid.auction_id == auction_id).first()
    if not bid:
        raise HTTPException(status_code=404, detail="Bid not found for this auction")

    # Mark auction completed
    auction.status = AuctionStatus.COMPLETED
    now = datetime.now(timezone.utc)
    auction.end_time = now

    # If linked listing exists, mark it SOLD
    if auction.listing_id:
        listing = db.query(CropListing).filter(CropListing.id == auction.listing_id).first()
        if listing:
            listing.status = ListingStatus.SOLD
            listing.quantity_remaining = 0

    # Notify winning bidder
    bidder_notif = Notification(
        user_id=bid.bidder_id,
        type=NotificationType.SYSTEM,
        title="Auction Won! Your Bid Was Accepted",
        message=f"Congratulations! Your bid of ₹{bid.amount:,.2f} on auction #{auction.id} for {auction.crop_name} was accepted by the seller.",
        link="/trader",
        related_id=auction.id,
        related_type="auction",
    )
    db.add(bidder_notif)

    # Notify seller
    seller_notif = Notification(
        user_id=auction.seller_id,
        type=NotificationType.SYSTEM,
        title="Auction Bid Accepted",
        message=f"You accepted bid #{bid.id} of ₹{bid.amount:,.2f} for your auction of {auction.crop_name}.",
        link="/farmer/auctions",
        related_id=auction.id,
        related_type="auction",
    )
    db.add(seller_notif)

    db.commit()
    db.refresh(auction)

    out = AuctionOut.model_validate(auction)
    highest, count = get_bid_summary(db, auction.id)
    out.highest_bid = highest
    out.bid_count = count
    out.seller_name = current_user.full_name
    return out


@router.post("/{auction_id}/bids/{bid_id}/reject", status_code=status.HTTP_200_OK)
def reject_auction_bid(
    auction_id: int,
    bid_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Farmer rejects a bid."""
    auction = db.query(Auction).filter(Auction.id == auction_id).first()
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")
    if auction.seller_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only the auction seller can reject a bid")

    bid = db.query(Bid).filter(Bid.id == bid_id, Bid.auction_id == auction_id).first()
    if not bid:
        raise HTTPException(status_code=404, detail="Bid not found for this auction")

    bidder_notif = Notification(
        user_id=bid.bidder_id,
        type=NotificationType.SYSTEM,
        title="Auction Bid Status Update",
        message=f"Your bid of ₹{bid.amount:,.2f} on auction #{auction.id} was not accepted by the seller.",
        link="/trader",
        related_id=auction.id,
        related_type="auction",
    )
    db.add(bidder_notif)
    db.commit()

    return {"detail": "Bid rejected", "bid_id": bid_id}
