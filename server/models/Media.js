import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    provider: { type: String, enum: ['cloudinary'], default: 'cloudinary' },
    publicId: { type: String, required: true, unique: true },
    version: Number,
    originalName: { type: String, trim: true },
    url: { type: String, required: true },
    width: Number,
    height: Number,
    bytes: Number,
    format: { type: String, default: 'webp' },
    variants: [{ _id: false, width: Number, url: String }],
    alt: { type: String, trim: true, default: '' },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser' },
  },
  { timestamps: true },
);

export const Media = mongoose.model('Media', schema);
