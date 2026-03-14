from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import User, Contribution, Membership
from schemas import UserResponse, UserUpdate, CreditScoreResponse
from utils.jwt import verify_token

router = APIRouter()

@router.get("/{user_id}", response_model=UserResponse)
def get_user(user_id: int, db: Session = Depends(get_db), current_user_id: int = Depends(verify_token)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/{user_id}", response_model=UserResponse)
def update_user(user_id: int, update: UserUpdate, db: Session = Depends(get_db), current_user_id: int = Depends(verify_token)):
    if current_user_id != user_id:
        raise HTTPException(status_code=403, detail="Cannot update another user's profile")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if update.name:
        user.name = update.name
    if update.upi_id is not None:
        user.upi_id = update.upi_id
    db.commit()
    db.refresh(user)
    return user

@router.get("/{user_id}/credit-score", response_model=CreditScoreResponse)
def get_credit_score(user_id: int, db: Session = Depends(get_db), current_user_id: int = Depends(verify_token)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    total = db.query(Contribution).filter(Contribution.user_id == user_id).count()
    on_time = db.query(Contribution).filter(Contribution.user_id == user_id, Contribution.status == "verified").count()
    groups = db.query(Membership).filter(Membership.user_id == user_id).count()
    reliability = (on_time / total * 100) if total > 0 else 0
    return CreditScoreResponse(
        user_id=user_id, credit_score=user.credit_score,
        total_contributions=total, on_time_payments=on_time,
        groups_participated=groups, reliability_percentage=round(reliability, 1)
    )
