import { Link } from 'react-router-dom';
import emblem320 from '../assets/cvm-emblem-320.webp';
import { FOOTER_EXPLORE } from './nav.js';
import { P } from '../lib/paths.js';
import { useSettings, telHref } from '../lib/settings.jsx';
import { ministries as allMinistries } from '../lib/content.js';

export function Footer() {
  const s = useSettings();
  const ministries = allMinistries();
  const c = s.contact || {};
  const social = s.social || {};
  const follow = [
    social.youtube && { label: 'YouTube', href: social.youtube },
    social.boxcast && { label: 'BoxCast · Live', href: social.boxcast },
    social.facebook && { label: 'Facebook', href: social.facebook },
    social.instagram && { label: 'Instagram', href: social.instagram },
    social.tiktok && { label: 'TikTok', href: social.tiktok },
    social.x && { label: 'X', href: social.x },
  ].filter(Boolean);
  const year = new Date().getFullYear();

  return (
    <footer className="footer ground-deepest on-dark" data-screen-label="10 Footer">
      <div className="footer-stack">
        <div className="footer-top">
          <img src={emblem320} alt="Christ Vision Ministries Global logo" width="150" height="150" loading="lazy" />
          <p className="footer-tag" data-reveal="line">Raising Kingdom Leaders, <em>Transforming Nations.</em></p>
        </div>
        <div className="footer-cols">
          <nav className="footer-col" aria-label="Explore">
            <span>Explore</span>
            {FOOTER_EXPLORE.map((l) => <Link key={l.href} to={l.href}>{l.label}</Link>)}
          </nav>
          <nav className="footer-col" aria-label="Ministries">
            <span>Ministries</span>
            {ministries.map((m) => <Link key={m.slug} to={m.path}>{m.name}</Link>)}
            <Link to={P.visionEducationMission}>Vision Education Mission</Link>
          </nav>
          <div className="footer-col">
            <span>Visit &amp; Contact</span>
            <address>{c.addressLine}<br />{c.city}, {c.region} {c.postalCode}</address>
            {c.phone && <a href={telHref(c.phone)}>{c.phone}</a>}
            {c.mobile && <a href={telHref(c.mobile)}>{c.mobile}</a>}
            {c.email && <a href={`mailto:${c.email}`}>{c.email}</a>}
          </div>
          <div className="footer-col">
            <span>Follow</span>
            {follow.map((f) => <a key={f.href} href={f.href} target="_blank" rel="noopener noreferrer">{f.label}</a>)}
          </div>
        </div>
        <div className="footer-base">
          <span>© 2015–{year} {s.brandName || 'Christ Vision Ministries Global'}. All rights reserved.</span>
          <span><Link to={P.photoCredits}>Photo credits</Link> · christvisionministries.org</span>
        </div>
      </div>
    </footer>
  );
}
