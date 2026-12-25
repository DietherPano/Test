// Development entry point: like production, but the browser code reloads as you edit.
import { start } from './start.js';
import { createViteClient } from './vite-client.js';

start({ serveClient: await createViteClient() });
