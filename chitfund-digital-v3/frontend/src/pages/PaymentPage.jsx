import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { getGroup, submitContribution, getContributions } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Upload, CheckCircle, QrCode, Copy, ArrowLeft } from 'lucide-react';

export default function PaymentPage() {
  const { groupId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [group, setGroup] = useState(null);
  const [existing, setExisting] = useState(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [upiRef, setUpiRef] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const currentMonth = new Date().getMonth() + 1;

  useEffect(() => {
    Promise.all([getGroup(groupId), getContributions(groupId, currentMonth)])
      .then(([g, c]) => {
        setGroup(g.data);
        const mine = c.data.find(x => x.user_id === user?.id);
        setExisting(mine || null);
      })
      .catch(() => toast.error('Failed to load'))
      .finally(() => setFetching(false));
  }, [groupId]);

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    if (f.type.startsWith('image/')) setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Upload payment screenshot');
    if (!upiRef.trim()) return toast.error('Enter UPI transaction reference');
    setLoading(true);
    const fd = new FormData();
    fd.append('group_id', groupId);
    fd.append('month', currentMonth);
    fd.append('amount', group.monthly_contribution);
    fd.append('upi_ref', upiRef);
    fd.append('screenshot', file);
    try {
      const res = await submitContribution(fd);
      if (res.data.ai_verified) {
        toast.success('✅ Payment verified by AI! Contribution recorded.');
        navigate(`/group/${groupId}`);
      } else {
        toast.error(`❌ Payment rejected: ${res.data.ai_remarks}. Please re-upload a clear screenshot.`);
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Submission failed');
    } finally { setLoading(false); }
  };

  const copyUPI = () => {
    navigator.clipboard.writeText(group?.organizer_upi || '');
    toast.success('UPI ID copied!');
  };

  if (fetching) return <div><Navbar /><div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><div style={{ width: 36, height: 36, border: '3px solid #1A56DB', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /></div></div>;

  if (existing?.status === 'verified') return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB' }}>
      <Navbar />
      <div style={{ maxWidth: 520, margin: '4rem auto', padding: '0 1.5rem', textAlign: 'center' }}>
        <div className="card">
          <CheckCircle size={56} color="#057A55" style={{ margin: '0 auto 16px' }} />
          <h2 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, marginBottom: 8 }}>Already Paid!</h2>
          <p style={{ color: '#6B7280', marginBottom: 6 }}>Month {currentMonth} contribution verified.</p>
          <p style={{ color: '#057A55', fontWeight: 700, fontSize: '1.2rem' }}>₹{existing.amount?.toLocaleString()}</p>
          {existing.ai_remarks && <p style={{ fontSize: '0.8rem', color: '#9CA3AF', marginTop: 8 }}>{existing.ai_remarks}</p>}
          <button onClick={() => navigate(`/group/${groupId}`)} className="btn-primary" style={{ marginTop: 20 }}>Back to Group</button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB' }}>
      <Navbar />
      <div style={{ maxWidth: 560, margin: '0 auto', padding: '2rem 1.5rem' }}>
        <button onClick={() => navigate(-1)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', marginBottom: 20, fontSize: '0.875rem' }}>
          <ArrowLeft size={16} /> Back
        </button>

        <h1 style={{ fontFamily: 'Sora, sans-serif', fontSize: '1.6rem', fontWeight: 700, marginBottom: 4 }}>Pay Contribution</h1>
        <p style={{ color: '#6B7280', marginBottom: 28 }}>{group?.name} · Month {currentMonth}</p>

        {/* Step 1: Pay via UPI */}
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#1A56DB', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.85rem', flexShrink: 0 }}>1</div>
            <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700 }}>Pay via UPI</h3>
          </div>

          <div style={{ background: '#F9FAFB', borderRadius: 12, padding: '20px', textAlign: 'center', marginBottom: 16 }}>
            {/* QR code placeholder - in production use a QR library */}
            <div style={{ width: 140, height: 140, margin: '0 auto 12px', background: 'white', border: '2px solid #E5E7EB', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 6 }}>
              <QrCode size={48} color="#1A56DB" />
              <p style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>Scan in GPay / PhonePe</p>
            </div>
            <p style={{ fontWeight: 600, color: '#374151', marginBottom: 4 }}>Pay to:</p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'white', border: '1px solid #E5E7EB', borderRadius: 8, padding: '10px 16px', marginBottom: 8 }}>
              <span style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, color: '#1A56DB', fontSize: '1.05rem' }}>{group?.organizer_upi || 'UPI not set'}</span>
              <button onClick={copyUPI} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF' }}><Copy size={14} /></button>
            </div>
            <div style={{ background: '#EFF6FF', borderRadius: 8, padding: '8px 16px', display: 'inline-block' }}>
              <span style={{ fontFamily: 'Sora, sans-serif', fontWeight: 800, color: '#1A56DB', fontSize: '1.3rem' }}>₹{group?.amount?.toLocaleString()}</span>
            </div>
          </div>

          <div style={{ fontSize: '0.8rem', color: '#6B7280', background: '#F9FAFB', borderRadius: 8, padding: '10px 12px' }}>
            📱 Open <strong>GPay, PhonePe, Paytm</strong> or any UPI app → Send money → Enter UPI ID above → Pay ₹{group?.amount?.toLocaleString()}
          </div>
        </div>

        {/* Step 2: Upload Screenshot */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#1A56DB', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.85rem', flexShrink: 0 }}>2</div>
            <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700 }}>Upload Payment Screenshot</h3>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', color: '#374151', marginBottom: 4 }}>UPI Transaction Reference / UTR Number</label>
              <input className="input-field" type="text" placeholder="e.g. 123456789012" value={upiRef} onChange={e => setUpiRef(e.target.value)} required />
              <p style={{ fontSize: '0.75rem', color: '#9CA3AF', marginTop: 4 }}>Find this in your payment app under transaction details</p>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', color: '#374151', marginBottom: 6 }}>Payment Screenshot</label>
              <label style={{ display: 'block', border: `2px dashed ${file ? '#1A56DB' : '#D1D5DB'}`, borderRadius: 12, padding: '20px', textAlign: 'center', cursor: 'pointer', background: file ? '#EFF6FF' : '#F9FAFB' }}>
                <input type="file" accept="image/jpeg,image/png,image/jpg" onChange={handleFile} style={{ display: 'none' }} />
                {preview ? (
                  <img src={preview} alt="screenshot" style={{ maxHeight: 200, maxWidth: '100%', borderRadius: 8, margin: '0 auto' }} />
                ) : (
                  <div>
                    <Upload size={28} style={{ margin: '0 auto 8px', color: '#9CA3AF' }} />
                    <p style={{ fontWeight: 600, color: '#374151', fontSize: '0.875rem' }}>Click to upload screenshot</p>
                    <p style={{ color: '#9CA3AF', fontSize: '0.78rem', marginTop: 2 }}>JPG or PNG · Max 5MB</p>
                  </div>
                )}
              </label>
              {file && <p style={{ fontSize: '0.78rem', color: '#6B7280', marginTop: 4 }}>Selected: {file.name}</p>}
            </div>

            <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: '0.8rem', color: '#1E40AF' }}>
              🤖 <strong>AI Verification:</strong> Our AI will check your screenshot for payment amount (₹{group?.amount?.toLocaleString()}) and UPI ID ({group?.organizer_upi}).
            </div>

            <button type="submit" className="btn-primary" disabled={loading || !file}>
              {loading ? '🤖 AI Verifying Payment...' : 'Submit & Verify Payment'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
