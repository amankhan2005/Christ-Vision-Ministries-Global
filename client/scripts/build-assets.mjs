/**
 * Derives web brand assets from the OFFICIAL Christ Vision Ministries Global logo
 * supplied by the church (assets-src/brand/cvm-logo-official.jpg — gold on white,
 * "EST 2015"). The artwork is never redrawn, recolored or stretched: the circular
 * seal is cut out on its own (the square white corners outside the outer ring become
 * transparent) and then only resized/re-encoded. On dark grounds it reads as a white
 * medallion; on white/ivory it reads as the gold seal.
 *
 * Re-run with `npm run assets` if the church supplies a higher-resolution logo
 * (adjust SEAL below if the ring sits elsewhere in the new file).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC = path.resolve('assets-src/brand/cvm-logo-official.jpg');
const OUT = path.resolve('src/assets');
const PUB = path.resolve('public');
await fs.mkdir(OUT, { recursive: true });

// Outer ring of the supplied 1024×1024 file spans x 46–985, y 45–971 (measured), so the
// seal is centered at ≈(516, 508). Keep a thin white margin outside the ring.
const SEAL = { cx: 516, cy: 508, r: 480 };
const size = SEAL.r * 2;
const mask = Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${SEAL.r}" cy="${SEAL.r}" r="${SEAL.r}" fill="#fff"/></svg>`);
const seal = await sharp(SRC)
  .extract({ left: SEAL.cx - SEAL.r, top: SEAL.cy - SEAL.r, width: size, height: size })
  .ensureAlpha()
  .composite([{ input: mask, blend: 'dest-in' }])
  .png()
  .toBuffer();

// Emblem sizes used by the design (CSS px × 2 for retina): nav 60 (192 = 3.2× for crisp retina), loader 112, footer ≤150, watermark ≤820.
for (const w of [96, 192, 224, 320, 520]) {
  await sharp(seal).resize(w, w).webp({ quality: 90, alphaQuality: 100 }).toFile(path.join(OUT, `cvm-emblem-${w}.webp`));
}
await sharp(seal).resize(32, 32).png().toFile(path.join(PUB, 'favicon-32.png'));
// Touch/app icons are shown on arbitrary backgrounds and some platforms fill transparency
// with black — flatten them onto white so the seal always reads as supplied.
for (const [w, file] of [[180, 'apple-touch-icon.png'], [192, 'icon-192.png'], [512, 'icon-512.png']]) {
  await sharp(seal).resize(w, w).flatten({ background: '#FFFFFF' }).png({ palette: true, quality: 90, compressionLevel: 9 }).toFile(path.join(PUB, file));
}

// Default social-share image: the seal centered on ivory (#F7F4EF), 1200×630.
const og = await sharp(seal).resize(500, 500).png().toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#F7F4EF' } })
  .composite([{ input: og, top: 65, left: 350 }])
  .jpeg({ quality: 88 })
  .toFile(path.join(PUB, 'og-default.jpg'));

console.info('Brand assets written to src/assets and public/');
