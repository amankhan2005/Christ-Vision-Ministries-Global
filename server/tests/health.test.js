import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { setup, teardown } from './helpers.js';

let app;
before(async () => ({ app } = await setup()));
after(teardown);

test('/health works without the database and reveals nothing sensitive', async () => {
  await mongoose.disconnect(); // database unavailable
  for (const path of ['/health', '/api/health']) {
    const res = await request(app).get(path).set('Origin', 'https://cvm.example');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(typeof res.body.uptimeSeconds, 'number');
    assert.equal(res.headers['access-control-allow-origin'], 'https://cvm.example', 'callable from the website');
    const text = JSON.stringify(res.body).toLowerCase();
    for (const word of ['stripe', 'mongo', 'database', 'resend', 'secret', 'key', 'cloudinary', 'version', 'node']) assert.ok(!text.includes(word), word);
  }
  await mongoose.connect(process.env.MONGODB_URI);
});

test('/health is cheap: 200 sequential calls in well under a second each', async () => {
  const t0 = Date.now();
  for (let i = 0; i < 200; i += 1) await request(app).get('/api/health').expect(200);
  assert.ok((Date.now() - t0) / 200 < 50);
});
