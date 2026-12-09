import React, { useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const Navbar = () => {
  const { currentUser, logout } = useAuth();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Hide the consumer navbar on dedicated SaaS console/dashboard pages
  const isConsoleRoute = pathname.startsWith('/owner/dashboard') ||
                         pathname.startsWith('/admin/dashboard') ||
                         pathname.startsWith('/admin/owner-requests');

  if (isConsoleRoute) {
    return null;
  }

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    showToast('Logged out successfully', 'info');
    navigate('/');
  };

  return (
    <>
      <header className="navbar">
        <div className="container navbar-container">
          <Link to="/" className="logo">
            <div className="logo-badge">⚡</div>
            <span>PlaySlot<span className="brand-dot">.</span></span>
          </Link>

          <ul className={`nav-menu ${mobileOpen ? 'active' : ''}`}>
            <li>
              <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileOpen(false)}>
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/sports" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileOpen(false)}>
                Sports
              </NavLink>
            </li>
            <li>
              <NavLink to="/venues" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileOpen(false)}>
                Turfs & Arenas
              </NavLink>
            </li>

            {/* Role-Specific Console Quick Links */}
            {currentUser?.role === 'turf_owner' && (
              <li>
                <NavLink
                  to="/owner/dashboard"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  onClick={() => setMobileOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    color: '#16A34A',
                    background: 'rgba(34, 197, 94, 0.12)',
                    padding: '6px 14px',
                    borderRadius: '20px',
                    fontWeight: '800'
                  }}
                >
                  <span>🏟️</span> Owner Console
                </NavLink>
              </li>
            )}

            {currentUser?.role === 'admin' && (
              <li>
                <NavLink
                  to="/admin/dashboard"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  onClick={() => setMobileOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    color: '#DC2626',
                    background: 'rgba(239, 68, 68, 0.12)',
                    padding: '6px 14px',
                    borderRadius: '20px',
                    fontWeight: '800'
                  }}
                >
                  <span>🛡️</span> Super Admin
                </NavLink>
              </li>
            )}

            {(!currentUser || currentUser.role === 'user') && (
              <li>
                <NavLink to="/my-bookings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileOpen(false)}>
                  My Bookings
                </NavLink>
              </li>
            )}

            <li>
              <NavLink to="/contact" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileOpen(false)}>
                Contact
              </NavLink>
            </li>
            {currentUser ? (
              <>
                <li className="mobile-only-nav-item">
                  <NavLink
                    to={currentUser.role === 'admin' ? '/admin/dashboard' : (currentUser.role === 'turf_owner' ? '/owner/dashboard' : '/profile')}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                    onClick={() => setMobileOpen(false)}
                  >
                    {currentUser.role === 'admin' ? 'Admin Console' : (currentUser.role === 'turf_owner' ? 'Owner Dashboard' : 'My Profile')}
                  </NavLink>
                </li>
                <li className="mobile-only-nav-item">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      handleLogout();
                    }}
                    className="btn btn-outline-dark btn-sm"
                    style={{ width: '100%' }}
                  >
                    Logout
                  </button>
                </li>
              </>
            ) : (
              <>
                <li className="mobile-only-nav-item">
                  <NavLink to="/login" className="btn btn-outline-dark btn-sm" style={{ width: '100%' }} onClick={() => setMobileOpen(false)}>
                    Login
                  </NavLink>
                </li>
                <li className="mobile-only-nav-item">
                  <NavLink to="/register" className="btn btn-primary btn-sm" style={{ width: '100%' }} onClick={() => setMobileOpen(false)}>
                    Sign Up
                  </NavLink>
                </li>
              </>
            )}
          </ul>

          <div className="nav-actions">
            {currentUser ? (
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <Link
                  to={currentUser.role === 'admin' ? '/admin/dashboard' : (currentUser.role === 'turf_owner' ? '/owner/dashboard' : '/profile')}
                  className="user-profile-menu"
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}
                >
                  <img
                    src={currentUser.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'}
                    alt={currentUser.name}
                    className="avatar-sm"
                  />
                  <div className="user-profile-info-col" style={{ display: 'flex', flexDirection: 'column', lineHeight: '1.2', minWidth: 0 }}>
                    <span className="user-profile-name" style={{ fontSize: '0.88rem', fontWeight: '800', color: 'var(--text-dark)' }}>
                      {currentUser.name?.split(' ')[0] || 'User'}
                    </span>
                    {currentUser.role === 'admin' && (
                      <span style={{ fontSize: '0.62rem', fontWeight: '800', color: '#DC2626', letterSpacing: '0.5px' }}>
                        ADMIN
                      </span>
                    )}
                    {currentUser.role === 'turf_owner' && (
                      <span style={{ fontSize: '0.62rem', fontWeight: '800', color: '#16A34A', letterSpacing: '0.5px' }}>
                        OWNER
                      </span>
                    )}
                  </div>
                </Link>
                <button onClick={handleLogout} className="btn btn-outline-dark btn-sm desktop-only-action" title="Log Out">
                  Logout
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <Link to="/login" className="btn btn-outline-dark btn-sm">Login</Link>
                <Link to="/register" className="btn btn-primary btn-sm desktop-only-action">Sign Up</Link>
              </div>
            )}

            <button className="mobile-toggle" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle navigation">
              {mobileOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Bar */}
      <nav className="mobile-bottom-nav">
        <NavLink to="/" className={({ isActive }) => `mobile-bottom-nav-item ${isActive ? 'active' : ''}`}>
          <span className="icon">🏠</span>
          <span>Home</span>
        </NavLink>
        <NavLink to="/sports" className={({ isActive }) => `mobile-bottom-nav-item ${isActive ? 'active' : ''}`}>
          <span className="icon">🏆</span>
          <span>Sports</span>
        </NavLink>
        <NavLink to="/venues" className={({ isActive }) => `mobile-bottom-nav-item ${isActive ? 'active' : ''}`}>
          <span className="icon">🏟️</span>
          <span>Turfs</span>
        </NavLink>
        {currentUser?.role === 'turf_owner' ? (
          <NavLink to="/owner/dashboard" className={({ isActive }) => `mobile-bottom-nav-item ${isActive ? 'active' : ''}`}>
            <span className="icon">⚙️</span>
            <span>Console</span>
          </NavLink>
        ) : currentUser?.role === 'admin' ? (
          <NavLink to="/admin/dashboard" className={({ isActive }) => `mobile-bottom-nav-item ${isActive ? 'active' : ''}`}>
            <span className="icon">🛡️</span>
            <span>Admin</span>
          </NavLink>
        ) : (
          <NavLink to="/my-bookings" className={({ isActive }) => `mobile-bottom-nav-item ${isActive ? 'active' : ''}`}>
            <span className="icon">🎟️</span>
            <span>Bookings</span>
          </NavLink>
        )}
        <NavLink
          to={currentUser?.role === 'admin' ? '/admin/dashboard' : (currentUser?.role === 'turf_owner' ? '/owner/dashboard' : '/profile')}
          className={({ isActive }) => `mobile-bottom-nav-item ${isActive ? 'active' : ''}`}
        >
          <span className="icon">👤</span>
          <span>{currentUser?.role === 'admin' ? 'Admin' : (currentUser?.role === 'turf_owner' ? 'Owner' : 'Profile')}</span>
        </NavLink>
      </nav>
    </>
  );
};

export default Navbar;
