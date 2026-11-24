import mongoose from 'mongoose';
import { contentStatus, imageSchema } from './shared.js';

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    honorific: { type: String, trim: true, default: '' },
    role: { type: String, required: true, trim: true, maxlength: 160 },
    group: { type: String, enum: ['pastor', 'overseer', 'coordinator', 'staff', 'other'], default: 'other' },
    location: { type: String, trim: true, default: '' },
    bio: { type: String, default: '' },
    photo: imageSchema,
    ministry: { type: mongoose.Schema.Types.ObjectId, ref: 'Ministry' },
    social: { facebook: String, email: String },
    order: { type: Number, default: 0 },
    confirmed: { type: Boolean, default: true },
    status: contentStatus,
  },
  { timestamps: true },
);

export const Leader = mongoose.model('Leader', schema);
