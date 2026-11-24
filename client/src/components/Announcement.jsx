import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../lib/useApi.js';

const KEY = 'cvm-dismissed-announcements';
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch { return []; } };

export function Announcement() {
  const { data = [] } = useApi('/announcements', { fallback: [] });
  const [dismissed, setDismissed] = useState(read);
  const a = (data || []).find((x) => !dismissed.includes(x._id));
  if (!a) return null;
  const close = () => {
    const next = [...dismissed, a._id];
    setDismissed(next);
    try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
  };
  const href = a.link?.href;
  const external = href && /^https?:/.test(href);
  return (
    <aside className="announce" role="status" aria-label="Announcement">
      <div className="announce-text">
        <strong>{a.title}</strong>{a.body}
        {href && (external ? <a href={href} target="_blank" rel="noopener noreferrer">{a.link.label || 'Learn more'} →</a> : <Link to={href}>{a.link.label || 'Learn more'} →</Link>)}
      </div>
      <button type="button" onClick={close} aria-label="Dismiss announcement">×</button>
    </aside>
  );
}
