import express, { Router } from 'express';
import { requireUser } from '../middleware/session.js';

/** Every route answers with the whole hall, so the page always has one fresh state to draw. */
export function createProjectRoutes({ projectService }) {
  const router = Router();

  function sendHall(req, res) {
    res.set('Cache-Control', 'no-store').json(projectService.getHall(req.user));
  }

  router.get('/', sendHall);

  router.post('/', requireUser, express.json({ limit: '10kb' }), async (req, res) => {
    await projectService.add(req.user, req.body ?? {});
    sendHall(req, res);
  });

  router.delete('/:id', requireUser, (req, res) => {
    projectService.remove(req.user, req.params.id);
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
