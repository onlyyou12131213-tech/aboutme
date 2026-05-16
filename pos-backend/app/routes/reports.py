from fastapi import APIRouter, Depends
from typing import Optional
import aiosqlite
from app.database import get_db
from app.utils.auth import get_current_user

router = APIRouter(prefix="/api/reports", tags=["reports"])

@router.get("/daily-sales")
async def daily_sales(date: Optional[str] = None, user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    d = date or "DATE('now')"
    if date:
        cursor = await db.execute("""
            SELECT COUNT(*) as total_orders, COALESCE(SUM(grand_total),0) as total_sales,
                   COALESCE(SUM(tax),0) as total_tax, COALESCE(SUM(discount),0) as total_discount,
                   COALESCE(SUM(service_charge),0) as total_service_charge
            FROM orders WHERE restaurant_id = ? AND DATE(created_at) = ?
        """, (rid, date))
    else:
        cursor = await db.execute("""
            SELECT COUNT(*) as total_orders, COALESCE(SUM(grand_total),0) as total_sales,
                   COALESCE(SUM(tax),0) as total_tax, COALESCE(SUM(discount),0) as total_discount,
                   COALESCE(SUM(service_charge),0) as total_service_charge
            FROM orders WHERE restaurant_id = ? AND DATE(created_at) = DATE('now')
        """, (rid,))
    return dict(await cursor.fetchone())

@router.get("/weekly-sales")
async def weekly_sales(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute("""
        SELECT DATE(created_at) as date, COUNT(*) as orders, COALESCE(SUM(grand_total),0) as sales
        FROM orders WHERE restaurant_id = ? AND created_at >= DATE('now', '-7 days')
        GROUP BY DATE(created_at) ORDER BY date
    """, (rid,))
    return [dict(r) for r in await cursor.fetchall()]

@router.get("/monthly-revenue")
async def monthly_revenue(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute("""
        SELECT strftime('%Y-%m', created_at) as month, COUNT(*) as orders, COALESCE(SUM(grand_total),0) as revenue
        FROM orders WHERE restaurant_id = ? AND created_at >= DATE('now', '-12 months')
        GROUP BY month ORDER BY month
    """, (rid,))
    return [dict(r) for r in await cursor.fetchall()]

@router.get("/best-selling")
async def best_selling(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute("""
        SELECT mi.name, SUM(oi.quantity) as total_qty, SUM(oi.total_price) as total_revenue
        FROM order_items oi
        JOIN menu_items mi ON oi.menu_item_id = mi.id
        JOIN orders o ON oi.order_id = o.id
        WHERE o.restaurant_id = ?
        GROUP BY mi.id ORDER BY total_qty DESC LIMIT 10
    """, (rid,))
    return [dict(r) for r in await cursor.fetchall()]

@router.get("/payment-analytics")
async def payment_analytics(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute("""
        SELECT payment_method, COUNT(*) as count, COALESCE(SUM(amount),0) as total
        FROM payments WHERE restaurant_id = ? AND status = 'completed'
        GROUP BY payment_method
    """, (rid,))
    return [dict(r) for r in await cursor.fetchall()]

@router.get("/profit-loss")
async def profit_loss(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute("""
        SELECT COALESCE(SUM(grand_total),0) as total_revenue FROM orders
        WHERE restaurant_id = ? AND created_at >= DATE('now', '-30 days')
    """, (rid,))
    rev = dict(await cursor.fetchone())

    cursor = await db.execute("""
        SELECT COALESCE(SUM(amount),0) as total_expenses FROM expenses
        WHERE restaurant_id = ? AND date >= DATE('now', '-30 days')
    """, (rid,))
    exp = dict(await cursor.fetchone())

    return {
        "revenue": rev["total_revenue"],
        "expenses": exp["total_expenses"],
        "profit": rev["total_revenue"] - exp["total_expenses"],
    }

@router.get("/staff")
async def staff_report(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute("""
        SELECT u.full_name, r.name as role, u.is_online,
               (SELECT COUNT(*) FROM orders WHERE user_id = u.id AND DATE(created_at) = DATE('now')) as orders_today,
               (SELECT COALESCE(SUM(grand_total),0) FROM orders WHERE user_id = u.id AND DATE(created_at) = DATE('now')) as sales_today
        FROM users u JOIN roles r ON u.role_id = r.id
        WHERE u.restaurant_id = ?
    """, (rid,))
    return [dict(r) for r in await cursor.fetchall()]

@router.get("/tax")
async def tax_report(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")
    cursor = await db.execute("""
        SELECT DATE(created_at) as date, COALESCE(SUM(tax),0) as tax_collected,
               COALESCE(SUM(grand_total),0) as total_sales
        FROM orders WHERE restaurant_id = ? AND created_at >= DATE('now', '-30 days')
        GROUP BY DATE(created_at) ORDER BY date
    """, (rid,))
    return [dict(r) for r in await cursor.fetchall()]

@router.get("/dashboard/super-admin")
async def super_admin_dashboard(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute("SELECT COUNT(*) as total FROM restaurants")
    total_restaurants = (await cursor.fetchone())["total"]

    cursor = await db.execute("SELECT COUNT(*) as total FROM subscriptions WHERE status = 'active'")
    active_licenses = (await cursor.fetchone())["total"]

    cursor = await db.execute("SELECT COUNT(*) as total FROM subscriptions WHERE status = 'expired'")
    expired_licenses = (await cursor.fetchone())["total"]

    cursor = await db.execute("""
        SELECT COALESCE(SUM(price),0) as total FROM subscriptions
        WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')
    """)
    monthly_revenue = (await cursor.fetchone())["total"]

    cursor = await db.execute("SELECT COUNT(*) as total FROM orders")
    total_orders = (await cursor.fetchone())["total"]

    cursor = await db.execute("SELECT COUNT(*) as total FROM users WHERE is_online = 1")
    online_users = (await cursor.fetchone())["total"]

    # Revenue by month
    cursor = await db.execute("""
        SELECT strftime('%Y-%m', created_at) as month, SUM(price) as revenue
        FROM subscriptions WHERE created_at >= DATE('now', '-12 months')
        GROUP BY month ORDER BY month
    """)
    revenue_chart = [dict(r) for r in await cursor.fetchall()]

    # Restaurant growth
    cursor = await db.execute("""
        SELECT strftime('%Y-%m', created_at) as month, COUNT(*) as count
        FROM restaurants WHERE created_at >= DATE('now', '-12 months')
        GROUP BY month ORDER BY month
    """)
    growth_chart = [dict(r) for r in await cursor.fetchall()]

    return {
        "total_restaurants": total_restaurants,
        "active_licenses": active_licenses,
        "expired_licenses": expired_licenses,
        "monthly_revenue": monthly_revenue,
        "total_orders": total_orders,
        "online_users": online_users,
        "revenue_chart": revenue_chart,
        "growth_chart": growth_chart,
    }

@router.get("/dashboard/restaurant")
async def restaurant_dashboard(user: dict = Depends(get_current_user), db: aiosqlite.Connection = Depends(get_db)):
    rid = user.get("restaurant_id")

    cursor = await db.execute("""
        SELECT COALESCE(SUM(grand_total),0) as today_sales FROM orders
        WHERE restaurant_id = ? AND DATE(created_at) = DATE('now')
    """, (rid,))
    today = (await cursor.fetchone())["today_sales"]

    cursor = await db.execute("""
        SELECT COALESCE(SUM(grand_total),0) as weekly FROM orders
        WHERE restaurant_id = ? AND created_at >= DATE('now', '-7 days')
    """, (rid,))
    weekly = (await cursor.fetchone())["weekly"]

    cursor = await db.execute("""
        SELECT COALESCE(SUM(grand_total),0) as monthly FROM orders
        WHERE restaurant_id = ? AND created_at >= DATE('now', '-30 days')
    """, (rid,))
    monthly = (await cursor.fetchone())["monthly"]

    cursor = await db.execute("""
        SELECT COUNT(*) as active FROM orders
        WHERE restaurant_id = ? AND status IN ('pending','preparing','ready')
    """, (rid,))
    active_orders = (await cursor.fetchone())["active"]

    cursor = await db.execute("""
        SELECT COUNT(*) as active FROM tables_info
        WHERE restaurant_id = ? AND status = 'occupied'
    """, (rid,))
    active_tables = (await cursor.fetchone())["active"]

    cursor = await db.execute("""
        SELECT COUNT(*) as pending FROM kitchen_orders
        WHERE restaurant_id = ? AND status IN ('new','preparing')
    """, (rid,))
    kitchen_pending = (await cursor.fetchone())["pending"]

    cursor = await db.execute("""
        SELECT COUNT(*) as low FROM inventory
        WHERE restaurant_id = ? AND quantity <= min_quantity AND min_quantity > 0
    """, (rid,))
    low_stock = (await cursor.fetchone())["low"]

    cursor = await db.execute("""
        SELECT COUNT(*) as online FROM users WHERE restaurant_id = ? AND is_online = 1
    """, (rid,))
    staff_online = (await cursor.fetchone())["online"]

    # Sales chart
    cursor = await db.execute("""
        SELECT DATE(created_at) as date, COALESCE(SUM(grand_total),0) as sales
        FROM orders WHERE restaurant_id = ? AND created_at >= DATE('now', '-30 days')
        GROUP BY DATE(created_at) ORDER BY date
    """, (rid,))
    sales_chart = [dict(r) for r in await cursor.fetchall()]

    return {
        "today_sales": today,
        "weekly_revenue": weekly,
        "monthly_revenue": monthly,
        "active_orders": active_orders,
        "active_tables": active_tables,
        "kitchen_pending": kitchen_pending,
        "low_stock_alerts": low_stock,
        "staff_online": staff_online,
        "sales_chart": sales_chart,
    }
