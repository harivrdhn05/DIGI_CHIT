import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { getCreditScore, getContributionHistory } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { TrendingUp, CheckCircle, Clock, Star, Download } from 'lucide-react';

export default function CreditProfile() {
  const { user } = useAuth();
  const [score, setScore] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    Promise.all([getCreditScore(user.id), getContributionHistory(user.id)])
      .then(([s, h]) => { setScore(s.data); setHistory(h.data); })
      .catch(() => toast.error('Failed to load credit profile'))
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) return <div><Navbar /><div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><div style={{ width: 36, height: 36, border: '3px solid #1A56DB', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /></div></div>;

  const creditVal = score?.credit_score || 0;
  const color = creditVal >= 80 ? '#057A55' : creditVal >= 60 ? '#D97706' : '#DC2626';
  const label = creditVal >= 80 ? 'Excellent' : creditVal >= 60 ? 'Good' : 'Needs Improvement';
  const circumference = 2 * Math.PI * 54;
  const dash = ((100 - creditVal) / 100) * circumference;

  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB' }}>
      <Navbar />
      <div style={{ maxWidth: 700, margin: '0 auto', padding: '2rem 1.5rem' }}>
        <h1 style={{ fontFamily: 'Sora, sans-serif', fontSize: '1.7rem', fontWeight: 700, marginBottom: 4 }}>Credit Profile</h1>
        <p style={{ color: '#6B7280', marginBottom: 28 }}>Your reliability score based on payment history</p>

        {/* Score card */}
        <div className="card" style={{ marginBottom: 24, textAlign: 'center', padding: '2.5rem' }}>
          <svg width="140" height="140" style={{ margin: '0 auto 16px' }}>
            <circle cx="70" cy="70" r="54" fill="none" stroke="#F3F4F6" strokeWidth="10" />
            <circle cx="70" cy="70" r="54" fill="none" stroke={color} strokeWidth="10"
              strokeDasharray={circumference} strokeDashoffset={dash}
              strokeLinecap="round" transform="rotate(-90 70 70)"
              style={{ transition: 'stroke-dashoffset 1s ease' }} />
            <text x="70" y="66" textAnchor="middle" style={{ fontFamily: 'Sora, sans-serif', fontSize: '28px', fontWeight: '800', fill: '#111827' }}>{creditVal}</text>
            <text x="70" y="84" textAnchor="middle" style={{ fontFamily: 'DM Sans, sans-serif', fontSize: '11px', fill: '#9CA3AF' }}>out of 100</text>
          </svg>
          <h2 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, color, fontSize: '1.3rem' }}>{label}</h2>
          <p style={{ color: '#6B7280', fontSize: '0.875rem', marginTop: 4 }}>Based on {score?.total_contributions || 0} contributions across {score?.groups_participated || 0} groups</p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginTop: 24 }}>
            {[
              { label: 'On-time Payments', value: score?.on_time_payments || 0, icon: CheckCircle, color: '#057A55' },
              { label: 'Reliability', value: `${score?.reliability_percentage || 0}%`, icon: TrendingUp, color: '#1A56DB' },
              { label: 'Groups', value: score?.groups_participated || 0, icon: Star, color: '#D97706' },
            ].map(s => (
              <div key={s.label} style={{ background: '#F9FAFB', borderRadius: 12, padding: '14px 10px', textAlign: 'center' }}>
                <s.icon size={20} color={s.color} style={{ margin: '0 auto 6px' }} />
                <p style={{ fontFamily: 'Sora, sans-serif', fontWeight: 800, fontSize: '1.2rem', color: '#111827' }}>{s.value}</p>
                <p style={{ fontSize: '0.7rem', color: '#9CA3AF', marginTop: 2 }}>{s.label}</p>
              </div>
            ))}
          </div>

          <button onClick={() => toast.success('Certificate feature coming soon!')} className="btn-secondary" style={{ marginTop: 20, display: 'inline-flex', alignItems: 'center', gap: 6, width: 'auto', padding: '10px 24px' }}>
            <Download size={15} /> Download Certificate
          </button>
        </div>

        {/* History */}
        <div className="card">
          <h2 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}><Clock size={18} /> Payment History</h2>
          {history.length === 0 ? (
            <p style={{ color: '#9CA3AF', textAlign: 'center', padding: '2rem 0', fontSize: '0.875rem' }}>No contributions yet. Join a group and start paying to build your score.</p>
          ) : (
            history.map(c => (
              <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #F3F4F6' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: c.status === 'verified' ? '#ECFDF5' : '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {c.status === 'verified' ? <CheckCircle size={16} color="#057A55" /> : <Clock size={16} color="#D97706" />}
                  </div>
                  <div>
                    <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>Month {c.month} · Group #{c.group_id}</p>
                    <p style={{ fontSize: '0.75rem', color: '#9CA3AF', marginTop: 1 }}>{c.upi_ref ? `UTR: ${c.upi_ref}` : 'No ref'}</p>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700 }}>₹{c.amount?.toLocaleString()}</p>
                  <span className={`badge ${c.status === 'verified' ? 'badge-verified' : 'badge-pending'}`}>{c.status}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
