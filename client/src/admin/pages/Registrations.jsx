import { useCallback, useEffect, useState } from 'react';
import { adminApi, downloadFile } from '../adminApi.js';
import { errorMessage } from '../../lib/api.js';
import { Badge, Confirm, statusTone } from '../ui.jsx';
import { fmtDate } from '../util.js';
import { useAuth } from '../auth.jsx';

export function Registrations({ event, notify }) {
  const { can } = useAuth();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => adminApi.get(`/admin/events/${event._id}/registrations`).then((r) => setD(r.data)).catch((e) => setError(errorMessage(e))), [event._id]);
  useEffect(() => { if (can('private:read')) load(); }, [load, can]);
  if (!can('private:read')) return <div className="a-panel"><h2>Registrations</h2><p className="a-sub">Registrations contain personal data and are visible to admins only.</p></div>;
  const setStatus = async (id, status) => { try { await adminApi.patch(`/admin/events/${event._id}/registrations/${id}`, { status }); load(); } catch (e) { setError(errorMessage(e)); } };
  const del = async (id) => { try { await adminApi.delete(`/admin/events/${event._id}/registrations/${id}`); notify({ text: 'Registration removed.' }); load(); } catch (e) { setError(errorMessage(e)); } };
  return (
    <div className="a-panel">
      <div className="a-head"><h2>Registrations {d && <Badge tone="info">{d.attendees} attending</Badge>}</h2>
        <button type="button" className="a-btn" onClick={() => downloadFile(`/admin/events/${event._id}/registrations`, { format: 'csv' }, 'registrations.csv').catch((e) => setError(errorMessage(e)))}>Export CSV</button>
      </div>
      {error && <div className="a-alert">{error}</div>}
      <div className="a-table-wrap">
        <table className="a-table">
          <thead><tr><th>Name</th><th>Email</th><th>Guests</th><th>Registered</th><th>Status</th><th /></tr></thead>
          <tbody>
            {d?.items.map((r) => (
              <tr key={r._id}>
                <td>{r.name}</td><td><a href={`mailto:${r.email}`}>{r.email}</a></td><td>{r.guests}</td><td>{fmtDate(r.createdAt)}</td>
                <td><select value={r.status} onChange={(e) => setStatus(r._id, e.target.value)} aria-label="Registration status">{[['registered', 'registered'], ['attended', 'attended'], ['cancelled', 'canceled']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select> <Badge tone={statusTone(r.status)}>{r.status === 'cancelled' ? 'canceled' : r.status}</Badge></td>
                <td><Confirm label="Remove" onConfirm={() => del(r._id)} className="a-btn a-btn-sm a-btn-danger" /></td>
              </tr>
            ))}
            {d && !d.items.length && <tr><td colSpan={6} className="a-empty">No registrations yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
