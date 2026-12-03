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

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}
