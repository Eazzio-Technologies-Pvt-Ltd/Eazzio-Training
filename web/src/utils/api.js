/**
 * Fetch wrapper with timeout and optional exponential backoff retry (for GETs / idempotent calls).
 */
export async function apiFetch(url, options = {}, { timeoutMs = 10000, retries = 0 } = {}) {
  let attempt = 0;
  while (true) {
    try {
      const res = await fetch(url, {
        ...options,
        signal: options.signal || AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok && res.status >= 500 && attempt < retries) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res;
    } catch (err) {
      if (attempt >= retries) throw err;
      const delay = 250 * 2 ** attempt;
      await new Promise((r) => setTimeout(r, delay));
      attempt += 1;
    }
  }
}

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

let inflightRefresh = null;

async function refreshAccessToken() {
  if (!inflightRefresh) {
    inflightRefresh = (async () => {
      const refreshToken = localStorage.getItem('et_refresh_token');
      if (!refreshToken) return null;
      const rr = await fetch(`${API_BASE}/api/v1/training/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!rr.ok) return null;
      const rd = await rr.json();
      if (!rd.token) return null;
      localStorage.setItem('et_token', rd.token);
      if (localStorage.getItem('et_admin_token')) localStorage.setItem('et_admin_token', rd.token);
      if (rd.refreshToken) localStorage.setItem('et_refresh_token', rd.refreshToken);
      return rd.token;
    })().finally(() => {
      inflightRefresh = null;
    });
  }
  return inflightRefresh;
}

/**
 * Authenticated fetch wrapper: attaches Bearer access token and automatically
 * rotates via /auth/refresh once on HTTP 401 (single-flight mutex prevents races).
 */
export async function authFetch(url, options = {}) {
  const token = localStorage.getItem('et_token') || localStorage.getItem('et_admin_token') || '';
  const headers = { ...(options.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  let res = await fetch(url, { ...options, headers });

  if (res.status === 401) {
    const freshToken = await refreshAccessToken();
    if (freshToken) {
      res = await fetch(url, {
        ...options,
        headers: { ...(options.headers || {}), Authorization: `Bearer ${freshToken}` },
      });
    }
  }
  return res;
}
