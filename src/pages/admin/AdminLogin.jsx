import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminLogin() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: 'admin@playslot.com',
    password: 'password'
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await login(formData.email, 'admin', 'Super Administrator', formData.password);
    if (res && res.success !== false) {
      addToast('Super Admin access granted! Welcome back.', 'success');
      navigate('/admin/dashboard');
    } else {
      addToast(res?.message || 'Invalid administrator credentials.', 'error');
    }
  };

  const handleQuickDemo = async () => {
    const res = await login('admin@playslot.com', 'admin', 'Super Administrator', 'password');
    if (res && res.success !== false) {
      addToast('Logged in as Super Admin (Demo Mode)', 'success');
      navigate('/admin/dashboard');
    } else {
      addToast(res?.message || 'Demo login unavailable.', 'error');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card" style={{ border: '1.5px solid rgba(239, 68, 68, 0.25)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, #ef4444, #f59e0b)' }}></div>

        <div className="auth-header">
          <div className="logo-badge" style={{ margin: '0 auto 14px auto', width: '56px', height: '56px', fontSize: '1.6rem', background: 'linear-gradient(135deg, #EF4444, #DC2626)' }}>
            🛡️
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 900, marginBottom: '6px', color: 'var(--text-dark)' }}>Master Admin Portal</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>PlaySlot Operations & Super Governance Console</p>
        </div>

        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '12px', padding: '12px 16px', marginBottom: '22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#DC2626', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Demo Admin Access</div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-dark)', marginTop: '2px', fontWeight: 600 }}>admin@playslot.com / password</div>
          </div>
          <button type="button" onClick={handleQuickDemo} className="btn btn-danger btn-sm">
            Auto Login
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label>Admin Email *</label>
            <input
              type="email"
              className="form-input"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="admin@playslot.com"
            />
          </div>

          <div className="form-group" style={{ marginBottom: '24px' }}>
            <label>Security Password *</label>
            <input
              type="password"
              className="form-input"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn btn-danger" style={{ width: '100%', height: '48px', fontSize: '1rem', fontWeight: 800 }}>
            Unlock Super Admin Console 🔒
          </button>
        </form>

        <div style={{ marginTop: '22px', textAlign: 'center', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          Looking for another portal?{' '}
          <Link to="/login" style={{ color: 'var(--primary-color)', fontWeight: 700 }}>User Login</Link> •{' '}
          <Link to="/owner/login" style={{ color: 'var(--secondary-color)', fontWeight: 700 }}>Turf Owner</Link>
        </div>
      </div>
    </div>
  );
}
