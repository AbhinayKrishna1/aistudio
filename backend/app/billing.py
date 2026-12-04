from __future__ import annotations

import hashlib
import hmac
import json
import os
from typing import Dict

import httpx
from fastapi import HTTPException
from sqlalchemy.orm import Session

from .db_models import Organization, UsageLedger

STRIPE_SECRET_KEY = os.environ.get("STRIPE_SECRET_KEY", "")
STRIPE_WEBHOOK_SECRET = os.environ.get("STRIPE_WEBHOOK_SECRET", "")
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:3000")

PLAN_QUOTAS_MINUTES: Dict[str, float] = {
    "free": 90.0,
    "starter": 150.0,
    "pro": 600.0,
    "enterprise": 10000.0,
}

STRIPE_PRICE_IDS: Dict[str, str] = {
    "starter_monthly": os.environ.get("STRIPE_PRICE_STARTER_MONTHLY", "price_starter_mo"),
    "starter_annual": os.environ.get("STRIPE_PRICE_STARTER_ANNUAL", "price_starter_yr"),
    "pro_monthly": os.environ.get("STRIPE_PRICE_PRO_MONTHLY", "price_pro_mo"),
    "pro_annual": os.environ.get("STRIPE_PRICE_PRO_ANNUAL", "price_pro_yr"),
}


def check_and_deduct_minutes(
    db: Session,
    org_id: str,
    job_id: str,
    duration_sec: float,
    operation_summary: str,
) -> UsageLedger:
    """Atomically verify organization processing quota and record usage ledger entry."""
    org = db.query(Organization).filter(Organization.id == org_id).with_for_update().first()
    if not org:
        raise HTTPException(status_code=404, detail="Workspace organization not found")

    minutes_needed = round(max(0.1, duration_sec / 60.0), 2)
    remaining = org.minutes_quota - org.minutes_used
    if remaining < minutes_needed and org.plan_tier != "enterprise":
        raise HTTPException(
            status_code=402,
            detail=f"Insufficient processing minutes ({remaining:.1f}m remaining, {minutes_needed:.1f}m required). Upgrade workspace plan.",
        )

    org.minutes_used = round(org.minutes_used + minutes_needed, 2)
    entry = UsageLedger(
        org_id=org_id,
        job_id=job_id,
        minutes_charged=minutes_needed,
        operation_summary=operation_summary,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


async def create_stripe_checkout_session(
    org: Organization,
    plan_key: str,
    customer_email: str,
) -> Dict[str, str]:
    """Create a Stripe Checkout subscription session via Stripe REST API."""
    price_id = STRIPE_PRICE_IDS.get(plan_key)
    if not price_id:
        raise HTTPException(status_code=400, detail=f"Unknown billing plan key: {plan_key}")

    if not STRIPE_SECRET_KEY:
        # Development mode checkout redirect preview when Stripe secret isn't set yet
        return {
            "checkout_url": f"{FRONTEND_URL}/studio?upgraded={plan_key}",
            "mode": "sandbox_preview",
        }

    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(
            "https://api.stripe.com/v1/checkout/sessions",
            auth=(STRIPE_SECRET_KEY, ""),
            data={
                "mode": "subscription",
                "customer_email": customer_email,
                "line_items[0][price]": price_id,
                "line_items[0][quantity]": "1",
                "success_url": f"{FRONTEND_URL}/studio?billing=success",
                "cancel_url": f"{FRONTEND_URL}/pricing?billing=cancelled",
                "metadata[org_id]": org.id,
                "metadata[plan_key]": plan_key,
            },
        )
        if resp.status_code >= 400:
            raise HTTPException(status_code=502, detail=f"Stripe error: {resp.text}")
        session = resp.json()
        return {"checkout_url": session["url"], "session_id": session["id"]}


def handle_stripe_webhook_event(payload_raw: bytes, sig_header: str, db: Session) -> Dict[str, str]:
    """Verify Stripe-Signature HMAC and provision subscription minutes."""
    if STRIPE_WEBHOOK_SECRET:
        parts = dict(item.split("=", 1) for item in sig_header.split(",") if "=" in item)
        timestamp = parts.get("t", "")
        v1_sig = parts.get("v1", "")
        signed_payload = f"{timestamp}.{payload_raw.decode('utf-8')}".encode("utf-8")
        expected = hmac.new(
            STRIPE_WEBHOOK_SECRET.encode("utf-8"), signed_payload, hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(expected, v1_sig):
            raise HTTPException(status_code=400, detail="Invalid Stripe webhook signature")

    event = json.loads(payload_raw.decode("utf-8"))
    event_type = event.get("type", "")
    obj = event.get("data", {}).get("object", {})

    if event_type == "checkout.session.completed":
        meta = obj.get("metadata") or {}
        org_id = meta.get("org_id")
        plan_key = str(meta.get("plan_key", "pro_annual"))
        tier = "pro" if "pro" in plan_key else "starter"
        if org_id:
            org = db.query(Organization).filter(Organization.id == org_id).first()
            if org:
                org.plan_tier = tier
                org.minutes_quota = PLAN_QUOTAS_MINUTES[tier]
                org.minutes_used = 0.0
                org.stripe_customer_id = obj.get("customer")
                org.stripe_subscription_id = obj.get("subscription")
                db.commit()

    return {"status": "processed", "event_type": event_type}
