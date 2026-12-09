import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  runTransaction,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './config';
import { normalizeDateString } from '../utils/dateUtils';

// Collection references
export const COLLECTIONS = {
  USERS: 'users',
  VENUES: 'venues',
  SPORTS: 'sports',
  BOOKINGS: 'bookings',
  APPLICATIONS: 'partnerApplications',
  SLOTS: 'slots',
  REVIEWS: 'reviews',
  CONTACT: 'contactInquiries',
  DISPUTES: 'disputes'
};

/**
 * Build a deterministic, cross-device Firestore document ID for a turf + date + slot timing
 */
export const buildSlotLockId = (turfId, dateStr, slotTime) => {
  const cleanTurf = String(turfId || 'turf').replace(/[^a-zA-Z0-9_-]/g, '_');
  const normDate = normalizeDateString(dateStr).replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanSlot = String(slotTime || 'slot').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${cleanTurf}__${normDate}__${cleanSlot}`;
};

/**
 * Subscribe to real-time updates for a Firestore collection across all connected devices
 */
export const subscribeToCollection = (collectionName, onData, onError = null) => {
  if (!isFirebaseConfigured()) {
    return () => {};
  }
  try {
    const collRef = collection(db, collectionName);
    return onSnapshot(
      collRef,
      (snapshot) => {
        const docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        onData(docs);
      },
      (err) => {
        console.warn(`[Firestore] Snapshot listener error on ${collectionName}:`, err);
        if (onError) onError(err);
      }
    );
  } catch (error) {
    console.warn(`[Firestore] Failed to attach listener on ${collectionName}:`, error);
    return () => {};
  }
};

/**
 * Atomically lock a deterministic slot document and create the booking inside a Firestore transaction.
 * Guarantees only ONE device/player wins when multiple devices try to book the exact same slot simultaneously.
 */
export const createAtomicBookingWithLock = async (bookingData) => {
  const slotTime = bookingData.timeSlot || bookingData.slot;
  const normDate = normalizeDateString(bookingData.date);
  const bookingId = bookingData.bookingId || bookingData.id || ('PS-' + Math.floor(100000 + Math.random() * 900000));
  const slotLockId = buildSlotLockId(bookingData.turfId, normDate, slotTime);

  if (!isFirebaseConfigured()) {
    return { ...bookingData, id: bookingId, bookingId, date: normDate, slotLockId };
  }

  // 1. Pre-check existing bookings collection for any historical reservation without a slotLock doc
  const existingBookingsQ = query(
    collection(db, COLLECTIONS.BOOKINGS),
    where('turfId', '==', bookingData.turfId),
    where('date', '==', normDate)
  );
  const existingSnap = await getDocs(existingBookingsQ);
  const alreadyBookedLegacy = existingSnap.docs.some((d) => {
    const b = d.data();
    const bSlot = b.timeSlot || b.slot;
    const activeStatus = b.status && b.status.toLowerCase() !== 'cancelled';
    return activeStatus && bSlot === slotTime;
  });

  if (alreadyBookedLegacy) {
    throw new Error(`RACE_LOST: Slot "${slotTime}" on ${normDate} is already booked by another player.`);
  }

  const slotLockRef = doc(db, COLLECTIONS.SLOTS, slotLockId);
  const bookingRef = doc(db, COLLECTIONS.BOOKINGS, bookingId);

  // 2. Serializable Firestore transaction to claim the deterministic slot lock
  const committedPayload = await runTransaction(db, async (transaction) => {
    const slotSnap = await transaction.get(slotLockRef);
    if (slotSnap.exists()) {
      const lockData = slotSnap.data();
      const lockStatus = (lockData?.status || '').toLowerCase();
      if (lockStatus === 'booked' || lockStatus === 'blocked' || lockStatus === 'maintenance') {
        throw new Error(
          lockStatus === 'booked'
            ? `RACE_LOST: Slot "${slotTime}" was just reserved by another player on another device.`
            : `Slot "${slotTime}" is currently ${lockData.status} and unavailable for booking.`
        );
      }
    }

    const bookingPayload = {
      ...bookingData,
      id: bookingId,
      bookingId,
      date: normDate,
      timeSlot: slotTime,
      slot: slotTime,
      slotLockId,
      status: bookingData.status || 'Confirmed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    const lockPayload = {
      id: slotLockId,
      turfId: bookingData.turfId,
      date: normDate,
      timeSlot: slotTime,
      status: 'Booked',
      bookingId,
      bookedByUserId: bookingData.userId || 'user',
      bookedByName: bookingData.userName || 'Player',
      updatedAt: serverTimestamp(),
      createdAt: slotSnap.exists() ? (slotSnap.data().createdAt || serverTimestamp()) : serverTimestamp()
    };

    transaction.set(slotLockRef, lockPayload);
    transaction.set(bookingRef, bookingPayload);

    return {
      ...bookingData,
      id: bookingId,
      bookingId,
      date: normDate,
      timeSlot: slotTime,
      slot: slotTime,
      slotLockId
    };
  });

  return committedPayload;
};

/**
 * Update or release a deterministic slot lock document in Firestore (used on cancel/delete/owner block)
 */
export const setSlotLockState = async (turfId, dateStr, slotTime, status = 'Available', extra = {}) => {
  if (!isFirebaseConfigured() || !turfId || !dateStr || !slotTime) return null;
  const normDate = normalizeDateString(dateStr);
  const slotLockId = buildSlotLockId(turfId, normDate, slotTime);
  try {
    const lockRef = doc(db, COLLECTIONS.SLOTS, slotLockId);
    const payload = {
      id: slotLockId,
      turfId,
      date: normDate,
      timeSlot: slotTime,
      status,
      ...extra,
      updatedAt: serverTimestamp()
    };
    if (status === 'Available') {
      const existingSnap = await getDoc(lockRef);
      if (!existingSnap.exists()) {
        return payload;
      }
      await updateDoc(lockRef, payload);
      return payload;
    }
    await setDoc(lockRef, payload, { merge: true });
    return payload;
  } catch (error) {
    console.warn(`[Firestore] Error updating slot lock ${slotLockId}:`, error);
    throw error;
  }
};

/**
 * Find and update a booking document by document ID or bookingId field
 */
export const updateBookingDocByAnyId = async (id, data, bookingRecord = null) => {
  if (!isFirebaseConfigured()) return { id, ...data };
  const candidateIds = Array.from(new Set([
    bookingRecord?.id,
    id,
    bookingRecord?.bookingId
  ].filter(Boolean)));

  for (const docId of candidateIds) {
    try {
      const docRef = doc(db, COLLECTIONS.BOOKINGS, docId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const payload = { ...data, updatedAt: serverTimestamp() };
        await updateDoc(docRef, payload);
        return { id: docId, ...payload };
      }
    } catch (error) {
      if (error?.code !== 'not-found') {
        console.error(`[Firestore] Error updating booking ${docId}:`, error);
        throw error;
      }
    }
  }

  // Fallback query by bookingId field in case document was created with an auto-generated ID
  const lookupBookingId = bookingRecord?.bookingId || id;
  if (lookupBookingId) {
    const q = query(collection(db, COLLECTIONS.BOOKINGS), where('bookingId', '==', lookupBookingId));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const targetDoc = snap.docs[0];
      const payload = { ...data, updatedAt: serverTimestamp() };
      await updateDoc(targetDoc.ref, payload);
      return { id: targetDoc.id, ...payload };
    }
  }

  // Seed/local-only booking not stored in Firestore
  return { id, ...data, localOnly: true };
};

/**
 * Generic Fetch all documents from a Firestore collection
 */
export const getCollectionDocs = async (collectionName, queryConstraints = []) => {
  if (!isFirebaseConfigured()) return [];
  try {
    const collRef = collection(db, collectionName);
    const q = query(collRef, ...queryConstraints);
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.warn(`[Firestore] Error fetching collection ${collectionName}:`, error);
    return [];
  }
};

/**
 * Fetch a single document by ID
 */
export const getDocById = async (collectionName, id) => {
  if (!isFirebaseConfigured() || !id) return null;
  try {
    const docRef = doc(db, collectionName, id);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
  } catch (error) {
    console.warn(`[Firestore] Error fetching doc ${collectionName}/${id}:`, error);
    return null;
  }
};

/**
 * Create a new document in Firestore
 */
export const createFirestoreDoc = async (collectionName, data, customId = null) => {
  if (!isFirebaseConfigured()) {
    return { id: customId || ('doc-' + Date.now()), ...data };
  }
  try {
    const payload = {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    if (customId) {
      const docRef = doc(db, collectionName, customId);
      await setDoc(docRef, payload);
      return { id: customId, ...payload };
    } else {
      const collRef = collection(db, collectionName);
      const docRef = await addDoc(collRef, payload);
      return { id: docRef.id, ...payload };
    }
  } catch (error) {
    console.error(`[Firestore] Error creating doc in ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Update an existing document in Firestore
 */
export const updateFirestoreDoc = async (collectionName, id, data) => {
  if (!isFirebaseConfigured()) return { id, ...data };
  try {
    const docRef = doc(db, collectionName, id);
    const payload = {
      ...data,
      updatedAt: serverTimestamp()
    };
    await updateDoc(docRef, payload);
    return { id, ...payload };
  } catch (error) {
    console.error(`[Firestore] Error updating doc in ${collectionName}/${id}:`, error);
    throw error;
  }
};

/**
 * Delete a document from Firestore
 */
export const deleteFirestoreDoc = async (collectionName, id) => {
  if (!isFirebaseConfigured()) return true;
  try {
    const docRef = doc(db, collectionName, id);
    await deleteDoc(docRef);
    return true;
  } catch (error) {
    console.error(`[Firestore] Error deleting doc from ${collectionName}/${id}:`, error);
    throw error;
  }
};
