import { Link } from 'react-router-dom';
import { useSeo } from '../lib/seo.js';
import { P } from '../lib/paths.js';
import { PageHero } from '../components/PageHero.jsx';

export default function NotFound() {
  useSeo({ title: 'Page not found', description: 'The page you were looking for could not be found.', path: '/404/', noindex: true });
  return (
    <PageHero label="Not found" eyebrow="404" title={'This page\n*could not be found.*'} intro="It may have moved. Try one of these instead.">
      <span style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <Link className="btn btn-gold" to={P.home}>Home <span aria-hidden="true">→</span></Link>
        <Link className="btn btn-ghost-ink" to={P.ministries}>Our ministries</Link>
        <Link className="btn btn-ghost-ink" to={P.contact}>Contact</Link>
      </span>
    </PageHero>
  );
}
