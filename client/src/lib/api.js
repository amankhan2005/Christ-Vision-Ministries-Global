/** API origin. Empty in development (Vite proxies /api); set VITE_API_URL on Netlify. */
export const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

/**
 * Axios client, loaded on the first request (code-split) so it stays out of the
 * critical rendering path — the static site renders without it.
 */
let client;
const getClient = () => (client ||= import('axios').then(({ default: axios }) => axios.create({ baseURL: `${API_BASE}/api`, timeout: 20000 })));
export const api = {
  get: (...args) => getClient().then((c) => c.get(...args)),
  post: (...args) => getClient().then((c) => c.post(...args)),
};

export function errorMessage(err) {
  if (err?.response?.data?.error?.message) return err.response.data.error.message;
  if (err?.code === 'ECONNABORTED') return 'The request took too long. Please check your connection and try again.';
  if (!err?.response) return 'We could not reach the server. Please check your connection and try again.';
  return 'Something went wrong. Please try again.';
}

/** Map of field → message from the API's validation details. */
export function fieldErrors(err) {
  const out = {};
  for (const d of err?.response?.data?.error?.details || []) out[d.field] = d.message;
  return out;
}
