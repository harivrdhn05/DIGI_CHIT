"""
ChitFund Digital — Pydantic Schemas
=====================================
Every money field is documented inline so the frontend knows exactly
what each number means.
"""

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


# ── Auth ──────────────────────────────────────────────────────────────────────

class SendOTPRequest(BaseModel):
    phone: str

class VerifyOTPRequest(BaseModel):
    phone: str
    otp: str
    name: Optional[str] = None

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int
    name: str


# ── User ──────────────────────────────────────────────────────────────────────

class UserUpdate(BaseModel):
    name: Optional[str] = None
    upi_id: Optional[str] = None

class UserResponse(BaseModel):
    id: int
    name: str
    phone: str
    upi_id: Optional[str] = None
    credit_score: int
    is_verified: bool
    created_at: datetime
    class Config:
        from_attributes = True

class DocumentResponse(BaseModel):
    id: int
    user_id: int
    doc_type: str
    file_name: str
    status: str
    ai_confidence: Optional[float] = None
    ai_remarks: Optional[str] = None
    verified_at: Optional[datetime] = None
    created_at: datetime
    class Config:
        from_attributes = True


# ── Group ─────────────────────────────────────────────────────────────────────

class GroupCreate(BaseModel):
    name: str
    monthly_contribution: float = Field(..., description="Fixed amount each member pays every month (₹)")
    duration: int               = Field(..., description="Number of months = number of members in group")
    organizer_upi: str          = Field(..., description="UPI ID where members send contributions")
    commission_percent: float   = Field(5.0, description="% leader earns from each auction payout. Default 5%")

class GroupResponse(BaseModel):
    id: int
    name: str
    organizer_id: int
    organizer_upi: Optional[str]

    # Money config
    monthly_contribution: float  = Field(description="What each member pays per month (₹)")
    duration: int                = Field(description="Total months / total members")
    commission_percent: float    = Field(description="Leader's commission % per auction")

    # Live money counters
    pool_balance: float          = Field(description="Current liquid cash in pool (₹)")
    total_collected: float       = Field(description="All contributions ever received (₹)")
    total_paid_out: float        = Field(description="All winner payouts ever made (₹)")
    total_commission_earned: float = Field(description="Leader's total earnings so far (₹)")

    status: str
    created_at: datetime
    member_count: int = 0

    class Config:
        from_attributes = True

class GroupScheduleAuction(BaseModel):
    scheduled_date: datetime = Field(..., description="When leader wants to open the auction")


# ── Membership ────────────────────────────────────────────────────────────────

class MembershipResponse(BaseModel):
    id: int
    user_id: int
    group_id: int
    role: str                            = Field(description="leader | member")
    has_received_payout: bool
    payout_received: Optional[float]     = Field(None, description="Cash received by this member after winning (post-commission) (₹)")
    payout_month: Optional[int]          = Field(None, description="Month in which they received payout")
    total_contributed: float             = Field(0.0, description="Total this member has paid into this group (₹)")
    joined_at: datetime
    user: Optional[UserResponse] = None
    class Config:
        from_attributes = True


# ── Contribution ──────────────────────────────────────────────────────────────

class ContributionResponse(BaseModel):
    id: int
    user_id: int
    group_id: int
    month: int
    amount: float   = Field(description="Amount paid this month (₹)")
    status: str     = Field(description="pending | screenshot_uploaded | verified | rejected")
    upi_ref: Optional[str]
    ai_verified: bool
    ai_remarks: Optional[str]
    paid_at: Optional[datetime]
    class Config:
        from_attributes = True


# ── Auction ───────────────────────────────────────────────────────────────────

class AuctionResponse(BaseModel):
    id: int
    group_id: int
    month: int
    status: str              = Field(description="upcoming | open | closed")

    # Snapshot
    pool_snapshot: Optional[float]    = Field(None, description="Pool balance when auction opened (₹)")
    highest_possible: Optional[float] = Field(None, description="Max valid bid = pool_snapshot (₹)")

    # Results
    winner_id: Optional[int]
    winning_bid: Optional[float]      = Field(None, description="Lowest bid submitted — this member wins (₹)")
    commission_amount: Optional[float]= Field(None, description="Leader's cut from this auction (₹)")
    payout_to_winner: Optional[float] = Field(None, description="Cash winner actually receives = winning_bid − commission (₹)")
    pool_after: Optional[float]       = Field(None, description="Pool balance after payout (₹)")

    scheduled_date: Optional[datetime]
    opened_at: Optional[datetime]
    closed_at: Optional[datetime]
    class Config:
        from_attributes = True


# ── Bid ───────────────────────────────────────────────────────────────────────

class BidCreate(BaseModel):
    amount: float = Field(..., description="Amount you're willing to accept as payout. LOWEST bid wins.")

class BidResponse(BaseModel):
    id: int
    auction_id: int
    user_id: int
    amount: float
    submitted_at: datetime
    user: Optional[UserResponse] = None
    class Config:
        from_attributes = True


# ── Credit Score ──────────────────────────────────────────────────────────────

class CreditScoreResponse(BaseModel):
    user_id: int
    credit_score: int
    total_contributions: int
    on_time_payments: int
    groups_participated: int
    reliability_percentage: float


# ── Leader Dashboard ──────────────────────────────────────────────────────────

class MemberMoneyDetail(BaseModel):
    """Complete money picture for ONE member — only leader can see all members"""
    user_id: int
    name: str
    phone: str
    role: str
    credit_score: int

    # Contributions
    total_contributed: float   = Field(description="Total paid into this group (₹)")
    months_paid: int           = Field(description="How many months they paid")
    months_missed: int         = Field(description="How many months they missed")
    contribution_history: List[ContributionResponse]

    # Payout
    has_received_payout: bool
    payout_received: Optional[float] = Field(None, description="Cash they received after winning (₹)")
    payout_month: Optional[int]

    # Net position
    net_position: float = Field(description="payout_received - total_contributed. Positive = they profited (₹)")


class GroupMoneyOverview(BaseModel):
    """
    Complete financial snapshot of the group — LEADER ONLY.
    Every rupee is accounted for.
    """
    group_id: int
    group_name: str
    current_month: int

    # ── Pool accounting ──────────────────────────────────────────────────────
    monthly_contribution: float  = Field(description="Fixed monthly fee per member (₹)")
    total_members: int
    expected_this_month: float   = Field(description="total_members × monthly_contribution — what should be in pool this month (₹)")
    total_collected: float       = Field(description="All contributions ever received (₹)")
    total_paid_out: float        = Field(description="All winner payouts ever made (₹)")
    total_commission_earned: float = Field(description="Leader's total commission earnings (₹)")
    pool_balance: float          = Field(description="Current liquid cash available (₹)")

    # Sanity check: total_collected = total_paid_out + total_commission_earned + pool_balance
    accounting_check: str        = Field(description="OK if collected = paid_out + commission + balance")

    # ── This month ───────────────────────────────────────────────────────────
    members_paid_this_month: int
    members_pending_this_month: int
    collected_this_month: float  = Field(description="Sum of verified contributions this month (₹)")
    pending_this_month: float    = Field(description="Sum still outstanding this month (₹)")

    # ── Commission breakdown ─────────────────────────────────────────────────
    commission_percent: float
    commission_per_auction: str  = Field(description="Example: 5% of winning bid per auction")

    # ── Per-member detail ────────────────────────────────────────────────────
    members: List[MemberMoneyDetail]

    # ── Auction history ──────────────────────────────────────────────────────
    auctions: List[AuctionResponse]
