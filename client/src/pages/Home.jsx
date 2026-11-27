import { usePage } from '../lib/usePage.js';
import { useSeo } from '../lib/seo.js';
import { useSettings, fullAddress } from '../lib/settings.jsx';
import { SITE_URL, P } from '../lib/paths.js';
import {
  AboutSection, ContactSection, GlobalSection, HeroSection, LeadershipSection, MinistriesSection, MissionVisionSection, SupportersSection, VemSection, WorshipSection, useHomeData,
} from '../sections/HomeSections.jsx';

function churchJsonLd(s) {
  const c = s.contact || {};
  return {
    '@context': 'https://schema.org',
    '@type': 'Church',
    name: s.brandName || 'Christ Vision Ministries Global',
    alternateName: 'CVM',
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/icon-512.png`,
    telephone: c.phone ? `+1-${c.phone}` : undefined,
    email: c.email || undefined,
    address: { '@type': 'PostalAddress', streetAddress: c.addressLine, addressLocality: c.city, addressRegion: c.region, postalCode: c.postalCode, addressCountry: c.country || 'US' },
    sameAs: [s.social?.youtube, s.social?.boxcast, s.social?.facebook, s.social?.instagram].filter(Boolean),
  };
}

export default function Home() {
  const { page, sec } = usePage('home');
  const { ministries, leaders } = useHomeData();
  const settings = useSettings();
  useSeo({ title: page.seo?.title, description: page.seo?.description, path: P.home, jsonLd: churchJsonLd(settings) });
  const has = (k) => page.sections?.some((s) => s.key === k);
  return (
    <>
      {has('hero') && <HeroSection sec={sec('hero')} />}
      {has('about') && <AboutSection sec={sec('about')} />}
      {has('mission-vision') && <MissionVisionSection sec={sec('mission-vision')} />}
      {has('ministries') && <MinistriesSection sec={sec('ministries')} ministries={ministries} />}
      {has('global') && <GlobalSection sec={sec('global')} leaders={leaders} />}
      {has('leadership') && <LeadershipSection sec={sec('leadership')} leaders={leaders} />}
      {has('vem') && <VemSection sec={sec('vem')} />}
      {has('worship') && <WorshipSection sec={sec('worship')} />}
      {has('contact') && <ContactSection sec={sec('contact')} panelProps={{ tabs: 'both', source: 'home' }} />}
      {has('supporters') && <SupportersSection sec={sec('supporters')} />}
      <span hidden data-address={fullAddress(settings.contact)} />
    </>
  );
}
