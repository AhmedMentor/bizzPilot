from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from db import db
from deps import get_current_user
from schemas import RegisterIn, UserOut, TokenOut
from security import hash_password, verify_password, create_access_token

router = APIRouter(prefix="/auth", tags=["auth"])

def to_user_out(user: dict) -> UserOut:
    return UserOut(
        id=str(user["_id"]), name=user["name"], email=user["email"],
        role=user["role"], org_id=str(user["org_id"]),
    )

@router.post("/register", response_model=UserOut, status_code=201)
async def register(data: RegisterIn):
    email = data.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered")
    now = datetime.now(timezone.utc)
    org = await db.organisations.insert_one(
        {"name": data.org_name, "plan": "free", "status": "active", "created_at": now}
    )
    user = {
        "org_id": org.inserted_id, "name": data.name, "email": email,
        "password_hash": hash_password(data.password),
        "role": "org_admin", "created_at": now,
    }
    result = await db.users.insert_one(user)
    user["_id"] = result.inserted_id
    return to_user_out(user)

@router.post("/login", response_model=TokenOut)
async def login(form: OAuth2PasswordRequestForm = Depends()):
    user = await db.users.find_one({"email": form.username.lower()})
    if not user or not verify_password(form.password, user["password_hash"]):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password")
    token = create_access_token(str(user["_id"]), str(user["org_id"]), user["role"])
    return TokenOut(access_token=token)

@router.get("/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)):
    return to_user_out(user)