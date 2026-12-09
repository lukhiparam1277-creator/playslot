import {
  COLLECTIONS,
  getCollectionDocs,
  getDocById,
  createAtomicBookingWithLock,
  setSlotLockState,
  updateBookingDocByAnyId,
  updateFirestoreDoc,
  deleteFirestoreDoc
} from '../firebase/firestore';
import { defaultBookings } from '../data/initialData';

export const bookingService = {
  async getAllBookings() {
    const docs = await getCollectionDocs(COLLECTIONS.BOOKINGS);
    return docs.length ? docs : defaultBookings;
  },

  async getBookingById(id) {
    const booking = await getDocById(COLLECTIONS.BOOKINGS, id);
    if (booking) return booking;
    return defaultBookings.find(b => b.id === id || b.bookingId === id) || null;
  },

  async createBooking(bookingData) {
    const bookingId = bookingData.bookingId || ('PS-' + Math.floor(100000 + Math.random() * 900000));
    const payload = {
      ...bookingData,
      id: bookingId,
      bookingId,
      status: bookingData.status || 'Confirmed',
      createdAt: bookingData.createdAt || new Date().toISOString()
    };
    return await createAtomicBookingWithLock(payload);
  },

  async updateBooking(id, bookingData, bookingRecord = null) {
    return await updateBookingDocByAnyId(id, bookingData, bookingRecord);
  },

  async cancelBooking(id, bookingRecord = null) {
    const res = await updateBookingDocByAnyId(id, { status: 'Cancelled' }, bookingRecord);
    if (bookingRecord?.turfId && bookingRecord?.date && (bookingRecord?.timeSlot || bookingRecord?.slot)) {
      await setSlotLockState(
        bookingRecord.turfId,
        bookingRecord.date,
        bookingRecord.timeSlot || bookingRecord.slot,
        'Available',
        { bookingId: null, bookedByUserId: null, bookedByName: null }
      ).catch((err) => {
        console.warn('[Firestore] Slot lock release warning:', err);
      });
    }
    return res;
  },

  async releaseSlotLock(turfId, dateStr, slotTime) {
    return await setSlotLockState(turfId, dateStr, slotTime, 'Available', {
      bookingId: null,
      bookedByUserId: null,
      bookedByName: null
    });
  },

  async setSlotLock(turfId, dateStr, slotTime, status, extra = {}) {
    return await setSlotLockState(turfId, dateStr, slotTime, status, extra);
  },

  async deleteBooking(id, bookingRecord = null) {
    const res = await deleteFirestoreDoc(COLLECTIONS.BOOKINGS, id);
    if (bookingRecord?.turfId && bookingRecord?.date && (bookingRecord?.timeSlot || bookingRecord?.slot)) {
      await setSlotLockState(
        bookingRecord.turfId,
        bookingRecord.date,
        bookingRecord.timeSlot || bookingRecord.slot,
        'Available',
        { bookingId: null, bookedByUserId: null, bookedByName: null }
      );
    }
    return res;
  }
};

export default bookingService;
