import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSeo } from '../lib/seo.js';
import { VIDEOS, VIDEO_CATEGORIES, youtubeUrl } from '../content/videos.js';
import { GALLERY_PHOTOS } from '../content/gallery.js';
import { useSettings } from '../lib/settings.jsx';
import { P } from '../lib/paths.js';
import { PageHero } from '../components/PageHero.jsx';

// ---------------------------------------------------------------- video helpers
export const ytId = (v) => v?.youtubeId || (v?.url?.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/) || [])[1];
const thumbFor = (item, size = 'hqdefault') => item.video?.thumbnail?.url || (ytId(item.video) ? `https://i.ytimg.com/vi/${ytId(item.video)}/${size}.jpg` : '');
const fmtDate = (d) => (d ? new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(d)) : '');

/** Static video entry → the shape the players use. The YouTube ID is the unique key. */
export const toItem = (v) => ({ _id: v.id, title: v.title, category: v.category, publishedAt: v.publishedAt, description: v.description || '', video: { provider: 'youtube', youtubeId: v.id, url: youtubeUrl(v.id) } });
const embedSrc = (id, autoplay = true) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1${autoplay ? '&autoplay=1' : ''}`;

/** Click-to-load YouTube player (no third-party requests until the visitor presses play). */
export function VideoPlayer({ item, autoplay = false, large = false }) {
  const [play, setPlay] = useState(autoplay);
  const id = ytId(item.video);
  useEffect(() => setPlay(autoplay), [item._id, autoplay]);
  if (!id) {
    return (
      <a className="video-frame" href={item.video?.url} target="_blank" rel="noopener noreferrer">
        <span className="slot slot-empty slot-dark"><span className="slot-cap">Watch video →</span></span>
      </a>
    );
  }
  return (
    <div className={`video-frame${large ? ' is-large' : ''}`}>
      {play ? (
        <iframe src={embedSrc(id)} title={item.title || 'Video'} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
      ) : (
        <button type="button" onClick={() => setPlay(true)} aria-label={`Play video: ${item.title || 'video'}`}>
          <img
            src={thumbFor(item, large ? 'maxresdefault' : 'hqdefault')}
            onError={(e) => { if (!e.currentTarget.dataset.fallback) { e.currentTarget.dataset.fallback = '1'; e.currentTarget.src = thumbFor(item, 'hqdefault'); } }}
            alt=""
            loading={large ? 'eager' : 'lazy'}
            decoding="async"
          />
          <span className="video-shade" aria-hidden="true" />
          <span className="watch-play" aria-hidden="true">▶</span>
        </button>
      )}
    </div>
  );
}

/** Card used on the Live page (plays inline). */
export function VideoCard({ item }) {
  return (
    <article className="video">
      <VideoPlayer item={item} />
      {item.title && <h3>{item.title}</h3>}
      {item.publishedAt && <p>{fmtDate(item.publishedAt)}</p>}
    </article>
  );
}

function VideoTile({ item, categoryLabel, onOpen }) {
  return (
    <article className="vtile">
      <button type="button" className="vtile-media" onClick={() => onOpen(item)} aria-label={`Play video: ${item.title}`}>
        <img src={thumbFor(item)} alt="" loading="lazy" decoding="async" />
        <span className="video-shade" aria-hidden="true" />
        <span className="vtile-play" aria-hidden="true">▶</span>
      </button>
      <div className="vtile-meta">
        {categoryLabel && <span className="vtile-cat">{categoryLabel}</span>}
        {item.publishedAt && <time dateTime={item.publishedAt}>{fmtDate(item.publishedAt)}</time>}
      </div>
      <h3 className="vtile-title"><button type="button" onClick={() => onOpen(item)}>{item.title || 'Untitled video'}</button></h3>
    </article>
  );
}

function VideoModal({ item, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    closeRef.current?.focus();
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev; };
  }, [onClose]);
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={item.title} onClick={onClose}>
      <button ref={closeRef} type="button" className="btn btn-ghost lightbox-close" onClick={onClose}>Close</button>
      <div className="vmodal" onClick={(e) => e.stopPropagation()}>
        <VideoPlayer item={item} autoplay large />
        <div className="vmodal-meta">
          <h2>{item.title}</h2>
          {item.publishedAt && <p>{fmtDate(item.publishedAt)}</p>}
          {item.description && <p className="vmodal-desc">{item.description}</p>}
          {item.video?.url && <a className="text-link text-link--light" href={item.video.url} target="_blank" rel="noopener noreferrer">Watch on YouTube →</a>}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- page
const PAGE = 12;

export default function Gallery() {
  const settings = useSettings();
  const youtube = settings.social?.youtube;
  const boxcast = settings.liveStream?.url || settings.social?.boxcast;
  const sundays = (settings.serviceTimes || []).filter((t) => t.region);
  useSeo({ title: 'Media – Sermons, Worship & Live Stream | Christ Vision Ministries', description: 'Watch Sunday services, sermons and special services from Christ Vision Ministries Global, join our live broadcast on BoxCast, and browse photos.', path: P.media });

  // Static video library (src/content/videos.js). The church's six chosen videos come first; the first is featured.
  const all = useMemo(() => VIDEOS.map(toItem), []);
  const categories = useMemo(() => VIDEO_CATEGORIES.map((c) => ({ ...c, count: all.filter((v) => v.category === c.key).length })).filter((c) => c.count > 0), [all]);
  const [category, setCategory] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState(null);
  useEffect(() => setShown(PAGE), [category]);
  const filtered = category ? all.filter((v) => v.category === category) : all;
  const videos = filtered.slice(0, shown);
  const featured = all[0] || null;
  const meta = { categories, totalVideos: all.length };
  const label = (key) => categories.find((c) => c.key === key)?.label;
  const closeModal = useCallback(() => setOpen(null), []);

  const photoItems = GALLERY_PHOTOS;
  const [box, setBox] = useState(null);
  useEffect(() => {
    if (!box) return undefined;
    const k = (e) => e.key === 'Escape' && setBox(null);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [box]);

  return (
    <>
      <PageHero label="Media" eyebrow="Media" title={'Sermons, worship\n*& teaching.*'} intro="Sunday services, preaching and special services from Christ Vision Ministries Global — watch any time, or join us live.">
        {boxcast && <a href={boxcast} target="_blank" rel="noopener noreferrer" className="hero-live"><span className="live-dot" aria-hidden="true" /> Watch live on BoxCast →</a>}
        {youtube && <a href={youtube} target="_blank" rel="noopener noreferrer">Subscribe on YouTube →</a>}
      </PageHero>

      {/* Featured video */}
      <section className="chapter ground-deep on-dark media-featured" aria-labelledby="featured-title">
        <div className="chapter-stack">
          <div className="sec-head">
            <div>
              <div className="eyebrow eyebrow--gold" data-reveal="up">Featured</div>
              <h2 id="featured-title" className="h2" data-reveal="line">Watch <em>now.</em></h2>
            </div>
            {meta.totalVideos > 0 && <p className="lede" data-reveal="up">{meta.totalVideos} video{meta.totalVideos === 1 ? '' : 's'} from our services and ministries.</p>}
          </div>
          {featured ? (
            <div className="featured-grid" data-reveal="up">
              <VideoPlayer item={featured} large />
              <div className="featured-copy">
                {label(featured.category) && <span className="vtile-cat">{label(featured.category)}</span>}
                <h3>{featured.title}</h3>
                {featured.publishedAt && <time dateTime={featured.publishedAt}>{fmtDate(featured.publishedAt)}</time>}
                {featured.description && <p>{featured.description}</p>}
                {featured.video?.url && <a className="text-link text-link--light" href={featured.video.url} target="_blank" rel="noopener noreferrer">Watch on YouTube →</a>}
              </div>
            </div>
          ) : (
            <p className="empty-note">Videos will appear here soon.{youtube && <> In the meantime, visit our <a href={youtube} target="_blank" rel="noopener noreferrer" className="text-link text-link--light">YouTube channel</a>.</>}</p>
          )}
        </div>
      </section>

      {/* Live (BoxCast) */}
      <section className="band ground-royal on-dark live-band" aria-labelledby="live-title">
        <div className="band-inner">
          <div>
            <div className="eyebrow eyebrow--gold" data-reveal="up"><span className="live-dot" aria-hidden="true" /> Live worship</div>
            <h2 id="live-title" className="h2" data-reveal="line">Worship with us <em>live.</em></h2>
            <p data-reveal="up">Our services are broadcast live on BoxCast. {sundays.some((t) => t.time) ? sundays.filter((t) => t.time).map((t) => `${t.label}: ${t.time}`).join(' · ') : 'Service times will be announced soon.'}</p>
          </div>
          <div className="btn-row" data-reveal="up">
            {boxcast && <a className="btn btn-gold" href={boxcast} target="_blank" rel="noopener noreferrer"><span className="btn-play" aria-hidden="true">▶</span> Watch live on BoxCast</a>}
            <Link className="btn btn-ghost" to={P.live}>Live worship page</Link>
          </div>
        </div>
      </section>

      {/* Library */}
      <section className="chapter ground-ivory on-ivory" aria-labelledby="library-title">
        <div className="chapter-stack">
          <div className="sec-head">
            <div>
              <div className="eyebrow" data-reveal="up">Video library</div>
              <h2 id="library-title" className="h2" data-reveal="line">Every service, <em>on demand.</em></h2>
            </div>
            {youtube && <a className="btn btn-purple" href={youtube} target="_blank" rel="noopener noreferrer">YouTube channel <span aria-hidden="true">→</span></a>}
          </div>
          {meta.categories.length > 0 && (
            <div className="pills" role="tablist" aria-label="Video categories">
              <button type="button" role="tab" aria-selected={!category} className={`pill${!category ? ' is-on' : ''}`} onClick={() => setCategory('')}>All ({meta.totalVideos})</button>
              {meta.categories.map((c) => (
                <button key={c.key} type="button" role="tab" aria-selected={category === c.key} className={`pill${category === c.key ? ' is-on' : ''}`} onClick={() => setCategory(c.key)}>{c.label} ({c.count})</button>
              ))}
            </div>
          )}
          {videos.length > 0 ? (
            <div className="vgrid">
              {videos.map((v) => <VideoTile key={v._id} item={v} categoryLabel={label(v.category)} onOpen={setOpen} />)}
            </div>
          ) : <p className="empty-note">No videos in this category yet.</p>}
          {shown < filtered.length && (
            <button type="button" className="btn btn-ghost-ink" style={{ alignSelf: 'center' }} onClick={() => setShown((n) => n + PAGE)}>
              {`Load more (${filtered.length - shown} more)`}
            </button>
          )}
        </div>
      </section>

      {/* Photos */}
      <section className="chapter ground-white on-white" aria-labelledby="photos-title">
        <div className="chapter-stack">
          <div className="sec-head">
            <div>
              <div className="eyebrow" data-reveal="up">Photo gallery</div>
              <h2 id="photos-title" className="h2" data-reveal="line">Moments <em>together.</em></h2>
            </div>
          </div>
          {!photoItems.length ? <p className="empty-note">Photographs from our services and ministry life will be added here soon.</p>
            : (
              <div className="masonry">
                {photoItems.map((p) => (
                  <figure key={p.src}>
                    <button type="button" onClick={() => setBox({ ...p, image: { url: p.src, alt: p.alt } })} aria-label={`Open photo: ${p.alt}`}>
                      <img src={p.src} alt={p.alt} width={p.width} height={p.height} loading="lazy" decoding="async" />
                    </button>
                    {p.caption && <figcaption>{p.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            )}
        </div>
      </section>

      {open && <VideoModal item={open} onClose={closeModal} />}
      {box && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={box.image.alt} onClick={() => setBox(null)}>
          <button type="button" className="btn btn-ghost lightbox-close" onClick={() => setBox(null)}>Close</button>
          <img src={box.image.url} alt={box.image.alt} onClick={(e) => e.stopPropagation()} />
          {(box.title || box.caption) && <p>{box.title}{box.title && box.caption ? ' — ' : ''}{box.caption}</p>}
        </div>
      )}
    </>
  );
}
