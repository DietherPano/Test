import { Router } from 'express';
import { parseCookies } from '../lib/cookies.js';
import { HttpError } from '../lib/http-error.js';
import { SESSION_COOKIE } from '../middleware/session.js';
import { SESSION_LIFETIME_MS } from '../services/auth-service.js';

const FLOW_COOKIE = 'hall_sign_in';
const FLOW_LIFETIME_MS = 10 * 60 * 1000;

export function createAuthRoutes({ authService, limiters, secureCookies }) {
  const router = Router();
  const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: secureCookies };
  const sessionCookie = { ...cookieOptions, path: '/' };
  const flowCookie = { ...cookieOptions, path: '/auth' };

  router.get('/github', limiters.signIn, (_req, res) => {
    const { state, verifier, url } = authService.beginSignIn();
    res.cookie(FLOW_COOKIE, `${state}.${verifier}`, { ...flowCookie, maxAge: FLOW_LIFETIME_MS });
    res.redirect(url);
  });

  router.get('/github/callback', limiters.signIn, async (req, res) => {
    const flow = parseCookies(req.headers.cookie)[FLOW_COOKIE] ?? '';
    const [expectedState, verifier] = flow.split('.');
    const { code, state } = req.query;
    res.clearCookie(FLOW_COOKIE, flowCookie);
    try {
      const token = await authService.completeSignIn({ code, state, expectedState, verifier });
      res.cookie(SESSION_COOKIE, token, { ...sessionCookie, maxAge: SESSION_LIFETIME_MS });
      res.redirect('/');
    } catch (error) {
      if (!(error instanceof HttpError)) throw error;
      // The person is on a full page load here, so return them to the hall, not to raw JSON.
      res.redirect(`/?sign-in=${error.status === 403 ? 'blocked' : 'failed'}`);
    }
  });

  router.post('/sign-out', (req, res) => {
    authService.signOut(req.sessionToken);
    res.clearCookie(SESSION_COOKIE, sessionCookie);
    res.status(204).end();
  });

  return router;
}
