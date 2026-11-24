import { Link } from 'react-router-dom';
import { usePage } from '../lib/usePage.js';
import { useSeo } from '../lib/seo.js';
import { P } from '../lib/paths.js';
import { inline } from '../lib/text.jsx';
import { PageHero } from '../components/PageHero.jsx';
import { MissionVisionSection } from '../sections/HomeSections.jsx';
import { ValuesGrid } from './About.jsx';

export default function VisionMission() {
  const { page, sec } = usePage('vision-mission');
  const home = usePage('home').sec;
  useSeo({ title: page.seo?.title, description: page.seo?.description, path: P.visionMission });
  const values = sec('values');
  return (
    <>
      <PageHero label="Vision & Mission" eyebrow="Mission & Vision" title={'Our Vision\n*& Mission*'} intro="Why we exist, how we serve, and the values that shape everything we do." />
      <MissionVisionSection sec={{ ...home('mission-vision'), eyebrow: 'Matthew 28 · Matthew 25' }} />
      <section className="chapter ground-ivory on-ivory">
        <div className="chapter-stack">
          <div className="sec-head">
            <div>
              <div className="eyebrow" data-reveal="up">Core values</div>
              <h2 className="h2" data-reveal="line">{inline((values.heading || 'Our core values: WE LAST').replace('WE LAST', '*WE LAST*'))}</h2>
            </div>
          </div>
          <div className="on-light-values"><ValuesGrid items={values.items} /></div>
          <div className="btn-row" data-reveal="up">
            <Link className="btn btn-purple" to={P.ministries}>Find your place <span aria-hidden="true">→</span></Link>
            <Link className="btn btn-ghost-ink" to={P.visionEducationMission}>Vision Education Mission</Link>
          </div>
        </div>
      </section>
    </>
  );
}
