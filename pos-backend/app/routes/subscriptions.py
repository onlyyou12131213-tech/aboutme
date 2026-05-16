from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
import aiosqlite
import os
import httpx
from datetime import datetime, timedelta, timezone
from app.database import get_db
from app.utils.auth import get_current_user, require_roles, generate_license_key

router = APIRouter(prefix="/api/subscriptions", tags=["subscriptions"])

PLANS = [
    {"months": 1, "price": 20, "name": "1 Month"},
    {"months": 2, "price": 30, "name": "2 Months"},
    {"months": 3, "price": 40, "name": "3 Months"},
    {"months": 5, "price": 60, "name": "5 Months"},
    {"months": 6, "price": 70, "name": "6 Months"},
    {"months": 12, "price": 100, "name": "1 Year"},
    {"months": 24, "price": 180, "name": "2 Years"},
]

class SubscriptionCreate(BaseModel):
    restaurant_id: int
    plan_months: int
    payment_method: str = "khqr"

class LicenseActivate(BaseModel):
    license_key: str

@router.get("/plans")
async def get_plans():
    return PLANS

@router.get("/")
async def list_subscriptions(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    if user["role"] == "super_admin":
        cursor = await db.execute(
            """SELECT s.*, r.name as restaurant_name FROM subscriptions s
               JOIN restaurants r ON s.restaurant_id = r.id ORDER BY s.created_at DESC"""
        )
    else:
        rid = user.get("restaurant_id")
        cursor = await db.execute(
            "SELECT * FROM subscriptions WHERE restaurant_id = ? ORDER BY created_at DESC",
            (rid,)
        )
    return [dict(r) for r in await cursor.fetchall()]

@router.post("/")
async def create_subscription(req: SubscriptionCreate, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    plan = next((p for p in PLANS if p["months"] == req.plan_months), None)
    if not plan:
        raise HTTPException(status_code=400, detail="Invalid plan")

    license_key = generate_license_key()
    now = datetime.now(timezone.utc)
    expiry = now + timedelta(days=plan["months"] * 30)

    cursor = await db.execute(
        """INSERT INTO subscriptions (restaurant_id, plan_name, months, price, license_key, status, payment_method, start_date, expiry_date)
           VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?)""",
        (req.restaurant_id, plan["name"], plan["months"], plan["price"], license_key, req.payment_method, now.isoformat(), expiry.isoformat())
    )
    sub_id = cursor.lastrowid
    await db.commit()

    return {
        "id": sub_id,
        "license_key": license_key,
        "plan": plan,
        "expiry_date": expiry.isoformat(),
        "message": "Subscription created. Complete payment to activate."
    }

@router.post("/generate-khqr")
async def generate_khqr(restaurant_id: int, plan_months: int, user: dict = Depends(get_current_user)):
    plan = next((p for p in PLANS if p["months"] == plan_months), None)
    if not plan:
        raise HTTPException(status_code=400, detail="Invalid plan")

    token = os.getenv("KHPAY_TOKEN", "")
    base_url = os.getenv("KHPAY_BASE_URL", "https://khpay.site")

    try:
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                f"{base_url}/api/payment/generate-khqr",
                json={
                    "amount": plan["price"],
                    "currency": "USD",
                    "description": f"POS Pro - {plan['name']} Subscription",
                },
                headers={"Authorization": f"Bearer {token}"},
                timeout=30,
            )
            if resp.status_code == 200:
                return resp.json()
            return {"amount": plan["price"], "plan": plan["name"], "message": "Use KHQR to pay"}
    except Exception:
        return {"amount": plan["price"], "plan": plan["name"], "message": "Use KHQR to pay"}

@router.post("/{sub_id}/activate")
async def activate_subscription(sub_id: int, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute(
        "UPDATE subscriptions SET status = 'active' WHERE id = ?", (sub_id,)
    )

    cursor = await db.execute("SELECT restaurant_id FROM subscriptions WHERE id = ?", (sub_id,))
    sub = await cursor.fetchone()
    if sub:
        await db.execute("UPDATE restaurants SET is_active = 1 WHERE id = ?", (sub["restaurant_id"],))

    await db.commit()
    return {"message": "Subscription activated"}

@router.post("/verify-payment")
async def verify_payment(sub_id: int, payment_ref: str, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    await db.execute(
        "UPDATE subscriptions SET status = 'active', payment_ref = ? WHERE id = ?",
        (payment_ref, sub_id)
    )
    cursor = await db.execute("SELECT restaurant_id FROM subscriptions WHERE id = ?", (sub_id,))
    sub = await cursor.fetchone()
    if sub:
        await db.execute("UPDATE restaurants SET is_active = 1 WHERE id = ?", (sub["restaurant_id"],))
    await db.commit()
    return {"message": "Payment verified, subscription active"}

@router.get("/check/{restaurant_id}")
async def check_subscription(restaurant_id: int, db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute(
        """SELECT * FROM subscriptions WHERE restaurant_id = ? AND status = 'active'
           ORDER BY expiry_date DESC LIMIT 1""",
        (restaurant_id,)
    )
    sub = await cursor.fetchone()
    if not sub:
        return {"active": False, "message": "No active subscription"}

    sub = dict(sub)
    expiry = datetime.fromisoformat(sub["expiry_date"])
    if expiry < datetime.now(timezone.utc):
        await db.execute("UPDATE subscriptions SET status = 'expired' WHERE id = ?", (sub["id"],))
        await db.commit()
        return {"active": False, "expired": True, "message": "Subscription expired"}

    return {
        "active": True,
        "expiry_date": sub["expiry_date"],
        "plan": sub["plan_name"],
        "days_remaining": (expiry - datetime.now(timezone.utc)).days,
    }

@router.post("/generate-license")
async def generate_license(restaurant_id: int, months: int, user: dict = Depends(require_roles("super_admin")), db: aiosqlite.Connection = Depends(get_db)):
    plan = next((p for p in PLANS if p["months"] == months), None)
    if not plan:
        raise HTTPException(status_code=400, detail="Invalid plan months")

    license_key = generate_license_key()
    now = datetime.now(timezone.utc)
    expiry = now + timedelta(days=months * 30)

    cursor = await db.execute(
        """INSERT INTO subscriptions (restaurant_id, plan_name, months, price, license_key, status, start_date, expiry_date)
           VALUES (?, ?, ?, ?, ?, 'active', ?, ?)""",
        (restaurant_id, plan["name"], months, plan["price"], license_key, now.isoformat(), expiry.isoformat())
    )
    await db.execute("UPDATE restaurants SET is_active = 1 WHERE id = ?", (restaurant_id,))
    await db.commit()

    return {
        "license_key": license_key,
        "expiry_date": expiry.isoformat(),
        "plan": plan["name"],
    }
