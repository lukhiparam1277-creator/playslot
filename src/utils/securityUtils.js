// Client-side security, input validation, rate-limiting, and error monitoring helpers

const memoryRateLimiter = new Map();
const ERROR_LOG_STORAGE_KEY = 'playslot_error_logs';

/**
 * Strip dangerous script tags, event handlers, and javascript: URIs for defense-in-depth XSS protection.
 */
export const sanitizeInput = (value) => {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/[<>]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim();
};

export const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
};

export const isValidPhone = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
};

/**
 * Hash sensitive password strings client-side using Web Crypto SHA-256 before storing any metadata.
 */
export const hashPasswordSHA256 = async (plainText) => {
  const str = String(plainText || '');
  if (!str) return '';
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(str);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch (err) {
    console.warn('[Security] Web Crypto hashing fallback:', err?.message);
  }
  // Deterministic non-reversible fallback if SubtleCrypto is unavailable in insecure HTTP test context
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a-${(hash >>> 0).toString(16)}`;
};

const readAttemptState = (key) => {
  try {
    if (typeof sessionStorage !== 'undefined') {
      const raw = sessionStorage.getItem(`rl_${key}`);
      if (raw) return JSON.parse(raw);
    }
  } catch {
    // Fallback to memory map
  }
  return memoryRateLimiter.get(key) || { count: 0, firstAttemptAt: Date.now(), lockedUntil: 0 };
};

const writeAttemptState = (key, state) => {
  memoryRateLimiter.set(key, state);
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(`rl_${key}`, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota errors
  }
};

/**
 * Check whether an action key (e.g. "login_user@example.com") is currently rate-limited.
 */
export const checkRateLimit = (key, windowMs = 60000) => {
  const now = Date.now();
  const state = readAttemptState(key);

  if (state.lockedUntil && now < state.lockedUntil) {
    const retryAfterSec = Math.max(1, Math.ceil((state.lockedUntil - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  if (now - (state.firstAttemptAt || 0) > windowMs) {
    return { allowed: true, retryAfterSec: 0 };
  }

  return { allowed: true, retryAfterSec: 0 };
};

/**
 * Record a failed attempt and temporarily lock out after maxAttempts within windowMs.
 */
export const recordFailedAttempt = (key, maxAttempts = 5, windowMs = 60000, lockoutMs = 60000) => {
  const now = Date.now();
  const prev = readAttemptState(key);

  const isExpiredWindow = now - (prev.firstAttemptAt || 0) > windowMs;
  const count = isExpiredWindow ? 1 : (prev.count || 0) + 1;
  const firstAttemptAt = isExpiredWindow ? now : (prev.firstAttemptAt || now);
  const lockedUntil = count >= maxAttempts ? now + lockoutMs : 0;

  writeAttemptState(key, { count, firstAttemptAt, lockedUntil });
  return { count, locked: lockedUntil > now, remaining: Math.max(0, maxAttempts - count) };
};

export const resetRateLimit = (key) => {
  memoryRateLimiter.delete(key);
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(`rl_${key}`);
    }
  } catch {
    // Ignore
  }
};

/**
 * Structured client-side error logger for diagnostics and monitoring.
 */
export const logClientError = (error, context = 'Application') => {
  const entry = {
    id: 'err-' + Date.now(),
    timestamp: new Date().toISOString(),
    context,
    message: error?.message || String(error || 'Unknown error'),
    stack: error?.stack ? String(error.stack).split('\n').slice(0, 4).join(' | ') : ''
  };
  try {
    if (typeof sessionStorage !== 'undefined') {
      const existing = JSON.parse(sessionStorage.getItem(ERROR_LOG_STORAGE_KEY) || '[]');
      const next = [entry, ...(Array.isArray(existing) ? existing : [])].slice(0, 25);
      sessionStorage.setItem(ERROR_LOG_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore
  }
  console.error(`[PlaySlot Monitor][${context}]`, entry.message);
  return entry;
};

export const getClientErrorLogs = () => {
  try {
    if (typeof sessionStorage !== 'undefined') {
      return JSON.parse(sessionStorage.getItem(ERROR_LOG_STORAGE_KEY) || '[]');
    }
  } catch {
    // Ignore
  }
  return [];
};
