/**
 * Honeypot: public forms include a hidden "website" field that people never
 * fill in. Bots that do are answered with a normal-looking 202 and nothing is
 * stored or emailed. Also rejects submissions sent faster than a human could
 * type when the client supplies `formStartedAt` (ms epoch).
 */
export function honeypot(req, res, next) {
  const b = req.body || {};
  const tooFast = b.formStartedAt && Date.now() - Number(b.formStartedAt) < 2000;
  if ((typeof b.website === 'string' && b.website.trim() !== '') || tooFast) {
    return res.status(202).json({ ok: true });
  }
  delete b.website;
  delete b.formStartedAt;
  next();
}
