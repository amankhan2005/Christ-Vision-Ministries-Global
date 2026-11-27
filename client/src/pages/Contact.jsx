import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { usePage } from '../lib/usePage.js';
import { useSeo } from '../lib/seo.js';
import { useSettings, fullAddress } from '../lib/settings.jsx';
import { ministries as allMinistries } from '../lib/content.js';
import { P } from '../lib/paths.js';
import { PageHero } from '../components/PageHero.jsx';
import { ContactRows } from '../sections/HomeSections.jsx';
import { PrayerContactPanel } from '../components/PrayerContactPanel.jsx';

/** Google Maps is heavy (~1 MB of third-party script): load it only when the visitor asks. */
function MapEmbed({ address }) {
  const [show, setShow] = useState(false);
  const q = encodeURIComponent(address);
  return (
    <div className="map" data-reveal="img">
      {show ? (
        <iframe title={`Map: ${address}`} src={`https://www.google.com/maps?q=${q}&output=embed`} referrerPolicy="no-referrer-when-downgrade" />
      ) : (
        <div className="map-facade">
          <span className="map-pin" aria-hidden="true" />
          <address>{address}</address>
          <div className="btn-row">
            <button type="button" className="btn btn-purple" onClick={() => setShow(true)}>Show map <span aria-hidden="true">→</span></button>
            <a className="btn btn-ghost-ink" href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Contact() {
  const { page, sec } = usePage('contact');
  const s = useSettings();
  const [params] = useSearchParams();
  const ministries = allMinistries();
  const joining = ministries.find((m) => m.slug === params.get('ministry'));
  // /contact/?about=vem — arriving from the Vision Education Mission pages.
  const vem = !joining && params.get('about') === 'vem';
  useSeo({ title: page.seo?.title, description: page.seo?.description, path: P.contact });
  const intro = sec('intro');
  const address = fullAddress(s.contact);
  const confirmed = (s.serviceTimes || []).filter((t) => t.time);
  return (
    <>
      <PageHero label="Contact" eyebrow="Contact & Directions" title={'Contact\n*Christ Vision Ministries*'} intro={intro.body}>
        <span>{address}</span>
        {confirmed.length ? confirmed.filter((t) => t.region).map((t) => <span key={t.label}>{t.label} · {t.time}</span>) : <span className="tbc">Sunday service times to be announced</span>}
      </PageHero>
      <section className="pc ground-white on-white">
        <div className="pc-grid">
          <div className="pc-copy">
            <div className="eyebrow" data-reveal="up">{intro.heading || 'We’d love to hear from you'}</div>
            <h2 className="pc-h2" data-reveal="line">{joining ? <>Join the <em>{joining.name}.</em></> : vem ? <>Ask about the <em>Vision Education Mission.</em></> : <>Send us a <em>message.</em></>}</h2>
            <ContactRows />
          </div>
          <PrayerContactPanel
            key={joining?.slug || (vem ? 'vem' : 'contact')}
            tabs="both"
            initial="contact"
            showSubject
            prefillSubject={Boolean(joining) || vem}
            source={joining ? `join-${joining.slug}` : vem ? 'vem' : 'contact'}
            reason={joining ? 'ministry' : 'general'}
            defaultSubject={joining ? `Joining the ${joining.name}` : vem ? 'Vision Education Mission (VEM)' : 'General inquiry'}
          />
        </div>
      </section>
      <section className="chapter ground-ivory on-ivory">
        <div className="chapter-stack">
          <div className="eyebrow" data-reveal="up">Find us</div>
          <MapEmbed address={address} />
        </div>
      </section>
    </>
  );
}
