import mongoose from 'mongoose';

/**
 * Idempotency ledger for Stripe webhooks. A row is inserted before an event is
 * processed (unique eventId → duplicates are skipped) and removed again if
 * processing throws, so Stripe's retry can try again.
 */
const schema = new mongoose.Schema(
  {
    eventId: { type: String, required: true, unique: true },
    type: { type: String, required: true },
    livemode: Boolean,
    status: { type: String, enum: ['processing', 'processed', 'ignored'], default: 'processing' },
    processedAt: Date,
  },
  { timestamps: true },
);
// Keep a year of history.
schema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 365 });

export const ProcessedWebhookEvent = mongoose.model('ProcessedWebhookEvent', schema);
