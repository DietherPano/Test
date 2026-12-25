import express from 'express';
import { handleErrors, handleNotFound } from './middleware/errors.js';
import { rejectCrossOriginWrites, setSecurityHeaders } from './middleware/security.js';
import { loadSession } from './middleware/session.js';
import { createAuthRoutes } from './routes/auth-routes.js';
import { createProjectRoutes } from './routes/project-routes.js';
import { createSessionRoutes } from './routes/session-routes.js';

/** Builds the HTTP app. `serveClient` is the middleware that serves the browser code. */
export function createApp({ authService, projectService, github, baseUrl, serveClient }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(setSecurityHeaders);
  app.use(rejectCrossOriginWrites);
  app.use(['/auth', '/api'], loadSession(authService));
  app.use('/auth', createAuthRoutes({ authService, secureCookies: baseUrl.startsWith('https:') }));
  app.use('/api/session', createSessionRoutes({ signInUrl: `${baseUrl}/auth/github`, github }));
  app.use('/api/projects', createProjectRoutes({ projectService }));
  app.use('/api', handleNotFound);
  app.use(serveClient);
  app.use(handleNotFound);
  app.use(handleErrors);
  return app;
}
