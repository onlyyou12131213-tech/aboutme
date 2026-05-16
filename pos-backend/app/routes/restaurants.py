from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from pydantic import BaseModel
from typing import Optional
import aiosqlite
import base64
from app.database import get_db
from app.utils.auth import get_current_user, require_roles

router = APIRouter(prefix="/api/restaurants", tags=["restaurants"])

class RestaurantCreate(BaseModel):
    name: str
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    telegram: Optional[str] = None
    tax_number: Optional[str] = None
    currency: Optional[str] = "USD"
    tax_rate: Optional[float] = 0
    service_charge: Optional[float] = 0

class RestaurantUpdate(BaseModel):
    name: Optional[str] = None
    logo: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    telegram: Optional[str] = None
    tax_number: Optional[str] = None
    currency: Optional[str] = None
    tax_rate: Optional[float] = None
    service_charge: Optional[float] = None
    receipt_show_logo: Optional[int] = None
    receipt_show_tax: Optional[int] = None
    receipt_width: Optional[int] = None
    receipt_footer: Optional[str] = None
    receipt_auto_print: Optional[int] = None

@router.get("/")
async def list_restaurants(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    if user["role"] == "super_admin":
        cursor = await db.execute(
            """SELECT r.*, u.full_name as owner_name,
               (SELECT COUNT(*) FROM orders WHERE restaurant_id = r.id) as total_orders,
               (SELECT s.expiry_date FROM subscriptions s WHERE s.restaurant_id = r.id AND s.status = 'active' ORDER BY s.expiry_date DESC LIMIT 1) as license_expiry
               FROM restaurants r LEFT JOIN users u ON r.owner_id = u.id ORDER BY r.created_at DESC"""
        )
    else:
        cursor = await db.execute(
            "SELECT * FROM restaurants WHERE id = ?", (user.get("restaurant_id"),)
        )
    rows = await cursor.fetchall()
    return [dict(r) for r in rows]

@router.post("/")
async def create_restaurant(req: RestaurantCreate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute(
        """INSERT INTO restaurants (name, address, phone, email, telegram, tax_number, currency, tax_rate, service_charge, owner_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (req.name, req.address, req.phone, req.email, req.telegram, req.tax_number, req.currency, req.tax_rate, req.service_charge, user["user_id"])
    )
    rid = cursor.lastrowid
    await db.execute("UPDATE users SET restaurant_id = ? WHERE id = ?", (rid, user["user_id"]))
    await db.commit()
    return {"id": rid, "message": "Restaurant created"}

@router.get("/{restaurant_id}")
async def get_restaurant(restaurant_id: int, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute("SELECT * FROM restaurants WHERE id = ?", (restaurant_id,))
    row = await cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return dict(row)

@router.put("/{restaurant_id}")
async def update_restaurant(restaurant_id: int, req: RestaurantUpdate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    updates = []
    values = []
    for field, value in req.model_dump(exclude_none=True).items():
        updates.append(f"{field} = ?")
        values.append(value)
    if updates:
        values.append(restaurant_id)
        await db.execute(f"UPDATE restaurants SET {', '.join(updates)}, updated_at = CURRENT_TIMESTAMP WHERE id = ?", values)
        await db.commit()
    return {"message": "Restaurant updated"}

@router.post("/{restaurant_id}/suspend")
async def suspend_restaurant(restaurant_id: int, user: dict = Depends(require_roles("super_admin")), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute("UPDATE restaurants SET is_suspended = 1 WHERE id = ?", (restaurant_id,))
    await db.commit()
    return {"message": "Restaurant suspended"}

@router.post("/{restaurant_id}/activate")
async def activate_restaurant(restaurant_id: int, user: dict = Depends(require_roles("super_admin")), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute("UPDATE restaurants SET is_suspended = 0, is_active = 1 WHERE id = ?", (restaurant_id,))
    await db.commit()
    return {"message": "Restaurant activated"}

@router.post("/{restaurant_id}/logo")
async def upload_logo(restaurant_id: int, file: UploadFile = File(...), user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    content = await file.read()
    b64 = base64.b64encode(content).decode()
    data_uri = f"data:{file.content_type};base64,{b64}"
    await db.execute("UPDATE restaurants SET logo = ? WHERE id = ?", (data_uri, restaurant_id))
    await db.commit()
    return {"message": "Logo uploaded", "logo": data_uri}
