import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSeo } from '../lib/seo.js';
import { useApi } from '../lib/useApi.js';
import { api, errorMessage, fieldErrors } from '../lib/api.js';
import { P } from '../lib/paths.js';
import { longDate, timeOf } from '../lib/format.js';
import { Prose } from '../lib/text.jsx';
import { PageHero } from '../components/PageHero.jsx';
import NotFound from './NotFound.jsx';

function RegistrationForm({ event, state }) {
  const [v, setV] = useState({ name: '', email: '', phone: '', guests: 0, notes: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ state: 'idle' });
  const started = useRef(Date.now());
  const hp = useRef(null);
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));
  if (!state?.open) return <div className="notice">{state?.reason === 'full' ? 'This event is full.' : 'Registration is closed for this event.'}</div>;
  async function submit(e) {
    e.preventDefault();
    setErrors({});
    setStatus({ state: 'sending' });
    try {
      const { data } = await api.post(`/events/${event.slug}/register`, { ...v, guests: Number(v.guests) || 0, website: hp.current?.value || '', formStartedAt: started.current });
      setStatus({ state: 'sent', message: data.message });
    } catch (err) {
      setErrors(fieldErrors(err));
      setStatus({ state: 'error', message: errorMessage(err) });
    }
  }
  if (status.state === 'sent') return <div className="panel"><div className="sent" role="status"><span className="sent-t">You’re registered.</span><span className="sent-p">{status.message}</span></div></div>;
  return (
    <div className="panel">
      <form className="form" onSubmit={submit}>
        <div className="form-row">
          <label className={`field${errors.name ? ' has-err' : ''}`}><span className="field-k">Name</span><input required autoComplete="name" value={v.name} onChange={set('name')} placeholder="Your name" />{errors.name && <span className="field-err">{errors.name}</span>}</label>
          <label className={`field${errors.email ? ' has-err' : ''}`}><span className="field-k">Email</span><input required type="email" autoComplete="email" value={v.email} onChange={set('email')} placeholder="you@example.com" />{errors.email && <span className="field-err">{errors.email}</span>}</label>
        </div>
        <div className="form-row">
          <label className="field"><span className="field-k">Phone · optional</span><input type="tel" autoComplete="tel" value={v.phone} onChange={set('phone')} placeholder="+1" /></label>
          <label className="field"><span className="field-k">Additional guests</span><input type="number" min="0" max="20" value={v.guests} onChange={set('guests')} /></label>
        </div>
        <label className="field"><span className="field-k">Notes · optional</span><textarea rows={3} value={v.notes} onChange={set('notes')} maxLength={1000} /></label>
        <input ref={hp} className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        {state.spotsLeft !== undefined && <p className="form-note">{state.spotsLeft} spot{state.spotsLeft === 1 ? '' : 's'} left</p>}
        {status.state === 'error' && <div className="form-error" role="alert">{status.message}</div>}
        <button type="submit" className="btn btn-gold btn-submit" style={{ alignSelf: 'flex-start' }} disabled={status.state === 'sending'}>{status.state === 'sending' ? 'Registering…' : 'Register'} <span aria-hidden="true">→</span></button>
      </form>
    </div>
  );
}

export default function EventDetail() {
  const { slug } = useParams();
  const { data: e, error, loading } = useApi(`/events/${slug}`, { fallback: null });
  useSeo({ title: e?.seo?.title || e?.title, description: e?.seo?.description || e?.summary, path: `/events/${slug}/` });
  if (error?.status === 404 || (!e && !loading && error)) return <NotFound />;
  if (!e) return <div style={{ minHeight: '100svh', background: 'var(--deep)' }} />;
  const where = e.location?.online ? 'Online' : [e.location?.name, e.location?.address].filter(Boolean).join(', ');
  const reg = e.registration || {};
  return (
    <>
      <PageHero label={e.title} crumbs={[{ label: 'Events', href: P.events }, { label: e.title }]} title={e.title} intro={e.summary} media={e.image?.url ? { image: e.image, alt: e.image.alt } : undefined}>
        <span>{longDate(e.startsAt, e.timezone)}{e.allDay ? '' : ` · ${timeOf(e.startsAt, e.timezone)}`}</span>
        {where && <span>{where}</span>}
      </PageHero>
      <section className="chapter ground-ivory on-ivory">
        <div className="chapter-stack">
          <div className="split">
            <div className="split-side">
              <div className="rows">
                <div className="row"><span className="row-k">Date</span><span className="row-v">{longDate(e.startsAt, e.timezone)}</span></div>
                {!e.allDay && <div className="row"><span className="row-k">Time</span><span className="row-v">{timeOf(e.startsAt, e.timezone)}{e.endsAt ? ` – ${timeOf(e.endsAt, e.timezone)}` : ''}</span></div>}
                {where && <div className="row"><span className="row-k">Where</span><span className="row-v">{e.location?.online && e.location.url ? <a href={e.location.url} target="_blank" rel="noopener noreferrer">Join online →</a> : where}</span></div>}
                {e.ministry && <div className="row"><span className="row-k">Ministry</span><span className="row-v"><Link to={`/${e.ministry.slug}/`}>{e.ministry.name}</Link></span></div>}
              </div>
            </div>
            <div className="split-main">
              {e.description ? <Prose text={e.description} /> : null}
              {reg.mode === 'link' && reg.url && <div className="btn-row"><a className="btn btn-purple" href={reg.url} target="_blank" rel="noopener noreferrer">Register <span aria-hidden="true">→</span></a></div>}
            </div>
          </div>
        </div>
      </section>
      {reg.mode === 'form' && (
        <section className="pc ground-deep on-dark">
          <div className="pc-grid">
            <div className="pc-copy">
              <div className="eyebrow eyebrow--gold">Registration</div>
              <h2 className="pc-h2">Save <em>your place.</em></h2>
              <p>We’ll send a confirmation to your email.</p>
            </div>
            <RegistrationForm event={e} state={e.registrationState} />
          </div>
        </section>
      )}
    </>
  );
}
