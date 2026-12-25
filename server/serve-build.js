import { readFileSync } from 'node:fs';
import path from 'node:path';
import express, { Router } from 'express';
import { fillPageHead } from './lib/page-head.js';

/** Serves the built browser code. These addresses all open the same page, which reads them. */
export function serveBuild(directory) {
  const html = readFileSync(path.join(directory, 'index.html'), 'utf8');
  const router = Router();
  router.get(['/', '/add', '/projects/:id', '/people/:login', '/moderation'], (_req, res) => {
    res.set('Cache-Control', 'no-cache').type('html').send(fillPageHead(html, res.locals.page));
  });
  // Built files have a new name whenever they change, so browsers can keep them.
  router.use(
    '/assets',
    express.static(path.join(directory, 'assets'), { immutable: true, maxAge: '1y' }),
  );
  router.use(express.static(directory, { index: false }));
  return router;
}
