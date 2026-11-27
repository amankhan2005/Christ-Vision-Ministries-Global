import { usePage } from '../lib/usePage.js';
import { useSeo } from '../lib/seo.js';
import { P } from '../lib/paths.js';
import { PageHero } from '../components/PageHero.jsx';
import { VemSection } from '../sections/HomeSections.jsx';

/**
 * The classroom photo (vem-hero) appears once, as the full-bleed background of the
 * Vision Education Mission chapter below; the page hero is type-led so the image is not
 * repeated. The strip shows the three distinct VEM photos (vem-1, vem-2, vem-3).
 */
/** Contact page, pre-set for a Vision Education Mission inquiry. */
const VEM_CONTACT = `${P.contact}?about=vem`;

export default function Vem() {
  const { page, sec } = usePage('vision-education-mission');
  const home = usePage('home').sec;
  useSeo({ title: page.seo?.title, description: page.seo?.description, path: P.visionEducationMission });
  const intro = sec('intro');
  return (
    <>
      <PageHero label="Vision Education Mission" eyebrow="An arm of CVM" title={'Vision Education\n*Mission*'} intro={intro.body}>
        <span>{intro.scripture}</span>
        <span>Massachusetts · Liberia</span>
      </PageHero>
      {/* The page title already names VEM, so the chapter leads with the quote. */}
      <VemSection sec={{ ...home('vem'), title: '', ctas: [{ label: 'Support VEM', href: P.donate }, { label: 'Ask about VEM', href: VEM_CONTACT }] }} />
    </>
  );
}
