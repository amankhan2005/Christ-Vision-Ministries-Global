import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { adminApi } from './adminApi.js';
import { errorMessage } from '../lib/api.js';
import { Badge, Confirm, Field, Pager, statusTone } from './ui.jsx';
import { getPath, setPath } from './util.js';

/**
 * Generic CRUD screen driven by a resource config:
 *   { key, title, singular, endpoint, columns[], fields[], filters[], defaults, publicPath(item), extra(item) }
 */
export function ResourceList({ cfg, toast }) {
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState(cfg.initialFilters || {});
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      const { data: d } = await adminApi.get(`/admin/${cfg.endpoint}`, { params: { q: q || undefined, page, limit: 25, ...filters } });
      setData(d);
      setError('');
    } catch (e) { setError(errorMessage(e)); }
  }, [cfg.endpoint, q, page, filters]);
  useEffect(() => { const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t); }, [load, q]);

  return (
    <section className="a-page">
      <header className="a-head">
        <div><h1>{cfg.title}</h1>{cfg.intro && <p className="a-sub">{cfg.intro}</p>}</div>
        {cfg.canCreate !== false && <Link className="a-btn a-btn-primary" to="new">+ New {cfg.singular}</Link>}
      </header>
      <div className="a-toolbar">
        <input type="search" placeholder={`Search ${cfg.title.toLowerCase()}…`} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search" />
        {(cfg.filters || []).map((f) => (
          <select key={f.name} value={filters[f.name] || ''} onChange={(e) => { setFilters((s) => ({ ...s, [f.name]: e.target.value || undefined })); setPage(1); }} aria-label={f.label}>
            <option value="">{f.label}: all</option>
            {f.options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
          </select>
        ))}
      </div>
      {error && <div className="a-alert">{error}</div>}
      <div className="a-table-wrap">
        <table className="a-table">
          <thead><tr>{cfg.columns.map((c) => <th key={c.label}>{c.label}</th>)}</tr></thead>
          <tbody>
            {data?.items?.map((it) => (
              <tr key={it._id}>
                {cfg.columns.map((c, i) => (
                  <td key={c.label}>{i === 0 ? <Link to={it._id}>{c.render ? c.render(it) : getPath(it, c.path) || '(untitled)'}</Link> : c.render ? c.render(it) : String(getPath(it, c.path) ?? '')}</td>
                ))}
              </tr>
            ))}
            {data && !data.items.length && <tr><td colSpan={cfg.columns.length} className="a-empty">Nothing here yet.</td></tr>}
            {!data && !error && <tr><td colSpan={cfg.columns.length} className="a-empty">Loading…</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={data?.page} pages={data?.pages} onPage={setPage} />
      {toast}
    </section>
  );
}

export function ResourceEdit({ cfg, notify, canWrite = true }) {
  const { id } = useParams();
  const isNew = id === 'new';
  const nav = useNavigate();
  const [item, setItem] = useState(isNew ? structuredClone(cfg.defaults || {}) : null);
  const [error, setError] = useState('');
  const [details, setDetails] = useState([]);
  const [saving, setSaving] = useState(false);
  const [options, setOptions] = useState({});

  useEffect(() => {
    if (isNew) return;
    adminApi.get(`/admin/${cfg.endpoint}/${id}`).then((r) => setItem(cfg.afterLoad ? cfg.afterLoad(r.data) : r.data)).catch((e) => setError(errorMessage(e)));
  }, [cfg.endpoint, id, isNew]);
  useEffect(() => {
    (cfg.fields || []).filter((f) => f.optionsFrom).forEach((f) => f.optionsFrom().then((opts) => setOptions((o) => ({ ...o, [f.name]: opts }))).catch(() => {}));
  }, [cfg.fields]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setDetails([]);
    const body = cfg.beforeSave ? cfg.beforeSave(item) : item;
    try {
      const { data } = isNew ? await adminApi.post(`/admin/${cfg.endpoint}`, body) : await adminApi.patch(`/admin/${cfg.endpoint}/${id}`, body);
      setItem(cfg.afterLoad ? cfg.afterLoad(data) : data);
      notify({ text: `${cfg.singular} saved.` });
      if (isNew) nav(`../${data._id}`, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setDetails(err?.response?.data?.error?.details || []);
    } finally { setSaving(false); }
  }
  async function remove() {
    try {
      await adminApi.delete(`/admin/${cfg.endpoint}/${id}`);
      notify({ text: `${cfg.singular} deleted.` });
      nav('..');
    } catch (err) { setError(errorMessage(err)); }
  }

  if (!item) return <section className="a-page">{error ? <div className="a-alert">{error}</div> : <p>Loading…</p>}</section>;
  const visible = (f) => !f.showIf || f.showIf(item);
  return (
    <section className="a-page">
      <header className="a-head">
        <div>
          <Link to=".." className="a-back">← {cfg.title}</Link>
          <h1>{isNew ? `New ${cfg.singular}` : getPath(item, cfg.titleField || 'name') || getPath(item, 'title') || cfg.singular}</h1>
          <div className="a-meta">
            {item.status && <Badge tone={statusTone(item.status)}>{item.status}</Badge>}
            {!isNew && cfg.publicPath && item.status === 'published' && <a href={cfg.publicPath(item)} target="_blank" rel="noreferrer">View on site ↗</a>}
            {!isNew && cfg.badges?.(item)}
          </div>
        </div>
      </header>
      <form className="a-form" onSubmit={save}>
        {error && <div className="a-alert" role="alert">{error}{details.length > 0 && <ul>{details.map((d) => <li key={d.field}>{d.field}: {d.message}</li>)}</ul>}</div>}
        <div className="a-grid">
          {cfg.fields.filter(visible).map((f) => (
            <div key={f.name} className={f.wide || ['textarea', 'repeater', 'image', 'confirmable', 'group'].includes(f.type) ? 'a-span' : ''}>
              <Field f={f} options={options[f.name]} value={getPath(item, f.name)} onChange={(v) => setItem((it) => setPath(it, f.name, v))} />
            </div>
          ))}
        </div>
        <div className="a-actions">
          <button className="a-btn a-btn-primary" type="submit" disabled={saving || !canWrite}>{saving ? 'Saving…' : 'Save'}</button>
          {!isNew && cfg.canDelete !== false && <Confirm onConfirm={remove} disabled={!canWrite} />}
        </div>
      </form>
      {!isNew && cfg.extra && cfg.extra(item, notify)}
    </section>
  );
}
