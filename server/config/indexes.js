import * as models from '../models/index.js';

/**
 * Index health for every model, without ever dropping anything.
 * `diffIndexes` compares the schema with the live collection: `toCreate` are indexes the code
 * expects but the database lacks (queries/unique guarantees silently missing); `toDrop` are
 * extra indexes in the database (reported only — removing them is a manual decision).
 */
export async function indexReport() {
  const out = [];
  for (const [name, Model] of Object.entries(models)) {
    const diff = await Model.diffIndexes().catch((err) => ({ error: err.message, toCreate: [], toDrop: [] }));
    out.push({ model: name, collection: Model.collection.collectionName, missing: diff.toCreate.map(indexName), extra: diff.toDrop, ...(diff.error ? { error: diff.error } : {}) });
  }
  return out;
}

/** Create missing indexes (additive only). Returns per-model errors, e.g. a unique index blocked by duplicate data. */
export async function createMissingIndexes() {
  const errors = [];
  for (const [name, Model] of Object.entries(models)) {
    await Model.createIndexes().catch((err) => errors.push({ model: name, error: err.message }));
  }
  return errors;
}

const indexName = (spec) => (spec && typeof spec === 'object' && !Array.isArray(spec) ? Object.entries(spec).map(([k, v]) => `${k}_${v}`).join('_') : String(spec));
