import { useEffect, useState } from 'react';
import { adminApi } from '../adminApi.js';
import { errorMessage } from '../../lib/api.js';
import { Field } from '../ui.jsx';
import { getPath, setPath } from '../util.js';
import { useAuth } from '../auth.jsx';

// Website content (contact details, service times, social links…) now lives in the
// frontend (client/src/content/site.js). Only giving options are managed here because
// the API uses them to validate Stripe Checkout requests.
const SECTIONS = [
  { title: 'Giving', fields: [
    { name: 'donation.presetDollars', label: 'Preset amounts (USD, comma separated)', help: 'e.g. 25, 50, 100, 250, 500' },
    { name: 'donation.funds', label: 'Funds / designations', type: 'repeater', itemLabel: 'fund', titleField: 'label', fields: [{ name: 'key', label: 'Key (no spaces)' }, { name: 'label', label: 'Label' }] },
  ] },
];

export function Settings({ notify }) {
  const { can } = useAuth();
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const toForm = (d) => ({ ...d, donation: { ...d.donation, presetDollars: (d.donation?.presetAmountsCents || []).map((c) => c / 100).join(', ') } });
  useEffect(() => { adminApi.get('/admin/settings').then((r) => setS(toForm(r.data))).catch((e) => setError(errorMessage(e))); }, []);
  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const presets = String(s.donation?.presetDollars || '').split(',').map((x) => Math.round(parseFloat(x) * 100)).filter((n) => Number.isFinite(n) && n > 0);
    const body = { donation: { presetAmountsCents: presets, funds: s.donation?.funds || [] } };
    try { const { data } = await adminApi.put('/admin/settings', body); setS(toForm(data)); notify({ text: 'Settings saved.' }); } catch (err) { setError(errorMessage(err)); } finally { setSaving(false); }
  }
  if (!s) return <section className="a-page">{error ? <div className="a-alert">{error}</div> : <p>Loading…</p>}</section>;
  const writable = can('donations:manage');
  return (
    <section className="a-page">
      <header className="a-head"><div><h1>Giving settings</h1>{!writable && <p className="a-sub">Read-only for your role.</p>}</div></header>
      <form className="a-form" onSubmit={save}>
        {error && <div className="a-alert">{error}</div>}
        {SECTIONS.map((sec) => (
          <div className="a-panel" key={sec.title}>
            <h2>{sec.title}</h2>
            {sec.note && <p className="a-sub">{sec.note}</p>}
            <div className="a-grid">
              {sec.fields.map((f) => (
                <div key={f.name} className={f.wide || ['repeater', 'confirmable'].includes(f.type) ? 'a-span' : ''}>
                  <Field f={f} value={getPath(s, f.name)} onChange={(v) => setS((x) => setPath(x, f.name, v))} />
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="a-actions a-sticky"><button className="a-btn a-btn-primary" type="submit" disabled={saving || !writable}>{saving ? 'Saving…' : 'Save settings'}</button></div>
      </form>
    </section>
  );
}
