import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import { can } from '../config/roles.js';
import { AdminUser } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';

const ISSUER = 'cvm-api';
const AUDIENCE = 'cvm-admin';

export function signToken(user) {
  const env = getEnv();
  return jwt.sign({ sub: user.id, role: user.role, tv: user.tokenVersion || 0 }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
    issuer: ISSUER,
    audience: AUDIENCE,
    algorithm: 'HS256',
  });
}

/**
 * Bearer-token auth. The admin dashboard (Netlify) and API (Render) live on
 * different sites, so a header token avoids third-party-cookie problems. The
 * user is re-loaded on each request so deactivation, role changes, logout and
 * password changes take effect immediately.
 */
export async function requireAuth(req, _res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return next(ApiError.unauthorized());
  let payload;
  try {
    payload = jwt.verify(token, getEnv().JWT_SECRET, { issuer: ISSUER, audience: AUDIENCE, algorithms: ['HS256'] });
  } catch {
    return next(ApiError.unauthorized('Your session has expired. Please sign in again.'));
  }
  const user = await AdminUser.findById(payload.sub).select('+tokenVersion');
  if (!user || !user.active || (user.tokenVersion || 0) !== payload.tv) {
    return next(ApiError.unauthorized('Your session is no longer valid. Please sign in again.'));
  }
  req.user = user;
  next();
}

export const requirePermission = (permission) => (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!can(req.user.role, permission)) return next(ApiError.forbidden());
  next();
};
