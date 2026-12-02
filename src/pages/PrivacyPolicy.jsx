import React from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../context/DataContext';

export const PrivacyPolicy = () => {
  const { adminSettings } = useData();
  const supportEmail = adminSettings?.supportEmail || 'playslot@gmail.com';

  return (
    <div>
      <section style={{ background: '#0F172A', color: '#FFFFFF', padding: '48px 0' }}>
        <div className="container" style={{ maxWidth: '880px' }}>
          <div className="badge badge-primary" style={{ marginBottom: '10px' }}>LEGAL & DATA PROTECTION</div>
          <h1 style={{ color: '#FFFFFF', fontSize: '2.3rem', fontWeight: '900', marginBottom: '8px' }}>Privacy Policy</h1>
          <p style={{ color: '#94A3B8', fontSize: '0.95rem' }}>
            Effective Date: January 1, 2026 • PlaySlot Technologies Private Limited
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ maxWidth: '880px' }}>
          <div className="table-card" style={{ padding: '32px', lineHeight: '1.8', color: 'var(--text-body)' }}>
            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '10px' }}>1. Information We Collect</h2>
            <p style={{ marginBottom: '18px' }}>
              When you register on PlaySlot, apply as a turf owner, submit a support inquiry, or book a slot, we collect necessary identity and reservation details including your full name, email address, phone number, home city, selected sport format, and booking history.
            </p>

            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '10px' }}>2. How We Use & Store Your Data</h2>
            <p style={{ marginBottom: '18px' }}>
              Your data is stored securely via Google Firebase Authentication and Cloud Firestore (or encrypted browser session storage when operating offline) solely to deliver instant slot reservations, issue digital match passes, prevent double-bookings, and coordinate support or refund requests.
            </p>

            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '10px' }}>3. Payment & Financial Confidentiality</h2>
            <p style={{ marginBottom: '18px' }}>
              PlaySlot never stores raw credit/debit card numbers or UPI PINs in browser storage or application logs. All commercial payment processing and payout UTR reconciliation references are logged strictly for audit and settlement verification.
            </p>

            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '10px' }}>4. Data Access, Security & Your Rights</h2>
            <p style={{ marginBottom: '18px' }}>
              User profiles are restricted by role-based access rules so players can only view or update their own profiles and bookings. You may request account correction, data export, or deletion at any time by contacting{' '}
              <a href={`mailto:${supportEmail}`} style={{ color: 'var(--primary-color)', fontWeight: '700' }}>{supportEmail}</a>.
            </p>

            <div style={{ marginTop: '24px', paddingTop: '18px', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Link to="/terms" className="btn btn-outline-dark btn-sm">Terms of Service</Link>
              <Link to="/refund-policy" className="btn btn-outline-dark btn-sm">Refund Policy</Link>
              <Link to="/contact" className="btn btn-primary btn-sm">Contact Grievance Desk</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default PrivacyPolicy;
