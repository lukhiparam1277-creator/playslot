import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';

export const AnnouncementBanner = () => {
  const { pathname } = useLocation();
  const { announcements, adminSettings } = useData();
  const { currentUser } = useAuth();
  const [dismissedIds, setDismissedIds] = useState([]);

  const isDashboardRoute = pathname.startsWith('/owner/dashboard') || pathname.startsWith('/admin');
  if (isDashboardRoute) {
    return null;
  }

  // 1. Emergency Platform Notice (from Admin Settings)
  const emergencyNotice = adminSettings?.emergencyNotice?.trim();

  // 2. Filter Active Announcements for this audience
  const role = currentUser?.role || 'user';
  const targetAudience = role === 'turf_owner' ? 'turf_owners' : (role === 'admin' ? 'admin' : 'players');

  const visibleAnnouncements = (announcements || []).filter(ann => {
    if (ann.status !== 'Active') return false;
    if (dismissedIds.includes(ann.id)) return false;
    if (ann.target === 'all') return true;
    if (ann.target === targetAudience) return true;
    if (role === 'admin') return true; // Super admin sees all
    return false;
  });

  const handleDismiss = (id) => {
    setDismissedIds(prev => [...prev, id]);
  };

  if (!emergencyNotice && visibleAnnouncements.length === 0) {
    return null;
  }

  return (
    <div style={{ width: '100%', zIndex: 1200, display: 'flex', flexDirection: 'column' }}>
      {/* Global Emergency Notice from Platform Settings */}
      {emergencyNotice && !dismissedIds.includes('emergency-notice') && (
        <div
          style={{
            background: '#DC2626',
            color: '#FFFFFF',
            padding: '10px 18px',
            fontSize: '0.88rem',
            fontWeight: '700',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            boxShadow: '0 2px 10px rgba(220, 38, 38, 0.3)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, justifyContent: 'center' }}>
            <span style={{ fontSize: '1.2rem' }}>🚨</span>
            <span>{emergencyNotice}</span>
          </div>
          <button
            onClick={() => handleDismiss('emergency-notice')}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: 'none',
              color: '#FFFFFF',
              borderRadius: '6px',
              padding: '2px 8px',
              cursor: 'pointer',
              fontWeight: '800',
              fontSize: '0.85rem'
            }}
            title="Dismiss notice"
          >
            ✕
          </button>
        </div>
      )}

      {/* Broadcast Announcements */}
      {visibleAnnouncements.slice(0, 2).map((ann) => {
        let bg = '#1E3A8A';
        let text = '#FFFFFF';
        let icon = '📢';

        if (ann.type === 'warning') {
          bg = '#92400E';
          icon = '⚠️';
        } else if (ann.type === 'maintenance') {
          bg = '#581C87';
          icon = '🛠️';
        } else if (ann.type === 'urgent') {
          bg = '#991B1B';
          icon = '🔥';
        } else if (ann.type === 'info') {
          bg = '#065F46';
          icon = '🏆';
        }

        return (
          <div
            key={ann.id}
            style={{
              background: bg,
              color: text,
              padding: '9px 18px',
              fontSize: '0.85rem',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.12)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
              <span style={{ fontSize: '1.1rem' }}>{icon}</span>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <strong style={{ textDecoration: 'underline' }}>{ann.title}:</strong>
                <span>{ann.message}</span>
              </div>
            </div>
            <button
              onClick={() => handleDismiss(ann.id)}
              style={{
                background: 'rgba(255, 255, 255, 0.2)',
                border: 'none',
                color: '#FFFFFF',
                borderRadius: '6px',
                padding: '2px 8px',
                cursor: 'pointer',
                fontWeight: '800',
                fontSize: '0.8rem',
                flexShrink: 0
              }}
              title="Dismiss banner"
            >
              ✕
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default AnnouncementBanner;

