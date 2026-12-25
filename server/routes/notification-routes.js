import express, { Router } from 'express';
import { requireUser } from '../middleware/session.js';

export function createNotificationRoutes({ notificationService, sendHall }) {
  const router = Router();
  router.use(requireUser);

  router.get('/', (req, res) => {
    res.set('Cache-Control', 'no-store').json(notificationService.list(req.user));
  });

  router.put('/read', express.json({ limit: '1kb' }), (req, res) => {
    notificationService.markRead(req.user, req.body ?? {});
    sendHall(req, res);
  });

  return router;
}
