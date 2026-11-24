import { useRef, useState } from 'react';
import { api, errorMessage, fieldErrors } from '../lib/api.js';

const EMPTY = { name: '', email: '', phone: '', subject: '', message: '', isAnonymous: false };

/**
 * The design's Prayer & Contact panel, wired to POST /api/prayer-requests and
 * POST /api/contact. "Submit anonymously" maps to the API's anonymous mode
 * (name and phone are discarded server-side; email becomes optional). All
 * prayer requests are private to authorized admins.
 *
 * Props: tabs ('both' | 'prayer' | 'contact'), initial, showSubject, source,
 *        reason, defaultSubject.
 */
export function PrayerContactPanel({ tabs = 'both', initial = 'prayer', showSubject = false, prefillSubject = false, source = 'contact', reason = 'general', defaultSubject = 'General inquiry', revealDelay = 150 }) {
  const startSubject = showSubject && !prefillSubject ? '' : defaultSubject;
  const [type, setType] = useState(tabs === 'contact' ? 'contact' : tabs === 'prayer' ? 'prayer' : initial);
  const [v, setV] = useState({ ...EMPTY, subject: startSubject });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ state: 'idle' });
  const started = useRef(Date.now());
  const hp = useRef(null);

  const prayer = type === 'prayer';
  const anon = prayer && v.isAnonymous;
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setErrors({});
    setStatus({ state: 'sending' });
    const common = { website: hp.current?.value || '', formStartedAt: started.current };
    try {
      const { data } = prayer
        ? await api.post('/prayer-requests', { ...common, isAnonymous: v.isAnonymous, name: anon ? '' : v.name, email: v.email, phone: anon ? '' : v.phone, message: v.message })
        : await api.post('/contact', { ...common, name: v.name, email: v.email, phone: v.phone, subject: v.subject || defaultSubject, message: v.message, reason, source });
      setStatus({ state: 'sent', message: data?.message });
    } catch (err) {
      setErrors(fieldErrors(err));
      setStatus({ state: 'error', message: errorMessage(err) });
    }
  }
  const reset = () => { setV({ ...EMPTY, subject: startSubject }); setStatus({ state: 'idle' }); started.current = Date.now(); };

  const field = (name) => ({ className: `field${errors[name] ? ' has-err' : ''}` });
  const err = (name) => errors[name] && <span className="field-err" id={`err-${name}`}>{errors[name]}</span>;

  return (
    <div className="panel" data-reveal="up" data-delay={revealDelay}>
      {tabs === 'both' && (
        <div className="tabs" role="tablist" aria-label="Form type">
          <button type="button" role="tab" className="tab" aria-selected={prayer} onClick={() => { setType('prayer'); setErrors({}); }}>Prayer request</button>
          <button type="button" role="tab" className="tab" aria-selected={!prayer} onClick={() => { setType('contact'); setErrors({}); }}>General inquiry</button>
        </div>
      )}
      {status.state === 'sent' ? (
        <div className="sent" role="status">
          <span className="sent-t">Thank you.</span>
          <span className="sent-p">{status.message || 'Your message has been received.'}</span>
          <button type="button" onClick={reset}>Send another</button>
        </div>
      ) : (
        <form className="form" onSubmit={submit} noValidate={false}>
          <div className="form-row">
            <label {...field('name')}>
              <span className="field-k">Name</span>
              <input name="name" autoComplete="name" required={!anon} disabled={anon} placeholder={anon ? 'Not needed — anonymous' : 'Your name'} value={anon ? '' : v.name} onChange={set('name')} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'err-name' : undefined} maxLength={120} />
              {err('name')}
            </label>
            <label {...field('email')}>
              <span className="field-k">{anon ? 'Email · optional' : 'Email'}</span>
              <input name="email" type="email" autoComplete="email" required={!anon} placeholder="you@example.com" value={v.email} onChange={set('email')} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'err-email' : undefined} maxLength={254} />
              {err('email')}
            </label>
          </div>
          {!anon && (
            <label {...field('phone')}>
              <span className="field-k">Phone · optional</span>
              <input name="phone" type="tel" autoComplete="tel" placeholder="+1" value={v.phone} onChange={set('phone')} maxLength={40} />
              {err('phone')}
            </label>
          )}
          {!prayer && showSubject && (
            <label {...field('subject')}>
              <span className="field-k">Subject</span>
              <input name="subject" required placeholder="How can we help?" value={v.subject} onChange={set('subject')} maxLength={200} />
              {err('subject')}
            </label>
          )}
          <label {...field('message')}>
            <span className="field-k">{prayer ? 'Your prayer request' : 'Your message'}</span>
            <textarea name="message" required rows={4} minLength={5} maxLength={5000} placeholder={prayer ? 'How can we pray with you?' : 'How can we help?'} value={v.message} onChange={set('message')} aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? 'err-message' : undefined} />
            {err('message')}
          </label>
          {prayer && (
            <>
              <label className="check">
                <input type="checkbox" checked={v.isAnonymous} onChange={set('isAnonymous')} />
                Submit anonymously
              </label>
              <p className="form-note">{anon ? 'Your name and phone will not be recorded. Add an email only if you would like a confirmation.' : 'Prayer requests are private and seen only by our pastoral team.'}</p>
            </>
          )}
          <input ref={hp} className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" defaultValue="" />
          {status.state === 'error' && <div className="form-error" role="alert">{status.message}</div>}
          <button type="submit" className="btn btn-gold btn-submit" style={{ alignSelf: 'flex-start' }} disabled={status.state === 'sending'}>
            {status.state === 'sending' ? 'Sending…' : prayer ? 'Send prayer request' : 'Send message'} <span aria-hidden="true">→</span>
          </button>
        </form>
      )}
    </div>
  );
}
