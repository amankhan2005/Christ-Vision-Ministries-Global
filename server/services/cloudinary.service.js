import { v2 as cloudinary } from 'cloudinary';
import { getEnv } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Cloudinary storage for admin-uploaded images.
 *
 * Only the network operations (upload / destroy) go through `impl`, which tests
 * can replace. Delivery URLs are built locally by the SDK from the cloud name.
 */
let configured = false;
let impl;

function ensureConfigured() {
  const env = getEnv();
  if (!env.cloudinaryEnabled) throw ApiError.unavailable('Image uploads are not configured yet (Cloudinary credentials missing).');
  if (!configured) {
    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true,
      urlAnalytics: false,
    });
    configured = true;
  }
}

const sdkImpl = {
  upload(buffer, options) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(options, (err, result) => (err ? reject(err) : resolve(result)));
      stream.end(buffer);
    });
  },
  destroy(publicId) {
    return cloudinary.uploader.destroy(publicId, { resource_type: 'image', invalidate: true });
  },
};

/** Test hook: replace the network layer ({ upload, destroy }). Pass undefined to restore the SDK. */
export function setCloudinaryImpl(next) {
  impl = next;
}

export async function uploadImageBuffer(buffer, { publicId }) {
  ensureConfigured();
  const env = getEnv();
  try {
    return await (impl || sdkImpl).upload(buffer, {
      resource_type: 'image',
      folder: env.CLOUDINARY_FOLDER,
      public_id: publicId,
      overwrite: false,
      unique_filename: false,
      use_filename: false,
    });
  } catch (err) {
    console.error('[cloudinary] upload failed:', err.message);
    throw new ApiError(502, 'The image could not be uploaded to storage. Please try again.');
  }
}

export async function destroyImage(publicId) {
  ensureConfigured();
  try {
    const res = await (impl || sdkImpl).destroy(publicId);
    return res?.result === 'ok' || res?.result === 'not found';
  } catch (err) {
    console.error('[cloudinary] delete failed:', err.message);
    throw new ApiError(502, 'The image could not be removed from storage. Please try again.');
  }
}

/**
 * Responsive delivery URL: Cloudinary resizes on the fly and serves AVIF/WebP
 * (f_auto) at an automatically chosen quality (q_auto).
 */
export function deliveryUrl(publicId, { width, version } = {}) {
  ensureConfigured();
  return cloudinary.url(publicId, {
    version,
    transformation: [{ crop: 'limit', ...(width ? { width } : {}), fetch_format: 'auto', quality: 'auto' }],
  });
}
