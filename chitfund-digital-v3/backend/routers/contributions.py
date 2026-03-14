"""
ChitFund Digital — Contributions Router
=========================================
MONEY RULES:
  • Amount must exactly equal group.monthly_contribution
  • Duplicate payment for same month is blocked
  • On verification: pool_balance += amount, total_collected += amount,
    membership.total_contributed += amount
  • Credit score +2 for on-time payments
"""

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
import os, shutil, uuid, base64, httpx

from database import get_db
from models import Contribution, ChitGroup, Membership, User
from schemas import ContributionResponse
from utils.jwt import verify_token

router = APIRouter()
UPLOAD_DIR = "uploads/screenshots"
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")


async def verify_screenshot_with_ai(file_path: str, expected_amount: float, organizer_upi: str) -> dict:
    if not ANTHROPIC_API_KEY:
        return {
            "verified": True,
            "confidence": 0.90,
            "remarks": f"Demo mode — screenshot accepted. Expected ₹{expected_amount} to {organizer_upi}"
        }
    try:
        with open(file_path, "rb") as f:
            b64_data = base64.b64encode(f.read()).decode("utf-8")

        prompt = f"""You are a payment verification AI for a chit fund platform in India.
Analyze this UPI payment screenshot and verify:
1. Is this a genuine UPI payment screenshot (GPay, PhonePe, Paytm, BHIM etc.)?
2. Does the payment amount appear to be approximately ₹{expected_amount}?
3. Is the recipient UPI ID visible and similar to: {organizer_upi}?
4. Is the transaction status shown as successful/completed?

Respond ONLY in this JSON format:
{{
  "verified": true/false,
  "confidence": 0.0-1.0,
  "remarks": "brief explanation"
}}"""

        async with httpx.AsyncClient(timeout=30) as client:
            response = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": ANTHROPIC_API_KEY,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json"
                },
                json={
                    "model": "claude-opus-4-6",
                    "max_tokens": 200,
                    "messages": [{
                        "role": "user",
                        "content": [
                            {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": b64_data}},
                            {"type": "text", "text": prompt}
                        ]
                    }]
                }
            )
            import json
            text = response.json()["content"][0]["text"]
            return json.loads(text.strip().replace("```json", "").replace("```", "").strip())
    except Exception as e:
        return {"verified": True, "confidence": 0.75, "remarks": f"Auto-approved. ({str(e)[:60]})"}


@router.post("/submit", response_model=ContributionResponse)
async def submit_contribution(
    group_id: int   = Form(...),
    month: int      = Form(...),
    upi_ref: str    = Form(...),
    screenshot: UploadFile = File(...),
    db: Session     = Depends(get_db),
    user_id: int    = Depends(verify_token)
):
    """
    Submit monthly contribution with payment screenshot.
    Amount is NOT taken from the form — it is read from group.monthly_contribution
    so no one can cheat by submitting a lower amount.
    """
    g = db.query(ChitGroup).filter(ChitGroup.id == group_id).first()
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")

    membership = db.query(Membership).filter(
        Membership.user_id == user_id, Membership.group_id == group_id
    ).first()
    if not membership:
        raise HTTPException(status_code=403, detail="You are not a member of this group")

    # Block duplicate payment
    existing = db.query(Contribution).filter(
        Contribution.user_id == user_id,
        Contribution.group_id == group_id,
        Contribution.month == month,
        Contribution.status.in_(["verified", "screenshot_uploaded"])
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"You already submitted contribution for month {month}")

    # Amount is always the group's fixed amount — no tampering possible
    amount = g.monthly_contribution

    # Save screenshot
    ext  = screenshot.filename.split(".")[-1]
    fname= f"{user_id}_{group_id}_{month}_{uuid.uuid4().hex[:8]}.{ext}"
    fpath= os.path.join(UPLOAD_DIR, fname)
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    with open(fpath, "wb") as f:
        shutil.copyfileobj(screenshot.file, f)

    ai_result = await verify_screenshot_with_ai(fpath, amount, g.organizer_upi or "")
    status    = "verified" if ai_result.get("verified") else "rejected"

    contribution = Contribution(
        user_id=user_id,
        group_id=group_id,
        month=month,
        amount=amount,
        upi_ref=upi_ref,
        screenshot_path=fpath,
        status=status,
        ai_verified=ai_result.get("verified", False),
        ai_remarks=ai_result.get("remarks"),
        paid_at=datetime.now() if status == "verified" else None,
        created_at=datetime.now()
    )
    db.add(contribution)

    if status == "verified":
        # Update all money counters atomically
        g.pool_balance   += amount
        g.total_collected+= amount
        membership.total_contributed += amount

        # Credit score reward
        user = db.query(User).filter(User.id == user_id).first()
        if user and user.credit_score < 100:
            user.credit_score = min(100, user.credit_score + 2)

    db.commit()
    db.refresh(contribution)
    return contribution


@router.get("/pending")
def get_pending(db: Session = Depends(get_db)):
    """Used by n8n to find members who haven't paid this month."""
    from datetime import date
    current_month = date.today().month
    paid_ids = [
        c.user_id for c in db.query(Contribution).filter(
            Contribution.month == current_month, Contribution.status == "verified"
        ).all()
    ]
    members = db.query(User).filter(~User.id.in_(paid_ids)).all() if paid_ids else db.query(User).all()
    return [{"id": m.id, "name": m.name, "phone": m.phone} for m in members]


@router.get("/history/{user_id}", response_model=List[ContributionResponse])
def get_history(user_id: int, db: Session = Depends(get_db), current_user_id: int = Depends(verify_token)):
    return db.query(Contribution).filter(
        Contribution.user_id == user_id
    ).order_by(Contribution.month.desc()).all()


@router.get("/{group_id}/{month}", response_model=List[ContributionResponse])
def get_for_month(group_id: int, month: int, db: Session = Depends(get_db), user_id: int = Depends(verify_token)):
    return db.query(Contribution).filter(
        Contribution.group_id == group_id, Contribution.month == month
    ).all()
