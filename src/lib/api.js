const API_BASE = '/api';

// Clear any legacy persistent token so fresh website opens show Sign In / Get Started
if (typeof window !== 'undefined' && localStorage.getItem('kc_token')) {
  localStorage.removeItem('kc_token');
}

export function getToken() {
  return sessionStorage.getItem('kc_token');
}

export function setToken(token) {
  if (token) sessionStorage.setItem('kc_token', token);
  else sessionStorage.removeItem('kc_token');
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

  const headers = {
    ...(options.body != null ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const requestPromise = (async () => {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      method,
      headers,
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
