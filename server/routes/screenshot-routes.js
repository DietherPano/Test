import express, { Router } from 'express';
import { MAX_SCREENSHOT_BYTES, SCREENSHOT_TYPE } from '../../shared/screenshots.js';
import { requireUser } from '../middleware/session.js';

const parseImage = express.raw({ type: SCREENSHOT_TYPE, limit: MAX_SCREENSHOT_BYTES });

/** A project's picture, at /api/projects/:id/screenshot. */
export function createScreenshotRoutes({ screenshotService, limiters, sendHall }) {
  const router = Router();

  router.get('/:id/screenshot', (req, res) => {
    const { version, image } = screenshotService.get(req.params.id);
    const isCurrent = req.query.v === version;
    // An address with the current version never changes its picture, so browsers can keep it.
    res.set('Cache-Control', isCurrent ? 'private, max-age=31536000, immutable' : 'no-store');
    res.type(SCREENSHOT_TYPE).send(Buffer.from(image));
  });

  router.put('/:id/screenshot', requireUser, limiters.saveScreenshot, parseImage, (req, res) => {
    screenshotService.save(req.user, req.params.id, req.body);
    sendHall(req, res);
  });

  router.delete('/:id/screenshot', requireUser, (req, res) => {
    screenshotService.remove(req.user, req.params.id);
    sendHall(req, res);
  });

  return router;
}
