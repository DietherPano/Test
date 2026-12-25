import { Router } from 'express';
import { parseCookies } from '../lib/cookies.js';
import { HttpError } from '../lib/http-error.js';
import { toReturnPath } from '../lib/return-path.js';
import { SESSION_COOKIE } from '../middleware/session.js';
import { SESSION_LIFETIME_MS } from '../services/auth-service.js';

// GitHub's name for a problem, and what to do about it.
const HINTS = {
  incorrect_client_credentials: 'Check GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in .env.',
  redirect_uri_mismatch: 'The callback URL of the OAuth App must match BASE_URL in .env.',
  bad_verification_code: 'The code was old or already used. Sign in again.',
};

const FLOW_COOKIE = 'hall_sign_in';
const FLOW_LIFETIME_MS = 10 * 60 * 1000;

/** Tells whoever runs the server why a sign-in failed. Never logs codes or secrets. */
function logFailure({ status, message, cause }) {
  // GitHub answers 404 when it doesn't know the client ID.
  const reason = status === 404 ? 'incorrect_client_credentials' : cause;
  const hint = Object.hasOwn(HINTS, reason) ? HINTS[reason] : '';
  console.warn(`Sign-in failed: ${message} ${hint}`.trim());
}

export function createAuthRoutes({ authService, limiters, secureCookies }) {
  const router = Router();
  const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: secureCookies };
  const sessionCookie = { ...cookieOptions, path: '/' };
  const flowCookie = { ...cookieOptions, path: '/auth' };

  router.get('/github', limiters.signIn, (req, res) => {
    const { state, verifier, url } = authService.beginSignIn();
    const returnPath = Buffer.from(toReturnPath(req.query.return)).toString('base64url');
    res.cookie(FLOW_COOKIE, `${state}.${verifier}.${returnPath}`, {
      ...flowCookie,
      maxAge: FLOW_LIFETIME_MS,
    });
    res.redirect(url);
  });

  router.get('/github/callback', limiters.signIn, async (req, res) => {
    const flow = parseCookies(req.headers.cookie)[FLOW_COOKIE] ?? '';
    const [expectedState, verifier, encodedPath = ''] = flow.split('.');
    const returnPath = toReturnPath(Buffer.from(encodedPath, 'base64url').toString());
    const { code, state } = req.query;
    res.clearCookie(FLOW_COOKIE, flowCookie);
    try {
      const token = await authService.completeSignIn({ code, state, expectedState, verifier });
      res.cookie(SESSION_COOKIE, token, { ...sessionCookie, maxAge: SESSION_LIFETIME_MS });
      res.redirect(returnPath);
    } catch (error) {
      if (!(error instanceof HttpError)) throw error;
      logFailure(error);
      // The person is on a full page load here, so return them to the hall, not to raw JSON.
      res.redirect(`${returnPath}?sign-in=${error.status === 403 ? 'blocked' : 'failed'}`);
    }
  });

  router.post('/sign-out', (req, res) => {
    authService.signOut(req.sessionToken);
    res.clearCookie(SESSION_COOKIE, sessionCookie);
    res.status(204).end();
  });

  return router;
}
