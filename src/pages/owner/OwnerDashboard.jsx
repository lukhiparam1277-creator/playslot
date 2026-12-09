import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../../components/common/Modal';
import { getLocalDateString, isPastDate, isPastSlot, parseSlotString } from '../../utils/dateUtils';
import { POPULAR_METROS, ALL_INDIAN_CITIES } from '../../data/indianCities';
import { WeeklyBarChart, AreaGrowthChart, DonutDistributionChart, PeakOccupancyBar } from '../../components/common/Charts';

const PRESET_TIME_SLOTS = [
  '06:00 AM - 07:00 AM',
  '07:00 AM - 08:00 AM',
  '08:00 AM - 09:00 AM',
  '09:00 AM - 10:00 AM',
  '10:00 AM - 11:00 AM',
  '11:00 AM - 12:00 PM',
  '12:00 PM - 01:00 PM',
  '01:00 PM - 02:00 PM',
  '02:00 PM - 03:00 PM',
  '03:00 PM - 04:00 PM',
  '04:00 PM - 05:00 PM',
  '05:00 PM - 06:00 PM',
  '06:00 PM - 07:00 PM',
  '07:00 PM - 08:00 PM',
  '08:00 PM - 09:00 PM',
  '09:00 PM - 10:00 PM',
  '10:00 PM - 11:00 PM',
  '11:00 PM - 12:00 AM',
  '12:00 AM - 01:00 AM',
  '01:00 AM - 02:00 AM',
  '02:00 AM - 03:00 AM',
  '03:00 AM - 04:00 AM',
  '04:00 AM - 05:00 AM',
  '05:00 AM - 06:00 AM'
];

const TIME_OPTIONS = [
  '06:00 AM', '07:00 AM', '08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM',
  '12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM',
  '06:00 PM', '07:00 PM', '08:00 PM', '09:00 PM', '10:00 PM', '11:00 PM',
  '12:00 AM', '01:00 AM', '02:00 AM', '03:00 AM', '04:00 AM', '05:00 AM'
];

const TimeStepperUnit = ({ label, hour, setHour, min, setMin, period, setPeriod }) => {
  const stepHour = (delta) => {
    setHour(prev => {
      let next = prev + delta;
      if (next > 12) next = 1;
      if (next < 1) next = 12;
      return next;
    });
  };

  const stepMin = (delta) => {
    const mins = ['00', '15', '30', '45'];
    const idx = mins.indexOf(min);
    const nextIdx = (idx + delta + mins.length) % mins.length;
    setMin(mins[nextIdx]);
  };

  const togglePeriod = () => {
    setPeriod(prev => prev === 'AM' ? 'PM' : 'AM');
  };

  return (
    <div style={{ flex: 1, minWidth: '150px', background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: '12px', padding: '12px 14px' }}>
      <div style={{ fontSize: '0.76rem', fontWeight: '800', color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        {label}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
        {/* Hour Stepper */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => stepHour(1)}
            className="stepper-btn"
            style={{ width: '36px', height: '26px', border: '1px solid #CBD5E1', borderRadius: '6px', background: '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '0.82rem' }}
            title="Hour Up (1-12)"
          >
            ▲
          </button>
          <span style={{ fontSize: '1.3rem', fontWeight: '900', color: 'var(--text-dark)', padding: '4px 0', minWidth: '32px', textAlign: 'center' }}>
            {String(hour).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={() => stepHour(-1)}
            className="stepper-btn"
            style={{ width: '36px', height: '26px', border: '1px solid #CBD5E1', borderRadius: '6px', background: '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '0.82rem' }}
            title="Hour Down (1-12)"
          >
            ▼
          </button>
          <span style={{ fontSize: '0.65rem', color: '#94A3B8', marginTop: '2px', fontWeight: '700' }}>HR</span>
        </div>

        <span style={{ fontSize: '1.3rem', fontWeight: '900', color: '#94A3B8', paddingBottom: '16px' }}>:</span>

        {/* Minute Stepper */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => stepMin(1)}
            className="stepper-btn"
            style={{ width: '36px', height: '26px', border: '1px solid #CBD5E1', borderRadius: '6px', background: '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '0.82rem' }}
            title="Minute Up (00, 15, 30, 45)"
          >
            ▲
          </button>
          <span style={{ fontSize: '1.3rem', fontWeight: '900', color: 'var(--text-dark)', padding: '4px 0', minWidth: '32px', textAlign: 'center' }}>
            {min}
          </span>
          <button
            type="button"
            onClick={() => stepMin(-1)}
            className="stepper-btn"
            style={{ width: '36px', height: '26px', border: '1px solid #CBD5E1', borderRadius: '6px', background: '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '0.82rem' }}
            title="Minute Down"
          >
            ▼
          </button>
          <span style={{ fontSize: '0.65rem', color: '#94A3B8', marginTop: '2px', fontWeight: '700' }}>MIN</span>
        </div>

        {/* AM / PM Toggle with Up/Down buttons & Clickable Pill */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginLeft: '2px' }}>
          <button
            type="button"
            onClick={togglePeriod}
            className="stepper-btn"
            style={{ width: '44px', height: '26px', border: '1px solid #CBD5E1', borderRadius: '6px', background: '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '0.82rem' }}
            title="Toggle AM / PM"
          >
            ▲
          </button>
          <button
            type="button"
            onClick={togglePeriod}
            style={{
              padding: '4px 6px',
              fontSize: '0.9rem',
              fontWeight: '900',
              borderRadius: '6px',
              border: 'none',
              background: period === 'AM' ? '#3B82F6' : '#10B981',
              color: '#FFFFFF',
              cursor: 'pointer',
              margin: '4px 0',
              minWidth: '44px',
              textAlign: 'center',
              boxShadow: '0 2px 6px rgba(0,0,0,0.12)'
            }}
            title="Click to toggle AM / PM"
          >
            {period}
          </button>
          <button
            type="button"
            onClick={togglePeriod}
            className="stepper-btn"
            style={{ width: '44px', height: '26px', border: '1px solid #CBD5E1', borderRadius: '6px', background: '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '0.82rem' }}
            title="Toggle AM / PM"
          >
            ▼
          </button>
          <span style={{ fontSize: '0.65rem', color: '#94A3B8', marginTop: '2px', fontWeight: '700' }}>AM/PM</span>
        </div>
      </div>
    </div>
  );
};


// Helper to compress uploaded images via HTML5 Canvas for fast storage and display
const compressImage = (file) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1200;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => resolve(e.target.result);
      img.src = e.target.result;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
};

export const OwnerDashboard = () => {
  const {
    turfs,
    sports,
    bookings,
    addTurf,
    updateTurf,
    deleteTurf,
    getSlotsForTurfAndDate,
    isSlotBooked,
    addCustomSlot,
    updateSlot,
    updateSlotState,
    deleteSlot,
    updateBooking,
    deleteBooking,
    getOwnerStats
  } = useData();

  const { currentUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('dashboard'); // dashboard | turfs | add-turf | slots | bookings | earnings

  // Editing Turf state
  const [editingTurf, setEditingTurf] = useState(null);

  // Turf Form fields
  const [turfName, setTurfName] = useState('');
  const [turfSport, setTurfSport] = useState('Box Cricket');
  const [turfCity, setTurfCity] = useState('Mumbai');
  const [turfLoc, setTurfLoc] = useState('');
  const [turfAddress, setTurfAddress] = useState('');
  const [turfType, setTurfType] = useState('Outdoor');
  const [pricePerHour, setPricePerHour] = useState(1400);
  const [openingTime, setOpeningTime] = useState('06:00 AM');
  const [closingTime, setClosingTime] = useState('11:30 PM');
  const [turfDesc, setTurfDesc] = useState('');
  const fileInputRef = useRef(null);
  const [turfImages, setTurfImages] = useState([
    'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80'
  ]);
  const [manualImageUrl, setManualImageUrl] = useState('');
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [facilities, setFacilities] = useState(['Parking', 'Washroom', 'Flood Lights', 'Drinking Water']);

  // Slot Management filter state
  const [selectedTurfId, setSelectedTurfId] = useState(turfs[0]?.id || 'turf-1');
  const [selectedDate, setSelectedDate] = useState(getLocalDateString());
  const [hidePastSlots, setHidePastSlots] = useState(false);

  // Modals state & Time/Price Steppers
  const [isAddSlotModalOpen, setIsAddSlotModalOpen] = useState(false);
  const [isEditSlotModalOpen, setIsEditSlotModalOpen] = useState(false);
  const [startHour, setStartHour] = useState(11);
  const [startMin, setStartMin] = useState('00');
  const [startPeriod, setStartPeriod] = useState('PM');
  const [endHour, setEndHour] = useState(12);
  const [endMin, setEndMin] = useState('00');
  const [endPeriod, setEndPeriod] = useState('AM');
  const [customSlotPrice, setCustomSlotPrice] = useState(1200);
  const [customSlotStatus, setCustomSlotStatus] = useState('Available');
  const [originalSlotTime, setOriginalSlotTime] = useState('');

  const computedSlotTime = `${String(startHour).padStart(2, '0')}:${startMin} ${startPeriod} - ${String(endHour).padStart(2, '0')}:${endMin} ${endPeriod}`;

  const [deleteTurfConfirm, setDeleteTurfConfirm] = useState(null);
  const [receiptBooking, setReceiptBooking] = useState(null);

  const stats = getOwnerStats('owner-1');
  const myTurfs = turfs.filter(t => t.ownerId === 'owner-1' || t.ownerId === currentUser?.id);
  const myBookings = bookings.filter(b => b.turfId === 'turf-1' || myTurfs.some(t => t.id === b.turfId));


  const handleMultipleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setIsUploadingImages(true);
    try {
      const compressedList = await Promise.all(files.map(file => compressImage(file)));
      const validImages = compressedList.filter(Boolean);
      if (validImages.length > 0) {
        setTurfImages(prev => [...prev, ...validImages]);
        showToast(`${validImages.length} photo(s) added to gallery!`, 'success');
      }
    } catch (err) {
      showToast('Error uploading images, please try again.', 'error');
    } finally {
      setIsUploadingImages(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleRemoveTurfImage = (idx) => {
    if (turfImages.length <= 1) {
      showToast('At least 1 photo is required for your arena.', 'info');
      return;
    }
    setTurfImages(prev => prev.filter((_, i) => i !== idx));
    showToast('Photo removed.', 'info');
  };

  const handleSetCoverPhoto = (idx) => {
    if (idx === 0) return;
    setTurfImages(prev => {
      const copy = [...prev];
      const [selected] = copy.splice(idx, 1);
      return [selected, ...copy];
    });
    showToast('Cover photo updated! ★', 'success');
  };

  const handleAddManualUrl = () => {
    if (!manualImageUrl || !manualImageUrl.trim()) return;
    setTurfImages(prev => [...prev, manualImageUrl.trim()]);
    setManualImageUrl('');
    showToast('Photo added from URL!', 'success');
  };

  const handleStartEditTurf = (turf) => {
    setEditingTurf(turf);
    setTurfName(turf.name);
    setTurfSport(turf.sport);
    setTurfCity(turf.city);
    setTurfLoc(turf.location);
    setTurfAddress(turf.address || `${turf.location}, ${turf.city}`);
    setTurfType(turf.turfType || 'Outdoor');
    setPricePerHour(turf.pricePerHour);
    setOpeningTime(turf.openingTime || '06:00 AM');
    setClosingTime(turf.closingTime || '11:30 PM');
    setTurfDesc(turf.description || '');
    const existingImgs = Array.isArray(turf.images) && turf.images.length > 0
      ? turf.images
      : (turf.image ? [turf.image] : ['https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80']);
    setTurfImages(existingImgs);
    setManualImageUrl('');
    setFacilities(turf.facilities || ['Parking', 'Washroom']);
    setActiveSection('add-turf');
  };

  const handleStartAddTurf = () => {
    setEditingTurf(null);
    setTurfName('');
    setTurfSport('Box Cricket');
    setTurfCity('Mumbai');
    setTurfLoc('');
    setTurfAddress('');
    setTurfType('Outdoor');
    setPricePerHour(1400);
    setOpeningTime('06:00 AM');
    setClosingTime('11:30 PM');
    setTurfDesc('');
    setTurfImages(['https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80']);
    setManualImageUrl('');
    setFacilities(['Parking', 'Washroom', 'Flood Lights', 'Drinking Water']);
    setActiveSection('add-turf');
  };

  const handleSaveTurfSubmit = (e) => {
    e.preventDefault();
    const payload = {
      name: turfName,
      sport: turfSport,
      sportsAvailable: [turfSport],
      city: turfCity,
      location: turfLoc,
      address: turfAddress || `${turfLoc}, ${turfCity}`,
      turfType,
      pricePerHour: parseInt(pricePerHour),
      openingTime,
      closingTime,
      description: turfDesc,
      images: turfImages.length > 0 ? turfImages : ['https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80'],
      image: turfImages[0] || 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80',
      facilities,
      ownerId: 'owner-1',
      ownerName: currentUser?.name || 'Vikram Malhotra',
      status: 'Approved'
    };

    if (editingTurf) {
      updateTurf(editingTurf.id, payload);
      showToast(`Turf "${turfName}" updated successfully!`, 'success');
    } else {
      addTurf(payload);
      showToast(`Turf "${turfName}" created!`, 'success');
    }
    setActiveSection('turfs');
  };

  const handleDeleteTurf = () => {
    if (deleteTurfConfirm) {
      deleteTurf(deleteTurfConfirm.id);
      showToast(`Turf ${deleteTurfConfirm.name} deleted.`, 'success');
      setDeleteTurfConfirm(null);
    }
  };

  const handleFacilityToggle = (fac) => {
    setFacilities(prev => prev.includes(fac) ? prev.filter(f => f !== fac) : [...prev, fac]);
  };

  // Slot Management actions
  const currentSlots = getSlotsForTurfAndDate(selectedTurfId, selectedDate);

  const handleAddSlotSubmit = (e) => {
    e.preventDefault();
    const timeTrimmed = computedSlotTime.trim();
    if (!timeTrimmed) return;

    if (isPastDate(selectedDate)) {
      showToast('Cannot add slots for past dates. Please choose today or an upcoming date.', 'error');
      return;
    }

    if (isSlotBooked && isSlotBooked(selectedTurfId, selectedDate, timeTrimmed)) {
      showToast(`Cannot add/overwrite slot "${timeTrimmed}" because it is already booked by a customer.`, 'error');
      return;
    }

    const res = addCustomSlot(selectedTurfId, selectedDate, {
      time: timeTrimmed,
      price: parseInt(customSlotPrice),
      status: customSlotStatus
    });
    if (res && res.success === false) {
      showToast(res.message || 'Cannot add slot.', 'error');
      return;
    }
    setIsAddSlotModalOpen(false);
    setCustomSlotTime(PRESET_TIME_SLOTS[0]);
    setIsCustomTiming(false);
    showToast(`Slot "${timeTrimmed}" added!`, 'success');
  };

  const handleEditSlotSubmit = (e) => {
    e.preventDefault();
    if (isPastDate(selectedDate)) {
      showToast('Cannot edit slots for past dates.', 'error');
      setIsEditSlotModalOpen(false);
      return;
    }
    if (isSlotBooked && isSlotBooked(selectedTurfId, selectedDate, originalSlotTime)) {
      showToast(`Slot "${originalSlotTime}" is booked by a customer and cannot be edited.`, 'error');
      setIsEditSlotModalOpen(false);
      return;
    }
    const res = updateSlot(selectedTurfId, selectedDate, originalSlotTime, {
      time: computedSlotTime.trim(),
      price: parseInt(customSlotPrice),
      status: customSlotStatus
    });
    if (res && res.success === false) {
      showToast(res.message || 'Cannot edit booked slot.', 'error');
      setIsEditSlotModalOpen(false);
      return;
    }
    setIsEditSlotModalOpen(false);
    showToast('Slot updated!', 'success');
  };

  const handleDeleteSlot = (time) => {
    if (isSlotBooked && isSlotBooked(selectedTurfId, selectedDate, time)) {
      showToast(`Slot "${time}" is booked by a customer and cannot be deleted.`, 'error');
      return;
    }
    if (confirm(`Remove slot timing "${time}"?`)) {
      const res = deleteSlot(selectedTurfId, selectedDate, time);
      if (res && res.success === false) {
        showToast(res.message || 'Cannot delete booked slot.', 'error');
        return;
      }
      showToast(`Slot "${time}" deleted.`, 'success');
    }
  };

  return (
    <div className="owner-body">
      <div className="owner-layout">
        {/* Sidebar */}
        <aside className="owner-sidebar">
          <div className="owner-logo">
            <div className="logo-badge" style={{ width: '34px', height: '34px', fontSize: '1.1rem' }}>🏟️</div>
            <span>Turf <strong>Console</strong></span>
          </div>

          <div style={{ padding: '14px', marginBottom: '24px', background: 'rgba(255,255,255,0.06)', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '12px', border: '1px solid rgba(255,255,255,0.08)' }}>
            <img
              src={currentUser?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80'}
              alt={currentUser?.name}
              style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--secondary-color)', flexShrink: 0 }}
            />
            <div style={{ overflow: 'hidden' }}>
              <div style={{ color: '#ffffff', fontWeight: '800', fontSize: '0.92rem', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                {currentUser?.name || 'Vikram Malhotra'}
              </div>
              <span className="badge badge-success" style={{ fontSize: '0.68rem', padding: '2px 8px', marginTop: '2px' }}>VERIFIED OWNER</span>
            </div>
          </div>

          <ul className="owner-nav">
            <li className={`owner-nav-item ${activeSection === 'dashboard' ? 'active' : ''}`}>
              <button onClick={() => setActiveSection('dashboard')}>📊 Overview</button>
            </li>
            <li className={`owner-nav-item ${activeSection === 'turfs' ? 'active' : ''}`}>
              <button onClick={() => setActiveSection('turfs')}>🏟️ My Turfs ({myTurfs.length})</button>
            </li>
            <li className={`owner-nav-item ${activeSection === 'add-turf' ? 'active' : ''}`}>
              <button onClick={handleStartAddTurf}>➕ Add Arena</button>
            </li>
            <li className={`owner-nav-item ${activeSection === 'slots' ? 'active' : ''}`}>
              <button onClick={() => setActiveSection('slots')}>⏰ Slot Schedules</button>
            </li>
            <li className={`owner-nav-item ${activeSection === 'bookings' ? 'active' : ''}`}>
              <button onClick={() => setActiveSection('bookings')}>🎟️ Customer Bookings</button>
            </li>
            <li className={`owner-nav-item ${activeSection === 'earnings' ? 'active' : ''}`}>
              <button onClick={() => setActiveSection('earnings')}>💰 Earnings & Payouts</button>
            </li>
            <li className="owner-nav-item">
              <Link to="/venues" target="_blank">⚽ Live Public Site ↗</Link>
            </li>
          </ul>

          <div className="sidebar-footer" style={{ marginTop: 'auto', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="btn btn-outline-dark"
              style={{
                width: '100%',
                color: '#FFFFFF',
                borderColor: 'rgba(255,255,255,0.2)',
                whiteSpace: 'nowrap',
                fontSize: '0.86rem',
                padding: '10px 12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <span>🚪</span>
              <span>Log Out Owner</span>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="owner-main">
          {/* 1. Dashboard Overview */}
          {activeSection === 'dashboard' && (
            <div>
              <div className="owner-header">
                <div>
                  <h1 style={{ fontSize: '1.8rem', fontWeight: '900' }}>🏟️ Turf Owner Console</h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                    Manage turf arenas, configure slot timings & pricing, and audit reservations
                  </p>
                </div>
                <div className="no-print" style={{ display: 'flex', gap: '10px' }}>
                  <span className="badge badge-success">● Live Accepting Bookings</span>
                  <Link to="/venues" target="_blank" className="btn btn-outline-dark btn-sm">Public View ↗</Link>
                </div>
              </div>

              {/* Stats */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#E0F2FE', color: '#0284C7' }}>🏟️</div>
                  <div className="stat-info">
                    <h4>Managed Turfs</h4>
                    <div className="value">{myTurfs.length} Arenas</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>🎟️</div>
                  <div className="stat-info">
                    <h4>Upcoming Bookings</h4>
                    <div className="value">{myBookings.filter(b => b.status === 'Confirmed').length || 18} Slots</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>💰</div>
                  <div className="stat-info">
                    <h4>Monthly Revenue</h4>
                    <div className="value">₹{stats.monthlyRevenue.toLocaleString()}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#F3E8FF', color: '#8B5CF6' }}>⭐</div>
                  <div className="stat-info">
                    <h4>Average Rating</h4>
                    <div className="value">4.9 / 5.0</div>
                  </div>
                </div>
              </div>

              {/* Interactive Performance Charts */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '20px', marginBottom: '24px' }}>
                <AreaGrowthChart
                  data={[
                    { label: 'May', value: 18000 },
                    { label: 'Jun', value: 24500 },
                    { label: 'Jul', value: 31000 },
                    { label: 'Aug', value: 39500 },
                    { label: 'Sep', value: 48000 },
                    { label: 'Oct', value: 64200 }
                  ]}
                  title="6-Month Turf Revenue Trajectory"
                  subtitle="Booking revenue growth across your registered properties"
                  strokeColor="#10B981"
                />
                <WeeklyBarChart
                  data={[
                    { label: 'Mon', value: 3400, secondary: 2 },
                    { label: 'Tue', value: 4800, secondary: 3 },
                    { label: 'Wed', value: 2900, secondary: 2 },
                    { label: 'Thu', value: 5400, secondary: 4 },
                    { label: 'Fri', value: 7800, secondary: 5 },
                    { label: 'Sat', value: 11200, secondary: 8 },
                    { label: 'Sun', value: 9600, secondary: 7 }
                  ]}
                  title="Weekly Slot Utilization & Revenue"
                  subtitle="Match earnings and reserved slots across the week"
                />
              </div>
              {/* Quick Actions */}
              <div style={{ display: 'flex', gap: '12px', marginBottom: '28px', flexWrap: 'wrap' }}>
                <button onClick={handleStartAddTurf} className="btn btn-primary">+ Add New Turf Arena</button>
                <button onClick={() => setActiveSection('slots')} className="btn btn-emerald">⏰ Manage Slot Timings</button>
                <button onClick={() => setActiveSection('bookings')} className="btn btn-outline-dark">🎟️ View All Reservations</button>
              </div>

              {/* My Turfs Quick Table */}
              <div className="table-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '800' }}>Active Turf Arenas</h3>
                  <button onClick={() => setActiveSection('turfs')} className="btn btn-outline-dark btn-sm">View All ➔</button>
                </div>
                <div className="table-responsive">
                  <table className="owner-table">
                    <thead>
                      <tr>
                        <th>Turf Arena</th>
                        <th>Sport</th>
                        <th>Location</th>
                        <th>Price/Hr</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myTurfs.map(t => (
                        <tr key={t.id}>
                          <td>
                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', minWidth: '180px' }}>
                              <img
                                src={t.images?.[0] || t.image || 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=200&auto=format&fit=crop&q=80'}
                                alt={t.name}
                                style={{ width: '45px', height: '35px', borderRadius: '6px', objectFit: 'cover', flexShrink: 0 }}
                              />
                              <strong style={{ lineHeight: 1.3 }}>{t.name}</strong>
                            </div>
                          </td>
                          <td><span className="badge badge-primary">{t.sport}</span></td>
                          <td style={{ whiteSpace: 'nowrap' }}>{t.location}, {t.city}</td>
                          <td style={{ whiteSpace: 'nowrap' }}><strong>₹{t.pricePerHour}</strong></td>
                          <td><span className="badge badge-success">{t.status}</span></td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <button onClick={() => { setSelectedTurfId(t.id); setActiveSection('slots'); }} className="btn btn-emerald btn-sm">
                              Slots
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 2. My Turfs (CRUD) */}
          {activeSection === 'turfs' && (
            <div>
              <div className="owner-header">
                <div>
                  <h1 style={{ fontSize: '1.8rem', fontWeight: '900' }}>🏟️ My Registered Turfs ({myTurfs.length})</h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                    Create, edit details, adjust hourly rates, and schedule slots
                  </p>
                </div>
                <button onClick={handleStartAddTurf} className="btn btn-primary">+ Add New Turf</button>
              </div>

              <div className="table-card">
                <div className="table-responsive">
                  <table className="owner-table">
                    <thead>
                      <tr>
                        <th>Image</th>
                        <th>Turf Name</th>
                        <th>Sport</th>
                        <th>Location</th>
                        <th>Rate/Hr</th>
                        <th>Total Slots</th>
                        <th>Status</th>
                        <th>Actions (CRUD)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myTurfs.map(t => (
                        <tr key={t.id}>
                          <td>
                            <img
                              src={t.images?.[0] || t.image || 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=200&auto=format&fit=crop&q=80'}
                              alt={t.name}
                              style={{ width: '60px', height: '45px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                            />
                          </td>
                          <td style={{ minWidth: '170px' }}>
                            <strong style={{ display: 'block', lineHeight: 1.3 }}>{t.name}</strong>
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{t.turfType} Turf</span>
                          </td>
                          <td><span className="badge badge-primary">🏆 {t.sport}</span></td>
                          <td style={{ whiteSpace: 'nowrap' }}>{t.location}, {t.city}</td>
                          <td style={{ whiteSpace: 'nowrap' }}><strong>₹{t.pricePerHour}</strong> / hr</td>
                          <td style={{ whiteSpace: 'nowrap' }}>⚡ {t.slotTimings ? t.slotTimings.length : 7} Slots</td>
                          <td><span className="badge badge-success">{t.status}</span></td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'nowrap', whiteSpace: 'nowrap', alignItems: 'center' }}>
                              <Link to={`/venues/${t.id}`} target="_blank" className="btn btn-outline-dark btn-sm">View</Link>
                              <button onClick={() => handleStartEditTurf(t)} className="btn btn-primary btn-sm">Edit</button>
                              <button onClick={() => { setSelectedTurfId(t.id); setActiveSection('slots'); }} className="btn btn-emerald btn-sm">Slots</button>
                              <button onClick={() => setDeleteTurfConfirm(t)} className="btn btn-danger btn-sm">Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. Add / Edit Turf Form */}
          {activeSection === 'add-turf' && (
            <div>
              <div className="owner-header">
                <div>
                  <h1 style={{ fontSize: '1.8rem', fontWeight: '900' }}>
                    {editingTurf ? `✏️ Edit Turf: ${editingTurf.name}` : '🏟️ Register New Turf Arena'}
                  </h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                    Configure venue specs, playing amenities, and pricing
                  </p>
                </div>
                <button onClick={() => setActiveSection('turfs')} className="btn btn-outline-dark">Cancel</button>
              </div>

              <div className="summary-card" style={{ maxWidth: '900px' }}>
                <form onSubmit={handleSaveTurfSubmit}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '18px', marginBottom: '16px' }}>
                    <div className="form-group">
                      <label>Turf Name *</label>
                      <input
                        type="text"
                        className="form-input"
                        value={turfName}
                        onChange={(e) => setTurfName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Primary Sport *</label>
                      <select className="form-select" value={turfSport} onChange={(e) => setTurfSport(e.target.value)}>
                        {sports.map(s => <option key={s.id} value={s.name}>{s.icon} {s.name}</option>)}
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: '16px', marginBottom: '16px' }}>
                    <div className="form-group">
                      <label>City *</label>
                      <select className="form-select" value={turfCity} onChange={(e) => setTurfCity(e.target.value)}>
                        <optgroup label="Popular Metros">
                          {POPULAR_METROS.map(c => <option key={c} value={c}>{c}</option>)}
                        </optgroup>
                        <optgroup label="All Indian Cities (A-Z)">
                          {ALL_INDIAN_CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </optgroup>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Area / Locality *</label>
                      <input
                        type="text"
                        className="form-input"
                        value={turfLoc}
                        onChange={(e) => setTurfLoc(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Format</label>
                      <select className="form-select" value={turfType} onChange={(e) => setTurfType(e.target.value)}>
                        <option value="Outdoor">Outdoor</option>
                        <option value="Indoor">Indoor</option>
                        <option value="Covered Box">Covered Box</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: '16px' }}>
                    <label>Full Address</label>
                    <input
                      type="text"
                      className="form-input"
                      value={turfAddress}
                      onChange={(e) => setTurfAddress(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: '16px', marginBottom: '16px' }}>
                    <div className="form-group">
                      <label>Price Per Hour (₹) *</label>
                      <input
                        type="number"
                        className="form-input"
                        value={pricePerHour}
                        onChange={(e) => setPricePerHour(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Opening Time</label>
                      <input
                        type="text"
                        className="form-input"
                        value={openingTime}
                        onChange={(e) => setOpeningTime(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label>Closing Time</label>
                      <input
                        type="text"
                        className="form-input"
                        value={closingTime}
                        onChange={(e) => setClosingTime(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Multiple Image Upload & Gallery Management */}
                  <div className="form-group" style={{ marginBottom: '22px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <label style={{ fontWeight: '800', color: 'var(--text-dark)', fontSize: '0.92rem', margin: 0 }}>
                        📸 Arena Photos & Gallery ({turfImages.length} {turfImages.length === 1 ? 'photo' : 'photos'}) *
                      </label>
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        ★ First photo is your Main Cover
                      </span>
                    </div>

                    {/* Hidden Multi-file input */}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      style={{ display: 'none' }}
                      onChange={handleMultipleImageUpload}
                    />

                    {/* Drag & Drop / Click Upload Box */}
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        border: '2px dashed #3B82F6',
                        background: isUploadingImages ? '#EFF6FF' : 'rgba(59, 130, 246, 0.04)',
                        borderRadius: '14px',
                        padding: '24px 20px',
                        textAlign: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        marginBottom: '16px'
                      }}
                    >
                      <div style={{ fontSize: '2.2rem', marginBottom: '6px' }}>
                        {isUploadingImages ? '⏳' : '📁'}
                      </div>
                      <div style={{ fontWeight: '800', color: '#1D4ED8', fontSize: '1rem', marginBottom: '4px' }}>
                        {isUploadingImages ? 'Compressing & uploading photos...' : 'Click to Upload Multiple Photos'}
                      </div>
                      <div style={{ color: '#64748B', fontSize: '0.82rem' }}>
                        Select one or more images from your computer or phone (JPG, PNG, WEBP)
                      </div>
                    </div>

                    {/* Uploaded Photos Grid Preview */}
                    {turfImages.length > 0 && (
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                        gap: '12px',
                        marginBottom: '14px'
                      }}>
                        {turfImages.map((img, idx) => (
                          <div
                            key={idx}
                            style={{
                              position: 'relative',
                              borderRadius: '12px',
                              overflow: 'hidden',
                              border: idx === 0 ? '2.5px solid #10B981' : '1.5px solid #CBD5E1',
                              background: '#F8FAFC',
                              boxShadow: '0 2px 6px rgba(0,0,0,0.06)'
                            }}
                          >
                            <img
                              src={img}
                              alt={`Turf Preview ${idx + 1}`}
                              style={{ width: '100%', height: '95px', objectFit: 'cover', display: 'block' }}
                            />
                            {idx === 0 && (
                              <span style={{
                                position: 'absolute',
                                top: '6px',
                                left: '6px',
                                background: '#10B981',
                                color: '#FFFFFF',
                                fontSize: '0.65rem',
                                fontWeight: '800',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
                              }}>
                                ★ COVER
                              </span>
                            )}
                            <div style={{
                              padding: '6px',
                              background: '#FFFFFF',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '4px'
                            }}>
                              {idx !== 0 ? (
                                <button
                                  type="button"
                                  onClick={() => handleSetCoverPhoto(idx)}
                                  className="btn btn-outline-dark btn-sm"
                                  style={{ fontSize: '0.68rem', padding: '2px 6px', flex: 1 }}
                                  title="Make this the primary cover photo"
                                >
                                  Make Cover
                                </button>
                              ) : (
                                <span style={{ fontSize: '0.68rem', fontWeight: '800', color: '#10B981', flex: 1 }}>Main</span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRemoveTurfImage(idx)}
                                style={{
                                  background: '#FEE2E2',
                                  color: '#DC2626',
                                  border: 'none',
                                  borderRadius: '6px',
                                  width: '24px',
                                  height: '24px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  fontSize: '0.78rem',
                                  fontWeight: '800'
                                }}
                                title="Remove photo"
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Optional URL Adder for owners with external image links */}
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <input
                        type="url"
                        className="form-input"
                        placeholder="Or paste an image web URL (e.g. https://...)"
                        value={manualImageUrl}
                        onChange={(e) => setManualImageUrl(e.target.value)}
                        style={{ fontSize: '0.86rem' }}
                      />
                      <button
                        type="button"
                        onClick={handleAddManualUrl}
                        className="btn btn-outline-dark btn-sm"
                        style={{ whiteSpace: 'nowrap', padding: '10px 16px', fontWeight: '700' }}
                      >
                        + Add URL
                      </button>
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: '18px' }}>
                    <label>Description</label>
                    <textarea
                      className="form-textarea"
                      rows="3"
                      value={turfDesc}
                      onChange={(e) => setTurfDesc(e.target.value)}
                    ></textarea>
                  </div>

                  <div className="form-group" style={{ marginBottom: '24px' }}>
                    <label style={{ marginBottom: '8px' }}>Available Amenities</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 125px), 1fr))', gap: '10px' }}>
                      {['Parking', 'Washroom', 'Changing Room', 'Drinking Water', 'Flood Lights', 'Seating', 'Equipment Rental'].map(fac => (
                        <label key={fac} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={facilities.includes(fac)}
                            onChange={() => handleFacilityToggle(fac)}
                          />
                          {fac}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button type="submit" className="btn btn-emerald btn-lg" style={{ flex: 1 }}>
                      {editingTurf ? 'Save Changes ⚡' : 'Create Turf Arena ⚡'}
                    </button>
                    <button type="button" onClick={() => setActiveSection('turfs')} className="btn btn-outline-dark btn-lg">
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* 4. Slot Schedules Matrix (CRUD) */}
          {activeSection === 'slots' && (
            <div>
              <div className="owner-header">
                <div>
                  <h1 style={{ fontSize: '1.8rem', fontWeight: '900' }}>⏰ Slot Management & Availability Matrix</h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                    Create custom slots, edit slot prices, and block dates for maintenance
                  </p>
                </div>
              </div>

              {/* Filter Row */}
              <div className="search-card" style={{ marginBottom: '28px' }}>
                <div className="owner-slot-filter-grid">
                  <div className="form-group">
                    <label>Select Turf Arena</label>
                    <select
                      className="form-select"
                      value={selectedTurfId}
                      onChange={(e) => setSelectedTurfId(e.target.value)}
                    >
                      {myTurfs.map(t => <option key={t.id} value={t.id}>{t.name} ({t.sport})</option>)}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Select Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={selectedDate}
                      min={getLocalDateString()}
                      onChange={(e) => {
                        const val = e.target.value;
                        const today = getLocalDateString();
                        if (val && val < today) {
                          showToast('Past dates cannot be selected. Resetting to today.', 'warning');
                          setSelectedDate(today);
                        } else {
                          setSelectedDate(val || today);
                        }
                      }}
                    />
                  </div>

                  <button
                    onClick={() => {
                      setStartHour(11);
                      setStartMin('00');
                      setStartPeriod('PM');
                      setEndHour(12);
                      setEndMin('00');
                      setEndPeriod('AM');
                      setCustomSlotPrice(1200);
                      setCustomSlotStatus('Available');
                      setIsAddSlotModalOpen(true);
                    }}
                    className="btn btn-primary"
                    style={{ height: '48px', padding: '0 22px', whiteSpace: 'nowrap' }}
                  >
                    + Add Custom Slot
                  </button>
                </div>
              </div>

              {/* Slot Grid */}
              <div className="table-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: '800', margin: 0 }}>
                      Slot Schedule ({currentSlots.length} Timings)
                    </h3>
                    <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#10B981', display: 'inline-block', marginTop: '3px' }}>
                      ● {currentSlots.filter(s => s.status === 'Available' && !isPastSlot(selectedDate, s.time)).length} Available Now
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-dark)', cursor: 'pointer', background: '#F8FAFC', padding: '6px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}>
                      <input
                        type="checkbox"
                        checked={hidePastSlots}
                        onChange={(e) => setHidePastSlots(e.target.checked)}
                      />
                      Hide Expired Slots
                    </label>

                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <span className="badge badge-success">● Available</span>
                      <span className="badge badge-danger">● Booked</span>
                      <span className="badge badge-dark">● Blocked</span>
                      <span className="badge" style={{ background: '#F1F5F9', color: '#64748B', border: '1px solid #CBD5E1' }}>● Time Passed</span>
                    </div>
                  </div>
                </div>

                <div className="slots-scroll-container" style={{ overflowY: 'visible', paddingRight: '2px' }}>
                  <div className="owner-slot-cards-grid">
                    {(hidePastSlots ? currentSlots.filter(s => !isPastSlot(selectedDate, s.time)) : currentSlots).map((slot, idx) => {
                      const isBooked = slot.status === 'Booked' || (isSlotBooked && isSlotBooked(selectedTurfId, selectedDate, slot.time));
                      const isPast = isPastSlot(selectedDate, slot.time);
                      const isExpired = isPast && !isBooked;

                      return (
                        <div
                          key={slot.id || idx}
                          style={{
                            background: isBooked ? '#FEF2F2' : (isExpired ? '#F8FAFC' : 'var(--bg-color)'),
                            border: `1.5px solid ${isBooked ? '#F87171' : (isExpired ? '#E2E8F0' : (slot.status === 'Available' ? '#A7F3D0' : '#CBD5E1'))}`,
                            padding: '16px',
                            borderRadius: '12px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            opacity: isExpired ? 0.72 : 1,
                            transition: 'all 0.2s ease'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: '0.94rem', color: isExpired ? '#94A3B8' : 'var(--text-dark)', whiteSpace: 'nowrap' }}>
                              ⏰ {slot.time}
                            </strong>
                            {isBooked ? (
                              <span className="badge badge-danger">
                                ● {isPast ? 'PAST BOOKED' : 'BOOKED'}
                              </span>
                            ) : isExpired ? (
                              <span
                                className="badge"
                                style={{
                                  background: '#F1F5F9',
                                  color: '#64748B',
                                  border: '1px solid #CBD5E1',
                                  fontWeight: '700'
                                }}
                                title="This time slot has already passed today and cannot be booked."
                              >
                                ● TIME PASSED
                              </span>
                            ) : (
                              <span className={`badge ${slot.status === 'Available' ? 'badge-success' : 'badge-dark'}`}>
                                ● {slot.status.toUpperCase()}
                              </span>
                            )}
                          </div>

                          {isBooked ? (
                            <div style={{ fontSize: '0.78rem', color: '#DC2626', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '600' }}>
                              🔒 Reserved by Player {slot.bookedBy ? `(${slot.bookedBy})` : ''} • {isPast ? 'Match Completed' : 'Non-Editable'}
                            </div>
                          ) : isExpired ? (
                            <div style={{ fontSize: '0.76rem', color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '600' }}>
                              ⏰ Time Expired • Cannot be booked by players
                            </div>
                          ) : null}

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '6px', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.96rem', fontWeight: '800', whiteSpace: 'nowrap', color: isBooked ? '#991B1B' : (isExpired ? '#94A3B8' : 'var(--primary-color)') }}>
                              ₹{slot.price} / hr
                            </span>

                            {isBooked ? (
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <span
                                  className="badge badge-dark"
                                  style={{ fontSize: '0.75rem', padding: '4px 8px', background: '#E2E8F0', color: '#64748B' }}
                                  title="This slot is reserved by a customer and locked. It cannot be modified or deleted by the owner."
                                >
                                  🔒 Locked
                                </span>
                              </div>
                            ) : isExpired ? (
                              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                <span
                                  className="badge"
                                  style={{ fontSize: '0.75rem', padding: '4px 8px', background: '#E2E8F0', color: '#64748B', fontWeight: '700' }}
                                  title="This time has passed and cannot be sold or reserved."
                                >
                                  ⏰ Expired
                                </span>
                                <button
                                  onClick={() => handleDeleteSlot(slot.time)}
                                  className="btn btn-danger btn-sm"
                                  title="Delete Expired Slot"
                                  style={{ padding: '4px 8px' }}
                                >
                                  ✕
                                </button>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <button
                                  onClick={() => {
                                    setOriginalSlotTime(slot.time);
                                    const parsed = parseSlotString(slot.time);
                                    setStartHour(parsed.startHour);
                                    setStartMin(parsed.startMin);
                                    setStartPeriod(parsed.startPeriod);
                                    setEndHour(parsed.endHour);
                                    setEndMin(parsed.endMin);
                                    setEndPeriod(parsed.endPeriod);
                                    setCustomSlotPrice(slot.price);
                                    setCustomSlotStatus(slot.status);
                                    setIsEditSlotModalOpen(true);
                                  }}
                                  className="btn btn-outline-dark btn-sm"
                                  title="Edit Slot Timing or Price"
                                >
                                  Edit
                                </button>
                                {slot.status === 'Available' ? (
                                  <button
                                    onClick={() => {
                                      updateSlotState(selectedTurfId, selectedDate, slot.time, 'Blocked');
                                      showToast(`Slot "${slot.time}" blocked.`, 'info');
                                    }}
                                    className="btn btn-warning btn-sm"
                                    title="Block Slot for maintenance"
                                  >
                                    Block
                                  </button>
                                ) : (slot.status === 'Blocked' ? (
                                  <button
                                    onClick={() => {
                                      updateSlotState(selectedTurfId, selectedDate, slot.time, 'Available');
                                      showToast(`Slot "${slot.time}" unblocked.`, 'success');
                                    }}
                                    className="btn btn-emerald btn-sm"
                                    title="Unblock Slot"
                                  >
                                    Unblock
                                  </button>
                                ) : null)}
                                <button
                                  onClick={() => handleDeleteSlot(slot.time)}
                                  className="btn btn-danger btn-sm"
                                  title="Delete Slot"
                                >
                                  ✕
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 5. Customer Bookings */}
          {activeSection === 'bookings' && (
            <div>
              <div className="owner-header">
                <div>
                  <h1 style={{ fontSize: '1.8rem', fontWeight: '900' }}>🎟️ Turf Reservations Log ({myBookings.length})</h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                    Track incoming match reservations and verify player tickets
                  </p>
                </div>
              </div>

              <div className="table-card">
                <div className="table-responsive">
                  <table className="owner-table">
                    <thead>
                      <tr>
                        <th>Booking ID</th>
                        <th>Player Customer</th>
                        <th>Turf Arena</th>
                        <th>Date & Slot</th>
                        <th>Players</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myBookings.map(b => (
                        <tr key={b.id || b.bookingId}>
                          <td><strong style={{ color: 'var(--primary-color)' }}>{b.bookingId}</strong></td>
                          <td>👤 <strong>{b.userName}</strong><br /><span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{b.userPhone || ''}</span></td>
                          <td><strong>{b.turfName}</strong><br /><span style={{ fontSize: '0.78rem', color: 'var(--primary-color)' }}>🏆 {b.sport}</span></td>
                          <td>📅 {b.date}<br />⏰ <strong>{b.timeSlot}</strong></td>
                          <td>{b.playersCount || 6}</td>
                          <td><strong style={{ color: '#059669' }}>₹{b.totalAmount}</strong></td>
                          <td><span className={`badge ${b.status === 'Confirmed' ? 'badge-success' : (b.status === 'Completed' ? 'badge-primary' : 'badge-danger')}`}>{b.status}</span></td>
                          <td>
                            <button
                              onClick={() => setReceiptBooking(b)}
                              className="btn btn-outline-dark btn-sm"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '6px 14px',
                                borderRadius: '8px',
                                fontWeight: '700',
                                fontSize: '0.82rem'
                              }}
                            >
                              <span>🧾</span> Receipt
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 6. Earnings */}
          {activeSection === 'earnings' && (
            <div>
              <div className="owner-header">
                <div>
                  <h1 style={{ fontSize: '1.8rem', fontWeight: '900' }}>💰 Earnings & Financial Reports</h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                    Track gross receipts, commission breakdown, and bank payouts
                  </p>
                </div>
                <button onClick={() => showToast('Financial settlement report dispatched to email! ✉️', 'success')} className="btn btn-outline-dark">
                  Export Report 📄
                </button>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>📅</div>
                  <div className="stat-info">
                    <h4>Today's Earnings</h4>
                    <div className="value">₹3,400</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#E0F2FE', color: '#0284C7' }}>📈</div>
                  <div className="stat-info">
                    <h4>This Week</h4>
                    <div className="value">₹24,800</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>💰</div>
                  <div className="stat-info">
                    <h4>This Month</h4>
                    <div className="value">₹{stats.monthlyRevenue.toLocaleString()}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: '#F3E8FF', color: '#8B5CF6' }}>🏦</div>
                  <div className="stat-info">
                    <h4>Lifetime Payouts</h4>
                    <div className="value">₹4,28,000</div>
                  </div>
                </div>
              </div>

              {/* Row 1: Weekly Revenue Velocity & Sport Distribution */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '20px', marginTop: '24px', marginBottom: '24px' }}>
                <WeeklyBarChart
                  data={[
                    { label: 'Mon', value: 3400, secondary: 2 },
                    { label: 'Tue', value: 4800, secondary: 3 },
                    { label: 'Wed', value: 2900, secondary: 2 },
                    { label: 'Thu', value: 5400, secondary: 4 },
                    { label: 'Fri', value: 7800, secondary: 5 },
                    { label: 'Sat', value: 11200, secondary: 8 },
                    { label: 'Sun', value: 9600, secondary: 7 }
                  ]}
                  title="Daily Earnings & Match Velocity"
                  subtitle="Real-time match receipts and slot volume over the past 7 days"
                  barColor="#10B981"
                  highlightColor="#059669"
                />
                <DonutDistributionChart
                  data={[
                    { label: 'Box Cricket', value: 62, color: '#2563EB' },
                    { label: 'Football', value: 26, color: '#10B981' },
                    { label: 'Badminton', value: 12, color: '#F59E0B' }
                  ]}
                  title="Revenue Share by Sport Discipline"
                  subtitle="Percentage contribution of each sport format to your gross payout"
                  centerLabel="Dominant Sport"
                  centerValue="Cricket"
                />
              </div>

              {/* Row 2: Peak Time Shift Utilization & Settlement Details */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '20px', marginBottom: '24px' }}>
                <PeakOccupancyBar
                  data={[
                    { label: 'Morning Shifts (06:00 AM - 11:00 AM)', percent: 74, color: '#3B82F6', bookings: '12 slots booked' },
                    { label: 'Afternoon Shifts (12:00 PM - 04:00 PM)', percent: 42, color: '#F59E0B', bookings: '6 slots booked' },
                    { label: 'Prime Evening (05:00 PM - 09:00 PM)', percent: 96, color: '#10B981', bookings: '19 slots booked (Peak)' },
                    { label: 'Late Night Box (09:00 PM - 12:00 AM)', percent: 88, color: '#8B5CF6', bookings: '15 slots booked' }
                  ]}
                  title="Ground Utilization by Time Shift"
                  subtitle="Shift-wise booking rate and peak utilization metrics"
                />

                {/* Bank Account & Payout Settlement Card */}
                <div className="table-card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-dark)', margin: 0 }}>
                        🏦 Verified Bank Settlement Info
                      </h3>
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '3px 0 0 0' }}>
                        Automated weekly NEFT / IMPS disbursement account
                      </p>
                    </div>
                    <span className="badge badge-success" style={{ fontSize: '0.74rem' }}>● VERIFIED</span>
                  </div>

                  <div style={{ background: '#F8FAFC', borderRadius: '12px', padding: '16px', border: '1.5px solid #E2E8F0', marginBottom: '16px', flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Bank Name</span>
                      <strong style={{ fontSize: '0.9rem', color: 'var(--text-dark)' }}>HDFC Bank Ltd.</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Account Number</span>
                      <strong style={{ fontSize: '0.9rem', color: 'var(--text-dark)' }}>•••• •••• 8492</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>IFSC Code</span>
                      <strong style={{ fontSize: '0.9rem', color: 'var(--text-dark)' }}>HDFC0001245</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px dashed #CBD5E1' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Next Settlement Date</span>
                      <strong style={{ fontSize: '0.9rem', color: '#10B981' }}>Every Monday (Auto-disbursed)</strong>
                    </div>
                  </div>

                  <button
                    onClick={() => showToast('Bank details modification request sent to admin! 🏦', 'info')}
                    className="btn btn-outline-dark btn-sm"
                    style={{ width: '100%' }}
                  >
                    Request Account Change ⚙️
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Add Slot Modal */}
      <Modal
        isOpen={isAddSlotModalOpen}
        onClose={() => setIsAddSlotModalOpen(false)}
        title="Add Custom Time Slot"
      >
        <form onSubmit={handleAddSlotSubmit}>
          {/* 1. Slot Timing with Number Up/Down and AM/PM Stepper */}
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontWeight: '800' }}>
              <span>Slot Timing *</span>
              <span style={{ fontSize: '0.74rem', color: '#10B981', fontWeight: '700' }}>
                ▲ ▼ Adjust Hours, Mins & AM/PM
              </span>
            </label>

            {/* Stepper Units for Start & End Time */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
              <TimeStepperUnit
                label="Start Time"
                hour={startHour}
                setHour={setStartHour}
                min={startMin}
                setMin={setStartMin}
                period={startPeriod}
                setPeriod={setStartPeriod}
              />
              <TimeStepperUnit
                label="End Time"
                hour={endHour}
                setHour={setEndHour}
                min={endMin}
                setMin={setEndMin}
                period={endPeriod}
                setPeriod={setEndPeriod}
              />
            </div>

            {/* Live Timing Preview Banner */}
            <div style={{ background: '#ECFDF5', border: '1.5px solid #A7F3D0', padding: '10px 14px', borderRadius: '10px', marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.82rem', color: '#065F46', fontWeight: 600 }}>Active Timing:</span>
              <strong style={{ fontSize: '1.05rem', color: '#047857', letterSpacing: '0.3px' }}>
                ⏰ {String(startHour).padStart(2, '0')}:{startMin} {startPeriod} - {String(endHour).padStart(2, '0')}:{endMin} {endPeriod}
              </strong>
            </div>
          </div>

          {/* 2. Slot Price with Number Up/Down and Quick Chips */}
          <div className="form-group" style={{ marginBottom: '18px' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontWeight: '800' }}>
              <span>Slot Price (₹) *</span>
              <span style={{ fontSize: '0.74rem', color: '#3B82F6', fontWeight: '700' }}>
                [-] [+] Adjust Price by ₹100
              </span>
            </label>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-outline-dark"
                onClick={() => setCustomSlotPrice(prev => Math.max(100, Number(prev) - 100))}
                style={{ width: '46px', height: '46px', fontSize: '1.3rem', fontWeight: '900', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '10px' }}
                title="Decrease ₹100"
              >
                -
              </button>

              <div style={{ position: 'relative', flex: 1 }}>
                <span style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', fontWeight: '800', color: 'var(--text-muted)', fontSize: '1.1rem' }}>₹</span>
                <input
                  type="number"
                  className="form-input"
                  style={{ paddingLeft: '34px', textAlign: 'center', fontSize: '1.15rem', fontWeight: '800' }}
                  value={customSlotPrice}
                  step="50"
                  min="100"
                  onChange={(e) => setCustomSlotPrice(Math.max(0, parseInt(e.target.value) || 0))}
                  required
                />
              </div>

              <button
                type="button"
                className="btn btn-outline-dark"
                onClick={() => setCustomSlotPrice(prev => Number(prev) + 100)}
                style={{ width: '46px', height: '46px', fontSize: '1.3rem', fontWeight: '900', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '10px' }}
                title="Increase ₹100"
              >
                +
              </button>
            </div>

            {/* Quick Price Increment Chips */}
            <div style={{ display: 'flex', gap: '6px', marginTop: '10px', flexWrap: 'wrap' }}>
              {[800, 1000, 1200, 1400, 1600, 2000].map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setCustomSlotPrice(p)}
                  style={{
                    padding: '5px 10px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    borderRadius: '8px',
                    border: customSlotPrice === p ? '1.5px solid var(--primary-color)' : '1px solid #CBD5E1',
                    background: customSlotPrice === p ? '#EFF6FF' : '#F8FAFC',
                    color: customSlotPrice === p ? 'var(--primary-color)' : '#475569',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  ₹{p}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700' }}>Initial Status</label>
            <select
              className="form-select"
              value={customSlotStatus}
              onChange={(e) => setCustomSlotStatus(e.target.value)}
            >
              <option value="Available">Available</option>
              <option value="Blocked">Blocked / Maintenance</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setIsAddSlotModalOpen(false)} className="btn btn-outline-dark">Cancel</button>
            <button type="submit" className="btn btn-primary">Add Slot</button>
          </div>
        </form>
      </Modal>

      {/* Edit Slot Modal */}
      <Modal
        isOpen={isEditSlotModalOpen}
        onClose={() => setIsEditSlotModalOpen(false)}
        title="Edit Slot Timing"
      >
        <form onSubmit={handleEditSlotSubmit}>
          {/* 1. Slot Timing with Number Up/Down and AM/PM Stepper */}
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontWeight: '800' }}>
              <span>Slot Timing *</span>
              <span style={{ fontSize: '0.74rem', color: '#10B981', fontWeight: '700' }}>
                ▲ ▼ Adjust Hours, Mins & AM/PM
              </span>
            </label>

            {/* Stepper Units for Start & End Time */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
              <TimeStepperUnit
                label="Start Time"
                hour={startHour}
                setHour={setStartHour}
                min={startMin}
                setMin={setStartMin}
                period={startPeriod}
                setPeriod={setStartPeriod}
              />
              <TimeStepperUnit
                label="End Time"
                hour={endHour}
                setHour={setEndHour}
                min={endMin}
                setMin={setEndMin}
                period={endPeriod}
                setPeriod={setEndPeriod}
              />
            </div>

            {/* Live Timing Preview Banner */}
            <div style={{ background: '#ECFDF5', border: '1.5px solid #A7F3D0', padding: '10px 14px', borderRadius: '10px', marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.82rem', color: '#065F46', fontWeight: 600 }}>Active Timing:</span>
              <strong style={{ fontSize: '1.05rem', color: '#047857', letterSpacing: '0.3px' }}>
                ⏰ {String(startHour).padStart(2, '0')}:{startMin} {startPeriod} - {String(endHour).padStart(2, '0')}:{endMin} {endPeriod}
              </strong>
            </div>
          </div>

          {/* 2. Slot Price with Number Up/Down and Quick Chips */}
          <div className="form-group" style={{ marginBottom: '18px' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontWeight: '800' }}>
              <span>Slot Price (₹) *</span>
              <span style={{ fontSize: '0.74rem', color: '#3B82F6', fontWeight: '700' }}>
                [-] [+] Adjust Price by ₹100
              </span>
            </label>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-outline-dark"
                onClick={() => setCustomSlotPrice(prev => Math.max(100, Number(prev) - 100))}
                style={{ width: '46px', height: '46px', fontSize: '1.3rem', fontWeight: '900', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '10px' }}
                title="Decrease ₹100"
              >
                -
              </button>

              <div style={{ position: 'relative', flex: 1 }}>
                <span style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', fontWeight: '800', color: 'var(--text-muted)', fontSize: '1.1rem' }}>₹</span>
                <input
                  type="number"
                  className="form-input"
                  style={{ paddingLeft: '34px', textAlign: 'center', fontSize: '1.15rem', fontWeight: '800' }}
                  value={customSlotPrice}
                  step="50"
                  min="100"
                  onChange={(e) => setCustomSlotPrice(Math.max(0, parseInt(e.target.value) || 0))}
                  required
                />
              </div>

              <button
                type="button"
                className="btn btn-outline-dark"
                onClick={() => setCustomSlotPrice(prev => Number(prev) + 100)}
                style={{ width: '46px', height: '46px', fontSize: '1.3rem', fontWeight: '900', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '10px' }}
                title="Increase ₹100"
              >
                +
              </button>
            </div>

            {/* Quick Price Increment Chips */}
            <div style={{ display: 'flex', gap: '6px', marginTop: '10px', flexWrap: 'wrap' }}>
              {[800, 1000, 1200, 1400, 1600, 2000].map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setCustomSlotPrice(p)}
                  style={{
                    padding: '5px 10px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    borderRadius: '8px',
                    border: customSlotPrice === p ? '1.5px solid var(--primary-color)' : '1px solid #CBD5E1',
                    background: customSlotPrice === p ? '#EFF6FF' : '#F8FAFC',
                    color: customSlotPrice === p ? 'var(--primary-color)' : '#475569',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  ₹{p}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700' }}>Initial Status</label>
            <select
              className="form-select"
              value={customSlotStatus}
              onChange={(e) => setCustomSlotStatus(e.target.value)}
            >
              <option value="Available">Available</option>
              <option value="Blocked">Blocked / Maintenance</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setIsEditSlotModalOpen(false)} className="btn btn-outline-dark">Cancel</button>
            <button type="submit" className="btn btn-primary">Save Slot Changes</button>
          </div>
        </form>
      </Modal>

      {/* Delete Turf Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTurfConfirm)}
        onClose={() => setDeleteTurfConfirm(null)}
        title="Delete Turf Arena"
      >
        <p style={{ color: 'var(--text-body)', lineHeight: '1.7', marginBottom: '20px' }}>
          Are you sure you want to permanently delete <strong>{deleteTurfConfirm?.name}</strong>? All scheduled slots will be unlisted.
        </p>
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          <button onClick={() => setDeleteTurfConfirm(null)} className="btn btn-outline-dark">Cancel</button>
          <button onClick={handleDeleteTurf} className="btn btn-danger">Delete Turf</button>
        </div>
      </Modal>

      {/* Receipt Modal */}
      <Modal
        isOpen={Boolean(receiptBooking)}
        onClose={() => setReceiptBooking(null)}
        title={`Official Reservation Receipt • #${receiptBooking?.bookingId}`}
        overlayClassName="printable-ticket-modal"
      >
        {receiptBooking && (
          <div>
            <div style={{ background: '#F8FAFC', border: '1.5px solid #E2E8F0', padding: '20px', borderRadius: '14px', fontSize: '0.92rem', marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', paddingBottom: '12px', borderBottom: '1px dashed #CBD5E1' }}>
                <div style={{ fontWeight: '800', color: 'var(--text-dark)', fontSize: '1rem' }}>⚡ PlaySlot Confirmed Pass</div>
                <span className={`badge ${receiptBooking.status === 'Confirmed' ? 'badge-success' : (receiptBooking.status === 'Completed' ? 'badge-primary' : 'badge-danger')}`} style={{ fontSize: '0.75rem', padding: '3px 10px' }}>
                  {receiptBooking.status}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Player Customer:</span>
                <strong>👤 {receiptBooking.userName} {receiptBooking.userPhone ? `(${receiptBooking.userPhone})` : ''}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Turf Arena:</span>
                <strong>🏟️ {receiptBooking.turfName}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Sport Discipline:</span>
                <strong>🏆 {receiptBooking.sport || 'Box Cricket'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Match Schedule:</span>
                <strong>📅 {receiptBooking.date} • ⏰ {receiptBooking.timeSlot}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Players Count:</span>
                <strong>👥 {receiptBooking.playersCount || 6} Players</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '12px', marginTop: '10px', borderTop: '1.5px dashed #CBD5E1', fontSize: '1.05rem' }}>
                <span style={{ fontWeight: '800', color: 'var(--text-dark)' }}>Total Paid (Online):</span>
                <strong style={{ color: '#059669', fontSize: '1.15rem' }}>₹{receiptBooking.totalAmount}</strong>
              </div>
            </div>

            <div className="no-print" style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn btn-outline-dark"
                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
              >
                🖨️ Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setReceiptBooking(null)}
                className="btn btn-primary"
                style={{ flex: 1 }}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
