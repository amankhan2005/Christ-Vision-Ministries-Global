import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { ROLES } from '../config/roles.js';

const BCRYPT_ROUNDS = 12;
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'editor', required: true },
    active: { type: Boolean, default: true },
    /** Incremented on logout / password change to invalidate existing JWTs. */
    tokenVersion: { type: Number, default: 0, select: false },
    failedLoginCount: { type: Number, default: 0, select: false },
    lockedUntil: { type: Date, select: false },
    lastLoginAt: Date,
    passwordChangedAt: Date,
  },
  { timestamps: true },
);

schema.methods.setPassword = async function setPassword(plain) {
  this.passwordHash = await bcrypt.hash(plain, BCRYPT_ROUNDS);
  this.passwordChangedAt = new Date();
  this.tokenVersion = (this.tokenVersion || 0) + 1;
};

schema.methods.verifyPassword = function verifyPassword(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

schema.methods.isLocked = function isLocked() {
  return Boolean(this.lockedUntil && this.lockedUntil > new Date());
};

schema.methods.registerFailedLogin = async function registerFailedLogin() {
  this.failedLoginCount = (this.failedLoginCount || 0) + 1;
  if (this.failedLoginCount >= MAX_FAILED) {
    this.lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
    this.failedLoginCount = 0;
  }
  await this.save();
};

schema.set('toJSON', {
  versionKey: false,
  transform: (_d, r) => {
    delete r.passwordHash;
    delete r.tokenVersion;
    delete r.failedLoginCount;
    delete r.lockedUntil;
    return r;
  },
});

/** A constant hash used to equalise timing when the email does not exist. */
export const DUMMY_HASH = bcrypt.hashSync('timing-equaliser-not-a-password', BCRYPT_ROUNDS);

export const AdminUser = mongoose.model('AdminUser', schema);
