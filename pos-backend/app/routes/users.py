from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
import aiosqlite
from app.database import get_db
from app.utils.auth import get_current_user, require_roles, hash_password

router = APIRouter(prefix="/api/users", tags=["users"])

class UserCreate(BaseModel):
    username: str
    email: Optional[str] = None
    password: str
    full_name: str
    phone: Optional[str] = None
    role: str = "cashier"
    restaurant_id: Optional[int] = None

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[int] = None

ROLE_MAP = {
    "super_admin": 1,
    "restaurant_owner": 2,
    "manager": 3,
    "cashier": 4,
    "waiter": 5,
    "kitchen_staff": 6,
}

@router.get("/")
async def list_users(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    if user["role"] == "super_admin":
        cursor = await db.execute(
            """SELECT u.id, u.username, u.email, u.full_name, u.phone, u.profile_image,
               u.is_active, u.is_online, u.last_login, u.restaurant_id, u.created_at,
               r.name as role, rest.name as restaurant_name
               FROM users u JOIN roles r ON u.role_id = r.id
               LEFT JOIN restaurants rest ON u.restaurant_id = rest.id
               ORDER BY u.created_at DESC"""
        )
    else:
        rid = user.get("restaurant_id")
        cursor = await db.execute(
            """SELECT u.id, u.username, u.email, u.full_name, u.phone, u.profile_image,
               u.is_active, u.is_online, u.last_login, u.restaurant_id, u.created_at,
               r.name as role
               FROM users u JOIN roles r ON u.role_id = r.id
               WHERE u.restaurant_id = ? ORDER BY u.created_at DESC""",
            (rid,)
        )
    return [dict(r) for r in await cursor.fetchall()]

@router.post("/")
async def create_user(req: UserCreate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute("SELECT id FROM users WHERE username = ?", (req.username,))
    if await cursor.fetchone():
        raise HTTPException(status_code=400, detail="Username already exists")

    role_id = ROLE_MAP.get(req.role, 4)
    rid = req.restaurant_id or user.get("restaurant_id")
    pw_hash = hash_password(req.password)

    cursor = await db.execute(
        """INSERT INTO users (username, email, password_hash, full_name, phone, role_id, restaurant_id)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        (req.username, req.email, pw_hash, req.full_name, req.phone, role_id, rid)
    )
    await db.commit()
    return {"id": cursor.lastrowid, "message": "User created"}

@router.put("/{user_id}")
async def update_user(user_id: int, req: UserUpdate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    updates, values = [], []
    data = req.model_dump(exclude_none=True)
    if "role" in data:
        data["role_id"] = ROLE_MAP.get(data.pop("role"), 4)
    for field, value in data.items():
        updates.append(f"{field} = ?")
        values.append(value)
    if updates:
        values.append(user_id)
        await db.execute(f"UPDATE users SET {', '.join(updates)} WHERE id = ?", values)
        await db.commit()
    return {"message": "User updated"}

@router.delete("/{user_id}")
async def delete_user(user_id: int, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute("UPDATE users SET is_active = 0 WHERE id = ?", (user_id,))
    await db.commit()
    return {"message": "User deactivated"}

@router.get("/online")
async def online_users(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    if user["role"] == "super_admin":
        cursor = await db.execute(
            "SELECT id, username, full_name, is_online FROM users WHERE is_online = 1"
        )
    else:
        cursor = await db.execute(
            "SELECT id, username, full_name, is_online FROM users WHERE restaurant_id = ? AND is_online = 1",
            (rid,)
        )
    return [dict(r) for r in await cursor.fetchall()]
