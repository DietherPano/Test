import { createServer as createHttpServer } from 'node:http';
import { createApp } from './app.js';
import { attachLiveServer } from './live/live-server.js';
import { createProjectRepository } from './repositories/project-repository.js';
import { createSessionRepository } from './repositories/session-repository.js';
import { createUserRepository } from './repositories/user-repository.js';
import { createAuthService } from './services/auth-service.js';
import { createProjectService } from './services/project-service.js';

/** Wires the layers together and returns an HTTP server that is ready to listen. */
export function createServer({ db, github, baseUrl, serveClient }) {
  const authService = createAuthService({
    users: createUserRepository(db),
    sessions: createSessionRepository(db),
    github,
    redirectUri: `${baseUrl}/auth/github/callback`,
  });
  const projectService = createProjectService({ projects: createProjectRepository(db), github });

  const app = createApp({ authService, projectService, github, baseUrl, serveClient });
  const server = createHttpServer(app);
  const live = attachLiveServer(server, { authService });
  return { server, live };
}
