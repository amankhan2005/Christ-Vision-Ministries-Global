import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSeo } from '../lib/seo.js';
import { useApi } from '../lib/useApi.js';
import { P } from '../lib/paths.js';
import { eventDay, longDate, timeOf } from '../lib/format.js';
import { PageHero } from '../components/PageHero.jsx';
import { NO_EVENTS } from '../components/EventRows.jsx';

export default function Events() {
  const [when, setWhen] = useState('upcoming');
  const [page, setPage] = useState(1);
  const { data, loading } = useApi(`/events?when=${when}&page=${page}&limit=12`, { fallback: null });
  useSeo({ title: 'Events | Christ Vision Ministries', description: 'Upcoming services, gatherings and events at Christ Vision Ministries Global in Cherry Valley, MA and Liberia.', path: P.events });
  const items = data?.items || [];
  return (
    <>
      <PageHero label="Events" eyebrow="Worship & Events" title={'Gather\n*with us.*'} intro="Services, fellowship and special gatherings across our church family in Massachusetts and Liberia." />
      <section className="chapter ground-ivory on-ivory">
        <div className="chapter-stack">
          <div className="pills" role="tablist" aria-label="Events">
            {['upcoming', 'past'].map((w) => (
              <button key={w} type="button" role="tab" aria-selected={when === w} className={`pill${when === w ? ' is-on' : ''}`} onClick={() => { setWhen(w); setPage(1); }}>{w === 'upcoming' ? 'Upcoming' : 'Past events'}</button>
            ))}
          </div>
          <div>
            <div className="rule-head">{when === 'upcoming' ? 'Upcoming' : 'Past'}</div>
            {loading && !data ? <div className="empty-note"><span className="skeleton" style={{ display: 'block', height: 22, width: '50%' }} /></div>
              : !items.length ? <p className="empty-note">{when === 'upcoming' ? NO_EVENTS : 'No past events to show yet.'}</p>
              : items.map((e) => (
                <Link key={e._id} to={e.path} className="event-row" style={{ flexWrap: 'wrap' }}>
                  <span className="event-date">{eventDay(e.startsAt, e.timezone)}</span>
                  <span className="event-title">{e.title}<span style={{ display: 'block', fontFamily: 'var(--sans)', fontSize: 14, color: 'var(--plum)', marginTop: 6 }}>{longDate(e.startsAt, e.timezone)}{e.allDay ? '' : ` · ${timeOf(e.startsAt, e.timezone)}`}{e.location?.name ? ` · ${e.location.name}` : e.location?.online ? ' · Online' : ''}</span></span>
                  <span className="event-arrow" aria-hidden="true">→</span>
                </Link>
              ))}
          </div>
          {data?.pages > 1 && (
            <div className="btn-row">
              <button type="button" className="btn btn-ghost-ink" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Newer</button>
              <button type="button" className="btn btn-ghost-ink" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Older →</button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
