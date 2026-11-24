import mongoose from 'mongoose';
import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

export const notFound = (req, _res, next) => next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  let status = err.status || err.statusCode || 500;
  let message = err.expose || status < 500 ? err.message : 'Something went wrong. Please try again later.';
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err?.code === 11000) {
    status = 409;
    message = `A record with this ${Object.keys(err.keyValue || {}).join(', ') || 'value'} already exists`;
  } else if (err instanceof multer.MulterError) {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : err.message;
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body';
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    message = 'Request body too large';
  }

  if (status >= 500) {
    // Expected service errors (e.g. 503 not configured, 502 upstream) get one line; unexpected ones get a stack.
    if (err instanceof ApiError) console.warn(`[error] ${req.method} ${req.originalUrl} → ${status}: ${err.message}`);
    else console.error(`[error] ${req.method} ${req.originalUrl}`, err);
  }
  const body = { error: { message } };
  if (details) body.error.details = details;
  res.status(status).json(body);
}
