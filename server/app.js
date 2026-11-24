import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import { getEnv } from './config/env.js';
import { stripeWebhook } from './controllers/donation.controller.js';
import { sitemap } from './controllers/public.controller.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import publicRoutes from './routes/public.routes.js';
import authRoutes from './routes/auth.routes.js';
import adminRoutes from './routes/admin.routes.js';

export function createApp() {
  const env = getEnv();
  const app = express();

  app.disable('x-powered-by');
  if (env.TRUST_PROXY) app.set('trust proxy', env.TRUST_PROXY); // Render sits behind one proxy → TRUST_PROXY=1

  app.use(
    helmet({
      // JSON API only: nothing here should ever be framed or render active content.
      contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    }),
  );
  app.use(
    cors({
      origin(origin, cb) {
        // Same-origin/server-to-server requests (no Origin header) are allowed; browsers must be on the allowlist.
        if (!origin || env.corsOrigins.includes(origin)) return cb(null, true);
        cb(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      exposedHeaders: ['Content-Disposition'],
      maxAge: 600,
    }),
  );
  app.use(compression());
  if (env.LOG_REQUESTS === 'true' && !env.isTest) app.use(morgan(env.isProd ? 'combined' : 'dev'));

  // Stripe needs the raw bytes for signature verification — must precede express.json().
  app.post('/api/webhooks/stripe', express.raw({ type: 'application/json', limit: '1mb' }), stripeWebhook);

  app.use(express.json({ limit: '200kb' }));
  app.use(express.urlencoded({ extended: false, limit: '50kb' }));

  // Liveness / wake-up endpoint: no auth, no database, no configuration details.
  // Used by Render's health check and by the website to wake a sleeping instance.
  const health = (_req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({ status: 'ok', service: 'cvm-api', uptimeSeconds: Math.round(process.uptime()), time: new Date().toISOString() });
  };
  app.get('/health', health);
  app.get('/api/health', health);

  app.use('/api', apiLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', publicRoutes);
  app.get('/sitemap.xml', sitemap);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
