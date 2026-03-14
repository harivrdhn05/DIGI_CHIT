import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, ShieldCheck, Star, LogOut, Menu, X, Coins } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/'); };
  const isActive = (path) => location.pathname === path;

  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/verify-documents', label: 'Verify Docs', icon: ShieldCheck },
    { to: '/credit', label: 'Credit Score', icon: Star },
  ];

  return (
    <nav style={{ background: 'white', borderBottom: '1px solid #E5E7EB', position: 'sticky', top: 0, zIndex: 50 }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
        <Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
          <div style={{ background: 'var(--primary)', borderRadius: 10, width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Coins size={18} color="white" />
          </div>
          <span style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: '1.1rem', color: '#111827' }}>ChitFund <span style={{ color: 'var(--primary)' }}>Digital</span></span>
        </Link>

        {/* Desktop nav */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }} className="hidden md:flex">
          {links.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 8,
              textDecoration: 'none', fontSize: '0.875rem', fontWeight: 500,
              color: isActive(to) ? 'var(--primary)' : '#4B5563',
              background: isActive(to) ? '#EFF6FF' : 'transparent'
            }}>
              <Icon size={16} /> {label}
            </Link>
          ))}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 12, paddingLeft: 12, borderLeft: '1px solid #E5E7EB' }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: '0.85rem' }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <span style={{ fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>{user?.name}</span>
            <button onClick={handleLogout} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: 4 }} title="Logout">
              <LogOut size={16} />
            </button>
          </div>
        </div>

        {/* Mobile hamburger */}
        <button onClick={() => setOpen(!open)} className="md:hidden" style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div style={{ background: 'white', borderTop: '1px solid #E5E7EB', padding: '1rem 1.5rem' }} className="md:hidden">
          {links.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} onClick={() => setOpen(false)} style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0',
              textDecoration: 'none', fontSize: '0.95rem', fontWeight: 500,
              color: isActive(to) ? 'var(--primary)' : '#374151',
              borderBottom: '1px solid #F3F4F6'
            }}>
              <Icon size={18} /> {label}
            </Link>
          ))}
          <button onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0', background: 'none', border: 'none', cursor: 'pointer', color: '#EF4444', fontWeight: 500, fontSize: '0.95rem', width: '100%' }}>
            <LogOut size={18} /> Logout
          </button>
        </div>
      )}
    </nav>
  );
}
