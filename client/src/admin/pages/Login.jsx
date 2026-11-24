import { useState } from 'react';
import emblem224 from '../../assets/cvm-emblem-224.webp';
import { useAuth } from '../auth.jsx';
import { errorMessage } from '../../lib/api.js';

export function Login() {
  const { login, notice } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try { await login(email, password); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }
  return (
    <div className="a-login">
      <form className="a-login-card" onSubmit={submit}>
        <img src={emblem224} alt="Christ Vision Ministries Global logo" width="88" height="88" />
        <h1>Admin sign in</h1>
        <p className="a-sub">Christ Vision Ministries Global</p>
        {notice && <div className="a-info">{notice}</div>}
        {error && <div className="a-alert" role="alert">{error}</div>}
        <label className="a-field"><span className="a-label">Email</span><input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="a-field"><span className="a-label">Password</span><input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button className="a-btn a-btn-primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <a className="a-help" href="/">← Back to website</a>
      </form>
    </div>
  );
}
