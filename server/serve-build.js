import path from 'node:path';
import express, { Router } from 'express';

/** Serves the built browser code. These addresses all open the same page, which reads them. */
export function serveBuild(directory) {
  const router = Router();
  router.use(express.static(directory));
  router.get(['/people/:login', '/moderation'], (_req, res) => {
    res.sendFile(path.join(directory, 'index.html'));
  });
  return router;
}
