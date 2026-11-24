import mongoose from 'mongoose';

/**
 * One donation payment. A one-time gift is a single record. A monthly gift
 * creates one record per successful invoice (the first is the record created
 * at checkout); all of them point at the same RecurringDonation.
 * Status is only ever changed by verified Stripe webhooks.
 */
const schema = new mongoose.Schema(
  {
    frequency: { type: String, enum: ['one-time', 'monthly'], required: true },
    amountCents: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, lowercase: true, default: 'usd' },
    fund: { type: String, trim: true, default: 'general' },
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'expired', 'refunded', 'canceled'],
      default: 'pending',
      index: true,
    },
    /**
     * Client-generated idempotency key for the checkout request (UUID). The same key
     * always maps to the same donation + Stripe Checkout Session, so double clicks,
     * network retries and concurrent duplicate submissions never create duplicates.
     */
    requestId: { type: String, index: { unique: true, sparse: true } },
    /** Secret used in the cancel link so only the donor's browser can cancel their checkout. */
    cancelToken: { type: String, select: false },
    /** Set when Stripe's amount/currency/session doesn't match this record — never auto-marked paid. */
    needsReview: { type: Boolean, default: false, index: true },
    reviewReason: { type: String, default: '' },
    /** Created from a verified Stripe event because no matching record existed (recovery path). */
    recoveredFromStripe: { type: Boolean, default: false },
    donor: {
      name: { type: String, trim: true, maxlength: 120, default: '' },
      email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
      message: { type: String, trim: true, maxlength: 1000, default: '' },
      isAnonymous: { type: Boolean, default: false },
    },
    stripe: {
      checkoutSessionId: { type: String, index: { unique: true, sparse: true } },
      paymentIntentId: { type: String, index: { unique: true, sparse: true } },
      invoiceId: { type: String, index: { unique: true, sparse: true } },
      customerId: { type: String, index: true },
      subscriptionId: { type: String, index: true },
      livemode: Boolean,
      checkoutUrl: { type: String, default: '' },
      checkoutExpiresAt: Date,
    },
    recurring: { type: mongoose.Schema.Types.ObjectId, ref: 'RecurringDonation', index: true },
    paidAt: Date,
    /** Refunds (full or partial), from verified `charge.refunded` events. Cumulative, in cents. */
    refundedCents: { type: Number, default: 0, min: 0 },
    refundedAt: Date,
    failureReason: { type: String, default: '' },
    receiptEmailSentAt: Date,
    /**
     * Email delivery state (the database is the outbox: emails are sent after the payment
     * is committed, never inside the webhook response path, and retried by a sweeper).
     */
    emails: {
      receiptAttempts: { type: Number, default: 0 },
      receiptClaimedAt: Date,
      adminNotifiedAt: Date,
      adminAttempts: { type: Number, default: 0 },
      adminClaimedAt: Date,
      lastError: { type: String, default: '' },
    },
  },
  { timestamps: true },
);
schema.index({ createdAt: -1 });
schema.index({ 'donor.email': 1 });
// Email sweeper: paid donations whose receipt/admin notice hasn't gone out yet.
schema.index({ status: 1, receiptEmailSentAt: 1, paidAt: 1 });

export const Donation = mongoose.model('Donation', schema);
