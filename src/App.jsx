import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';
import AnnouncementBanner from './components/common/AnnouncementBanner';
import SeoManager from './components/common/SeoManager';

const lazyNamed = (loader, exportName) =>
  lazy(() => loader().then((m) => ({ default: m[exportName] || m.default })));

// Public & Customer Pages (Code-Split)
const Home = lazyNamed(() => import('./pages/Home'), 'Home');
const Sports = lazyNamed(() => import('./pages/Sports'), 'Sports');
const Venues = lazyNamed(() => import('./pages/Venues'), 'Venues');
const VenueDetail = lazyNamed(() => import('./pages/VenueDetail'), 'VenueDetail');
const BookingSuccess = lazyNamed(() => import('./pages/BookingSuccess'), 'BookingSuccess');
const MyBookings = lazyNamed(() => import('./pages/MyBookings'), 'MyBookings');
const Profile = lazyNamed(() => import('./pages/Profile'), 'Profile');
const Login = lazyNamed(() => import('./pages/Login'), 'Login');
const Register = lazyNamed(() => import('./pages/Register'), 'Register');
const Contact = lazyNamed(() => import('./pages/Contact'), 'Contact');
const About = lazyNamed(() => import('./pages/About'), 'About');
const PrivacyPolicy = lazyNamed(() => import('./pages/PrivacyPolicy'), 'PrivacyPolicy');
const Terms = lazyNamed(() => import('./pages/Terms'), 'Terms');
const RefundPolicy = lazyNamed(() => import('./pages/RefundPolicy'), 'RefundPolicy');
const NotFound = lazyNamed(() => import('./pages/NotFound'), 'NotFound');
const ServerError = lazyNamed(() => import('./pages/ServerError'), 'ServerError');

// Owner Pages
const OwnerApply = lazyNamed(() => import('./pages/owner/OwnerApply'), 'OwnerApply');
const OwnerStatus = lazyNamed(() => import('./pages/owner/OwnerStatus'), 'OwnerStatus');
const OwnerLogin = lazyNamed(() => import('./pages/owner/OwnerLogin'), 'OwnerLogin');
const OwnerDashboard = lazyNamed(() => import('./pages/owner/OwnerDashboard'), 'OwnerDashboard');

// Admin Pages
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminOwnerRequests = lazy(() => import('./pages/admin/AdminOwnerRequests'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const PageLoader = () => (
  <div style={{ minHeight: '55vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
    <div className="loader-spinner"></div>
    <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: '600' }}>Loading PlaySlot...</span>
  </div>
);

export default function App() {
  return (
    <div className="app-container" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <ScrollToTop />
      <SeoManager />
      <AnnouncementBanner />
      <Navbar />

      <main style={{ flex: 1 }}>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public & Customer Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/sports" element={<Sports />} />
            <Route path="/venues" element={<Venues />} />
            <Route path="/venues/:id" element={<VenueDetail />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/about" element={<About />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/refund-policy" element={<RefundPolicy />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/500" element={<ServerError />} />

            {/* User Protected Routes */}
            <Route
              path="/booking-success"
              element={
                <ProtectedRoute>
                  <BookingSuccess />
                </ProtectedRoute>
              }
            />
            <Route
              path="/booking/success"
              element={
                <ProtectedRoute>
                  <BookingSuccess />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-bookings"
              element={
                <ProtectedRoute>
                  <MyBookings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />

            {/* Turf Owner Routes */}
            <Route path="/owner/apply" element={<OwnerApply />} />
            <Route path="/owner/status" element={<OwnerStatus />} />
            <Route path="/owner/login" element={<OwnerLogin />} />
            <Route
              path="/owner/dashboard"
              element={
                <ProtectedRoute allowedRoles={['turf_owner', 'admin']}>
                  <OwnerDashboard />
                </ProtectedRoute>
              }
            />

            {/* Super Admin Routes */}
            <Route path="/admin" element={<AdminLogin />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/owner-requests"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminOwnerRequests />
                </ProtectedRoute>
              }
            />

            {/* 404 Fallback */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
