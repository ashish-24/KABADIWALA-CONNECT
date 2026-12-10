const API_BASE = '/api';

// Clear any legacy persistent token so fresh website opens show Sign In / Get Started
if (typeof window !== 'undefined' && localStorage.getItem('kc_token')) {
  localStorage.removeItem('kc_token');
}

const SNAPSHOTS_KEY = 'kc_account_snapshots';
const ACTIVE_EMAIL_KEY = 'kc_user_email';

export function getToken() {
  return sessionStorage.getItem('kc_token');
}

export function setToken(token) {
  if (token) sessionStorage.setItem('kc_token', token);
  else sessionStorage.removeItem('kc_token');
}

export function getActiveUserEmail() {
  try {
    return sessionStorage.getItem(ACTIVE_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

export function setActiveUserEmail(email) {
  try {
    const clean = String(email || '').trim().toLowerCase();
    if (clean) sessionStorage.setItem(ACTIVE_EMAIL_KEY, clean);
    else sessionStorage.removeItem(ACTIVE_EMAIL_KEY);
  } catch {
    // ignore storage errors
  }
}

function readSnapshotMap() {
  try {
    const raw = localStorage.getItem(SNAPSHOTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getAccountSnapshot(email) {
  const key = String(email || '').trim().toLowerCase();
  if (!key) return undefined;
  return readSnapshotMap()[key];
}

export function saveAccountSnapshot(email, snapshot) {
  const key = String(email || '').trim().toLowerCase();
  if (!key || !snapshot) return;
  try {
    const map = readSnapshotMap();
    map[key] = snapshot;
    localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function removeAccountSnapshot(email) {
  const key = String(email || '').trim().toLowerCase();
  if (!key) return;
  try {
    const map = readSnapshotMap();
    delete map[key];
    localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

const inFlightGets = new Map();
const publicReadCache = new Map();
const PUBLIC_CACHE_ROUTES = ['/materials', '/recyclers'];
const PUBLIC_CACHE_TTL_MS = 30 * 1000;

function isCacheablePublicGet(path, method) {
  if (method !== 'GET') return false;
  if (path.includes('refresh=1')) return false;
  return PUBLIC_CACHE_ROUTES.some((prefix) => path === prefix || path.startsWith(`${prefix}?`));
}

export async function apiFetch(path, options = {}) {
  const method = String(options.method || 'GET').toUpperCase();
  const token = getToken();

  if (method !== 'GET') {
    publicReadCache.clear();
  }

  if (isCacheablePublicGet(path, method)) {
    const cached = publicReadCache.get(path);
    if (cached && Date.now() - cached.at < PUBLIC_CACHE_TTL_MS) {
      return cached.data;
    }
  }

  const dedupeKey = method === 'GET' ? `${token || ''}::${path}` : null;
  if (dedupeKey && inFlightGets.has(dedupeKey)) {
    return inFlightGets.get(dedupeKey);
  }

  const activeSnapshot = token ? getAccountSnapshot(getActiveUserEmail()) : undefined;
  const headers = {
    ...(options.body != null ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(activeSnapshot ? { 'X-KC-Account-Sync': activeSnapshot } : {}),
    ...(options.headers || {}),
  };

  const freshGet = method === 'GET' && !isCacheablePublicGet(path, method);
  const requestPromise = (async () => {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      method,
      headers,
      ...(freshGet ? { cache: 'no-store' } : {}),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    if (isCacheablePublicGet(path, method)) {
      publicReadCache.set(path, { at: Date.now(), data });
    }
    return data;
  })().finally(() => {
    if (dedupeKey) inFlightGets.delete(dedupeKey);
  });

  if (dedupeKey) {
    inFlightGets.set(dedupeKey, requestPromise);
  }
  return requestPromise;
}
