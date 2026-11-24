/**
 * Renders every email template to ./email-previews/*.html with sample data so
 * the designs can be reviewed in a browser without sending anything.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { templates } from '../templates/emails/index.js';
import { settings } from './seedData.js';
import { sampleEmailData as sample } from './emailSamples.js';

const ctx = { org: settings, logoUrl: '', urls: { client: 'https://christvisionministries.org', admin: 'https://christvisionministries.org/admin' } };
const out = path.resolve('email-previews');
await fs.mkdir(out, { recursive: true });
for (const [name, tpl] of Object.entries(templates)) {
  const { subject, html } = tpl(ctx, sample[name]);
  await fs.writeFile(path.join(out, `${name}.html`), html);
  console.info(`${name}.html — "${subject}"`);
}
console.info(`\nWrote ${Object.keys(templates).length} previews to ${out}`);
