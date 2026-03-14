from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import User
from utils.twilio import send_welcome_message

router = APIRouter()

@router.post("/onboard-member")
def onboard_member(data: dict, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == data.get("user_id")).first()
    if user:
        send_welcome_message(user.phone, user.name)
        return {"success": True}
    return {"success": False}

@router.post("/auction-closed")
def auction_closed(data: dict):
    return {"success": True, "data": data}

@router.post("/statement-generated")
def statement_generated(data: dict):
    return {"success": True, "data": data}
