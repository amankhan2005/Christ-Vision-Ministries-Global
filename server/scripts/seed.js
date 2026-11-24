/**
 * Seeds verified church content. Safe to re-run: existing documents are left
 * untouched unless --force is passed (which overwrites seeded fields).
 *
 *   npm run seed            # insert anything missing
 *   npm run seed -- --force # overwrite seeded documents with the seed values
 */
import { getEnv } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Leader, Ministry, Page, SiteSettings } from '../models/index.js';
import * as data from './seedData.js';

export async function seed({ force = false, log = console.info } = {}) {
  const op = (doc) => (force ? { $set: doc } : { $setOnInsert: doc });
  const counts = {};

  const s = await SiteSettings.updateOne({ key: 'site' }, op({ ...data.settings }), { upsert: true });
  counts.settings = s.upsertedCount ? 'created' : force ? 'overwritten' : 'kept';
  // Fill in fields added after the first seed without touching admin edits.
  await SiteSettings.updateOne({ key: 'site', 'youtube.channelId': { $in: [null, ''] } }, { $set: { 'youtube.channelId': data.settings.youtube.channelId, 'youtube.autoPublish': true } });

  let n = 0;
  for (const m of data.ministries) n += (await Ministry.updateOne({ slug: m.slug }, op(m), { upsert: true, runValidators: true })).upsertedCount;
  counts.ministries = n;

  const ministryIds = Object.fromEntries((await Ministry.find().select('slug').lean()).map((m) => [m.slug, m._id]));
  n = 0;
  for (const { ministrySlug, ...l } of data.leaders) {
    const doc = { ...l, ...(ministrySlug ? { ministry: ministryIds[ministrySlug] } : {}) };
    n += (await Leader.updateOne({ name: l.name, role: l.role }, op(doc), { upsert: true, runValidators: true })).upsertedCount;
  }
  counts.leaders = n;

  n = 0;
  for (const p of data.pages) n += (await Page.updateOne({ slug: p.slug }, op(p), { upsert: true, runValidators: true })).upsertedCount;
  counts.pages = n;

  log(`[seed] settings: ${counts.settings}; inserted ministries: ${counts.ministries}, leaders: ${counts.leaders}, pages: ${counts.pages}${force ? ' (force mode: existing seeded docs overwritten)' : ''}`);
  return counts;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const env = getEnv();
  await connectDB(env.MONGODB_URI);
  await seed({ force: process.argv.includes('--force') });
  await disconnectDB();
}
