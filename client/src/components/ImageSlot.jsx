import { PHOTOS, photoUrl, widthsFor, PLACEHOLDERS } from '../content/photos.js';
import { slotLabel } from '../data/imageSlots.js';

const srcSetOf = (key, p, ext) => widthsFor(p).map((w) => `${photoUrl(key, w, ext)} ${w}w`).join(', ');

/**
 * Fills one of the design's image spaces.
 *  - Local photographs (src/content/photos.js) render as <picture> with AVIF + WebP,
 *    served from /images/photos/ — no backend, no Cloudinary.
 *  - `image` objects with a url (e.g. event images from the events system) render as <img>.
 *  - Otherwise the design placeholder is shown (e.g. leader portraits awaiting genuine photos).
 */
export function ImageSlot({ id, image, label, alt, sizes = '100vw', priority = false, className = '', style }) {
  const key = image?.key || (id && PHOTOS[id] ? id : null);
  const p = key ? PHOTOS[key] : null;
  const common = {
    loading: priority ? 'eager' : 'lazy',
    fetchPriority: priority ? 'high' : undefined,
    decoding: 'async',
  };
  if (p) {
    const ws = widthsFor(p);
    const mid = ws.find((w) => w >= 1280) || ws[ws.length - 1];
    return (
      <div className={`slot is-filled ${className}`} style={style} data-photo={key}>
        <picture>
          <source type="image/avif" srcSet={srcSetOf(key, p, 'avif')} sizes={sizes} />
          <source type="image/webp" srcSet={srcSetOf(key, p, 'webp')} sizes={sizes} />
          <img src={photoUrl(key, mid)} alt={alt ?? p.alt} width={p.width} height={p.height} style={p.focus ? { objectPosition: p.focus } : undefined} {...common} />
        </picture>
      </div>
    );
  }
  if (image?.url) {
    return (
      <div className={`slot is-filled ${className}`} style={style}>
        <img src={image.url} srcSet={image.variants?.length ? image.variants.map((v) => `${v.url} ${v.width}w`).join(', ') : undefined} sizes={sizes} alt={alt ?? image.alt ?? ''} width={image.width || undefined} height={image.height || undefined} style={image.focus ? { objectPosition: image.focus } : undefined} {...common} />
      </div>
    );
  }
  const text = label || PLACEHOLDERS[id] || slotLabel(id);
  return (
    <div className={`slot slot-empty ${className}`} style={style} role="img" aria-label={`Photograph to come: ${text}`} data-slot={id || undefined}>
      <span className="slot-cap" aria-hidden="true">{text}<small>Photograph to come</small></span>
    </div>
  );
}
