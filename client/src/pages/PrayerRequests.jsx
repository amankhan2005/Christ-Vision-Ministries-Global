import { usePage } from '../lib/usePage.js';
import { useSeo } from '../lib/seo.js';
import { P } from '../lib/paths.js';
import { PageHero } from '../components/PageHero.jsx';
import { ContactRows } from '../sections/HomeSections.jsx';
import { PrayerContactPanel } from '../components/PrayerContactPanel.jsx';

export default function PrayerRequests() {
  const { page, sec } = usePage('prayer-requests');
  useSeo({ title: page.seo?.title, description: page.seo?.description, path: P.prayerRequests });
  return (
    <>
      <PageHero label="Prayer Requests" eyebrow="Prayer" title={'Bring your\n*prayer* to us.'} intro={sec('intro').body} />
      <section className="pc ground-deep on-dark">
        <div className="pc-grid">
          <div className="pc-copy">
            <div className="eyebrow eyebrow--gold" data-reveal="up">Kept private</div>
            <h2 className="pc-h2" data-reveal="line">We’re <em>praying</em> with you.</h2>
            <p data-reveal="up">Your request is seen only by our pastoral team. You can submit anonymously — we will not record your name or phone number.</p>
            <ContactRows />
          </div>
          <PrayerContactPanel tabs="prayer" revealDelay={0} />
        </div>
      </section>
    </>
  );
}
