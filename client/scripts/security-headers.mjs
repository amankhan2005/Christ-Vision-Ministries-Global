/**
 * Content-Security-Policy for the Netlify site, written to dist/_headers by postbuild.
 *
 * Built at build time because the API origin differs per environment (staging vs production).
 * Every source below is something the site actually loads:
 *   - scripts, styles, fonts, photos: self-hosted ('self'); no inline <script>
 *   - style attributes: the design's animation/hero code sets element styles ('unsafe-inline' for styles only)
 *   - images: YouTube thumbnails (i.ytimg.com) and admin-uploaded event photos (res.cloudinary.com)
 *   - frames: YouTube (privacy-enhanced + standard), BoxCast live player, Google Maps (contact page)
 *   - connect: the API origin (VITE_API_URL) for forms, events, donations and the wake-up ping
 * Stripe Checkout is a full-page redirect to checkout.stripe.com, so it needs no CSP source
 * (navigation is not restricted by CSP). Stripe.js is not used.
 */
export const FRAME_SOURCES = ['https://www.youtube-nocookie.com', 'https://www.youtube.com', 'https://boxcast.tv', 'https://*.boxcast.com', 'https://www.google.com'];
export const IMG_SOURCES = ['https://i.ytimg.com', 'https://res.cloudinary.com'];

export function apiOrigin(apiUrl) {
  if (!apiUrl) return null;
  try { return new URL(apiUrl).origin; } catch { throw new Error(`VITE_API_URL is not a valid URL: ${apiUrl}`); }
}

export function buildCsp({ apiUrl } = {}) {
  const api = apiOrigin(apiUrl);
  const directives = {
    'default-src': ["'self'"],
    'script-src': ["'self'"],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', ...IMG_SOURCES],
    'font-src': ["'self'"],
    'connect-src': ["'self'", ...(api ? [api] : [])],
    'frame-src': FRAME_SOURCES,
    'media-src': ["'self'"],
    'manifest-src': ["'self'"],
    'worker-src': ["'none'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
    'upgrade-insecure-requests': [],
  };
  return Object.entries(directives).map(([k, v]) => [k, ...v].join(' ')).join('; ');
}

/**
 * Netlify deploy-context safety checks (Netlify sets CONTEXT during builds).
 * Production must call an https API that isn't the staging one; non-production builds are noindexed.
 */
export function checkDeployContext({ context, apiUrl, siteEnv }) {
  const errors = [];
  const isProd = context === 'production';
  if (isProd) {
    if (!apiUrl) errors.push('VITE_API_URL must be set for the production build.');
    else if (!/^https:\/\//.test(apiUrl)) errors.push('VITE_API_URL must use https in production.');
    else if (/staging|localhost|127\.0\.0\.1/i.test(apiUrl)) errors.push(`Production build points at a non-production API (${apiUrl}).`);
    if (siteEnv && siteEnv !== 'production') errors.push(`VITE_SITE_ENV is "${siteEnv}" in the production context.`);
  } else if (context && apiUrl && !/^https:\/\//.test(apiUrl)) {
    errors.push('VITE_API_URL must use https on Netlify.');
  }
  return { errors, noindex: Boolean(context) && !isProd };
}
