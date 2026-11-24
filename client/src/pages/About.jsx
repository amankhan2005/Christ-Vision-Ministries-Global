import { Link } from 'react-router-dom';
import { usePage } from '../lib/usePage.js';
import { useSeo } from '../lib/seo.js';
import { P } from '../lib/paths.js';
import { Prose, inline } from '../lib/text.jsx';
import { PageHero } from '../components/PageHero.jsx';
import { ImageSlot } from '../components/ImageSlot.jsx';
import { MissionVisionSection } from '../sections/HomeSections.jsx';

export function ValuesGrid({ items = [] }) {
  return (
    <div className="values">
      {items.map((v, i) => (
        <div className="value" key={v.title} data-reveal="up" data-delay={(i % 3) * 100}>
          <span className="value-letter" aria-hidden="true">{v.title[0]}</span>
          <div><h3>{v.title}</h3><p>{v.body}</p></div>
        </div>
      ))}
    </div>
  );
}

export default function About() {
  const { page, sec } = usePage('about');
  const home = usePage('home').sec;
  const vmSec = usePage('vision-mission').sec;
  useSeo({ title: page.seo?.title, description: page.seo?.description, path: P.about });
  const intro = sec('intro');
  const purpose = sec('purpose');
  const member = sec('become-member');
  return (
    <>
      <PageHero label="About" eyebrow="About the Ministry" title={'About Christ Vision\n*Ministries Global*'} intro={intro.body} />

      <section className="about ground-ivory on-ivory">
        <div className="about-grid">
          <div className="about-media">
            <div className="about-main" data-reveal="img"><div className="parallax-box" data-parallax="0.06"><ImageSlot id="about-main" sizes="(max-width: 900px) 90vw, 45vw" /></div></div>
            <div className="about-detail" data-reveal="up" data-delay="250"><ImageSlot id="about-detail" sizes="300px" /></div>
            <div className="about-year" data-reveal="up" data-delay="400">2015</div>
          </div>
          <div className="about-copy">
            <div className="eyebrow" data-reveal="up">{purpose.heading || 'Our purpose'}</div>
            <h2 className="about-h2" data-reveal="line">{inline(home('about').heading || 'Transforming lives through *faith, service, and vision.*')}</h2>
            <p className="about-p1" data-reveal="up">{purpose.body}</p>
            {home('about').items?.length > 0 && (
              <div className="stats" data-reveal="up" data-delay="200">
                {home('about').items.map((it) => <div className="stat" key={it.title}><div className="stat-v">{it.title}</div><div className="stat-k">{it.subtitle}</div></div>)}
              </div>
            )}
          </div>
        </div>
      </section>

      <MissionVisionSection sec={home('mission-vision')} />

      <section className="chapter ground-royal on-dark">
        <div className="chapter-stack">
          <div className="sec-head">
            <div>
              <div className="eyebrow eyebrow--gold" data-reveal="up">Core values</div>
              <h2 className="h2" data-reveal="line">{inline(vmSec('values').heading?.replace('WE LAST', '*WE LAST*') || 'Our core values: *WE LAST*')}</h2>
            </div>
            <p className="lede" data-reveal="up">Worship, Excellence, Love, Accountability, Salvation and Trust.</p>
          </div>
          <ValuesGrid items={vmSec('values').items} />
        </div>
      </section>

      <section className="band ground-deepest on-dark">
        <div className="band-inner">
          <div>
            <div className="eyebrow eyebrow--gold" data-reveal="up">{member.heading || 'Become a member'}</div>
            <h2 className="h2" data-reveal="line">Come <em>as you are.</em></h2>
            <Prose text={member.body} className="prose" leadFirst={false} />
          </div>
          <div className="btn-row" data-reveal="up">
            <Link className="btn btn-gold" to={P.contact}>Get in touch <span aria-hidden="true">→</span></Link>
            <Link className="btn btn-ghost" to={P.visionMission}>Vision &amp; mission</Link>
          </div>
        </div>
      </section>
    </>
  );
}
