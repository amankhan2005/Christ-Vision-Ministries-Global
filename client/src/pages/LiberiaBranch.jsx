import { Link } from 'react-router-dom';
import { usePage } from '../lib/usePage.js';
import { useSeo } from '../lib/seo.js';
import { leaders as allLeaders } from '../lib/content.js';
import { useService, useSettings, telHref, whatsappHref } from '../lib/settings.jsx';
import { P } from '../lib/paths.js';
import { leaderName, clock } from '../lib/format.js';
import { Prose } from '../lib/text.jsx';
import { PageHero } from '../components/PageHero.jsx';
import { ImageSlot } from '../components/ImageSlot.jsx';
import { PrayerContactPanel } from '../components/PrayerContactPanel.jsx';

export default function LiberiaBranch() {
  const { page, sec } = usePage('liberia-branch');
  const leaders = allLeaders();
  const lr = useService('liberia');
  const office = useSettings().liberia || {};
  useSeo({ title: page.seo?.title, description: page.seo?.description, path: P.liberiaBranch });
  const pastors = leaders.filter((l) => /Liberia/i.test(l.location || ''));
  const overseers = sec('overseers');
  const address = sec('address');
  return (
    <>
      <PageHero label="Liberia Branch" eyebrow="Global Presence · West Africa" title={'Christ Vision Ministries\n*Liberia Branch*'} intro={sec('intro').body} media={{ id: 'place-lr' }}>
        <span>Sunday worship · {lr?.time || <span className="tbc">time to be announced</span>}</span>
        <span>Local time · {clock('Africa/Monrovia')} GMT</span>
      </PageHero>

      <section className="chapter ground-ivory on-ivory">
        <div className="chapter-stack">
          <div className="split">
            <div className="split-side">
              <div className="eyebrow" data-reveal="up">Our pastors in Liberia</div>
            </div>
            <div className="split-main">
              <div className="staff">
                {pastors.map((l) => (
                  <div className="staff-row" key={l._id || l.name} data-reveal="up">
                    <div className="staff-photo"><ImageSlot image={l.photo} label="Portrait" alt={l.photo?.alt || leaderName(l)} sizes="72px" /></div>
                    <span className="staff-name">{leaderName(l)}</span>
                    <span className="staff-role">{l.role.replace(/, Liberia$/, '')}</span>
                    <span className="staff-place">{l.location}</span>
                  </div>
                ))}
              </div>
              {address.body ? <Prose text={address.body} /> : null}
              {office.address && (
                <div className="office" data-reveal="up">
                  <div className="eyebrow">{office.label || 'Liberia office'}</div>
                  <address>{office.address}</address>
                  <div className="office-links">
                    {office.phone && <a href={telHref(office.phone)}>Call {office.phone}</a>}
                    {office.whatsapp && <a href={whatsappHref(office.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label={`Chat on WhatsApp, ${office.whatsapp}`}>WhatsApp {office.whatsapp}</a>}
                  </div>
                </div>
              )}
              <div className="btn-row" data-reveal="up">
                <Link className="btn btn-purple" to={P.visionEducationMission}>Vision Education Mission <span aria-hidden="true">→</span></Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="lead ground-white on-white">
        <div className="lead-stack">
          <div className="lead-top">
            <div className="lead-portrait" data-reveal="img"><ImageSlot id="lead-makor" sizes="(max-width: 900px) 90vw, 40vw" /></div>
            <div className="lead-copy">
              <div className="eyebrow" data-reveal="up">One family, two shores</div>
              <h2 className="h3" data-reveal="line">{overseers.heading}</h2>
              <Prose text={overseers.body} leadFirst={false} />
              <div className="btn-row" data-reveal="up"><Link className="btn btn-purple" to={P.leadership}>Our leadership <span aria-hidden="true">→</span></Link></div>
            </div>
          </div>
        </div>
      </section>

      <section className="pc ground-white on-white">
        <div className="pc-grid">
          <div className="pc-copy">
            <div className="eyebrow" data-reveal="up">Drop a prayer request</div>
            <h2 className="pc-h2" data-reveal="line">We’d love to <em>pray</em> with you.</h2>
            <p data-reveal="up">Fill out the form so we can learn about you and your needs. Every request is kept private.</p>
          </div>
          <PrayerContactPanel tabs="both" initial="prayer" source="liberia-branch" showSubject />
        </div>
      </section>
    </>
  );
}
