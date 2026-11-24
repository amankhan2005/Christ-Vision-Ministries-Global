import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSeo } from '../lib/seo.js';
import { useApi } from '../lib/useApi.js';
import { api, errorMessage, fieldErrors } from '../lib/api.js';
import { formatMoney } from '../lib/format.js';
import { P } from '../lib/paths.js';
import { PageHero } from '../components/PageHero.jsx';

const FALLBACK_CFG = { enabled: false, presetAmountsCents: [2500, 5000, 10000, 25000, 50000], minCents: 100, maxCents: 5000000, currency: 'usd', funds: [{ key: 'general', label: 'General Giving' }], frequencies: ['one-time', 'monthly'] };

/**
 * Giving form → POST /api/donations/checkout → redirect to Stripe Checkout.
 * Amounts are validated here for UX and again on the server (authoritative).
 */
export default function Donate() {
  const [params] = useSearchParams();
  const { data, loading } = useApi('/donations/config', { fallback: null });
  const cfg = data || FALLBACK_CFG;
  const [frequency, setFrequency] = useState('one-time');
  const [preset, setPreset] = useState(5000);
  const [custom, setCustom] = useState('');
  const [fund, setFund] = useState('general');
  const [donor, setDonor] = useState({ name: '', email: '', message: '', isAnonymous: false });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ state: 'idle' });
  const submitting = useRef(false);
  // Idempotency key: the same intent (amount, frequency, fund, email) reuses one key, so a
  // double click or a network retry can never create a second checkout or donation.
  const intent = useRef({ sig: '', id: '' });
  const newId = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`);
  // Donor came back from Stripe via "back"/cancel: expire that checkout so it can't be paid later.
  useEffect(() => {
    const id = params.get('donation');
    const token = params.get('token');
    if (params.get('cancelled') && id && token) api.post(`/donations/${encodeURIComponent(id)}/cancel`, { token }).catch(() => {});
  }, [params]);
  useSeo({ title: 'Donate | Christ Vision Ministries', description: 'Give securely to Christ Vision Ministries Global — one-time or monthly — and support worship, ministry and the Vision Education Mission.', path: P.donate });

  const amountCents = useMemo(() => {
    if (custom.trim() !== '') {
      const n = Number(custom.replace(/[^0-9.]/g, ''));
      return Number.isFinite(n) ? Math.round(n * 100) : NaN;
    }
    return preset;
  }, [custom, preset]);
  const amountError = !Number.isFinite(amountCents) || amountCents < cfg.minCents || amountCents > cfg.maxCents
    ? `Please enter an amount between ${formatMoney(cfg.minCents, cfg.currency)} and ${formatMoney(cfg.maxCents, cfg.currency)}.` : '';

  const set = (k) => (e) => setDonor((d) => ({ ...d, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (submitting.current) return;
    if (amountError) { setErrors({ amountCents: amountError }); return; }
    setErrors({});
    submitting.current = true;
    setStatus({ state: 'sending' });
    try {
      const sig = JSON.stringify([amountCents, frequency, fund, donor.email.trim().toLowerCase()]);
      if (intent.current.sig !== sig) intent.current = { sig, id: newId() };
      const { data: res } = await api.post('/donations/checkout', { requestId: intent.current.id, amountCents, frequency, fund, donor });
      window.location.assign(res.url); // Stripe-hosted, PCI-compliant checkout
    } catch (err) {
      submitting.current = false;
      setErrors(fieldErrors(err));
      setStatus({ state: 'error', message: errorMessage(err) });
    }
  }

  const disabled = !cfg.enabled;
  return (
    <>
      <PageHero label="Donate" eyebrow="Give" title={'Partner with\n*the vision.*'} intro="Your generosity supports worship, discipleship, outreach and free, quality education for vulnerable children through the Vision Education Mission.">
        <span>Secure payments by Stripe</span>
        <span>One-time or monthly</span>
      </PageHero>
      <section className="pc ground-deep on-dark">
        <div className="pc-grid">
          <div className="pc-copy">
            <div className="eyebrow eyebrow--gold" data-reveal="up">Give online</div>
            <h2 className="pc-h2" data-reveal="line">Every gift <em>matters.</em></h2>
            <p data-reveal="up">You will be taken to Stripe’s secure checkout to complete your gift. We never see or store your card details. A receipt is emailed once your payment is confirmed.</p>
            {params.get('cancelled') && <div className="notice" role="status">Your checkout was canceled — no payment was taken. You can try again below.</div>}
          </div>
          <div className="panel" data-reveal="up" data-delay="150">
            {disabled && !loading ? (
              <div className="notice" role="status">Online giving is not available just yet. Please <Link to={P.contact} style={{ borderBottom: '1px solid var(--gold)' }}>contact the church office</Link> to give, or check back soon.</div>
            ) : null}
            <form className="form" onSubmit={submit} aria-disabled={disabled}>
              <div className="tabs" role="radiogroup" aria-label="Frequency">
                {cfg.frequencies.map((f) => (
                  <button key={f} type="button" role="radio" aria-checked={frequency === f} className={`tab${frequency === f ? ' is-on' : ''}`} onClick={() => setFrequency(f)}>{f === 'monthly' ? 'Monthly' : 'One-time'}</button>
                ))}
              </div>
              <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <legend className="field-k" style={{ marginBottom: 12 }}>Amount{frequency === 'monthly' ? ' per month' : ''}</legend>
                <div className="amounts">
                  {cfg.presetAmountsCents.map((c) => (
                    <button key={c} type="button" className={`amount${custom === '' && preset === c ? ' is-on' : ''}`} aria-pressed={custom === '' && preset === c} onClick={() => { setPreset(c); setCustom(''); }}>{formatMoney(c, cfg.currency)}</button>
                  ))}
                </div>
                <label className={`field${errors.amountCents ? ' has-err' : ''}`}>
                  <span className="field-k">Or enter an amount</span>
                  <span className="money"><span aria-hidden="true">$</span><input inputMode="decimal" placeholder="Other amount" value={custom} onChange={(e) => setCustom(e.target.value)} aria-invalid={Boolean(errors.amountCents)} /></span>
                  {errors.amountCents && <span className="field-err">{errors.amountCents}</span>}
                </label>
              </fieldset>
              {cfg.funds.length > 1 && (
                <label className="field"><span className="field-k">Designation</span>
                  <select value={fund} onChange={(e) => setFund(e.target.value)}>{cfg.funds.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}</select>
                </label>
              )}
              <div className="form-row">
                <label className={`field${errors['donor.name'] ? ' has-err' : ''}`}><span className="field-k">Name</span><input autoComplete="name" placeholder="Your name" value={donor.name} onChange={set('name')} maxLength={120} /></label>
                <label className={`field${errors['donor.email'] ? ' has-err' : ''}`}><span className="field-k">Email · for your receipt</span><input type="email" required autoComplete="email" placeholder="you@example.com" value={donor.email} onChange={set('email')} maxLength={254} />{errors['donor.email'] && <span className="field-err">{errors['donor.email']}</span>}</label>
              </div>
              <label className="field"><span className="field-k">Message · optional</span><textarea rows={2} value={donor.message} onChange={set('message')} maxLength={1000} placeholder="A note with your gift" /></label>
              <label className="check"><input type="checkbox" checked={donor.isAnonymous} onChange={set('isAnonymous')} />Give anonymously (your name won’t be publicly acknowledged)</label>
              {status.state === 'error' && <div className="form-error" role="alert">{status.message}</div>}
              <button type="submit" className="btn btn-gold btn-submit" style={{ alignSelf: 'flex-start' }} disabled={disabled || status.state === 'sending'}>
                {status.state === 'sending' ? 'Opening secure checkout…' : `Give ${Number.isFinite(amountCents) && !amountError ? formatMoney(amountCents, cfg.currency) : ''}${frequency === 'monthly' ? ' monthly' : ''}`} <span aria-hidden="true">→</span>
              </button>
              <span className="secure"><span aria-hidden="true">🔒</span> Processed securely by Stripe{cfg.mode === 'test' ? ' · TEST MODE — no real charges' : ''}</span>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
