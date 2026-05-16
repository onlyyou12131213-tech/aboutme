from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from dotenv import load_dotenv
import os

load_dotenv()

from app.database import init_db
from app.routes import auth, restaurants, menu, orders, tables, kitchen, payments, receipts, reports, subscriptions, users, shifts, notifications, activity

@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    os.makedirs("uploads", exist_ok=True)
    yield

app = FastAPI(title="Restaurant POS Pro", version="1.0.0", lifespan=lifespan)

# Disable CORS. Do not remove this for full-stack development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

app.include_router(auth.router)
app.include_router(restaurants.router)
app.include_router(menu.router)
app.include_router(orders.router)
app.include_router(tables.router)
app.include_router(kitchen.router)
app.include_router(payments.router)
app.include_router(receipts.router)
app.include_router(reports.router)
app.include_router(subscriptions.router)
app.include_router(users.router)
app.include_router(shifts.router)
app.include_router(notifications.router)
app.include_router(activity.router)

@app.get("/healthz")
async def healthz():
    return {"status": "ok"}
