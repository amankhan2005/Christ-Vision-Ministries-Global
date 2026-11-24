import { AdminUser, DUMMY_HASH } from '../models/AdminUser.js';
import { signToken } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';
import bcrypt from 'bcrypt';

const GENERIC = 'Invalid email or password';

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await AdminUser.findOne({ email }).select('+passwordHash +tokenVersion +failedLoginCount +lockedUntil');
  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH); // equalise timing
    throw ApiError.unauthorized(GENERIC);
  }
  if (user.isLocked()) throw new ApiError(423, 'This account is temporarily locked after repeated failed sign-ins. Try again in 15 minutes.');
  if (!(await user.verifyPassword(password))) {
    await user.registerFailedLogin();
    throw ApiError.unauthorized(GENERIC);
  }
  if (!user.active) throw ApiError.forbidden('This account has been deactivated');
  user.failedLoginCount = 0;
  user.lockedUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save();
  res.json({ token: signToken(user), user });
}

export async function me(req, res) {
  res.json({ user: req.user });
}

/** Invalidates every token issued to this user (all devices). */
export async function logout(req, res) {
  await AdminUser.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  res.status(204).end();
}

export async function changePassword(req, res) {
  const user = await AdminUser.findById(req.user._id).select('+passwordHash +tokenVersion');
  if (!(await user.verifyPassword(req.body.currentPassword))) throw ApiError.badRequest('Current password is incorrect');
  await user.setPassword(req.body.newPassword);
  await user.save();
  res.json({ token: signToken(user), user });
}
