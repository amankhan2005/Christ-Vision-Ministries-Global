/**
 * Generates the website's responsive photographs from the masters in
 * assets-src/photos/<key>.webp into public/images/photos/<key>-<width>.{avif,webp}.
 * Run after replacing a master or editing src/content/photos.js:  npm run photos
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { PHOTOS, widthsFor } from '../src/content/photos.js';

const SRC = path.resolve('assets-src/photos');
const OUT = path.resolve('public/images/photos');
await fs.mkdir(OUT, { recursive: true });
const keep = new Set();
let bytes = 0;
for (const [key, p] of Object.entries(PHOTOS)) {
  const master = path.join(SRC, `${key}.webp`);
  const meta = await sharp(master).metadata();
  if (meta.width !== p.width || meta.height !== p.height) {
    throw new Error(`${key}: master is ${meta.width}x${meta.height} but photos.js says ${p.width}x${p.height}`);
  }
  for (const w of widthsFor(p)) {
    for (const [ext, opts] of [['avif', { quality: 52, effort: 5 }], ['webp', { quality: 78, effort: 5 }]]) {
      const file = path.join(OUT, `${key}-${w}.${ext}`);
      keep.add(path.basename(file));
      const img = sharp(master).resize({ width: w, withoutEnlargement: true });
      const info = await (ext === 'avif' ? img.avif(opts) : img.webp(opts)).toFile(file);
      bytes += info.size;
    }
  }
  console.info(`${key}: ${widthsFor(p).join(', ')}`);
}
for (const f of await fs.readdir(OUT)) if (!keep.has(f)) await fs.unlink(path.join(OUT, f)); // remove stale files
console.info(`\n${keep.size} files, ${(bytes / 1024 / 1024).toFixed(1)} MB total in public/images/photos`);
