/**
 * Public website URLs (from the SEO document; trailing slash). The frontend owns
 * these. server/config/sitePaths.js keeps a copy for the API's own links (Stripe
 * return URLs, email links) — a unit test fails if the two ever drift apart.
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

export const ministryPath = (slug) => `/${slug}/`;
export const eventPath = (slug) => `/events/${slug}/`;

/** Old-site URLs → 301 redirects (written to Netlify _redirects at build). */
export const LEGACY_REDIRECTS = Object.freeze([
  { from: '/projects/', to: SITE_PATHS.ministries },
  { from: '/projects', to: SITE_PATHS.ministries },
  { from: '/volunteer/', to: SITE_PATHS.leadership },
  { from: '/volunteer', to: SITE_PATHS.leadership },
]);

export const MINISTRY_GROUPS = Object.freeze({
  'worship-and-praise': { label: 'Worship & Praise', path: SITE_PATHS.worshipAndPraise },
});
