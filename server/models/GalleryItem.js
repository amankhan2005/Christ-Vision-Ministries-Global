import mongoose from 'mongoose';
import { contentStatus, imageSchema } from './shared.js';

const schema = new mongoose.Schema(
  {
    type: { type: String, enum: ['photo', 'video'], required: true },
    title: { type: String, trim: true, maxlength: 160, default: '' },
    caption: { type: String, trim: true, maxlength: 500, default: '' },
    album: { type: String, trim: true, lowercase: true, default: 'general', index: true },
    image: {
      type: imageSchema,
      validate: {
        validator(v) { return this.type !== 'photo' || Boolean(v?.url && v?.alt); },
        message: 'Photos need an image URL and descriptive alt text',
      },
    },
    video: {
      provider: { type: String, enum: ['youtube', 'boxcast', 'facebook', 'vimeo', 'other'] },
      url: { type: String, trim: true },
      youtubeId: { type: String, trim: true, match: /^[A-Za-z0-9_-]{11}$/ },
      /** Optional custom thumbnail (Cloudinary). Without it, YouTube's own thumbnail is used. */
      thumbnail: imageSchema,
      channelTitle: { type: String, trim: true, default: '' },
    },
    /** Video category key (see SiteSettings.videoCategories). */
    category: { type: String, trim: true, lowercase: true, default: '', index: true },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    /** Publication date as reported by the video platform (never invented). */
    publishedAt: { type: Date, index: true },
    source: { type: String, enum: ['manual', 'youtube-sync'], default: 'manual' },
    syncedAt: Date,
    takenAt: Date,
    tags: [{ type: String, trim: true, lowercase: true }],
    order: { type: Number, default: 0 },
    featured: { type: Boolean, default: false },
    status: contentStatus,
  },
  { timestamps: true },
);
schema.pre('validate', function requireVideoUrl(next) {
  if (this.type === 'video' && !this.video?.url) this.invalidate('video.url', 'Videos need a URL');
  next();
});

schema.index({ 'video.youtubeId': 1 }, { unique: true, partialFilterExpression: { 'video.youtubeId': { $type: 'string' } } });

export const GalleryItem = mongoose.model('GalleryItem', schema);
