import { parseCookies } from '../lib/cookies.js';
import { HttpError } from '../lib/http-error.js';

export const SESSION_COOKIE = 'hall_session';

export const readSessionToken = (req) => parseCookies(req.headers.cookie)[SESSION_COOKIE];

/** Sets req.sessionToken and req.user. req.user is null for people who are not signed in. */
export function loadSession(authService) {
  return (req, _res, next) => {
    req.sessionToken = readSessionToken(req);
    req.user = authService.findUser(req.sessionToken);
    next();
  };
}

export function requireAdmin(req, res, next) {
  requireUser(req, res, () => {
    if (!req.user.isAdmin) throw new HttpError(403, 'Only admins can do that.');
    next();
  });
}

export function requireUser(req, _res, next) {
  if (!req.user) throw new HttpError(401, 'Sign in with GitHub first.');
  next();
}
