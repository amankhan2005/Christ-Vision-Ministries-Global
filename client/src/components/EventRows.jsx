import { Link } from 'react-router-dom';
import { useApi } from '../lib/useApi.js';
import { eventDay } from '../lib/format.js';

export const NO_EVENTS = 'No upcoming events scheduled. Please check back soon.';

/** Hairline-ruled event index from the design. Only admin-published events are shown. */
export function EventRows({ limit = 4, query = 'when=upcoming', empty = NO_EVENTS }) {
  const { data, loading } = useApi(`/events?${query}&limit=${limit}`, { fallback: null });
  const items = data?.items || [];
  if (loading && !data) return <div className="empty-note"><span className="skeleton" style={{ display: 'block', height: 22, width: '60%' }} /></div>;
  if (!items.length) return <p className="empty-note">{empty}</p>;
  return items.map((e) => (
    <Link key={e._id} to={e.path} className="event-row" data-reveal="up">
      <span className="event-date">{eventDay(e.startsAt, e.timezone)}</span>
      <span className="event-title">{e.title}</span>
      <span className="event-arrow" aria-hidden="true">→</span>
    </Link>
  ));
}
