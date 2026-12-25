import express, { Router } from 'express';
import { MAX_SCREENSHOT_BYTES, SCREENSHOT_TYPE } from '../../shared/screenshots.js';
import { requireUser } from '../middleware/session.js';

const parseImage = express.raw({ type: SCREENSHOT_TYPE, limit: MAX_SCREENSHOT_BYTES });

/** A project's pictures, at /api/projects/:id/screenshots. */
export function createScreenshotRoutes({ screenshotService, limiters, sendHall }) {
  const router = Router();

  router.get('/:id/screenshots/:screenshotId', (req, res) => {
    const image = screenshotService.getImage(req.params.id, req.params.screenshotId);
    // Pictures never change and their IDs are never reused, so browsers can keep them.
    res.set('Cache-Control', 'private, max-age=31536000, immutable');
    res.type(SCREENSHOT_TYPE).send(Buffer.from(image));
  });

  router.post('/:id/screenshots', requireUser, limiters.addScreenshot, parseImage, (req, res) => {
    screenshotService.add(req.user, req.params.id, req.body);
    sendHall(req, res);
  });

  router.put('/:id/screenshots/:screenshotId/main', requireUser, (req, res) => {
    screenshotService.makeMain(req.user, req.params.id, req.params.screenshotId);
    sendHall(req, res);
  });

  router.delete('/:id/screenshots/:screenshotId', requireUser, (req, res) => {
    screenshotService.remove(req.user, req.params.id, req.params.screenshotId);
    sendHall(req, res);
  });

  return router;
}
