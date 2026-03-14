import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Zap, TrendingUp, Users, ChevronRight, CheckCircle, Coins, FileCheck } from 'lucide-react';

const steps = [
  { num: '01', title: 'Register & Verify', desc: 'Sign up with your phone and complete KYC by uploading Aadhaar, PAN, Passbook & Address Proof. Our AI verifies instantly.' },
  { num: '02', title: 'Join or Create a Group', desc: 'Browse active chit groups or create your own. Organizers set their UPI ID for direct payments — no middlemen.' },
  { num: '03', title: 'Pay Monthly via UPI', desc: 'Scan the organizer\'s UPI QR, pay directly, then upload your payment screenshot. AI confirms in seconds.' },
  { num: '04', title: 'Bid & Win the Pool', desc: 'On the 15th, place your bid. Lowest bidder wins the monthly pool, paid directly to their UPI.' },
];

const features = [
  { icon: Shield, title: 'AI Document Verification', desc: 'Aadhaar, PAN, Passbook, and Address Proof verified by Claude AI in seconds. No manual review needed.', color: '#1A56DB', bg: '#EFF6FF' },
  { icon: FileCheck, title: 'Screenshot Payment Proof', desc: 'Pay organizer directly via UPI. Upload your screenshot and AI confirms the transaction instantly.', color: '#057A55', bg: '#ECFDF5' },
  { icon: Zap, title: 'Automated Auctions', desc: 'n8n workflows handle monthly auctions, reminders, and winner declarations — zero manual work.', color: '#D97706', bg: '#FFFBEB' },
  { icon: TrendingUp, title: 'Credit Score', desc: 'Build a reliability score with every on-time payment. Download your certificate to prove trustworthiness.', color: '#7C3AED', bg: '#F5F3FF' },
];

export default function Landing() {
  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB' }}>
      {/* Header */}
      <header style={{ background: 'white', borderBottom: '1px solid #E5E7EB', padding: '0 1.5rem' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ background: '#1A56DB', borderRadius: 10, width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Coins size={18} color="white" />
            </div>
            <span style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: '1.1rem' }}>ChitFund <span style={{ color: '#1A56DB' }}>Digital</span></span>
          </div>
          <Link to="/login" style={{ background: '#1A56DB', color: 'white', padding: '8px 22px', borderRadius: 8, textDecoration: 'none', fontWeight: 600, fontSize: '0.9rem' }}>Get Started</Link>
        </div>
      </header>

      {/* Hero */}
      <section style={{ background: 'linear-gradient(135deg, #1A56DB 0%, #1447c0 50%, #0f3da8 100%)', color: 'white', padding: '80px 1.5rem', textAlign: 'center' }}>
        <div style={{ maxWidth: 700, margin: '0 auto' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.15)', borderRadius: 20, padding: '6px 16px', marginBottom: 24, fontSize: '0.85rem', fontWeight: 500 }}>
            <Shield size={14} /> AI-Powered KYC Verification
          </div>
          <h1 style={{ fontFamily: 'Sora, sans-serif', fontSize: 'clamp(2rem, 5vw, 3.2rem)', fontWeight: 800, lineHeight: 1.2, marginBottom: 20 }}>
            Chit Funds, Reimagined for the Digital Age
          </h1>
          <p style={{ fontSize: '1.1rem', opacity: 0.85, marginBottom: 36, lineHeight: 1.6 }}>
            Transparent, verified, and fully automated. No Razorpay — members pay organizers directly via UPI. AI verifies every document and payment screenshot.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/login" style={{ background: 'white', color: '#1A56DB', padding: '14px 32px', borderRadius: 10, textDecoration: 'none', fontWeight: 700, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              Start Saving <ChevronRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ padding: '80px 1.5rem' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <h2 style={{ textAlign: 'center', fontFamily: 'Sora, sans-serif', fontSize: '2rem', fontWeight: 700, marginBottom: 48 }}>How It Works</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 24 }}>
            {steps.map((s) => (
              <div key={s.num} className="card" style={{ position: 'relative' }}>
                <div style={{ fontSize: '2.5rem', fontFamily: 'Sora, sans-serif', fontWeight: 800, color: '#E5E7EB', marginBottom: 8 }}>{s.num}</div>
                <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, marginBottom: 8, fontSize: '1rem' }}>{s.title}</h3>
                <p style={{ color: '#6B7280', fontSize: '0.875rem', lineHeight: 1.6 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: '40px 1.5rem 80px', background: 'white' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <h2 style={{ textAlign: 'center', fontFamily: 'Sora, sans-serif', fontSize: '2rem', fontWeight: 700, marginBottom: 48 }}>Why ChitFund Digital?</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 24 }}>
            {features.map((f) => (
              <div key={f.title} className="card">
                <div style={{ width: 44, height: 44, borderRadius: 12, background: f.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                  <f.icon size={22} color={f.color} />
                </div>
                <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, marginBottom: 8, fontSize: '0.95rem' }}>{f.title}</h3>
                <p style={{ color: '#6B7280', fontSize: '0.85rem', lineHeight: 1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ background: '#111827', color: '#9CA3AF', textAlign: 'center', padding: '2rem 1.5rem', fontSize: '0.875rem' }}>
        © 2024 ChitFund Digital · Transparent · Verified · Automated
      </footer>
    </div>
  );
}
