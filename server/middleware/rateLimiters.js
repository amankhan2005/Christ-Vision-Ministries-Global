import { rateLimit } from 'express-rate-limit';

const json = (message) => ({ error: { message } });
// Limits are per client IP. A whole congregation on church Wi-Fi shares one IP, so the
// defaults are generous; bots are additionally stopped by the honeypot/timing check.
const num = (name, fallback) => {
  const n = parseInt(process.env[name], 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};
const skip = () => process.env.NODE_ENV === 'test' && process.env.ENABLE_RATE_LIMIT_IN_TESTS !== 'true';

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: num('API_RATE_LIMIT_PER_15MIN', 3000), standardHeaders: 'draft-8', legacyHeaders: false, skip,
  message: json('Too many requests. Please slow down.'),
});

/** Public form submissions (prayer, contact, registrations). */
export const formLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, limit: num('FORM_RATE_LIMIT_PER_HOUR', 30), standardHeaders: 'draft-8', legacyHeaders: false, skip,
  message: json('Too many submissions from this network. Please try again later.'),
});

export const donationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, skip,
  message: json('Too many donation attempts. Please try again shortly.'),
});

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, skip,
  skipSuccessfulRequests: true,
  message: json('Too many login attempts. Please try again in 15 minutes.'),
});
