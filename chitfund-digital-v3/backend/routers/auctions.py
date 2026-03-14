"""
ChitFund Digital — Auctions Router
=====================================
BIDDING RULES:
  • Auction must be "open"
  • Bidder must be a member of the group
  • Bidder must NOT have already received a payout (can't win twice)
  • Bid must be > 0
  • Bid must be ≤ pool_snapshot (can't bid more than what's in the pool)
  • Each member can update their bid (old bid is replaced)
  • LOWEST bid wins when leader closes the auction
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, date

from database import get_db
from models import Auction, Bid, ChitGroup, Membership, User
from schemas import AuctionResponse, BidCreate, BidResponse
from utils.jwt import verify_token

router = APIRouter()


@router.get("/{group_id}/current", response_model=AuctionResponse)
def get_current_auction(group_id: int, db: Session = Depends(get_db), user_id: int = Depends(verify_token)):
    auction = db.query(Auction).filter(
        Auction.group_id == group_id, Auction.status == "open"
    ).first()
    if not auction:
        raise HTTPException(status_code=404, detail="No active auction for this group")
    return auction


@router.post("/{auction_id}/bid", response_model=BidResponse)
def place_bid(
    auction_id: int,
    bid_data: BidCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(verify_token)
):
    """
    Place or update your bid.
    You are bidding the MINIMUM amount you accept as payout.
    Lower bid = more likely to win, but you receive less money.
    """
    auction = db.query(Auction).filter(Auction.id == auction_id).first()
    if not auction or auction.status != "open":
        raise HTTPException(status_code=400, detail="Auction is not open")

    membership = db.query(Membership).filter(
        Membership.user_id == user_id, Membership.group_id == auction.group_id
    ).first()
    if not membership:
        raise HTTPException(status_code=403, detail="You are not a member of this group")
    if membership.has_received_payout:
        raise HTTPException(status_code=400, detail="You already received a payout — you cannot bid again")

    if bid_data.amount <= 0:
        raise HTTPException(status_code=400, detail="Bid must be greater than ₹0")

    pool_limit = auction.pool_snapshot or 0
    if bid_data.amount > pool_limit:
        raise HTTPException(
            status_code=400,
            detail=f"Bid ₹{bid_data.amount} exceeds pool balance ₹{pool_limit}. Max bid is ₹{pool_limit}"
        )

    # Replace previous bid if exists
    db.query(Bid).filter(Bid.auction_id == auction_id, Bid.user_id == user_id).delete()
    bid = Bid(
        auction_id=auction_id,
        user_id=user_id,
        amount=bid_data.amount,
        submitted_at=datetime.now()
    )
    db.add(bid)
    db.commit()
    db.refresh(bid)

    g = db.query(ChitGroup).filter(ChitGroup.id == auction.group_id).first()
    commission = round(bid_data.amount * g.commission_percent / 100, 2)
    payout     = round(bid_data.amount - commission, 2)

    return bid


@router.get("/{auction_id}/bids", response_model=List[BidResponse])
def get_bids(auction_id: int, db: Session = Depends(get_db), user_id: int = Depends(verify_token)):
    """Members see bids sorted lowest first (to know competition)."""
    return db.query(Bid).filter(Bid.auction_id == auction_id).order_by(Bid.amount.asc()).all()


@router.get("/history/{group_id}", response_model=List[AuctionResponse])
def get_history(group_id: int, db: Session = Depends(get_db), user_id: int = Depends(verify_token)):
    return db.query(Auction).filter(
        Auction.group_id == group_id
    ).order_by(Auction.month.desc()).all()


# ── n8n auto-trigger endpoints (called by n8n workflows) ─────────────────────

@router.post("/open-all")
def open_all(db: Session = Depends(get_db)):
    """Called by n8n on the 15th. Opens auctions for all active groups."""
    current_month = date.today().month
    groups = db.query(ChitGroup).filter(ChitGroup.status == "active").all()
    opened = []
    for g in groups:
        if g.pool_balance <= 0:
            continue
        existing = db.query(Auction).filter(
            Auction.group_id == g.id, Auction.month == current_month
        ).first()
        if not existing:
            db.add(Auction(
                group_id=g.id,
                month=current_month,
                status="open",
                pool_snapshot=g.pool_balance,
                highest_possible=g.pool_balance,
                opened_at=datetime.now()
            ))
            opened.append(g.id)
    db.commit()
    return {"opened_group_ids": opened, "count": len(opened)}


@router.post("/close-all")
def close_all(db: Session = Depends(get_db)):
    """Called by n8n after 24hrs. Closes all open auctions and distributes money."""
    from utils.twilio import send_auction_winner_notification
    auctions = db.query(Auction).filter(Auction.status == "open").all()
    results = []

    for auction in auctions:
        g = db.query(ChitGroup).filter(ChitGroup.id == auction.group_id).first()
        bids = db.query(Bid).filter(Bid.auction_id == auction.id).order_by(Bid.amount.asc()).all()

        auction.status    = "closed"
        auction.closed_at = datetime.now()

        if bids:
            winner_bid  = bids[0]
            commission  = round(winner_bid.amount * g.commission_percent / 100, 2)
            payout      = round(winner_bid.amount - commission, 2)
            pool_after  = round(g.pool_balance - winner_bid.amount, 2)

            auction.winner_id         = winner_bid.user_id
            auction.winning_bid       = winner_bid.amount
            auction.commission_amount = commission
            auction.payout_to_winner  = payout
            auction.pool_after        = pool_after

            g.pool_balance             = pool_after
            g.total_paid_out          += payout
            g.total_commission_earned += commission

            m = db.query(Membership).filter(
                Membership.user_id == winner_bid.user_id,
                Membership.group_id == auction.group_id
            ).first()
            if m:
                m.has_received_payout = True
                m.payout_received     = payout
                m.payout_month        = auction.month

            winner = db.query(User).filter(User.id == winner_bid.user_id).first()
            if winner:
                send_auction_winner_notification(winner.phone, winner.name, str(g.name), payout)

            results.append({
                "auction_id":     auction.id,
                "group_id":       g.id,
                "winner_id":      winner_bid.user_id,
                "winning_bid":    winner_bid.amount,
                "commission":     commission,
                "payout":         payout,
                "pool_after":     pool_after
            })

    db.commit()
    return {"closed": results, "count": len(results)}
