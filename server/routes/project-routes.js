import express, { Router } from 'express';
import { requireUser } from '../middleware/session.js';

export function createProjectRoutes({
  projectService,
  commentService,
  moderationService,
  limiters,
  sendHall,
}) {
  const router = Router();

  const parseBody = express.json({ limit: '10kb' });

  router.get('/', sendHall);

  router.post('/', requireUser, limiters.addProject, parseBody, async (req, res) => {
    await projectService.add(req.user, req.body ?? {});
    sendHall(req, res);
  });

  router.delete('/:id', requireUser, (req, res) => {
    projectService.remove(req.user, req.params.id);
    sendHall(req, res);
  });

  router.put('/:id/room', requireUser, parseBody, (req, res) => {
    projectService.move(req.user, req.params.id, req.body ?? {});
    sendHall(req, res);
  });

  router.post('/:id/reports', requireUser, limiters.report, parseBody, (req, res) => {
    moderationService.reportProject(req.user, req.params.id, req.body ?? {});
    sendHall(req, res);
  });

  router.get('/:id/comments', (req, res) => {
    const list = commentService.list(req.user, req.params.id, req.query.limit);
    res.set('Cache-Control', 'no-store').json(list);
  });

  router.post('/:id/comments', requireUser, limiters.addComment, parseBody, (req, res) => {
    commentService.add(req.user, req.params.id, req.body ?? {});
    sendHall(req, res);
  });

  router.put('/:id/visit', requireUser, (req, res) => {
    projectService.visit(req.user, req.params.id);
    sendHall(req, res);
  });

  router.put('/:id/like', requireUser, (req, res) => {
    projectService.like(req.user, req.params.id);
    sendHall(req, res);
  });

  router.delete('/:id/like', requireUser, (req, res) => {
    projectService.unlike(req.user, req.params.id);
    sendHall(req, res);
  });

  return router;
}
