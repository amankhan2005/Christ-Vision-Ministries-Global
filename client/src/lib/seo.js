import { useEffect } from 'react';
import { SITE_URL } from './paths.js';

const DEFAULT_IMAGE = `${SITE_URL}/og-default.jpg`;
const BRAND = 'Christ Vision Ministries Global';

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!content) { el?.remove(); return; }
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute('content', content);
}
function setLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) { el = document.createElement('link'); el.setAttribute('rel', rel); document.head.appendChild(el); }
  el.setAttribute('href', href);
}

/** Per-page title, description, canonical, Open Graph and optional JSON-LD. */
export function useSeo({ title, description, path = '/', image, noindex = false, jsonLd } = {}) {
  useEffect(() => {
    const full = title ? (title.includes('Christ Vision') ? title : `${title} | ${BRAND}`) : BRAND;
    document.title = full;
    const url = `${SITE_URL}${path}`;
    setMeta('name', 'description', description);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    setLink('canonical', url);
    setMeta('property', 'og:title', full);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:image', image || DEFAULT_IMAGE);
    setMeta('name', 'twitter:title', full);
    setMeta('name', 'twitter:description', description);
    let ld = document.getElementById('page-jsonld');
    if (jsonLd) {
      if (!ld) { ld = document.createElement('script'); ld.type = 'application/ld+json'; ld.id = 'page-jsonld'; document.head.appendChild(ld); }
      ld.textContent = JSON.stringify(jsonLd);
    } else ld?.remove();
  }, [title, description, path, image, noindex, jsonLd]);
}
