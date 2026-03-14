"""
ChitFund Digital — Database Models
====================================
MONEY FLOW EXPLAINED:
  1. Every member pays `group.monthly_contribution` each month → pool grows
  2. Each month an auction is held. Members bid the LOWEST amount they're
     willing to accept as payout (chit amount). Lowest bidder wins.
  3. Winner receives:  winning_bid − commission
  4. Leader earns:     commission  = winning_bid × commission_percent / 100
  5. The difference between pool collected and winning_bid stays in pool
     (this is the "chit discount" shared among remaining members implicitly
      via lower future contributions — standard chit fund model).
  6. A member who has already received payout CANNOT bid again.
"""

from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from database import Base


class User(Base):
    __tablename__ = "users"

    id              = Column(Integer, primary_key=True, index=True)
    name            = Column(String,  nullable=False)
    phone           = Column(String,  unique=True, nullable=False, index=True)
    upi_id          = Column(String,  nullable=True)
    credit_score    = Column(Integer, default=50)   # 0-100, increases on timely payment
    is_verified     = Column(Boolean, default=False)
    created_at      = Column(DateTime, nullable=True)

    memberships     = relationship("Membership",   back_populates="user")
    contributions   = relationship("Contribution", back_populates="user")
    bids            = relationship("Bid",          back_populates="user")
    won_auctions    = relationship("Auction",      back_populates="winner")
    documents       = relationship("UserDocument", back_populates="user")


class UserDocument(Base):
    __tablename__ = "user_documents"

    id             = Column(Integer, primary_key=True, index=True)
    user_id        = Column(Integer, ForeignKey("users.id"))
    doc_type       = Column(String,  nullable=False)   # aadhaar | pan | passbook | address_proof
    file_path      = Column(String,  nullable=False)
    file_name      = Column(String,  nullable=False)
    status         = Column(String,  default="pending") # pending | verified | rejected
    ai_confidence  = Column(Float,   nullable=True)
    ai_remarks     = Column(Text,    nullable=True)
    verified_at    = Column(DateTime, nullable=True)
    created_at     = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="documents")


class ChitGroup(Base):
    """
    MONEY FIELDS:
      monthly_contribution  — fixed amount every member pays per month
      duration              — total months = total members in group
      commission_percent    — % leader earns from each winning bid (default 5)
      pool_balance          — current liquid cash in the pool
      total_collected       — lifetime sum of all verified contributions
      total_paid_out        — lifetime sum of all winner payouts (after commission)
      total_commission_earned — lifetime commission earned by leader
    """
    __tablename__ = "chit_groups"

    id                       = Column(Integer, primary_key=True, index=True)
    name                     = Column(String,  nullable=False)
    organizer_id             = Column(Integer, ForeignKey("users.id"))
    organizer_upi            = Column(String,  nullable=True)

    # --- Money configuration ---
    monthly_contribution     = Column(Float, nullable=False)   # what each member pays monthly
    duration                 = Column(Integer, nullable=False)  # number of months / slots
    commission_percent       = Column(Float, default=5.0)       # leader's cut per auction

    # --- Live money counters (updated on every transaction) ---
    pool_balance             = Column(Float, default=0.0)       # current balance
    total_collected          = Column(Float, default=0.0)       # all contributions ever received
    total_paid_out           = Column(Float, default=0.0)       # all winner payouts ever sent
    total_commission_earned  = Column(Float, default=0.0)       # leader's total earnings

    status                   = Column(String, default="active") # active | closed
    created_at               = Column(DateTime, nullable=True)

    organizer    = relationship("User",       foreign_keys=[organizer_id])
    memberships  = relationship("Membership", back_populates="group")
    contributions= relationship("Contribution", back_populates="group")
    auctions     = relationship("Auction",    back_populates="group")


class Membership(Base):
    """
    MONEY FIELDS:
      total_contributed  — sum of this member's verified contributions in this group
      payout_received    — actual cash they received after winning auction (post-commission)
      payout_month       — which month they won the auction
    role = "leader" only for the group creator in THIS group.
          If they join another group, they are "member" there.
    """
    __tablename__ = "memberships"

    id                 = Column(Integer, primary_key=True, index=True)
    user_id            = Column(Integer, ForeignKey("users.id"))
    group_id           = Column(Integer, ForeignKey("chit_groups.id"))
    role               = Column(String,  default="member")  # leader | member
    has_received_payout= Column(Boolean, default=False)
    payout_received    = Column(Float,   nullable=True)   # cash received after commission
    payout_month       = Column(Integer, nullable=True)
    total_contributed  = Column(Float,   default=0.0)     # running sum updated on each payment
    joined_at          = Column(DateTime, nullable=True)

    user  = relationship("User",      back_populates="memberships")
    group = relationship("ChitGroup", back_populates="memberships")


class Contribution(Base):
    """
    Represents one monthly payment by a member.
    MONEY FIELDS:
      amount        — what they paid (should equal group.monthly_contribution)
      status        — pending → screenshot_uploaded → verified | rejected
      ai_verified   — True if Claude confirmed the payment screenshot
    """
    __tablename__ = "contributions"

    id             = Column(Integer, primary_key=True, index=True)
    user_id        = Column(Integer, ForeignKey("users.id"))
    group_id       = Column(Integer, ForeignKey("chit_groups.id"))
    month          = Column(Integer, nullable=False)
    amount         = Column(Float,   nullable=False)
    status         = Column(String,  default="pending")  # pending|screenshot_uploaded|verified|rejected
    screenshot_path= Column(String,  nullable=True)
    upi_ref        = Column(String,  nullable=True)
    ai_verified    = Column(Boolean, default=False)
    ai_remarks     = Column(Text,    nullable=True)
    paid_at        = Column(DateTime, nullable=True)
    created_at     = Column(DateTime, nullable=True)

    user  = relationship("User",      back_populates="contributions")
    group = relationship("ChitGroup", back_populates="contributions")


class Auction(Base):
    """
    One auction per month per group.
    MONEY FIELDS:
      pool_snapshot      — pool_balance at time auction opened (for reference)
      highest_possible   — maximum valid bid = pool_snapshot
      winning_bid        — the lowest bid submitted (winner is lowest bidder)
      commission_amount  — winning_bid × commission_percent / 100  → goes to leader
      payout_to_winner   — winning_bid − commission_amount         → goes to winner
      pool_after         — pool_balance after payout
    """
    __tablename__ = "auctions"

    id                 = Column(Integer, primary_key=True, index=True)
    group_id           = Column(Integer, ForeignKey("chit_groups.id"))
    month              = Column(Integer, nullable=False)
    status             = Column(String,  default="upcoming")  # upcoming|open|closed

    # Snapshot when auction opened
    pool_snapshot      = Column(Float, nullable=True)
    highest_possible   = Column(Float, nullable=True)   # = pool_snapshot

    # Set when auction closes
    winner_id          = Column(Integer, ForeignKey("users.id"), nullable=True)
    winning_bid        = Column(Float, nullable=True)   # lowest bid = winner
    commission_amount  = Column(Float, nullable=True)   # leader earns this
    payout_to_winner   = Column(Float, nullable=True)   # winner receives this
    pool_after         = Column(Float, nullable=True)   # pool balance after payout

    # Scheduling
    scheduled_date     = Column(DateTime, nullable=True)
    opened_at          = Column(DateTime, nullable=True)
    closed_at          = Column(DateTime, nullable=True)

    group  = relationship("ChitGroup", back_populates="auctions")
    winner = relationship("User",      back_populates="won_auctions")
    bids   = relationship("Bid",       back_populates="auction")


class Bid(Base):
    __tablename__ = "bids"

    id           = Column(Integer, primary_key=True, index=True)
    auction_id   = Column(Integer, ForeignKey("auctions.id"))
    user_id      = Column(Integer, ForeignKey("users.id"))
    amount       = Column(Float,   nullable=False)
    submitted_at = Column(DateTime, nullable=True)

    auction = relationship("Auction", back_populates="bids")
    user    = relationship("User",    back_populates="bids")


class OTPStore(Base):
    __tablename__ = "otp_store"

    id         = Column(Integer, primary_key=True, index=True)
    phone      = Column(String,  nullable=False)
    otp        = Column(String,  nullable=False)
    created_at = Column(DateTime, nullable=True)
    is_used    = Column(Boolean, default=False)
