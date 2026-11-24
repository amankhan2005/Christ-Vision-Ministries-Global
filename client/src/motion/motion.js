/**
 * Motion system ported 1:1 from the approved prototype's script
 * (CVM Homepage.dc.html → intro(), heroIn(), setupReveal(), parallax()).
 * One easing, 1.1–1.6s durations, reveal once; all off under
 * prefers-reduced-motion.
 */
export const EASE = 'cubic-bezier(.2,.7,.1,1)';
const EASE_IO = 'cubic-bezier(.65,0,.35,1)';

export const prefersReduced = () =>
  typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canAnimate = () => typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';
export const motionAllowed = () => !prefersReduced() && canAnimate();

// ---------------------------------------------------------------- loader → hero handshake
const loader = { active: false, listeners: new Set() };
export const loaderState = {
  start() { loader.active = true; },
  finish() { loader.active = false; loader.listeners.forEach((fn) => fn()); loader.listeners.clear(); },
  get active() { return loader.active; },
  onDone(fn) { if (!loader.active) fn(); else loader.listeners.add(fn); return () => loader.listeners.delete(fn); },
};

export function runLoader(el, onDone) {
  const mark = el.querySelector('[data-loader-mark]');
  const bar = el.querySelector('[data-loader-bar]');
  mark?.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 900, easing: EASE, fill: 'both' });
  bar?.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 1300, easing: EASE_IO, fill: 'forwards' });
  const t = setTimeout(() => {
    const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease', fill: 'forwards' });
    a.onfinish = () => onDone?.('hidden');
    loaderState.finish();
  }, 1450);
  return () => clearTimeout(t);
}

// ---------------------------------------------------------------- hero intro
export function prepareHero(root) {
  if (!root || !motionAllowed()) return;
  root.querySelectorAll('[data-line]').forEach((el) => { el.style.transform = 'translateY(110%)'; });
  root.querySelectorAll('[data-hero-fade]').forEach((el) => { el.style.opacity = 0; });
}

export function heroIn(root) {
  if (!root) return () => {};
  if (!motionAllowed()) {
    root.querySelectorAll('[data-line]').forEach((el) => { el.style.transform = 'none'; });
    root.querySelectorAll('[data-hero-fade]').forEach((el) => { el.style.opacity = 1; });
    return () => {};
  }
  const anims = [];
  root.querySelectorAll('[data-line]').forEach((el, i) => anims.push(el.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], { duration: 1500, delay: 150 + i * 150, easing: EASE, fill: 'both' })));
  root.querySelectorAll('[data-hero-fade]').forEach((el, i) => anims.push(el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 1100, delay: 800 + i * 120, easing: EASE, fill: 'both' })));
  root.querySelectorAll('[data-kenburns]').forEach((el) => anims.push(el.animate([{ transform: 'scale(1.14)' }, { transform: 'scale(1.02)' }], { duration: 16000, easing: 'cubic-bezier(.15,.5,.2,1)', fill: 'both' })));
  root.querySelectorAll('[data-sweep]').forEach((el) => anims.push(el.animate([{ transform: 'translate3d(-12%,-4%,0)' }, { transform: 'translate3d(12%,5%,0)' }], { duration: 18000, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' })));
  // Clear the inline "pre" styles once animations own the values.
  root.querySelectorAll('[data-line]').forEach((el) => { el.style.transform = ''; });
  root.querySelectorAll('[data-hero-fade]').forEach((el) => { el.style.opacity = ''; });
  return () => anims.forEach((a) => a.cancel());
}

// ---------------------------------------------------------------- scroll reveals
const K = {
  up: [{ opacity: 0, transform: 'translateY(36px)' }, { opacity: 1, transform: 'none' }],
  line: [{ opacity: 1, clipPath: 'inset(-10% -10% 100% -10%)', transform: 'translateY(24px)' }, { opacity: 1, clipPath: 'inset(-10% -10% -10% -10%)', transform: 'none' }],
  img: [{ opacity: 1, clipPath: 'inset(100% 0 0 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }],
  rule: [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
};

/**
 * Hides [data-reveal] elements (via html.motion-ok) and reveals each one as it scrolls into view.
 *
 * Must be safely restartable: React StrictMode (development) runs effects twice — start, stop,
 * start — and a remount does the same. Each run therefore tracks the elements it watches in
 * its own WeakSet. (A previous version marked them with a `data-watched` DOM attribute that
 * outlived the stopped observer, so the restarted observer skipped every element already on
 * the page and the homepage stayed invisible until it was re-rendered by navigating away.)
 * Stopping also removes `motion-ok`, so nothing is ever left hidden without an observer.
 */
export function startReveal() {
  const html = document.documentElement;
  if (!motionAllowed() || !('IntersectionObserver' in window)) {
    html.classList.remove('motion-ok');
    return () => {};
  }
  const watched = new WeakSet();
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    const k = el.dataset.reveal || 'up';
    if (k === 'rule') el.style.transformOrigin = 'left';
    el.animate(K[k] || K.up, { duration: k === 'img' ? 1600 : k === 'rule' ? 1400 : 1200, delay: +(el.dataset.delay || 0), easing: EASE, fill: 'both' });
    el.classList.add('is-in');
    io.unobserve(el);
  }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

  const watch = (el) => { if (!watched.has(el) && !el.classList.contains('is-in')) { watched.add(el); io.observe(el); } };
  const scan = (root) => {
    if (root.nodeType !== 1 && root !== document) return;
    if (root.matches?.('[data-reveal]')) watch(root);
    root.querySelectorAll('[data-reveal]').forEach(watch);
  };
  scan(document);
  html.classList.add('motion-ok'); // hide only once every current element is being watched
  const mo = new MutationObserver((muts) => { for (const m of muts) m.addedNodes.forEach(scan); });
  mo.observe(document.body, { childList: true, subtree: true });
  return () => {
    io.disconnect();
    mo.disconnect();
    html.classList.remove('motion-ok');
  };
}

// ---------------------------------------------------------------- parallax
export function startParallax() {
  if (!motionAllowed()) return () => {};
  let raf = null;
  const run = () => {
    raf = null;
    const vh = window.innerHeight;
    document.querySelectorAll('[data-parallax]').forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const f = parseFloat(el.dataset.parallax) || 0.08;
      el.style.transform = `translate3d(0,${(-(r.top + r.height / 2 - vh / 2) * f).toFixed(1)}px,0)`;
    });
  };
  const on = () => { if (!raf) raf = requestAnimationFrame(run); };
  window.addEventListener('scroll', on, { passive: true });
  window.addEventListener('resize', on);
  const mo = new MutationObserver(on);
  mo.observe(document.body, { childList: true, subtree: true });
  run();
  return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); mo.disconnect(); if (raf) cancelAnimationFrame(raf); };
}
