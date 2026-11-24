import mongoose from 'mongoose';
import { contentStatus, ctaSchema, imageSchema, seoSchema } from './shared.js';

const { Schema } = mongoose;

/**
 * A flexible section so admin can edit the copy of any approved-design section
 * (hero, welcome, values grid…) without schema changes. `key` matches the
 * section the frontend renders; `items` holds repeated cards/rows.
 */
const sectionSchema = new Schema({
  key: { type: String, required: true, trim: true },
  eyebrow: { type: String, trim: true, default: '' },
  heading: { type: String, trim: true, default: '' },
  subheading: { type: String, trim: true, default: '' },
  body: { type: String, default: '' },
  scripture: { type: String, trim: true, default: '' },
  images: [imageSchema],
  ctas: [ctaSchema],
  items: [{ _id: false, title: String, subtitle: String, body: String, href: String, icon: String, image: imageSchema }],
  visible: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
  /** False when the copy is a draft the church has not approved. */
  confirmed: { type: Boolean, default: true },
});

const schema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[a-z0-9-]+$/ },
    title: { type: String, required: true, trim: true },
    h1: { type: String, trim: true },
    seo: { type: seoSchema, default: () => ({}) },
    sections: [sectionSchema],
    status: contentStatus,
  },
  { timestamps: true },
);

export const Page = mongoose.model('Page', schema);
