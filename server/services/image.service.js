import crypto from 'node:crypto';
import path from 'node:path';
import sharp from 'sharp';
import { ApiError } from '../utils/ApiError.js';
import { deliveryUrl, destroyImage, uploadImageBuffer } from './cloudinary.service.js';

/**
 * Admin image pipeline:
 *  1. sharp decodes the file — a renamed non-image is rejected before upload.
 *  2. It is auto-rotated, capped at 2400px wide and re-encoded as high-quality
 *     WebP, which strips EXIF/GPS metadata (privacy) and shrinks the master.
 *  3. The master is uploaded to Cloudinary; responsive variants are served by
 *     Cloudinary transformations (no extra files stored).
 */
const MAX_WIDTH = 2400;
const VARIANT_WIDTHS = [480, 960, 1600];
const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp', 'avif', 'heif', 'gif']);
const PIXEL_LIMIT = 60_000_000;

export async function normaliseImage(buffer) {
  let meta;
  try {
    meta = await sharp(buffer, { limitInputPixels: PIXEL_LIMIT }).metadata();
  } catch {
    throw ApiError.badRequest('The uploaded file is not a valid image');
  }
  if (!ALLOWED_FORMATS.has(meta.format)) throw ApiError.badRequest(`Unsupported image format: ${meta.format}`);
  try {
    return await sharp(buffer, { limitInputPixels: PIXEL_LIMIT })
      .rotate()
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: 90 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw ApiError.badRequest('The uploaded image could not be processed');
  }
}

export async function processImage(buffer, originalName = 'image') {
  const { data, info } = await normaliseImage(buffer);
  const now = new Date();
  const stem = path.parse(originalName).name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'image';
  const publicId = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${stem}-${crypto.randomBytes(6).toString('hex')}`;

  const result = await uploadImageBuffer(data, { publicId });
  const width = result.width || info.width;
  const height = result.height || info.height;
  const widths = [...new Set([...VARIANT_WIDTHS.filter((w) => w < width), width])];
  return {
    provider: 'cloudinary',
    publicId: result.public_id,
    version: result.version,
    url: deliveryUrl(result.public_id, { version: result.version }),
    width,
    height,
    bytes: result.bytes || data.length,
    format: result.format || 'webp',
    variants: widths.map((w) => ({ width: w, url: deliveryUrl(result.public_id, { width: w, version: result.version }) })),
  };
}

export const deleteStoredImage = (publicId) => destroyImage(publicId);
