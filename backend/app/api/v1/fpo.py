"""FPO Membership API endpoints for farmers."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User, UserRole
from app.models.profile import FPOMembership, FPOProfile

router = APIRouter()


class FPOMembershipResponse(BaseModel):
    id: int
    fpo_id: int
    farmer_user_id: int
    role: Optional[str] = None
    can_list_crops: Optional[bool] = None
    can_negotiate: Optional[bool] = None
    is_active: Optional[bool] = None
    joined_at: datetime
    fpo_name: Optional[str] = None

    model_config = {"from_attributes": True}


class FPOListItem(BaseModel):
    id: int
    org_name: str
    district: Optional[str] = None
    state: Optional[str] = None
    member_count: Optional[int] = None
    is_verified: Optional[bool] = None


@router.get("/fpos", response_model=List[FPOListItem])
def list_fpos(db: Session = Depends(get_db)):
    """List all FPOs (public — for farmers to browse and join)."""
    fpos = db.query(FPOProfile).all()
    return [
        FPOListItem(
            id=f.id,
            org_name=f.org_name,
            district=f.district,
            state=f.state,
            member_count=f.member_count,
            is_verified=f.is_verified,
        )
        for f in fpos
    ]


@router.get("/memberships/my", response_model=List[FPOMembershipResponse])
def my_memberships(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get the current farmer's FPO memberships."""
    memberships = db.query(FPOMembership).filter(
        FPOMembership.farmer_user_id == current_user.id
    ).all()

    result = []
    for m in memberships:
        fpo = db.query(FPOProfile).filter(FPOProfile.id == m.fpo_id).first()
        result.append(FPOMembershipResponse(
            id=m.id,
            fpo_id=m.fpo_id,
            farmer_user_id=m.farmer_user_id,
            role=m.role,
            can_list_crops=m.can_list_crops,
            can_negotiate=m.can_negotiate,
            is_active=m.is_active,
            joined_at=m.joined_at,
            fpo_name=fpo.org_name if fpo else None,
        ))
    return result


@router.post("/memberships/join/{fpo_id}", response_model=FPOMembershipResponse, status_code=201)
def join_fpo(
    fpo_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Request to join an FPO. Only farmers can join."""
    if current_user.role != UserRole.FARMER:
        raise HTTPException(status_code=403, detail="Only farmers can join FPOs")

    fpo = db.query(FPOProfile).filter(FPOProfile.id == fpo_id).first()
    if not fpo:
        raise HTTPException(status_code=404, detail="FPO not found")

    existing = db.query(FPOMembership).filter(
        FPOMembership.fpo_id == fpo_id,
        FPOMembership.farmer_user_id == current_user.id,
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already a member of this FPO")

    membership = FPOMembership(
        fpo_id=fpo_id,
        farmer_user_id=current_user.id,
        is_active=True,
        can_list_crops=True,
        can_negotiate=True,
        can_approve_deals=False,
    )
    db.add(membership)
    db.commit()
    db.refresh(membership)

    return FPOMembershipResponse(
        id=membership.id,
        fpo_id=membership.fpo_id,
        farmer_user_id=membership.farmer_user_id,
        role=membership.role,
        can_list_crops=membership.can_list_crops,
        can_negotiate=membership.can_negotiate,
        is_active=membership.is_active,
        joined_at=membership.joined_at,
        fpo_name=fpo.org_name,
    )


@router.delete("/memberships/{membership_id}", status_code=204)
def leave_fpo(
    membership_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Leave an FPO."""
    membership = db.query(FPOMembership).filter(FPOMembership.id == membership_id).first()
    if not membership:
        raise HTTPException(status_code=404, detail="Membership not found")
    if membership.farmer_user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only leave your own memberships")

    db.delete(membership)
    db.commit()
    return None

