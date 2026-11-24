const isPlain = (v) => Object.prototype.toString.call(v) === '[object Object]';

/**
 * Flattens nested plain objects into dotted paths so a partial PATCH like
 * { social: { facebook } } only touches social.facebook. Arrays and other
 * values are replaced as a whole. Keys containing "$" or "." are dropped
 * (operator-injection guard).
 */
export function toDottedPaths(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj || {})) {
    if (k.includes('$') || k.includes('.')) continue;
    const key = prefix ? `${prefix}.${k}` : k;
    if (isPlain(v) && Object.keys(v).length) toDottedPaths(v, key, out);
    else out[key] = v;
  }
  return out;
}
