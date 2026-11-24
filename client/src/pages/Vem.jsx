import { Link } from 'react-router-dom';
import { usePage } from '../lib/usePage.js';
import { useSeo } from '../lib/seo.js';
import { P } from '../lib/paths.js';
import { Prose } from '../lib/text.jsx';
import { PageHero } from '../components/PageHero.jsx';
import { VemSection } from '../sections/HomeSections.jsx';

/**
 * The classroom photo (vem-hero) appears once, as the full-bleed background of the
 * Vision Education Mission chapter below; the page hero is type-led so the image is not
 * repeated. The strip shows the three distinct VEM photos (vem-1, vem-2, vem-3).
 */
export default function Vem() {
  const { page, sec } = usePage('vision-education-mission');
  const home = usePage('home').sec;
  useSeo({ title: page.seo?.title, description: page.seo?.description, path: P.visionEducationMission });
  const intro = sec('intro');
  const programs = sec('programs');
  return (
    <>
      <PageHero label="Vision Education Mission" eyebrow="An arm of CVM" title={'Vision Education\n*Mission*'} intro={intro.body}>
        <span>{intro.scripture}</span>
        <span>Massachusetts · Liberia</span>
      </PageHero>
      <VemSection sec={{ ...home('vem'), ctas: [{ label: 'Support VEM', href: P.donate }, { label: 'Contact us', href: P.contact }] }} />
      <section className="chapter ground-ivory on-ivory">
        <div className="chapter-stack">
          <div className="split">
            <div className="split-side"><div className="eyebrow" data-reveal="up">{programs.heading || 'Our work'}</div></div>
            <div className="split-main">
              {programs.body ? <Prose text={programs.body} /> : <div className="notice" data-reveal="up">Details of VEM’s current programs will be published here soon.</div>}
              <div className="btn-row" data-reveal="up">
                <Link className="btn btn-purple" to={P.donate}>Give to the mission <span aria-hidden="true">→</span></Link>
                <Link className="btn btn-ghost-ink" to={P.liberiaBranch}>Our Liberia branch</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
