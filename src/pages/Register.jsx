import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { POPULAR_METROS, ALL_INDIAN_CITIES } from '../data/indianCities';
import { useToast } from '../context/ToastContext';
import { isValidEmail, isValidPhone } from '../utils/securityUtils';

export const Register = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !isValidEmail(email)) {
      showToast('Please enter a valid full name and email address.', 'error');
      return;
    }
    if (phone.trim() && !isValidPhone(phone)) {
      showToast('Please enter a valid 10-digit phone number.', 'error');
      return;
    }
    if (!password || password.length < 6) {
      showToast('Password must be at least 6 characters long.', 'error');
      return;
    }

    const res = await register({ name, email, phone, city, password });
    if (!res || res.success === false) {
      showToast(res?.message || 'Registration failed. Please try again.', 'error');
      return;
    }
    const displayName = res?.name || name;
    showToast(`Welcome to PlaySlot, ${displayName}! 🎉`, 'success');
    navigate('/venues');
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <div className="logo-badge" style={{ margin: '0 auto 12px auto', width: '48px', height: '48px', fontSize: '1.4rem' }}>
            ⚡
          </div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: '900', color: 'var(--text-dark)' }}>Create Athlete Account</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '4px' }}>
            Join thousands of players booking grounds across India
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: '14px' }}>
            <label>Full Name *</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Rohan Patel"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: '14px' }}>
            <label>Email Address *</label>
            <input
              type="email"
              className="form-input"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px', marginBottom: '14px' }}>
            <div className="form-group">
              <label>Phone Number</label>
              <input
                type="tel"
                className="form-input"
                placeholder="+91 98765 00000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Home City</label>
              <select
                className="form-select"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              >
                <optgroup label="Popular Metros">
                  {POPULAR_METROS.map(c => <option key={c} value={c}>{c}</option>)}
                </optgroup>
                <optgroup label="All Indian Cities">
                  {ALL_INDIAN_CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                </optgroup>
              </select>
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '22px' }}>
            <label>Create Password * (min 6 chars)</label>
            <input
              type="password"
              className="form-input"
              placeholder="••••••••"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', height: '48px' }}>
            Create Account ➔
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '24px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--primary-color)', fontWeight: '700' }}>Sign In</Link>
        </div>
      </div>
    </div>
  );
};
