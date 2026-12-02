import React from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../context/DataContext';

export const RefundPolicy = () => {
  const { adminSettings } = useData();
  const windowHours = adminSettings?.defaultCancellationWindowHours || 4;
  const supportEmail = adminSettings?.supportEmail || 'playslot@gmail.com';
  const supportPhone = adminSettings?.supportPhone || '+91 99252 63558';

  return (
    <div>
      <section style={{ background: '#0F172A', color: '#FFFFFF', padding: '48px 0' }}>
        <div className="container" style={{ maxWidth: '880px' }}>
          <div className="badge badge-success" style={{ marginBottom: '10px' }}>FAIR PLAY GUARANTEE</div>
          <h1 style={{ color: '#FFFFFF', fontSize: '2.3rem', fontWeight: '900', marginBottom: '8px' }}>Cancellation & Refund Policy</h1>
          <p style={{ color: '#94A3B8', fontSize: '0.95rem' }}>
            Transparent cancellation windows, rainout protection, and verified payout timelines
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ maxWidth: '880px' }}>
          <div className="table-card" style={{ padding: '32px', lineHeight: '1.8', color: 'var(--text-body)' }}>
            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '10px' }}>1. Standard Player Cancellation Window</h2>
            <p style={{ marginBottom: '18px' }}>
              Bookings cancelled at least <strong>{windowHours} hours</strong> prior to the scheduled match start time through the <em>My Bookings</em> dashboard are eligible for a full base slot refund. Once cancelled, the slot is immediately released back to live marketplace inventory.
            </p>

            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '10px' }}>2. Weather / Emergency Venue Suspension (100% Refund)</h2>
            <p style={{ marginBottom: '18px' }}>
              If an outdoor arena becomes unplayable due to heavy rain, waterlogging, floodlight outage, or an administrative emergency lockdown, players receive a <strong>100% full refund</strong> or complimentary slot reschedule coordinated by our Support Desk.
            </p>

            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '10px' }}>3. Refund Processing Timeline</h2>
            <p style={{ marginBottom: '18px' }}>
              Approved refunds are issued back to the original UPI / card payment source within <strong>5 to 7 business days</strong> with a verifiable gateway refund reference ID tracked in our administrative dispute console.
            </p>

            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '10px' }}>4. Support Escalation</h2>
            <p style={{ marginBottom: '18px' }}>
              For urgent match-day disputes, contact our support team at{' '}
              <a href={`mailto:${supportEmail}`} style={{ color: 'var(--primary-color)', fontWeight: '700' }}>{supportEmail}</a>{' '}
              or call <strong>{supportPhone}</strong> with your PlaySlot Booking ID (e.g. <code>PS-XXXXXX</code>).
            </p>

            <div style={{ marginTop: '24px', paddingTop: '18px', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Link to="/my-bookings" className="btn btn-outline-dark btn-sm">Manage My Bookings</Link>
              <Link to="/contact" className="btn btn-primary btn-sm">Raise a Refund Ticket</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default RefundPolicy;
