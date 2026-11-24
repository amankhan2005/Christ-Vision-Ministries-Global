import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ImageSlot } from './ImageSlot.jsx';
import { useMediaQuery } from '../lib/useMediaQuery.js';
import { MINISTRY_PHOTO_HINTS } from '../data/imageSlots.js';

const describe = (m) => m.homeBlurb?.value || m.summary || '';
const label = (m) => m.shortName || m.name;

/**
 * The design's ministries index: on desktop a hover/focus list that swaps an
 * arched image stage; below 760px a stacked story with alternating arch/square crops.
 */
export function MinistriesIndex({ ministries = [] }) {
  const mobile = useMediaQuery('(max-width: 759.98px)');
  const [active, setActive] = useState(0);
  // Performance: the stage shows one photo at a time. Load the active one immediately and
  // the other seven once the visitor interacts with the list or the browser is idle.
  const [primed, setPrimed] = useState(false);
  useEffect(() => {
    if (primed || mobile) return undefined;
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 2500));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const id = idle(() => setPrimed(true), { timeout: 4000 });
    return () => cancel(id);
  }, [primed, mobile]);
  const total = String(ministries.length).padStart(2, '0');
  const a = ministries[active] || ministries[0];
  if (!ministries.length) return null;

  if (mobile) {
    return (
      <div className="min-mobile">
        {ministries.map((m, i) => (
          <article className="min-card" key={m.slug}>
            <div className={`min-card-media${i % 2 === 0 ? ' is-arch' : ''}`}>
              <ImageSlot image={m.heroImage} label={MINISTRY_PHOTO_HINTS[m.slug]} alt={m.heroImage?.alt} sizes="100vw" className="slot-dark" />
            </div>
            <div className="min-card-title"><span className="min-num">{String(i + 1).padStart(2, '0')}</span><Link to={m.path}>{label(m)}</Link></div>
            {describe(m) && <p>{describe(m)}</p>}
            <Link to={m.path} className="text-link">Explore ministry →</Link>
          </article>
        ))}
      </div>
    );
  }

  return (
    <div className="min-grid">
      <div className="min-list" onPointerEnter={() => setPrimed(true)} onFocus={() => setPrimed(true)}>
        {ministries.map((m, i) => {
          const select = () => active !== i && setActive(i);
          return (
            <button key={m.slug} type="button" className={`min-item${i === active ? ' is-active' : ''}`} onMouseEnter={select} onFocus={select} onClick={select} aria-pressed={i === active}>
              <span className="min-num">{String(i + 1).padStart(2, '0')}</span>
              <span className="min-name">{label(m)}</span>
              <span className="min-arrow" aria-hidden="true">→</span>
            </button>
          );
        })}
      </div>
      <div className="min-stage-wrap">
        <div className="min-stage" data-reveal="img">
          {ministries.map((m, i) => (
            <div key={m.slug} className={`min-layer${i === active ? ' is-active' : ''}`} aria-hidden={i !== active}>
              {(i === active || primed) && <ImageSlot image={m.heroImage} label={MINISTRY_PHOTO_HINTS[m.slug]} alt={m.heroImage?.alt} sizes="(max-width: 1400px) 55vw, 780px" className="slot-dark" />}
            </div>
          ))}
          <div className="scrim" />
          <div className="min-caption" aria-live="polite">
            <span className="min-count">{String(active + 1).padStart(2, '0')} / {total}</span>
            <span className="min-title">{a.name}</span>
            {describe(a) && <span className="min-desc">{describe(a)}</span>}
            <div className="min-actions">
              <Link to={a.path} className="text-link text-link--light">Explore ministry →</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
