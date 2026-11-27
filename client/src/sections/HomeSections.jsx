import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ImageSlot } from '../components/ImageSlot.jsx';
import { MinistriesIndex } from '../components/MinistriesIndex.jsx';
import { EventRows } from '../components/EventRows.jsx';
import { PrayerContactPanel } from '../components/PrayerContactPanel.jsx';
import { MaskedLines, inline, paragraphs } from '../lib/text.jsx';
import { useHeroIntro } from '../motion/useHeroIntro.js';
import { useSettings, useService, telHref, whatsappHref, fullAddress } from '../lib/settings.jsx';
import { PHOTOS } from '../content/photos.js';
import { leaders as allLeaders, ministries as allMinistries } from '../lib/content.js';
import { clock, leaderName } from '../lib/format.js';
import { P } from '../lib/paths.js';
import { useMediaQuery } from '../lib/useMediaQuery.js';
import emblem520 from '../assets/cvm-emblem-520.webp';

const TBA = 'Time to be announced';
const Cta = ({ cta, variant = 'btn-gold', arrow = true }) =>
  /^https?:/.test(cta.href)
    ? <a className={`btn ${variant}`} href={cta.href} target="_blank" rel="noopener noreferrer">{cta.label} {arrow && <span aria-hidden="true">→</span>}</a>
    : <Link className={`btn ${variant}`} to={cta.href}>{cta.label} {arrow && <span aria-hidden="true">→</span>}</Link>;

export function WatchOnlineButton({ className = 'btn btn-ghost' }) {
  const s = useSettings();
  const yt = s.social?.youtube;
  if (yt) return <a href={yt} target="_blank" rel="noopener noreferrer" className={className}><span className="btn-play" aria-hidden="true">▶</span> Watch Online</a>;
  return <Link to={P.live} className={className}><span className="btn-play" aria-hidden="true">▶</span> Watch Online</Link>;
}

// ---------------------------------------------------------------- 01 Hero · Cathedral
export function HeroSection({ sec }) {
  const ref = useHeroIntro();
  const ma = useService('massachusetts');
  const lr = useService('liberia');
  return (
    <section ref={ref} id="home" className="hero" data-screen-label="01 Hero">
      <div className="hero-media" data-kenburns="">
        <ImageSlot id="hero-cathedral" priority sizes="100vw" className="slot-dark" />
      </div>
      <div className="grade" />
      <div className="scrim" />
      <div className="sweep" data-sweep="" />
      <div className="hero-inner">
        <div className="hero-stack">
          <div className="eyebrow hero-eyebrow" data-hero-fade="">{sec.eyebrow}</div>
          <h1 className="hero-h1"><MaskedLines text={sec.heading} /></h1>
          <div className="hero-foot">
            <div className="hero-ctas" data-hero-fade="">
              {sec.body && <p>{sec.body}</p>}
              <div className="btn-row">
                {(sec.ctas || []).slice(0, 1).map((c) => <Cta key={c.href} cta={c} />)}
                <WatchOnlineButton />
              </div>
            </div>
            <div className="hero-times" data-hero-fade="">
              <div><div className="label-sm">Massachusetts</div>Sundays · {ma?.time || <span className="tbc">Time TBA</span>}</div>
              <div><div className="label-sm">Liberia</div>Sundays · {lr?.time || <span className="tbc">Time TBA</span>}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- 02 About
export function AboutSection({ sec }) {
  const [p1, ...rest] = paragraphs(sec.body);
  return (
    <section id="about" className="about ground-white on-white" data-screen-label="02 About">
      <div className="about-grid">
        <div className="about-media">
          <div className="about-main" data-reveal="img">
            <div className="parallax-box" data-parallax="0.06"><ImageSlot id="about-main" sizes="(max-width: 900px) 90vw, 45vw" /></div>
          </div>
          <div className="about-detail" data-reveal="up" data-delay="250"><ImageSlot id="about-detail" sizes="(max-width: 900px) 40vw, 300px" /></div>
          <div className="about-year" data-reveal="up" data-delay="400">2015</div>
        </div>
        <div className="about-copy">
          <div className="eyebrow" data-reveal="up">{sec.eyebrow}</div>
          <h2 className="about-h2" data-reveal="line">{inline(sec.heading)}</h2>
          {p1 && <p className="about-p1" data-reveal="up">{inline(p1)}</p>}
          {rest.map((p, i) => <p key={i} className="about-p2" data-reveal="up" data-delay="100">{inline(p)}</p>)}
          {sec.items?.length > 0 && (
            <div className="stats" data-reveal="up" data-delay="200">
              {sec.items.map((it) => <div className="stat" key={it.title}><div className="stat-v">{it.title}</div><div className="stat-k">{it.subtitle}</div></div>)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- 03 Mission & Vision (also used on inner pages)
const ROMAN = ['I', 'II', 'III', 'IV'];
export function MissionVisionSection({ sec, id }) {
  return (
    <section id={id} className="mv ground-ivory on-ivory" data-screen-label="03 Mission & Vision">
      <img className="mv-watermark" src={emblem520} alt="" aria-hidden="true" decoding="async" />
      <div className="mv-stack">
        <div className="eyebrow" data-reveal="up">{sec.eyebrow}</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="mv-rule" data-reveal="rule" />
          {(sec.items || []).map((it, i) => (
            <div key={it.title}>
              <div className="mv-row">
                <div className="mv-meta" data-reveal="up">
                  <span className="mv-num">{ROMAN[i]}</span>
                  <h3 className="mv-title" style={{ margin: 0 }}>{it.title}</h3>
                  <span className="mv-ref">{it.subtitle}</span>
                </div>
                <p className="mv-text" data-reveal="line">{inline(it.body)}</p>
              </div>
              <div className="mv-rule" data-reveal="rule" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- 04 Ministries
export function MinistriesSection({ sec, ministries }) {
  return (
    <section id="ministries" className="min ground-white on-white" data-screen-label="04 Ministries">
      <div className="min-stack">
        <div className="sec-head">
          <div>
            <div className="eyebrow" data-reveal="up">{sec.eyebrow}</div>
            <h2 className="h2" data-reveal="line">{inline(sec.heading)}</h2>
          </div>
          {sec.body && <p className="lede" data-reveal="up">{sec.body}</p>}
        </div>
        <MinistriesIndex ministries={ministries} />
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- 05 Global Presence
function useClock() {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 20000); return () => clearInterval(t); }, []);
}
export function GlobalSection({ sec, leaders = [] }) {
  useClock();
  const desktop = !useMediaQuery('(max-width: 759.98px)');
  const ma = useService('massachusetts');
  const lr = useService('liberia');
  const byLocation = (re) => leaders.filter((l) => re.test(l.location || '') && ['overseer', 'pastor'].includes(l.group) && !/Mother/.test(l.honorific || ''));
  const places = [
    { region: 'United States', name: 'Massachusetts', href: P.contact, coords: '42.23° N · 71.87° W', tz: 'America/New_York', tzLabel: 'ET', service: ma?.time, slot: 'place-ma', lead: byLocation(/Massachusetts/i), delay: 0 },
    { region: 'West Africa', name: 'Liberia', href: P.liberiaBranch, coords: '6.43° N · 9.43° W', tz: 'Africa/Monrovia', tzLabel: 'GMT', service: lr?.time, slot: 'place-lr', lead: byLocation(/Liberia/i), delay: 150 },
  ];
  return (
    <section id="global" className="global ground-ivory on-ivory" data-screen-label="05 Global Presence">
      <div className="global-stack">
        <div className="sec-head">
          <div>
            <div className="eyebrow" data-reveal="up">{sec.eyebrow}</div>
            <h2 className="h2" data-reveal="line">{inline(sec.heading)}</h2>
          </div>
          {sec.body && <p className="lede" data-reveal="up">{sec.body}</p>}
        </div>
        <div style={{ position: 'relative' }}>
          {desktop && (
            <div className="atlantic" data-reveal="up" aria-hidden="true">
              <svg viewBox="0 0 1000 120" preserveAspectRatio="none"><path d="M0 118 C 260 -30, 740 -30, 1000 118" fill="none" stroke="#C9A43A" strokeWidth="1" strokeDasharray="3 7" vectorEffect="non-scaling-stroke" /></svg>
              <span>Atlantic</span>
            </div>
          )}
          <div className="places">
            {places.map((p) => (
              <article className="place" key={p.name} data-reveal="up" data-delay={p.delay}>
                <div className="place-top"><span className="place-region">{p.region}</span><span className="place-coords">{p.coords}</span></div>
                <div className="place-mid">
                  <h3 className="place-name"><Link to={p.href}>{p.name}</Link></h3>
                  <div className="place-clock"><div className="place-time">{clock(p.tz)}</div><div className="place-tz">Local time · {p.tzLabel}</div></div>
                </div>
                <div className="place-media">
                  <div className="parallax-box" data-parallax="0.05"><ImageSlot id={p.slot} sizes="(max-width: 900px) 90vw, 45vw" className="slot-dark" /></div>
                </div>
                <div className="place-facts">
                  <div><div className="fact-k">Sunday Worship</div>{p.service || <span className="tbc">{TBA}</span>}</div>
                  <div><div className="fact-k">Led by</div>{p.lead.length ? p.lead.map(leaderName).join(' & ') : <span className="tbc">To be confirmed</span>}</div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- 06 Leadership
export function LeadershipSection({ sec, leaders = [], id = 'leadership' }) {
  const overseer = leaders.find((l) => l.group === 'overseer' && !/Mother/.test(l.honorific || ''));
  const mother = leaders.find((l) => l.group === 'overseer' && /Mother/.test(l.honorific || ''));
  const staff = leaders.filter((l) => l.group === 'pastor');
  // First sentence — ignores initials such as "Z." (a sentence ends after a word of 2+ letters).
  const firstSentence = (t = '') => (t.match(/^.*?[a-z]{2}[.!?](\s|$)/) || [t])[0].trim();
  return (
    <section id={id} className="lead ground-white on-white" data-screen-label="06 Leadership">
      <div className="lead-stack">
        {overseer && (
          <div className="lead-top">
            <div className="lead-portrait" data-reveal="img"><ImageSlot id="lead-makor" sizes="(max-width: 900px) 90vw, 40vw" /></div>
            <div className="lead-copy">
              <div className="eyebrow" data-reveal="up">{sec.eyebrow || 'Leadership'}</div>
              <h2 className="lead-name" data-reveal="line">{leaderName({ ...overseer, honorific: overseer.honorific === 'Pst.' ? 'Pastor' : overseer.honorific })}</h2>
              <div className="lead-role" data-reveal="up">{overseer.role.replace(' / ', ' & ')}</div>
              {overseer.bio && <p className="lead-quote" data-reveal="up">{firstSentence(overseer.bio)}</p>}
              {mother && (
                <div className="lead-second" data-reveal="up">
                  <span className="lead-second-name">{leaderName(mother)}</span>
                  <span className="lead-second-role">{mother.role}</span>
                </div>
              )}
            </div>
          </div>
        )}
        {staff.length > 0 && (
          <div className="staff">
            <div className="staff-head" data-reveal="up">Pastoral Staff</div>
            {staff.map((l) => (
              <div className="staff-row" key={l._id || l.name} data-reveal="up">
                <div className="staff-photo"><ImageSlot image={l.photo} label="Portrait" alt={l.photo?.alt || leaderName(l)} sizes="72px" /></div>
                <span className="staff-name">{leaderName(l)}</span>
                <span className="staff-role">{l.role.replace(/, Liberia$/, '')}</span>
                <span className="staff-place">{l.location}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- 07 Vision Education Mission
const VEM_STRIP = [
  { slot: 'vem-1', ratio: '4/5', offset: '0px', delay: 0 },
  { slot: 'vem-2', ratio: '1/1', offset: 'clamp(0px,6vw,96px)', delay: 150 },
  { slot: 'vem-3', ratio: '4/5', offset: 'clamp(0px,2vw,32px)', delay: 300 },
];
/** Educational photo strip — every vem-1…vem-3 photo present in src/content/photos.js. */
const vemPhotos = () => VEM_STRIP.filter((v) => PHOTOS[v.slot]);

export function VemSection({ sec, strip = true }) {
  const [primary, secondary] = sec.ctas || [];
  const figures = strip ? vemPhotos() : [];
  // With a section title ("Vision Education Mission") the quote is supporting text, not the heading.
  const Quote = sec.title ? 'p' : 'h2';
  return (
    <section id="vem" className="vem ground-white on-white" data-screen-label="07 Vision Education Mission">
      <div className="vem-hero on-dark">
        <div className="parallax-box" data-parallax="0.15"><ImageSlot id="vem-hero" sizes="100vw" className="slot-dark" /></div>
        <div className="grade" />
        <div className="scrim" />
        <div className="vem-copy">
          <div className="eyebrow eyebrow--gold" data-reveal="up">{sec.eyebrow}</div>
          {sec.title && <h2 className="vem-title" data-reveal="line">{sec.title}</h2>}
          <Quote className={`vem-quote${sec.title ? ' vem-quote--sub' : ''}`} data-reveal="line">{inline(sec.heading)}</Quote>
          <div className="vem-actions" data-reveal="up">
            {sec.body && <p>{sec.body}</p>}
            <div className="btn-row">
              {primary && <Cta cta={primary} />}
              {secondary && <Link className="btn btn-ghost" to={secondary.href}>{secondary.label}{/^learn more$/i.test(secondary.label) && <span className="sr-only"> about the Vision Education Mission</span>}</Link>}
            </div>
          </div>
        </div>
      </div>
      {figures.length > 0 && (
        <div className="vem-strip-wrap">
          <div className="vem-strip">
            {figures.map((v, i) => (
              <figure className="vem-fig" key={v.slot} data-reveal="img" data-delay={v.delay} style={{ marginTop: v.offset }}>
                <div className="vem-fig-media" style={{ aspectRatio: v.ratio }}><ImageSlot id={v.slot} sizes="(max-width: 900px) 90vw, 30vw" className="slot-dark" /></div>
                {(PHOTOS[v.slot].caption || sec.items?.[i]?.title) && <figcaption className={PHOTOS[v.slot].caption ? 'is-credit' : undefined}>{PHOTOS[v.slot].caption || sec.items[i].title}</figcaption>}
              </figure>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- 08 Worship & Events
export function WorshipSection({ sec }) {
  const s = useSettings();
  const services = [
    { region: 'massachusetts', place: 'Massachusetts, USA', note: s.contact?.city || 'Cherry Valley' },
    { region: 'liberia', place: 'Liberia, West Africa', note: 'Liberia chapter' },
  ].map((x) => ({ ...x, time: (s.serviceTimes || []).find((t) => t.region === x.region)?.time }));
  const yt = s.social?.youtube;
  const WatchTag = yt ? 'a' : Link;
  const watchProps = yt ? { href: yt, target: '_blank', rel: 'noopener noreferrer' } : { to: P.live };
  return (
    <section id="worship" className="worship ground-ivory on-ivory" data-screen-label="08 Worship & Events">
      <div className="worship-stack">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="eyebrow" data-reveal="up">{sec.eyebrow}</div>
          <h2 className="h2" data-reveal="line">{inline(sec.heading)}</h2>
        </div>
        <div className="worship-grid">
          <div className="worship-list">
            <div className="rule-head rule-head-row" data-reveal="up"><span>Every Sunday</span>{(s.liveStream?.url || s.social?.boxcast) && <a href={s.liveStream?.url || s.social?.boxcast} target="_blank" rel="noopener noreferrer"><span className="live-dot" aria-hidden="true" /> Watch live →</a>}</div>
            {services.map((x) => (
              <div className="service" key={x.region} data-reveal="up">
                <div className="service-place"><span>{x.place}</span><span>{x.note}</span></div>
                <span className={`service-time${x.time ? '' : ' is-tbc'}`}>{x.time || TBA}</span>
              </div>
            ))}
            <div className="upcoming-head" data-reveal="up"><span>Upcoming</span><Link to={P.events}>All events →</Link></div>
            <EventRows limit={3} />
          </div>
          <WatchTag className="watch" data-reveal="up" {...watchProps}>
            <div className="watch-media"><ImageSlot id="watch-online" sizes="(max-width: 900px) 90vw, 50vw" className="slot-dark" /></div>
            <div className="scrim" />
            <div className="watch-play" aria-hidden="true">▶</div>
            <div className="watch-copy">
              <span className="watch-k">Watch Online</span>
              <span className="watch-t">Sermons, live streams and teaching</span>
              <span className="watch-s">{yt ? 'Christ Vision Ministries-Global on YouTube →' : 'Watch live →'}</span>
            </div>
          </WatchTag>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- 09 Prayer & Contact
export function ContactRows() {
  const s = useSettings();
  const c = s.contact || {};
  const lr = s.liberia || {};
  const maps = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  const rows = [
    { label: 'Visit', value: fullAddress(c), href: maps(fullAddress(c)), external: true },
    c.phone && { label: 'Phone', value: c.phone, href: telHref(c.phone) },
    c.mobile && { label: 'Cell', value: c.mobile, href: telHref(c.mobile) },
    c.email && { label: 'Email', value: c.email, href: `mailto:${c.email}` },
    lr.address && { label: lr.label || 'Liberia office', value: lr.address, href: maps(lr.address), external: true },
    lr.whatsapp && { label: 'Liberia · WhatsApp', value: lr.whatsapp, href: whatsappHref(lr.whatsapp), external: true, aria: `Chat on WhatsApp with our Liberia office, ${lr.whatsapp}` },
  ].filter(Boolean);
  return (
    <div className="contact-list" data-reveal="up">
      {rows.map((r) => (
        <a key={r.label} className="contact-row" href={r.href} aria-label={r.aria} {...(r.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          <span>{r.label}</span><span>{r.value}</span>
        </a>
      ))}
    </div>
  );
}

export function ContactSection({ sec, id = 'contact', panelProps }) {
  return (
    <section id={id} className="pc ground-white on-white" data-screen-label="09 Prayer & Contact">
      <div className="pc-grid">
        <div className="pc-copy">
          <div className="eyebrow" data-reveal="up">{sec.eyebrow}</div>
          <h2 className="pc-h2" data-reveal="line">{inline(sec.heading)}</h2>
          {sec.body && <p data-reveal="up">{sec.body}</p>}
          <ContactRows />
        </div>
        <PrayerContactPanel {...panelProps} />
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- 10 Supporting organizations
const CVM_SEAL = emblem520;
/**
 * Client-supplied section (Nov 2026). Logos only, as supplied — no extra wording about the nature
 * of each relationship. Official files: /images/logos/ (Microsoft: Wikimedia Commons "Microsoft logo
 * (2012).svg"; Google for Nonprofits: google.com/nonprofits full-color lockup).
 */
export const SUPPORTERS = [
  { name: 'Christ Vision Ministries Global', src: CVM_SEAL, width: 520, height: 520, kind: 'seal', h: 100 },
  { name: 'Microsoft', src: '/images/logos/microsoft.svg', width: 337.6, height: 72, kind: 'wordmark', h: 42 },
  { name: 'Google for Nonprofits', src: '/images/logos/google-for-nonprofits.svg', width: 1713, height: 192, kind: 'wordmark', h: 28 },
];
export function SupportersSection({ sec }) {
  return (
    <section id="supporters" className="supporters ground-white on-white" data-screen-label="10 Supporting organizations" aria-labelledby="supporters-title">
      <div className="supporters-stack">
        <h2 id="supporters-title" className="supporters-h2" data-reveal="line">{inline(sec.heading)}</h2>
        <ul className="supporters-logos" data-reveal="up">
          {SUPPORTERS.map((o) => (
            <li key={o.name} className={`supporter supporter--${o.kind}`}>
              {/* Display height per logo for balanced optical weight; width follows the file's own ratio. */}
              <img src={o.src} alt={`${o.name} logo`} width={o.width} height={o.height} style={{ height: o.h }} loading="lazy" decoding="async" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function useHomeData() {
  return { ministries: allMinistries(), leaders: allLeaders() };
}
