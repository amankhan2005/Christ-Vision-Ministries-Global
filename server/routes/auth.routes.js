import { Router } from 'express';
import * as auth from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { changePasswordSchema, loginSchema } from '../utils/schemas.js';

const r = Router();
r.post('/login', loginLimiter, validate({ body: loginSchema }), auth.login);
r.get('/me', requireAuth, auth.me);
r.post('/logout', requireAuth, auth.logout);
r.post('/change-password', requireAuth, validate({ body: changePasswordSchema }), auth.changePassword);
export default r;
