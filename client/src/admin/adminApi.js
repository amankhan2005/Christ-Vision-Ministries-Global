import axios from 'axios';
import { API_BASE } from '../lib/api.js';

const KEY = 'cvm-admin-token';
export const tokenStore = {
  get: () => { try { return sessionStorage.getItem(KEY); } catch { return null; } },
  set: (t) => { try { t ? sessionStorage.setItem(KEY, t) : sessionStorage.removeItem(KEY); } catch { /* storage unavailable */ } },
};

/** Authenticated client for /api/admin/* and /api/auth/*. Bearer token kept in sessionStorage (cleared when the tab closes). */
export const adminApi = axios.create({ baseURL: `${API_BASE}/api`, timeout: 30000 });
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

adminApi.interceptors.request.use((config) => {
  const t = tokenStore.get();
  if (t) config.headers.Authorization = `Bearer ${t}`;
  return config;
});
adminApi.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401 && !err.config?.url?.includes('/auth/login')) onUnauthorized();
    return Promise.reject(err);
  },
);

/** Download a protected file (CSV export) with the bearer token. */
export async function downloadFile(url, params, fallbackName) {
  const res = await adminApi.get(url, { params, responseType: 'blob' });
  const cd = res.headers['content-disposition'] || '';
  const name = (cd.match(/filename="([^"]+)"/) || [])[1] || fallbackName;
  const href = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 2000);
}
