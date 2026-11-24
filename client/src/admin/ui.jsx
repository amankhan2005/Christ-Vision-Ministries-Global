import { useEffect, useRef, useState } from 'react';
import { adminApi } from './adminApi.js';
import { errorMessage } from '../lib/api.js';
import { getPath, setPath, toLocalInput, fromLocalInput } from './util.js';

export const Badge = ({ tone = 'neutral', children }) => <span className={`badge badge-${tone}`}>{children}</span>;
export const statusTone = (s) => ({ published: 'ok', paid: 'ok', active: 'ok', answered: 'ok', replied: 'ok', registered: 'ok', draft: 'warn', pending: 'warn', new: 'info', praying: 'info', read: 'neutral', 'followed-up': 'info', past_due: 'warn', failed: 'bad', expired: 'neutral', canceled: 'neutral', needs_review: 'bad', refunded: 'neutral', archived: 'neutral', cancelled: 'neutral' }[s] || 'neutral');

export function Toast({ toast, onDone }) {
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(onDone, 4000); return () => clearTimeout(t); }, [toast, onDone]);
  if (!toast) return null;
  return <div className={`toast toast-${toast.tone || 'ok'}`} role="status">{toast.text}</div>;
}

export function Confirm({ label = 'Delete', confirmLabel = 'Confirm delete', onConfirm, className = 'a-btn a-btn-danger', disabled }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return undefined; const t = setTimeout(() => setArmed(false), 4000); return () => clearTimeout(t); }, [armed]);
  return (
    <button type="button" className={className} disabled={disabled} onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? confirmLabel : label}
    </button>
  );
}

export function Pager({ page, pages, onPage }) {
  if (!pages || pages <= 1) return null;
  return (
    <div className="pager">
      <button type="button" className="a-btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>← Prev</button>
      <span>Page {page} of {pages}</span>
      <button type="button" className="a-btn" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next →</button>
    </div>
  );
}

// ---------------------------------------------------------------- image upload field
export function ImageField({ value, onChange, label, help }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const input = useRef(null);
  async function upload(file) {
    if (!file) return;
    setBusy(true);
    setErr('');
    const fd = new FormData();
    fd.append('image', file);
    fd.append('alt', value?.alt || '');
    try {
      const { data } = await adminApi.post('/admin/media', fd);
      onChange({ ...data.image, alt: value?.alt || '' });
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }
  return (
    <div className="a-field a-image">
      <span className="a-label">{label}</span>
      <div className="a-image-row">
        <div className="a-thumb">{value?.url ? <img src={value.variants?.[0]?.url || value.url} alt="" /> : <span>No photo — design placeholder shows</span>}</div>
        <div className="a-image-ctl">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" onChange={(e) => upload(e.target.files?.[0])} disabled={busy} aria-label={`Upload ${label}`} />
          {busy && <span className="a-help">Uploading and optimizing…</span>}
          {err && <span className="a-err">{err}</span>}
          {value?.url && (
            <>
              <label className="a-field"><span className="a-label">Alt text (describe the photo)</span><input value={value.alt || ''} onChange={(e) => onChange({ ...value, alt: e.target.value })} placeholder="e.g. Choir singing during Sunday worship at Christ Vision Ministries" /></label>
              <details className="a-details" open={Boolean(value.credit?.source === 'stock' && !value.credit?.license)}>
                <summary>Crop focus &amp; photo credit</summary>
                <label className="a-field"><span className="a-label">Focus point (keeps faces inside arch crops)</span><input value={value.focus || ''} onChange={(e) => onChange({ ...value, focus: e.target.value })} placeholder="e.g. 50% 30% (horizontal vertical)" /></label>
                <label className="a-field"><span className="a-label">Source</span>
                  <select value={value.credit?.source || ''} onChange={(e) => onChange({ ...value, credit: { ...value.credit, source: e.target.value } })}>
                    <option value="">— not set —</option><option value="church">Church photograph</option><option value="stock">Licensed stock (credit required)</option><option value="youtube">Church YouTube frame</option><option value="other">Other</option>
                  </select>
                </label>
                {value.credit?.source && value.credit.source !== 'church' && (
                  <>
                    <label className="a-field"><span className="a-label">Photographer / author</span><input value={value.credit?.author || ''} onChange={(e) => onChange({ ...value, credit: { ...value.credit, author: e.target.value } })} /></label>
                    <label className="a-field"><span className="a-label">License (e.g. CC BY-SA 4.0)</span><input value={value.credit?.license || ''} onChange={(e) => onChange({ ...value, credit: { ...value.credit, license: e.target.value } })} /></label>
                    <label className="a-field"><span className="a-label">Source page URL</span><input value={value.credit?.sourceUrl || ''} onChange={(e) => onChange({ ...value, credit: { ...value.credit, sourceUrl: e.target.value } })} /></label>
                  </>
                )}
                <span className="a-help">Credited photos are listed on the public Photo credits page.</span>
              </details>
              <button type="button" className="a-btn" onClick={() => onChange(null)}>Remove photo</button>
            </>
          )}
          <span className="a-help">{help || 'Use only approved church photographs. JPEG/PNG/WebP up to 8 MB; location data is removed automatically.'}</span>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- generic field renderer
export function Field({ f, value, onChange, options }) {
  const id = `f-${f.name}`;
  const common = { id, required: f.required, placeholder: f.placeholder, disabled: f.readOnly };
  let control;
  switch (f.type) {
    case 'textarea':
      control = <textarea {...common} rows={f.rows || 4} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
      break;
    case 'number':
      control = <input {...common} type="number" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))} />;
      break;
    case 'checkbox':
      return <label className="a-check"><input id={id} type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} disabled={f.readOnly} /> {f.label}{f.help && <span className="a-help"> — {f.help}</span>}</label>;
    case 'select':
      control = (
        <select {...common} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          {(options || f.options).map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o || '—'}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
        </select>
      );
      break;
    case 'datetime':
      control = <input {...common} type="datetime-local" value={toLocalInput(value)} onChange={(e) => onChange(fromLocalInput(e.target.value))} />;
      break;
    case 'date':
      control = <input {...common} type="date" value={value ? String(value).slice(0, 10) : ''} onChange={(e) => onChange(e.target.value || null)} />;
      break;
    case 'tags':
      control = <input {...common} value={(value || []).join(', ')} onChange={(e) => onChange(e.target.value.split(',').map((t) => t.trim()).filter(Boolean))} />;
      break;
    case 'image':
      return <ImageField value={value} onChange={onChange} label={f.label} help={f.help} />;
    case 'confirmable':
      return (
        <fieldset className="a-confirmable">
          <legend className="a-label">{f.label} {value?.confirmed ? <Badge tone="ok">Confirmed</Badge> : <Badge tone="warn">Awaiting confirmation — hidden from public</Badge>}</legend>
          {f.multiline ? <textarea rows={2} value={value?.value || ''} onChange={(e) => onChange({ ...value, value: e.target.value })} /> : <input value={value?.value || ''} onChange={(e) => onChange({ ...value, value: e.target.value })} />}
          <label className="a-check"><input type="checkbox" checked={Boolean(value?.confirmed)} onChange={(e) => onChange({ ...value, confirmed: e.target.checked })} /> Confirmed by the church — publish</label>
          <input className="a-note" value={value?.note || ''} onChange={(e) => onChange({ ...value, note: e.target.value })} placeholder="Internal note (not published)" />
          {f.help && <span className="a-help">{f.help}</span>}
        </fieldset>
      );
    case 'repeater':
      return <Repeater f={f} value={value || []} onChange={onChange} />;
    case 'group':
      return (
        <fieldset className="a-group">
          <legend className="a-label">{f.label}</legend>
          {f.fields.map((sf) => <Field key={sf.name} f={{ ...sf, name: `${f.name}.${sf.name}` }} value={getPath(value || {}, sf.name)} onChange={(v) => onChange(setPath(value || {}, sf.name, v))} />)}
        </fieldset>
      );
    default:
      control = <input {...common} type={f.inputType || 'text'} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
  }
  return (
    <label className="a-field" htmlFor={id}>
      <span className="a-label">{f.label}{f.required && ' *'}</span>
      {control}
      {f.help && <span className="a-help">{f.help}</span>}
    </label>
  );
}

export function Repeater({ f, value, onChange }) {
  const blank = () => Object.fromEntries(f.fields.map((sf) => [sf.name, sf.default ?? (sf.type === 'checkbox' ? false : sf.type === 'repeater' ? [] : '')]));
  const move = (i, d) => { const a = [...value]; const [x] = a.splice(i, 1); a.splice(i + d, 0, x); onChange(a); };
  return (
    <fieldset className="a-repeater">
      <legend className="a-label">{f.label}</legend>
      {f.help && <span className="a-help">{f.help}</span>}
      {value.map((item, i) => (
        <div className="a-rep-item" key={item._id || i}>
          <div className="a-rep-head">
            <strong>{item[f.titleField || f.fields[0].name] || `${f.itemLabel || 'Item'} ${i + 1}`}</strong>
            <span>
              <button type="button" className="a-btn a-btn-sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
              <button type="button" className="a-btn a-btn-sm" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
              <button type="button" className="a-btn a-btn-sm a-btn-danger" onClick={() => onChange(value.filter((_, j) => j !== i))}>Remove</button>
            </span>
          </div>
          <div className="a-grid">
            {f.fields.map((sf) => (
              <div key={sf.name} className={sf.wide || ['textarea', 'repeater', 'image'].includes(sf.type) ? 'a-span' : ''}>
                <Field f={{ ...sf, name: `${f.name}-${i}-${sf.name}` }} value={getPath(item, sf.name)} onChange={(v) => onChange(value.map((it, j) => (j === i ? setPath(it, sf.name, v) : it)))} />
              </div>
            ))}
          </div>
        </div>
      ))}
      <button type="button" className="a-btn" onClick={() => onChange([...value, blank()])}>+ Add {f.itemLabel || 'item'}</button>
    </fieldset>
  );
}
