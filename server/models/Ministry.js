import mongoose from 'mongoose';
import { confirmableSchema, contentStatus, imageSchema, seoSchema } from './shared.js';
import { MINISTRY_GROUPS, RESERVED_SLUGS } from '../config/sitePaths.js';

const { Schema } = mongoose;

const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    /** Optional shorter label for compact lists (e.g. "Praise Dance"). */
    shortName: { type: String, trim: true, maxlength: 60, default: '' },
    // Ministry pages live at the site root (/<slug>/), so a slug may not shadow a site page.
    slug: {
      type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[a-z0-9-]+$/,
      validate: { validator: (v) => !RESERVED_SLUGS.has(v), message: (p) => `"${p.value}" is reserved for a site page; choose another slug` },
    },
    /** Optional hub this ministry is listed under, e.g. "worship-and-praise". */
    group: { type: String, enum: ['', ...Object.keys(MINISTRY_GROUPS)], default: '', index: true },
    tagline: { type: String, trim: true, default: '' },
    summary: { type: String, trim: true, maxlength: 500, default: '' },
    /** One-line description for the homepage ministries index. Draft until confirmed. */
    homeBlurb: { type: confirmableSchema, default: () => ({}) },
    body: { type: String, default: '' },
    coordinators: [{ _id: false, name: { type: String, trim: true }, title: { type: String, trim: true }, confirmed: { type: Boolean, default: true } }],
    schedule: { type: confirmableSchema, default: () => ({}) },
    location: { type: String, trim: true, default: '' },
    heroImage: imageSchema,
    gallery: [imageSchema],
    order: { type: Number, default: 0 },
    /** False while the copy is a suggested draft awaiting church approval. */
    copyConfirmed: { type: Boolean, default: false },
    seo: { type: seoSchema, default: () => ({}) },
    status: contentStatus,
  },
  { timestamps: true },
);

export const Ministry = mongoose.model('Ministry', schema);
