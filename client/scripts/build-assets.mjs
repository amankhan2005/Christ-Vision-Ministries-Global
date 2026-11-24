/**
 * Derives web assets from the ORIGINAL emblem supplied in the approved design
 * export (design/…/assets/cvm-emblem.png). The emblem itself is not altered —
 * only resized/re-encoded. Re-run with `npm run assets` if the church supplies
 * a higher-resolution logo.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC = path.resolve('../design/homepage-prototype-directions/project/assets/cvm-emblem.png');
const OUT = path.resolve('src/assets');
const PUB = path.resolve('public');
await fs.mkdir(OUT, { recursive: true });

// Emblem sizes used by the design (CSS px × 2 for retina): nav 46, loader 112, footer ≤150, watermark ≤820.
for (const w of [96, 224, 320, 520]) {
  await sharp(SRC).resize(w, w).webp({ quality: 88 }).toFile(path.join(OUT, `cvm-emblem-${w}.webp`));
}
await sharp(SRC).resize(32, 32).png().toFile(path.join(PUB, 'favicon-32.png'));
await sharp(SRC).resize(180, 180).png({ palette: true, quality: 90, compressionLevel: 9 }).toFile(path.join(PUB, 'apple-touch-icon.png'));
await sharp(SRC).resize(192, 192).png({ palette: true, quality: 90, compressionLevel: 9 }).toFile(path.join(PUB, 'icon-192.png'));
await sharp(SRC).resize(512, 512).png({ palette: true, quality: 90, compressionLevel: 9 }).toFile(path.join(PUB, 'icon-512.png'));

// Default social-share image: emblem centered on Deepest Purple (#1C0F27), 1200×630.
const emblem = await sharp(SRC).resize(440, 440).png().toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#1C0F27' } })
  .composite([{ input: emblem, top: 95, left: 380 }])
  .jpeg({ quality: 86 })
  .toFile(path.join(PUB, 'og-default.jpg'));

console.info('Brand assets written to src/assets and public/');
