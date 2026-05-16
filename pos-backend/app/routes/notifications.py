from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import Optional
import aiosqlite
from app.database import get_db
from app.utils.auth import get_current_user

router = APIRouter(prefix="/api/notifications", tags=["notifications"])

class NotificationCreate(BaseModel):
    title: str
    message: Optional[str] = None
    type: str = "info"
    user_id: Optional[int] = None

@router.get("/")
async def list_notifications(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        """SELECT * FROM notifications
           WHERE (restaurant_id = ? OR user_id = ? OR (restaurant_id IS NULL AND user_id IS NULL))
           ORDER BY created_at DESC LIMIT 50""",
        (rid, user["user_id"])
    )
    return [dict(r) for r in await cursor.fetchall()]

@router.post("/")
async def create_notification(req: NotificationCreate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        "INSERT INTO notifications (restaurant_id, user_id, title, message, type) VALUES (?, ?, ?, ?, ?)",
        (rid, req.user_id, req.title, req.message, req.type)
    )
    await db.commit()
    return {"id": cursor.lastrowid, "message": "Notification created"}

@router.put("/{notif_id}/read")
async def mark_read(notif_id: int, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute("UPDATE notifications SET is_read = 1 WHERE id = ?", (notif_id,))
    await db.commit()
    return {"message": "Marked as read"}

@router.put("/read-all")
async def mark_all_read(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    await db.execute(
        "UPDATE notifications SET is_read = 1 WHERE restaurant_id = ? OR user_id = ?",
        (rid, user["user_id"])
    )
    await db.commit()
    return {"message": "All marked as read"}

@router.get("/unread-count")
async def unread_count(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        """SELECT COUNT(*) as count FROM notifications
           WHERE is_read = 0 AND (restaurant_id = ? OR user_id = ?)""",
        (rid, user["user_id"])
    )
    return dict(await cursor.fetchone())
