/**
 * Render backend wake-up.
 *
 * Render's free instances spin down after ~15 minutes without traffic, and the first
 * request afterwards waits for a cold start (typically 30–60 s). When a visitor opens the
 * site we send ONE lightweight GET /api/health in the background so the API is likely warm
 * by the time they submit a form or donate. It never blocks rendering, and it cannot keep
 * the instance awake permanently — it only shortens the wait for the visitor who triggers it.
 *
 * Safeguards: runs after the page is idle; at most once per browser per COOLDOWN (shared
 * across tabs via localStorage); one in-flight request per page; long timeout for cold
 * starts; a single delayed retry on failure; no polling.
 */
import { API_BASE } from './api.js';

const KEY = 'cvm-api-wake-at';
export const COOLDOWN_MS = 10 * 60 * 1000; // < Render's 15-minute idle window
const TIMEOUT_MS = 60_000; // cold starts can take up to about a minute
const RETRY_DELAY_MS = 15_000;

let inflight = null;

function readStamp(storage) {
  try { return Number(storage?.getItem(KEY)) || 0; } catch { return 0; }
}
function writeStamp(storage, value) {
  try { storage?.setItem(KEY, String(value)); } catch { /* storage unavailable (private mode) */ }
}

async function ping(fetchImpl, url) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => ctrl?.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, { method: 'GET', cache: 'no-store', credentials: 'omit', signal: ctrl?.signal });
    // Always drain the (tiny) body: an unread response keeps the request open in the browser,
    // which holds the connection and stops the page ever reaching network-idle.
    try { await res.text?.(); } catch { /* body read failed — status is what matters */ }
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export function wakeBackend({
  fetchImpl = typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null,
  storage = typeof localStorage !== 'undefined' ? localStorage : null,
  now = Date.now,
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  url = `${API_BASE}/api/health`,
} = {}) {
  if (!fetchImpl) return Promise.resolve('unsupported');
  if (inflight) return inflight;
  if (now() - readStamp(storage) < COOLDOWN_MS) return Promise.resolve('cooldown');
  writeStamp(storage, now()); // claim first so other tabs/renders skip
  inflight = (async () => {
    if (await ping(fetchImpl, url)) return 'awake';
    await wait(RETRY_DELAY_MS);
    return (await ping(fetchImpl, url)) ? 'awake' : 'unreachable';
  })().finally(() => { inflight = null; });
  return inflight;
}

/** Schedule the wake-up after the page has rendered and gone idle. */
export function scheduleWakeBackend() {
  if (typeof window === 'undefined') return;
  const run = () => { wakeBackend().catch(() => {}); };
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
  if (document.readyState === 'complete') idle(run, { timeout: 4000 });
  else window.addEventListener('load', () => idle(run, { timeout: 4000 }), { once: true });
}

export const __resetWakeForTests = () => { inflight = null; };
