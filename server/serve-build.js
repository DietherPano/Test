import path from 'node:path';
import express, { Router } from 'express';

/** Serves the built browser code. Profile links open the same page, which reads the address. */
export function serveBuild(directory) {
  const router = Router();
  router.use(express.static(directory));
  router.get('/people/:login', (_req, res) => {
    res.sendFile(path.join(directory, 'index.html'));
  });
  return router;
}
