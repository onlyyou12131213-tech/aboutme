from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
import aiosqlite
from app.database import get_db
from app.utils.auth import get_current_user

router = APIRouter(prefix="/api/inventory", tags=["inventory"])

class IngredientCreate(BaseModel):
    name: str
    unit: str = "kg"
    quantity: float = 0
    min_quantity: float = 0
    cost_per_unit: float = 0
    supplier_id: Optional[int] = None
    expiry_date: Optional[str] = None

class IngredientUpdate(BaseModel):
    name: Optional[str] = None
    unit: Optional[str] = None
    quantity: Optional[float] = None
    min_quantity: Optional[float] = None
    cost_per_unit: Optional[float] = None
    supplier_id: Optional[int] = None
    expiry_date: Optional[str] = None

class SupplierCreate(BaseModel):
    name: str
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None

@router.get("/")
async def list_inventory(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        """SELECT i.*, s.name as supplier_name FROM inventory i
           LEFT JOIN suppliers s ON i.supplier_id = s.id
           WHERE i.restaurant_id = ? ORDER BY i.name""",
        (rid,)
    )
    return [dict(r) for r in await cursor.fetchall()]

@router.post("/")
async def create_ingredient(req: IngredientCreate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        """INSERT INTO inventory (restaurant_id, name, unit, quantity, min_quantity, cost_per_unit, supplier_id, expiry_date)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
        (rid, req.name, req.unit, req.quantity, req.min_quantity, req.cost_per_unit, req.supplier_id, req.expiry_date)
    )
    await db.commit()
    return {"id": cursor.lastrowid, "message": "Ingredient added"}

@router.put("/{item_id}")
async def update_ingredient(item_id: int, req: IngredientUpdate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    updates, values = [], []
    for field, value in req.model_dump(exclude_none=True).items():
        updates.append(f"{field} = ?")
        values.append(value)
    if updates:
        values.append(item_id)
        await db.execute(f"UPDATE inventory SET {', '.join(updates)}, updated_at = CURRENT_TIMESTAMP WHERE id = ?", values)
        await db.commit()
    return {"message": "Ingredient updated"}

@router.delete("/{item_id}")
async def delete_ingredient(item_id: int, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute("DELETE FROM inventory WHERE id = ?", (item_id,))
    await db.commit()
    return {"message": "Ingredient deleted"}

@router.get("/low-stock")
async def low_stock(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        "SELECT * FROM inventory WHERE restaurant_id = ? AND quantity <= min_quantity AND min_quantity > 0",
        (rid,)
    )
    return [dict(r) for r in await cursor.fetchall()]

@router.get("/expiring")
async def expiring_soon(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        """SELECT * FROM inventory WHERE restaurant_id = ? AND expiry_date IS NOT NULL
           AND expiry_date <= DATE('now', '+7 days') AND expiry_date >= DATE('now')""",
        (rid,)
    )
    return [dict(r) for r in await cursor.fetchall()]

@router.get("/stats")
async def inventory_stats(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute("""
        SELECT
            COUNT(*) as total,
            COUNT(CASE WHEN quantity <= min_quantity AND min_quantity > 0 THEN 1 END) as low_stock,
            COUNT(CASE WHEN expiry_date IS NOT NULL AND expiry_date <= DATE('now', '+7 days') AND expiry_date >= DATE('now') THEN 1 END) as expiring,
            (SELECT COUNT(*) FROM suppliers WHERE restaurant_id = ?) as suppliers
        FROM inventory WHERE restaurant_id = ?
    """, (rid, rid))
    return dict(await cursor.fetchone())

# Suppliers
@router.get("/suppliers")
async def list_suppliers(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute("SELECT * FROM suppliers WHERE restaurant_id = ?", (rid,))
    return [dict(r) for r in await cursor.fetchall()]

@router.post("/suppliers")
async def create_supplier(req: SupplierCreate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        "INSERT INTO suppliers (restaurant_id, name, contact_person, phone, email, address) VALUES (?, ?, ?, ?, ?, ?)",
        (rid, req.name, req.contact_person, req.phone, req.email, req.address)
    )
    await db.commit()
    return {"id": cursor.lastrowid, "message": "Supplier added"}

@router.put("/suppliers/{supplier_id}")
async def update_supplier(supplier_id: int, req: SupplierCreate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute(
        "UPDATE suppliers SET name=?, contact_person=?, phone=?, email=?, address=? WHERE id=?",
        (req.name, req.contact_person, req.phone, req.email, req.address, supplier_id)
    )
    await db.commit()
    return {"message": "Supplier updated"}

@router.delete("/suppliers/{supplier_id}")
async def delete_supplier(supplier_id: int, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute("DELETE FROM suppliers WHERE id = ?", (supplier_id,))
    await db.commit()
    return {"message": "Supplier deleted"}
