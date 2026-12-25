import express, { Router } from 'express';
import { requireUser } from '../middleware/session.js';

/** The signed-in person: who they are, and what only they can change. */
export function createSessionRoutes({ signInUrl, github, profileService, achievementService }) {
  const router = Router();

  router.get('/', (req, res) => {
    res.set('Cache-Control', 'no-store').json({
      user: req.user && {
        login: req.user.login,
        look: req.user.look,
        isAdmin: req.user.isAdmin,
      },
      signInUrl: github.isConfigured ? signInUrl : null,
    });
  });

  router.put('/look', requireUser, express.json({ limit: '1kb' }), (req, res) => {
    profileService.saveLook(req.user, req.body);
    res.status(204).end();
  });

  router.put('/achievements/:id/seen', requireUser, (req, res) => {
    achievementService.markSeen(req.user.id, req.params.id);
    res.status(204).end();
  });

  return router;
}
