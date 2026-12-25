import { HttpError } from '../lib/http-error.js';
import { isSameOrigin } from '../lib/same-origin.js';

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

export function setSecurityHeaders(_req, res, next) {
  res.set({
    'Content-Security-Policy':
      // Pictures that are about to be uploaded are shown from "blob:" addresses.
      "default-src 'self'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
  });
  next();
}

/** Stops other websites from making changes with a visitor's session (CSRF). */
export function rejectCrossOriginWrites(req, _res, next) {
  if (!SAFE_METHODS.includes(req.method) && !isSameOrigin(req)) {
    throw new HttpError(403, 'Requests from other sites are not allowed.');
  }
  next();
}
