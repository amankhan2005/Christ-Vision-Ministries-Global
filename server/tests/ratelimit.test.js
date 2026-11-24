import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown } from './helpers.js';

let app;
before(async () => ({ app } = await setup({ ENABLE_RATE_LIMIT_IN_TESTS: 'true', FORM_RATE_LIMIT_PER_HOUR: '12' })));
after(teardown);

test('public forms are rate limited per client (configurable; default 30/hour)', async () => {
  const body = { name: 'Rate Test', email: 'r@example.com', subject: 'Hi', message: 'Hello there' };
  for (let i = 0; i < 12; i += 1) assert.equal((await request(app).post('/api/contact').send(body)).status, 201);
  const blocked = await request(app).post('/api/contact').send(body);
  assert.equal(blocked.status, 429);
  assert.match(blocked.body.error.message, /Too many/);
});

test('login is rate limited (failed attempts only)', async () => {
  let last;
  for (let i = 0; i < 11; i += 1) last = await request(app).post('/api/auth/login').send({ email: `x${i}@example.com`, password: 'nope' });
  assert.equal(last.status, 429);
});
