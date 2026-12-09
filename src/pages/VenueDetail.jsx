import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SlotPicker } from '../components/turfs/SlotPicker';
import { Modal } from '../components/common/Modal';
import { getLocalDateString, isPastDate, isPastSlot } from '../utils/dateUtils';
import { getSportImage, getSportFallbackImage } from '../utils/sportImages';

export const VenueDetail = () => {
  const { id } = useParams();
  const { bookings, getTurfById, createBooking, getSlotsForTurfAndDate, isSlotBooked, coupons } = useData();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const turf = getTurfById(id);

  const [selectedDate, setSelectedDate] = useState(getLocalDateString());
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [playersCount, setPlayersCount] = useState(6);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const completedBookingRef = React.useRef(false);
  const [paymentMethod, setPaymentMethod] = useState('UPI Sandbox (Test Mode)');

  // Dynamic Promo Code state
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState('');

  // Emergency Suspension Status
  const isSuspended = Boolean(turf?.status === 'Suspended' || turf?.isEmergencySuspended);

  // Concurrency Watcher: If another player confirms this slot while we are on the page or reviewing the modal
  React.useEffect(() => {
    if (!selectedSlot || !turf || isSubmitting || completedBookingRef.current) return;
    const isBookedNow = isSlotBooked ? isSlotBooked(turf.id, selectedDate, selectedSlot) : false;
    if (isBookedNow) {
      setSelectedSlot(null);
      setIsConfirmModalOpen(false);
      showToast(`⚡ High Demand: Slot "${selectedSlot}" was just booked by another player. Please select another slot.`, 'error');
    }
  }, [bookings, selectedDate, selectedSlot, turf?.id, isSlotBooked, isSubmitting]);

  if (!turf) {
    return (
      <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <h2>Turf Arena Not Found</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '8px' }}>The sports arena you are looking for does not exist or has been unlisted.</p>
        <button onClick={() => navigate('/venues')} className="btn btn-primary" style={{ marginTop: '20px' }}>
          Explore Other Turfs
        </button>
      </div>
    );
  }

  const basePrice = turf.pricePerHour || 1200;

  // Helper to compute discount across both legacy and admin coupon schemas
  const computePromoDiscount = (coupon, price) => {
    if (!coupon) return 0;
    const type = coupon.discountType || coupon.type || 'fixed';
    const val = Number(coupon.discountValue ?? coupon.value) || 0;
    const maxCap = Number(coupon.maxDiscount ?? coupon.maxCap) || 0;
    if (type === 'percentage') {
      const computed = Math.round(price * (val / 100));
      return maxCap > 0 ? Math.min(computed, maxCap) : computed;
    }
    return Math.min(val, price);
  };

  // Calculate dynamic coupon discount
  const discountAmount = computePromoDiscount(appliedPromo, basePrice);

  const discountedBase = Math.max(0, basePrice - discountAmount);
  const convenienceFee = 49;
  const gstAmount = Math.round(discountedBase * 0.18);
  const totalAmount = discountedBase + convenienceFee + gstAmount;

  const handleApplyPromo = (e) => {
    e.preventDefault();
    setPromoError('');
    const code = promoCodeInput.trim().toUpperCase();
    if (!code) {
      setPromoError('Please enter a coupon code.');
      return;
    }
    const found = (coupons || []).find(c => c.code.toUpperCase() === code);
    if (!found || !found.isActive) {
      setPromoError('Invalid or inactive coupon code.');
      return;
    }
    if (found.expiryDate && new Date(found.expiryDate) < new Date(new Date().toDateString())) {
      setPromoError(`Coupon expired on ${found.expiryDate}.`);
      return;
    }
    const minReq = Number(found.minBookingAmount ?? found.minOrder) || 0;
    if (minReq > 0 && basePrice < minReq) {
      setPromoError(`Minimum booking of ₹${minReq} required for this coupon.`);
      return;
    }
    if (found.usageLimit && (found.usedCount || 0) >= found.usageLimit) {
      setPromoError(`Coupon ${found.code} has reached its maximum usage limit.`);
      return;
    }
    const previewDiscount = computePromoDiscount(found, basePrice);
    setAppliedPromo(found);
    showToast(`Coupon ${found.code} applied! Saved ₹${previewDiscount} 🎉`, 'success');
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoCodeInput('');
    setPromoError('');
    showToast('Coupon removed.', 'info');
  };

  const handleProceedToBook = () => {
    if (!currentUser) {
      showToast('Please sign in or create an account to confirm your booking.', 'info');
      navigate('/login', { state: { from: { pathname: `/venues/${turf.id}` } } });
      return;
    }
    if (isSuspended) {
      showToast('Online bookings for this venue are temporarily suspended.', 'error');
      return;
    }
    if (!selectedSlot) {
      showToast('Please select an available time slot first.', 'error');
      return;
    }
    const currentList = getSlotsForTurfAndDate ? getSlotsForTurfAndDate(turf.id, selectedDate) : [];
    const targetSlot = currentList.find(s => s.time === selectedSlot);
    if (!targetSlot || targetSlot.status !== 'Available') {
      showToast('This slot is already booked or unavailable. Please choose another slot.', 'error');
      setSelectedSlot(null);
      return;
    }
    setIsConfirmModalOpen(true);
  };

  const handleConfirmReservation = async () => {
    if (isSubmitting) return;
    if (isSuspended) {
      showToast('Cannot reserve: This venue is temporarily suspended.', 'error');
      setIsConfirmModalOpen(false);
      return;
    }
    if (isPastDate(selectedDate) || isPastSlot(selectedDate, selectedSlot)) {
      showToast('Cannot reserve a slot that has already passed. Please select an upcoming slot.', 'error');
      setIsConfirmModalOpen(false);
      setSelectedSlot(null);
      return;
    }
    const currentList = getSlotsForTurfAndDate ? getSlotsForTurfAndDate(turf.id, selectedDate) : [];
    const targetSlot = currentList.find(s => s.time === selectedSlot);
    if (!targetSlot || targetSlot.status !== 'Available' || (isSlotBooked && isSlotBooked(turf.id, selectedDate, selectedSlot))) {
      showToast('⚡ Another player just booked this slot seconds before you! The first to finish secured it.', 'error');
      setIsConfirmModalOpen(false);
      setSelectedSlot(null);
      return;
    }

    setIsSubmitting(true);
    const bookingPayload = {
      turfId: turf.id,
      turfName: turf.name,
      turfImage: getSportImage(turf.sport, turf.images?.[0] || turf.image),
      sport: turf.sport,
      date: selectedDate,
      timeSlot: selectedSlot,
      slot: selectedSlot,
      playersCount,
      basePrice,
      discountAmount,
      couponCode: appliedPromo?.code || null,
      convenienceFee,
      gstAmount,
      totalAmount,
      amount: totalAmount,
      ownerId: turf.ownerId || 'owner-1',
      userId: currentUser?.uid || currentUser?.id || 'user-1',
      userName: currentUser?.name || 'Rahul Sharma',
      userEmail: currentUser?.email || 'user@playslot.com',
      userPhone: currentUser?.phone || '+91 98765 43210',
      paymentMethod,
      paymentMode: 'TEST_SANDBOX',
      transactionId: 'TXN-TEST-' + Date.now().toString().slice(-6)
    };

    try {
      completedBookingRef.current = true;
      const newBooking = await createBooking(bookingPayload);
      setIsConfirmModalOpen(false);
      showToast(`Slot confirmed for ${turf.name}! 🎟️`, 'success');
      navigate('/booking-success', { state: { booking: newBooking } });
    } catch (err) {
      completedBookingRef.current = false;
      setIsConfirmModalOpen(false);
      setSelectedSlot(null);
      const msg = err?.message || '';
      if (msg.includes('RACE_LOST') || msg.includes('already booked')) {
        showToast('⚡ Booking Race: Another player confirmed this slot milliseconds before you! The slot has been awarded to them.', 'error');
      } else {
        showToast(err.message || 'Booking failed. Please choose another slot.', 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      {/* Venue Header */}
      <section className="venue-detail-hero">
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                <span className="badge badge-primary">🏆 {turf.sport}</span>
                <span className="badge badge-warning">★ {turf.rating || 4.9} ({turf.reviewsCount || 12} reviews)</span>
                <span className="badge badge-dark">{turf.turfType || 'Outdoor'} Turf</span>
                {isSuspended && (
                  <span className="badge badge-danger">⚠️ SUSPENDED</span>
                )}
              </div>
              <h1 style={{ fontSize: 'clamp(1.6rem, 4.5vw, 2.4rem)', fontWeight: '900', marginBottom: '8px' }}>{turf.name}</h1>
              <p style={{ color: '#94A3B8', fontSize: '1rem' }}>
                📍 {turf.address || `${turf.location}, ${turf.city}`} • Opens {turf.openingTime} - {turf.closingTime}
              </p>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '16px 24px', borderRadius: '16px', backdropFilter: 'blur(8px)', textAlign: 'right' }}>
              <span style={{ fontSize: '0.85rem', color: '#94A3B8' }}>Hourly Rate</span>
              <div style={{ fontSize: '1.8rem', fontWeight: '900', color: '#10B981', fontFamily: 'var(--font-heading)' }}>
                ₹{turf.pricePerHour}
              </div>
              <span style={{ fontSize: '0.78rem', color: '#94A3B8' }}>inclusive of ground equipment</span>
            </div>
          </div>
        </div>
      </section>

      <div className="container" style={{ paddingTop: '24px' }}>
        {/* Emergency Suspension Banner */}
        {isSuspended && (
          <div style={{ background: '#FEF2F2', border: '2px solid #FCA5A5', padding: '16px 20px', borderRadius: '16px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '14px' }}>
            <span style={{ fontSize: '2rem' }}>⚠️</span>
            <div>
              <h3 style={{ color: '#991B1B', fontSize: '1.1rem', fontWeight: '800', margin: 0 }}>Arena Temporarily Suspended</h3>
              <p style={{ color: '#B91C1C', fontSize: '0.9rem', margin: '4px 0 0 0' }}>
                {turf.suspensionReason || 'Online reservations for this arena have been paused by platform administration for maintenance or inspection.'}
              </p>
            </div>
          </div>
        )}

        {/* Gallery */}
        <div className="gallery-grid">
          <div className="gallery-main">
            <img
              src={getSportImage(turf.sport, turf.images?.[activeImageIndex] || turf.images?.[0] || turf.image)}
              alt={turf.name}
              onError={(e) => {
                const fallback = getSportFallbackImage(turf.sport);
                if (e.currentTarget.src !== fallback) {
                  e.currentTarget.src = fallback;
                }
              }}
            />
          </div>
          <div className="gallery-side">
            {(turf.images || []).slice(0, 2).map((img, idx) => (
              <img
                key={idx}
                src={getSportImage(turf.sport, img)}
                alt={`${turf.name} thumbnail`}
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  const fallback = getSportFallbackImage(turf.sport);
                  if (e.currentTarget.src !== fallback) {
                    e.currentTarget.src = fallback;
                  }
                }}
                onClick={() => setActiveImageIndex(idx)}
                style={{
                  border: activeImageIndex === idx ? '3px solid var(--primary-color)' : 'none',
                  cursor: 'pointer'
                }}
              />
            ))}
          </div>
        </div>

        {/* Layout Grid */}
        <div className="venue-detail-layout">
          {/* Left Column: Details & Amenities */}
          <div>
            <div className="table-card">
              <h3 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '12px' }}>About the Sports Arena</h3>
              <p style={{ color: 'var(--text-body)', lineHeight: '1.8', fontSize: '0.96rem', marginBottom: '24px' }}>
                {turf.description}
              </p>

              <h4 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '14px' }}>Ground & Player Amenities</h4>
              <div className="facilities-grid">
                {(turf.facilities || ['Parking', 'Washroom', 'Flood Lights', 'Drinking Water']).map((fac, i) => (
                  <div key={i} className="facility-card">
                    <span style={{ color: '#10B981' }}>✓</span>
                    <span>{fac}</span>
                  </div>
                ))}
              </div>

              <h4 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '12px' }}>Venue Rules & Guidelines</h4>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {(turf.rules || ['Rubber studs or non-marking shoes required.', 'Report 10 mins before slot.']).map((rule, i) => (
                  <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>⚠️</span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Column: Slot Picker & Checkout summary */}
          <div className="venue-booking-sidebar">
            <SlotPicker
              turf={turf}
              selectedDate={selectedDate}
              selectedSlot={selectedSlot}
              setSelectedDate={setSelectedDate}
              setSelectedSlot={setSelectedSlot}
            />

            {/* Price Breakdown Card */}
            <div className="summary-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '800', margin: 0 }}>Booking Summary</h3>
                {selectedSlot && (
                  <span className="badge badge-success" style={{ fontSize: '0.74rem' }}>
                    Slot Selected
                  </span>
                )}
              </div>

              {!selectedSlot ? (
                <div style={{ textAlign: 'center', padding: '22px 14px', background: 'var(--bg-color)', borderRadius: '12px', border: '1.5px dashed var(--border-color)', margin: '10px 0 16px 0' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '6px' }}>⚽</div>
                  <strong style={{ display: 'block', fontSize: '0.94rem', color: 'var(--text-dark)' }}>No Time Slot Chosen Yet</strong>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                    Click an available timing above to calculate fees and confirm your booking
                  </p>
                </div>
              ) : (
                <>
                  <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '10px 14px', borderRadius: '10px', marginBottom: '14px', fontSize: '0.86rem', color: '#065F46' }}>
                    <strong>📅 {selectedDate}</strong> • <strong>⏰ {selectedSlot}</strong>
                  </div>

                  <div className="form-group" style={{ marginBottom: '14px' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: '700' }}>Expected Players</label>
                    <select
                      className="form-select"
                      value={playersCount}
                      onChange={(e) => setPlayersCount(parseInt(e.target.value))}
                    >
                      {[2, 4, 6, 8, 10, 12, 14, 16, 22].map(n => (
                        <option key={n} value={n}>{n} Players</option>
                      ))}
                    </select>
                  </div>

                  {/* Promo Code Box */}
                  <div style={{ marginBottom: '16px', padding: '12px', background: '#F8FAFC', borderRadius: '12px', border: '1.5px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-dark)', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>🏷️ Promo / Discount Coupon</span>
                      {appliedPromo && <span style={{ color: '#10B981', fontWeight: '800', fontSize: '0.78rem' }}>✓ APPLIED</span>}
                    </div>
                    {!appliedPromo ? (
                      <form onSubmit={handleApplyPromo} style={{ display: 'flex', gap: '8px' }}>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. PLAY50, WELCOME20"
                          value={promoCodeInput}
                          onChange={(e) => { setPromoCodeInput(e.target.value); setPromoError(''); }}
                          style={{ textTransform: 'uppercase', height: '38px', fontSize: '0.85rem', flex: 1, minWidth: 0 }}
                        />
                        <button type="submit" className="btn btn-primary btn-sm" style={{ height: '38px', padding: '0 16px', flexShrink: 0 }}>
                          Apply
                        </button>
                      </form>
                    ) : (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ECFDF5', padding: '8px 12px', borderRadius: '8px', border: '1px solid #A7F3D0' }}>
                        <div>
                          <strong style={{ color: '#065F46', fontSize: '0.88rem' }}>{appliedPromo.code}</strong>
                          <span style={{ color: '#059669', fontSize: '0.78rem', marginLeft: '6px', fontWeight: '600' }}>
                            (Saved ₹{discountAmount})
                          </span>
                        </div>
                        <button type="button" onClick={handleRemovePromo} style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer', fontSize: '0.8rem', fontWeight: '700' }}>
                          Remove ✕
                        </button>
                      </div>
                    )}
                    {promoError && (
                      <div style={{ color: '#DC2626', fontSize: '0.76rem', marginTop: '6px', fontWeight: '600' }}>
                        ⚠️ {promoError}
                      </div>
                    )}
                  </div>

                  <div className="summary-item">
                    <span>Base Slot Rate:</span>
                    <span>₹{basePrice}</span>
                  </div>

                  {discountAmount > 0 && (
                    <div className="summary-item" style={{ color: '#059669', fontWeight: '700' }}>
                      <span>Discount ({appliedPromo?.code}):</span>
                      <span>-₹{discountAmount}</span>
                    </div>
                  )}

                  <div className="summary-item">
                    <span>Convenience Fee:</span>
                    <span>₹{convenienceFee}</span>
                  </div>
                  <div className="summary-item">
                    <span>GST (18%):</span>
                    <span>₹{gstAmount}</span>
                  </div>
                  <div className="summary-item total">
                    <span>Total Payable:</span>
                    <span style={{ color: 'var(--primary-color)' }}>₹{totalAmount}</span>
                  </div>
                </>
              )}

              <button
                onClick={handleProceedToBook}
                disabled={!selectedSlot || isSuspended}
                className="btn btn-emerald btn-lg"
                style={{
                  width: '100%',
                  marginTop: '16px',
                  height: '48px',
                  opacity: (selectedSlot && !isSuspended) ? 1 : 0.6,
                  cursor: (selectedSlot && !isSuspended) ? 'pointer' : 'not-allowed',
                  fontSize: '0.98rem',
                  fontWeight: '800',
                  background: isSuspended ? '#94A3B8' : undefined
                }}
              >
                {isSuspended ? '⚠️ Venue Temporarily Suspended' : (selectedSlot ? `Confirm & Reserve (₹${totalAmount}) ➔` : 'Choose a Slot to Book')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        title="Confirm Slot Reservation"
      >
        <div>
          <div style={{ textAlign: 'center', marginBottom: '18px' }}>
            <div className="logo-badge" style={{ margin: '0 auto 10px auto', width: '44px', height: '44px', fontSize: '1.3rem' }}>
              ⚽
            </div>
            <h3 style={{ fontSize: '1.3rem', fontWeight: '800' }}>{turf.name}</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{turf.location}, {turf.city}</p>
          </div>

          <div style={{ background: 'var(--bg-color)', padding: '16px', borderRadius: '12px', fontSize: '0.92rem', marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Match Date:</span>
              <strong>📅 {selectedDate}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Reserved Slot:</span>
              <strong>⏰ {selectedSlot}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Player Name:</span>
              <strong>{currentUser?.name || 'Rahul Sharma'}</strong>
            </div>
            {discountAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#059669' }}>
                <span>Coupon Applied ({appliedPromo?.code}):</span>
                <strong>-₹{discountAmount}</strong>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '10px', borderTop: '1px dashed var(--border-color)', marginTop: '8px' }}>
              <span style={{ fontWeight: '800' }}>Amount to Pay:</span>
              <strong style={{ color: 'var(--primary-color)', fontSize: '1.15rem' }}>₹{totalAmount}</strong>
            </div>
          </div>

          {/* Test-Mode Payment Gateway Selector */}
          <div style={{ marginBottom: '18px', padding: '12px 14px', background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: '800', color: '#1E3A8A', margin: 0 }}>
                Payment Gateway Method
              </label>
              <span className="badge badge-primary" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>TEST SANDBOX</span>
            </div>
            <select
              className="form-select"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              style={{ fontSize: '0.86rem', background: '#FFFFFF' }}
            >
              <option value="UPI Sandbox (Test Mode)">UPI Instant Pay (Test Mode - Auto Approve)</option>
              <option value="Razorpay Card (Test Mode)">Credit / Debit Card (Razorpay Test Mode)</option>
              <option value="NetBanking (Test Mode)">NetBanking (Sandbox Test Gateway)</option>
              <option value="Pay at Venue (Cash)">Pay at Turf Counter (Cash)</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={() => setIsConfirmModalOpen(false)} disabled={isSubmitting} className="btn btn-outline-dark" style={{ flex: 1 }}>
              Cancel
            </button>
            <button onClick={handleConfirmReservation} disabled={isSubmitting} className="btn btn-emerald" style={{ flex: 2, opacity: isSubmitting ? 0.7 : 1 }}>
              {isSubmitting ? 'Locking Slot...' : 'Pay & Confirm Pass ⚡'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default VenueDetail;
