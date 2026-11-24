import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    phone: { type: String, trim: true, maxlength: 40, default: '' },
    guests: { type: Number, min: 0, max: 20, default: 0 },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: ['registered', 'cancelled', 'attended'], default: 'registered' },
  },
  { timestamps: true },
);
schema.index({ event: 1, email: 1 }, { unique: true });

export const EventRegistration = mongoose.model('EventRegistration', schema);
