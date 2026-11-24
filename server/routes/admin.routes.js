import { Router } from 'express';
import * as admin from '../controllers/admin.controller.js';
import { crud } from '../controllers/crud.factory.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { Announcement, Event, EventRegistration, GalleryItem, Leader, Media, Ministry, Page } from '../models/index.js';
import {
  contactUpdateSchema, createUserSchema, idParam, listQuery, prayerUpdateSchema, registrationUpdateSchema, updateUserSchema,
} from '../utils/schemas.js';
import { z } from 'zod';
import { RESERVED_SLUGS } from '../config/sitePaths.js';

const r = Router();
r.use(requireAuth);

const id = validate({ params: idParam });
const list = validate({ query: listQuery });

/** Mounts list/get/create/update/delete for a content collection. */
function mountCrud(path, controller, permission = 'content:write') {
  const guard = requirePermission(permission);
  r.get(`/${path}`, guard, list, controller.list);
  r.get(`/${path}/:id`, guard, id, controller.get);
  r.post(`/${path}`, guard, controller.create);
  r.patch(`/${path}/:id`, guard, id, controller.update);
  r.delete(`/${path}/:id`, guard, id, controller.remove);
}

// Dashboard (private figures are only included for admin/superadmin).
r.get('/dashboard', admin.dashboard);
r.get('/system', requirePermission('donations:read'), admin.systemStatus);

// Website content — editors and above.
mountCrud('pages', crud(Page, { searchFields: ['title', 'slug'], filterFields: ['status'], sortFields: ['title', 'slug'], defaultSort: 'slug', slugFrom: 'title' }));
mountCrud('ministries', crud(Ministry, { searchFields: ['name', 'summary', 'coordinators.name'], filterFields: ['status', 'copyConfirmed', 'group'], sortFields: ['order', 'name'], defaultSort: 'order', slugFrom: 'name', reservedSlugs: RESERVED_SLUGS }));
mountCrud('leaders', crud(Leader, { searchFields: ['name', 'role', 'location'], filterFields: ['status', 'group', 'confirmed'], sortFields: ['order', 'name'], defaultSort: 'order', populate: { path: 'ministry', select: 'name slug' } }));
mountCrud('events', crud(Event, {
  searchFields: ['title', 'summary', 'location.name'], filterFields: ['status', 'featured', 'registration.mode'], sortFields: ['startsAt', 'title'], defaultSort: '-startsAt', slugFrom: 'title',
  onDelete: (doc) => EventRegistration.deleteMany({ event: doc._id }),
}));
// Videos: YouTube sync + lookup (declared before the generic gallery routes).
r.post('/videos/sync-youtube', requirePermission('content:write'), admin.syncYouTube);
r.post('/videos/lookup', requirePermission('content:write'), validate({ body: z.object({ url: z.string().trim().min(5).max(300) }) }), admin.lookupYouTube);
mountCrud('gallery', crud(GalleryItem, { searchFields: ['title', 'caption', 'description', 'album', 'tags'], filterFields: ['type', 'album', 'status', 'featured', 'category', 'source'], sortFields: ['order', 'takenAt', 'publishedAt', 'title'], defaultSort: 'order' }));
mountCrud('announcements', crud(Announcement, { searchFields: ['title', 'body'], filterFields: ['active', 'placement'], sortFields: ['priority', 'startsAt'], defaultSort: '-priority' }));

// Media library.
const mediaCrud = crud(Media, { searchFields: ['originalName', 'alt'], sortFields: ['bytes'] });
r.get('/media', requirePermission('content:write'), list, mediaCrud.list);
r.post('/media', requirePermission('content:write'), (req, res, next) => imageUpload()(req, res, next), admin.uploadImage);
r.patch('/media/:id', requirePermission('content:write'), id, validate({ body: z.object({ alt: z.string().trim().max(300) }) }), mediaCrud.update);
r.delete('/media/:id', requirePermission('content:write'), id, admin.deleteMedia);

// Event registrations — personal data, admin and above.
r.get('/events/:id/registrations', requirePermission('private:read'), id, admin.listRegistrations);
r.patch('/events/:id/registrations/:regId', requirePermission('private:read'), validate({ params: z.object({ id: idParam.shape.id, regId: idParam.shape.id }), body: registrationUpdateSchema }), admin.updateRegistration);
r.delete('/events/:id/registrations/:regId', requirePermission('private:read'), validate({ params: z.object({ id: idParam.shape.id, regId: idParam.shape.id }) }), admin.deleteRegistration);

// Settings (contact details, service times, social links, donation presets).
r.get('/settings', requirePermission('content:write'), admin.getSettings);
r.put('/settings', requirePermission('settings:write'), admin.updateSettings);

// Private inbox.
const priv = requirePermission('private:read');
r.get('/prayer-requests', priv, list, admin.prayers.list);
r.get('/prayer-requests/:id', priv, id, admin.prayers.get);
r.patch('/prayer-requests/:id', priv, id, validate({ body: prayerUpdateSchema }), admin.prayers.update);
r.delete('/prayer-requests/:id', priv, id, admin.prayers.remove);
r.get('/contacts', priv, list, admin.contacts.list);
r.get('/contacts/:id', priv, id, admin.contacts.get);
r.patch('/contacts/:id', priv, id, validate({ body: contactUpdateSchema }), admin.contacts.update);
r.delete('/contacts/:id', priv, id, admin.contacts.remove);

// Donations.
const donRead = requirePermission('donations:read');
r.get('/donations', donRead, list, admin.listDonations);
r.get('/donations/export.csv', donRead, list, admin.exportDonations);
r.get('/donations/recurring', donRead, list, admin.listRecurring);
r.post('/donations/recurring/:id/cancel', requirePermission('donations:manage'), id, admin.cancelRecurringDonation);
r.get('/donations/:id', donRead, id, admin.getDonation);

// Admin users.
const su = requirePermission('users:manage');
r.get('/users', su, admin.listUsers);
r.post('/users', su, validate({ body: createUserSchema }), admin.createUser);
r.patch('/users/:id', su, id, validate({ body: updateUserSchema }), admin.updateUser);
r.delete('/users/:id', su, id, admin.deleteUser);

export default r;
