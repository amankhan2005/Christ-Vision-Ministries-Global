import { defineConfig } from '@playwright/test';

/**
 * End-to-end tests against a REAL running stack (API + MongoDB + built site).
 * Start it with `npm run e2e:stack` (see e2e/stack.sh), then `npm run test:e2e`.
 * Uses the locally installed Google Chrome (no browser download).
 */
export default defineConfig({
  testDir: 'e2e',
  testMatch: /.*\.spec\.js/,
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:4173',
    channel: 'chrome',
    headless: true,
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
});
