import { Link } from 'react-router-dom';
import { usePage } from '../lib/usePage.js';
import { useSeo } from '../lib/seo.js';
import { ministries as allMinistries } from '../lib/content.js';
import { P, MINISTRY_GROUPS } from '../lib/paths.js';
import { PageHero } from '../components/PageHero.jsx';
import { MinistriesIndex } from '../components/MinistriesIndex.jsx';

export default function Ministries() {
  const { page, sec } = usePage('ministries');
  const ministries = allMinistries();
  useSeo({ title: page.seo?.title, description: page.seo?.description, path: P.ministries });
  const groups = Object.entries(MINISTRY_GROUPS);
  return (
    <>
      <PageHero label="Our Ministries" eyebrow="Our Ministries" title={'Many gifts,\n*one body.*'} intro={sec('intro').body} />
      <section className="min ground-white on-white">
        <div className="min-stack">
          <div className="sec-head">
            <div>
              <div className="eyebrow" data-reveal="up">Find your place</div>
              <h2 className="h2" data-reveal="line">Eight ministries, <em>one family.</em></h2>
            </div>
            <p className="lede" data-reveal="up">Each a place to belong, grow and serve. Choose a ministry to learn more and get involved.</p>
          </div>
          <MinistriesIndex ministries={ministries} />
        </div>
      </section>
      <section className="chapter ground-ivory on-ivory">
        <div className="chapter-stack">
          <div className="rows" data-reveal="up">
            {groups.map(([key, g]) => (
              <Link key={key} to={g.path} className="row" style={{ color: 'inherit' }}>
                <span className="row-k">Ministry group</span>
                <span className="row-v serif">{g.label} → <span style={{ fontSize: 15, fontFamily: 'var(--sans)', color: 'var(--plum)' }}>{ministries.filter((m) => m.group === key).map((m) => m.shortName || m.name).join(' · ')}</span></span>
              </Link>
            ))}
            {ministries.map((m) => (
              <Link key={m.slug} to={m.path} className="row" style={{ color: 'inherit' }}>
                <span className="row-k">{m.coordinators?.length ? m.coordinators.map((c) => c.name).join(' & ') : 'Coordinator to be announced'}</span>
                <span className="row-v serif">{m.name} →</span>
              </Link>
            ))}
          </div>
          <div className="btn-row" data-reveal="up">
            <Link className="btn btn-purple" to={P.contact}>Ready to serve? Contact us <span aria-hidden="true">→</span></Link>
          </div>
        </div>
      </section>
    </>
  );
}
