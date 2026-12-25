// Production entry point: serves the browser code built by `npm run build`.
import { existsSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import { start } from './start.js';

const CLIENT_DIR = path.join(import.meta.dirname, '..', 'dist');

if (!existsSync(path.join(CLIENT_DIR, 'index.html'))) {
  console.error('There is no build yet. Run "npm run build" first, or use "npm run dev".');
  process.exit(1);
}
start({ serveClient: express.static(CLIENT_DIR) });
