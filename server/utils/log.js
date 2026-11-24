/**
 * Structured one-line logs with transaction references (donation id, Stripe
 * session/event ids). Never pass card data, secrets or full request bodies.
 */
export function logEvent(level, event, refs = {}) {
  const line = JSON.stringify({ t: new Date().toISOString(), level, event, ...refs });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else if (process.env.NODE_ENV !== 'test') console.info(line);
}
