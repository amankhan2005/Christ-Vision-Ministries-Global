import { Link } from 'react-router-dom';
import emblem320 from '../assets/cvm-emblem-320.webp';
import { FOOTER_EXPLORE } from './nav.js';
import { P } from '../lib/paths.js';
import { useSettings, telHref, whatsappHref } from '../lib/settings.jsx';
import { ministries as allMinistries } from '../lib/content.js';

export function Footer() {
  const s = useSettings();
  const ministries = allMinistries();
  const c = s.contact || {};
  const lr = s.liberia || {};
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
    <footer className="footer ground-ivory on-ivory" data-screen-label="11 Footer">
      <div className="footer-stack">
        <div className="footer-top">
          <img src={emblem320} alt="Christ Vision Ministries Global logo" width="150" height="150" loading="lazy" />
          <p className="footer-tag" data-reveal="line">Raising Kingdom Leaders, <em>Transforming Nations.</em></p>
          {c.phone && (
            <a className="footer-call" href={telHref(c.phone)} aria-label={`Call us anytime: ${c.phone}`}>
              <span>Call us anytime</span>
              <strong>{c.phone}</strong>
            </a>
          )}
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
            {c.phone && <a href={telHref(c.phone)}>Phone · {c.phone}</a>}
            {c.mobile && <a href={telHref(c.mobile)}>Cell · {c.mobile}</a>}
            {c.email && <a href={`mailto:${c.email}`}>{c.email}</a>}
            {lr.address && <address className="footer-lr"><small>{lr.label || 'Liberia office'}</small>{lr.address}</address>}
            {lr.whatsapp && <a href={whatsappHref(lr.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label={`Chat on WhatsApp with our Liberia office, ${lr.whatsapp}`}>WhatsApp · {lr.whatsapp}</a>}
          </div>
          <div className="footer-col">
            <span>Follow</span>
            {follow.map((f) => <a key={f.href} href={f.href} target="_blank" rel="noopener noreferrer">{f.label}</a>)}
          </div>
        </div>
        <div className="footer-base">
          <span>© 2015–{year} {s.brandName || 'Christ Vision Ministries Global'}. All rights reserved.</span>
          <span className="footer-credit">Designed and Developed by <a href="https://www.webieapp.com/" target="_blank" rel="noopener noreferrer">WebieApp Solutions LLC</a></span>
        </div>
      </div>
    </footer>
  );
}
