import React, { useState } from 'react';
import { useToast } from '../context/ToastContext';
import { createFirestoreDoc, COLLECTIONS } from '../firebase/firestore';
import { sanitizeInput, isValidEmail, checkRateLimit, recordFailedAttempt } from '../utils/securityUtils';

export const Contact = () => {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const rate = checkRateLimit('contact_submit', 60000);
    if (!rate.allowed) {
      showToast(`Please wait ${rate.retryAfterSec}s before sending another message.`, 'error');
      return;
    }

    const cleanName = sanitizeInput(name);
    const cleanEmail = sanitizeInput(email);
    const cleanSubject = sanitizeInput(subject) || 'General Inquiry';
    const cleanMessage = sanitizeInput(message);

    if (!cleanName || !isValidEmail(cleanEmail) || !cleanMessage) {
      showToast('Please enter a valid name, email, and message.', 'error');
      return;
    }

    recordFailedAttempt('contact_submit', 3, 60000, 60000);

    try {
      await createFirestoreDoc(COLLECTIONS.CONTACT, {
        name: cleanName,
        email: cleanEmail,
        subject: cleanSubject,
        message: cleanMessage,
        createdAt: new Date().toISOString()
      });
    } catch (err) {
      console.warn('[Firestore] Contact save fallback:', err);
    }
    showToast('Your message has been sent to PlaySlot support team! ✉️', 'success');
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div>
      <section style={{ background: '#0F172A', color: '#FFFFFF', padding: '50px 0' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <div className="badge badge-primary" style={{ marginBottom: '10px' }}>24/7 PLAYER SUPPORT</div>
          <h1 style={{ color: '#FFFFFF', fontSize: '2.5rem', fontWeight: '900', marginBottom: '8px' }}>
            We're Here to Help
          </h1>
          <p style={{ color: '#94A3B8', fontSize: '1.05rem', maxWidth: '600px', margin: '0 auto' }}>
            Have a question regarding arena bookings, refund requests, or listing your sports property?
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ maxWidth: '960px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '32px' }}>
            {/* Contact Details */}
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: '900', marginBottom: '16px' }}>Get in Touch</h2>
              <p style={{ color: 'var(--text-muted)', lineHeight: '1.8', marginBottom: '24px' }}>
                Our team assists athletes and turf venue managers with reservations, timing changes, and billing queries.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                  <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'var(--primary-light)', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>
                    📞
                  </div>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Helpline Phone</div>
                    <strong>
                      <a href="tel:+919925263558" style={{ color: 'inherit', textDecoration: 'none' }}>+91 99252 63558</a>
                    </strong>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                  <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'var(--secondary-light)', color: 'var(--secondary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>
                    ✉️
                  </div>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Support Email</div>
                    <strong>
                      <a href="mailto:playslot@gmail.com" style={{ color: 'inherit', textDecoration: 'none' }}>playslot@gmail.com</a>
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Inquiries Form */}
            <div className="summary-card">
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '16px' }}>Send Support Message</h3>
              <form onSubmit={handleSubmit}>
                <div className="form-group" style={{ marginBottom: '14px' }}>
                  <label>Your Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Varun Kapoor"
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

                <div className="form-group" style={{ marginBottom: '14px' }}>
                  <label>Subject</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Slot cancellation, refund, venue partnership..."
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '20px' }}>
                  <label>Your Message *</label>
                  <textarea
                    className="form-textarea"
                    rows="4"
                    placeholder="Write details of your inquiry..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                  ></textarea>
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  Submit Inquiry ➔
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
