import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    body: { type: String, trim: true, maxlength: 1000, default: '' },
    link: { label: { type: String, trim: true }, href: { type: String, trim: true } },
    placement: { type: String, enum: ['banner', 'home', 'both'], default: 'banner' },
    startsAt: Date,
    endsAt: Date,
    active: { type: Boolean, default: true },
    priority: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const Announcement = mongoose.model('Announcement', schema);
