import { Router } from 'express';
import { requireAdmin } from '../middleware/session.js';

/** Admins only. Every route answers with the current overview. */
export function createModerationRoutes({ moderationService }) {
  const router = Router();
  router.use(requireAdmin);

  function sendOverview(_req, res) {
    res.set('Cache-Control', 'no-store').json(moderationService.getOverview());
  }

  router.get('/', sendOverview);

  router.delete('/projects/:id/reports', (req, res) => {
    moderationService.dismissProjectReports(req.params.id);
    sendOverview(req, res);
  });

  router.delete('/comments/:id/reports', (req, res) => {
    moderationService.dismissCommentReports(req.params.id);
    sendOverview(req, res);
  });

  router.put('/bans/:userId', (req, res) => {
    moderationService.ban(req.params.userId);
    sendOverview(req, res);
  });

  router.delete('/bans/:userId', (req, res) => {
    moderationService.unban(req.params.userId);
    sendOverview(req, res);
  });

  return router;
}
