from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
import aiosqlite
import json
from app.database import get_db
from app.utils.auth import get_current_user, generate_invoice_number

router = APIRouter(prefix="/api/payments", tags=["payments"])

class PaymentCreate(BaseModel):
    order_id: int
    amount: float
    payment_method: str = "cash"
    paid_amount: float = 0
    payment_ref: Optional[str] = None

class RefundRequest(BaseModel):
    order_id: int
    amount: float
    reason: Optional[str] = None

class SplitPayment(BaseModel):
    order_id: int
    payments: List[PaymentCreate]

@router.post("/")
async def process_payment(req: PaymentCreate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    change = max(0, req.paid_amount - req.amount)

    cursor = await db.execute(
        """INSERT INTO payments (order_id, restaurant_id, amount, payment_method, payment_ref, paid_amount, change_amount)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        (req.order_id, rid, req.amount, req.payment_method, req.payment_ref, req.paid_amount, change)
    )
    payment_id = cursor.lastrowid

    # Update order status
    await db.execute("UPDATE orders SET status = 'completed' WHERE id = ?", (req.order_id,))

    # Free up table
    cursor2 = await db.execute("SELECT table_id FROM orders WHERE id = ?", (req.order_id,))
    order = await cursor2.fetchone()
    if order and order["table_id"]:
        await db.execute("UPDATE tables_info SET status = 'available' WHERE id = ?", (order["table_id"],))

    await db.commit()

    return {
        "payment_id": payment_id,
        "change": change,
        "message": "Payment processed"
    }

@router.post("/split")
async def split_payment(req: SplitPayment, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    payment_ids = []
    for p in req.payments:
        change = max(0, p.paid_amount - p.amount)
        cursor = await db.execute(
            """INSERT INTO payments (order_id, restaurant_id, amount, payment_method, payment_ref, paid_amount, change_amount)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (req.order_id, rid, p.amount, p.payment_method, p.payment_ref, p.paid_amount, change)
        )
        payment_ids.append(cursor.lastrowid)

    await db.execute("UPDATE orders SET status = 'completed' WHERE id = ?", (req.order_id,))

    cursor = await db.execute("SELECT table_id FROM orders WHERE id = ?", (req.order_id,))
    order = await cursor.fetchone()
    if order and order["table_id"]:
        await db.execute("UPDATE tables_info SET status = 'available' WHERE id = ?", (order["table_id"],))

    await db.commit()
    return {"payment_ids": payment_ids, "message": "Split payment processed"}

@router.post("/refund")
async def refund_payment(req: RefundRequest, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        """INSERT INTO payments (order_id, restaurant_id, amount, payment_method, status)
           VALUES (?, ?, ?, 'refund', 'refunded')""",
        (req.order_id, rid, -req.amount)
    )
    await db.execute("UPDATE orders SET status = 'refunded' WHERE id = ?", (req.order_id,))
    await db.execute(
        "UPDATE receipts SET is_refunded = 1 WHERE order_id = ?", (req.order_id,)
    )
    await db.commit()
    return {"message": "Refund processed"}

@router.get("/history")
async def payment_history(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    if user["role"] == "super_admin":
        cursor = await db.execute(
            """SELECT p.*, o.invoice_number, r.name as restaurant_name FROM payments p
               JOIN orders o ON p.order_id = o.id
               JOIN restaurants r ON p.restaurant_id = r.id
               ORDER BY p.created_at DESC LIMIT 200"""
        )
    else:
        cursor = await db.execute(
            """SELECT p.*, o.invoice_number FROM payments p
               JOIN orders o ON p.order_id = o.id
               WHERE p.restaurant_id = ? ORDER BY p.created_at DESC LIMIT 200""",
            (rid,)
        )
    return [dict(r) for r in await cursor.fetchall()]

@router.get("/shift-report")
async def shift_report(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute("""
        SELECT payment_method, COUNT(*) as count, SUM(amount) as total
        FROM payments WHERE restaurant_id = ? AND DATE(created_at) = DATE('now') AND status = 'completed'
        GROUP BY payment_method
    """, (rid,))
    methods = [dict(r) for r in await cursor.fetchall()]

    cursor = await db.execute("""
        SELECT COUNT(*) as total_orders, COALESCE(SUM(amount), 0) as total_amount
        FROM payments WHERE restaurant_id = ? AND DATE(created_at) = DATE('now') AND status = 'completed'
    """, (rid,))
    summary = dict(await cursor.fetchone())

    return {"methods": methods, "summary": summary}
