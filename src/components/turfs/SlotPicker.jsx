import React, { useRef } from 'react';
import { useData } from '../../context/DataContext';
import { getLocalDateString, isPastDate, isPastSlot } from '../../utils/dateUtils';

export const SlotPicker = ({ turf, onSelectSlot, selectedDate, selectedSlot, setSelectedDate, setSelectedSlot }) => {
  const { getSlotsForTurfAndDate } = useData();
  const dateScrollRef = useRef(null);

  // Generate 7 days chips
  const days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const dateStr = getLocalDateString(d);
    const dayName = i === 0 ? 'Today' : (i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' }));
    const monthDay = d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
    return { dateStr, dayName, monthDay };
  });

  const activeDateStr = selectedDate || days[0].dateStr;
  const currentSlots = getSlotsForTurfAndDate(turf.id, activeDateStr);

  const scrollDates = (dir) => {
    if (dateScrollRef.current) {
      dateScrollRef.current.scrollBy({ left: dir * 180, behavior: 'smooth' });
    }
  };

  return (
    <div className="slots-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
        <div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '800', margin: 0, color: 'var(--text-dark)' }}>
            Select Match Slot
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
            Available slot matrix & live pricing
          </p>
        </div>
        <span
          className="badge badge-success"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            fontSize: '0.74rem',
            fontWeight: '700',
            letterSpacing: '0.4px'
          }}
        >
          <span
            style={{
              display: 'inline-block',
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              background: '#10B981',
              boxShadow: '0 0 8px #10B981'
            }}
          ></span>
          LIVE AVAILABLE
        </span>
      </div>

      {/* Date selector row with smooth navigation arrows and scrollable container */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px', minWidth: 0, maxWidth: '100%' }}>
        <button
          type="button"
          onClick={() => scrollDates(-1)}
          className="date-nav-btn"
          title="Previous dates"
          style={{
            width: '32px',
            height: '46px',
            border: '1.5px solid #E2E8F0',
            borderRadius: '10px',
            background: '#F8FAFC',
            color: 'var(--text-dark)',
            fontSize: '1.2rem',
            fontWeight: '700',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          ‹
        </button>

        <div className="date-selector-row" ref={dateScrollRef} style={{ flex: 1, minWidth: 0, margin: 0 }}>
          {days.map((item) => (
            <div
              key={item.dateStr}
              className={`date-chip ${activeDateStr === item.dateStr ? 'active' : ''}`}
              onClick={() => {
                setSelectedDate(item.dateStr);
                setSelectedSlot(null);
              }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {item.dayName}
              </div>
              <div style={{ fontSize: '0.92rem', fontWeight: '800', marginTop: '2px' }}>
                {item.monthDay}
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => scrollDates(1)}
          className="date-nav-btn"
          title="Next dates"
          style={{
            width: '32px',
            height: '46px',
            border: '1.5px solid #E2E8F0',
            borderRadius: '10px',
            background: '#F8FAFC',
            color: 'var(--text-dark)',
            fontSize: '1.2rem',
            fontWeight: '700',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          ›
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px', fontSize: '0.84rem' }}>
        <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
          Available Slots ({currentSlots.filter(s => s.status === 'Available' && !isPastSlot(activeDateStr, s.time)).length} open):
        </span>
        <div style={{ display: 'flex', gap: '12px', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }}></span> Available
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#EF4444' }}></span> Booked
          </span>
        </div>
      </div>

      {/* Slots Grid with Scrollable Container */}
      <div
        className="slots-scroll-container"
        style={{
          maxHeight: '360px',
          overflowY: 'auto',
          paddingRight: '4px'
        }}
      >
        <div className="slots-grid" style={{ margin: 0 }}>
          {currentSlots.map((slot) => {
            const isBooked = slot.status === 'Booked';
            const isBlocked = slot.status === 'Blocked' || slot.status === 'Maintenance';
            const isPast = isPastSlot(activeDateStr, slot.time);
            const isSelected = selectedSlot === slot.time;
            const isDisabled = isBooked || isBlocked || isPast;

            return (
              <div
                key={slot.id || slot.time}
                className={`slot-pill ${isSelected ? 'active' : ''} ${isDisabled ? 'disabled' : ''} ${isBooked ? 'booked' : ''} ${isPast ? 'past' : ''}`}
                onClick={() => {
                  if (!isDisabled) {
                    setSelectedSlot(slot.time);
                    onSelectSlot && onSelectSlot({ date: activeDateStr, time: slot.time, price: slot.price });
                  }
                }}
                title={isBooked ? 'Booked by another player (Not available)' : (isBlocked ? 'Blocked for turf maintenance' : (isPast ? 'This time slot has already passed today' : `₹${slot.price}/hr`))}
              >
                <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>⏰ {slot.time}</div>
                <div style={{ fontSize: '0.78rem', marginTop: '3px', fontWeight: isBooked ? 700 : 600 }}>
                  {isBooked ? '● Booked' : (isBlocked ? '● Blocked' : (isPast ? '● Time Passed' : `₹${slot.price}`))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SlotPicker;
