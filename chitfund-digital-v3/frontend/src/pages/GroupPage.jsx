import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { getGroup, getGroupMembers, getContributions, getAuctionHistory } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Users, Coins, Trophy, ArrowLeft, CreditCard, Crown, TrendingUp } from 'lucide-react';

export default function GroupPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [contributions, setContributions] = useState([]);
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const currentMonth = new Date().getMonth() + 1;

  useEffect(() => {
    Promise.all([getGroup(id), getGroupMembers(id), getContributions(id, currentMonth), getAuctionHistory(id)])
      .then(([g, m, c, a]) => {
        setGroup(g.data); setMembers(m.data);
        setContributions(c.data); setAuctions(a.data);
      })
      .catch(() => toast.error('Failed to load group'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div><Navbar /><div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><div style={{ width: 36, height: 36, border: '3px solid #1A56DB', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /></div></div>;

  const myContrib = contributions.find(c => c.user_id === user?.id);
  const openAuction = auctions.find(a => a.status === 'open');
  const isLeader = group?.organizer_id === user?.id;
  const myMembership = members.find(m => m.user_id === user?.id);

  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB' }}>
      <Navbar />
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '2rem 1.5rem' }}>
        <button onClick={() => navigate('/dashboard')} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', marginBottom: 20, fontSize: '0.875rem' }}>
          <ArrowLeft size={16} /> Dashboard
        </button>

        {/* Header */}
        <div className="card" style={{ marginBottom: 24, background: 'linear-gradient(135deg, #1A56DB, #1447c0)', color: 'white' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <h1 style={{ fontFamily: 'Sora, sans-serif', fontSize: '1.5rem', fontWeight: 700 }}>{group?.name}</h1>
                {isLeader && <span style={{ background: '#FEF3C7', color: '#92400E', fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: 20 }}>👑 YOU'RE LEADER</span>}
              </div>
              <p style={{ opacity: 0.8, fontSize: '0.875rem' }}>₹{group?.monthly_contribution?.toLocaleString()}/month · {group?.duration} months · {group?.member_count} members</p>
              {isLeader && <p style={{ opacity: 0.7, fontSize: '0.78rem', marginTop: 4 }}>Commission: {group?.commission_percent}% per auction</p>}
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{ opacity: 0.8, fontSize: '0.8rem' }}>Pool Balance</p>
              <p style={{ fontFamily: 'Sora, sans-serif', fontSize: '1.8rem', fontWeight: 800 }}>₹{group?.pool_balance?.toLocaleString()}</p>
            </div>
          </div>

          {/* My money summary */}
          {myMembership && (
            <div style={{ marginTop: 16, background: 'rgba(255,255,255,0.12)', borderRadius: 10, padding: '12px 16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 12 }}>
              <div>
                <p style={{ opacity: 0.7, fontSize: '0.72rem' }}>You've Contributed</p>
                <p style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700 }}>₹{myMembership.total_contributed?.toLocaleString()}</p>
              </div>
              {myMembership.has_received_payout && (
                <div>
                  <p style={{ opacity: 0.7, fontSize: '0.72rem' }}>You Received (Month {myMembership.payout_month})</p>
                  <p style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, color: '#86EFAC' }}>₹{myMembership.payout_received?.toLocaleString()}</p>
                </div>
              )}
              <div>
                <p style={{ opacity: 0.7, fontSize: '0.72rem' }}>Your Role</p>
                <p style={{ fontWeight: 700 }}>{myMembership.role === 'leader' ? '👑 Leader' : '👤 Member'}</p>
              </div>
            </div>
          )}

          <div style={{ marginTop: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to={`/payment/${id}`} style={{ background: 'white', color: '#1A56DB', padding: '8px 18px', borderRadius: 8, textDecoration: 'none', fontWeight: 700, fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <CreditCard size={15} /> {myContrib?.status === 'verified' ? '✅ Paid This Month' : 'Pay Now'}
            </Link>
            {openAuction && (
              <Link to={`/auction/${id}`} style={{ background: 'rgba(255,255,255,0.2)', color: 'white', padding: '8px 18px', borderRadius: 8, textDecoration: 'none', fontWeight: 700, fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Trophy size={15} /> Live Auction
              </Link>
            )}
            {isLeader && (
              <Link to={`/group/${id}/leader`} style={{ background: '#FEF3C7', color: '#92400E', padding: '8px 18px', borderRadius: 8, textDecoration: 'none', fontWeight: 700, fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Crown size={15} /> Admin Panel
              </Link>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
          {/* Members */}
          <div className="card">
            <h2 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}><Users size={18} /> Members ({members.length})</h2>
            {members.map(m => {
              const contrib = contributions.find(c => c.user_id === m.user_id);
              return (
                <div key={m.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #F3F4F6' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: m.role === 'leader' ? '#FEF3C7' : '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: m.role === 'leader' ? '#D97706' : '#1A56DB', fontSize: '0.85rem' }}>
                      {m.user?.name?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{m.user?.name || `Member #${m.user_id}`}</p>
                        {m.role === 'leader' && <Crown size={12} color="#D97706" />}
                      </div>
                      <p style={{ fontSize: '0.72rem', color: '#9CA3AF' }}>Contributed: ₹{m.total_contributed?.toLocaleString()}</p>
                      {m.has_received_payout && <p style={{ fontSize: '0.72rem', color: '#057A55' }}>🏆 Won ₹{m.payout_received?.toLocaleString()} (Month {m.payout_month})</p>}
                    </div>
                  </div>
                  <span className={`badge ${contrib?.status === 'verified' ? 'badge-verified' : 'badge-pending'}`}>
                    {contrib?.status === 'verified' ? 'Paid' : 'Pending'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Auction History */}
          <div className="card">
            <h2 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}><Trophy size={18} /> Auction History</h2>
            {auctions.length === 0 ? (
              <p style={{ color: '#9CA3AF', fontSize: '0.875rem', textAlign: 'center', padding: '2rem 0' }}>No auctions yet</p>
            ) : auctions.map(a => (
              <div key={a.id} style={{ padding: '10px 0', borderBottom: '1px solid #F3F4F6' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>Month {a.month}</span>
                  <span className={`badge ${a.status === 'open' ? 'badge-open' : a.status === 'closed' ? 'badge-verified' : 'badge-pending'}`}>{a.status}</span>
                </div>
                {a.payout_to_winner && (
                  <p style={{ fontSize: '0.78rem', color: '#6B7280', marginTop: 2 }}>
                    Payout: ₹{a.payout_to_winner?.toLocaleString()} · Winner: #{a.winner_id}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
