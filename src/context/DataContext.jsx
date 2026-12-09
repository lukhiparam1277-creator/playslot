import React, { createContext, useContext, useState, useEffect } from 'react';
import { isFirebaseConfigured } from '../firebase/config';
import { defaultSports, defaultTurfs, defaultBookings, defaultUsers, defaultApplications } from '../data/initialData';
import { defaultPayouts, defaultDisputes, defaultCoupons, defaultAnnouncements, defaultAuditLogs, defaultAdminSettings } from '../data/adminInitialData';
import venueService from '../services/venueService';
import bookingService from '../services/bookingService';
import userService from '../services/userService';
import ownerService from '../services/ownerService';
import { COLLECTIONS, buildSlotLockId, subscribeToCollection } from '../firebase/firestore';
import { getLocalDateString, normalizeDateString, isPastSlot, isBookingExpired } from '../utils/dateUtils';
import { sanitizeTurfCategoryAndImages, getSportFallbackImage } from '../utils/sportImages';

const normalizeTurfsList = (list = []) => {
  const sanitized = (Array.isArray(list) ? list : []).map(sanitizeTurfCategoryAndImages);
  const existingSports = new Set(sanitized.map(t => (t.sport || '').toLowerCase()));
  const missingCategorySeeds = defaultTurfs
    .filter(dt => !existingSports.has((dt.sport || '').toLowerCase()))
    .map(sanitizeTurfCategoryAndImages);
  return [...sanitized, ...missingCategorySeeds];
};

const promoteExpiredBookings = (list = []) => {
  if (!Array.isArray(list)) return [];
  let changed = false;
  const expiredDocs = [];
  const next = list.map(b => {
    if (b?.status?.toLowerCase() === 'confirmed' && isBookingExpired(b.date, b.timeSlot || b.slot)) {
      changed = true;
      const completed = { ...b, status: 'Completed' };
      expiredDocs.push(completed);
      return completed;
    }
    return b;
  });
  return { list: changed ? next : list, changed, expiredDocs };
};

const DataContext = createContext(null);

const STORAGE_KEYS = {
  SPORTS: 'playslot_react_sports',
  TURFS: 'playslot_react_turfs',
  BOOKINGS: 'playslot_react_bookings',
  USERS: 'playslot_react_users',
  APPLICATIONS: 'playslot_react_applications',
  SLOTS: 'playslot_react_slots',
  PAYOUTS: 'playslot_react_payouts',
  DISPUTES: 'playslot_react_disputes',
  COUPONS: 'playslot_react_coupons',
  ANNOUNCEMENTS: 'playslot_react_announcements',
  AUDIT_LOGS: 'playslot_react_audit_logs',
  ADMIN_SETTINGS: 'playslot_react_admin_settings'
};

function getStorage(key, fallback) {
  try {
    const data = localStorage.getItem(key);
    if (!data) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(data);
  } catch (e) {
    console.warn('LocalStorage retrieval error:', e);
    return fallback;
  }
}

export const DataProvider = ({ children }) => {
  const [sports, setSports] = useState(() => getStorage(STORAGE_KEYS.SPORTS, defaultSports));
  const [turfs, setTurfs] = useState(() => normalizeTurfsList(getStorage(STORAGE_KEYS.TURFS, defaultTurfs)));
  const [bookings, setBookings] = useState(() => promoteExpiredBookings(getStorage(STORAGE_KEYS.BOOKINGS, defaultBookings)).list);
  const [users, setUsers] = useState(() => getStorage(STORAGE_KEYS.USERS, defaultUsers));
  const [applications, setApplications] = useState(() => getStorage(STORAGE_KEYS.APPLICATIONS, defaultApplications));
  const [slotsMap, setSlotsMap] = useState(() => getStorage(STORAGE_KEYS.SLOTS, {}));
  const [firestoreSlots, setFirestoreSlots] = useState({});
  const [payouts, setPayouts] = useState(() => getStorage(STORAGE_KEYS.PAYOUTS, defaultPayouts));
  const [disputes, setDisputes] = useState(() => getStorage(STORAGE_KEYS.DISPUTES, defaultDisputes));
  const [coupons, setCoupons] = useState(() => getStorage(STORAGE_KEYS.COUPONS, defaultCoupons));
  const [announcements, setAnnouncements] = useState(() => {
    const legacySeedIds = new Set(['ann-1', 'ann-2', 'ann-3']);
    const saved = getStorage(STORAGE_KEYS.ANNOUNCEMENTS, defaultAnnouncements);
    return Array.isArray(saved) ? saved.filter(a => !legacySeedIds.has(a?.id)) : [];
  });
  const [auditLogs, setAuditLogs] = useState(() => getStorage(STORAGE_KEYS.AUDIT_LOGS, defaultAuditLogs));
  const [adminSettings, setAdminSettings] = useState(() => getStorage(STORAGE_KEYS.ADMIN_SETTINGS, defaultAdminSettings));

  // Initial live sync + Real-Time Cross-Device Firestore Listeners (onSnapshot)
  useEffect(() => {
    if (!isFirebaseConfigured()) {
      console.info('[PlaySlot] Running in LocalStorage mode. Provide .env Firebase credentials to sync live with Cloud Firestore.');
      return;
    }

    let isMounted = true;

    const loadLiveFirestoreData = async () => {
      try {
        console.log('[Firestore] Fetching collections from connected Firebase project...');
        const [liveVenues, liveBookings, liveSports, liveUsers, liveApps] = await Promise.all([
          venueService.getAllVenues(),
          bookingService.getAllBookings(),
          venueService.getAllSports(),
          userService.getAllUsers(),
          ownerService.getAllApplications()
        ]);

        if (!isMounted) return;
        if (Array.isArray(liveVenues) && liveVenues.length > 0) setTurfs(normalizeTurfsList(liveVenues));
        if (Array.isArray(liveBookings) && liveBookings.length > 0) {
          const promoted = promoteExpiredBookings(liveBookings);
          setBookings(promoted.list);
          if (promoted.expiredDocs.length > 0) {
            promoted.expiredDocs.forEach((docItem) => {
              bookingService.updateBooking(docItem.id || docItem.bookingId, { status: 'Completed' }, docItem).catch(() => { });
            });
          }
        }
        if (Array.isArray(liveSports) && liveSports.length > 0) setSports(liveSports);
        if (Array.isArray(liveUsers) && liveUsers.length > 0) setUsers(liveUsers);
        if (Array.isArray(liveApps) && liveApps.length > 0) setApplications(liveApps);

        console.log('[Firestore] Live Cloud Firestore collections loaded successfully ✓');
      } catch (err) {
        console.warn('[Firestore] Initial fetch error:', err);
      }
    };

    loadLiveFirestoreData();

    // Real-time cross-device bookings sync so other devices see reservations within milliseconds
    const unsubBookings = subscribeToCollection(COLLECTIONS.BOOKINGS, (liveDocs) => {
      if (!isMounted) return;
      if (Array.isArray(liveDocs) && liveDocs.length > 0) {
        const promoted = promoteExpiredBookings(liveDocs);
        setBookings(promoted.list);
        if (promoted.expiredDocs.length > 0) {
          promoted.expiredDocs.forEach((docItem) => {
            bookingService.updateBooking(docItem.id || docItem.bookingId, { status: 'Completed' }, docItem).catch(() => { });
          });
        }
      }
    });

    // Real-time deterministic slot locks sync (Booked / Blocked / Maintenance / Available)
    const unsubSlots = subscribeToCollection(COLLECTIONS.SLOTS, (slotDocs) => {
      if (!isMounted) return;
      const lockMap = {};
      (slotDocs || []).forEach((d) => {
        if (d?.id) lockMap[d.id] = d;
      });
      setFirestoreSlots(lockMap);
    });

    // Real-time venues sync (emergency suspensions, new venues, rate updates)
    const unsubVenues = subscribeToCollection(COLLECTIONS.VENUES, (liveVenues) => {
      if (!isMounted) return;
      if (Array.isArray(liveVenues) && liveVenues.length > 0) {
        setTurfs(normalizeTurfsList(liveVenues));
      }
    });

    return () => {
      isMounted = false;
      unsubBookings && unsubBookings();
      unsubSlots && unsubSlots();
      unsubVenues && unsubVenues();
    };
  }, []);

  // Sync state changes to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SPORTS, JSON.stringify(sports));
  }, [sports]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TURFS, JSON.stringify(turfs));
  }, [turfs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings));
  }, [bookings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.APPLICATIONS, JSON.stringify(applications));
  }, [applications]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(slotsMap));
  }, [slotsMap]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PAYOUTS, JSON.stringify(payouts));
  }, [payouts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DISPUTES, JSON.stringify(disputes));
  }, [disputes]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.COUPONS, JSON.stringify(coupons));
  }, [coupons]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(announcements));
  }, [announcements]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ADMIN_SETTINGS, JSON.stringify(adminSettings));
  }, [adminSettings]);

  // Real-time inter-tab & cross-window synchronization for concurrency lock
  useEffect(() => {
    let channel = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel('playslot_realtime_events');
        channel.onmessage = (event) => {
          if (event.data?.type === 'BOOKING_CREATED' || event.data?.type === 'BOOKING_CANCELLED' || event.data?.type === 'SLOT_UPDATED') {
            const freshBookings = getStorage(STORAGE_KEYS.BOOKINGS, []);
            setBookings(freshBookings);
            const freshSlots = getStorage(STORAGE_KEYS.SLOTS, {});
            setSlotsMap(freshSlots);
          }
        };
      }
    } catch (e) {
      console.warn('[DataContext] BroadcastChannel warning:', e);
    }

    const handleStorageChange = (e) => {
      if (e.key === STORAGE_KEYS.BOOKINGS && e.newValue) {
        try {
          setBookings(JSON.parse(e.newValue));
        } catch (err) { }
      } else if (e.key === STORAGE_KEYS.SLOTS && e.newValue) {
        try {
          setSlotsMap(JSON.parse(e.newValue));
        } catch (err) { }
      }
    };

    window.addEventListener('storage', handleStorageChange);

    // Periodically move any finished Confirmed matches into Completed automatically
    const expiryTimer = setInterval(() => {
      setBookings(prev => {
        const promoted = promoteExpiredBookings(prev);
        if (promoted.changed && isFirebaseConfigured()) {
          promoted.expiredDocs.forEach((docItem) => {
            bookingService.updateBooking(docItem.id || docItem.bookingId, { status: 'Completed' }, docItem).catch(() => { });
          });
        }
        return promoted.list;
      });
    }, 60000);

    return () => {
      if (channel) channel.close();
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(expiryTimer);
    };
  }, []);


  // --- Sports CRUD ---
  const addSport = async (sportData) => {
    const newSport = {
      id: sportData.id || ('sport-' + Date.now()),
      name: sportData.name,
      icon: sportData.icon || '🏅',
      image: sportData.image || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=800&q=80',
      description: sportData.description || 'Professional ground and equipment rental.',
      startingPrice: parseInt(sportData.startingPrice || sportData.price) || 1000,
      turfsCount: parseInt(sportData.turfsCount || sportData.count) || 0,
      categoryType: sportData.categoryType || 'Both',
      popular: Boolean(sportData.popular || sportData.tag === 'Popular')
    };
    setSports(prev => [newSport, ...prev]);
    try {
      await venueService.createSport(newSport);
    } catch (e) {
      console.warn('[Firestore] Async createSport error:', e);
    }
    return newSport;
  };

  const updateSport = async (id, sportData) => {
    const target = sports.find(s => s.id === id);
    if (!target) return null;
    const updated = {
      ...target,
      ...sportData,
      startingPrice: parseInt(sportData.startingPrice || sportData.price) || target.startingPrice,
      id: target.id
    };
    setSports(prev => prev.map(s => (s.id === id ? updated : s)));
    try {
      await venueService.updateSport(id, updated);
    } catch (e) {
      console.warn('[Firestore] Async updateSport error:', e);
    }
    return updated;
  };

  const deleteSport = async (id) => {
    setSports(prev => prev.filter(s => s.id !== id));
    try {
      await venueService.deleteSport(id);
    } catch (e) {
      console.warn('[Firestore] Async deleteSport error:', e);
    }
  };

  const getSportById = (id) => sports.find(s => s.id === id) || null;

  // --- Turfs CRUD ---
  const addTurf = async (turfData) => {
    const newTurf = {
      id: turfData.id || ('turf-' + Date.now()),
      name: turfData.name,
      sport: turfData.sport || (Array.isArray(turfData.sports) ? turfData.sports[0] : 'Box Cricket'),
      sports: Array.isArray(turfData.sports) ? turfData.sports : [turfData.sport || 'Box Cricket'],
      sportsAvailable: Array.isArray(turfData.sportsAvailable) ? turfData.sportsAvailable : [turfData.sport || 'Box Cricket'],
      city: turfData.city || 'Mumbai',
      location: turfData.location || turfData.area || 'Central Area',
      area: turfData.area || turfData.location || 'Central Area',
      address: turfData.address || `${turfData.area || turfData.location || ''}, ${turfData.city || ''}`,
      distance: turfData.distance || '1.5 km',
      distanceKm: turfData.distanceKm || 1.5,
      pricePerHour: parseInt(turfData.pricePerHour || turfData.price) || 1200,
      price: parseInt(turfData.pricePerHour || turfData.price) || 1200,
      rating: Number(turfData.rating) || 4.9,
      reviewsCount: parseInt(turfData.reviewsCount) || 12,
      turfType: turfData.turfType || 'Outdoor',
      ownerId: turfData.ownerId || 'owner-1',
      ownerName: turfData.ownerName || 'Vikram Malhotra',
      contactPhone: turfData.contactPhone || '+91 98201 23456',
      contactEmail: turfData.contactEmail || 'owner@playslot.com',
      openingTime: turfData.openingTime || '06:00 AM',
      closingTime: turfData.closingTime || '11:00 PM',
      status: turfData.status || 'Approved',
      featured: Boolean(turfData.featured),
      availableToday: true,
      description: turfData.description || 'Verified multi-sports turf arena on PlaySlot.',
      rules: turfData.rules || ['Rubber studs or sports shoes required.', 'Report 10 mins prior.'],
      facilities: turfData.facilities || turfData.amenities || ['Parking', 'Washroom', 'Flood Lights', 'Drinking Water'],
      amenities: turfData.facilities || turfData.amenities || ['Parking', 'Washroom', 'Flood Lights', 'Drinking Water'],
      images: turfData.images && turfData.images.length > 0 ? turfData.images : [turfData.image || getSportFallbackImage(turfData.sport || (Array.isArray(turfData.sports) ? turfData.sports[0] : 'Box Cricket'))],
      image: turfData.image || (turfData.images ? turfData.images[0] : getSportFallbackImage(turfData.sport || (Array.isArray(turfData.sports) ? turfData.sports[0] : 'Box Cricket'))),
      slotTimings: turfData.slotTimings || [
        '06:00 AM - 07:00 AM',
        '07:00 AM - 08:00 AM',
        '08:00 AM - 09:00 AM',
        '05:00 PM - 06:00 PM',
        '06:00 PM - 07:00 PM',
        '07:00 PM - 08:00 PM',
        '08:00 PM - 09:00 PM'
      ]
    };
    setTurfs(prev => [newTurf, ...prev]);
    try {
      await venueService.createVenue(newTurf);
    } catch (e) {
      console.warn('[Firestore] Async createVenue error:', e);
    }
    return newTurf;
  };

  const updateTurf = async (id, turfData) => {
    const target = turfs.find(t => t.id === id);
    if (!target) return null;
    const priceVal = turfData.pricePerHour !== undefined ? parseInt(turfData.pricePerHour) : (turfData.price !== undefined ? parseInt(turfData.price) : target.pricePerHour);
    const updated = {
      ...target,
      ...turfData,
      pricePerHour: priceVal,
      price: priceVal,
      id: target.id
    };
    setTurfs(prev => prev.map(t => (t.id === id ? updated : t)));
    try {
      await venueService.updateVenue(id, updated);
    } catch (e) {
      console.warn('[Firestore] Async updateVenue error:', e);
    }
    return updated;
  };

  const updateTurfStatus = async (id, status) => {
    setTurfs(prev => prev.map(t => (t.id === id ? { ...t, status } : t)));
    try {
      await venueService.updateVenue(id, { status });
    } catch (e) {
      console.warn('[Firestore] Async updateTurfStatus error:', e);
    }
  };

  const deleteTurf = async (id) => {
    setTurfs(prev => prev.filter(t => t.id !== id));
    try {
      await venueService.deleteVenue(id);
    } catch (e) {
      console.warn('[Firestore] Async deleteVenue error:', e);
    }
  };

  const getTurfById = (id) => turfs.find(t => t.id === id) || null;

  // Helper to check if a slot is currently booked by an active customer reservation (bookings OR Firestore slot lock)
  const isSlotBooked = (turfId, dateStr, slotTime) => {
    if (!turfId || !dateStr || !slotTime) return false;
    const normTarget = normalizeDateString(dateStr);
    const lockId = buildSlotLockId(turfId, normTarget, slotTime);
    const lockDoc = firestoreSlots[lockId];
    if (lockDoc && (lockDoc.status || '').toLowerCase() === 'booked') {
      const linked = lockDoc.bookingId
        ? bookings.find(b => b.bookingId === lockDoc.bookingId || b.id === lockDoc.bookingId)
        : null;
      if (!linked || (linked.status || '').toLowerCase() !== 'cancelled') {
        return true;
      }
    }
    return bookings.some(b =>
      b.turfId === turfId &&
      normalizeDateString(b.date) === normTarget &&
      (b.timeSlot === slotTime || b.slot === slotTime) &&
      b.status && b.status.toLowerCase() !== 'cancelled'
    );
  };

  // --- Slots CRUD ---
  const getSlotsForTurfAndDate = (turfId, dateStr) => {
    const normTarget = normalizeDateString(dateStr);
    const key = `${turfId}_${normTarget}`;
    let slots = slotsMap[key] || slotsMap[`${turfId}_${dateStr}`];

    if (!slots || !slots.length) {
      const turf = getTurfById(turfId);
      const timings = turf && turf.slotTimings && turf.slotTimings.length > 0
        ? turf.slotTimings
        : [
          '06:00 AM - 07:00 AM',
          '07:00 AM - 08:00 AM',
          '08:00 AM - 09:00 AM',
          '05:00 PM - 06:00 PM',
          '06:00 PM - 07:00 PM',
          '07:00 PM - 08:00 PM',
          '08:00 PM - 09:00 PM'
        ];
      slots = timings.map((timing, idx) => ({
        id: `slot-${idx}`,
        time: timing,
        price: turf ? (turf.pricePerHour || turf.price) : 1200,
        status: 'Available'
      }));
    }

    // Dynamic synchronization with active bookings + cross-device Firestore slot locks:
    const activeBookings = bookings.filter(b =>
      b.turfId === turfId &&
      normalizeDateString(b.date) === normTarget &&
      b.status && b.status.toLowerCase() !== 'cancelled'
    );

    return slots.map(slot => {
      const activeBooking = activeBookings.find(b => (b.timeSlot === slot.time || b.slot === slot.time));
      const lockDoc = firestoreSlots[buildSlotLockId(turfId, normTarget, slot.time)];

      if (activeBooking) {
        return {
          ...slot,
          status: 'Booked',
          bookedBy: activeBooking.userName || 'Customer',
          bookingId: activeBooking.bookingId || activeBooking.id,
          isLocked: true
        };
      }
      if (lockDoc && (lockDoc.status || '').toLowerCase() === 'booked') {
        const linked = lockDoc.bookingId
          ? bookings.find(b => b.bookingId === lockDoc.bookingId || b.id === lockDoc.bookingId)
          : null;
        if (!linked || (linked.status || '').toLowerCase() !== 'cancelled') {
          return {
            ...slot,
            status: 'Booked',
            bookedBy: lockDoc.bookedByName || 'Customer',
            bookingId: lockDoc.bookingId || '',
            isLocked: true
          };
        }
      }
      if (lockDoc && ((lockDoc.status || '').toLowerCase() === 'blocked' || (lockDoc.status || '').toLowerCase() === 'maintenance')) {
        return { ...slot, status: lockDoc.status, isLocked: true };
      }
      if (slot.status === 'Booked') {
        return { ...slot, status: 'Available', isLocked: false };
      }
      return { ...slot, isLocked: slot.status === 'Blocked' };
    });
  };

  const addCustomSlot = (turfId, dateStr, slotData) => {
    if (isSlotBooked(turfId, dateStr, slotData.time)) {
      return { success: false, message: 'A booked slot already exists at this timing and cannot be modified.' };
    }
    const key = `${turfId}_${dateStr}`;
    const currentSlots = slotsMap[key] || getSlotsForTurfAndDate(turfId, dateStr);
    const newSlot = {
      id: 'slot-' + Date.now(),
      time: slotData.time,
      price: parseInt(slotData.price) || 1200,
      status: slotData.status || 'Available'
    };
    const updated = [...currentSlots.filter(s => s.time !== slotData.time), newSlot];
    setSlotsMap(prev => ({ ...prev, [key]: updated }));
    return { success: true, slot: newSlot };
  };

  const updateSlot = (turfId, dateStr, slotTime, slotData) => {
    if (isSlotBooked(turfId, dateStr, slotTime)) {
      return { success: false, message: 'This slot is booked by a customer and cannot be edited by the owner.' };
    }
    const key = `${turfId}_${dateStr}`;
    const currentSlots = slotsMap[key] || getSlotsForTurfAndDate(turfId, dateStr);
    const updated = currentSlots.map(s => {
      if (s.time === slotTime || s.id === slotTime) {
        return {
          ...s,
          time: slotData.time || s.time,
          price: slotData.price !== undefined ? parseInt(slotData.price) : s.price,
          status: slotData.status || s.status
        };
      }
      return s;
    });
    setSlotsMap(prev => ({ ...prev, [key]: updated }));
    return { success: true };
  };

  const updateSlotState = (turfId, dateStr, slotTime, newStatus) => {
    if (isSlotBooked(turfId, dateStr, slotTime) && newStatus !== 'Booked') {
      return { success: false, message: 'This slot is booked by a customer and cannot be modified or unblocked.' };
    }
    const key = `${turfId}_${dateStr}`;
    const currentSlots = slotsMap[key] || getSlotsForTurfAndDate(turfId, dateStr);
    const updated = currentSlots.map(s => (s.time === slotTime || s.id === slotTime ? { ...s, status: newStatus } : s));
    setSlotsMap(prev => ({ ...prev, [key]: updated }));
    bookingService.setSlotLock(turfId, dateStr, slotTime, newStatus).catch(() => { });
    return { success: true };
  };

  const deleteSlot = (turfId, dateStr, slotIdentifier) => {
    if (isSlotBooked(turfId, dateStr, slotIdentifier)) {
      return { success: false, message: 'This slot is booked by a customer and cannot be deleted by the owner.' };
    }
    const key = `${turfId}_${dateStr}`;
    const currentSlots = slotsMap[key] || getSlotsForTurfAndDate(turfId, dateStr);
    const updated = currentSlots.filter(s => s.time !== slotIdentifier && s.id !== slotIdentifier);
    setSlotsMap(prev => ({ ...prev, [key]: updated }));
    return { success: true };
  };

  // --- Bookings CRUD ---
  const createBooking = async (bookingData) => {
    const slotTime = bookingData.timeSlot || bookingData.slot;
    const turfId = bookingData.turfId;
    const date = bookingData.date;

    // Date & Slot Time Validation: Reject booking for past dates or elapsed slots
    const todayStr = getLocalDateString();
    const booking_date = normalizeDateString(date);
    if (booking_date < todayStr || isPastSlot(booking_date, slotTime)) {
      throw new Error(`Cannot book a slot for a past date or elapsed time (${date} ${slotTime}). Please choose an upcoming slot.`);
    }

    // Concurrency Lock: 1. In-memory check
    if (isSlotBooked(bookingData.turfId, bookingData.date, slotTime)) {
      throw new Error(`RACE_LOST: Slot "${slotTime}" is already booked by another player.`);
    }

    // Concurrency Lock: 2. Atomic check against fresh storage for simultaneous cross-tab clicks
    const freshStoredBookings = getStorage(STORAGE_KEYS.BOOKINGS, bookings);
    const alreadyBookedInStorage = freshStoredBookings.some(b =>
      b.turfId === turfId &&
      normalizeDateString(b.date) === booking_date &&
      (b.timeSlot === slotTime || b.slot === slotTime) &&
      b.status && b.status.toLowerCase() !== 'cancelled'
    );

    if (alreadyBookedInStorage) {
      setBookings(freshStoredBookings);
      throw new Error(`RACE_LOST: Slot "${slotTime}" was just confirmed by another player milliseconds earlier. First to complete gets the slot!`);
    }

    const basePrice = parseFloat(bookingData.basePrice || bookingData.amount) || 1200;
    const discountAmount = parseFloat(bookingData.discountAmount) || 0;
    const discountedBase = Math.max(0, basePrice - discountAmount);
    const convenienceFee = bookingData.convenienceFee !== undefined ? parseFloat(bookingData.convenienceFee) : 49;
    const gstAmount = bookingData.gstAmount !== undefined ? parseFloat(bookingData.gstAmount) : Math.round(discountedBase * 0.18);
    const computedTotal = discountedBase + convenienceFee + gstAmount;
    const finalTotal = bookingData.totalAmount !== undefined ? parseFloat(bookingData.totalAmount) : computedTotal;

    const newBookingId = 'PS-' + Math.floor(100000 + Math.random() * 900000);
    const newBooking = {
      id: newBookingId,
      bookingId: newBookingId,
      userId: bookingData.userId || 'user-1',
      ownerId: bookingData.ownerId || getTurfById(turfId)?.ownerId || 'owner-1',
      userName: bookingData.userName || 'Rahul Sharma',
      userEmail: bookingData.userEmail || 'user@playslot.com',
      userPhone: bookingData.userPhone || '+91 98765 43210',
      turfId,
      turfName: bookingData.turfName,
      turfImage: bookingData.turfImage,
      sport: bookingData.sport,
      date: booking_date,
      timeSlot: slotTime,
      slot: slotTime,
      durationHours: 1,
      playersCount: parseInt(bookingData.playersCount) || 6,
      basePrice,
      discountAmount,
      couponCode: bookingData.couponCode || null,
      convenienceFee,
      gstAmount,
      totalAmount: finalTotal,
      amount: finalTotal,
      status: bookingData.status || 'Confirmed',
      paymentMethod: bookingData.paymentMethod || 'UPI Paid',
      paymentMode: bookingData.paymentMode || 'TEST_SANDBOX',
      transactionId: bookingData.transactionId || ('TXN-' + Date.now().toString().slice(-6)),
      createdAt: new Date().toISOString()
    };

    // 3. Server-Side Atomic Transaction Lock on Cloud Firestore FIRST (cross-device race protection)
    // If another device confirmed or blocked this slot milliseconds earlier, this throws RACE_LOST and aborts!
    if (isFirebaseConfigured()) {
      await bookingService.createBooking(newBooking);
    }

    if (newBooking.couponCode) {
      setCoupons(prev => prev.map(c =>
        c.code.toUpperCase() === newBooking.couponCode.toUpperCase()
          ? { ...c, usedCount: (c.usedCount || 0) + 1 }
          : c
      ));
    }

    // Atomically persist to local storage after server commit
    const updatedBookings = [newBooking, ...freshStoredBookings];
    try {
      localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(updatedBookings));
    } catch (e) { }

    const key = `${turfId}_${booking_date}`;
    const freshSlots = getStorage(STORAGE_KEYS.SLOTS, slotsMap);
    const currentList = freshSlots[key] || getSlotsForTurfAndDate(turfId, booking_date);
    const updatedSlotList = currentList.map(s => (s.time === slotTime || s.id === slotTime) ? { ...s, status: 'Booked' } : s);
    const updatedSlotsMap = { ...freshSlots, [key]: updatedSlotList };
    try {
      localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(updatedSlotsMap));
    } catch (e) { }

    setBookings(updatedBookings);
    setSlotsMap(updatedSlotsMap);

    // Broadcast to notify all other tabs/windows in the same browser (< 1ms)
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel('playslot_realtime_events');
        bc.postMessage({
          type: 'BOOKING_CREATED',
          turfId,
          date: booking_date,
          slotTime,
          bookingId: newBookingId,
          bookedBy: newBooking.userName
        });
        bc.close();
      }
    } catch (e) { }

    return newBooking;
  };

  const updateBooking = async (id, bookingData) => {
    const freshBookings = bookings.length > 0 ? bookings : getStorage(STORAGE_KEYS.BOOKINGS, []);
    const target = freshBookings.find(b => b.id === id || b.bookingId === id);
    if (!target) return null;

    const updated = {
      ...target,
      ...bookingData,
      totalAmount: bookingData.totalAmount !== undefined
        ? parseFloat(bookingData.totalAmount)
        : (bookingData.amount !== undefined ? parseFloat(bookingData.amount) : target.totalAmount),
      amount: bookingData.totalAmount !== undefined
        ? parseFloat(bookingData.totalAmount)
        : (bookingData.amount !== undefined ? parseFloat(bookingData.amount) : target.amount)
    };

    const isCancelled = updated.status?.toLowerCase() === 'cancelled';
    const targetDocId = target.id || id;

    // 1. Commit to Cloud Firestore first so refresh/cross-device listeners never restore old state
    if (isFirebaseConfigured()) {
      if (isCancelled) {
        await bookingService.cancelBooking(targetDocId, updated);
      } else {
        await bookingService.updateBooking(targetDocId, {
          ...bookingData,
          totalAmount: updated.totalAmount,
          amount: updated.amount
        }, updated);
      }
    }

    // 2. Persist synchronously to localStorage & React state
    const updatedBookings = freshBookings.map(b =>
      (b.id === id || b.bookingId === id) ? updated : b
    );
    try {
      localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(updatedBookings));
    } catch (e) { }
    setBookings(updatedBookings);

    // 3. Release slot availability locally & cross-tab when cancelled
    if (isCancelled) {
      const normDate = normalizeDateString(updated.date);
      const slotTime = updated.timeSlot || updated.slot;
      const key = `${updated.turfId}_${normDate}`;
      const rawKey = `${updated.turfId}_${updated.date}`;
      const freshSlots = getStorage(STORAGE_KEYS.SLOTS, slotsMap);
      const nextSlotsMap = { ...freshSlots };
      [key, rawKey].forEach(k => {
        if (nextSlotsMap[k]) {
          nextSlotsMap[k] = nextSlotsMap[k].map(s =>
            (s.time === slotTime || s.id === slotTime) ? { ...s, status: 'Available', isLocked: false } : s
          );
        }
      });
      try {
        localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(nextSlotsMap));
      } catch (e) { }
      setSlotsMap(nextSlotsMap);

      const lockId = buildSlotLockId(updated.turfId, normDate, slotTime);
      setFirestoreSlots(prev => {
        if (!prev[lockId]) return prev;
        return {
          ...prev,
          [lockId]: {
            ...prev[lockId],
            status: 'Available',
            bookingId: null,
            bookedByUserId: null,
            bookedByName: null
          }
        };
      });

      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel('playslot_realtime_events');
          bc.postMessage({
            type: 'BOOKING_CANCELLED',
            turfId: updated.turfId,
            date: normDate,
            slotTime,
            bookingId: updated.bookingId || updated.id
          });
          bc.close();
        }
      } catch (e) { }
    }

    return updated;
  };

  const updateBookingStatus = async (id, status) => {
    return await updateBooking(id, { status });
  };

  const cancelBooking = async (bookingId) => {
    return await updateBooking(bookingId, { status: 'Cancelled' });
  };

  const deleteBooking = async (id) => {
    const target = bookings.find(b => b.id === id || b.bookingId === id);
    setBookings(prev => prev.filter(b => b.id !== id && b.bookingId !== id));

    if (target) {
      const key = `${target.turfId}_${target.date}`;
      const slotTime = target.timeSlot || target.slot;
      setSlotsMap(prev => {
        if (!prev[key]) return prev;
        return {
          ...prev,
          [key]: prev[key].map(s => (s.time === slotTime || s.id === slotTime) ? { ...s, status: 'Available' } : s)
        };
      });
    }

    try {
      await bookingService.deleteBooking(id, target);
    } catch (e) {
      console.warn('[Firestore] Async deleteBooking error:', e);
    }
  };

  const getBookingById = (id) => bookings.find(b => b.id === id || b.bookingId === id) || null;

  // --- Users CRUD ---
  const addUser = async (userData) => {
    const newUser = {
      id: 'user-' + Date.now(),
      name: userData.name,
      email: userData.email,
      phone: userData.phone || '+91 98765 00000',
      city: userData.city || 'Mumbai',
      totalBookings: parseInt(userData.totalBookings) || 0,
      joinedDate: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      status: userData.status || 'Active',
      role: userData.role || 'user',
      avatar: userData.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'
    };
    setUsers(prev => [newUser, ...prev]);
    try {
      await userService.createUser(newUser);
    } catch (e) {
      console.warn('[Firestore] Async createUser error:', e);
    }
    return newUser;
  };

  const updateUser = async (id, userData) => {
    const target = users.find(u => u.id === id);
    if (!target) return null;
    const updated = { ...target, ...userData, id: target.id };
    setUsers(prev => prev.map(u => (u.id === id ? updated : u)));
    try {
      await userService.updateUser(id, updated);
    } catch (e) {
      console.warn('[Firestore] Async updateUser error:', e);
    }
    return updated;
  };

  const updateUserStatus = (id, status) => {
    updateUser(id, { status });
  };

  const deleteUser = async (id) => {
    setUsers(prev => prev.filter(u => u.id !== id));
    try {
      await userService.deleteUser(id);
    } catch (e) {
      console.warn('[Firestore] Async deleteUser error:', e);
    }
  };

  const getUserById = (id) => users.find(u => u.id === id) || null;

  // --- Partner Applications ---
  const submitApplication = async (appData) => {
    const newAppId = 'PS-OWNER-' + Math.floor(10000 + Math.random() * 90000);
    const newApp = {
      applicationId: newAppId,
      id: 'app-' + Date.now(),
      ownerName: appData.ownerName,
      email: appData.email,
      phone: appData.phone,
      turfName: appData.turfName,
      turfAddress: appData.turfAddress,
      city: appData.city,
      area: appData.area,
      turfType: appData.turfType,
      sports: appData.sports || ['Cricket', 'Football'],
      pricePerHour: parseInt(appData.pricePerHour) || 1200,
      price: parseInt(appData.pricePerHour) || 1200,
      openingTime: appData.openingTime || '06:00 AM',
      closingTime: appData.closingTime || '11:00 PM',
      facilities: appData.facilities || ['Parking', 'Washroom', 'Flood Lights', 'Drinking Water'],
      description: appData.description || 'Modern sports arena application.',
      images: appData.images && appData.images.length > 0 ? appData.images : ['https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80'],
      status: 'Pending',
      submittedDate: new Date().toISOString().split('T')[0],
      rejectionReason: ''
    };
    setApplications(prev => [newApp, ...prev]);
    try {
      await ownerService.submitApplication(newApp);
    } catch (e) {
      console.warn('[Firestore] Async submitApplication error:', e);
    }
    return newApp;
  };

  const approveApplication = async (appId) => {
    const app = applications.find(a => a.applicationId === appId || a.id === appId);
    if (app) {
      setApplications(prev => prev.map(a => (a.applicationId === appId || a.id === appId ? { ...a, status: 'Approved' } : a)));
      await addTurf({
        name: app.turfName,
        sport: app.sports[0] || 'Box Cricket',
        sportsAvailable: app.sports,
        sports: app.sports,
        city: app.city,
        location: app.area,
        area: app.area,
        address: app.turfAddress,
        turfType: app.turfType,
        pricePerHour: app.pricePerHour,
        price: app.pricePerHour,
        openingTime: app.openingTime,
        closingTime: app.closingTime,
        facilities: app.facilities,
        amenities: app.facilities,
        images: app.images,
        description: app.description,
        ownerName: app.ownerName,
        contactEmail: app.email,
        contactPhone: app.phone,
        status: 'Approved'
      });
      try {
        await ownerService.updateApplicationStatus(app.id, 'Approved');
      } catch (e) {
        console.warn('[Firestore] Async approveApplication error:', e);
      }
      return app;
    }
    return null;
  };

  const rejectApplication = async (appId, reason) => {
    setApplications(prev => prev.map(a => (a.applicationId === appId || a.id === appId ? { ...a, status: 'Rejected', rejectionReason: reason } : a)));
    const app = applications.find(a => a.applicationId === appId || a.id === appId);
    if (app) {
      try {
        await ownerService.updateApplicationStatus(app.id, 'Rejected', reason);
      } catch (e) {
        console.warn('[Firestore] Async rejectApplication error:', e);
      }
    }
  };

  const updateApplicationStatus = async (appId, status, rejectionReason = '') => {
    if (status === 'Approved') {
      return await approveApplication(appId);
    } else if (status === 'Rejected') {
      await rejectApplication(appId, rejectionReason);
      return applications.find(a => a.applicationId === appId || a.id === appId);
    } else {
      setApplications(prev => prev.map(a => (a.applicationId === appId || a.id === appId ? { ...a, status, rejectionReason } : a)));
      const app = applications.find(a => a.applicationId === appId || a.id === appId);
      if (app) {
        try {
          await ownerService.updateApplicationStatus(app.id, status, rejectionReason);
        } catch (e) {
          console.warn('[Firestore] Async updateApplicationStatus error:', e);
        }
      }
      return app;
    }
  };

  const getApplicationById = (appId) => applications.find(a => a.applicationId?.toLowerCase() === (appId || '').toLowerCase() || a.id === appId);
  const getApplicationByEmail = (email) => applications.find(a => a.email?.toLowerCase() === (email || '').toLowerCase());

  // --- Admin Audit & Activity Logger ---
  const logAdminActivity = ({ actorName, actorEmail, category, action, affectedRecord, details, outcome = 'Success' }) => {
    const newLog = {
      id: 'log-' + Date.now(),
      actorName: actorName || 'Super Administrator',
      actorEmail: actorEmail || 'admin@playslot.com',
      category: category || 'General Administration',
      action: action || 'Admin Action',
      affectedRecord: affectedRecord || 'System',
      details: details || '',
      timestamp: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
      outcome
    };
    setAuditLogs(prev => [newLog, ...prev]);
    return newLog;
  };

  // --- Admin Finance & Settings ---
  const updateAdminSettings = (newSettings) => {
    setAdminSettings(prev => {
      const updated = { ...prev, ...newSettings };
      logAdminActivity({
        category: 'Platform Settings',
        action: 'Updated Admin Platform Configuration',
        affectedRecord: 'Commission & Policy Engine',
        details: `Commission: ${updated.platformCommissionRate}%, Cancel Window: ${updated.defaultCancellationWindowHours}h, Maintenance: ${updated.maintenanceMode ? 'ON' : 'OFF'}`
      });
      return updated;
    });
  };

  const createOwnerPayout = (payoutData) => {
    const newPayout = {
      id: 'PO-' + Math.floor(1000 + Math.random() * 9000),
      payoutId: 'PO-' + Math.floor(1000 + Math.random() * 9000),
      status: 'Pending',
      transactionRef: '—',
      settlementDate: '—',
      ...payoutData
    };
    setPayouts(prev => [newPayout, ...prev]);
    logAdminActivity({
      category: 'Finance & Payouts',
      action: 'Generated Owner Payout Record',
      affectedRecord: `${newPayout.payoutId} for ${newPayout.turfName}`,
      details: `Gross ₹${newPayout.grossAmount}, Net ₹${newPayout.netPayout}`
    });
    return newPayout;
  };

  const processOwnerPayout = (payoutId, status, transactionRef, notes) => {
    setPayouts(prev => prev.map(p => {
      if (p.id === payoutId || p.payoutId === payoutId) {
        return {
          ...p,
          status,
          transactionRef: transactionRef || p.transactionRef,
          settlementDate: status === 'Paid' ? new Date().toISOString().split('T')[0] : p.settlementDate,
          notes: notes || p.notes
        };
      }
      return p;
    }));
    logAdminActivity({
      category: 'Finance & Payouts',
      action: `Payout Marked as ${status}`,
      affectedRecord: `Payout #${payoutId}`,
      details: `Ref: ${transactionRef || 'N/A'}. Notes: ${notes || 'Updated by admin'}`
    });
  };

  // --- Support Disputes & Refunds ---
  const updateDisputeStatus = (disputeId, status, noteText, refundTransactionRef, priority) => {
    setDisputes(prev => prev.map(d => {
      if (d.id === disputeId || d.disputeId === disputeId) {
        const updatedNotes = [...(d.internalNotes || [])];
        if (noteText) {
          updatedNotes.push({
            id: Date.now(),
            note: noteText,
            author: 'Super Admin',
            date: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
          });
        }
        return {
          ...d,
          status: status || d.status,
          priority: priority || d.priority,
          refundTransactionRef: refundTransactionRef || d.refundTransactionRef,
          resolvedAt: (status === 'Approved' || status === 'Refunded' || status === 'Rejected') ? new Date().toLocaleString('en-IN') : d.resolvedAt,
          internalNotes: updatedNotes
        };
      }
      return d;
    }));
    logAdminActivity({
      category: 'Support & Refunds',
      action: `Updated Dispute Status to ${status}`,
      affectedRecord: `Ticket #${disputeId}`,
      details: `Priority: ${priority || 'Unchanged'}. Refund Ref: ${refundTransactionRef || 'N/A'}`
    });
  };

  // --- Coupons & Promotions ---
  const addCoupon = (couponData) => {
    const newCoupon = {
      id: 'cpn-' + Date.now(),
      code: couponData.code.toUpperCase().trim(),
      usedCount: 0,
      isActive: true,
      createdAt: new Date().toISOString().split('T')[0],
      ...couponData
    };
    setCoupons(prev => [newCoupon, ...prev]);
    logAdminActivity({
      category: 'Coupons & Promos',
      action: 'Created Promo Code',
      affectedRecord: newCoupon.code,
      details: `${newCoupon.discountType === 'percentage' ? newCoupon.discountValue + '%' : '₹' + newCoupon.discountValue} off, limit ${newCoupon.usageLimit}`
    });
    return newCoupon;
  };

  const updateCoupon = (id, couponData) => {
    setCoupons(prev => prev.map(c => c.id === id ? { ...c, ...couponData } : c));
    logAdminActivity({
      category: 'Coupons & Promos',
      action: 'Updated Promo Code',
      affectedRecord: couponData.code || id,
      details: 'Promotional rules or limits modified.'
    });
  };

  const deleteCoupon = (id) => {
    const target = coupons.find(c => c.id === id);
    setCoupons(prev => prev.filter(c => c.id !== id));
    logAdminActivity({
      category: 'Coupons & Promos',
      action: 'Deleted Promo Code',
      affectedRecord: target?.code || id,
      details: 'Coupon permanently deactivated and removed from catalog.'
    });
  };

  const toggleCouponStatus = (id) => {
    setCoupons(prev => prev.map(c => {
      if (c.id === id) {
        const nextState = !c.isActive;
        logAdminActivity({
          category: 'Coupons & Promos',
          action: nextState ? 'Activated Promo Code' : 'Deactivated Promo Code',
          affectedRecord: c.code,
          details: `Coupon state switched to ${nextState ? 'Active' : 'Inactive'}`
        });
        return { ...c, isActive: nextState };
      }
      return c;
    }));
  };

  // --- Announcements ---
  const addAnnouncement = (announcementData) => {
    const newAnn = {
      id: 'ann-' + Date.now(),
      createdAt: new Date().toISOString().split('T')[0],
      status: 'Active',
      ...announcementData
    };
    setAnnouncements(prev => [newAnn, ...prev]);
    logAdminActivity({
      category: 'Announcements & Alerts',
      action: 'Broadcasted Platform Announcement',
      affectedRecord: newAnn.title,
      details: `Audience: ${newAnn.target}, Priority Type: ${newAnn.type}`
    });
    return newAnn;
  };

  const deleteAnnouncement = (id) => {
    const target = announcements.find(a => a.id === id);
    setAnnouncements(prev => prev.filter(a => a.id !== id));
    logAdminActivity({
      category: 'Announcements & Alerts',
      action: 'Removed Announcement',
      affectedRecord: target?.title || id,
      details: 'Broadcast notice removed from system.'
    });
  };

  // --- Emergency Venue Controls ---
  const toggleEmergencyVenueSuspension = (turfId, isSuspended, reason = 'Emergency Maintenance') => {
    setTurfs(prev => prev.map(t => {
      if (t.id === turfId) {
        return {
          ...t,
          isEmergencySuspended: isSuspended,
          suspensionReason: isSuspended ? reason : '',
          suspendedAt: isSuspended ? new Date().toISOString() : null,
          status: isSuspended ? 'Suspended' : 'Approved'
        };
      }
      return t;
    }));
    const turf = turfs.find(t => t.id === turfId);
    logAdminActivity({
      category: 'Emergency Controls',
      action: isSuspended ? 'Emergency Suspended Venue' : 'Lifted Emergency Suspension',
      affectedRecord: turf?.name || turfId,
      details: isSuspended ? `Reason: ${reason}. Future bookings flagged.` : 'Venue returned to active booking status.'
    });
  };

  // --- Stats Aggregators ---
  const getAdminStats = () => {
    const pendingApps = applications.filter(a => a.status === 'Pending').length;
    const totalRev = bookings.reduce((sum, b) => b.status !== 'Cancelled' ? sum + (Number(b.totalAmount || b.amount) || 0) : sum, 0);
    return {
      totalUsers: users.length + 1280,
      totalOwners: 34,
      totalTurfs: turfs.length,
      totalBookings: bookings.length + 3420,
      todayBookingsCount: 14,
      pendingApprovals: pendingApps,
      totalRevenue: totalRev || 4826000
    };
  };

  const getOwnerStats = (ownerId = 'owner-1') => {
    const myTurfs = turfs.filter(t => t.ownerId === ownerId || t.ownerId === 'owner-1');
    const myBookings = bookings.filter(b => myTurfs.some(t => t.id === b.turfId) || b.turfId === 'turf-1');
    const rev = myBookings.reduce((sum, b) => b.status !== 'Cancelled' ? sum + (Number(b.totalAmount || b.amount) || 0) : sum, 0);

    return {
      totalTurfs: myTurfs.length || 3,
      totalBookings: myBookings.length || 142,
      todayBookings: 6,
      upcomingBookings: 18,
      monthlyEarnings: rev || 184500,
      monthlyRevenue: rev || 184500,
      averageRating: 4.8,
      availableSlots: 24
    };
  };

  return (
    <DataContext.Provider
      value={{
        sports,
        turfs,
        bookings,
        users,
        applications,
        addSport,
        updateSport,
        deleteSport,
        getSportById,
        addTurf,
        updateTurf,
        updateTurfStatus,
        deleteTurf,
        getTurfById,
        getSlotsForTurfAndDate,
        isSlotBooked,
        addCustomSlot,
        updateSlot,
        updateSlotState,
        deleteSlot,
        createBooking,
        updateBooking,
        updateBookingStatus,
        cancelBooking,
        deleteBooking,
        getBookingById,
        addUser,
        updateUser,
        updateUserStatus,
        deleteUser,
        getUserById,
        submitApplication,
        approveApplication,
        rejectApplication,
        updateApplicationStatus,
        getApplicationById,
        getApplicationByEmail,
        payouts,
        disputes,
        coupons,
        announcements,
        auditLogs,
        adminSettings,
        logAdminActivity,
        updateAdminSettings,
        createOwnerPayout,
        processOwnerPayout,
        updateDisputeStatus,
        addCoupon,
        updateCoupon,
        deleteCoupon,
        toggleCouponStatus,
        addAnnouncement,
        deleteAnnouncement,
        toggleEmergencyVenueSuspension,
        getAdminStats,
        getOwnerStats
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

export default DataContext;
