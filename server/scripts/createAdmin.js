/**
 * Create (or reset) an admin account.
 *
 *   npm run create-admin -- --email you@example.org --name "Your Name" --role superadmin
 *
 * The password is read from ADMIN_PASSWORD if set, otherwise prompted for
 * (input hidden). It is never accepted as a command-line argument so it does
 * not end up in shell history.
 */
import readline from 'node:readline';
import { parseArgs } from 'node:util';
import { getEnv } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { AdminUser } from '../models/index.js';
import { createUserSchema } from '../utils/schemas.js';

const { values } = parseArgs({
  options: { email: { type: 'string' }, name: { type: 'string' }, role: { type: 'string', default: 'superadmin' }, reset: { type: 'boolean', default: false } },
});

function promptHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => rl.output.write(s.includes(question) ? s : '');
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

async function main() {
  const env = getEnv();
  const password = process.env.ADMIN_PASSWORD || (await promptHidden('Password (min 12 chars, upper, lower, number): '));
  const parsed = createUserSchema.safeParse({ email: values.email, name: values.name || values.email?.split('@')[0], role: values.role, password });
  if (!parsed.success) {
    console.error(parsed.error.issues.map((i) => `- ${i.path.join('.')}: ${i.message}`).join('\n'));
    process.exit(1);
  }
  await connectDB(env.MONGODB_URI);
  const existing = await AdminUser.findOne({ email: parsed.data.email }).select('+passwordHash +tokenVersion');
  if (existing && !values.reset) {
    console.error(`An account for ${parsed.data.email} already exists. Re-run with --reset to set a new password.`);
  } else if (existing) {
    await existing.setPassword(parsed.data.password);
    existing.active = true;
    existing.role = parsed.data.role;
    await existing.save();
    console.info(`Password reset for ${existing.email} (${existing.role}).`);
  } else {
    const user = new AdminUser({ name: parsed.data.name, email: parsed.data.email, role: parsed.data.role });
    await user.setPassword(parsed.data.password);
    await user.save();
    console.info(`Created ${user.role} account for ${user.email}.`);
  }
  await disconnectDB();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
