import { useCallback, useEffect, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import emblem96 from '../assets/cvm-emblem-96.webp';
import './admin.css';
import { AuthProvider, useAuth } from './auth.jsx';
import { Toast } from './ui.jsx';
import { RESOURCES } from './resources.jsx';
import { ResourceEdit, ResourceList } from './ResourcePage.jsx';
import { Login } from './pages/Login.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { InboxItem, InboxList } from './pages/Inbox.jsx';
import { DonationDetail, Donations } from './pages/Donations.jsx';
import { Settings } from './pages/Settings.jsx';
import { Account, Users } from './pages/Users.jsx';

const NAV = [
  { to: '', label: 'Dashboard', end: true },
  { group: 'Events' },
  { to: 'events', label: 'Events', perm: 'content:write' },
  { to: 'announcements', label: 'Announcements', perm: 'content:write' },
  { group: 'Private' },
  { to: 'prayer-requests', label: 'Prayer requests', perm: 'private:read' },
  { to: 'contacts', label: 'Messages', perm: 'private:read' },
  { to: 'donations', label: 'Donations', perm: 'donations:read' },
  { to: 'settings', label: 'Giving settings', perm: 'donations:read' },
  { group: 'Account' },
  { to: 'users', label: 'Users', perm: 'users:manage' },
  { to: 'account', label: 'My account' },
];

function Shell() {
  const { user, ready, can, logout } = useAuth();
  const [toast, setToast] = useState(null);
  const [open, setOpen] = useState(false);
  const notify = useCallback((t) => setToast(t), []);
  const clear = useCallback(() => setToast(null), []);
  useEffect(() => {
    document.title = 'Admin | Christ Vision Ministries Global';
    let m = document.head.querySelector('meta[name="robots"]');
    if (!m) { m = document.createElement('meta'); m.name = 'robots'; document.head.appendChild(m); }
    m.content = 'noindex, nofollow';
  }, []);
  if (!ready) return <div className="a-login"><p>Loading…</p></div>;
  if (!user) return <Login />;
  const res = (key) => (
    <Route path={key}>
      <Route index element={<ResourceList cfg={RESOURCES[key]} />} />
      <Route path=":id" element={<ResourceEdit cfg={RESOURCES[key]} notify={notify} />} />
    </Route>
  );
  const items = NAV.filter((n) => n.group || !n.perm || can(n.perm));
  return (
    <div className="a-app">
      <aside className={`a-side${open ? ' is-open' : ''}`}>
        <div className="a-brand"><img src={emblem96} alt="" width="40" height="40" /><span>CVM Global<small>Admin</small></span></div>
        <button type="button" className="a-menu" onClick={() => setOpen((o) => !o)} aria-expanded={open}>{open ? 'Close' : 'Menu'}</button>
        <nav onClick={() => setOpen(false)}>
          {items.map((n, i) => (n.group ? <span key={i} className="a-nav-group">{n.group}</span> : <NavLink key={n.to} to={n.to} end={n.end}>{n.label}</NavLink>))}
        </nav>
        <div className="a-side-foot">
          <a href="/" target="_blank" rel="noreferrer">View website ↗</a>
          <button type="button" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <main className="a-main">
        <Routes>
          <Route index element={<Dashboard />} />
          {can('content:write') && <>{res('events')}{res('announcements')}</>}
          {can('donations:read') && <Route path="settings" element={<Settings notify={notify} />} />}
          {can('private:read') && <>
            <Route path="prayer-requests" element={<InboxList kind="prayer" />} />
            <Route path="prayer-requests/:id" element={<InboxItem kind="prayer" notify={notify} />} />
            <Route path="contacts" element={<InboxList kind="contact" />} />
            <Route path="contacts/:id" element={<InboxItem kind="contact" notify={notify} />} />
          </>}
          {can('donations:read') && <>
            <Route path="donations" element={<Donations notify={notify} />} />
            <Route path="donations/:id" element={<DonationDetail />} />
          </>}
          {can('users:manage') && <Route path="users" element={<Users notify={notify} />} />}
          <Route path="account" element={<Account notify={notify} />} />
          <Route path="*" element={<section className="a-page"><h1>Not available</h1><p className="a-sub">This page doesn’t exist or your role doesn’t have access.</p></section>} />
        </Routes>
      </main>
      <Toast toast={toast} onDone={clear} />
    </div>
  );
}

export default function AdminApp() {
  return <AuthProvider><Shell /></AuthProvider>;
}
