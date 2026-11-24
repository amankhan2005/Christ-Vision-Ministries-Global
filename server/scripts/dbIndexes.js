/**
 * Check (default) or create (--apply) the MongoDB indexes the code relies on.
 *   npm run db:indexes             → report only, changes nothing
 *   npm run db:indexes -- --apply  → create missing indexes (never drops or modifies data)
 * Uses MONGODB_URI from the environment; prints only the host and database name.
 */
import mongoose from 'mongoose';
import { indexReport, createMissingIndexes } from '../config/indexes.js';

const uri = process.env.MONGODB_URI;
if (!uri) { console.error('MONGODB_URI is not set.'); process.exit(1); }
const apply = process.argv.includes('--apply');

await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000, autoIndex: false });
console.info(`[indexes] ${mongoose.connection.host} / ${mongoose.connection.name} — ${apply ? 'APPLY (additive)' : 'report only'}`);
if (apply) {
  const errors = await createMissingIndexes();
  for (const e of errors) console.error(`[indexes] ${e.model}: ${e.error}`);
}
let missingTotal = 0;
for (const r of await indexReport()) {
  missingTotal += r.missing.length;
  const parts = [r.missing.length ? `MISSING ${r.missing.join(', ')}` : 'ok', r.extra.length ? `extra (not dropped): ${r.extra.join(', ')}` : '', r.error || ''].filter(Boolean);
  console.info(`  ${r.model.padEnd(22)} ${parts.join(' · ')}`);
}
await mongoose.disconnect();
process.exit(missingTotal ? 2 : 0);
