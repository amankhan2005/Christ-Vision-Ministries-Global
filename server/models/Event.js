import mongoose from 'mongoose';
import { contentStatus, imageSchema, seoSchema } from './shared.js';

const schema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[a-z0-9-]+$/ },
    summary: { type: String, trim: true, maxlength: 500, default: '' },
    description: { type: String, default: '' },
    startsAt: { type: Date, required: true, index: true },
    endsAt: {
      type: Date,
      validate: { validator(v) { return !v || !this.startsAt || v >= this.startsAt; }, message: 'endsAt must be after startsAt' },
    },
    allDay: { type: Boolean, default: false },
    timezone: { type: String, default: 'America/New_York' },
    location: {
      name: { type: String, trim: true, default: '' },
      address: { type: String, trim: true, default: '' },
      online: { type: Boolean, default: false },
      url: { type: String, trim: true, default: '' },
    },
    image: imageSchema,
    ministry: { type: mongoose.Schema.Types.ObjectId, ref: 'Ministry' },
    registration: {
      mode: { type: String, enum: ['none', 'link', 'form'], default: 'none' },
      url: { type: String, trim: true, default: '' },
      capacity: { type: Number, min: 0 },
      closesAt: Date,
    },
    featured: { type: Boolean, default: false },
    seo: { type: seoSchema, default: () => ({}) },
    status: contentStatus,
  },
  { timestamps: true },
);

export const Event = mongoose.model('Event', schema);
