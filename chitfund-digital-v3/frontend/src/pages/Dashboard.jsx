import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { myGroups, listGroups, getDocStatus, joinGroup, createGroup } from '../utils/api';
import toast from 'react-hot-toast';
import { Plus, Users, TrendingUp, ShieldCheck, AlertTriangle, Coins, ArrowRight, X, Crown } from 'lucide-react';

function CreateGroupModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', monthly_contribution: '', duration: '', organizer_upi: '', commission_percent: '5' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await createGroup({
        name: form.name,
        monthly_contribution: parseFloat(form.monthly_contribution),
        duration: parseInt(form.duration),
        organizer_upi: form.organizer_upi,
        commission_percent: parseFloat(form.commission_percent)
      });
      toast.success('Group created! You are now the leader.');
      onCreated(); onClose();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create group');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div className="card" style={{ width: '100%', maxWidth: 500, padding: '2rem', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF' }}><X size={20} /></button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <Crown size={20} color="#D97706" />
          <h2 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700 }}>Create New Group</h2>
        </div>
        <p style={{ color: '#6B7280', fontSize: '0.85rem', marginBottom: 20 }}>You will be the <strong>Leader</strong> of this group with full admin privileges.</p>

        <form onSubmit={handleSubmit}>
          {[
            { key: 'name', label: 'Group Name', placeholder: 'e.g. Gold Savings Circle', type: 'text' },
            { key: 'monthly_contribution', label: 'Monthly Contribution per Member (₹)', placeholder: 'e.g. 5000', type: 'number' },
            { key: 'duration', label: 'Duration (months = total members)', placeholder: 'e.g. 12', type: 'number' },
            { key: 'organizer_upi', label: 'Your UPI ID (members pay here)', placeholder: 'e.g. harsha@upi', type: 'text' },
          ].map(f => (
            <div key={f.key} style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', color: '#374151', marginBottom: 4 }}>{f.label}</label>
              <input className="input-field" type={f.type} placeholder={f.placeholder} value={form[f.key]} onChange={e => setForm({ ...form, [f.key]: e.target.value })} required />
            </div>
          ))}

          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', color: '#374151', marginBottom: 4 }}>
              Your Commission % (deducted from each winning bid)
            </label>
            <input className="input-field" type="number" min="0" max="20" step="0.5" placeholder="5" value={form.commission_percent} onChange={e => setForm({ ...form, commission_percent: e.target.value })} required />
            <p style={{ fontSize: '0.75rem', color: '#9CA3AF', marginTop: 4 }}>
              E.g. 5% commission on a ₹{(parseFloat(form.monthly_contribution || 0) * parseInt(form.duration || 0)).toLocaleString()} pool = ₹{(parseFloat(form.monthly_contribution || 0) * parseInt(form.duration || 0) * parseFloat(form.commission_percent || 0) / 100).toFixed(0)} per auction
            </p>
          </div>

          <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: '0.8rem', color: '#92400E' }}>
            💡 Monthly pool = ₹{(parseFloat(form.monthly_contribution || 0) * parseInt(form.duration || 0)).toLocaleString()} ({form.duration || 0} members × ₹{parseFloat(form.monthly_contribution || 0).toLocaleString()}/mo)
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>{loading ? 'Creating...' : 'Create Group & Become Leader'}</button>
        </form>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [myGroupList, setMyGroupList] = useState([]);
  const [allGroups, setAllGroups] = useState([]);
  const [docStatus, setDocStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [tab, setTab] = useState('my');

  const fetchAll = async () => {
    try {
      const [mine, all, docs] = await Promise.all([myGroups(), listGroups(), getDocStatus()]);
      setMyGroupList(mine.data);
      setAllGroups(all.data);
      setDocStatus(docs.data);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleJoin = async (groupId) => {
    try {
      await joinGroup(groupId);
      toast.success('Joined group as member!');
      fetchAll();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed to join'); }
  };

  const isVerified = docStatus?.is_fully_verified;

  if (loading) return (
    <div><Navbar />
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div style={{ width: 36, height: 36, border: '3px solid #1A56DB', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    </div>
  );

  const notInGroupIds = new Set(myGroupList.map(g => g.id));
  const joinableGroups = allGroups.filter(g => !notInGroupIds.has(g.id));

  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB' }}>
      <Navbar />
      {showCreate && <CreateGroupModal onClose={() => setShowCreate(false)} onCreated={fetchAll} />}

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '2rem 1.5rem' }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontFamily: 'Sora, sans-serif', fontSize: '1.7rem', fontWeight: 700, color: '#111827' }}>
            Welcome back, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p style={{ color: '#6B7280', marginTop: 4 }}>Manage your chit groups and contributions below.</p>
        </div>

        {!isVerified && (
          <Link to="/verify-documents" style={{ textDecoration: 'none', display: 'block', marginBottom: 24 }}>
            <div style={{ background: 'linear-gradient(135deg, #FFFBEB, #FEF3C7)', border: '2px solid #FDE68A', borderRadius: 14, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
              <AlertTriangle size={24} color="#D97706" style={{ flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 700, color: '#92400E', fontFamily: 'Sora, sans-serif' }}>Complete Document Verification</p>
                <p style={{ color: '#B45309', fontSize: '0.85rem', marginTop: 2 }}>
                  Upload Aadhaar, PAN, Bank Passbook & Address Proof to create or join groups. ({docStatus?.verified_count || 0}/4 verified)
                </p>
              </div>
              <ArrowRight size={18} color="#D97706" />
            </div>
          </Link>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 32 }}>
          {[
            { label: 'My Groups', value: myGroupList.length, icon: Coins, color: '#1A56DB', bg: '#EFF6FF' },
            { label: 'Leading', value: myGroupList.filter(g => g.organizer_id === user?.id).length, icon: Crown, color: '#D97706', bg: '#FFFBEB' },
            { label: 'KYC Status', value: isVerified ? 'Verified ✓' : `${docStatus?.verified_count || 0}/4 docs`, icon: ShieldCheck, color: isVerified ? '#057A55' : '#D97706', bg: isVerified ? '#ECFDF5' : '#FFFBEB' },
            { label: 'Credit Score', value: user?.credit_score || 50, icon: TrendingUp, color: '#0891B2', bg: '#E0F2FE' },
          ].map(stat => (
            <div key={stat.label} className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: stat.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <stat.icon size={20} color={stat.color} />
              </div>
              <div>
                <p style={{ fontSize: '1.4rem', fontFamily: 'Sora, sans-serif', fontWeight: 700, color: '#111827' }}>{stat.value}</p>
                <p style={{ fontSize: '0.78rem', color: '#6B7280' }}>{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 0, background: '#F3F4F6', borderRadius: 10, padding: 4 }}>
            {['my', 'browse'].map(t => (
              <button key={t} onClick={() => setTab(t)} style={{ padding: '6px 18px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem', background: tab === t ? 'white' : 'transparent', color: tab === t ? '#111827' : '#6B7280', boxShadow: tab === t ? '0 1px 4px rgba(0,0,0,0.1)' : 'none', transition: 'all 0.2s' }}>
                {t === 'my' ? `My Groups (${myGroupList.length})` : `Browse (${joinableGroups.length})`}
              </button>
            ))}
          </div>
          {isVerified && (
            <button onClick={() => setShowCreate(true)} className="btn-primary" style={{ width: 'auto', display: 'flex', alignItems: 'center', gap: 6, padding: '8px 18px', fontSize: '0.875rem' }}>
              <Plus size={16} /> Create Group
            </button>
          )}
        </div>

        {tab === 'my' ? (
          myGroupList.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem', color: '#9CA3AF' }}>
              <Coins size={40} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
              <p style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600 }}>No groups yet</p>
              <p style={{ fontSize: '0.875rem', marginTop: 4 }}>{isVerified ? 'Create or join a group to get started.' : 'Complete document verification first.'}</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
              {myGroupList.map(g => {
                const isLeader = g.organizer_id === user?.id;
                return (
                  <div key={g.id} className="card" style={{ cursor: 'pointer', border: isLeader ? '2px solid #FDE68A' : '2px solid transparent' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                      <div style={{ width: 42, height: 42, borderRadius: 12, background: isLeader ? '#FFFBEB' : '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {isLeader ? <Crown size={20} color="#D97706" /> : <Coins size={20} color="#1A56DB" />}
                      </div>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {isLeader && <span style={{ background: '#FEF3C7', color: '#92400E', fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 20 }}>👑 LEADER</span>}
                        <span className="badge badge-active">{g.status}</span>
                      </div>
                    </div>
                    <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, marginBottom: 8 }}>{g.name}</h3>
                    <div style={{ display: 'flex', gap: 12, fontSize: '0.82rem', color: '#6B7280', marginBottom: 12, flexWrap: 'wrap' }}>
                      <span>₹{g.monthly_contribution?.toLocaleString()}/mo</span>
                      <span>{g.member_count} members</span>
                      <span>{g.duration} months</span>
                      {isLeader && <span style={{ color: '#D97706' }}>{g.commission_percent}% commission</span>}
                    </div>
                    <div style={{ background: '#F9FAFB', borderRadius: 10, padding: '10px 14px', marginBottom: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                        <span style={{ color: '#6B7280' }}>Pool Balance</span>
                        <span style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, color: '#057A55' }}>₹{g.pool_balance?.toLocaleString()}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                        <span style={{ color: '#6B7280' }}>Total Collected</span>
                        <span style={{ fontWeight: 600 }}>₹{g.total_collected?.toLocaleString()}</span>
                      </div>
                      {isLeader && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                          <span style={{ color: '#6B7280' }}>Your Commission Earned</span>
                          <span style={{ fontWeight: 700, color: '#D97706' }}>₹{g.total_commission_earned?.toLocaleString()}</span>
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <Link to={`/group/${g.id}`} style={{ flex: 1, background: '#EFF6FF', color: '#1A56DB', padding: '8px', borderRadius: 8, textDecoration: 'none', fontWeight: 600, fontSize: '0.82rem', textAlign: 'center' }}>
                        View Group
                      </Link>
                      {isLeader && (
                        <Link to={`/group/${g.id}/leader`} style={{ flex: 1, background: '#FEF3C7', color: '#92400E', padding: '8px', borderRadius: 8, textDecoration: 'none', fontWeight: 600, fontSize: '0.82rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                          <Crown size={13} /> Admin Panel
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          joinableGroups.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem', color: '#9CA3AF' }}>
              <Users size={40} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
              <p style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600 }}>No groups available to join</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
              {joinableGroups.map(g => (
                <div key={g.id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 12, background: '#F5F3FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Coins size={20} color="#7C3AED" />
                    </div>
                    <span className="badge badge-active">{g.status}</span>
                  </div>
                  <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, marginBottom: 8 }}>{g.name}</h3>
                  <div style={{ fontSize: '0.82rem', color: '#6B7280', marginBottom: 6 }}>
                    ₹{g.monthly_contribution?.toLocaleString()}/mo · {g.member_count}/{g.duration} members
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#6B7280', marginBottom: 14 }}>
                    Pool: ₹{g.pool_balance?.toLocaleString()} · Commission: {g.commission_percent}%
                  </div>
                  <button onClick={() => handleJoin(g.id)} disabled={!isVerified} className="btn-primary" style={{ fontSize: '0.875rem', padding: '9px' }}>
                    {isVerified ? 'Join as Member' : 'Verify Docs to Join'}
                  </button>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
