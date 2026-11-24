import multer from 'multer';
import { getEnv } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/heic', 'image/heif', 'image/gif']);

/** Memory storage: the buffer is decoded and re-encoded by sharp before anything touches disk. */
export const imageUpload = () =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: getEnv().MAX_UPLOAD_MB * 1024 * 1024, files: 1, fields: 10 },
    fileFilter: (_req, file, cb) => (ALLOWED.has(file.mimetype) ? cb(null, true) : cb(ApiError.badRequest('Only JPEG, PNG, WebP, AVIF, HEIC or GIF images are allowed'))),
  }).single('image');
