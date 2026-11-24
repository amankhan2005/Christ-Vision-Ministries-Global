import { Link } from 'react-router-dom';
import { usePage } from '../lib/usePage.js';
import { useSeo } from '../lib/seo.js';
import { leaders as allLeaders } from '../lib/content.js';
import { P } from '../lib/paths.js';
import { leaderName } from '../lib/format.js';
import { PageHero } from '../components/PageHero.jsx';
import { ImageSlot } from '../components/ImageSlot.jsx';
import { LeadershipSection } from '../sections/HomeSections.jsx';
import { Prose } from '../lib/text.jsx';

export default function Leadership() {
  const { page, sec } = usePage('leadership');
  const leaders = allLeaders();
  useSeo({ title: page.seo?.title, description: page.seo?.description, path: P.leadership });
  const overseers = leaders.filter((l) => l.group === 'overseer');
  const coordinators = leaders.filter((l) => l.group === 'coordinator' || l.group === 'staff');
  return (
    <>
      <PageHero label="Leadership" eyebrow="Leadership" title={'Our Pastors\n*& Leadership*'} intro={sec('intro').body} />
      <LeadershipSection sec={{ eyebrow: 'General Overseer' }} leaders={leaders} id="pastors" />

      {overseers.some((l) => l.bio) && (
        <section className="chapter ground-white on-white">
          <div className="chapter-stack">
            {overseers.filter((l) => l.bio).map((l) => (
              <div className="split" key={l._id || l.name}>
                <div className="split-side"><div className="eyebrow" data-reveal="up">{l.role}</div></div>
                <div className="split-main">
                  <h2 className="h3" data-reveal="line">{leaderName(l)}</h2>
                  <Prose text={l.bio} leadFirst={false} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {coordinators.length > 0 && (
        <section className="chapter ground-ivory on-ivory">
          <div className="chapter-stack">
            <div className="sec-head">
              <div>
                <div className="eyebrow" data-reveal="up">Ministry coordinators</div>
                <h2 className="h2" data-reveal="line">Serving <em>together.</em></h2>
              </div>
              <p className="lede" data-reveal="up">Each ministry is led by a coordinator. Reach out to get involved.</p>
            </div>
            <div className="staff">
              {coordinators.map((l) => (
                <div className="staff-row" key={l._id || l.name} data-reveal="up">
                  <div className="staff-photo"><ImageSlot image={l.photo} label="Portrait" alt={l.photo?.alt || leaderName(l)} sizes="72px" /></div>
                  <span className="staff-name">{leaderName(l)}</span>
                  <span className="staff-role">{l.role.replace(/^Coordinator, /, '')}</span>
                  <span className="staff-place">{l.ministry?.slug ? <Link to={`/${l.ministry.slug}/`} className="text-link">View ministry →</Link> : 'Coordinator'}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
