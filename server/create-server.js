import { createServer as createHttpServer } from 'node:http';
import { createApp } from './app.js';
import { attachLiveServer } from './live/live-server.js';
import { createAchievementRepository } from './repositories/achievement-repository.js';
import { createProjectRepository } from './repositories/project-repository.js';
import { createSessionRepository } from './repositories/session-repository.js';
import { createUserRepository } from './repositories/user-repository.js';
import { createAchievementService } from './services/achievement-service.js';
import { createAuthService } from './services/auth-service.js';
import { createProfileService } from './services/profile-service.js';
import { createProjectService } from './services/project-service.js';

/** Wires the layers together and returns an HTTP server that is ready to listen. */
export function createServer({ db, github, baseUrl, serveClient }) {
  const users = createUserRepository(db);
  const projects = createProjectRepository(db);
  const authService = createAuthService({
    users,
    sessions: createSessionRepository(db),
    github,
    redirectUri: `${baseUrl}/auth/github/callback`,
  });
  const achievementService = createAchievementService({
    achievements: createAchievementRepository(db),
  });
  const projectService = createProjectService({ projects, achievementService, github });
  const profileService = createProfileService({ users, projects, achievementService });

  const app = createApp({
    services: { authService, projectService, profileService, achievementService },
    github,
    baseUrl,
    serveClient,
  });
  const server = createHttpServer(app);
  const live = attachLiveServer(server, { authService });
  return { server, live };
}
