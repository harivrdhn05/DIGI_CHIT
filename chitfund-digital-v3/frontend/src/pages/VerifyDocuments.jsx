import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { uploadDocument, getDocStatus } from '../utils/api';
import toast from 'react-hot-toast';
import { Upload, CheckCircle, XCircle, Clock, ShieldCheck, AlertTriangle } from 'lucide-react';

const DOC_CONFIG = [
  { key: 'aadhaar', label: 'Aadhaar Card', desc: 'Front & back of your Aadhaar card', icon: '🪪' },
  { key: 'pan', label: 'PAN Card', desc: 'Clear photo of your PAN card', icon: '💳' },
  { key: 'passbook', label: 'Bank Passbook', desc: 'First page showing name & account number', icon: '📗' },
  { key: 'address_proof', label: 'Address Proof', desc: 'Utility bill, rent agreement, or voter ID', icon: '🏠' },
];

function DocCard({ doc, uploaded, onUpload }) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    if (f.type.startsWith('image/')) setPreview(URL.createObjectURL(f));
  };

  const handleUpload = async () => {
    if (!file) return toast.error('Select a file first');
    setLoading(true);
    const fd = new FormData();
    fd.append('doc_type', doc.key);
    fd.append('file', file);
    try {
      const res = await uploadDocument(fd);
      const d = res.data;
      if (d.status === 'verified') {
        toast.success(`✅ ${doc.label} verified! Confidence: ${Math.round((d.ai_confidence || 0) * 100)}%`);
      } else {
        toast.error(`❌ ${doc.label} rejected: ${d.ai_remarks}`);
      }
      onUpload();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Upload failed');
    } finally { setLoading(false); }
  };

  const status = uploaded?.status;
  const statusColor = status === 'verified' ? '#057A55' : status === 'rejected' ? '#DC2626' : '#D97706';
  const statusBg = status === 'verified' ? '#ECFDF5' : status === 'rejected' ? '#FEF2F2' : '#FFFBEB';
  const StatusIcon = status === 'verified' ? CheckCircle : status === 'rejected' ? XCircle : Clock;

  return (
    <div className="card" style={{ border: status === 'verified' ? '2px solid #D1FAE5' : status === 'rejected' ? '2px solid #FECACA' : '2px solid #E5E7EB' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: '2rem' }}>{doc.icon}</span>
          <div>
            <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: '0.95rem', color: '#111827' }}>{doc.label}</h3>
            <p style={{ color: '#6B7280', fontSize: '0.8rem', marginTop: 2 }}>{doc.desc}</p>
          </div>
        </div>
        {status && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: statusBg, color: statusColor, padding: '4px 10px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 700 }}>
            <StatusIcon size={12} /> {status.toUpperCase()}
          </div>
        )}
      </div>

      {status === 'verified' ? (
        <div style={{ background: '#F0FDF4', borderRadius: 8, padding: '10px 14px', fontSize: '0.8rem', color: '#166534' }}>
          ✅ {uploaded?.remarks || 'Document verified by AI'}
          {uploaded?.ai_confidence && <span style={{ marginLeft: 8, fontWeight: 700 }}>{Math.round(uploaded.ai_confidence * 100)}% confidence</span>}
        </div>
      ) : (
        <div>
          {preview && <img src={preview} alt="preview" style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 8, marginBottom: 10 }} />}
          {status === 'rejected' && (
            <div style={{ background: '#FEF2F2', borderRadius: 8, padding: '8px 12px', fontSize: '0.8rem', color: '#DC2626', marginBottom: 10 }}>
              ❌ {uploaded?.remarks}. Please re-upload.
            </div>
          )}
          <label style={{ display: 'block', border: '2px dashed #D1D5DB', borderRadius: 10, padding: '16px', textAlign: 'center', cursor: 'pointer', background: '#F9FAFB', marginBottom: 10 }}>
            <input type="file" accept="image/jpeg,image/png,image/jpg,application/pdf" onChange={handleFile} style={{ display: 'none' }} />
            <Upload size={20} style={{ margin: '0 auto 6px', color: '#9CA3AF' }} />
            <p style={{ fontSize: '0.8rem', color: '#6B7280' }}>{file ? file.name : 'Click to upload JPG, PNG, or PDF'}</p>
          </label>
          <button onClick={handleUpload} disabled={!file || loading} className="btn-primary" style={{ fontSize: '0.875rem', padding: '10px' }}>
            {loading ? '🤖 AI Verifying...' : 'Upload & Verify'}
          </button>
        </div>
      )}
    </div>
  );
}

export default function VerifyDocuments() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    try {
      const res = await getDocStatus();
      setStatus(res.data);
    } catch { toast.error('Failed to load verification status'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchStatus(); }, []);

  if (loading) return (
    <div><Navbar />
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div style={{ width: 36, height: 36, border: '3px solid #1A56DB', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    </div>
  );

  const verified = status?.verified_count || 0;
  const total = status?.total_required || 4;
  const pct = Math.round((verified / total) * 100);
  const fullyVerified = status?.is_fully_verified;

  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB' }}>
      <Navbar />
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '2rem 1.5rem' }}>
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontFamily: 'Sora, sans-serif', fontSize: '1.7rem', fontWeight: 700, color: '#111827', marginBottom: 6 }}>
            Document Verification
          </h1>
          <p style={{ color: '#6B7280' }}>Upload your KYC documents. Our AI verifies them instantly.</p>
        </div>

        {/* Progress banner */}
        <div className="card" style={{ marginBottom: 28, background: fullyVerified ? 'linear-gradient(135deg, #ECFDF5, #D1FAE5)' : 'linear-gradient(135deg, #EFF6FF, #DBEAFE)', border: fullyVerified ? '2px solid #A7F3D0' : '2px solid #BFDBFE' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: fullyVerified ? '#057A55' : '#1A56DB', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {fullyVerified ? <ShieldCheck size={26} color="white" /> : <AlertTriangle size={24} color="white" />}
            </div>
            <div style={{ flex: 1 }}>
              <h2 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, color: fullyVerified ? '#065F46' : '#1E40AF', marginBottom: 4 }}>
                {fullyVerified ? '🎉 Fully Verified! You can now create & join groups.' : `${verified} of ${total} documents verified`}
              </h2>
              <div style={{ background: 'rgba(255,255,255,0.6)', borderRadius: 8, height: 8, overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: fullyVerified ? '#057A55' : '#1A56DB', borderRadius: 8, transition: 'width 0.5s ease' }} />
              </div>
            </div>
            <span style={{ fontFamily: 'Sora, sans-serif', fontWeight: 800, fontSize: '1.5rem', color: fullyVerified ? '#065F46' : '#1E40AF' }}>{pct}%</span>
          </div>
        </div>

        {/* How it works */}
        <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 12, padding: '14px 18px', marginBottom: 28, fontSize: '0.85rem', color: '#92400E', display: 'flex', gap: 10 }}>
          <span style={{ fontSize: '1.2rem' }}>🤖</span>
          <div><strong>AI Verification:</strong> Documents are analyzed by Claude AI for authenticity and readability. Clear, well-lit photos work best. Accepted formats: JPG, PNG, PDF.</div>
        </div>

        {/* Doc cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
          {DOC_CONFIG.map(doc => (
            <DocCard
              key={doc.key}
              doc={doc}
              uploaded={status?.uploaded?.[doc.key]}
              onUpload={fetchStatus}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
