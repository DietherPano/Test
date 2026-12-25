import express from 'express';
import { announceChanges } from './middleware/announce-changes.js';
import { handleErrors, handleNotFound } from './middleware/errors.js';
import { describePages } from './middleware/page-details.js';
import { createRateLimiters } from './middleware/rate-limits.js';
import { rejectCrossOriginWrites, setSecurityHeaders } from './middleware/security.js';
import { loadSession } from './middleware/session.js';
import { createAuthRoutes } from './routes/auth-routes.js';
import { createCommentRoutes } from './routes/comment-routes.js';
import { createModerationRoutes } from './routes/moderation-routes.js';
import { createNotificationRoutes } from './routes/notification-routes.js';
import { createPeopleRoutes } from './routes/people-routes.js';
import { createProjectRoutes } from './routes/project-routes.js';
import { createHallSender } from './routes/send-hall.js';
import { createScreenshotRoutes } from './routes/screenshot-routes.js';
import { createSessionRoutes } from './routes/session-routes.js';

/** Builds the HTTP app. `serveClient` is the middleware that serves the browser code. */
export function createApp({
  services,
  github,
  baseUrl,
  serveClient,
  limits,
  trustedProxies,
  onHallChanged,
}) {
  const { authService, profileService, achievementService, moderationService } = services;
  const sendHall = createHallSender(services);
  const limiters = createRateLimiters(limits);
  const signInUrl = `${baseUrl}/auth/github`;
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', trustedProxies);
  app.use(setSecurityHeaders);
  app.use(rejectCrossOriginWrites);
  app.use(['/auth', '/api'], loadSession(authService));
  app.use(
    '/auth',
    createAuthRoutes({ authService, limiters, secureCookies: baseUrl.startsWith('https:') }),
  );
  app.use('/api', limiters.api, announceChanges(onHallChanged));
  app.use(
    '/api/session',
    createSessionRoutes({ signInUrl, github, profileService, achievementService }),
  );
  app.use('/api/projects', createProjectRoutes({ ...services, limiters, sendHall }));
  app.use('/api/projects', createScreenshotRoutes({ ...services, limiters, sendHall }));
  app.use('/api/comments', createCommentRoutes({ ...services, limiters, sendHall }));
  app.use('/api/notifications', createNotificationRoutes({ ...services, sendHall }));
  app.use('/api/people', createPeopleRoutes({ profileService }));
  app.use('/api/moderation', createModerationRoutes({ moderationService }));
  app.use('/api', handleNotFound);
  app.use(describePages({ ...services, baseUrl }));
  app.use(serveClient);
  app.use(handleNotFound);
  app.use(handleErrors);
  return app;
}
