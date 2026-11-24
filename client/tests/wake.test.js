import { beforeEach, describe, expect, test, vi } from 'vitest';
import { COOLDOWN_MS, wakeBackend, __resetWakeForTests } from '../src/lib/wakeBackend.js';

const memoryStorage = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

describe('backend wake-up', () => {
  beforeEach(() => __resetWakeForTests());

  test('one GET /api/health, then nothing until the cooldown passes', async () => {
    const storage = memoryStorage();
    let t = 1_000_000;
    const fetchImpl = vi.fn(async () => ({ ok: true }));
    expect(await wakeBackend({ fetchImpl, storage, now: () => t })).toBe('awake');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0][0]).toMatch(/\/api\/health$/);
    expect(fetchImpl.mock.calls[0][1]).toMatchObject({ method: 'GET', cache: 'no-store', credentials: 'omit' });
    t += 60_000;
    expect(await wakeBackend({ fetchImpl, storage, now: () => t })).toBe('cooldown');
    t += COOLDOWN_MS;
    expect(await wakeBackend({ fetchImpl, storage, now: () => t })).toBe('awake');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  test('concurrent calls share one request (no duplicates from re-renders)', async () => {
    const fetchImpl = vi.fn(() => new Promise((r) => setTimeout(() => r({ ok: true }), 20)));
    const storage = memoryStorage();
    const results = await Promise.all([1, 2, 3].map(() => wakeBackend({ fetchImpl, storage })));
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(results[0]).toBe('awake');
  });

  test('network failure: exactly one delayed retry, then gives up quietly', async () => {
    const fetchImpl = vi.fn(async () => { throw new TypeError('Failed to fetch'); });
    const wait = vi.fn(async () => {});
    expect(await wakeBackend({ fetchImpl, storage: memoryStorage(), wait })).toBe('unreachable');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(wait).toHaveBeenCalledWith(15_000);
  });

  test('a 503 while the instance boots is retried once', async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce({ ok: false, status: 503 }).mockResolvedValueOnce({ ok: true });
    expect(await wakeBackend({ fetchImpl, storage: memoryStorage(), wait: async () => {} })).toBe('awake');
  });

  test('works when storage is unavailable (private mode)', async () => {
    const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
    expect(await wakeBackend({ fetchImpl: async () => ({ ok: true }), storage: broken })).toBe('awake');
  });

  test('drains the response body so the browser can close the request', async () => {
    const text = vi.fn(async () => '{"status":"ok"}');
    expect(await wakeBackend({ fetchImpl: async () => ({ ok: true, text }), storage: memoryStorage() })).toBe('awake');
    expect(text).toHaveBeenCalledTimes(1);
  });
});
