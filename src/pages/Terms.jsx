import React from 'react';
import { Link } from 'react-router-dom';

export const Terms = () => {
  return (
    <div>
      <section style={{ background: '#0F172A', color: '#FFFFFF', padding: '48px 0' }}>
        <div className="container" style={{ maxWidth: '880px' }}>
          <div className="badge badge-primary" style={{ marginBottom: '10px' }}>PLATFORM GOVERNANCE</div>
          <h1 style={{ color: '#FFFFFF', fontSize: '2.3rem', fontWeight: '900', marginBottom: '8px' }}>Terms & Conditions</h1>
          <p style={{ color: '#94A3B8', fontSize: '0.95rem' }}>
            Governing use of PlaySlot consumer bookings, turf partner tools, and administrative services
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ maxWidth: '880px' }}>
          <div className="table-card" style={{ padding: '32px', lineHeight: '1.8', color: 'var(--text-body)' }}>
            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '10px' }}>1. Account Eligibility & Security</h2>
            <p style={{ marginBottom: '18px' }}>
              Users must provide accurate contact information during registration and keep login credentials confidential. Administrative and turf owner portals are strictly restricted to authorized partner accounts. Automated scraping, brute-force attempts, or slot hoarding are prohibited.
            </p>

            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '10px' }}>2. Slot Reservation & Venue Rules</h2>
            <p style={{ marginBottom: '18px' }}>
              Confirmed bookings lock the selected venue, date, and hour slot exclusively for the reserving player. Players agree to wear appropriate footwear (e.g., rubber studs or non-marking indoor shoes), report 10 minutes prior to kick-off, and adhere to venue safety guidelines.
            </p>

            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '10px' }}>3. Pricing, Taxes & Promo Codes</h2>
            <p style={{ marginBottom: '18px' }}>
              Displayed slot rates include clear itemization of base venue charges, platform convenience fee (₹49), applicable GST (18%), and valid coupon discounts prior to checkout confirmation.
            </p>

            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '10px' }}>4. Turf Owner Obligations</h2>
            <p style={{ marginBottom: '18px' }}>
              Approved venue owners must maintain safe playing surfaces and floodlights, honor confirmed bookings (booked slots are locked from owner modification), and comply with PlaySlot commission settlement cycles.
            </p>

            <div style={{ marginTop: '24px', paddingTop: '18px', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Link to="/privacy-policy" className="btn btn-outline-dark btn-sm">Privacy Policy</Link>
              <Link to="/refund-policy" className="btn btn-outline-dark btn-sm">Refund Policy</Link>
              <Link to="/venues" className="btn btn-primary btn-sm">Browse Verified Turfs</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Terms;
