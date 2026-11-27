import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import emblem192 from '../assets/cvm-emblem-192.webp';
import { NAV_LINKS } from './nav.js';
import { P } from '../lib/paths.js';
import { useSettings } from '../lib/settings.jsx';

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const settings = useSettings();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    const onResize = () => window.innerWidth >= 1180 && setOpen(false);
    window.addEventListener('resize', onResize);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); window.removeEventListener('resize', onResize); };
  }, [open]);

  const sunday = (region, place) => {
    const t = (settings.serviceTimes || []).find((s) => s.region === region);
    return `Sunday · ${place}${t?.time ? ` ${t.time}` : ''}`;
  };

  return (
    <>
      <header className="site-header">
        <nav className={`nav${scrolled || open ? ' is-solid' : ''}`} aria-label="Main">
          <Link to={P.home} className="brand" aria-label="Christ Vision Ministries Global — home">
            <img src={emblem192} alt="Christ Vision Ministries Global logo" width="60" height="60" decoding="async" />
            <span className="brand-name"><span>Christ Vision</span><span>Ministries Global</span></span>
          </Link>
          <div className="nav-links">
            {NAV_LINKS.map((l) => (
              <NavLink key={l.href} to={l.href} end={l.href === P.home}>{l.label}</NavLink>
            ))}
          </div>
          <div className="nav-actions">
            <Link to={P.donate} className="nav-donate">Donate</Link>
            <button type="button" className="menu-btn" aria-expanded={open} aria-controls="site-menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((o) => !o)}>
              {open ? 'Close' : 'Menu'}
            </button>
          </div>
        </nav>
      </header>
      {open && (
        <div className="menu" id="site-menu" role="dialog" aria-modal="true" aria-label="Site menu">
          <div className="menu-list">
            {NAV_LINKS.map((l, i) => (
              <Link key={l.href} to={l.href} onClick={() => setOpen(false)}>
                <span className="menu-num">{String(i + 1).padStart(2, '0')}</span>{l.label}
              </Link>
            ))}
          </div>
          <div className="menu-foot">
            <span>{sunday('massachusetts', 'Massachusetts')}</span>
            <span>{sunday('liberia', 'Liberia')}</span>
            {settings.contact?.email && <a href={`mailto:${settings.contact.email}`}>{settings.contact.email}</a>}
          </div>
        </div>
      )}
    </>
  );
}
