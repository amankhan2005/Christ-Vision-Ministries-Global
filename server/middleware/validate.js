import { ApiError } from '../utils/ApiError.js';

/**
 * validate({ body, query, params }) — zod schemas. Parsed (coerced, stripped)
 * values replace the originals; query is stored on req.validatedQuery because
 * Express 5 exposes req.query as a read-only getter.
 */
export const validate = (schemas) => (req, _res, next) => {
  const details = [];
  for (const key of ['params', 'query', 'body']) {
    if (!schemas[key]) continue;
    const result = schemas[key].safeParse(req[key] ?? {});
    if (!result.success) {
      for (const i of result.error.issues) details.push({ field: i.path.join('.') || key, message: i.message });
    } else if (key === 'query') req.validatedQuery = result.data;
    else req[key] = result.data;
  }
  if (details.length) return next(ApiError.badRequest('Validation failed', details));
  next();
};
