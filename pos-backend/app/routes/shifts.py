from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
import aiosqlite
from datetime import datetime, timezone
from app.database import get_db
from app.utils.auth import get_current_user

router = APIRouter(prefix="/api/shifts", tags=["shifts"])

class ShiftOpen(BaseModel):
    opening_cash: float = 0

class ShiftClose(BaseModel):
    closing_cash: float = 0

@router.get("/current")
async def current_shift(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute(
        "SELECT * FROM shifts WHERE user_id = ? AND status = 'open' ORDER BY created_at DESC LIMIT 1",
        (user["user_id"],)
    )
    shift = await cursor.fetchone()
    if not shift:
        return {"active": False}
    return {"active": True, **dict(shift)}

@router.post("/open")
async def open_shift(req: ShiftOpen, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        "SELECT id FROM shifts WHERE user_id = ? AND status = 'open'", (user["user_id"],)
    )
    if await cursor.fetchone():
        raise HTTPException(status_code=400, detail="Shift already open")

    cursor = await db.execute(
        "INSERT INTO shifts (user_id, restaurant_id, opening_cash) VALUES (?, ?, ?)",
        (user["user_id"], rid, req.opening_cash)
    )
    await db.commit()
    return {"id": cursor.lastrowid, "message": "Shift opened"}

@router.post("/close")
async def close_shift(req: ShiftClose, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute(
        "SELECT * FROM shifts WHERE user_id = ? AND status = 'open' ORDER BY created_at DESC LIMIT 1",
        (user["user_id"],)
    )
    shift = await cursor.fetchone()
    if not shift:
        raise HTTPException(status_code=400, detail="No open shift")
    shift = dict(shift)

    # Calculate shift totals
    cursor = await db.execute("""
        SELECT COUNT(*) as total_orders, COALESCE(SUM(amount),0) as total_sales
        FROM payments WHERE restaurant_id = ? AND status = 'completed'
        AND created_at >= ? AND created_at <= ?
    """, (shift["restaurant_id"], shift["start_time"], datetime.now(timezone.utc).isoformat()))
    stats = dict(await cursor.fetchone())

    await db.execute("""
        UPDATE shifts SET status = 'closed', end_time = ?, closing_cash = ?,
        total_sales = ?, total_orders = ? WHERE id = ?
    """, (datetime.now(timezone.utc).isoformat(), req.closing_cash, stats["total_sales"], stats["total_orders"], shift["id"]))
    await db.commit()

    return {
        "message": "Shift closed",
        "total_sales": stats["total_sales"],
        "total_orders": stats["total_orders"],
        "opening_cash": shift["opening_cash"],
        "closing_cash": req.closing_cash,
    }

@router.get("/history")
async def shift_history(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        """SELECT s.*, u.full_name as user_name FROM shifts s
           JOIN users u ON s.user_id = u.id
           WHERE s.restaurant_id = ? ORDER BY s.created_at DESC LIMIT 50""",
        (rid,)
    )
    return [dict(r) for r in await cursor.fetchall()]
