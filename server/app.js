import express from 'express';
import { handleErrors, handleNotFound } from './middleware/errors.js';
import { rejectCrossOriginWrites, setSecurityHeaders } from './middleware/security.js';
import { loadSession } from './middleware/session.js';
import { createAuthRoutes } from './routes/auth-routes.js';
import { createPeopleRoutes } from './routes/people-routes.js';
import { createProjectRoutes } from './routes/project-routes.js';
import { createSessionRoutes } from './routes/session-routes.js';

/** Builds the HTTP app. `serveClient` is the middleware that serves the browser code. */
export function createApp({ services, github, baseUrl, serveClient }) {
  const { authService, projectService, profileService, achievementService } = services;
  const signInUrl = `${baseUrl}/auth/github`;
  const app = express();
  app.disable('x-powered-by');
  app.use(setSecurityHeaders);
  app.use(rejectCrossOriginWrites);
  app.use(['/auth', '/api'], loadSession(authService));
  app.use('/auth', createAuthRoutes({ authService, secureCookies: baseUrl.startsWith('https:') }));
  app.use(
    '/api/session',
    createSessionRoutes({ signInUrl, github, profileService, achievementService }),
  );
  app.use('/api/projects', createProjectRoutes({ projectService }));
  app.use('/api/people', createPeopleRoutes({ profileService }));
  app.use('/api', handleNotFound);
  app.use(serveClient);
  app.use(handleNotFound);
  app.use(handleErrors);
  return app;
}
