import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/escape.js';
import { slugify } from '../utils/slugify.js';
import { toDottedPaths } from '../utils/merge.js';

/**
 * Generic admin CRUD with search, filtering, sorting and pagination.
 *
 * options:
 *   searchFields  — fields matched case-insensitively by ?q=
 *   filterFields  — fields allowed as exact-match query filters (?status=draft)
 *   sortFields    — fields allowed in ?sort= (prefix "-" for descending)
 *   defaultSort   — e.g. '-createdAt'
 *   slugFrom      — auto-generate `slug` from this field when missing
 *   populate      — populate spec for reads
 *   onDelete      — async hook after a document is deleted
 */
export function buildListQuery(q, { searchFields = [], filterFields = [], sortFields = [], defaultSort = '-createdAt' }) {
  const filter = {};
  for (const f of filterFields) {
    if (q[f] === undefined || q[f] === '') continue;
    const v = q[f];
    filter[f] = v === 'true' ? true : v === 'false' ? false : String(v);
  }
  if (q.q && searchFields.length) {
    const rx = new RegExp(escapeRegex(String(q.q).slice(0, 100)), 'i');
    filter.$or = searchFields.map((f) => ({ [f]: rx }));
  }
  if (q.from || q.to) {
    const field = q.dateField && sortFields.includes(q.dateField) ? q.dateField : 'createdAt';
    filter[field] = {};
    if (q.from) filter[field].$gte = new Date(q.from);
    if (q.to) filter[field].$lte = new Date(q.to);
    if (Object.values(filter[field]).some((d) => Number.isNaN(d.getTime()))) throw ApiError.badRequest('Invalid date filter');
  }
  const requested = String(q.sort || defaultSort);
  const sortKey = requested.replace(/^-/, '');
  const sort = [...sortFields, 'createdAt', 'updatedAt'].includes(sortKey) ? requested : defaultSort;
  const limit = Math.min(Math.max(parseInt(q.limit, 10) || 25, 1), 100);
  const page = Math.max(parseInt(q.page, 10) || 1, 1);
  return { filter, sort, limit, page, skip: (page - 1) * limit };
}

const PROTECTED = ['_id', 'id', '__v', 'createdAt', 'updatedAt'];
export const stripProtected = (body = {}) => {
  const out = { ...body };
  for (const k of PROTECTED) delete out[k];
  return out;
};

export function crud(Model, options = {}) {
  const { slugFrom, populate } = options;

  const withSlug = async (data, id) => {
    if (!slugFrom) return data;
    if (data.slug) data.slug = slugify(data.slug);
    else if (!id && data[slugFrom]) {
      const base = slugify(data[slugFrom]);
      let slug = base;
      const taken = async (s) => (options.reservedSlugs?.has(s)) || Model.exists({ slug: s });
      for (let i = 2; await taken(slug); i += 1) slug = `${base}-${i}`;
      data.slug = slug;
    }
    return data;
  };

  return {
    async list(req, res) {
      const { filter, sort, limit, page, skip } = buildListQuery(req.query, options);
      const [items, total] = await Promise.all([
        Model.find(filter).sort(sort).skip(skip).limit(limit).populate(populate || []).lean(),
        Model.countDocuments(filter),
      ]);
      res.json({ items, page, limit, total, pages: Math.ceil(total / limit) || 1 });
    },
    async get(req, res) {
      const doc = await Model.findById(req.params.id).populate(populate || []);
      if (!doc) throw ApiError.notFound();
      res.json(doc);
    },
    async create(req, res) {
      const doc = await Model.create(await withSlug(stripProtected(req.body)));
      res.status(201).json(doc);
    },
    async update(req, res) {
      const doc = await Model.findById(req.params.id);
      if (!doc) throw ApiError.notFound();
      doc.set(toDottedPaths(await withSlug(stripProtected(req.body), doc.id)));
      await doc.save();
      res.json(doc);
    },
    async remove(req, res) {
      const doc = await Model.findByIdAndDelete(req.params.id);
      if (!doc) throw ApiError.notFound();
      if (options.onDelete) await options.onDelete(doc);
      res.status(204).end();
    },
  };
}
