import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { getCurrentAuction, getAuctionBids, placeBid, getGroup } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Trophy, Clock, ArrowLeft, TrendingDown } from 'lucide-react';

export default function AuctionRoom() {
  const { groupId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [auction, setAuction] = useState(null);
  const [bids, setBids] = useState([]);
  const [group, setGroup] = useState(null);
  const [bidAmount, setBidAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    try {
      const [g] = await Promise.all([getGroup(groupId)]);
      setGroup(g.data);
      try {
        const [a, b] = await Promise.all([getCurrentAuction(groupId), getCurrentAuction(groupId)]);
        setAuction(a.data);
        const bidsRes = await getAuctionBids(a.data.id);
        setBids(bidsRes.data);
      } catch { setAuction(null); }
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [groupId]);

  const handleBid = async (e) => {
    e.preventDefault();
    if (!bidAmount) return toast.error('Enter bid amount');
    setSubmitting(true);
    try {
      await placeBid(auction.id, parseFloat(bidAmount));
      toast.success('Bid placed!');
      const b = await getAuctionBids(auction.id);
      setBids(b.data);
      setBidAmount('');
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed to place bid'); }
    finally { setSubmitting(false); }
  };

  const myBid = bids.find(b => b.user_id === user?.id);
  const lowestBid = bids.length > 0 ? Math.min(...bids.map(b => b.amount)) : null;

  if (loading) return <div><Navbar /><div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><div style={{ width: 36, height: 36, border: '3px solid #1A56DB', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /></div></div>;

  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB' }}>
      <Navbar />
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '2rem 1.5rem' }}>
        <button onClick={() => navigate(`/group/${groupId}`)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', marginBottom: 20, fontSize: '0.875rem' }}>
          <ArrowLeft size={16} /> Back to Group
        </button>

        <h1 style={{ fontFamily: 'Sora, sans-serif', fontSize: '1.6rem', fontWeight: 700, marginBottom: 4 }}>Auction Room</h1>
        <p style={{ color: '#6B7280', marginBottom: 24 }}>{group?.name}</p>

        {!auction ? (
          <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
            <Clock size={48} style={{ margin: '0 auto 16px', color: '#D1D5DB' }} />
            <h2 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, color: '#374151', marginBottom: 8 }}>No Active Auction</h2>
            <p style={{ color: '#6B7280' }}>Auctions open on the 15th of each month. Check back then!</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 20 }}>
            {/* Status card */}
            <div className="card" style={{ background: 'linear-gradient(135deg, #111827, #1f2937)', color: 'white' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <p style={{ opacity: 0.7, fontSize: '0.8rem', marginBottom: 4 }}>AUCTION STATUS</p>
                  <span className="badge badge-open" style={{ fontSize: '0.75rem' }}>{auction.status.toUpperCase()}</span>
                  <p style={{ marginTop: 8, opacity: 0.7, fontSize: '0.875rem' }}>Month {auction.month} · Pool: ₹{group?.pool_balance?.toLocaleString()}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ opacity: 0.7, fontSize: '0.8rem' }}>Lowest Bid (Wins)</p>
                  <p style={{ fontFamily: 'Sora, sans-serif', fontSize: '2rem', fontWeight: 800, color: '#F59E0B' }}>
                    {lowestBid ? `₹${lowestBid.toLocaleString()}` : '—'}
                  </p>
                  <p style={{ opacity: 0.6, fontSize: '0.78rem' }}>{bids.length} bid{bids.length !== 1 ? 's' : ''} placed</p>
                </div>
              </div>
            </div>

            {/* Place bid */}
            <div className="card">
              <h2 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}><TrendingDown size={18} /> Place Your Bid</h2>
              <p style={{ color: '#6B7280', fontSize: '0.85rem', marginBottom: 16 }}>Lowest bid wins the pool. Max bid: ₹{group?.pool_balance?.toLocaleString()}</p>
              {myBid && (
                <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontSize: '0.85rem', color: '#92400E' }}>
                  Your current bid: <strong>₹{myBid.amount.toLocaleString()}</strong>. Submitting again will replace it.
                </div>
              )}
              <form onSubmit={handleBid} style={{ display: 'flex', gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <input className="input-field" type="number" placeholder="Enter bid amount (₹)" value={bidAmount} onChange={e => setBidAmount(e.target.value)} max={group?.pool_balance} min={1} />
                </div>
                <button type="submit" disabled={submitting} className="btn-primary" style={{ width: 'auto', padding: '0 20px', whiteSpace: 'nowrap' }}>
                  {submitting ? 'Placing...' : 'Place Bid'}
                </button>
              </form>
            </div>

            {/* All bids */}
            <div className="card">
              <h2 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}><Trophy size={18} /> All Bids (Lowest First)</h2>
              {bids.length === 0 ? (
                <p style={{ color: '#9CA3AF', textAlign: 'center', padding: '1.5rem 0', fontSize: '0.875rem' }}>No bids yet. Be the first!</p>
              ) : (
                bids.map((bid, i) => (
                  <div key={bid.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #F3F4F6' }}>
                    <span style={{ width: 26, height: 26, borderRadius: '50%', background: i === 0 ? '#F59E0B' : '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.78rem', fontWeight: 700, color: i === 0 ? 'white' : '#6B7280', flexShrink: 0 }}>{i + 1}</span>
                    <span style={{ flex: 1, fontSize: '0.875rem', color: '#374151' }}>
                      {bid.user_id === user?.id ? <strong>You</strong> : `User #${bid.user_id}`}
                      {i === 0 && <span style={{ marginLeft: 8, color: '#D97706', fontSize: '0.75rem', fontWeight: 700 }}>🏆 Leading</span>}
                    </span>
                    <span style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, color: i === 0 ? '#057A55' : '#374151' }}>₹{bid.amount.toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
