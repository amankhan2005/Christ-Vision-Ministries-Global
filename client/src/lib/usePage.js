import { page } from '../content/pages.js';

/** Static page copy from src/content/pages.js; `sec(key)` returns a section or {}. */
export const usePage = (slug) => page(slug);
