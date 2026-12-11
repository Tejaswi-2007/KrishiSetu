"""Authentication API endpoints."""
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.core.rate_limit import limiter
from app.core.config import get_settings
from app.models.user import User
from app.schemas.user import (
    UserRegister, UserLogin, TokenResponse, UserResponse,
    UserUpdate, PasswordChange,
)
from app.services.auth_service import AuthService

router = APIRouter()

_settings = get_settings()
_auth_rate = _settings.RATE_LIMIT_AUTH


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit(_auth_rate)
def register(request: Request, data: UserRegister, db: Session = Depends(get_db)):
    """Register a new user account."""
    user = AuthService.register(db, data)
    _, token = AuthService.authenticate(db, UserLogin(email=data.email, password=data.password))
    return TokenResponse(
        access_token=token,
        user=UserResponse.model_validate(user),
    )


@router.post("/login", response_model=TokenResponse)
@limiter.limit(_auth_rate)
def login(request: Request, data: UserLogin, db: Session = Depends(get_db)):
    """Login with email and password."""
    user, token = AuthService.authenticate(db, data)
    return TokenResponse(
        access_token=token,
        user=UserResponse.model_validate(user),
    )


@router.get("/me", response_model=UserResponse)
def get_current_user_info(current_user: User = Depends(get_current_user)):
    """Get the current authenticated user's info."""
    return UserResponse.model_validate(current_user)


@router.patch("/me", response_model=UserResponse)
def update_profile(
    data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update the current user's profile."""
    updates = data.model_dump(exclude_unset=True)
    user = AuthService.update_user(db, current_user, updates)
    return UserResponse.model_validate(user)


@router.post("/change-password")
@limiter.limit(_auth_rate)
def change_password(
    request: Request,
    data: PasswordChange,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Change the current user's password."""
    AuthService.change_password(db, current_user, data.current_password, data.new_password)
    return {"detail": "Password changed successfully"}
