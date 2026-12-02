import React from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../context/DataContext';

export const About = () => {
  const { turfs, sports } = useData();

  return (
    <div>
      <section style={{ background: '#0F172A', color: '#FFFFFF', padding: '56px 0' }}>
        <div className="container" style={{ textAlign: 'center', maxWidth: '820px' }}>
          <div className="badge badge-primary" style={{ marginBottom: '12px' }}>ABOUT PLAYSLOT</div>
          <h1 style={{ color: '#FFFFFF', fontSize: '2.5rem', fontWeight: '900', marginBottom: '12px' }}>
            Empowering Every Athlete & Sports Arena Across India
          </h1>
          <p style={{ color: '#94A3B8', fontSize: '1.05rem', lineHeight: '1.7' }}>
            PlaySlot connects players with verified multi-sport turfs, indoor courts, and box cricket arenas through real-time slot locking, transparent pricing, and instant digital passes.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ maxWidth: '980px' }}>
          <div className="stats-grid" style={{ marginBottom: '36px' }}>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>🏟️</div>
              <div className="stat-info">
                <h4>Verified Venues</h4>
                <div className="value">{turfs?.length || 12}+ Arenas</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>🏆</div>
              <div className="stat-info">
                <h4>Sports Formats</h4>
                <div className="value">{sports?.length || 8} Disciplines</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>📍</div>
              <div className="stat-info">
                <h4>City Coverage</h4>
                <div className="value">180+ Cities</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#F3E8FF', color: '#8B5CF6' }}>🔒</div>
              <div className="stat-info">
                <h4>Zero Double Booking</h4>
                <div className="value">Atomic Lock</div>
              </div>
            </div>
          </div>

          <div className="table-card" style={{ padding: '32px', marginBottom: '28px' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '800', marginBottom: '12px' }}>Our Mission & Platform Standards</h2>
            <p style={{ color: 'var(--text-body)', lineHeight: '1.8', marginBottom: '16px' }}>
              Finding and reserving a quality sports ground used to mean dozens of phone calls, manual registers, and double-booked evenings. PlaySlot solves this for both players and turf operators through live calendar matrices, verified venue onboarding, and fair cancellation protection.
            </p>
            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '10px', marginTop: '20px' }}>Why Teams & Owners Trust PlaySlot</h2>
            <ul style={{ color: 'var(--text-body)', lineHeight: '1.9', paddingLeft: '20px' }}>
              <li>Real-time slot conflict protection with automatic lock on confirmed bookings.</li>
              <li>Transparent breakdown of base turf rate, convenience fee, GST, and promo discounts.</li>
              <li>Dedicated Owner Management Console for schedule customization, dynamic pricing, and settlements.</li>
              <li>24/7 dispute resolution desk for weather interruptions and emergency venue maintenance.</li>
            </ul>
          </div>

          <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/venues" className="btn btn-primary btn-lg">Explore Sports Turfs ➔</Link>
            <Link to="/owner/apply" className="btn btn-outline-dark btn-lg">Partner With Us 🏟️</Link>
            <Link to="/contact" className="btn btn-outline-dark btn-lg">Contact Support ✉️</Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
