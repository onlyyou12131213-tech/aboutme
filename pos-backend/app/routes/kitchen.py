from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
import aiosqlite
from datetime import datetime, timezone
from app.database import get_db
from app.utils.auth import get_current_user

router = APIRouter(prefix="/api/kitchen", tags=["kitchen"])

@router.get("/orders")
async def kitchen_orders(status: Optional[str] = None, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    query = """
        SELECT ko.*, oi.quantity, oi.notes as item_notes, oi.variant, oi.addons,
               mi.name as item_name, mi.image as item_image,
               o.invoice_number, o.order_type, o.customer_note,
               t.table_number
        FROM kitchen_orders ko
        JOIN order_items oi ON ko.order_item_id = oi.id
        JOIN menu_items mi ON oi.menu_item_id = mi.id
        JOIN orders o ON ko.order_id = o.id
        LEFT JOIN tables_info t ON o.table_id = t.id
        WHERE ko.restaurant_id = ?
    """
    params = [rid]
    if status:
        query += " AND ko.status = ?"
        params.append(status)
    else:
        query += " AND ko.status != 'completed'"
    query += " ORDER BY ko.priority DESC, ko.created_at ASC"
    cursor = await db.execute(query, params)
    rows = await cursor.fetchall()

    # Group by order
    orders_map = {}
    for r in rows:
        r = dict(r)
        oid = r["order_id"]
        if oid not in orders_map:
            orders_map[oid] = {
                "order_id": oid,
                "invoice_number": r["invoice_number"],
                "table_number": r["table_number"],
                "order_type": r["order_type"],
                "customer_note": r["customer_note"],
                "created_at": r["created_at"],
                "items": []
            }
        orders_map[oid]["items"].append({
            "id": r["id"],
            "order_item_id": r["order_item_id"],
            "item_name": r["item_name"],
            "item_image": r["item_image"],
            "quantity": r["quantity"],
            "variant": r["variant"],
            "addons": r["addons"],
            "notes": r["item_notes"],
            "status": r["status"],
            "priority": r["priority"],
            "started_at": r["started_at"],
            "completed_at": r["completed_at"],
        })

    return list(orders_map.values())

@router.put("/orders/{kitchen_order_id}/status")
async def update_kitchen_status(kitchen_order_id: int, status: str, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    now = datetime.now(timezone.utc).isoformat()
    updates = {"status": status}
    if status == "preparing":
        await db.execute("UPDATE kitchen_orders SET status = ?, started_at = ? WHERE id = ?", (status, now, kitchen_order_id))
    elif status == "ready" or status == "completed":
        await db.execute("UPDATE kitchen_orders SET status = ?, completed_at = ? WHERE id = ?", (status, now, kitchen_order_id))
    else:
        await db.execute("UPDATE kitchen_orders SET status = ? WHERE id = ?", (status, kitchen_order_id))

    # Update order_item kitchen_status
    cursor = await db.execute("SELECT order_item_id, order_id FROM kitchen_orders WHERE id = ?", (kitchen_order_id,))
    ko = await cursor.fetchone()
    if ko:
        ko = dict(ko)
        await db.execute("UPDATE order_items SET kitchen_status = ? WHERE id = ?", (status, ko["order_item_id"]))

        # Check if all items ready
        if status == "ready":
            cursor = await db.execute(
                "SELECT COUNT(*) as total, COUNT(CASE WHEN status = 'ready' OR status = 'completed' THEN 1 END) as done FROM kitchen_orders WHERE order_id = ?",
                (ko["order_id"],)
            )
            counts = dict(await cursor.fetchone())
            if counts["total"] == counts["done"]:
                await db.execute("UPDATE orders SET status = 'ready' WHERE id = ?", (ko["order_id"],))

    await db.commit()
    return {"message": f"Kitchen order status updated to {status}"}

@router.put("/orders/{kitchen_order_id}/priority")
async def set_priority(kitchen_order_id: int, priority: int, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute("UPDATE kitchen_orders SET priority = ? WHERE id = ?", (priority, kitchen_order_id))
    await db.commit()
    return {"message": "Priority updated"}

@router.get("/stats")
async def kitchen_stats(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute("""
        SELECT
            COUNT(CASE WHEN status = 'new' THEN 1 END) as new_orders,
            COUNT(CASE WHEN status = 'preparing' THEN 1 END) as preparing,
            COUNT(CASE WHEN status = 'ready' THEN 1 END) as ready,
            COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed
        FROM kitchen_orders WHERE restaurant_id = ? AND DATE(created_at) = DATE('now')
    """, (rid,))
    return dict(await cursor.fetchone())
