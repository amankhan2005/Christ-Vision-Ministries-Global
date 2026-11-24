import { Link, useParams } from 'react-router-dom';
import { useSeo } from '../lib/seo.js';
import { P } from '../lib/paths.js';
import { ministry as getMinistry } from '../lib/content.js';
import { Prose } from '../lib/text.jsx';
import { PageHero } from '../components/PageHero.jsx';
import { PrayerContactPanel } from '../components/PrayerContactPanel.jsx';
import { MINISTRY_PHOTO_HINTS } from '../data/imageSlots.js';
import { eventDay } from '../lib/format.js';
import NotFound from './NotFound.jsx';

const VEM = 'Through the Vision Education Mission (VEM), CVM works to provide free, quality education for the most vulnerable and needy children around the world, including through our Liberia branch.';

/** H1 per the SEO document ("Evangelism Ministry", "Men Ministry"…), with the design's italic second line. */
function heroTitle(m) {
  if (m.slug === 'childrens-ministry') return `${m.name}\n*Our Future Leaders*`;
  return `${m.name.replace(/ Ministry$/, '')}\n*Ministry*`;
}

export default function Ministry() {
  const { slug } = useParams();
  const m = getMinistry(slug);
  useSeo({ title: m?.seo?.title || m?.name, description: m?.seo?.description || m?.summary, path: `/${slug}/` });
  if (!m) return <NotFound />;

  // Body ends with the shared VEM paragraph (seeded); render it in its own chapter.
  const body = (m.body || '').replace(VEM, '').trim();
  const crumbs = [{ label: 'Our Ministries', href: P.ministries }];
  if (m.group) crumbs.push({ label: m.group.label, href: m.group.path });
  crumbs.push({ label: m.name });
  const isEvangelism = slug === 'evangelism';

  return (
    <>
      <PageHero
        label={m.name}
        crumbs={crumbs}
        title={heroTitle(m)}
        intro={m.summary}
        arch={{ image: m.heroImage, label: MINISTRY_PHOTO_HINTS[slug], alt: m.heroImage?.alt }}
      >
        <span>{m.coordinators?.length ? `Coordinator${m.coordinators.length > 1 ? 's' : ''}: ${m.coordinators.map((c) => c.name).join(' & ')}` : 'Coordinator to be announced'}</span>
        {m.schedule?.value ? <span>{m.schedule.value}{m.location ? ` · ${m.location}` : ''}</span> : <span className="tbc">Schedule to be announced</span>}
      </PageHero>

      <section className="chapter ground-ivory on-ivory">
        <div className="chapter-stack">
          <div className="split">
            <div className="split-side">
              <div className="eyebrow" data-reveal="up">{m.tagline || 'About this ministry'}</div>
            </div>
            <div className="split-main">
              {body ? <div data-reveal="up"><Prose text={body} /></div> : (
                <div className="notice" data-reveal="up">More about the {m.name} is coming soon. In the meantime, we’d love to hear from you.</div>
              )}
              <div className="btn-row" data-reveal="up">
                {!isEvangelism && <Link className="btn btn-purple" to={`${P.contact}?ministry=${slug}`}>Join this ministry <span aria-hidden="true">→</span></Link>}
                <Link className="btn btn-ghost-ink" to={P.ministries}>All ministries</Link>
              </div>
            </div>
          </div>
          {m.upcomingEvents?.length > 0 && (
            <div>
              <div className="rule-head" data-reveal="up">Upcoming</div>
              {m.upcomingEvents.map((e) => (
                <Link key={e._id} to={e.path} className="event-row" data-reveal="up">
                  <span className="event-date">{eventDay(e.startsAt, e.timezone)}</span><span className="event-title">{e.title}</span><span className="event-arrow" aria-hidden="true">→</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {isEvangelism && (
        <section className="pc ground-deep on-dark">
          <div className="pc-grid">
            <div className="pc-copy">
              <div className="eyebrow eyebrow--gold" data-reveal="up">Join the team</div>
              <h2 className="pc-h2" data-reveal="line">Share the <em>good news.</em></h2>
              <p data-reveal="up">If you’re passionate about sharing Christ’s love, we’d love to have you. Fill out the form and we’ll be in touch.</p>
            </div>
            <PrayerContactPanel tabs="contact" source="evangelism" reason="ministry" defaultSubject="Joining the Evangelism Team" />
          </div>
        </section>
      )}

      <section className="band ground-royal on-dark">
        <div className="band-inner">
          <div>
            <div className="eyebrow eyebrow--gold" data-reveal="up">Serving beyond our walls</div>
            <p data-reveal="up">{VEM}</p>
          </div>
          <div className="btn-row" data-reveal="up">
            <Link className="btn btn-gold" to={P.visionEducationMission}>Vision Education Mission <span aria-hidden="true">→</span></Link>
            <Link className="btn btn-ghost" to={P.contact}>Contact us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
