import { brand } from './brand.js';
import { escapeHtml } from '../../utils/escape.js';

/**
 * Shared, table-based HTML email shell (works in Gmail/Outlook/Apple Mail).
 * `bodyHtml` must already be escaped by the caller.
 */
export function layout({ preheader = '', heading, bodyHtml, cta, org = {}, logoUrl }) {
  const c = org.contact || {};
  const address = [c.addressLine, [c.city, c.region].filter(Boolean).join(', '), c.postalCode].filter(Boolean).join(' · ');
  const logo = logoUrl
    ? `<img src="${escapeHtml(logoUrl)}" width="56" height="56" alt="${escapeHtml(brand.name)} logo" style="display:block;margin:0 auto 12px;border:0;">`
    : '';
  const button = cta
    ? `<tr><td align="center" style="padding:8px 0 4px;">
         <a href="${escapeHtml(cta.href)}" style="display:inline-block;background:${brand.gold};color:${brand.deepPurple};font-family:${brand.fontSans};font-size:15px;font-weight:700;text-decoration:none;padding:13px 28px;border-radius:999px;">${escapeHtml(cta.label)}</a>
       </td></tr>`
    : '';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;padding:0;background:${brand.ivory};">
<span style="display:none!important;opacity:0;color:transparent;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${brand.ivory};">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${brand.white};border-radius:16px;overflow:hidden;box-shadow:0 2px 12px rgba(46,19,71,.08);">
    <tr><td align="center" style="background:${brand.deepPurple};background-image:linear-gradient(135deg,${brand.deepPurple},${brand.royalPurple});padding:32px 24px 28px;">
      ${logo}
      <div style="font-family:${brand.fontSerif};font-size:20px;letter-spacing:.5px;color:${brand.white};">${escapeHtml(org.brandName || brand.name)}</div>
      <div style="width:48px;height:3px;background:${brand.gold};margin:14px auto 0;border-radius:2px;"></div>
    </td></tr>
    <tr><td style="padding:36px 36px 8px;">
      <h1 style="margin:0 0 18px;font-family:${brand.fontSerif};font-size:26px;line-height:1.25;color:${brand.deepPurple};font-weight:normal;">${escapeHtml(heading)}</h1>
      <div style="font-family:${brand.fontSans};font-size:16px;line-height:1.65;color:${brand.text};">${bodyHtml}</div>
    </td></tr>
    <tr><td style="padding:8px 36px 32px;"><table role="presentation" width="100%">${button}</table></td></tr>
    <tr><td style="background:${brand.ivory};padding:22px 36px;border-top:1px solid #EFE6D4;font-family:${brand.fontSans};font-size:12px;line-height:1.6;color:${brand.muted};text-align:center;">
      ${escapeHtml(org.brandName || brand.name)}${address ? `<br>${escapeHtml(address)}` : ''}
      ${c.phone ? `<br>${escapeHtml(c.phone)}` : ''}${c.email ? ` · <a href="mailto:${escapeHtml(c.email)}" style="color:${brand.royalPurple};">${escapeHtml(c.email)}</a>` : ''}
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

export const p = (text) => `<p style="margin:0 0 16px;">${escapeHtml(text)}</p>`;
export const quote = (text) =>
  `<blockquote style="margin:0 0 18px;padding:14px 18px;background:${brand.ivory};border-left:4px solid ${brand.gold};border-radius:6px;white-space:pre-wrap;">${escapeHtml(text)}</blockquote>`;
export const detailsTable = (rows) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;border-collapse:collapse;">${rows
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(
      ([k, v]) =>
        `<tr><td style="padding:9px 0;border-bottom:1px solid #EFE6D4;color:${brand.muted};width:42%;">${escapeHtml(k)}</td><td style="padding:9px 0;border-bottom:1px solid #EFE6D4;font-weight:600;color:${brand.text};">${escapeHtml(v)}</td></tr>`,
    )
    .join('')}</table>`;
