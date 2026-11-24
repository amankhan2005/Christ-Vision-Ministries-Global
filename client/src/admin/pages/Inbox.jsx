import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { adminApi } from '../adminApi.js';
import { errorMessage } from '../../lib/api.js';
import { Badge, Confirm, Pager, statusTone } from '../ui.jsx';
import { fmtDate } from '../util.js';

const CFG = {
  prayer: { endpoint: 'prayer-requests', title: 'Prayer requests', statuses: ['new', 'praying', 'followed-up', 'answered', 'archived'], private: true },
  contact: { endpoint: 'contacts', title: 'Contact messages', statuses: ['new', 'read', 'replied', 'archived'] },
};

/** Private inbox (admin/superadmin only). Prayer requests are never exposed publicly. */
export function InboxList({ kind }) {
  const cfg = CFG[kind];
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const page = Number(params.get('page') || 1);
  const status = params.get('status') || '';
  const q = params.get('q') || '';
  const load = useCallback(() => adminApi.get(`/admin/${cfg.endpoint}`, { params: { page, status: status || undefined, q: q || undefined, limit: 25 } }).then((r) => setData(r.data)).catch((e) => setError(errorMessage(e))), [cfg.endpoint, page, status, q]);
  useEffect(() => { load(); }, [load]);
  const upd = (k, v) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); if (k !== 'page') p.delete('page'); setParams(p); };
  return (
    <section className="a-page">
      <header className="a-head"><div><h1>{cfg.title}</h1>{cfg.private && <p className="a-sub">Private. Visible only to admins. Do not share outside the pastoral team.</p>}</div></header>
      <div className="a-toolbar">
        <input type="search" placeholder="Search…" defaultValue={q} onKeyDown={(e) => e.key === 'Enter' && upd('q', e.currentTarget.value)} onBlur={(e) => upd('q', e.target.value)} aria-label="Search" />
        <select value={status} onChange={(e) => upd('status', e.target.value)} aria-label="Status"><option value="">Status: all</option>{cfg.statuses.map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      {error && <div className="a-alert">{error}</div>}
      <div className="a-table-wrap">
        <table className="a-table">
          <thead><tr><th>From</th><th>{kind === 'prayer' ? 'Request' : 'Subject'}</th><th>Received</th><th>Status</th></tr></thead>
          <tbody>
            {data?.items.map((m) => (
              <tr key={m._id} className={m.status === 'new' ? 'is-new' : ''}>
                <td><Link to={m._id}>{m.isAnonymous ? <em>Anonymous</em> : m.name || '(no name)'}</Link>{m.email && <div className="a-help">{m.email}</div>}</td>
                <td className="a-clip">{kind === 'prayer' ? m.message : m.subject}</td>
                <td>{fmtDate(m.createdAt)}</td>
                <td><Badge tone={statusTone(m.status)}>{m.status}</Badge></td>
              </tr>
            ))}
            {data && !data.items.length && <tr><td colSpan={4} className="a-empty">No {cfg.title.toLowerCase()}.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={data?.page} pages={data?.pages} onPage={(p) => upd('page', String(p))} />
    </section>
  );
}

export function InboxItem({ kind, notify }) {
  const cfg = CFG[kind];
  const { id } = useParams();
  const [m, setM] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    adminApi.get(`/admin/${cfg.endpoint}/${id}`).then(async (r) => {
      setM(r.data);
      if (kind === 'contact' && r.data.status === 'new') {
        const { data } = await adminApi.patch(`/admin/${cfg.endpoint}/${id}`, { status: 'read' });
        setM(data);
      }
    }).catch((e) => setError(errorMessage(e)));
  }, [cfg.endpoint, id, kind]);
  async function save(patch) {
    setSaving(true);
    try { const { data } = await adminApi.patch(`/admin/${cfg.endpoint}/${id}`, patch); setM(data); notify({ text: 'Saved.' }); } catch (e) { setError(errorMessage(e)); } finally { setSaving(false); }
  }
  async function remove() {
    try { await adminApi.delete(`/admin/${cfg.endpoint}/${id}`); notify({ text: 'Deleted.' }); window.history.back(); } catch (e) { setError(errorMessage(e)); }
  }
  if (!m) return <section className="a-page">{error ? <div className="a-alert">{error}</div> : <p>Loading…</p>}</section>;
  return (
    <section className="a-page">
      <header className="a-head"><div><Link to=".." className="a-back">← {cfg.title}</Link><h1>{kind === 'prayer' ? 'Prayer request' : m.subject}</h1><div className="a-meta"><Badge tone={statusTone(m.status)}>{m.status}</Badge><span>{fmtDate(m.createdAt)}</span>{m.isAnonymous && <Badge tone="info">Anonymous</Badge>}</div></div></header>
      {error && <div className="a-alert">{error}</div>}
      <div className="a-panel">
        <dl className="a-dl">
          {!m.isAnonymous && <><dt>Name</dt><dd>{m.name || '—'}</dd></>}
          <dt>Email</dt><dd>{m.email ? <a href={`mailto:${m.email}`}>{m.email}</a> : '—'}</dd>
          {m.phone && <><dt>Phone</dt><dd><a href={`tel:${m.phone}`}>{m.phone}</a></dd></>}
          {kind === 'contact' && <><dt>Reason</dt><dd>{m.reason}{m.source && m.source !== 'contact' ? ` · from ${m.source}` : ''}</dd></>}
          <dt>Confirmation email</dt><dd>{m.confirmationEmailSent ? 'Sent' : 'Not sent'}</dd>
        </dl>
        <blockquote className="a-message">{m.message}</blockquote>
      </div>
      <div className="a-panel">
        <div className="a-grid">
          <label className="a-field"><span className="a-label">Status</span>
            <select value={m.status} onChange={(e) => save({ status: e.target.value })} disabled={saving}>{cfg.statuses.map((s) => <option key={s}>{s}</option>)}</select>
          </label>
          <div className="a-span">
            <label className="a-field"><span className="a-label">Internal notes</span><textarea rows={4} value={m.adminNotes || ''} onChange={(e) => setM({ ...m, adminNotes: e.target.value })} /></label>
          </div>
        </div>
        <div className="a-actions">
          <button type="button" className="a-btn a-btn-primary" disabled={saving} onClick={() => save({ adminNotes: m.adminNotes })}>Save notes</button>
          {kind === 'contact' && m.email && <a className="a-btn" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}>Reply by email</a>}
          <Confirm onConfirm={remove} />
        </div>
      </div>
    </section>
  );
}
