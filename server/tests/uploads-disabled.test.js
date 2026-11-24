import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import sharp from 'sharp';
import { setup, teardown, login } from './helpers.js';
import { setCloudinaryImpl } from '../services/cloudinary.service.js';

let app;
before(async () => {
  ({ app } = await setup({ CLOUDINARY_CLOUD_NAME: '', CLOUDINARY_API_KEY: '', CLOUDINARY_API_SECRET: '' }));
  setCloudinaryImpl(undefined);
});
after(teardown);

test('without Cloudinary credentials, uploads report "not configured" (503) instead of faking success', async () => {
  const auth = { Authorization: `Bearer ${await login(app)}` };
  const img = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#000' } }).png().toBuffer();
  const res = await request(app).post('/api/admin/media').set(auth).attach('image', img, { filename: 'a.png', contentType: 'image/png' });
  assert.equal(res.status, 503);
  assert.match(res.body.error.message, /Cloudinary/);
  assert.equal((await request(app).get('/api/admin/system').set(auth)).body.images, 'not-configured');
});
