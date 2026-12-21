from __future__ import annotations

import hashlib
import hmac
import json
import os
import uuid
from datetime import datetime, timedelta, timezone
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

import psycopg
from fastapi import FastAPI, HTTPException, Request as FastAPIRequest
from pydantic import BaseModel, Field

PLANS = {
    "basic": ("AgentMesh Basic", "AGENTMESH_PLAN_BASIC_INR"),
    "pro": ("AgentMesh Pro", "AGENTMESH_PLAN_PRO_INR"),
    "pro-max": ("AgentMesh Pro Max", "AGENTMESH_PLAN_PRO_MAX_INR"),
}


class CreateOrder(BaseModel):
    plan: str = Field(min_length=3, max_length=20)


class VerifyPayment(BaseModel):
    razorpay_order_id: str = Field(min_length=8, max_length=80)
    razorpay_payment_id: str = Field(min_length=8, max_length=80)
    razorpay_signature: str = Field(min_length=32, max_length=256)


def _db():
    dsn = os.getenv("DATABASE_URL", "").strip()
    if not dsn:
        raise HTTPException(status_code=503, detail="Billing database is not configured.")
    return psycopg.connect(dsn, connect_timeout=8)


def _credentials() -> tuple[str, str, str]:
    key_id = os.getenv("RAZORPAY_KEY_ID", "").strip()
    key_secret = os.getenv("RAZORPAY_KEY_SECRET", "")
    webhook_secret = os.getenv("RAZORPAY_WEBHOOK_SECRET", "")
    if not all((key_id, key_secret, webhook_secret)):
        raise HTTPException(status_code=503, detail="UPI checkout is not configured yet.")
    return key_id, key_secret, webhook_secret


def _signature(value: bytes | str, secret: str) -> str:
    if isinstance(value, str):
        value = value.encode()
    return hmac.new(secret.encode(), value, hashlib.sha256).hexdigest()


def _provider_request(path: str, payload: dict | None = None, method: str = "POST") -> dict:
    key_id, key_secret, _ = _credentials()
    import base64
    auth = base64.b64encode(f"{key_id}:{key_secret}".encode()).decode()
    data = json.dumps(payload).encode() if payload is not None else None
    request = Request(
        "https://api.razorpay.com/v1" + path,
        data=data,
        method=method,
        headers={"Authorization": "Basic " + auth, "Content-Type": "application/json", "Accept": "application/json"},
    )
    try:
        with urlopen(request, timeout=15) as response:
            return json.loads(response.read().decode())
    except HTTPError as exc:
        try:
            detail = json.loads(exc.read().decode()).get("error", {}).get("description", "")
        except Exception:
            detail = ""
        raise HTTPException(status_code=502, detail=detail or "Payment provider request failed.") from exc
    except (URLError, TimeoutError, ValueError) as exc:
        raise HTTPException(status_code=502, detail="Payment provider is temporarily unavailable.") from exc


def _init_schema() -> None:
    with _db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS agentmesh_orders (
                id UUID PRIMARY KEY,
                user_email TEXT NOT NULL,
                plan TEXT NOT NULL,
                amount_paise INTEGER NOT NULL,
                currency TEXT NOT NULL DEFAULT 'INR',
                razorpay_order_id TEXT UNIQUE NOT NULL,
                razorpay_payment_id TEXT UNIQUE,
                status TEXT NOT NULL DEFAULT 'created',
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                paid_at TIMESTAMPTZ
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS agentmesh_subscriptions (
                id UUID PRIMARY KEY,
                user_email TEXT NOT NULL,
                plan TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                starts_at TIMESTAMPTZ,
                ends_at TIMESTAMPTZ,
                last_order_id UUID REFERENCES agentmesh_orders(id),
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        """)
        conn.execute("CREATE INDEX IF NOT EXISTS agentmesh_subscriptions_email_idx ON agentmesh_subscriptions(user_email, ends_at DESC)")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS razorpay_webhook_events (
                event_id TEXT PRIMARY KEY,
                event_type TEXT NOT NULL,
                received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        """)


def _activate_order(order_id: str, payment_id: str, amount: int, currency: str) -> bool:
    with _db() as conn:
        order = conn.execute(
            "SELECT id,user_email,plan,amount_paise,currency,status FROM agentmesh_orders WHERE razorpay_order_id=%s FOR UPDATE",
            (order_id,),
        ).fetchone()
        if not order or order[3] != amount or order[4] != currency:
            return False
        if order[5] == "paid":
            return True
        conn.execute(
            "UPDATE agentmesh_orders SET status='paid',razorpay_payment_id=%s,paid_at=NOW() WHERE id=%s",
            (payment_id, order[0]),
        )
        current = conn.execute(
            "SELECT ends_at FROM agentmesh_subscriptions WHERE user_email=%s AND status='active' AND ends_at>NOW() ORDER BY ends_at DESC LIMIT 1 FOR UPDATE",
            (order[1],),
        ).fetchone()
        start = current[0] if current else datetime.now(timezone.utc)
        end = start + timedelta(days=30)
        conn.execute(
            "UPDATE agentmesh_subscriptions SET status='expired' WHERE user_email=%s AND status='active' AND ends_at<=NOW()",
            (order[1],),
        )
        conn.execute(
            "INSERT INTO agentmesh_subscriptions(id,user_email,plan,status,starts_at,ends_at,last_order_id) VALUES(%s,%s,%s,'active',%s,%s,%s)",
            (str(uuid.uuid4()), order[1], order[2], start, end, order[0]),
        )
        return True


def register_billing(app: FastAPI, account_getter, account_storage_ready: bool) -> None:
    @app.on_event("startup")
    def billing_startup():
        if os.getenv("DATABASE_URL", "").strip():
            _init_schema()

    @app.get("/billing/config")
    def billing_config():
        amounts = {plan: int(os.getenv(env, "0") or "0") for plan, (_, env) in PLANS.items()}
        ready = bool(os.getenv("DATABASE_URL") and os.getenv("RAZORPAY_KEY_ID") and os.getenv("RAZORPAY_KEY_SECRET") and os.getenv("RAZORPAY_WEBHOOK_SECRET") and all(v > 0 for v in amounts.values()))
        return {"enabled": ready and account_storage_ready, "currency": "INR", "upi_only": True}

    @app.post("/billing/orders")
    def create_order(payload: CreateOrder, request: FastAPIRequest):
        if not account_storage_ready:
            raise HTTPException(status_code=503, detail="Customer account access is not enabled yet. Request early access from HFL Tech.")
        account = account_getter(request)
        if not account:
            raise HTTPException(status_code=401, detail="Please sign in to purchase an AgentMesh plan.")
        if payload.plan not in PLANS:
            raise HTTPException(status_code=400, detail="Choose a valid AgentMesh plan.")
        _credentials()
        label, env_name = PLANS[payload.plan]
        rupees = int(os.getenv(env_name, "0") or "0")
        if rupees < 1 or rupees > 1_000_000:
            raise HTTPException(status_code=503, detail="This plan's INR price has not been configured.")
        amount = rupees * 100
        provider_order = _provider_request("/orders", {
            "amount": amount,
            "currency": "INR",
            "receipt": "am_" + uuid.uuid4().hex[:24],
            "notes": {"product": "AgentMesh", "plan": payload.plan, "customer_email": account["email"]},
        })
        order_uuid = str(uuid.uuid4())
        with _db() as conn:
            conn.execute(
                "INSERT INTO agentmesh_orders(id,user_email,plan,amount_paise,razorpay_order_id) VALUES(%s,%s,%s,%s,%s)",
                (order_uuid, account["email"], payload.plan, amount, provider_order["id"]),
            )
        return {"order_id": provider_order["id"], "amount": amount, "currency": "INR", "key_id": os.getenv("RAZORPAY_KEY_ID"), "name": label, "description": "30-day AgentMesh subscription"}

    @app.post("/billing/verify")
    def verify_payment(payload: VerifyPayment, request: FastAPIRequest):
        if not account_storage_ready:
            raise HTTPException(status_code=503, detail="Customer account access is not enabled yet.")
        account = account_getter(request)
        if not account:
            raise HTTPException(status_code=401, detail="Please sign in again.")
        _, secret, _ = _credentials()
        with _db() as conn:
            order = conn.execute(
                "SELECT amount_paise,currency FROM agentmesh_orders WHERE razorpay_order_id=%s AND user_email=%s",
                (payload.razorpay_order_id, account["email"]),
            ).fetchone()
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")
        expected = _signature(payload.razorpay_order_id + "|" + payload.razorpay_payment_id, secret)
        if not hmac.compare_digest(expected, payload.razorpay_signature):
            raise HTTPException(status_code=400, detail="Payment signature could not be verified.")
        payment = _provider_request("/payments/" + payload.razorpay_payment_id, method="GET")
        if payment.get("order_id") != payload.razorpay_order_id or payment.get("status") != "captured" or payment.get("amount") != order[0] or payment.get("currency") != order[1]:
            raise HTTPException(status_code=409, detail="Payment is not captured yet. Access will activate after provider confirmation.")
        if not _activate_order(payload.razorpay_order_id, payload.razorpay_payment_id, payment["amount"], payment["currency"]):
            raise HTTPException(status_code=409, detail="Captured payment does not match the order.")
        return {"ok": True, "status": "active"}

    @app.post("/billing/webhook")
    async def razorpay_webhook(request: FastAPIRequest):
        _, _, webhook_secret = _credentials()
        raw = await request.body()
        supplied = request.headers.get("x-razorpay-signature", "")
        if not hmac.compare_digest(_signature(raw, webhook_secret), supplied):
            raise HTTPException(status_code=400, detail="Invalid webhook signature.")
        event_id = request.headers.get("x-razorpay-event-id", "")
        if not event_id:
            raise HTTPException(status_code=400, detail="Missing webhook event id.")
        event = json.loads(raw.decode("utf-8"))
        if event.get("event") != "payment.captured":
            return {"received": True}
        payment = event.get("payload", {}).get("payment", {}).get("entity", {})
        if not payment.get("order_id") or not payment.get("id"):
            raise HTTPException(status_code=400, detail="Payment event is incomplete.")
        with _db() as conn:
            inserted = conn.execute(
                "INSERT INTO razorpay_webhook_events(event_id,event_type) VALUES(%s,%s) ON CONFLICT DO NOTHING RETURNING event_id",
                (event_id, event.get("event", "unknown")),
            ).fetchone()
            if not inserted:
                return {"received": True, "duplicate": True}
            if not _activate_order(payment["order_id"], payment["id"], payment.get("amount", -1), payment.get("currency", "")):
                raise HTTPException(status_code=409, detail="Captured payment does not match a pending order.")
        return {"received": True}

    @app.get("/billing/me")
    def my_subscription(request: FastAPIRequest):
        if not account_storage_ready:
            raise HTTPException(status_code=503, detail="Customer account access is not enabled yet.")
        account = account_getter(request)
        if not account:
            raise HTTPException(status_code=401, detail="Please sign in.")
        with _db() as conn:
            conn.execute("UPDATE agentmesh_subscriptions SET status='expired' WHERE user_email=%s AND status='active' AND ends_at<=NOW()", (account["email"],))
            row = conn.execute(
                "SELECT plan,status,starts_at,ends_at FROM agentmesh_subscriptions WHERE user_email=%s ORDER BY created_at DESC LIMIT 1",
                (account["email"],),
            ).fetchone()
        return {"subscription": {"plan": row[0], "status": row[1], "starts_at": row[2].isoformat() if row[2] else None, "ends_at": row[3].isoformat() if row[3] else None} if row else None}
