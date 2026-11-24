// Public URLs are owned by the frontend (src/content/paths.js).
export { SITE_PATHS as P, ministryPath, eventPath, MINISTRY_GROUPS, LEGACY_REDIRECTS } from '../content/paths.js';

export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://christvisionministries.org').replace(/\/$/, '');
