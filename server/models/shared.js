import mongoose from 'mongoose';

const { Schema } = mongoose;

/** An uploaded, optimised image (see services/image.service.js). */
export const imageSchema = new Schema(
  {
    url: { type: String, trim: true },
    alt: { type: String, trim: true, maxlength: 300, default: '' },
    width: Number,
    height: Number,
    variants: [{ _id: false, width: Number, url: String }],
    mediaId: { type: Schema.Types.ObjectId, ref: 'Media' },
    /** True when this is a stand-in, not a real photograph of the subject. */
    isPlaceholder: { type: Boolean, default: false },
    /** CSS object-position focal point for cover crops (e.g. "50% 30%" keeps faces in arch frames). */
    focus: { type: String, trim: true, maxlength: 20, match: /^(\d{1,3}%\s\d{1,3}%)?$/, default: '' },
    /**
     * Where the photo came from. Church photos: source "church". Licensed stock:
     * author, licence and source page are kept for attribution (shown on the
     * Photo credits page) and the photo must never be captioned as CVM.
     */
    credit: {
      source: { type: String, enum: ['church', 'stock', 'youtube', 'other', ''], default: '' },
      author: { type: String, trim: true, maxlength: 200, default: '' },
      title: { type: String, trim: true, maxlength: 300, default: '' },
      sourceUrl: { type: String, trim: true, maxlength: 500, default: '' },
      license: { type: String, trim: true, maxlength: 80, default: '' },
      licenseUrl: { type: String, trim: true, maxlength: 300, default: '' },
    },
  },
  { _id: false },
);

export const seoSchema = new Schema(
  {
    title: { type: String, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 320 },
    ogImage: { type: String, trim: true },
    canonicalPath: { type: String, trim: true },
    noindex: { type: Boolean, default: false },
  },
  { _id: false },
);

/**
 * A fact the church has not yet confirmed. `value` may be empty. Frontends
 * should show "To be confirmed" (or hide) while `confirmed` is false.
 */
export const confirmableSchema = new Schema(
  {
    value: { type: String, trim: true, default: '' },
    confirmed: { type: Boolean, default: false },
    note: { type: String, trim: true, default: '' },
  },
  { _id: false },
);

export const ctaSchema = new Schema(
  { label: { type: String, trim: true, required: true }, href: { type: String, trim: true, required: true } },
  { _id: false },
);

export const contentStatus = { type: String, enum: ['draft', 'published'], default: 'draft', index: true };

export const toJSONClean = {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    delete ret.id;
    return ret;
  },
};
