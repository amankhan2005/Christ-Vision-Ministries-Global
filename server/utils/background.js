/**
 * Fire-and-forget work that must not delay an HTTP response (e.g. emails after a
 * Stripe webhook has been acknowledged). Errors are logged, never thrown.
 * `whenIdle()` lets tests and graceful shutdown wait for in-flight work.
 */
const inflight = new Set();

export function runInBackground(label, fn) {
  const p = Promise.resolve()
    .then(fn)
    .catch((err) => console.error(`[background] ${label} failed: ${err.message}`))
    .finally(() => inflight.delete(p));
  inflight.add(p);
  return p;
}

export async function whenIdle(timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (inflight.size && Date.now() < deadline) await Promise.race([Promise.allSettled([...inflight]), new Promise((r) => setTimeout(r, 50))]);
}
