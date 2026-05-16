from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
import aiosqlite
import json
from app.database import get_db
from app.utils.auth import get_current_user

router = APIRouter(prefix="/api/menu", tags=["menu"])

class CategoryCreate(BaseModel):
    name: str
    icon: Optional[str] = None
    sort_order: Optional[int] = 0

class MenuItemCreate(BaseModel):
    category_id: Optional[int] = None
    name: str
    description: Optional[str] = None
    price: float
    image: Optional[str] = None
    is_combo: Optional[int] = 0
    variants: Optional[str] = "[]"
    addons: Optional[str] = "[]"
    recipe: Optional[str] = "[]"

class MenuItemUpdate(BaseModel):
    category_id: Optional[int] = None
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    image: Optional[str] = None
    is_available: Optional[int] = None
    is_combo: Optional[int] = None
    variants: Optional[str] = None
    addons: Optional[str] = None
    recipe: Optional[str] = None

@router.get("/categories")
async def list_categories(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        "SELECT * FROM categories WHERE restaurant_id = ? AND is_active = 1 ORDER BY sort_order",
        (rid,)
    )
    return [dict(r) for r in await cursor.fetchall()]

@router.post("/categories")
async def create_category(req: CategoryCreate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        "INSERT INTO categories (restaurant_id, name, icon, sort_order) VALUES (?, ?, ?, ?)",
        (rid, req.name, req.icon, req.sort_order)
    )
    await db.commit()
    return {"id": cursor.lastrowid, "message": "Category created"}

@router.put("/categories/{cat_id}")
async def update_category(cat_id: int, req: CategoryCreate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute(
        "UPDATE categories SET name = ?, icon = ?, sort_order = ? WHERE id = ?",
        (req.name, req.icon, req.sort_order, cat_id)
    )
    await db.commit()
    return {"message": "Category updated"}

@router.delete("/categories/{cat_id}")
async def delete_category(cat_id: int, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute("UPDATE categories SET is_active = 0 WHERE id = ?", (cat_id,))
    await db.commit()
    return {"message": "Category deleted"}

@router.get("/items")
async def list_items(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        """SELECT mi.*, c.name as category_name FROM menu_items mi
           LEFT JOIN categories c ON mi.category_id = c.id
           WHERE mi.restaurant_id = ? ORDER BY mi.name""",
        (rid,)
    )
    return [dict(r) for r in await cursor.fetchall()]

@router.get("/items/by-category/{cat_id}")
async def items_by_category(cat_id: int, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        "SELECT * FROM menu_items WHERE restaurant_id = ? AND category_id = ? AND is_available = 1",
        (rid, cat_id)
    )
    return [dict(r) for r in await cursor.fetchall()]

@router.post("/items")
async def create_item(req: MenuItemCreate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        """INSERT INTO menu_items (restaurant_id, category_id, name, description, price, image, is_combo, variants, addons, recipe)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (rid, req.category_id, req.name, req.description, req.price, req.image, req.is_combo, req.variants, req.addons, req.recipe)
    )
    await db.commit()
    return {"id": cursor.lastrowid, "message": "Menu item created"}

@router.put("/items/{item_id}")
async def update_item(item_id: int, req: MenuItemUpdate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    updates = []
    values = []
    for field, value in req.model_dump(exclude_none=True).items():
        updates.append(f"{field} = ?")
        values.append(value)
    if updates:
        values.append(item_id)
        await db.execute(f"UPDATE menu_items SET {', '.join(updates)}, updated_at = CURRENT_TIMESTAMP WHERE id = ?", values)
        await db.commit()
    return {"message": "Menu item updated"}

@router.delete("/items/{item_id}")
async def delete_item(item_id: int, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute("DELETE FROM menu_items WHERE id = ?", (item_id,))
    await db.commit()
    return {"message": "Menu item deleted"}
