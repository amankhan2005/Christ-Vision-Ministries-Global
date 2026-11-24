import { Router } from 'express';
import * as pub from '../controllers/public.controller.js';
import * as don from '../controllers/donation.controller.js';
import { validate } from '../middleware/validate.js';
import { honeypot } from '../middleware/spam.js';
import { donationLimiter, formLimiter } from '../middleware/rateLimiters.js';
import { cancelSchema, checkoutSchema, contactSchema, prayerSchema, registrationSchema, sessionParam, slugParam } from '../utils/schemas.js';

const r = Router();

r.get('/settings', pub.getSettings);
r.get('/pages/:slug', validate({ params: slugParam }), pub.getPage);
r.get('/ministries', pub.listMinistries);
r.get('/ministries/:slug', validate({ params: slugParam }), pub.getMinistry);
r.get('/ministry-groups/:slug', validate({ params: slugParam }), pub.getMinistryGroup);
r.get('/leaders', pub.listLeaders);
r.get('/events', pub.listEvents);
r.get('/events/:slug', validate({ params: slugParam }), pub.getEvent);
r.post('/events/:slug/register', formLimiter, honeypot, validate({ params: slugParam, body: registrationSchema }), pub.registerForEvent);
r.get('/gallery', pub.listGallery);
r.get('/credits', pub.photoCredits);
r.get('/announcements', pub.activeAnnouncements);

r.post('/prayer-requests', formLimiter, honeypot, validate({ body: prayerSchema }), pub.submitPrayer);
r.post('/contact', formLimiter, honeypot, validate({ body: contactSchema }), pub.submitContact);

r.get('/donations/config', pub.donationConfig);
r.post('/donations/checkout', donationLimiter, validate({ body: checkoutSchema }), don.checkout);
r.get('/donations/session/:sessionId', validate({ params: sessionParam }), don.sessionStatus);
r.post('/donations/:id/cancel', donationLimiter, validate(cancelSchema), don.cancel);

export default r;
