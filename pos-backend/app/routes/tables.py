from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
import aiosqlite
from app.database import get_db
from app.utils.auth import get_current_user

router = APIRouter(prefix="/api/tables", tags=["tables"])

class TableCreate(BaseModel):
    table_number: str
    capacity: int = 4
    floor: str = "Main"
    position_x: int = 0
    position_y: int = 0

class TableUpdate(BaseModel):
    table_number: Optional[str] = None
    capacity: Optional[int] = None
    status: Optional[str] = None
    floor: Optional[str] = None

@router.get("/")
async def list_tables(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        """SELECT t.*, 
           (SELECT COUNT(*) FROM orders o WHERE o.table_id = t.id AND o.status IN ('pending','preparing','ready')) as active_orders
           FROM tables_info t WHERE t.restaurant_id = ? ORDER BY t.table_number""",
        (rid,)
    )
    return [dict(r) for r in await cursor.fetchall()]

@router.post("/")
async def create_table(req: TableCreate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute(
        "INSERT INTO tables_info (restaurant_id, table_number, capacity, floor, position_x, position_y) VALUES (?, ?, ?, ?, ?, ?)",
        (rid, req.table_number, req.capacity, req.floor, req.position_x, req.position_y)
    )
    await db.commit()
    return {"id": cursor.lastrowid, "message": "Table created"}

@router.put("/{table_id}")
async def update_table(table_id: int, req: TableUpdate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    updates, values = [], []
    for field, value in req.model_dump(exclude_none=True).items():
        updates.append(f"{field} = ?")
        values.append(value)
    if updates:
        values.append(table_id)
        await db.execute(f"UPDATE tables_info SET {', '.join(updates)} WHERE id = ?", values)
        await db.commit()
    return {"message": "Table updated"}

@router.delete("/{table_id}")
async def delete_table(table_id: int, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute("DELETE FROM tables_info WHERE id = ?", (table_id,))
    await db.commit()
    return {"message": "Table deleted"}

@router.post("/{table_id}/status")
async def update_table_status(table_id: int, status: str, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute("UPDATE tables_info SET status = ? WHERE id = ?", (status, table_id))
    await db.commit()
    return {"message": f"Table status updated to {status}"}

@router.post("/merge")
async def merge_tables(table_ids: list[int], user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    for tid in table_ids:
        await db.execute("UPDATE tables_info SET status = 'merged' WHERE id = ?", (tid,))
    await db.commit()
    return {"message": "Tables merged"}
