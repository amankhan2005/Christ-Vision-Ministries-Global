import { Link } from 'react-router-dom';
import { MaskedLines } from '../lib/text.jsx';
import { ImageSlot } from './ImageSlot.jsx';
import { useHeroIntro } from '../motion/useHeroIntro.js';

/**
 * Inner-page opening chapter. Without a full-bleed photo it is a light (ivory) chapter
 * with charcoal headline and purple italic accent; with `media` the photo sits under a
 * neutral dark scrim with light type (client's white-focused refinement, Nov 2026).
 */
export function PageHero({ eyebrow, title, intro, crumbs, media, arch, children, label }) {
  const ref = useHeroIntro([title]);
  return (
    <section ref={ref} className={`page-hero ${media ? 'has-media on-dark' : 'is-light on-ivory'}`} data-screen-label={label}>
      {media && (
        <>
          <div className="hero-media" data-kenburns="">
            <ImageSlot {...media} priority sizes="100vw" />
          </div>
          <div className="grade" />
          <div className="scrim" />
        </>
      )}
      {media && <div className="sweep" data-sweep="" />}
      <div className="page-hero-inner">
        <div className="page-hero-grid">
          <div>
            {crumbs?.length ? (
              <nav className="crumbs" aria-label="Breadcrumb" data-hero-fade="">
                {crumbs.map((c, i) => (
                  <span key={c.label} style={{ display: 'contents' }}>
                    {i > 0 && <span aria-hidden="true">/</span>}
                    {c.href ? <Link to={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
                  </span>
                ))}
              </nav>
            ) : eyebrow ? (
              <div className={`eyebrow${media ? ' eyebrow--gold' : ''}`} data-hero-fade="">{eyebrow}</div>
            ) : null}
            <h1 className="page-h1"><MaskedLines text={title} /></h1>
            {intro && <p className="page-intro" data-hero-fade="">{intro}</p>}
          </div>
          {arch && (
            <div className="page-hero-arch" data-hero-fade="">
              <div className="hero-media" data-kenburns=""><ImageSlot {...arch} priority sizes="(max-width: 760px) 90vw, 380px" /></div>
              <div className="grade" />
            </div>
          )}
        </div>
        {children && <div className="page-hero-rule" data-hero-fade="">{children}</div>}
      </div>
    </section>
  );
}
