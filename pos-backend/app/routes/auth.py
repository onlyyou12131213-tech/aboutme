from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
import aiosqlite
from app.database import get_db
from app.utils.auth import hash_password, verify_password, create_token, get_current_user
from datetime import datetime, timezone

router = APIRouter(prefix="/api/auth", tags=["auth"])

class LoginRequest(BaseModel):
    username: str
    password: str

class RegisterRequest(BaseModel):
    username: str
    email: str
    password: str
    full_name: str
    phone: Optional[str] = None
    restaurant_name: Optional[str] = None

class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: str

class ForgotPasswordRequest(BaseModel):
    email: str

class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    profile_image: Optional[str] = None

@router.post("/login")
async def login(req: LoginRequest, db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute(
        """SELECT u.*, r.name as role_name FROM users u
           JOIN roles r ON u.role_id = r.id
           WHERE u.username = ?""",
        (req.username,)
    )
    user = await cursor.fetchone()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    user = dict(user)
    if not verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not user["is_active"]:
        raise HTTPException(status_code=403, detail="Account is disabled")

    # Check subscription for non-super-admin
    if user["role_name"] != "super_admin" and user.get("restaurant_id"):
        cursor = await db.execute(
            """SELECT * FROM subscriptions WHERE restaurant_id = ? AND status = 'active'
               ORDER BY expiry_date DESC LIMIT 1""",
            (user["restaurant_id"],)
        )
        sub = await cursor.fetchone()
        if sub:
            sub = dict(sub)
            if datetime.fromisoformat(sub["expiry_date"]) < datetime.now(timezone.utc):
                await db.execute(
                    "UPDATE subscriptions SET status = 'expired' WHERE id = ?",
                    (sub["id"],)
                )
                await db.commit()
                return {
                    "license_expired": True,
                    "restaurant_id": user["restaurant_id"],
                    "message": "Your license has expired. Please renew your subscription."
                }

    token = create_token(user["id"], user["role_name"], user.get("restaurant_id"))

    await db.execute(
        "UPDATE users SET is_online = 1, last_login = ? WHERE id = ?",
        (datetime.now(timezone.utc).isoformat(), user["id"])
    )
    await db.commit()

    return {
        "token": token,
        "user": {
            "id": user["id"],
            "username": user["username"],
            "email": user["email"],
            "full_name": user["full_name"],
            "phone": user["phone"],
            "profile_image": user["profile_image"],
            "role": user["role_name"],
            "restaurant_id": user.get("restaurant_id"),
            "is_active": user["is_active"],
        }
    }

@router.post("/register")
async def register(req: RegisterRequest, db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute("SELECT id FROM users WHERE username = ?", (req.username,))
    if await cursor.fetchone():
        raise HTTPException(status_code=400, detail="Username already exists")

    cursor = await db.execute("SELECT id FROM users WHERE email = ?", (req.email,))
    if await cursor.fetchone():
        raise HTTPException(status_code=400, detail="Email already exists")

    pw_hash = hash_password(req.password)

    # Get restaurant_owner role
    cursor = await db.execute("SELECT id FROM roles WHERE name = 'restaurant_owner'")
    role = await cursor.fetchone()

    cursor = await db.execute(
        """INSERT INTO users (username, email, password_hash, full_name, phone, role_id)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (req.username, req.email, pw_hash, req.full_name, req.phone, role["id"])
    )
    user_id = cursor.lastrowid

    # Create restaurant if name provided
    restaurant_id = None
    if req.restaurant_name:
        cursor = await db.execute(
            "INSERT INTO restaurants (name, owner_id) VALUES (?, ?)",
            (req.restaurant_name, user_id)
        )
        restaurant_id = cursor.lastrowid
        await db.execute(
            "UPDATE users SET restaurant_id = ? WHERE id = ?",
            (restaurant_id, user_id)
        )

    await db.commit()
    token = create_token(user_id, "restaurant_owner", restaurant_id)

    return {
        "token": token,
        "user": {
            "id": user_id,
            "username": req.username,
            "email": req.email,
            "full_name": req.full_name,
            "role": "restaurant_owner",
            "restaurant_id": restaurant_id,
        }
    }

@router.post("/change-password")
async def change_password(req: ChangePasswordRequest, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute("SELECT password_hash FROM users WHERE id = ?", (user["user_id"],))
    row = await cursor.fetchone()
    if not row or not verify_password(req.old_password, row["password_hash"]):
        raise HTTPException(status_code=400, detail="Invalid old password")

    new_hash = hash_password(req.new_password)
    await db.execute("UPDATE users SET password_hash = ? WHERE id = ?", (new_hash, user["user_id"]))
    await db.commit()
    return {"message": "Password changed successfully"}

@router.get("/me")
async def get_profile(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute(
        """SELECT u.*, r.name as role_name FROM users u
           JOIN roles r ON u.role_id = r.id WHERE u.id = ?""",
        (user["user_id"],)
    )
    row = await cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="User not found")
    row = dict(row)
    return {
        "id": row["id"],
        "username": row["username"],
        "email": row["email"],
        "full_name": row["full_name"],
        "phone": row["phone"],
        "profile_image": row["profile_image"],
        "role": row["role_name"],
        "restaurant_id": row.get("restaurant_id"),
    }

@router.put("/profile")
async def update_profile(req: ProfileUpdateRequest, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    updates = []
    values = []
    if req.full_name is not None:
        updates.append("full_name = ?")
        values.append(req.full_name)
    if req.phone is not None:
        updates.append("phone = ?")
        values.append(req.phone)
    if req.email is not None:
        updates.append("email = ?")
        values.append(req.email)
    if req.profile_image is not None:
        updates.append("profile_image = ?")
        values.append(req.profile_image)

    if updates:
        values.append(user["user_id"])
        await db.execute(
            f"UPDATE users SET {', '.join(updates)} WHERE id = ?", values
        )
        await db.commit()

    return {"message": "Profile updated successfully"}

@router.post("/logout")
async def logout(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute("UPDATE users SET is_online = 0 WHERE id = ?", (user["user_id"],))
    await db.commit()
    return {"message": "Logged out successfully"}
