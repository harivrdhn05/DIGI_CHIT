from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import User
from schemas import SendOTPRequest, VerifyOTPRequest, TokenResponse
from utils.otp import generate_otp, store_otp, verify_otp
from utils.jwt import create_access_token, verify_token
from utils.twilio import send_otp_message

router = APIRouter()

@router.post("/send-otp")
def send_otp(request: SendOTPRequest, db: Session = Depends(get_db)):
    otp = generate_otp()
    store_otp(db, request.phone, otp)
    send_otp_message(request.phone, otp)
    return {"message": "OTP sent successfully", "demo_otp": otp}

@router.post("/verify-otp", response_model=TokenResponse)
def verify_otp_endpoint(request: VerifyOTPRequest, db: Session = Depends(get_db)):
    if not verify_otp(db, request.phone, request.otp):
        raise HTTPException(status_code=400, detail="Invalid or expired OTP")
    user = db.query(User).filter(User.phone == request.phone).first()
    if not user:
        if not request.name:
            raise HTTPException(status_code=400, detail="Name required for new user")
        user = User(name=request.name, phone=request.phone)
        db.add(user)
        db.commit()
        db.refresh(user)
    token = create_access_token({"user_id": user.id, "phone": user.phone})
    return TokenResponse(access_token=token, user_id=user.id, name=user.name)

@router.get("/me")
def get_me(user_id: int = Depends(verify_token), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user
