import { Router } from 'express';

/** Tells the page who is signed in, and where to sign in if sign-in is set up. */
export function createSessionRoutes({ signInUrl, github }) {
  const router = Router();

  router.get('/', (req, res) => {
    res.set('Cache-Control', 'no-store').json({
      user: req.user && { login: req.user.login },
      signInUrl: github.isConfigured ? signInUrl : null,
    });
  });

  return router;
}
