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
  const where = isProd ? 'the production build' : `the ${context} build`;
  if (context) {
    // Every Netlify build needs it: there is no /api proxy on Netlify, so without it forms,
    // events and donations would silently call the website itself.
    if (!apiUrl) {
      errors.push(`VITE_API_URL must be set for ${where} (the Render API origin, e.g. https://<service>.onrender.com).`);
    } else if (!/^https:\/\//.test(apiUrl)) {
      errors.push(`VITE_API_URL must use https (got "${apiUrl}").`);
    } else {
      let u;
      try { u = new URL(apiUrl); } catch { errors.push(`VITE_API_URL is not a valid URL (got "${apiUrl}").`); }
      // Origin only: the app adds /api itself, so ".../api" would call /api/api/… and break every request.
      if (u && (u.pathname.replace(/\/+$/, '') || u.search || u.hash)) errors.push(`VITE_API_URL must be the API origin only, with no path (got "${apiUrl}"; use "${u.origin}").`);
      if (isProd && /staging|localhost|127\.0\.0\.1/i.test(apiUrl)) errors.push(`Production build points at a non-production API (${apiUrl}).`);
    }
    if (isProd && siteEnv && siteEnv !== 'production') errors.push(`VITE_SITE_ENV is "${siteEnv}" in the production context.`);
  }
  return { errors, noindex: Boolean(context) && !isProd };
}
