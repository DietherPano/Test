// Development entry point: Vite compiles the browser code on request and reloads on changes.
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { start } from './start.js';

const vite = await createViteServer({
  configFile: path.join(import.meta.dirname, '..', 'vite.config.js'),
  server: { middlewareMode: true },
});

function serveClient(req, res, next) {
  // Vite's reload code uses inline scripts, which the production policy rightly blocks.
  res.removeHeader('Content-Security-Policy');
  vite.middlewares(req, res, next);
}

start({ serveClient });
