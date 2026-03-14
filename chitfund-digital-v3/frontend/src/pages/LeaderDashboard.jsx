import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { getLeaderDashboard, openAuction, closeAuction, scheduleAuction, getLeaderBids, removeMember } from '../utils/api';
import toast from 'react-hot-toast';
import { Crown, ArrowLeft, Users, Coins, TrendingUp, Trophy, AlertTriangle, CheckCircle, Clock, X, Calendar, ChevronDown, ChevronUp } from 'lucide-react';

function MoneyCard({ label, value, sub, color = '#111827', bg = '#F9FAFB', highlight = false }) {
  return (
    <div style={{ background: highlight ? `linear-gradient(135deg, ${bg}, white)` : bg, borderRadius: 12, padding: '16px 18px', border: highlight ? `2px solid ${color}22` : '1px solid #F3F4F6' }}>
      <p style={{ fontSize: '0.78rem', color: '#6B7280', marginBottom: 4 }}>{label}</p>
      <p style={{ fontFamily: 'Sora, sans-serif', fontWeight: 800, fontSize: '1.4rem', color }}>{value}</p>
      {sub && <p style={{ fontSize: '0.72rem', color: '#9CA3AF', marginTop: 2 }}>{sub}</p>}
    </div>
  );
}

function MemberRow({ member, groupId, onRemove }) {
  const [expanded, setExpanded] = useState(false);
  const netPositive = member.net_position >= 0;

  return (
    <div style={{ border: '1px solid #F3F4F6', borderRadius: 12, marginBottom: 10, overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', cursor: 'pointer', background: 'white' }} onClick={() => setExpanded(!expanded)}>
        <div style={{ width: 36, height: 36, borderRadius: '50%', background: member.role === 'leader' ? '#FEF3C7' : '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: member.role === 'leader' ? '#D97706' : '#1A56DB', fontSize: '0.9rem', flexShrink: 0 }}>
          {member.name?.[0]?.toUpperCase()}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <p style={{ fontWeight: 700, fontSize: '0.9rem', color: '#111827' }}>{member.name}</p>
            {member.role === 'leader' && <span style={{ background: '#FEF3C7', color: '#92400E', fontSize: '0.65rem', fontWeight: 700, padding: '1px 6px', borderRadius: 20 }}>LEADER</span>}
            {member.has_received_payout && <span style={{ background: '#D1FAE5', color: '#065F46', fontSize: '0.65rem', fontWeight: 700, padding: '1px 6px', borderRadius: 20 }}>🏆 PAID OUT</span>}
          </div>
          <p style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{member.phone} · Score: {member.credit_score}</p>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <p style={{ fontSize: '0.78rem', color: '#6B7280' }}>Contributed</p>
          <p style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, color: '#111827' }}>₹{member.total_contributed?.toLocaleString()}</p>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <p style={{ fontSize: '0.78rem', color: '#6B7280' }}>Net Position</p>
          <p style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, color: netPositive ? '#057A55' : '#DC2626' }}>
            {netPositive ? '+' : ''}₹{member.net_position?.toLocaleString()}
          </p>
        </div>
        {member.role !== 'leader' && (
          <button onClick={(e) => { e.stopPropagation(); onRemove(member.user_id, member.name); }} style={{ background: '#FEF2F2', border: 'none', borderRadius: 8, padding: '6px', cursor: 'pointer', color: '#DC2626', marginLeft: 8 }}>
            <X size={14} />
          </button>
        )}
        <div style={{ color: '#9CA3AF', marginLeft: 4 }}>{expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</div>
      </div>

      {expanded && (
        <div style={{ background: '#F9FAFB', padding: '14px 16px', borderTop: '1px solid #F3F4F6' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginBottom: 14 }}>
            <div style={{ background: 'white', borderRadius: 8, padding: '10px 12px' }}>
              <p style={{ fontSize: '0.72rem', color: '#6B7280' }}>Months Paid</p>
              <p style={{ fontWeight: 700, color: '#057A55' }}>{member.months_paid}</p>
            </div>
            <div style={{ background: 'white', borderRadius: 8, padding: '10px 12px' }}>
              <p style={{ fontSize: '0.72rem', color: '#6B7280' }}>Months Missed</p>
              <p style={{ fontWeight: 700, color: member.months_missed > 0 ? '#DC2626' : '#9CA3AF' }}>{member.months_missed}</p>
            </div>
            {member.has_received_payout && (
              <>
                <div style={{ background: 'white', borderRadius: 8, padding: '10px 12px' }}>
                  <p style={{ fontSize: '0.72rem', color: '#6B7280' }}>Payout Received</p>
                  <p style={{ fontWeight: 700, color: '#057A55' }}>₹{member.payout_received?.toLocaleString()}</p>
                </div>
                <div style={{ background: 'white', borderRadius: 8, padding: '10px 12px' }}>
                  <p style={{ fontSize: '0.72rem', color: '#6B7280' }}>Won Month</p>
                  <p style={{ fontWeight: 700 }}>Month {member.payout_month}</p>
                </div>
              </>
            )}
          </div>

          <p style={{ fontSize: '0.78rem', fontWeight: 700, color: '#374151', marginBottom: 8 }}>Contribution History</p>
          {member.contribution_history.length === 0 ? (
            <p style={{ fontSize: '0.78rem', color: '#9CA3AF' }}>No contributions yet</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {member.contribution_history.map(c => (
                <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'white', borderRadius: 8, padding: '8px 12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {c.status === 'verified' ? <CheckCircle size={14} color="#057A55" /> : <Clock size={14} color="#D97706" />}
                    <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>Month {c.month}</span>
                    {c.upi_ref && <span style={{ fontSize: '0.72rem', color: '#9CA3AF' }}>UTR: {c.upi_ref}</span>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>₹{c.amount?.toLocaleString()}</span>
                    <span className={`badge ${c.status === 'verified' ? 'badge-verified' : c.status === 'rejected' ? 'badge-rejected' : 'badge-pending'}`}>{c.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function LeaderDashboard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [bids, setBids] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [scheduleDate, setScheduleDate] = useState('');
  const [tab, setTab] = useState('overview');

  const fetchData = async () => {
    try {
      const res = await getLeaderDashboard(id);
      setData(res.data);
    } catch (err) {
      if (err.response?.status === 403) {
        toast.error('You are not the leader of this group');
        navigate(`/group/${id}`);
      } else {
        toast.error('Failed to load dashboard');
      }
    } finally { setLoading(false); }
  };

  const fetchBids = async () => {
    try {
      const res = await getLeaderBids(id);
      setBids(res.data.bids || []);
    } catch { setBids([]); }
  };

  useEffect(() => { fetchData(); fetchBids(); }, [id]);

  const handleOpenAuction = async () => {
    setActionLoading('open');
    try {
      const res = await openAuction(id);
      toast.success(`Auction opened! Pool snapshot: ₹${res.data.pool_snapshot?.toLocaleString()}`);
      fetchData(); fetchBids();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed'); }
    finally { setActionLoading(''); }
  };

  const handleCloseAuction = async () => {
    if (!window.confirm('Close auction and distribute payout to lowest bidder?')) return;
    setActionLoading('close');
    try {
      const res = await closeAuction(id);
      if (res.data.winner_id) {
        toast.success(`🏆 Winner: ${res.data.winner?.name} · Payout: ₹${res.data.money?.payout_to_winner?.toLocaleString()} · Commission: ₹${res.data.money?.commission_amount?.toLocaleString()}`);
      } else {
        toast('Auction closed with no bids.');
      }
      fetchData(); fetchBids();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed'); }
    finally { setActionLoading(''); }
  };

  const handleSchedule = async () => {
    if (!scheduleDate) return toast.error('Pick a date');
    setActionLoading('schedule');
    try {
      await scheduleAuction(id, new Date(scheduleDate).toISOString());
      toast.success('Auction scheduled!');
      setScheduleDate('');
      fetchData();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed'); }
    finally { setActionLoading(''); }
  };

  const handleRemoveMember = async (memberId, name) => {
    if (!window.confirm(`Remove ${name} from this group?`)) return;
    try {
      await removeMember(id, memberId);
      toast.success(`${name} removed`);
      fetchData();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed'); }
  };

  if (loading) return <div><Navbar /><div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><div style={{ width: 36, height: 36, border: '3px solid #1A56DB', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /></div></div>;
  if (!data) return null;

  const tabs = ['overview', 'members', 'auctions', 'bids'];

  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB' }}>
      <Navbar />
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '2rem 1.5rem' }}>

        {/* Header */}
        <button onClick={() => navigate(`/group/${id}`)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', marginBottom: 20, fontSize: '0.875rem' }}>
          <ArrowLeft size={16} /> Back to Group
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Crown size={22} color="#D97706" />
          </div>
          <div>
            <h1 style={{ fontFamily: 'Sora, sans-serif', fontSize: '1.5rem', fontWeight: 700 }}>Leader Admin Panel</h1>
            <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>{data.group_name}</p>
          </div>
        </div>

        {/* Accounting check */}
        <div style={{ background: data.accounting_check.startsWith('✅') ? '#F0FDF4' : '#FEF2F2', border: `1px solid ${data.accounting_check.startsWith('✅') ? '#A7F3D0' : '#FECACA'}`, borderRadius: 10, padding: '10px 16px', marginBottom: 24, fontSize: '0.82rem', color: data.accounting_check.startsWith('✅') ? '#065F46' : '#991B1B' }}>
          {data.accounting_check}
        </div>

        {/* Money Overview Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
          <MoneyCard label="Pool Balance" value={`₹${data.pool_balance?.toLocaleString()}`} sub="Current liquid cash" color="#057A55" bg="#ECFDF5" highlight />
          <MoneyCard label="Total Collected" value={`₹${data.total_collected?.toLocaleString()}`} sub="All contributions ever" color="#1A56DB" bg="#EFF6FF" />
          <MoneyCard label="Total Paid Out" value={`₹${data.total_paid_out?.toLocaleString()}`} sub="All winner payouts" color="#7C3AED" bg="#F5F3FF" />
          <MoneyCard label="Your Commission" value={`₹${data.total_commission_earned?.toLocaleString()}`} sub={`${data.commission_percent}% per auction`} color="#D97706" bg="#FFFBEB" highlight />
          <MoneyCard label="Expected This Month" value={`₹${data.expected_this_month?.toLocaleString()}`} sub={`${data.total_members} × ₹${(data.expected_this_month / (data.total_members || 1)).toLocaleString()}`} />
          <MoneyCard label="Collected This Month" value={`₹${data.collected_this_month?.toLocaleString()}`} sub={`${data.members_paid_this_month} of ${data.total_members} paid`} color={data.members_paid_this_month === data.total_members ? '#057A55' : '#D97706'} />
        </div>

        {/* This month status */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
          <div style={{ background: '#ECFDF5', borderRadius: 10, padding: '14px 16px', textAlign: 'center' }}>
            <p style={{ fontFamily: 'Sora, sans-serif', fontWeight: 800, fontSize: '2rem', color: '#057A55' }}>{data.members_paid_this_month}</p>
            <p style={{ fontSize: '0.82rem', color: '#065F46' }}>Paid this month</p>
          </div>
          <div style={{ background: '#FEF3C7', borderRadius: 10, padding: '14px 16px', textAlign: 'center' }}>
            <p style={{ fontFamily: 'Sora, sans-serif', fontWeight: 800, fontSize: '2rem', color: '#D97706' }}>{data.members_pending_this_month}</p>
            <p style={{ fontSize: '0.82rem', color: '#92400E' }}>Pending · ₹{data.pending_this_month?.toLocaleString()} outstanding</p>
          </div>
        </div>

        {/* Auction Controls */}
        <div className="card" style={{ marginBottom: 24 }}>
          <h2 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Trophy size={18} color="#D97706" /> Auction Controls
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 16 }}>
            <button onClick={handleOpenAuction} disabled={actionLoading === 'open'} className="btn-primary" style={{ background: '#057A55' }}>
              {actionLoading === 'open' ? 'Opening...' : '🔓 Open Auction Now'}
            </button>
            <button onClick={handleCloseAuction} disabled={actionLoading === 'close'} className="btn-primary" style={{ background: '#DC2626' }}>
              {actionLoading === 'close' ? 'Closing...' : '🔒 Close & Distribute Payout'}
            </button>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.82rem', color: '#374151', marginBottom: 4 }}>
                <Calendar size={12} style={{ display: 'inline', marginRight: 4 }} />Schedule Auction Date
              </label>
              <input className="input-field" type="datetime-local" value={scheduleDate} onChange={e => setScheduleDate(e.target.value)} />
            </div>
            <button onClick={handleSchedule} disabled={actionLoading === 'schedule'} className="btn-secondary" style={{ width: 'auto', padding: '10px 20px', whiteSpace: 'nowrap' }}>
              {actionLoading === 'schedule' ? 'Saving...' : 'Set Schedule'}
            </button>
          </div>
          <div style={{ marginTop: 12, background: '#F9FAFB', borderRadius: 8, padding: '10px 14px', fontSize: '0.78rem', color: '#6B7280' }}>
            💡 <strong>How commission works:</strong> When you close the auction, the winner is the lowest bidder.
            You earn {data.commission_percent}% of their bid. They receive the rest.
            E.g. if lowest bid = ₹{data.pool_balance?.toLocaleString()}, you earn ₹{(data.pool_balance * data.commission_percent / 100).toFixed(0)}, winner gets ₹{(data.pool_balance * (100 - data.commission_percent) / 100).toFixed(0)}.
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 0, background: '#F3F4F6', borderRadius: 10, padding: 4, marginBottom: 20 }}>
          {tabs.map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: '7px 10px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.8rem', background: tab === t ? 'white' : 'transparent', color: tab === t ? '#111827' : '#6B7280', boxShadow: tab === t ? '0 1px 4px rgba(0,0,0,0.1)' : 'none', transition: 'all 0.2s', textTransform: 'capitalize' }}>
              {t === 'overview' ? '💰 Money' : t === 'members' ? `👥 Members (${data.total_members})` : t === 'auctions' ? '🏆 Auctions' : '📋 Live Bids'}
            </button>
          ))}
        </div>

        {/* Tab: Money Overview */}
        {tab === 'overview' && (
          <div className="card">
            <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, marginBottom: 16 }}>Complete Money Breakdown</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <tbody>
                {[
                  ['Total Collected (all time)', `₹${data.total_collected?.toLocaleString()}`, '#111827'],
                  ['− Total Paid to Winners', `−₹${data.total_paid_out?.toLocaleString()}`, '#7C3AED'],
                  ['− Your Commission Earned', `−₹${data.total_commission_earned?.toLocaleString()}`, '#D97706'],
                  ['= Current Pool Balance', `₹${data.pool_balance?.toLocaleString()}`, '#057A55'],
                ].map(([label, value, color], i) => (
                  <tr key={i} style={{ borderTop: i > 0 ? '1px solid #F3F4F6' : 'none', background: i === 3 ? '#F0FDF4' : 'white' }}>
                    <td style={{ padding: '12px 8px', color: '#6B7280' }}>{label}</td>
                    <td style={{ padding: '12px 8px', textAlign: 'right', fontFamily: 'Sora, sans-serif', fontWeight: 700, color }}>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginTop: 16, background: '#EFF6FF', borderRadius: 8, padding: '10px 14px', fontSize: '0.78rem', color: '#1E40AF' }}>
              <strong>Accounting check:</strong> {data.accounting_check}
            </div>
          </div>
        )}

        {/* Tab: Members */}
        {tab === 'members' && (
          <div>
            {data.members.map(member => (
              <MemberRow key={member.user_id} member={member} groupId={id} onRemove={handleRemoveMember} />
            ))}
          </div>
        )}

        {/* Tab: Auctions */}
        {tab === 'auctions' && (
          <div className="card">
            <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, marginBottom: 16 }}>Auction History</h3>
            {data.auctions.length === 0 ? (
              <p style={{ color: '#9CA3AF', textAlign: 'center', padding: '2rem 0' }}>No auctions yet</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {data.auctions.map(a => (
                  <div key={a.id} style={{ background: '#F9FAFB', borderRadius: 10, padding: '14px 16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: a.status === 'closed' ? 10 : 0 }}>
                      <span style={{ fontWeight: 700 }}>Month {a.month}</span>
                      <span className={`badge ${a.status === 'open' ? 'badge-open' : a.status === 'closed' ? 'badge-verified' : 'badge-pending'}`}>{a.status}</span>
                    </div>
                    {a.status === 'closed' && a.winning_bid && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8, marginTop: 8 }}>
                        {[
                          ['Pool Snapshot', `₹${a.pool_snapshot?.toLocaleString()}`],
                          ['Winning Bid', `₹${a.winning_bid?.toLocaleString()}`],
                          ['Commission (you)', `₹${a.commission_amount?.toLocaleString()}`],
                          ['Paid to Winner', `₹${a.payout_to_winner?.toLocaleString()}`],
                          ['Pool After', `₹${a.pool_after?.toLocaleString()}`],
                        ].map(([l, v]) => (
                          <div key={l} style={{ background: 'white', borderRadius: 8, padding: '8px 10px' }}>
                            <p style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>{l}</p>
                            <p style={{ fontSize: '0.88rem', fontWeight: 700 }}>{v}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    {a.scheduled_date && a.status === 'upcoming' && (
                      <p style={{ fontSize: '0.78rem', color: '#6B7280', marginTop: 6 }}>📅 Scheduled: {new Date(a.scheduled_date).toLocaleString()}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab: Live Bids */}
        {tab === 'bids' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700 }}>Live Bids (Current Auction)</h3>
              <button onClick={fetchBids} style={{ background: '#EFF6FF', border: 'none', borderRadius: 8, padding: '6px 14px', fontSize: '0.78rem', fontWeight: 600, color: '#1A56DB', cursor: 'pointer' }}>↻ Refresh</button>
            </div>
            {bids.length === 0 ? (
              <p style={{ color: '#9CA3AF', textAlign: 'center', padding: '2rem 0' }}>No bids yet or no open auction</p>
            ) : (
              <div>
                {bids.map((b) => (
                  <div key={b.bid_id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid #F3F4F6' }}>
                    <span style={{ width: 28, height: 28, borderRadius: '50%', background: b.rank === 1 ? '#F59E0B' : '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.78rem', fontWeight: 700, color: b.rank === 1 ? 'white' : '#6B7280', flexShrink: 0 }}>{b.rank}</span>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{b.name} {b.is_current_winner && <span style={{ color: '#D97706', fontSize: '0.72rem' }}>🏆 CURRENT WINNER</span>}</p>
                      <p style={{ fontSize: '0.72rem', color: '#9CA3AF' }}>{b.phone}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, color: b.rank === 1 ? '#057A55' : '#111827' }}>₹{b.bid_amount?.toLocaleString()}</p>
                      <p style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>Payout if wins: ₹{b.if_wins?.payout_to_them?.toLocaleString()} · Comm: ₹{b.if_wins?.commission?.toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
