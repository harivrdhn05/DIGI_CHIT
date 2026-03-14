# ChitFund Digital v3 🪙

A transparent, AI-verified chit fund platform with full leader admin controls and crystal-clear money tracking.

---

## 🆕 What's New in v3

- ✅ **Group Leader System** — Creator becomes leader with full admin privileges (per group only)
- ✅ **Leader Admin Panel** — Schedule/open/close auctions, view all bids, remove members
- ✅ **Complete Money Transparency** — Every ₹ tracked: pool balance, total collected, total paid out, commission earned
- ✅ **Commission Logic** — Leader earns configurable % (default 5%) from each winning bid
- ✅ **Accounting Check** — Dashboard verifies: collected = paid_out + commission + balance
- ✅ **Per-Member Financial Breakdown** — Leader sees each member's contributions, payouts, net position
- ✅ **OTP Fix** — Fixed timezone bug that caused "Invalid or expired OTP"
- ✅ **Contribution Fix** — Amount is server-side (from group config), can't be tampered

---

## 💰 How Money Works (Complete Flow)

```
1. GROUP CREATION
   Leader sets: monthly_contribution (₹) × duration (months) × commission_percent (%)

2. MONTHLY CONTRIBUTIONS
   Each member pays monthly_contribution to leader's UPI ID
   → Uploads payment screenshot
   → AI (Claude) verifies screenshot
   → On verification:
       pool_balance         += monthly_contribution
       total_collected      += monthly_contribution
       membership.total_contributed += monthly_contribution

3. AUCTION (leader-controlled)
   Leader opens auction → pool_snapshot recorded
   Members bid the MINIMUM they accept as payout (lowest bid wins)
   Leader closes auction:
       winning_bid         = lowest bid amount
       commission          = winning_bid × commission_percent / 100  → leader keeps
       payout_to_winner    = winning_bid − commission               → winner receives
       pool_balance       -= winning_bid
       total_paid_out     += payout_to_winner
       total_commission   += commission

4. ACCOUNTING CHECK (always must hold):
   total_collected = total_paid_out + total_commission_earned + pool_balance
```

### Example
- 10 members, ₹5,000/month, 5% commission
- Month 1 pool: ₹50,000
- Winning bid: ₹45,000
- Leader earns: ₹2,250 (5%)
- Winner receives: ₹42,750
- Pool after: ₹5,000 (remaining)

---

## 📁 Project Structure

```
chitfund-digital-v3/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py           ← v3: role, commission fields, money counters
│   ├── schemas.py          ← v3: full money schemas, leader dashboard schema
│   ├── requirements.txt
│   ├── .env.example
│   ├── routers/
│   │   ├── auth.py
│   │   ├── users.py
│   │   ├── documents.py    AI KYC verification
│   │   ├── groups.py       ← v3: leader endpoints, money dashboard
│   │   ├── contributions.py← v3: server-side amount, atomic money update
│   │   ├── auctions.py     ← v3: commission calculation on close
│   │   └── webhooks.py
│   └── utils/
│       ├── jwt.py
│       ├── otp.py          ← v3: fixed timezone bug
│       ├── twilio.py
│       └── __init__.py
├── frontend/
│   └── src/
│       ├── App.jsx         ← v3: LeaderDashboard route added
│       ├── pages/
│       │   ├── Landing.jsx
│       │   ├── Login.jsx
│       │   ├── Dashboard.jsx      ← v3: shows leader badge, commission, admin button
│       │   ├── GroupPage.jsx      ← v3: shows my money summary, leader button
│       │   ├── LeaderDashboard.jsx← v3: NEW — full money admin panel
│       │   ├── AuctionRoom.jsx
│       │   ├── PaymentPage.jsx
│       │   ├── VerifyDocuments.jsx
│       │   └── CreditProfile.jsx
│       ├── utils/api.js    ← v3: all leader API calls added
│       └── context/AuthContext.jsx
└── n8n-workflows/          4 automation workflows
```

---

## 🚀 Setup & Run

### 1. Delete old database (schema changed in v3!)
```bash
rm backend/chitfund.db
```

### 2. Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
uvicorn main:app --reload
```
Backend → http://localhost:8000  
API Docs → http://localhost:8000/docs

### 3. Frontend
```bash
cd frontend
npm install
npm start
```
Frontend → http://localhost:3000

### 4. Get OTP (Demo Mode)
Since Twilio is optional:
1. Open http://localhost:8000/docs
2. Call `POST /api/auth/send-otp`
3. OTP is in the response as `demo_otp`

---

## 👑 Leader vs Member Roles

| Feature | Leader | Member |
|---|---|---|
| Open/close auction | ✅ | ❌ |
| Schedule auction date | ✅ | ❌ |
| View all bids (with names) | ✅ | ❌ |
| Remove members | ✅ | ❌ |
| Full money dashboard | ✅ | ❌ |
| See per-member financials | ✅ | ❌ |
| Place bids | ✅ (also a member) | ✅ |
| Pay contributions | ✅ (also a member) | ✅ |
| Earn commission | ✅ | ❌ |

**Key rule:** Role is per-group. If you lead Group A and join Group B, you are a member in Group B.

---

## 🔑 Leader Admin Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/groups/{id}/admin/dashboard | Full money dashboard |
| POST | /api/groups/{id}/admin/open-auction | Open this month's auction |
| POST | /api/groups/{id}/admin/schedule-auction | Set auction date |
| POST | /api/groups/{id}/admin/close-auction | Close & distribute payout |
| GET | /api/groups/{id}/admin/bids | All bids with commission preview |
| POST | /api/groups/{id}/admin/remove-member/{uid} | Remove a member |

---

© 2024 ChitFund Digital v3
