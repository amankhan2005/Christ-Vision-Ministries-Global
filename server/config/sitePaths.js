/**
 * Single source of truth for public website URLs.
 *
 * URLs follow the "Website Content & SEO Copy" document where it specifies one
 * (trailing slash included); pages it doesn't cover use the same style. The
 * frontend router, sitemap, canonical tags, email links and Stripe return URLs
 * must all use these paths.
 */
export const SITE_PATHS = Object.freeze({
  home: '/',
  about: '/about/',
  visionMission: '/vision-mission/',
  leadership: '/leadership/',
  ministries: '/ministries/',
  worshipAndPraise: '/worship-and-praise/',
  liberiaBranch: '/liberia-branch/',
  visionEducationMission: '/vision-education-mission/',
  events: '/events/',
  media: '/gallery/',
  live: '/live/',
  prayerRequests: '/prayer-requests/',
  contact: '/contact/',
  donate: '/donate/',
  donateSuccess: '/donate/success/',
  photoCredits: '/photo-credits/',
});

/**
 * Ministry pages live at the site root (e.g. /evangelism/, /men-ministry/),
 * exactly as in the SEO document.
 */
export const ministryPath = (slug) => `/${slug}/`;
export const eventPath = (slug) => `/events/${slug}/`;

/** First path segments a ministry slug may not use, so it can't shadow a page. */
export const RESERVED_SLUGS = new Set([
  ...Object.values(SITE_PATHS).map((p) => p.split('/')[1]).filter(Boolean),
  'admin', 'api', 'assets', 'uploads', 'sitemap.xml', 'robots.txt', 'projects', 'volunteer', 'success',
]);

/**
 * Legacy URLs from the old site, to be served as 301 redirects by Netlify
 * (the SEO document asks for /projects/ → /ministries/ and /volunteer/ → /leadership/).
 */
export const LEGACY_REDIRECTS = Object.freeze([
  { from: '/projects/', to: SITE_PATHS.ministries },
  { from: '/projects', to: SITE_PATHS.ministries },
  { from: '/volunteer/', to: SITE_PATHS.leadership },
  { from: '/volunteer', to: SITE_PATHS.leadership },
]);

/** Ministry groupings shown together on a hub page. */
export const MINISTRY_GROUPS = Object.freeze({
  'worship-and-praise': { label: 'Worship & Praise', path: SITE_PATHS.worshipAndPraise },
});
