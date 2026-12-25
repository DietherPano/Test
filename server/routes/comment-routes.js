import express, { Router } from 'express';
import { requireUser } from '../middleware/session.js';

/** Actions on one comment. Listing and adding are under the project, in project-routes.js. */
export function createCommentRoutes({ commentService, moderationService, limiters, sendHall }) {
  const router = Router();
  router.use(requireUser);

  router.delete('/:id', (req, res) => {
    commentService.remove(req.user, req.params.id);
    sendHall(req, res);
  });

  router.post('/:id/reports', limiters.report, express.json({ limit: '10kb' }), (req, res) => {
    moderationService.reportComment(req.user, req.params.id, req.body ?? {});
    sendHall(req, res);
  });

  return router;
}
