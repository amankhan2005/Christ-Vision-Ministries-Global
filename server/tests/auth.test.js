import { describe, test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, resetDb, createAdmin, login } from './helpers.js';

let app;
before(async () => ({ app } = await setup()));
after(teardown);
beforeEach(resetDb);

describe('authentication', () => {
  test('login returns a token and never the password hash', async () => {
    const { email, password } = await createAdmin();
    const res = await request(app).post('/api/auth/login').send({ email, password });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
    assert.equal(res.body.user.passwordHash, undefined);
    assert.equal(res.body.user.tokenVersion, undefined);
  });

  test('wrong password and unknown email give the same generic error', async () => {
    const { email } = await createAdmin();
    const a = await request(app).post('/api/auth/login').send({ email, password: 'nope' });
    const b = await request(app).post('/api/auth/login').send({ email: 'nobody@cvm.example', password: 'nope' });
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.equal(a.body.error.message, b.body.error.message);
  });

  test('account locks after 5 failed attempts, even with the right password', async () => {
    const { email, password } = await createAdmin();
    for (let i = 0; i < 5; i += 1) await request(app).post('/api/auth/login').send({ email, password: 'wrong' });
    const res = await request(app).post('/api/auth/login').send({ email, password });
    assert.equal(res.status, 423);
  });

  test('admin routes require a valid bearer token', async () => {
    assert.equal((await request(app).get('/api/admin/dashboard')).status, 401);
    assert.equal((await request(app).get('/api/admin/dashboard').set('Authorization', 'Bearer not.a.jwt')).status, 401);
    const token = await login(app);
    assert.equal((await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${token}`)).status, 200);
  });

  test('a token signed with another secret is rejected', async () => {
    const jwt = (await import('jsonwebtoken')).default;
    const { user } = await createAdmin();
    const forged = jwt.sign({ sub: user.id, role: 'superadmin', tv: 1 }, 'some-other-secret-some-other-secret', { issuer: 'cvm-api', audience: 'cvm-admin' });
    assert.equal((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${forged}`)).status, 401);
  });

  test('logout invalidates existing tokens', async () => {
    const token = await login(app);
    const auth = { Authorization: `Bearer ${token}` };
    assert.equal((await request(app).post('/api/auth/logout').set(auth)).status, 204);
    assert.equal((await request(app).get('/api/auth/me').set(auth)).status, 401);
  });

  test('change password requires the current password, enforces strength and rotates the token', async () => {
    const token = await login(app);
    const auth = { Authorization: `Bearer ${token}` };
    assert.equal((await request(app).post('/api/auth/change-password').set(auth).send({ currentPassword: 'bad', newPassword: 'An0therStrongPass' })).status, 400);
    const weak = await request(app).post('/api/auth/change-password').set(auth).send({ currentPassword: 'Str0ngPassword!', newPassword: 'short' });
    assert.equal(weak.status, 400);
    const ok = await request(app).post('/api/auth/change-password').set(auth).send({ currentPassword: 'Str0ngPassword!', newPassword: 'An0therStrongPass' });
    assert.equal(ok.status, 200);
    assert.equal((await request(app).get('/api/auth/me').set(auth)).status, 401, 'old token revoked');
    assert.equal((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${ok.body.token}`)).status, 200);
  });

  test('deactivated accounts cannot log in and lose access immediately', async () => {
    const suToken = await login(app);
    const { user, email, password } = await createAdmin({ role: 'editor' });
    const edToken = (await request(app).post('/api/auth/login').send({ email, password })).body.token;
    await request(app).patch(`/api/admin/users/${user.id}`).set('Authorization', `Bearer ${suToken}`).send({ active: false }).expect(200);
    assert.equal((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${edToken}`)).status, 401);
    assert.equal((await request(app).post('/api/auth/login').send({ email, password })).status, 403);
  });
});

describe('role-based permissions', () => {
  test('editor manages content but cannot read prayers, contacts, donations, settings writes or users', async () => {
    const t = await login(app, { role: 'editor' });
    const a = { Authorization: `Bearer ${t}` };
    assert.equal((await request(app).post('/api/admin/ministries').set(a).send({ name: 'Test Ministry' })).status, 201);
    for (const p of ['/api/admin/prayer-requests', '/api/admin/contacts', '/api/admin/donations', '/api/admin/donations/export.csv', '/api/admin/users']) {
      assert.equal((await request(app).get(p).set(a)).status, 403, p);
    }
    assert.equal((await request(app).put('/api/admin/settings').set(a).send({ brandName: 'x' })).status, 403);
    const dash = await request(app).get('/api/admin/dashboard').set(a);
    assert.equal(dash.body.donations, undefined, 'editor dashboard hides donation figures');
    assert.equal(dash.body.inbox, undefined);
  });

  test('admin reads private data but cannot manage users', async () => {
    const a = { Authorization: `Bearer ${await login(app, { role: 'admin' })}` };
    assert.equal((await request(app).get('/api/admin/prayer-requests').set(a)).status, 200);
    assert.equal((await request(app).get('/api/admin/donations').set(a)).status, 200);
    assert.equal((await request(app).get('/api/admin/users').set(a)).status, 403);
  });

  test('superadmin user management protects the last superadmin', async () => {
    const t = await login(app);
    const a = { Authorization: `Bearer ${t}` };
    const me = (await request(app).get('/api/auth/me').set(a)).body.user;
    assert.equal((await request(app).patch(`/api/admin/users/${me._id}`).set(a).send({ role: 'editor' })).status, 409);
    assert.equal((await request(app).delete(`/api/admin/users/${me._id}`).set(a)).status, 400);
    const created = await request(app).post('/api/admin/users').set(a).send({ name: 'New Editor', email: 'NEW@cvm.example', role: 'editor', password: 'Val1dPassword!' });
    assert.equal(created.status, 201);
    assert.equal(created.body.email, 'new@cvm.example');
    assert.equal(created.body.passwordHash, undefined);
    assert.equal((await request(app).post('/api/admin/users').set(a).send({ name: 'Dup', email: 'new@cvm.example', role: 'editor', password: 'Val1dPassword!' })).status, 409);
    assert.equal((await request(app).post('/api/admin/users').set(a).send({ name: 'Weak', email: 'w@cvm.example', role: 'editor', password: 'weak' })).status, 400);
  });

  test('changing a role forces re-login with the new permissions', async () => {
    const su = { Authorization: `Bearer ${await login(app)}` };
    const { user, email, password } = await createAdmin({ role: 'admin' });
    const tok = (await request(app).post('/api/auth/login').send({ email, password })).body.token;
    await request(app).patch(`/api/admin/users/${user.id}`).set(su).send({ role: 'editor' }).expect(200);
    assert.equal((await request(app).get('/api/admin/prayer-requests').set('Authorization', `Bearer ${tok}`)).status, 401);
  });
});
