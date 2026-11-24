import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../adminApi.js';
import { errorMessage } from '../../lib/api.js';
import { Badge, Confirm } from '../ui.jsx';
import { fmtDate } from '../util.js';
import { useAuth } from '../auth.jsx';

const ROLE_HELP = { editor: 'Website content only', admin: 'Content + prayer, messages, donations, settings', superadmin: 'Everything, including users' };
const PW_HELP = 'At least 12 characters with upper-case, lower-case and a number.';

export function Users({ notify }) {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', role: 'editor', password: '' });
  const [error, setError] = useState('');
  const load = useCallback(() => adminApi.get('/admin/users').then((r) => setUsers(r.data)).catch((e) => setError(errorMessage(e))), []);
  useEffect(() => { load(); }, [load]);
  const act = async (fn, msg) => { setError(''); try { await fn(); notify({ text: msg }); load(); } catch (e) { const d = e?.response?.data?.error?.details; setError(d ? d.map((x) => x.message).join(' · ') : errorMessage(e)); } };
  return (
    <section className="a-page">
      <header className="a-head"><div><h1>Admin users</h1><p className="a-sub">Changing a role or deactivating an account signs that person out immediately.</p></div></header>
      {error && <div className="a-alert">{error}</div>}
      <div className="a-table-wrap">
        <table className="a-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Last sign-in</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>{u.name}{u._id === me._id && <Badge tone="info">you</Badge>}</td>
                <td>{u.email}</td>
                <td><select value={u.role} onChange={(e) => act(() => adminApi.patch(`/admin/users/${u._id}`, { role: e.target.value }), 'Role updated.')} aria-label={`Role for ${u.name}`}>{Object.keys(ROLE_HELP).map((r) => <option key={r}>{r}</option>)}</select></td>
                <td>{u.active ? <Badge tone="ok">Active</Badge> : <Badge>Deactivated</Badge>}</td>
                <td>{fmtDate(u.lastLoginAt)}</td>
                <td className="a-row">
                  <button type="button" className="a-btn a-btn-sm" onClick={() => act(() => adminApi.patch(`/admin/users/${u._id}`, { active: !u.active }), u.active ? 'Deactivated.' : 'Reactivated.')}>{u.active ? 'Deactivate' : 'Reactivate'}</button>
                  <button type="button" className="a-btn a-btn-sm" onClick={() => { const p = window.prompt(`New password for ${u.name}\n${PW_HELP}`); if (p) act(() => adminApi.patch(`/admin/users/${u._id}`, { password: p }), 'Password reset.'); }}>Reset password</button>
                  {u._id !== me._id && <Confirm onConfirm={() => act(() => adminApi.delete(`/admin/users/${u._id}`), 'User deleted.')} className="a-btn a-btn-sm a-btn-danger" />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form className="a-panel" onSubmit={(e) => { e.preventDefault(); act(() => adminApi.post('/admin/users', form), 'User created.').then(() => setForm({ name: '', email: '', role: 'editor', password: '' })); }}>
        <h2>Add a user</h2>
        <div className="a-grid">
          <label className="a-field"><span className="a-label">Name</span><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="a-field"><span className="a-label">Email</span><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <label className="a-field"><span className="a-label">Role</span><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{Object.entries(ROLE_HELP).map(([r, h]) => <option key={r} value={r}>{r} — {h}</option>)}</select></label>
          <label className="a-field"><span className="a-label">Temporary password</span><input type="password" autoComplete="new-password" required minLength={12} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /><span className="a-help">{PW_HELP}</span></label>
        </div>
        <div className="a-actions"><button className="a-btn a-btn-primary" type="submit">Create user</button></div>
      </form>
    </section>
  );
}

export function Account({ notify }) {
  const { user, setToken } = useAuth();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    if (f.newPassword !== f.confirm) { setError('The new passwords do not match.'); return; }
    try {
      const { data } = await adminApi.post('/auth/change-password', { currentPassword: f.currentPassword, newPassword: f.newPassword });
      setToken(data.token, data.user);
      setF({ currentPassword: '', newPassword: '', confirm: '' });
      setError('');
      notify({ text: 'Password changed. Other devices have been signed out.' });
    } catch (err) { const d = err?.response?.data?.error?.details; setError(d ? d.map((x) => x.message).join(' · ') : errorMessage(err)); }
  }
  return (
    <section className="a-page">
      <header className="a-head"><div><h1>My account</h1><p className="a-sub">{user.name} · {user.email} · {user.role}</p></div></header>
      <form className="a-panel" onSubmit={submit}>
        <h2>Change password</h2>
        {error && <div className="a-alert">{error}</div>}
        <div className="a-grid">
          <label className="a-field"><span className="a-label">Current password</span><input type="password" autoComplete="current-password" required value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></label>
          <span />
          <label className="a-field"><span className="a-label">New password</span><input type="password" autoComplete="new-password" required minLength={12} value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /><span className="a-help">{PW_HELP}</span></label>
          <label className="a-field"><span className="a-label">Confirm new password</span><input type="password" autoComplete="new-password" required value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></label>
        </div>
        <div className="a-actions"><button className="a-btn a-btn-primary" type="submit">Change password</button></div>
      </form>
    </section>
  );
}
