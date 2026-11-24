import { test, expect } from '@playwright/test';

const ADMIN = { email: 'admin@cvm.test', password: 'E2eAdminPassw0rd' };
const EDITOR = { email: 'editor@cvm.test', password: 'E2eEditorPassw0rd' };

async function login(page, who) {
  await page.goto('/admin/');
  await page.getByLabel('Email').fill(who.email);
  await page.getByLabel('Password').fill(who.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: /Welcome/ })).toBeVisible();
}

test.describe('admin authentication & roles', () => {
  test('wrong password is rejected with a generic message', async ({ page }) => {
    await page.goto('/admin/');
    await page.getByLabel('Email').fill(ADMIN.email);
    await page.getByLabel('Password').fill('wrong-password');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toContainText('Invalid email or password');
  });

  test('admin dashboard shows inbox, donations and explains where website content lives', async ({ page }) => {
    await login(page, ADMIN);
    await expect(page.locator('.a-card', { hasText: 'New prayer requests' })).toBeVisible();
    await expect(page.locator('.a-card', { hasText: 'Given · last 30 days' })).toBeVisible();
    await expect(page.locator('.a-panel', { hasText: 'Website content' })).toContainText('client/src/content/');
    const nav = page.locator('.a-side nav');
    for (const gone of ['Pages & homepage', 'Ministries', 'Leadership', 'Videos', 'Image slots', 'Media library', 'Photo gallery']) await expect(nav).not.toContainText(gone);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  });

  test('editor sees content tools only; private areas are blocked', async ({ page }) => {
    await login(page, EDITOR);
    const nav = page.locator('.a-side nav');
    await expect(nav).toContainText('Events');
    await expect(nav).not.toContainText('Prayer requests');
    await expect(nav).not.toContainText('Donations');
    await expect(nav).not.toContainText('Users');
    await expect(page.locator('.a-card', { hasText: 'New prayer requests' })).toHaveCount(0);
    await page.goto('/admin/prayer-requests');
    await expect(page.getByRole('heading', { name: 'Not available' })).toBeVisible();
    await page.goto('/admin/donations');
    await expect(page.getByRole('heading', { name: 'Not available' })).toBeVisible();
  });

  test('sign out ends the session', async ({ page }) => {
    await login(page, ADMIN);
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  });
});

test.describe('admin ↔ public site', () => {
  test('create & publish an event → it appears publicly → visitor registers → admin sees registration → delete', async ({ page, browser }) => {
    const title = `E2E Fellowship ${Date.now()}`;
    await login(page, ADMIN);
    await page.locator('.a-side').getByRole('link', { name: 'Events' }).click();
    await page.getByRole('link', { name: '+ New Event' }).click();
    await page.getByLabel(/^Title/).fill(title);
    const d = new Date(Date.now() + 10 * 864e5);
    const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T18:30`;
    await page.getByLabel(/^Starts/).fill(local);
    await page.locator('.a-group', { hasText: 'Registration' }).getByLabel('Mode').selectOption('form');
    await page.locator('.a-group', { hasText: 'Location' }).getByLabel('Venue name').fill('Fellowship Hall');
    await page.getByLabel('Status').last().selectOption('published');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.toast')).toContainText('Event saved');

    const visitor = await browser.newPage({ reducedMotion: 'reduce' });
    await visitor.goto('/');
    await expect(visitor.locator('#worship .event-row', { hasText: title })).toBeVisible();
    await visitor.goto('/events/');
    await visitor.locator('.event-row', { hasText: title }).click();
    await expect(visitor.locator('h1')).toContainText(title);
    await visitor.getByPlaceholder('Your name').fill('E2E Guest');
    await visitor.getByPlaceholder('you@example.com').fill(`guest${Date.now()}@example.com`);
    await visitor.waitForTimeout(2100);
    await visitor.getByRole('button', { name: 'Register' }).click();
    await expect(visitor.getByRole('status')).toContainText('registered');
    await visitor.close();

    await page.reload();
    await expect(page.locator('.a-panel', { hasText: 'Registrations' })).toContainText('E2E Guest');
    await page.getByRole('button', { name: 'Delete' }).first().click();
    await page.getByRole('button', { name: 'Confirm delete' }).click();
    await expect(page.locator('.toast')).toContainText('Event deleted');
  });

  test('anonymous prayer requests reach the private inbox without a name', async ({ page, browser }) => {
    const msg = `E2E private prayer ${Date.now()}`;
    const visitor = await browser.newPage({ reducedMotion: 'reduce' });
    await visitor.goto('/prayer-requests/');
    await visitor.getByLabel('Submit anonymously').check();
    await visitor.getByPlaceholder('How can we pray with you?').fill(msg);
    await visitor.waitForTimeout(2100);
    await visitor.getByRole('button', { name: /send prayer request/i }).click();
    await expect(visitor.getByRole('status')).toContainText('kept private');
    await visitor.close();

    await login(page, ADMIN);
    await page.locator('.a-side').getByRole('link', { name: 'Prayer requests' }).click();
    const row = page.locator('tr', { hasText: msg });
    await expect(row).toContainText('Anonymous');
    await row.getByRole('link').click();
    await expect(page.locator('.a-message')).toHaveText(msg);
    await expect(page.locator('.a-dl')).not.toContainText('Name');
    await page.getByLabel('Status').selectOption('praying');
    await expect(page.locator('.toast')).toContainText('Saved');
  });

  test('giving settings manage the donation presets used by checkout', async ({ page }) => {
    await login(page, ADMIN);
    await page.locator('.a-side').getByRole('link', { name: 'Giving settings' }).click();
    await expect(page.getByLabel(/Preset amounts/)).toHaveValue('25, 50, 100, 250, 500');
  });

  test('donations screen works with no records and exports CSV', async ({ page }) => {
    await login(page, ADMIN);
    await page.locator('.a-side').getByRole('link', { name: 'Donations' }).click();
    await expect(page.locator('.a-empty')).toContainText('No donations match');
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export CSV' }).click();
    expect((await download).suggestedFilename()).toMatch(/^cvm-donations-\d{4}-\d{2}-\d{2}\.csv$/);
    await page.getByRole('button', { name: 'Monthly gifts' }).click();
    await expect(page.locator('.a-empty')).toContainText('No monthly gifts');
  });

  test('superadmin manages users', async ({ page }) => {
    await login(page, ADMIN);
    await page.locator('.a-side').getByRole('link', { name: 'Users' }).click();
    await expect(page.locator('tr', { hasText: 'admin@cvm.test' })).toContainText('you');
    await expect(page.locator('tr', { hasText: 'editor@cvm.test' })).toBeVisible();
  });
});
