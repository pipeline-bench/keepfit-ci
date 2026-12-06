import secrets

from django.contrib.auth import authenticate, get_user_model
from django.db import transaction
from fastapi import APIRouter, Depends, HTTPException

from core.models import Profile

from ..schemas import LoginIn, RegisterIn, TokenOut, UserOut
from ..security import create_token, get_current_user

router = APIRouter(prefix="/auth", tags=["Auth"])
User = get_user_model()


def user_out(user) -> UserOut:
    profile, _ = Profile.objects.get_or_create(user=user)
    return UserOut(
        id=user.id,
        username="Guest" if profile.is_guest else user.username,
        email=user.email,
        full_name=profile.full_name,
        is_guest=profile.is_guest,
    )


def token_response(user) -> TokenOut:
    return TokenOut(access_token=create_token(user), user=user_out(user))


@router.post("/register", response_model=TokenOut, status_code=201)
def register(data: RegisterIn):
    if User.objects.filter(username__iexact=data.username).exists():
        raise HTTPException(400, "This username is already taken.")
    if data.email and User.objects.filter(email__iexact=data.email).exists():
        raise HTTPException(400, "An account with this email already exists. Please log in.")
    user= User(username=data.username, email=data.email)
    user.set_password(data.password) # hash before the transaction
    with transaction.atomic():
        user.save()
        Profile.objects.create(user=user, full_name=data.full_name)
    return token_response(user)


@router.post("/login", response_model=TokenOut)
def login(data: LoginIn):
    login_name = data.username.strip()
    # Accept username (case-insensitive) or email address
    match = (
        User.objects.filter(username__iexact=login_name).first()
        or User.objects.filter(email__iexact=login_name).order_by("id").first()
    )
    user = authenticate(username=match.username, password=data.password) if match else None
    if user is None:
        raise HTTPException(401, "Invalid username/email or password.")
    return token_response(user)


@router.post("/guest", response_model=TokenOut, status_code=201)
def guest():
    """Create a temporary guest account. Data is kept until the guest is cleaned up."""
    with transaction.atomic():
        user = User.objects.create_user(username=f"guest_{secrets.token_hex(6)}")
        user.set_unusable_password()
        user.save()
        Profile.objects.create(user=user, is_guest=True, full_name="Guest")
    return token_response(user)


@router.post("/upgrade", response_model=TokenOut)
def upgrade_guest(data: RegisterIn, user=Depends(get_current_user)):
    """Turn the current guest account into a full account, keeping all its data."""
    if not user.profile.is_guest:
        raise HTTPException(400, "This account is already registered.")
    if User.objects.filter(username__iexact=data.username).exclude(id=user.id).exists():
        raise HTTPException(400, "This username is already taken.")
    user.username = data.username
    user.email = data.email
    user.set_password(data.password)
    user.save()
    user.profile.is_guest = False
    user.profile.full_name = data.full_name or ""
    user.profile.save()
    return token_response(user)


@router.get("/me", response_model=UserOut)
def me(user=Depends(get_current_user)):
    return user_out(user)
