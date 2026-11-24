import mongoose from 'mongoose';

/** Private. Only readable by roles with the `private:read` permission. */
const schema = new mongoose.Schema(
  {
    isAnonymous: { type: Boolean, default: false },
    name: { type: String, trim: true, maxlength: 120, default: '' },
    email: { type: String, trim: true, lowercase: true, maxlength: 254, default: '' },
    phone: { type: String, trim: true, maxlength: 40, default: '' },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    status: { type: String, enum: ['new', 'praying', 'followed-up', 'answered', 'archived'], default: 'new', index: true },
    adminNotes: { type: String, trim: true, maxlength: 5000, default: '' },
    confirmationEmailSent: { type: Boolean, default: false },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser' },
  },
  { timestamps: true },
);
schema.index({ createdAt: -1 });

export const PrayerRequest = mongoose.model('PrayerRequest', schema);
