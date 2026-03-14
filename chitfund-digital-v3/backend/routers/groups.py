"""
ChitFund Digital — Groups Router
==================================
ROLE RULES:
  • Create group  → you become "leader" of that group only
  • Join group    → always "member", even if you lead another group
  • Leader can:   open/schedule/close auction, view full money dashboard,
                  view all bids, remove members
  • Members can:  view group info, join, bid (if no payout yet), contribute

MONEY RULES (enforced here):
  • Bid must be > 0 and ≤ pool_balance (can't bid more than what exists)
  • Contribution amount must equal group.monthly_contribution exactly
  • Commission deducted automatically on auction close
  • All counters (pool_balance, total_collected, total_paid_out,
    total_commission_earned, membership.total_contributed) updated atomically
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, date

from database import get_db
from models import ChitGroup, Membership, User, Contribution, Auction, Bid
from schemas import (
    GroupCreate, GroupResponse, GroupScheduleAuction,
    MembershipResponse, GroupMoneyOverview,
    MemberMoneyDetail, ContributionResponse, AuctionResponse
)
from utils.jwt import verify_token

router = APIRouter()


# ── Helpers ───────────────────────────────────────────────────────────────────

def _require_leader(db: Session, user_id: int, group_id: int):
    """Raise 403 if user is not the leader of group_id."""
    m = db.query(Membership).filter(
        Membership.user_id == user_id,
        Membership.group_id == group_id,
        Membership.role == "leader"
    ).first()
    if not m:
        raise HTTPException(status_code=403, detail="Only the group leader can do this")


def _build_group_response(g: ChitGroup, member_count: int) -> GroupResponse:
    return GroupResponse(
        id=g.id,
        name=g.name,
        organizer_id=g.organizer_id,
        organizer_upi=g.organizer_upi,
        monthly_contribution=g.monthly_contribution,
        duration=g.duration,
        commission_percent=g.commission_percent,
        pool_balance=g.pool_balance,
        total_collected=g.total_collected,
        total_paid_out=g.total_paid_out,
        total_commission_earned=g.total_commission_earned,
        status=g.status,
        created_at=g.created_at,
        member_count=member_count
    )


# ── Public / Member Endpoints ─────────────────────────────────────────────────

@router.post("/create", response_model=GroupResponse)
def create_group(
    group: GroupCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(verify_token)
):
    """
    Create a new chit group. You automatically become the LEADER.
    If you join any other group later, you will be a member there.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if not user.is_verified:
        raise HTTPException(status_code=403, detail="Complete document verification before creating a group")
    if not group.organizer_upi:
        raise HTTPException(status_code=400, detail="Your UPI ID is required so members can pay you")
    if group.monthly_contribution <= 0:
        raise HTTPException(status_code=400, detail="Monthly contribution must be greater than ₹0")
    if group.duration < 2:
        raise HTTPException(status_code=400, detail="Group must have at least 2 months/members")
    if not (0 <= group.commission_percent <= 20):
        raise HTTPException(status_code=400, detail="Commission must be between 0% and 20%")

    db_group = ChitGroup(
        name=group.name,
        organizer_id=user_id,
        organizer_upi=group.organizer_upi,
        monthly_contribution=group.monthly_contribution,
        duration=group.duration,
        commission_percent=group.commission_percent,
        pool_balance=0.0,
        total_collected=0.0,
        total_paid_out=0.0,
        total_commission_earned=0.0,
        status="active",
        created_at=datetime.now()
    )
    db.add(db_group)
    db.flush()  # get id before commit

    # Creator joins as LEADER with ₹0 contributed so far
    membership = Membership(
        user_id=user_id,
        group_id=db_group.id,
        role="leader",
        total_contributed=0.0,
        joined_at=datetime.now()
    )
    db.add(membership)
    db.commit()
    db.refresh(db_group)

    return _build_group_response(db_group, 1)


@router.get("/", response_model=List[GroupResponse])
def list_groups(db: Session = Depends(get_db), user_id: int = Depends(verify_token)):
    groups = db.query(ChitGroup).filter(ChitGroup.status == "active").all()
    return [
        _build_group_response(g, db.query(Membership).filter(Membership.group_id == g.id).count())
        for g in groups
    ]


@router.get("/my/groups", response_model=List[GroupResponse])
def my_groups(db: Session = Depends(get_db), user_id: int = Depends(verify_token)):
    memberships = db.query(Membership).filter(Membership.user_id == user_id).all()
    result = []
    for m in memberships:
        g = m.group
        count = db.query(Membership).filter(Membership.group_id == g.id).count()
        r = _build_group_response(g, count)
        result.append(r)
    return result


@router.get("/{group_id}", response_model=GroupResponse)
def get_group(group_id: int, db: Session = Depends(get_db), user_id: int = Depends(verify_token)):
    g = db.query(ChitGroup).filter(ChitGroup.id == group_id).first()
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")
    count = db.query(Membership).filter(Membership.group_id == group_id).count()
    return _build_group_response(g, count)


@router.get("/{group_id}/members", response_model=List[MembershipResponse])
def get_members(group_id: int, db: Session = Depends(get_db), user_id: int = Depends(verify_token)):
    return db.query(Membership).filter(Membership.group_id == group_id).all()


@router.post("/{group_id}/join")
def join_group(group_id: int, db: Session = Depends(get_db), user_id: int = Depends(verify_token)):
    """
    Join a group as a MEMBER.
    Even if you are a leader of another group, here you are a member.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user.is_verified:
        raise HTTPException(status_code=403, detail="Complete document verification before joining a group")

    g = db.query(ChitGroup).filter(ChitGroup.id == group_id).first()
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")
    if g.status != "active":
        raise HTTPException(status_code=400, detail="Group is not active")

    current_members = db.query(Membership).filter(Membership.group_id == group_id).count()
    if current_members >= g.duration:
        raise HTTPException(status_code=400, detail=f"Group is full ({g.duration} members max)")

    existing = db.query(Membership).filter(
        Membership.user_id == user_id, Membership.group_id == group_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already a member of this group")

    membership = Membership(
        user_id=user_id,
        group_id=group_id,
        role="member",
        total_contributed=0.0,
        joined_at=datetime.now()
    )
    db.add(membership)
    db.commit()
    return {"message": "Joined group successfully", "role": "member", "monthly_contribution": g.monthly_contribution}


# ── Leader-Only Endpoints ─────────────────────────────────────────────────────

@router.get("/{group_id}/admin/dashboard", response_model=GroupMoneyOverview)
def leader_dashboard(
    group_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(verify_token)
):
    """
    LEADER ONLY — Complete money dashboard.
    Shows every rupee: collected, paid out, commission, pending.
    Per-member breakdown with net position (profit/loss for each member).
    """
    _require_leader(db, user_id, group_id)

    g = db.query(ChitGroup).filter(ChitGroup.id == group_id).first()
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")

    current_month = date.today().month
    memberships = db.query(Membership).filter(Membership.group_id == group_id).all()

    members_paid_this_month = 0
    members_pending_this_month = 0
    collected_this_month = 0.0
    members_detail = []

    for m in memberships:
        all_contribs = db.query(Contribution).filter(
            Contribution.user_id == m.user_id,
            Contribution.group_id == group_id
        ).order_by(Contribution.month.desc()).all()

        verified = [c for c in all_contribs if c.status == "verified"]
        months_paid = len(verified)
        total_contributed_calc = sum(c.amount for c in verified)

        # Check this month
        paid_now = any(c.month == current_month for c in verified)
        if paid_now:
            members_paid_this_month += 1
            collected_this_month += g.monthly_contribution
        else:
            members_pending_this_month += 1

        # Net position: positive means member profited, negative means they're still paying
        net = (m.payout_received or 0.0) - total_contributed_calc

        members_detail.append(MemberMoneyDetail(
            user_id=m.user_id,
            name=m.user.name,
            phone=m.user.phone,
            role=m.role,
            credit_score=m.user.credit_score,
            total_contributed=total_contributed_calc,
            months_paid=months_paid,
            months_missed=max(0, current_month - months_paid),
            contribution_history=[ContributionResponse.model_validate(c) for c in all_contribs],
            has_received_payout=m.has_received_payout,
            payout_received=m.payout_received,
            payout_month=m.payout_month,
            net_position=round(net, 2)
        ))

    pending_this_month = (members_pending_this_month * g.monthly_contribution)
    expected_this_month = len(memberships) * g.monthly_contribution

    # Accounting sanity check
    calculated = round(g.total_paid_out + g.total_commission_earned + g.pool_balance, 2)
    actual = round(g.total_collected, 2)
    check = "✅ OK" if abs(calculated - actual) < 0.01 else f"⚠️ MISMATCH: collected={actual} but paid_out+commission+balance={calculated}"

    auctions = db.query(Auction).filter(
        Auction.group_id == group_id
    ).order_by(Auction.month.desc()).all()

    return GroupMoneyOverview(
        group_id=g.id,
        group_name=g.name,
        current_month=current_month,
        monthly_contribution=g.monthly_contribution,
        total_members=len(memberships),
        expected_this_month=expected_this_month,
        total_collected=g.total_collected,
        total_paid_out=g.total_paid_out,
        total_commission_earned=g.total_commission_earned,
        pool_balance=g.pool_balance,
        accounting_check=check,
        members_paid_this_month=members_paid_this_month,
        members_pending_this_month=members_pending_this_month,
        collected_this_month=collected_this_month,
        pending_this_month=pending_this_month,
        commission_percent=g.commission_percent,
        commission_per_auction=f"{g.commission_percent}% of the winning bid per auction",
        members=members_detail,
        auctions=[AuctionResponse.model_validate(a) for a in auctions]
    )


@router.post("/{group_id}/admin/open-auction")
def open_auction(
    group_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(verify_token)
):
    """
    LEADER ONLY — Open auction for this month.
    Snapshots the current pool balance so members know the max bid.
    """
    _require_leader(db, user_id, group_id)

    g = db.query(ChitGroup).filter(ChitGroup.id == group_id).first()
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")

    current_month = date.today().month
    existing = db.query(Auction).filter(
        Auction.group_id == group_id, Auction.month == current_month
    ).first()
    if existing and existing.status in ("open", "closed"):
        raise HTTPException(status_code=400, detail=f"Auction for month {current_month} already {existing.status}")

    if g.pool_balance <= 0:
        raise HTTPException(status_code=400, detail="Pool balance is ₹0 — collect contributions before opening auction")

    if existing:
        existing.status = "open"
        existing.pool_snapshot = g.pool_balance
        existing.highest_possible = g.pool_balance
        existing.opened_at = datetime.now()
        db.commit()
        auction = existing
    else:
        auction = Auction(
            group_id=group_id,
            month=current_month,
            status="open",
            pool_snapshot=g.pool_balance,
            highest_possible=g.pool_balance,
            opened_at=datetime.now()
        )
        db.add(auction)
        db.commit()
        db.refresh(auction)

    return {
        "message": "Auction opened",
        "auction_id": auction.id,
        "month": current_month,
        "pool_snapshot": g.pool_balance,
        "max_bid": g.pool_balance,
        "note": "Lowest bid wins. Members bid the minimum they accept as payout."
    }


@router.post("/{group_id}/admin/schedule-auction")
def schedule_auction(
    group_id: int,
    data: GroupScheduleAuction,
    db: Session = Depends(get_db),
    user_id: int = Depends(verify_token)
):
    """LEADER ONLY — Set the date/time for the upcoming auction."""
    _require_leader(db, user_id, group_id)

    current_month = date.today().month
    auction = db.query(Auction).filter(
        Auction.group_id == group_id, Auction.month == current_month
    ).first()

    if auction:
        auction.scheduled_date = data.scheduled_date
    else:
        auction = Auction(
            group_id=group_id,
            month=current_month,
            status="upcoming",
            scheduled_date=data.scheduled_date,
        )
        db.add(auction)

    db.commit()
    return {
        "message": "Auction scheduled",
        "scheduled_date": data.scheduled_date,
        "month": current_month
    }


@router.post("/{group_id}/admin/close-auction")
def close_auction(
    group_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(verify_token)
):
    """
    LEADER ONLY — Close the auction and distribute money.

    MONEY CALCULATION:
      winning_bid      = lowest bid submitted
      commission       = winning_bid × commission_percent / 100   → leader keeps this
      payout_to_winner = winning_bid − commission                 → winner receives this
      pool_balance    -= winning_bid  (both commission + payout come out of pool)
      total_paid_out  += payout_to_winner
      total_commission+= commission
    """
    _require_leader(db, user_id, group_id)

    g = db.query(ChitGroup).filter(ChitGroup.id == group_id).first()
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")

    auction = db.query(Auction).filter(
        Auction.group_id == group_id, Auction.status == "open"
    ).first()
    if not auction:
        raise HTTPException(status_code=404, detail="No open auction for this group")

    bids = db.query(Bid).filter(Bid.auction_id == auction.id).order_by(Bid.amount.asc()).all()

    auction.status = "closed"
    auction.closed_at = datetime.now()

    if not bids:
        db.commit()
        return {
            "message": "Auction closed with no bids",
            "auction_id": auction.id,
            "winner": None
        }

    winner_bid = bids[0]   # lowest bid wins
    commission  = round(winner_bid.amount * g.commission_percent / 100, 2)
    payout      = round(winner_bid.amount - commission, 2)
    pool_after  = round(g.pool_balance - winner_bid.amount, 2)

    # Update auction record
    auction.winner_id        = winner_bid.user_id
    auction.winning_bid      = winner_bid.amount
    auction.commission_amount= commission
    auction.payout_to_winner = payout
    auction.pool_after       = pool_after

    # Update group money counters
    g.pool_balance            = pool_after
    g.total_paid_out         += payout
    g.total_commission_earned+= commission

    # Update winner's membership
    winner_membership = db.query(Membership).filter(
        Membership.user_id == winner_bid.user_id,
        Membership.group_id == group_id
    ).first()
    if winner_membership:
        winner_membership.has_received_payout = True
        winner_membership.payout_received     = payout
        winner_membership.payout_month        = auction.month

    db.commit()

    # Notify winner via WhatsApp
    winner = db.query(User).filter(User.id == winner_bid.user_id).first()
    if winner:
        from utils.twilio import send_auction_winner_notification
        send_auction_winner_notification(winner.phone, winner.name, g.name, payout)

    return {
        "auction_id": auction.id,
        "month": auction.month,
        "total_bids": len(bids),
        "winner": {
            "user_id": winner_bid.user_id,
            "name": winner.name if winner else "Unknown",
        },
        "money": {
            "winning_bid":       winner_bid.amount,
            "commission_percent":g.commission_percent,
            "commission_amount": commission,
            "payout_to_winner":  payout,
            "pool_before":       auction.pool_snapshot,
            "pool_after":        pool_after,
        }
    }


@router.get("/{group_id}/admin/bids")
def view_all_bids(
    group_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(verify_token)
):
    """
    LEADER ONLY — See all bids for the current open auction.
    Sorted lowest → highest (lowest = winner).
    """
    _require_leader(db, user_id, group_id)

    current_month = date.today().month
    auction = db.query(Auction).filter(
        Auction.group_id == group_id,
        Auction.month == current_month
    ).first()
    if not auction:
        raise HTTPException(status_code=404, detail="No auction found for current month")

    bids = db.query(Bid).filter(Bid.auction_id == auction.id).order_by(Bid.amount.asc()).all()
    g = db.query(ChitGroup).filter(ChitGroup.id == group_id).first()

    result = []
    for rank, b in enumerate(bids, start=1):
        commission = round(b.amount * g.commission_percent / 100, 2)
        payout     = round(b.amount - commission, 2)
        result.append({
            "rank":          rank,
            "bid_id":        b.id,
            "user_id":       b.user_id,
            "name":          b.user.name,
            "phone":         b.user.phone,
            "bid_amount":    b.amount,
            "if_wins": {
                "commission":      commission,
                "payout_to_them":  payout,
            },
            "is_current_winner": rank == 1,
            "submitted_at":  b.submitted_at
        })

    return {
        "auction_id":    auction.id,
        "month":         auction.month,
        "status":        auction.status,
        "pool_snapshot": auction.pool_snapshot,
        "total_bids":    len(bids),
        "bids":          result
    }


@router.post("/{group_id}/admin/remove-member/{member_id}")
def remove_member(
    group_id: int,
    member_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(verify_token)
):
    """LEADER ONLY — Remove a member from the group."""
    _require_leader(db, user_id, group_id)
    if member_id == user_id:
        raise HTTPException(status_code=400, detail="Leader cannot remove themselves")

    m = db.query(Membership).filter(
        Membership.user_id == member_id, Membership.group_id == group_id
    ).first()
    if not m:
        raise HTTPException(status_code=404, detail="Member not found in this group")
    if m.role == "leader":
        raise HTTPException(status_code=400, detail="Cannot remove the leader")

    db.delete(m)
    db.commit()
    return {"message": f"Member {member_id} removed from group {group_id}"}
