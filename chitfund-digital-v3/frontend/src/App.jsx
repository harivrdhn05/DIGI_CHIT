import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import VerifyDocuments from './pages/VerifyDocuments';
import GroupPage from './pages/GroupPage';
import LeaderDashboard from './pages/LeaderDashboard';
import AuctionRoom from './pages/AuctionRoom';
import PaymentPage from './pages/PaymentPage';
import CreditProfile from './pages/CreditProfile';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-surface">
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 40, height: 40, border: '4px solid #1A56DB', borderTopColor: 'transparent', borderRadius: '50%', margin: '0 auto 12px', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>Loading...</p>
      </div>
    </div>
  );
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ style: { fontFamily: "'DM Sans', sans-serif", borderRadius: '10px', fontSize: '14px' } }} />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/verify-documents" element={<PrivateRoute><VerifyDocuments /></PrivateRoute>} />
          <Route path="/group/:id" element={<PrivateRoute><GroupPage /></PrivateRoute>} />
          <Route path="/group/:id/leader" element={<PrivateRoute><LeaderDashboard /></PrivateRoute>} />
          <Route path="/auction/:groupId" element={<PrivateRoute><AuctionRoom /></PrivateRoute>} />
          <Route path="/payment/:groupId" element={<PrivateRoute><PaymentPage /></PrivateRoute>} />
          <Route path="/credit" element={<PrivateRoute><CreditProfile /></PrivateRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
