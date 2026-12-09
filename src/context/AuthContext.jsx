import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  loginWithFirebase,
  registerWithFirebase,
  logoutFromFirebase,
  subscribeToAuthState
} from '../firebase/auth';
import { isFirebaseConfigured } from '../firebase/config';
import userService from '../services/userService';
import {
  sanitizeInput,
  isValidEmail,
  hashPasswordSHA256,
  checkRateLimit,
  recordFailedAttempt,
  resetRateLimit
} from '../utils/securityUtils';

const AuthContext = createContext(null);
const STORAGE_KEY_AUTH = 'playslot_react_user';
const STORAGE_KEY_USERS = 'playslot_react_users';

const DEMO_CREDENTIALS = {
  'admin@playslot.com': { role: 'admin', password: 'password', name: 'Super Administrator' },
  'owner@playslot.com': { role: 'turf_owner', password: 'password123', name: 'Vikram Malhotra' },
  'user@playslot.com': { role: 'user', password: 'password123', name: 'Rahul Sharma' }
};

export const AuthProvider = ({ children }) => {
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_AUTH);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Auth initial parse error:', e);
    }
    // Start unauthenticated until the user signs in or registers
    return null;
  });

  // Sync to local storage
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(STORAGE_KEY_AUTH);
    }
  }, [currentUser]);

  // Subscribe to Firebase Auth state if configured
  useEffect(() => {
    if (!isFirebaseConfigured()) return;

    const unsubscribe = subscribeToAuthState((firebaseUser) => {
      if (firebaseUser) {
        let role = 'user';
        const normalizedEmail = (firebaseUser.email || '').toLowerCase().trim();
        if (normalizedEmail === 'admin@playslot.com') {
          role = 'admin';
        } else if (normalizedEmail === 'owner@playslot.com') {
          role = 'turf_owner';
        }

        setCurrentUser(prev => ({
          id: firebaseUser.uid,
          uid: firebaseUser.uid,
          name: firebaseUser.displayName || (firebaseUser.email ? firebaseUser.email.split('@')[0] : 'User'),
          email: firebaseUser.email,
          role,
          avatar: firebaseUser.photoURL || prev?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
          city: prev?.city || 'Mumbai'
        }));
      }
    });

    return () => unsubscribe();
  }, []);

  const login = async (arg1, arg2 = 'user', arg3 = '', arg4 = 'password123') => {
    setLoading(true);
    try {
      const email = sanitizeInput(arg1 || '');
      let role = arg2;
      let name = sanitizeInput(arg3 || '');
      let password = arg4;

      // Handle alternate parameter ordering: login(email, password, role)
      if (typeof arg2 === 'string' && (arg3 === 'admin' || arg3 === 'turf_owner' || arg3 === 'user')) {
        password = arg2;
        role = arg3;
        name = '';
      }

      const normalizedEmail = email.toLowerCase();
      if (!isValidEmail(normalizedEmail)) {
        return { success: false, message: 'Please enter a valid email address.' };
      }

      const rateKey = `login_${normalizedEmail}`;
      const rateStatus = checkRateLimit(rateKey, 60000);
      if (!rateStatus.allowed) {
        return {
          success: false,
          message: `Too many failed login attempts. Please wait ${rateStatus.retryAfterSec}s before retrying.`
        };
      }

      // Enforce strict authorization for admin role
      if (role === 'admin' && normalizedEmail !== 'admin@playslot.com') {
        recordFailedAttempt(rateKey, 5, 60000, 60000);
        return {
          success: false,
          message: 'Unauthorized: Administrative role is restricted to verified administrators.'
        };
      }

      if (!password || String(password).length < 6) {
        recordFailedAttempt(rateKey, 5, 60000, 60000);
        return {
          success: false,
          message: 'Password must be at least 6 characters.'
        };
      }

      let firebaseAuthenticated = false;
      let firebaseUserObj = null;
      if (isFirebaseConfigured()) {
        try {
          firebaseUserObj = await loginWithFirebase(normalizedEmail, password);
          firebaseAuthenticated = Boolean(firebaseUserObj?.uid);
        } catch (fbErr) {
          console.warn('[Firebase Auth] Sign-in fallback check:', fbErr.message);
        }
      }

      // Verify credentials via demo registry or hashed local directory when Firebase session is unavailable
      let resolvedLocalUser = null;
      if (!firebaseAuthenticated) {
        const demoEntry = DEMO_CREDENTIALS[normalizedEmail];
        if (demoEntry) {
          if (demoEntry.role !== role && !(role === 'user' && demoEntry.role === 'user')) {
            if (role === 'turf_owner' && demoEntry.role !== 'turf_owner') {
              const attempt = recordFailedAttempt(rateKey, 5, 60000, 60000);
              return { success: false, message: `This account is not registered as a Turf Owner (${attempt.remaining} left).` };
            }
          }
          if (demoEntry.password !== password) {
            const attempt = recordFailedAttempt(rateKey, 5, 60000, 60000);
            return {
              success: false,
              message: attempt.locked
                ? 'Account temporarily locked due to too many failed attempts. Wait 60s.'
                : `Invalid password. ${attempt.remaining} attempt(s) remaining.`
            };
          }
        } else {
          // Check registered users in localStorage with strict SHA-256 hash verification
          let storedUsers = [];
          try {
            storedUsers = JSON.parse(localStorage.getItem(STORAGE_KEY_USERS) || '[]');
          } catch {
            storedUsers = [];
          }
          const matchedUser = storedUsers.find(
            (u) => (u.email || '').toLowerCase() === normalizedEmail
          );
          if (!matchedUser) {
            const attempt = recordFailedAttempt(rateKey, 5, 60000, 60000);
            return {
              success: false,
              message: attempt.locked
                ? 'Too many failed attempts. Please wait 60s.'
                : `Invalid email or password (${attempt.remaining} attempt(s) remaining).`
            };
          }
          if (matchedUser.status === 'Blocked') {
            return { success: false, message: 'This account has been suspended by administration.' };
          }
          if (role === 'turf_owner' && matchedUser.role !== 'turf_owner' && matchedUser.role !== 'admin') {
            return { success: false, message: 'Unauthorized: Account is not approved as a Turf Owner.' };
          }
          if (matchedUser.passwordHash) {
            const inputHash = await hashPasswordSHA256(password);
            if (matchedUser.passwordHash !== inputHash) {
              const attempt = recordFailedAttempt(rateKey, 5, 60000, 60000);
              return {
                success: false,
                message: attempt.locked
                  ? 'Too many failed attempts. Please wait 60s.'
                  : `Invalid credentials. ${attempt.remaining} attempt(s) remaining.`
              };
            }
          }
          resolvedLocalUser = matchedUser;
        }
      }

      resetRateLimit(rateKey);

      let userObj;
      if (role === 'admin' || normalizedEmail === 'admin@playslot.com') {
        userObj = {
          id: firebaseUserObj?.uid || 'admin-1',
          uid: firebaseUserObj?.uid || 'admin-1',
          name: firebaseUserObj?.displayName || 'Super Administrator',
          email: firebaseUserObj?.email || email || 'admin@playslot.com',
          role: 'admin',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
          success: true
        };
      } else if (role === 'turf_owner' || normalizedEmail === 'owner@playslot.com') {
        userObj = {
          id: firebaseUserObj?.uid || resolvedLocalUser?.id || 'owner-1',
          uid: firebaseUserObj?.uid || resolvedLocalUser?.uid || resolvedLocalUser?.id || 'owner-1',
          name: firebaseUserObj?.displayName || resolvedLocalUser?.name || name || 'Vikram Malhotra',
          email: firebaseUserObj?.email || resolvedLocalUser?.email || email || 'owner@playslot.com',
          phone: resolvedLocalUser?.phone || '+91 98201 23456',
          role: 'turf_owner',
          city: resolvedLocalUser?.city || 'Mumbai',
          avatar: resolvedLocalUser?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
          success: true
        };
      } else {
        userObj = {
          id: firebaseUserObj?.uid || resolvedLocalUser?.id || ('user-' + Date.now()),
          uid: firebaseUserObj?.uid || resolvedLocalUser?.uid || resolvedLocalUser?.id || ('user-' + Date.now()),
          name: firebaseUserObj?.displayName || resolvedLocalUser?.name || name || (email ? email.split('@')[0].toUpperCase() : 'Rahul Sharma'),
          email: firebaseUserObj?.email || resolvedLocalUser?.email || email || 'user@playslot.com',
          phone: resolvedLocalUser?.phone || '+91 98765 43210',
          role: resolvedLocalUser?.role || 'user',
          city: resolvedLocalUser?.city || 'Mumbai',
          status: resolvedLocalUser?.status || 'Active',
          joinedDate: resolvedLocalUser?.joinedDate || new Date().toISOString().split('T')[0],
          totalBookings: resolvedLocalUser?.totalBookings || 0,
          avatar: resolvedLocalUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
          success: true
        };
      }

      setCurrentUser(userObj);
      return userObj;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    setLoading(true);
    try {
      const cleanName = sanitizeInput(userData.name);
      const cleanEmail = sanitizeInput(userData.email).toLowerCase();
      const cleanPhone = sanitizeInput(userData.phone || '+91 98765 43210');
      const cleanCity = sanitizeInput(userData.city || 'Mumbai');
      const password = String(userData.password || '');

      if (!cleanName || !isValidEmail(cleanEmail)) {
        return { success: false, message: 'Please enter a valid full name and email address.' };
      }
      if (password.length < 6) {
        return { success: false, message: 'Password must be at least 6 characters long.' };
      }

      const rateKey = `register_${cleanEmail}`;
      const rateStatus = checkRateLimit(rateKey, 60000);
      if (!rateStatus.allowed) {
        return { success: false, message: `Too many requests. Please wait ${rateStatus.retryAfterSec}s.` };
      }

      let firebaseUserObj = null;
      if (isFirebaseConfigured()) {
        try {
          firebaseUserObj = await registerWithFirebase(cleanEmail, password, cleanName);
        } catch (fbErr) {
          console.warn('[Firebase Auth] Fallback to client registration:', fbErr.message);
        }
      }

      // Store salted/hashed password digest locally (never plaintext)
      const passwordHash = await hashPasswordSHA256(password);

      // Restrict registration to regular 'user' role only to prevent self-elevation
      const assignedRole = 'user';
      const resolvedUid = firebaseUserObj?.uid || ('user-' + Date.now());

      const newUser = {
        id: resolvedUid,
        uid: resolvedUid,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: assignedRole,
        city: cleanCity,
        status: 'Active',
        joinedDate: new Date().toISOString().split('T')[0],
        totalBookings: 0,
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        success: true
      };

      try {
        const existing = JSON.parse(localStorage.getItem(STORAGE_KEY_USERS) || '[]');
        const withoutDup = existing.filter((u) => (u.email || '').toLowerCase() !== cleanEmail);
        localStorage.setItem(
          STORAGE_KEY_USERS,
          JSON.stringify([{ ...newUser, passwordHash }, ...withoutDup])
        );
        await userService.createUser(newUser);
      } catch (e) {
        console.warn('User directory sync warning:', e);
      }

      setCurrentUser(newUser);
      return newUser;
    } finally {
      setLoading(false);
    }
  };

  const updateCurrentUserProfile = (updates) => {
    setCurrentUser(prev => {
      if (!prev) return prev;
      const sanitizedUpdates = {
        ...updates,
        ...(updates.name ? { name: sanitizeInput(updates.name) } : {}),
        ...(updates.city ? { city: sanitizeInput(updates.city) } : {}),
        ...(updates.phone ? { phone: sanitizeInput(updates.phone) } : {})
      };
      const updated = { ...prev, ...sanitizedUpdates };
      try {
        localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(updated));
      } catch (e) {
        console.warn('Storage sync error:', e);
      }
      return updated;
    });
  };

  const logout = async () => {
    setLoading(true);
    try {
      await logoutFromFirebase();
      setCurrentUser(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        user: currentUser, // Alias for backward compatibility
        loading,
        login,
        register,
        logout,
        updateCurrentUserProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
