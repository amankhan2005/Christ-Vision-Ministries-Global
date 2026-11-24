import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    amountCents: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, lowercase: true },
    fund: { type: String, default: 'general' },
    interval: { type: String, enum: ['month'], default: 'month' },
    status: {
      type: String,
      enum: ['incomplete', 'active', 'past_due', 'canceled', 'unpaid', 'paused'],
      default: 'incomplete',
      index: true,
    },
    donor: {
      name: { type: String, default: '' },
      email: { type: String, required: true, lowercase: true },
      isAnonymous: { type: Boolean, default: false },
    },
    stripe: {
      subscriptionId: { type: String, required: true, unique: true },
      customerId: { type: String, index: true },
      livemode: Boolean,
    },
    startedAt: Date,
    canceledAt: Date,
    lastPaymentAt: Date,
    paymentsCount: { type: Number, default: 0 },
    totalPaidCents: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const RecurringDonation = mongoose.model('RecurringDonation', schema);
