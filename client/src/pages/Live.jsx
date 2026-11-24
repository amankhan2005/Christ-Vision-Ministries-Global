import { Link } from 'react-router-dom';
import { useSeo } from '../lib/seo.js';
import { useSettings } from '../lib/settings.jsx';
import { FEATURED_VIDEOS } from '../content/videos.js';
import { P } from '../lib/paths.js';
import { PageHero } from '../components/PageHero.jsx';
import { VideoCard, toItem } from './Gallery.jsx';

/** Live = BoxCast broadcasts; recorded sermons = YouTube (church decision). */
export default function Live() {
  const s = useSettings();
  const ls = s.liveStream || {};
  const boxcast = ls.url || s.social?.boxcast;
  const videos = FEATURED_VIDEOS.slice(0, 4).map(toItem);
  useSeo({ title: 'Live Worship | Christ Vision Ministries', description: 'Watch Christ Vision Ministries Global services live on BoxCast, and catch up on sermons on YouTube.', path: P.live });
  return (
    <>
      <PageHero label="Live Worship" eyebrow="Watch Online" title={'Worship\n*with us live.*'} intro="Can’t make it in person? Join our services live, wherever you are — and catch up on sermons any time." arch={{ id: 'watch-online' }}>
        {s.serviceTimes?.filter((t) => t.region && t.time).map((t) => <span key={t.label}>{t.label} · {t.time}</span>)}
        {!s.serviceTimes?.some((t) => t.region && t.time) && <span className="tbc">Service times to be announced</span>}
      </PageHero>
      <section className="chapter ground-ivory on-ivory">
        <div className="chapter-stack">
          <div className="sec-head">
            <div>
              <div className="eyebrow" data-reveal="up">Live broadcast</div>
              <h2 className="h2" data-reveal="line">Live on <em>BoxCast.</em></h2>
            </div>
            <p className="lede" data-reveal="up">Our Sunday services are broadcast live. The stream appears here and on our BoxCast channel when we are on air.</p>
          </div>
          {ls.embedUrl ? (
            <div className="embed" data-reveal="img"><iframe src={ls.embedUrl} title="Christ Vision Ministries live stream" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" /></div>
          ) : null}
          <div className="btn-row" data-reveal="up">
            {boxcast && <a className="btn btn-purple" href={boxcast} target="_blank" rel="noopener noreferrer"><span className="btn-play" aria-hidden="true">▶</span> Watch live on BoxCast</a>}
            {s.social?.youtube && <a className="btn btn-ghost-ink" href={s.social.youtube} target="_blank" rel="noopener noreferrer">Sermons on YouTube</a>}
          </div>
        </div>
      </section>
      {videos.length > 0 && (
        <section className="chapter ground-white on-white">
          <div className="chapter-stack">
            <div className="eyebrow" data-reveal="up">Watch on demand</div>
            <div className="videos">{videos.map((v) => <VideoCard key={v._id} item={v} />)}</div>
            <Link className="text-link" to={P.media} style={{ alignSelf: 'flex-start' }}>All media →</Link>
          </div>
        </section>
      )}
    </>
  );
}
