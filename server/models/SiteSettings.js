import mongoose from 'mongoose';
import { confirmableSchema, imageSchema } from './shared.js';

const { Schema } = mongoose;

const serviceTimeSchema = new Schema({
  label: { type: String, required: true, trim: true },
  day: { type: String, trim: true, default: '' },
  time: { type: String, trim: true, default: '' },
  location: { type: String, trim: true, default: '' },
  /** Lets the site place a time in the right spot (e.g. homepage hero, Global Presence). */
  region: { type: String, enum: ['', 'massachusetts', 'liberia'], default: '' },
  confirmed: { type: Boolean, default: false },
  note: { type: String, trim: true, default: '' },
  order: { type: Number, default: 0 },
});

const socialSchema = new Schema(
  {
    facebook: { type: String, trim: true, default: '' },
    youtube: { type: String, trim: true, default: '' },
    instagram: { type: String, trim: true, default: '' },
    tiktok: { type: String, trim: true, default: '' },
    x: { type: String, trim: true, default: '' },
    boxcast: { type: String, trim: true, default: '' },
    pastorFacebook: { type: String, trim: true, default: '' },
  },
  { _id: false },
);

/** Singleton document (key: "site") holding organisation-wide details. */
const schema = new Schema(
  {
    key: { type: String, default: 'site', unique: true, immutable: true },
    brandName: { type: String, trim: true, required: true },
    shortName: { type: String, trim: true, default: 'CVM' },
    tagline: { type: confirmableSchema, default: () => ({}) },
    mission: { type: String, trim: true, default: '' },
    established: { type: confirmableSchema, default: () => ({}) },
    logo: imageSchema,
    contact: {
      addressLine: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      region: { type: String, trim: true, default: '' },
      postalCode: { type: String, trim: true, default: '' },
      country: { type: String, trim: true, default: 'US' },
      phone: { type: String, trim: true, default: '' },
      mobile: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, default: '' },
      mapEmbedUrl: { type: String, trim: true, default: '' },
    },
    serviceTimes: [serviceTimeSchema],
    liveStream: {
      provider: { type: String, enum: ['boxcast', 'youtube', 'facebook', 'other', ''], default: '' },
      url: { type: String, trim: true, default: '' },
      embedUrl: { type: String, trim: true, default: '' },
    },
    social: { type: socialSchema, default: () => ({}) },
    /**
     * Photos for the design's fixed image spaces, keyed by slot id
     * (e.g. "hero-cathedral", "about-main", "vem-1"). An empty slot shows the
     * design placeholder; only approved church photographs should be added.
     */
    imageSlots: { type: Map, of: imageSchema, default: () => new Map() },
    /** Official YouTube channel used for sermons/recordings (sync source). */
    youtube: {
      channelId: { type: String, trim: true, default: '' },
      autoPublish: { type: Boolean, default: true },
      lastSyncAt: Date,
      lastSyncResult: { type: String, default: '' },
    },
    videoCategories: {
      type: [{ _id: false, key: { type: String, required: true, trim: true, lowercase: true, match: /^[a-z0-9-]+$/ }, label: { type: String, required: true, trim: true } }],
      default: () => [
        { key: 'sunday-services', label: 'Sunday Services' },
        { key: 'special-services', label: 'Special Services' },
        { key: 'sermons', label: 'Sermons & Preaching' },
        { key: 'worship', label: 'Worship & Praise' },
        { key: 'ministry-highlights', label: 'Ministry Highlights' },
        { key: 'events', label: 'Events' },
      ],
    },
    footerText: { type: String, trim: true, default: '' },
    donation: {
      presetAmountsCents: { type: [Number], default: [2500, 5000, 10000, 25000, 50000] },
      funds: {
        type: [{ _id: false, key: { type: String, required: true }, label: { type: String, required: true } }],
        default: [{ key: 'general', label: 'General Giving' }],
      },
      thankYouMessage: { type: String, trim: true, default: '' },
    },
  },
  { timestamps: true },
);

/** Atomic get-or-create (safe when many requests arrive at once on an empty database). */
schema.statics.getSingleton = async function getSingleton() {
  const existing = await this.findOne({ key: 'site' });
  if (existing) return existing;
  const upsert = () => this.findOneAndUpdate(
    { key: 'site' },
    { $setOnInsert: { key: 'site', brandName: 'Christ Vision Ministries Global' } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  try {
    return await upsert();
  } catch (err) {
    if (err?.code === 11000) return this.findOne({ key: 'site' }); // another request created it first
    throw err;
  }
};

export const SiteSettings = mongoose.model('SiteSettings', schema);
