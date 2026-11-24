/**
 * Regression: homepage content stayed invisible on the first visit.
 *
 * Every homepage block carries [data-reveal] and is hidden (opacity 0) until the scroll-reveal
 * IntersectionObserver marks it `.is-in`. React StrictMode runs effects start → stop → start;
 * the old startReveal() tagged elements `data-watched` on the first start, the stop disconnected
 * that observer, and the second start skipped every tagged element — so nothing on the first
 * page ever revealed, until navigating away re-rendered the homepage with fresh elements.
 * These tests run the real motion code with motion ENABLED (unlike the browser suite, which
 * uses reduced motion) and fail on the old implementation.
 */
import { StrictMode } from 'react';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, test } from 'vitest';

// ---- browser APIs jsdom lacks, so the motion system runs as in a real browser ----
const observers = [];
class FakeIntersectionObserver {
  constructor(cb) { this.cb = cb; this.targets = new Set(); this.live = true; observers.push(this); }
  observe(el) { if (this.live) this.targets.add(el); }
  unobserve(el) { this.targets.delete(el); }
  disconnect() { this.live = false; this.targets.clear(); }
  takeRecords() { return []; }
}
/** Scroll everything into view: each LIVE observer reports its targets as intersecting. */
function scrollEverythingIntoView() {
  for (const io of observers.filter((o) => o.live)) {
    const entries = [...io.targets].map((target) => ({ target, isIntersecting: true, intersectionRatio: 1 }));
    if (entries.length) io.cb(entries, io);
  }
}

beforeAll(() => {
  window.matchMedia = (q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  window.IntersectionObserver = FakeIntersectionObserver;
  Element.prototype.animate = function animate() { return { cancel() {}, finish() {}, onfinish: null }; };
});
afterEach(() => { observers.length = 0; document.documentElement.classList.remove('motion-ok'); });

const hiddenReveals = () => [...document.querySelectorAll('[data-reveal]')].filter((el) => !el.classList.contains('is-in'));

describe('scroll reveal', () => {
  test('survives stop/restart (StrictMode, remounts): elements already on the page still reveal', async () => {
    const { startReveal } = await import('../src/motion/motion.js');
    document.body.innerHTML = '<section><h2 data-reveal="line">Heading</h2><p data-reveal="up">Body</p><div data-reveal="img"></div></section>';
    const stopFirst = startReveal();
    stopFirst(); // StrictMode's simulated unmount
    const stop = startReveal();
    expect(document.documentElement.classList.contains('motion-ok')).toBe(true);
    scrollEverythingIntoView();
    expect(hiddenReveals()).toEqual([]);
    stop();
    expect(document.documentElement.classList.contains('motion-ok'), 'stopping never leaves content hidden').toBe(false);
  });

  test('elements added after start (route changes, late sections) are revealed too', async () => {
    const { startReveal } = await import('../src/motion/motion.js');
    document.body.innerHTML = '<main></main>';
    const stop = startReveal();
    document.querySelector('main').innerHTML = '<p data-reveal="up">Late</p><div><span data-reveal="rule"></span></div>';
    await new Promise((r) => setTimeout(r, 0)); // MutationObserver delivery
    scrollEverythingIntoView();
    expect(hiddenReveals()).toEqual([]);
    stop();
  });
});

describe('homepage first visit (real app, StrictMode, motion on)', () => {
  test('every homepage section and block becomes visible without navigating away', async () => {
    const { default: App } = await import('../src/App.jsx');
    render(
      <StrictMode>
        <MemoryRouter initialEntries={['/']}>
          <App />
        </MemoryRouter>
      </StrictMode>,
    );
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    const reveals = document.querySelectorAll('main [data-reveal]');
    expect(reveals.length).toBeGreaterThan(30);
    expect(document.querySelectorAll('main section').length).toBeGreaterThanOrEqual(9);

    act(() => scrollEverythingIntoView());
    expect(hiddenReveals().map((el) => `${el.closest('section')?.id}: ${el.className}`)).toEqual([]);
  });
});
