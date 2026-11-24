import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { can as canRole } from '@cvm/roles';
import { adminApi, setUnauthorizedHandler, tokenStore } from './adminApi.js';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');

  const logoutLocal = useCallback((msg = '') => { tokenStore.set(null); setUser(null); setNotice(msg); }, []);
  useEffect(() => { setUnauthorizedHandler(() => logoutLocal('Your session has ended. Please sign in again.')); }, [logoutLocal]);

  useEffect(() => {
    if (!tokenStore.get()) { setReady(true); return; }
    adminApi.get('/auth/me').then((r) => setUser(r.data.user)).catch(() => tokenStore.set(null)).finally(() => setReady(true));
  }, []);

  const value = useMemo(() => ({
    user,
    ready,
    notice,
    can: (perm) => Boolean(user && canRole(user.role, perm)),
    async login(email, password) {
      const { data } = await adminApi.post('/auth/login', { email, password });
      tokenStore.set(data.token);
      setNotice('');
      setUser(data.user);
    },
    async logout() {
      try { await adminApi.post('/auth/logout'); } catch { /* token may already be invalid */ }
      logoutLocal('You have signed out.');
    },
    setToken(token, u) { tokenStore.set(token); if (u) setUser(u); },
  }), [user, ready, notice, logoutLocal]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
