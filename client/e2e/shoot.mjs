// Dev tool: node e2e/shoot.mjs <url> <out.png> <width> <height> [motion]  — full-page screenshot in local Chrome.
import { chromium } from '@playwright/test';
const [,, url, out, w, h, mode] = process.argv;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, reducedMotion: mode === 'motion' ? 'no-preference' : 'reduce', deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(mode === 'motion' ? 3500 : 800);
// Scroll through so lazy images load and scroll reveals fire, as for a real visitor.
await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } window.scrollTo(0, 0); });
await page.waitForTimeout(mode === 'motion' ? 2000 : 600);
await page.screenshot({ path: out, fullPage: true });
console.log(JSON.stringify({ url, title: await page.title(), errors }));
await browser.close();
