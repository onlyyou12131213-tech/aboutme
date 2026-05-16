from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
import aiosqlite
import json
from app.database import get_db
from app.utils.auth import get_current_user, generate_invoice_number

router = APIRouter(prefix="/api/orders", tags=["orders"])

class OrderItemInput(BaseModel):
    menu_item_id: int
    quantity: int = 1
    variant: Optional[str] = None
    addons: Optional[str] = "[]"
    notes: Optional[str] = None

class OrderCreate(BaseModel):
    table_id: Optional[int] = None
    order_type: str = "dine_in"
    items: List[OrderItemInput]
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    customer_note: Optional[str] = None
    discount: Optional[float] = 0
    discount_type: Optional[str] = "fixed"
    coupon_code: Optional[str] = None
    waiter_id: Optional[int] = None

@router.get("/")
async def list_orders(status: Optional[str] = None, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    if user["role"] == "super_admin":
        query = "SELECT o.*, r.name as restaurant_name FROM orders o LEFT JOIN restaurants r ON o.restaurant_id = r.id"
        params = []
    else:
        query = "SELECT o.*, t.table_number FROM orders o LEFT JOIN tables_info t ON o.table_id = t.id WHERE o.restaurant_id = ?"
        params = [rid]

    if status:
        query += " AND o.status = ?" if "WHERE" in query else " WHERE o.status = ?"
        params.append(status)

    query += " ORDER BY o.created_at DESC LIMIT 200"
    cursor = await db.execute(query, params)
    orders = [dict(r) for r in await cursor.fetchall()]

    for order in orders:
        cursor = await db.execute(
            """SELECT oi.*, mi.name as item_name FROM order_items oi
               JOIN menu_items mi ON oi.menu_item_id = mi.id WHERE oi.order_id = ?""",
            (order["id"],)
        )
        order["items"] = [dict(r) for r in await cursor.fetchall()]

    return orders

@router.post("/")
async def create_order(req: OrderCreate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    if not rid:
        raise HTTPException(status_code=400, detail="No restaurant assigned")

    # Get restaurant settings
    cursor = await db.execute("SELECT tax_rate, service_charge FROM restaurants WHERE id = ?", (rid,))
    rest = await cursor.fetchone()
    rest = dict(rest) if rest else {"tax_rate": 0, "service_charge": 0}

    invoice = generate_invoice_number(rid)
    subtotal = 0
    item_records = []

    for item in req.items:
        cursor = await db.execute("SELECT price, name FROM menu_items WHERE id = ?", (item.menu_item_id,))
        mi = await cursor.fetchone()
        if not mi:
            raise HTTPException(status_code=404, detail=f"Menu item {item.menu_item_id} not found")
        mi = dict(mi)
        total = mi["price"] * item.quantity
        subtotal += total
        item_records.append({
            "menu_item_id": item.menu_item_id,
            "quantity": item.quantity,
            "unit_price": mi["price"],
            "total_price": total,
            "variant": item.variant,
            "addons": item.addons,
            "notes": item.notes,
        })

    discount = req.discount or 0
    if req.discount_type == "percentage":
        discount = subtotal * (discount / 100)

    tax = (subtotal - discount) * (rest["tax_rate"] / 100)
    sc = (subtotal - discount) * (rest["service_charge"] / 100)
    grand_total = subtotal - discount + tax + sc

    cursor = await db.execute(
        """INSERT INTO orders (restaurant_id, table_id, user_id, waiter_id, order_type, subtotal, discount, discount_type,
           tax, service_charge, grand_total, customer_name, customer_phone, customer_note, coupon_code, invoice_number)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (rid, req.table_id, user["user_id"], req.waiter_id, req.order_type, subtotal, req.discount or 0,
         req.discount_type, tax, sc, grand_total, req.customer_name, req.customer_phone, req.customer_note,
         req.coupon_code, invoice)
    )
    order_id = cursor.lastrowid

    for ir in item_records:
        cursor = await db.execute(
            """INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price, total_price, variant, addons, notes)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (order_id, ir["menu_item_id"], ir["quantity"], ir["unit_price"], ir["total_price"],
             ir["variant"], ir["addons"], ir["notes"])
        )
        oi_id = cursor.lastrowid
        # Create kitchen order
        await db.execute(
            "INSERT INTO kitchen_orders (order_id, order_item_id, restaurant_id) VALUES (?, ?, ?)",
            (order_id, oi_id, rid)
        )

    # Update table status
    if req.table_id:
        await db.execute("UPDATE tables_info SET status = 'occupied' WHERE id = ?", (req.table_id,))

    await db.commit()

    return {
        "id": order_id,
        "invoice_number": invoice,
        "subtotal": subtotal,
        "discount": discount,
        "tax": tax,
        "service_charge": sc,
        "grand_total": grand_total,
        "message": "Order created"
    }

@router.get("/{order_id}")
async def get_order(order_id: int, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute(
        """SELECT o.*, t.table_number FROM orders o
           LEFT JOIN tables_info t ON o.table_id = t.id WHERE o.id = ?""",
        (order_id,)
    )
    order = await cursor.fetchone()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    order = dict(order)

    cursor = await db.execute(
        """SELECT oi.*, mi.name as item_name, mi.image as item_image FROM order_items oi
           JOIN menu_items mi ON oi.menu_item_id = mi.id WHERE oi.order_id = ?""",
        (order_id,)
    )
    order["items"] = [dict(r) for r in await cursor.fetchall()]

    cursor = await db.execute("SELECT * FROM payments WHERE order_id = ?", (order_id,))
    order["payments"] = [dict(r) for r in await cursor.fetchall()]

    return order

@router.put("/{order_id}/status")
async def update_order_status(order_id: int, status: str, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute("UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", (status, order_id))

    if status == "completed":
        cursor = await db.execute("SELECT table_id FROM orders WHERE id = ?", (order_id,))
        order = await cursor.fetchone()
        if order and order["table_id"]:
            await db.execute("UPDATE tables_info SET status = 'available' WHERE id = ?", (order["table_id"],))

    await db.commit()
    return {"message": f"Order status updated to {status}"}

@router.get("/today/summary")
async def today_summary(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        """SELECT COUNT(*) as total_orders, COALESCE(SUM(grand_total), 0) as total_sales,
           COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
           COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed
           FROM orders WHERE restaurant_id = ? AND DATE(created_at) = DATE('now')""",
        (rid,)
    )
    return dict(await cursor.fetchone())
