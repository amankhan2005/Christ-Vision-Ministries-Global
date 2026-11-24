import { useSeo } from '../lib/seo.js';
import { P } from '../lib/paths.js';
import { PageHero } from '../components/PageHero.jsx';
import { PHOTOS, photoUrl } from '../content/photos.js';

/** Attribution for the website's photographs (required by CC BY / CC BY-SA). Static. */
export default function PhotoCredits() {
  useSeo({ title: 'Photo credits | Christ Vision Ministries', description: 'Credits and licenses for photographs used on the Christ Vision Ministries Global website.', path: P.photoCredits });
  const rows = Object.entries(PHOTOS).map(([key, p]) => ({ key, ...p.credit, where: p.where, thumb: photoUrl(key, 640) }));
  const church = rows.filter((r) => r.source === 'church');
  const licensed = rows.filter((r) => r.source !== 'church');
  const Row = ({ r }) => (
    <div className="credit-row">
      <img src={r.thumb} alt="" loading="lazy" width="96" height="72" />
      <div>
        <div className="credit-title">{r.sourceUrl ? <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer">{r.title}</a> : r.title}</div>
        <div className="credit-meta">
          {r.source !== 'church' && r.author && <>by {r.author} · </>}
          {r.licenseUrl ? <a href={r.licenseUrl} target="_blank" rel="noopener noreferrer license">{r.license}</a> : r.license}
          {' '}· used on: {r.where}
        </div>
      </div>
    </div>
  );
  return (
    <>
      <PageHero label="Photo credits" eyebrow="Photography" title={'Photo\n*credits*'} intro="Photographs of our own services come from Christ Vision Ministries Global. Other photographs are used under the licenses below, with thanks to their photographers; they illustrate our ministries and are not photographs of CVM members." />
      <section className="chapter ground-ivory on-ivory">
        <div className="chapter-stack">
          <div>
            <div className="rule-head">Licensed photographs</div>
            {licensed.map((r) => <Row key={r.key} r={r} />)}
            <p className="credit-note">Images are resized and color-graded on this site. Licenses: CC0 (no rights reserved), CC BY (attribution) and CC BY-SA (attribution, share-alike) — see each license link.</p>
          </div>
          <div>
            <div className="rule-head">From our church</div>
            {church.map((r) => <Row key={r.key} r={r} />)}
          </div>
        </div>
      </section>
    </>
  );
}
