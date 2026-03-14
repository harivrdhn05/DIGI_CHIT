import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { sendOTP, verifyOTP } from '../utils/api';
import toast from 'react-hot-toast';
import { Coins, Phone, Lock, ArrowRight } from 'lucide-react';

export default function Login() {
  const [step, setStep] = useState('phone'); // phone | otp | name
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!phone.trim()) return toast.error('Enter your phone number');
    setLoading(true);
    try {
      const res = await sendOTP(phone);
      toast.success(`OTP sent! (Demo OTP: ${res.data.demo_otp})`);
      setStep('otp');
    } catch {
      toast.error('Failed to send OTP');
    } finally { setLoading(false); }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (!otp.trim()) return toast.error('Enter the OTP');
    setLoading(true);
    try {
      const res = await verifyOTP(phone, otp, isNew ? name : undefined);
      if (res.data.access_token) {
        login(res.data.access_token, { id: res.data.user_id, name: res.data.name });
        toast.success('Welcome to ChitFund Digital!');
        navigate('/dashboard');
      }
    } catch (err) {
      const detail = err.response?.data?.detail || '';
      if (detail.includes('Name required')) { setIsNew(true); toast('Please enter your name to register'); }
      else toast.error(detail || 'Invalid OTP');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #EFF6FF 0%, #F9FAFB 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem' }}>
      <div style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none', marginBottom: 16 }}>
            <div style={{ background: '#1A56DB', borderRadius: 10, width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Coins size={20} color="white" />
            </div>
            <span style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: '1.2rem', color: '#111827' }}>ChitFund <span style={{ color: '#1A56DB' }}>Digital</span></span>
          </Link>
          <h1 style={{ fontFamily: 'Sora, sans-serif', fontSize: '1.6rem', fontWeight: 700, color: '#111827', marginBottom: 6 }}>
            {step === 'phone' ? 'Sign In / Register' : 'Verify OTP'}
          </h1>
          <p style={{ color: '#6B7280', fontSize: '0.9rem' }}>
            {step === 'phone' ? 'Enter your phone number to continue' : `OTP sent to ${phone}`}
          </p>
        </div>

        <div className="card" style={{ padding: '2rem' }}>
          {step === 'phone' ? (
            <form onSubmit={handleSendOTP}>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: 6, fontSize: '0.875rem', color: '#374151' }}>Phone Number</label>
                <div style={{ position: 'relative' }}>
                  <Phone size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                  <input className="input-field" style={{ paddingLeft: 38 }} type="tel" placeholder="+91 98765 43210" value={phone} onChange={e => setPhone(e.target.value)} />
                </div>
              </div>
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Sending...' : <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>Send OTP <ArrowRight size={16} /></span>}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOTP}>
              {isNew && (
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: 6, fontSize: '0.875rem', color: '#374151' }}>Your Full Name</label>
                  <input className="input-field" type="text" placeholder="Harsha Kumar" value={name} onChange={e => setName(e.target.value)} />
                </div>
              )}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: 6, fontSize: '0.875rem', color: '#374151' }}>Enter OTP</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                  <input className="input-field" style={{ paddingLeft: 38, letterSpacing: '0.2em', fontSize: '1.2rem', textAlign: 'center' }} type="text" maxLength={6} placeholder="——————" value={otp} onChange={e => setOtp(e.target.value)} />
                </div>
                <p style={{ fontSize: '0.78rem', color: '#9CA3AF', marginTop: 6 }}>Check the terminal or /api/docs for your demo OTP</p>
              </div>
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Verifying...' : isNew ? 'Create Account' : 'Login'}
              </button>
              <button type="button" onClick={() => setStep('phone')} style={{ width: '100%', marginTop: 10, background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', fontSize: '0.875rem' }}>
                ← Change number
              </button>
            </form>
          )}
        </div>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: '0.8rem', color: '#9CA3AF' }}>
          New users are registered automatically on first login
        </p>
      </div>
    </div>
  );
}
