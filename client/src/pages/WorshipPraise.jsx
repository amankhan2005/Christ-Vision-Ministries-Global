import { Link } from 'react-router-dom';
import { useSeo } from '../lib/seo.js';
import { P, MINISTRY_GROUPS } from '../lib/paths.js';
import { ministries as allMinistries } from '../lib/content.js';
import { page as pageOf } from '../content/pages.js';
import { PageHero } from '../components/PageHero.jsx';
import { ImageSlot } from '../components/ImageSlot.jsx';
import { MINISTRY_PHOTO_HINTS } from '../data/imageSlots.js';
import { Prose } from '../lib/text.jsx';

const KEY = 'worship-and-praise';

export default function WorshipPraise() {
  const data = { ...MINISTRY_GROUPS[KEY], key: KEY, page: pageOf(KEY).page, ministries: allMinistries().filter((m) => m.group === KEY) };
  const intro = data.page?.sections?.find((s) => s.key === 'intro');
  useSeo({ title: data.page?.seo?.title, description: data.page?.seo?.description, path: P.worshipAndPraise });
  return (
    <>
      <PageHero label="Worship & Praise" crumbs={[{ label: 'Our Ministries', href: P.ministries }, { label: data.label }]} title={'Worship\n*& Praise*'} intro={intro?.body || 'Music and praise dance — two ministries leading the church in worship.'} />
      <section className="chapter ground-white on-white">
        <div className="chapter-stack">
          <div className="cards">
            {data.ministries.map((m, i) => (
              <Link to={m.path} className="card" key={m.slug} data-reveal="up" data-delay={i * 150}>
                <div className={`card-media${i % 2 === 0 ? ' is-arch' : ''}`}><ImageSlot image={m.heroImage} label={MINISTRY_PHOTO_HINTS[m.slug]} alt={m.heroImage?.alt} sizes="(max-width: 760px) 90vw, 45vw" className="slot-dark" /></div>
                <span className="card-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="card-title">{m.name}</span>
                {m.summary && <p>{m.summary}</p>}
                <span className="text-link">Explore ministry →</span>
              </Link>
            ))}
          </div>
          {intro?.body && <Prose text={intro.body} />}
        </div>
      </section>
    </>
  );
}
