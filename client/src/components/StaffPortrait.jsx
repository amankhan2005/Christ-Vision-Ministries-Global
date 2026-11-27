import { useState } from 'react';
import { ImageSlot } from './ImageSlot.jsx';
import { PHOTOS } from '../content/photos.js';
import { leaderName } from '../lib/format.js';

/**
 * Portrait for a staff/leader row. Shows the person's GENUINE photograph when one is set
 * in src/content/leaders.js (`photo`), otherwise — or if the file fails to load — a neutral
 * silhouette avatar. Never a stand-in face, never an empty box or broken-image icon.
 *
 * `photo` may be: a key in src/content/photos.js ('lead-makor'), { key }, a URL string
 * ('/images/leaders/name.webp'), or { url, alt }.
 */
export function StaffPortrait({ leader, sizes = '72px' }) {
  const [failed, setFailed] = useState(false);
  const name = leaderName(leader);
  const p = leader.photo;
  const img = typeof p === 'string' ? (PHOTOS[p] ? { key: p } : { url: p }) : p;

  if (img?.key && PHOTOS[img.key]) {
    return <ImageSlot image={{ key: img.key }} alt={img.alt || name} sizes={sizes} />;
  }
  if (img?.url && !failed) {
    return (
      <div className="slot is-filled" data-portrait="photo">
        <img src={img.url} alt={img.alt || name} loading="lazy" decoding="async" onError={() => setFailed(true)} />
      </div>
    );
  }
  return (
    <div className="avatar" role="img" aria-label={`${name} (profile photo not yet available)`} data-portrait="avatar">
      <svg viewBox="0 0 72 96" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
        <circle cx="36" cy="42" r="14" />
        <path d="M7 96c0-17.5 13-30 29-30s29 12.5 29 30z" />
      </svg>
    </div>
  );
}
