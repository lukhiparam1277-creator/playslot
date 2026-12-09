import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  sanitizeInput,
  isValidEmail,
  isValidPhone,
  hashPasswordSHA256,
  checkRateLimit,
  recordFailedAttempt,
  resetRateLimit
} from '../src/utils/securityUtils.js';
import {
  normalizeDateString,
  getLocalDateString,
  isPastDate,
  isPastSlot,
  isBookingExpired
} from '../src/utils/dateUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

describe('Security & Quality Audit Regression Test Suite', () => {

  describe('1. Security Rules Audit', () => {
    const firestoreRules = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf8');
    const storageRules = fs.readFileSync(path.join(rootDir, 'storage.rules'), 'utf8');

    it('should NOT allow unauthenticated public read on partnerApplications', () => {
      assert.doesNotMatch(firestoreRules, /allow read:\s*if isAuthenticated\(\) \|\| true;/);
      assert.match(firestoreRules, /match \/partnerApplications\/\{appId\}/);
      assert.match(firestoreRules, /isAdmin\(\)/);
    });

    it('should enforce booking ownership on create to prevent IDOR spoofing', () => {
      assert.match(firestoreRules, /match \/bookings\/\{bookingId\}/);
      assert.match(firestoreRules, /allow create:\s*if isAuthenticated\(\) && request\.resource\.data\.userId == request\.auth\.uid;/);
    });

    it('should restrict user profile reads to owners or admins', () => {
      assert.match(firestoreRules, /match \/users\/\{userId\}/);
      assert.match(firestoreRules, /allow read:\s*if isOwner\(userId\) \|\| isAdmin\(\);/);
    });

    it('should enforce image MIME type checks and authenticated uploads in storage.rules', () => {
      assert.match(storageRules, /request\.resource\.contentType\.matches\('image\/\.\*'\)/);
      assert.match(storageRules, /request\.resource\.size < 5 \* 1024 \* 1024/);
    });
  });

  describe('2. Deployment Configuration & Security Headers Audit', () => {
    const netlifyToml = fs.readFileSync(path.join(rootDir, 'netlify.toml'), 'utf8');
    const publicRedirects = fs.readFileSync(path.join(rootDir, 'public', '_redirects'), 'utf8');

    it('should publish dist directory and run npm run build in netlify.toml', () => {
      assert.match(netlifyToml, /publish\s*=\s*"dist"/);
      assert.match(netlifyToml, /command\s*=\s*"npm run build"/);
    });

    it('should include critical security headers in netlify.toml', () => {
      assert.match(netlifyToml, /X-Frame-Options\s*=\s*"DENY"/);
      assert.match(netlifyToml, /X-Content-Type-Options\s*=\s*"nosniff"/);
      assert.match(netlifyToml, /Referrer-Policy\s*=\s*"strict-origin-when-cross-origin"/);
      assert.match(netlifyToml, /Content-Security-Policy/);
    });

    it('should configure SPA catch-all redirect to /index.html', () => {
      assert.match(netlifyToml, /from\s*=\s*"\/\*"\s*\n\s*to\s*=\s*"\/index\.html"\s*\n\s*status\s*=\s*200/);
      assert.match(publicRedirects, /\/\*\s+\/index\.html\s+200/);
    });
  });

  describe('3. Core Data Consistency & Bug Fix Audit', () => {
    const adminDashboard = fs.readFileSync(path.join(rootDir, 'src', 'pages', 'admin', 'AdminDashboard.jsx'), 'utf8');
    const adminOwnerRequests = fs.readFileSync(path.join(rootDir, 'src', 'pages', 'admin', 'AdminOwnerRequests.jsx'), 'utf8');
    const adminLogin = fs.readFileSync(path.join(rootDir, 'src', 'pages', 'admin', 'AdminLogin.jsx'), 'utf8');
    const venueDetail = fs.readFileSync(path.join(rootDir, 'src', 'pages', 'VenueDetail.jsx'), 'utf8');
    const myBookings = fs.readFileSync(path.join(rootDir, 'src', 'pages', 'MyBookings.jsx'), 'utf8');
    const dataContext = fs.readFileSync(path.join(rootDir, 'src', 'context', 'DataContext.jsx'), 'utf8');

    it('AdminDashboard calculates revenue with totalAmount || amount', () => {
      assert.match(adminDashboard, /Number\(b\.totalAmount \|\| b\.amount\)/);
    });

    it('AdminDashboard displays timeSlot || slot for bookings', () => {
      assert.match(adminDashboard, /b\.timeSlot \|\| b\.slot/);
    });

    it('AdminDashboard creates turfs with status Approved to show in catalog', () => {
      assert.match(adminDashboard, /status:\s*'Approved'/);
    });

    it('AdminLogin awaits login with valid parameters and checks res.success', () => {
      assert.match(adminLogin, /const res = await login\(/);
      assert.match(adminLogin, /res && res\.success !== false/);
    });

    it('AdminOwnerRequests awaits updateApplicationStatus without duplicate addTurf call', () => {
      assert.match(adminOwnerRequests, /await updateApplicationStatus\(app\.id/);
      assert.doesNotMatch(adminOwnerRequests, /addTurf\(\{\s*name:\s*app\.turfName/);
    });

    it('VenueDetail awaits createBooking before navigating to booking-success', () => {
      assert.match(venueDetail, /const newBooking = await createBooking\(bookingPayload\);/);
      assert.match(venueDetail, /navigate\('\/booking-success', \{ state: \{ booking: newBooking \} \}\);/);
    });

    it('MyBookings does not leak bookings to unauthenticated guests', () => {
      assert.doesNotMatch(myBookings, /userEmail === currentUser\?\.email \|\| !currentUser/);
    });

    it('DataContext provides updateApplicationStatus function', () => {
      assert.match(dataContext, /const updateApplicationStatus = async/);
      assert.match(dataContext, /updateApplicationStatus,/);
    });
  });

  describe('4. SEO and Static Directives', () => {
    it('public/robots.txt blocks private routes and allows public catalog', () => {
      const robots = fs.readFileSync(path.join(rootDir, 'public', 'robots.txt'), 'utf8');
      assert.match(robots, /Disallow: \/admin/);
      assert.match(robots, /Disallow: \/my-bookings/);
      assert.match(robots, /Allow: \/venues/);
    });

    it('public/sitemap.xml lists primary website pages', () => {
      const sitemap = fs.readFileSync(path.join(rootDir, 'public', 'sitemap.xml'), 'utf8');
      assert.match(sitemap, /<loc>https:\/\/playslot-app\.netlify\.app\/venues<\/loc>/);
      assert.match(sitemap, /<loc>https:\/\/playslot-app\.netlify\.app\/sports<\/loc>/);
    });
  });

  describe('5. Slot Booking Integrity & Owner Immutability Audit', () => {
    const ownerDashboard = fs.readFileSync(path.join(rootDir, 'src', 'pages', 'owner', 'OwnerDashboard.jsx'), 'utf8');
    const slotPicker = fs.readFileSync(path.join(rootDir, 'src', 'components', 'turfs', 'SlotPicker.jsx'), 'utf8');
    const venueDetail = fs.readFileSync(path.join(rootDir, 'src', 'pages', 'VenueDetail.jsx'), 'utf8');
    const dataContext = fs.readFileSync(path.join(rootDir, 'src', 'context', 'DataContext.jsx'), 'utf8');

    it('DataContext provides isSlotBooked and rejects double bookings', () => {
      assert.match(dataContext, /const isSlotBooked = \(turfId, dateStr, slotTime\) =>/);
      assert.match(dataContext, /isSlotBooked\(bookingData\.turfId, bookingData\.date, slotTime\)/);
    });

    it('DataContext protects booked slots from owner edit, delete, or state alter', () => {
      assert.match(dataContext, /if \(isSlotBooked\(turfId, dateStr, slotTime\)\)/);
      assert.match(dataContext, /if \(isSlotBooked\(turfId, dateStr, slotIdentifier\)\)/);
      assert.match(dataContext, /if \(isSlotBooked\(turfId, dateStr, slotTime\) && newStatus !== 'Booked'\)/);
    });

    it('OwnerDashboard locks booked slots and disables owner editing/deleting', () => {
      assert.match(ownerDashboard, /🔒 Locked/);
      assert.match(ownerDashboard, /Non-Editable/);
      assert.match(ownerDashboard, /isSlotBooked\(selectedTurfId, selectedDate, originalSlotTime\)/);
      assert.match(ownerDashboard, /isSlotBooked\(selectedTurfId, selectedDate, time\)/);
    });

    it('SlotPicker renders booked slots as unavailable and disabled for other players', () => {
      assert.match(slotPicker, /isBooked \? 'booked'/);
      assert.match(slotPicker, /● Booked/);
    });

    it('VenueDetail checks slot availability before checkout', () => {
      assert.match(venueDetail, /targetSlot\.status !== 'Available'/);
    });

    it('DataContext implements atomic storage lock and inter-tab concurrency broadcasting', () => {
      assert.match(dataContext, /playslot_realtime_events/);
      assert.match(dataContext, /alreadyBookedInStorage/);
      assert.match(dataContext, /RACE_LOST/);
    });

    it('VenueDetail actively watches concurrent bookings and notifies player on race loss', () => {
      assert.match(venueDetail, /Concurrency Watcher/);
      assert.match(venueDetail, /Booking Race/);
    });

    it('OwnerDashboard, SlotPicker, and DataContext block past date selections and expired slots', () => {
      assert.match(ownerDashboard, /min=\{getLocalDateString\(\)\}/);
      assert.match(ownerDashboard, /isPastDate\(selectedDate\)/);
      assert.match(slotPicker, /isPastSlot/);
      assert.match(venueDetail, /isPastDate\(selectedDate\)/);
      assert.match(dataContext, /date < todayStr/);
    });

    it('implements server-side Firestore transaction slot locks and cross-device onSnapshot sync', () => {
      const firestoreJs = fs.readFileSync(path.join(rootDir, 'src', 'firebase', 'firestore.js'), 'utf8');
      assert.match(firestoreJs, /runTransaction/);
      assert.match(firestoreJs, /createAtomicBookingWithLock/);
      assert.match(firestoreJs, /subscribeToCollection/);
      assert.match(firestoreJs, /buildSlotLockId/);
      assert.match(dataContext, /subscribeToCollection\(COLLECTIONS\.BOOKINGS/);
      assert.match(dataContext, /subscribeToCollection\(COLLECTIONS\.SLOTS/);
      assert.match(dataContext, /await bookingService\.createBooking\(newBooking\)/);
      assert.match(venueDetail, /isSubmitting/);
    });

    it('persists booking cancellations across refresh and auto-completes expired bookings', () => {
      const firestoreJs = fs.readFileSync(path.join(rootDir, 'src', 'firebase', 'firestore.js'), 'utf8');
      const authCtx = fs.readFileSync(path.join(rootDir, 'src', 'context', 'AuthContext.jsx'), 'utf8');
      assert.match(firestoreJs, /updateBookingDocByAnyId/);
      assert.match(dataContext, /await bookingService\.cancelBooking\(targetDocId, updated\)/);
      assert.match(dataContext, /BOOKING_CANCELLED/);
      assert.match(dataContext, /promoteExpiredBookings/);
      assert.match(authCtx, /firebaseUserObj\?\.uid/);
    });

    it('filters Venues strictly by sport category and maps sport-specific images', () => {
      const venuesJsx = fs.readFileSync(path.join(rootDir, 'src', 'pages', 'Venues.jsx'), 'utf8');
      const initialData = fs.readFileSync(path.join(rootDir, 'src', 'data', 'initialData.js'), 'utf8');
      const sportImagesJs = fs.readFileSync(path.join(rootDir, 'src', 'utils', 'sportImages.js'), 'utf8');
      assert.match(venuesJsx, /\(t\.sport \|\| ''\)\.trim\(\)\.toLowerCase\(\) === targetSport/);
      assert.doesNotMatch(initialData, /1521537634581-0ddea2efe258/);
      assert.match(sportImagesJs, /sanitizeTurfCategoryAndImages/);
      assert.match(initialData, /id:\s*'turf-8'/);
    });
  });
  describe('6. Super Admin Upgrade & Security Governance Audit', () => {
    const firestoreRules = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf8');
    const adminDashboard = fs.readFileSync(path.join(rootDir, 'src', 'pages', 'admin', 'AdminDashboard.jsx'), 'utf8');
    const dataContext = fs.readFileSync(path.join(rootDir, 'src', 'context', 'DataContext.jsx'), 'utf8');

    it('Firestore rules protect payouts, support disputes, audit logs, and settings', () => {
      assert.match(firestoreRules, /match \/payouts\/\{payoutId\}/);
      assert.match(firestoreRules, /match \/supportDisputes\/\{disputeId\}/);
      assert.match(firestoreRules, /match \/coupons\/\{couponId\}/);
      assert.match(firestoreRules, /match \/announcements\/\{announcementId\}/);
      assert.match(firestoreRules, /match \/auditLogs\/\{logId\}/);
      assert.match(firestoreRules, /allow update, delete: if false;/); // Immutable audit logs
      assert.match(firestoreRules, /match \/settings\/\{settingId\}/);
    });

    it('AdminDashboard provides Financial Governance and verified UTR payout settlement', () => {
      assert.match(adminDashboard, /activeTab === 'finance'/);
      assert.match(adminDashboard, /platformCommissionRate/);
      assert.match(adminDashboard, /processOwnerPayout/);
      assert.match(adminDashboard, /Verified Bank UTR \/ Transaction Reference is mandatory/);
    });

    it('AdminDashboard provides Support Desk, Priority handling, and verified refund references', () => {
      assert.match(adminDashboard, /activeTab === 'support'/);
      assert.match(adminDashboard, /updateDisputeStatus/);
      assert.match(adminDashboard, /Payment Gateway Refund Reference is required/);
    });

    it('AdminDashboard provides client-side CSV exports for Bookings, Users, Turfs, and Finance', () => {
      assert.match(adminDashboard, /activeTab === 'reports'/);
      assert.match(adminDashboard, /downloadCSV\('PlaySlot_Master_Bookings_Report'/);
      assert.match(adminDashboard, /downloadCSV\('PlaySlot_Users_Directory_Report'/);
      assert.match(adminDashboard, /downloadCSV\('PlaySlot_Venues_Catalog_Report'/);
      assert.match(adminDashboard, /downloadCSV\('PlaySlot_Financial_Settlements_Ledger'/);
    });

    it('AdminDashboard provides Emergency Venue Suspension with impact notice and reason', () => {
      assert.match(adminDashboard, /toggleEmergencyVenueSuspension/);
      assert.match(adminDashboard, /handleOpenEmergencyModal/);
      assert.match(adminDashboard, /Please enter a valid reason for emergency suspension/);
    });

    it('AdminDashboard provides Coupons and Announcements management', () => {
      assert.match(adminDashboard, /activeTab === 'coupons'/);
      assert.match(adminDashboard, /addCoupon/);
      assert.match(adminDashboard, /activeTab === 'announcements'/);
      assert.match(adminDashboard, /addAnnouncement/);
    });

    it('DataContext exports all Admin governance methods and states', () => {
      const providerBlock = dataContext.slice(dataContext.indexOf('<DataContext.Provider'));
      assert.match(providerBlock, /payouts,/);
      assert.match(providerBlock, /disputes,/);
      assert.match(providerBlock, /coupons,/);
      assert.match(providerBlock, /announcements,/);
      assert.match(providerBlock, /auditLogs,/);
      assert.match(providerBlock, /adminSettings,/);
      assert.match(providerBlock, /logAdminActivity,/);
      assert.match(providerBlock, /toggleEmergencyVenueSuspension,/);
      assert.match(providerBlock, /updateAdminSettings,/);
      assert.match(providerBlock, /addCoupon,/);
    });
  });

  describe('7. Security Hardening, Performance, Error Pages & Backup Readiness', () => {
    const authContext = fs.readFileSync(path.join(rootDir, 'src', 'context', 'AuthContext.jsx'), 'utf8');
    const appJsx = fs.readFileSync(path.join(rootDir, 'src', 'App.jsx'), 'utf8');
    const mainJsx = fs.readFileSync(path.join(rootDir, 'src', 'main.jsx'), 'utf8');
    const indexCss = fs.readFileSync(path.join(rootDir, 'src', 'index.css'), 'utf8');
    const adminDashboard = fs.readFileSync(path.join(rootDir, 'src', 'pages', 'admin', 'AdminDashboard.jsx'), 'utf8');
    const firestoreRules = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf8');
    const venueDetail = fs.readFileSync(path.join(rootDir, 'src', 'pages', 'VenueDetail.jsx'), 'utf8');

    it('sanitizes XSS payloads and hashes passwords securely with SHA-256', async () => {
      assert.equal(sanitizeInput('<script>alert(1)</script>Hello'), 'Hello');
      assert.equal(sanitizeInput('javascript:alert(1)'), 'alert(1)');
      assert.equal(isValidEmail('player@playslot.com'), true);
      assert.equal(isValidEmail('bad-email'), false);
      assert.equal(isValidPhone('+91 98765 43210'), true);
      assert.equal(isValidPhone('12345'), false);

      const digest = await hashPasswordSHA256('password123');
      assert.ok(digest.length >= 16);
      assert.notEqual(digest, 'password123');
    });

    it('enforces client rate limiting after repeated failed attempts', () => {
      const key = 'test_rate_limit_key';
      resetRateLimit(key);
      assert.equal(checkRateLimit(key).allowed, true);
      for (let i = 0; i < 5; i++) {
        recordFailedAttempt(key, 5, 60000, 60000);
      }
      const blocked = checkRateLimit(key);
      assert.equal(blocked.allowed, false);
      assert.ok(blocked.retryAfterSec >= 1);
      resetRateLimit(key);
    });

    it('normalizes Indian DD-MM-YYYY locale dates and rejects past slots', () => {
      assert.equal(normalizeDateString('30-10-2026'), '2026-10-30');
      assert.equal(isPastDate('2020-01-01'), true);
      assert.equal(isPastSlot('2020-01-01', '08:00 PM - 09:00 PM'), true);
      assert.equal(isBookingExpired('2020-01-01', '08:00 PM - 09:00 PM'), true);
      assert.equal(isBookingExpired('2099-01-01', '08:00 PM - 09:00 PM'), false);
      assert.equal(isBookingExpired(getLocalDateString(), '11:00 PM - 12:00 AM'), false);
    });

    it('configures lazy route code splitting, ErrorBoundary, and 500 error route', () => {
      assert.match(appJsx, /Suspense/);
      assert.match(appJsx, /lazyNamed/);
      assert.match(appJsx, /path="\/500"/);
      assert.match(appJsx, /<AnnouncementBanner \/>/);
      assert.match(mainJsx, /<ErrorBoundary>/);
      assert.ok(fs.existsSync(path.join(rootDir, 'src', 'pages', 'ServerError.jsx')));
    });

    it('enforces overflow-x protection and responsive breakpoints across mobile/tablet/desktop', () => {
      assert.match(indexCss, /overflow-x:\s*hidden/);
      assert.match(indexCss, /@media \(max-width: 1024px\)/);
      assert.match(indexCss, /@media \(max-width: 768px\)/);
      assert.match(indexCss, /@media \(max-width: 480px\)/);
      assert.match(indexCss, /@media \(max-width: 375px\)/);
    });

    it('provides AuthContext rate limiting, Database JSON backup/verify, Test Sandbox Payment & Firestore rules', () => {
      assert.match(authContext, /checkRateLimit/);
      assert.match(authContext, /hashPasswordSHA256/);
      assert.doesNotMatch(authContext, /switchRole/);
      assert.match(authContext, /return null;/);
      assert.match(adminDashboard, /Download Full JSON Backup/);
      assert.match(firestoreRules, /match \/contactInquiries\/\{inquiryId\}/);
      assert.match(venueDetail, /TEST SANDBOX/);
      assert.match(venueDetail, /computePromoDiscount/);
    });

    it('contains zero corrupted minmax(min(100%, ), 1fr) CSS rules across src/', () => {
      const checkDir = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const fullPath = path.join(dir, entry.name);
          if (entry.isDirectory()) checkDir(fullPath);
          else if (entry.name.endsWith('.jsx') || entry.name.endsWith('.css')) {
            const content = fs.readFileSync(fullPath, 'utf8');
            assert.doesNotMatch(content, /minmax\(min\(100%,\s*\)/, `Invalid CSS minmax in ${fullPath}`);
          }
        }
      };
      checkDir(path.join(rootDir, 'src'));
    });
  });

  describe('8. SEO & Business/Legal Readiness Audit', () => {
    const appJsx = fs.readFileSync(path.join(rootDir, 'src', 'App.jsx'), 'utf8');
    const footer = fs.readFileSync(path.join(rootDir, 'src', 'components', 'layout', 'Footer.jsx'), 'utf8');
    const sitemap = fs.readFileSync(path.join(rootDir, 'public', 'sitemap.xml'), 'utf8');

    it('provides About Us, Privacy Policy, Terms & Conditions, and Refund Policy pages and routes', () => {
      assert.ok(fs.existsSync(path.join(rootDir, 'src', 'pages', 'About.jsx')));
      assert.ok(fs.existsSync(path.join(rootDir, 'src', 'pages', 'PrivacyPolicy.jsx')));
      assert.ok(fs.existsSync(path.join(rootDir, 'src', 'pages', 'Terms.jsx')));
      assert.ok(fs.existsSync(path.join(rootDir, 'src', 'pages', 'RefundPolicy.jsx')));
      assert.match(appJsx, /path="\/about"/);
      assert.match(appJsx, /path="\/privacy-policy"/);
      assert.match(appJsx, /path="\/terms"/);
      assert.match(appJsx, /path="\/refund-policy"/);
    });

    it('wires Footer legal links with react-router Links and registers SeoManager', () => {
      assert.match(footer, /to="\/privacy-policy"/);
      assert.match(footer, /to="\/terms"/);
      assert.match(footer, /to="\/refund-policy"/);
      assert.match(footer, /to="\/about"/);
      assert.match(appJsx, /<SeoManager \/>/);
      assert.match(sitemap, /\/privacy-policy/);
      assert.match(sitemap, /\/about/);
    });
  });
});
