import path from 'node:path';
import { createServer as createViteServer } from 'vite';

/** Middleware that compiles the browser code on request and reloads it on changes. */
export async function createViteClient() {
  const vite = await createViteServer({
    configFile: path.join(import.meta.dirname, '..', 'vite.config.js'),
    // The default writes a temporary file, which makes `node --watch` restart forever.
    configLoader: 'native',
    server: { middlewareMode: true },
  });

  return (req, res, next) => {
    // Vite's reload code uses inline scripts, which the production policy rightly blocks.
    res.removeHeader('Content-Security-Policy');
    vite.middlewares(req, res, next);
  };
}
