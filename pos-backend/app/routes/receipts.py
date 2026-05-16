from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
import aiosqlite
import json
from app.database import get_db
from app.utils.auth import get_current_user

router = APIRouter(prefix="/api/receipts", tags=["receipts"])

@router.post("/generate/{order_id}")
async def generate_receipt(order_id: int, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")

    # Get order
    cursor = await db.execute(
        """SELECT o.*, t.table_number FROM orders o
           LEFT JOIN tables_info t ON o.table_id = t.id WHERE o.id = ?""",
        (order_id,)
    )
    order = await cursor.fetchone()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    order = dict(order)

    # Get order items
    cursor = await db.execute(
        """SELECT oi.*, mi.name as item_name FROM order_items oi
           JOIN menu_items mi ON oi.menu_item_id = mi.id WHERE oi.order_id = ?""",
        (order_id,)
    )
    items = [dict(r) for r in await cursor.fetchall()]

    # Get restaurant
    cursor = await db.execute("SELECT * FROM restaurants WHERE id = ?", (rid,))
    restaurant = dict(await cursor.fetchone())

    # Get payment
    cursor = await db.execute(
        "SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1",
        (order_id,)
    )
    payment = await cursor.fetchone()
    payment = dict(payment) if payment else {}

    # Get cashier name
    cursor = await db.execute("SELECT full_name FROM users WHERE id = ?", (user["user_id"],))
    cashier = await cursor.fetchone()
    cashier_name = cashier["full_name"] if cashier else "Unknown"

    receipt_data = {
        "restaurant": {
            "name": restaurant["name"],
            "logo": restaurant.get("logo"),
            "address": restaurant.get("address"),
            "phone": restaurant.get("phone"),
            "email": restaurant.get("email"),
            "telegram": restaurant.get("telegram"),
        },
        "order": {
            "invoice_number": order["invoice_number"],
            "table_number": order.get("table_number"),
            "order_type": order["order_type"],
            "date": order["created_at"],
        },
        "cashier": cashier_name,
        "items": [
            {
                "name": item["item_name"],
                "quantity": item["quantity"],
                "price": item["unit_price"],
                "total": item["total_price"],
            }
            for item in items
        ],
        "payment": {
            "subtotal": order["subtotal"],
            "discount": order["discount"],
            "tax": order["tax"],
            "service_charge": order["service_charge"],
            "grand_total": order["grand_total"],
            "payment_method": payment.get("payment_method", ""),
            "paid_amount": payment.get("paid_amount", 0),
            "change": payment.get("change_amount", 0),
        },
        "settings": {
            "show_logo": restaurant.get("receipt_show_logo", 1),
            "show_tax": restaurant.get("receipt_show_tax", 1),
            "width": restaurant.get("receipt_width", 80),
            "footer": restaurant.get("receipt_footer", "Thank you!"),
            "auto_print": restaurant.get("receipt_auto_print", 1),
        },
    }

    # Save receipt
    cursor = await db.execute(
        """INSERT INTO receipts (order_id, restaurant_id, invoice_number, receipt_data, cashier_name)
           VALUES (?, ?, ?, ?, ?)""",
        (order_id, rid, order["invoice_number"], json.dumps(receipt_data), cashier_name)
    )
    await db.commit()

    return {"receipt_id": cursor.lastrowid, "data": receipt_data}

@router.get("/")
async def list_receipts(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    if user["role"] == "super_admin":
        cursor = await db.execute(
            """SELECT r.*, rest.name as restaurant_name FROM receipts r
               JOIN restaurants rest ON r.restaurant_id = rest.id
               ORDER BY r.created_at DESC LIMIT 200"""
        )
    else:
        cursor = await db.execute(
            "SELECT * FROM receipts WHERE restaurant_id = ? ORDER BY created_at DESC LIMIT 200",
            (rid,)
        )
    rows = await cursor.fetchall()
    results = []
    for r in rows:
        r = dict(r)
        r["receipt_data"] = json.loads(r["receipt_data"]) if isinstance(r["receipt_data"], str) else r["receipt_data"]
        results.append(r)
    return results

@router.get("/{receipt_id}")
async def get_receipt(receipt_id: int, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute("SELECT * FROM receipts WHERE id = ?", (receipt_id,))
    row = await cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Receipt not found")
    row = dict(row)
    row["receipt_data"] = json.loads(row["receipt_data"]) if isinstance(row["receipt_data"], str) else row["receipt_data"]
    return row
