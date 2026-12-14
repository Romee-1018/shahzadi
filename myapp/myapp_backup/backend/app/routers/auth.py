import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import create_access_token, hash_password, verify_password
from app.database import get_db
from app.dependencies import get_current_user
from app.models import PasswordResetToken, User
from app.schemas import (
    AuthResponse,
    ForgotPasswordRequest,
    GoogleLoginRequest,
    LoginRequest,
    MessageResponse,
    ResetPasswordRequest,
    SignupRequest,
    UserResponse,
)
from app.services.email import send_password_reset_code
from app.services.google_auth import verify_google_id_token

router = APIRouter(prefix="/auth", tags=["authentication"])
RESET_CODE_TTL = timedelta(minutes=10)
RESET_RESEND_COOLDOWN = timedelta(seconds=60)
MAX_RESET_ATTEMPTS = 5


def _hash_reset_code(user_id: int, code: str) -> str:
    value = f"{user_id}:{code}".encode()
    return hmac.new(settings.jwt_secret_key.encode(), value, hashlib.sha256).hexdigest()


@router.post("/signup", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def signup(payload: SignupRequest, database: Session = Depends(get_db)):
    email = str(payload.email).lower()
    doctor_id = payload.doctor_id.strip().lower() if payload.doctor_id else None
    if database.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail="Email already registered. Please login instead.")
    if doctor_id and database.scalar(select(User).where(User.doctor_id == doctor_id)):
        raise HTTPException(status_code=409, detail="Doctor ID already registered.")

    user = User(
        name=payload.name,
        email=email,
        doctor_id=doctor_id,
        password_hash=hash_password(payload.password),
    )
    database.add(user)
    try:
        database.commit()
    except IntegrityError:
        database.rollback()
        if database.scalar(select(User).where(User.email == email)):
            raise HTTPException(status_code=409, detail="Email already registered. Please login instead.") from None
        raise HTTPException(status_code=409, detail="Doctor ID already registered.") from None
    database.refresh(user)
    return user


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, database: Session = Depends(get_db)):
    identifier = payload.identifier.strip().lower()
    column = User.email if payload.identifier_type == "email" else User.doctor_id
    user = database.scalar(select(User).where(column == identifier))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email/doctor ID or password is incorrect.")
    return AuthResponse(access_token=create_access_token(user.id), user=user)


@router.post("/google", response_model=AuthResponse)
def google_login(payload: GoogleLoginRequest, database: Session = Depends(get_db)):
    if not settings.allowed_google_client_ids:
        raise HTTPException(status_code=503, detail="Google sign-in is not configured.")

    try:
        claims = verify_google_id_token(payload.id_token)
    except ValueError:
        raise HTTPException(status_code=401, detail="Google sign-in token is invalid.") from None

    email = claims.get("email")
    if not claims.get("sub") or not isinstance(email, str) or claims.get("email_verified") is not True:
        raise HTTPException(status_code=401, detail="Google account must have a verified email address.")

    normalized_email = email.strip().lower()
    picture = claims.get("picture")
    avatar_url = picture[:2048] if isinstance(picture, str) and picture.startswith("https://") else None
    user = database.scalar(select(User).where(User.email == normalized_email))
    if user is None:
        display_name = claims.get("name")
        user = User(
            name=display_name[:120] if isinstance(display_name, str) and display_name.strip() else normalized_email.split("@", 1)[0],
            email=normalized_email,
            avatar_url=avatar_url,
            password_hash=hash_password(secrets.token_urlsafe(32)),
        )
        database.add(user)
        try:
            database.commit()
        except IntegrityError:
            database.rollback()
            user = database.scalar(select(User).where(User.email == normalized_email))
            if user is None:
                raise HTTPException(status_code=409, detail="Could not create Google account.") from None
        else:
            database.refresh(user)
    elif avatar_url and user.avatar_url != avatar_url:
        user.avatar_url = avatar_url
        database.commit()
        database.refresh(user)

    return AuthResponse(access_token=create_access_token(user.id), user=user)


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/forgot-password", response_model=MessageResponse, status_code=status.HTTP_202_ACCEPTED)
def forgot_password(
    payload: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    database: Session = Depends(get_db),
):
    email = str(payload.email).lower()
    user = database.scalar(select(User).where(User.email == email))
    if user is None:
        raise HTTPException(
            status_code=404,
            detail="No account was found with this email. Please enter the email you used during signup.",
        )
    if not settings.smtp_configured:
        raise HTTPException(status_code=503, detail="Password reset email is not configured.")

    now = datetime.now(timezone.utc)
    reset_token = database.scalar(
        select(PasswordResetToken).where(PasswordResetToken.user_id == user.id)
    )
    if reset_token is None or now - reset_token.created_at.replace(tzinfo=timezone.utc) >= RESET_RESEND_COOLDOWN:
        code = f"{secrets.randbelow(1_000_000):06d}"
        if reset_token is None:
            reset_token = PasswordResetToken(
                user_id=user.id,
                code_hash=_hash_reset_code(user.id, code),
                expires_at=now + RESET_CODE_TTL,
            )
            database.add(reset_token)
        else:
            reset_token.code_hash = _hash_reset_code(user.id, code)
            reset_token.expires_at = now + RESET_CODE_TTL
            reset_token.created_at = now
            reset_token.failed_attempts = 0
        database.commit()
        background_tasks.add_task(send_password_reset_code, email, code)

    return MessageResponse(message="A reset code has been sent to your email.")


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(payload: ResetPasswordRequest, database: Session = Depends(get_db)):
    email = str(payload.email).lower()
    user = database.scalar(select(User).where(User.email == email))
    reset_token = None if user is None else database.scalar(
        select(PasswordResetToken).where(PasswordResetToken.user_id == user.id)
    )
    now = datetime.now(timezone.utc)

    if (
        user is None
        or reset_token is None
        or reset_token.expires_at.replace(tzinfo=timezone.utc) <= now
        or reset_token.failed_attempts >= MAX_RESET_ATTEMPTS
    ):
        raise HTTPException(status_code=400, detail="Invalid or expired reset code.")

    if not hmac.compare_digest(reset_token.code_hash, _hash_reset_code(user.id, payload.code)):
        reset_token.failed_attempts += 1
        database.commit()
        raise HTTPException(status_code=400, detail="Invalid or expired reset code.")

    user.password_hash = hash_password(payload.new_password)
    database.delete(reset_token)
    database.commit()
    return MessageResponse(message="Password has been reset. You can now sign in.")
