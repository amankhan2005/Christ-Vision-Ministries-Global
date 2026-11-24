import { getEnv } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { whenIdle } from './utils/background.js';

async function main() {
  const env = getEnv(); // throws with a clear list of problems if misconfigured
  await connectDB(env.MONGODB_URI);
  // Mongoose builds missing indexes in the background; surface any that fail (e.g. a unique
  // index blocked by duplicate data) instead of letting the guarantee silently not exist.
  import('./config/indexes.js')
    .then(async ({ createMissingIndexes }) => {
      for (const e of await createMissingIndexes()) console.error(`[db] index build failed for ${e.model}: ${e.error}`);
    })
    .catch((e) => console.error(`[db] index check failed: ${e.message}`));
  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.info(`[server] CVM API listening on :${env.PORT} (${env.appEnv || env.NODE_ENV}) — stripe: ${env.stripeMode}, email: ${env.emailEnabled ? 'on' : 'off'}, images: ${env.cloudinaryEnabled ? 'cloudinary' : 'off'}`);
  });

  // HTTP timeouts (Render's proxy keeps connections open ~60s).
  server.requestTimeout = 30_000;
  server.headersTimeout = 65_000;
  server.keepAliveTimeout = 61_000;

  // Retry donation emails that didn't go out (provider outage, restart mid-send).
  if (env.emailEnabled && !env.isTest) {
    const { sweepDonationEmails } = await import('./services/donation.service.js');
    const sweep = () => sweepDonationEmails().catch((e) => console.warn(`[email] sweep failed: ${e.message}`));
    setTimeout(sweep, 30_000).unref(); // soon after a restart/deploy, not only every 5 minutes
    setInterval(sweep, 5 * 60_000).unref();
  }

  let stopping = false;
  const shutdown = (signal, code = 0) => {
    if (stopping) return;
    stopping = true;
    console.info(`[server] ${signal} received, shutting down`);
    server.close(async () => {
      await whenIdle(8000); // let in-flight background work (emails) finish
      await disconnectDB().catch(() => {});
      process.exit(code);
    });
    server.closeIdleConnections?.();
    setTimeout(() => process.exit(code || 1), 10000).unref();
  };
  // Optional periodic YouTube import (new uploads only; admin edits are never overwritten).
  const hours = Number(process.env.YOUTUBE_SYNC_HOURS || 0);
  if (hours > 0) {
    const { syncChannel } = await import('./services/youtube.service.js');
    const run = () => syncChannel().then((r) => console.info(`[youtube] ${r.message}`)).catch((e) => console.warn(`[youtube] sync failed: ${e.message}`));
    setTimeout(run, 30_000).unref();
    setInterval(run, hours * 3600_000).unref();
  }
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('unhandledRejection', (err) => console.error('[server] unhandled rejection:', err));
  // An uncaught exception leaves the process in an unknown state: log, drain, exit (Render restarts it).
  process.on('uncaughtException', (err) => { console.error('[server] uncaught exception:', err); shutdown('uncaughtException', 1); });
}

main().catch((err) => {
  console.error(`[server] failed to start: ${err.message}`);
  process.exit(1);
});
