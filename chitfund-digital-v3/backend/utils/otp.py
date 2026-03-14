import random, string
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from models import OTPStore

def generate_otp(length=6):
    return ''.join(random.choices(string.digits, k=length))

def store_otp(db: Session, phone: str, otp: str):
    db.query(OTPStore).filter(OTPStore.phone == phone, OTPStore.is_used == False).update({"is_used": True})
    db.add(OTPStore(phone=phone, otp=otp, created_at=datetime.now()))
    db.commit()

def verify_otp(db: Session, phone: str, otp: str) -> bool:
    cutoff = datetime.now() - timedelta(minutes=10)
    record = db.query(OTPStore).filter(
        OTPStore.phone == phone,
        OTPStore.otp == otp,
        OTPStore.is_used == False,
        OTPStore.created_at >= cutoff
    ).first()
    if record:
        record.is_used = True
        db.commit()
        return True
    return False
