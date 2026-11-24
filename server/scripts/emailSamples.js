/** Sample data for every email template (used by email:preview and verify:email). */
const now = new Date();
export const sampleEmailData = {
  prayerConfirmation: { name: 'Sample Person' },
  contactConfirmation: { name: 'Sample Person', subject: 'Planning a visit', message: 'Sample message text.' },
  adminNewPrayer: { id: 'sample', isAnonymous: false, createdAt: now },
  adminNewContact: { id: 'sample', name: 'Sample Person', email: 'sample@example.com', phone: '', subject: 'Planning a visit', reason: 'visit', message: 'Sample message text.', createdAt: now },
  donationReceipt: { donorName: 'Sample Person', amountCents: 5000, currency: 'usd', frequency: 'one-time', fund: 'general', paidAt: now, reference: 'pi_sample' },
  monthlyDonationConfirmation: { donorName: 'Sample Person', amountCents: 2500, currency: 'usd', paidAt: now, reference: 'in_sample', paymentNumber: 3 },
  donationFailed: { donorName: 'Sample Person', amountCents: 2500, currency: 'usd' },
  adminNewDonation: { id: 'sample', amountCents: 5000, currency: 'usd', frequency: 'one-time', isAnonymous: true, donorName: '' },
  eventRegistrationConfirmation: { name: 'Sample Person', guests: 1, event: { title: 'Sample Event', slug: 'sample-event', startsAt: now, timezone: 'America/New_York', location: { name: 'Sample venue' } } },
};

