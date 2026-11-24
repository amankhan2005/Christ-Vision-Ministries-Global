/**
 * Read-only access to the static website content in src/content/, shaped the way
 * the page components expect. No network requests.
 */
import { MINISTRIES } from '../content/ministries.js';
import { LEADERS } from '../content/leaders.js';
import { PHOTOS } from '../content/photos.js';
import { MINISTRY_GROUPS, ministryPath } from '../content/paths.js';

export const photo = (key) => (key && PHOTOS[key] ? { key, ...PHOTOS[key] } : null);

const shape = (m) => ({
  ...m,
  path: ministryPath(m.slug),
  coordinators: m.coordinators.map((name) => ({ name })),
  schedule: { value: m.schedule },
  homeBlurb: { value: m.homeBlurb, draft: m.homeBlurbIsDraft },
  heroImage: photo(m.photo),
});

export const ministries = () => MINISTRIES.map(shape);

export function ministry(slug) {
  const m = MINISTRIES.find((x) => x.slug === slug);
  if (!m) return null;
  return {
    ...shape(m),
    copyPending: !m.body,
    group: m.group ? { key: m.group, ...MINISTRY_GROUPS[m.group] } : null,
    leaders: leaders().filter((l) => l.ministry?.slug === slug),
  };
}

export const leaders = () => LEADERS.map((l) => {
  const m = l.ministry ? MINISTRIES.find((x) => x.slug === l.ministry) : null;
  return { ...l, ministry: m ? { slug: m.slug, name: m.name } : null, photo: l.photo ? { url: l.photo, alt: `${l.honorific} ${l.name}`.trim() } : null };
});
