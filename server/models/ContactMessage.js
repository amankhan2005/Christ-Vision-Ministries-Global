import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, trim: true, maxlength: 40, default: '' },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    reason: { type: String, enum: ['general', 'visit', 'membership', 'ministry', 'prayer', 'other'], default: 'general' },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    source: { type: String, trim: true, default: 'contact' },
    status: { type: String, enum: ['new', 'read', 'replied', 'archived'], default: 'new', index: true },
    adminNotes: { type: String, trim: true, maxlength: 5000, default: '' },
    confirmationEmailSent: { type: Boolean, default: false },
  },
  { timestamps: true },
);
schema.index({ createdAt: -1 });

export const ContactMessage = mongoose.model('ContactMessage', schema);
