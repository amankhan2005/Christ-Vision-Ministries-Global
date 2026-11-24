import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorMessage } from './api.js';

const cache = new Map(); // url → { data, at }
const TTL = 60_000;

/**
 * GET with a small in-memory cache. `fallback` is shown until real data arrives
 * (and kept if the request fails), so pages paint immediately.
 */
export function useApi(url, { fallback, enabled = true } = {}) {
  const cached = url ? cache.get(url) : undefined;
  const [state, setState] = useState(() => ({ data: cached?.data ?? fallback, loading: enabled && !cached, error: null, live: Boolean(cached) }));
  const fallbackRef = useRef(fallback);
  fallbackRef.current = fallback;

  const load = useCallback(async () => {
    if (!url || !enabled) return;
    const hit = cache.get(url);
    if (hit && Date.now() - hit.at < TTL) {
      setState({ data: hit.data, loading: false, error: null, live: true });
      return;
    }
    setState((s) => ({ ...s, data: hit?.data ?? s.data ?? fallbackRef.current, loading: true }));
    try {
      const { data } = await api.get(url);
      cache.set(url, { data, at: Date.now() });
      setState({ data, loading: false, error: null, live: true });
    } catch (err) {
      setState((s) => ({ data: s.data ?? fallbackRef.current, loading: false, error: { status: err?.response?.status, message: errorMessage(err) }, live: false }));
    }
  }, [url, enabled]);

  useEffect(() => { load(); }, [load]);
  return { ...state, reload: () => { cache.delete(url); return load(); } };
}

export const clearApiCache = () => cache.clear();
