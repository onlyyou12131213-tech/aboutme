from fastapi import APIRouter, Depends
from typing import Optional
import aiosqlite
from app.database import get_db
from app.utils.auth import get_current_user, require_roles

router = APIRouter(prefix="/api/activity", tags=["activity"])

@router.get("/logs")
async def activity_logs(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    if user["role"] == "super_admin":
        cursor = await db.execute(
            """SELECT al.*, u.full_name as user_name, r.name as restaurant_name
               FROM activity_logs al
               LEFT JOIN users u ON al.user_id = u.id
               LEFT JOIN restaurants r ON al.restaurant_id = r.id
               ORDER BY al.created_at DESC LIMIT 200"""
        )
    else:
        rid = user.get("restaurant_id")
        cursor = await db.execute(
            """SELECT al.*, u.full_name as user_name
               FROM activity_logs al
               LEFT JOIN users u ON al.user_id = u.id
               WHERE al.restaurant_id = ?
               ORDER BY al.created_at DESC LIMIT 100""",
            (rid,)
        )
    return [dict(r) for r in await cursor.fetchall()]
