import { createServer as createHttpServer } from 'node:http';
import { createApp } from './app.js';
import { attachLiveServer } from './live/live-server.js';
import { createAchievementRepository } from './repositories/achievement-repository.js';
import { DEFAULT_LIMITS } from './middleware/rate-limits.js';
import { createCommentRepository } from './repositories/comment-repository.js';
import { createNotificationRepository } from './repositories/notification-repository.js';
import { createProjectRepository } from './repositories/project-repository.js';
import { createReportRepository } from './repositories/report-repository.js';
import { createScreenshotRepository } from './repositories/screenshot-repository.js';
import { createSessionRepository } from './repositories/session-repository.js';
import { createUserRepository } from './repositories/user-repository.js';
import { createAchievementService } from './services/achievement-service.js';
import { createAuthService } from './services/auth-service.js';
import { createCommentService } from './services/comment-service.js';
import { createModerationService } from './services/moderation-service.js';
import { createNotificationService } from './services/notification-service.js';
import { createProfileService } from './services/profile-service.js';
import { createProjectService } from './services/project-service.js';
import { createScreenshotService } from './services/screenshot-service.js';

/** Wires the layers together and returns an HTTP server that is ready to listen. */
export function createServer({
  db,
  github,
  baseUrl,
  serveClient,
  adminGitHubIds = [],
  trustedProxies = 0,
  limits = DEFAULT_LIMITS,
}) {
  const isAdmin = ({ githubId }) => adminGitHubIds.includes(githubId);
  const users = createUserRepository(db);
  const projects = createProjectRepository(db);
  const comments = createCommentRepository(db);
  const projectReports = createReportRepository(db, { table: 'reports', column: 'project_id' });
  const authService = createAuthService({
    users,
    sessions: createSessionRepository(db),
    github,
    isAdmin,
    redirectUri: `${baseUrl}/auth/github/callback`,
  });
  const achievementService = createAchievementService({
    achievements: createAchievementRepository(db),
  });
  const notificationService = createNotificationService({
    notifications: createNotificationRepository(db),
  });
  const projectService = createProjectService({
    projects,
    achievementService,
    notificationService,
    projectReports,
    github,
  });
  const commentService = createCommentService({ comments, projects, notificationService });
  const screenshotService = createScreenshotService({
    screenshots: createScreenshotRepository(db),
    projects,
    projectReports,
  });
  const profileService = createProfileService({ users, projects, achievementService });
  const moderationService = createModerationService({
    projectReports,
    commentReports: createReportRepository(db, {
      table: 'comment_reports',
      column: 'comment_id',
    }),
    projects,
    comments,
    users,
    isAdmin,
    onUserBanned: (userId) => live.disconnectUser(userId),
  });

  const app = createApp({
    services: {
      authService,
      projectService,
      commentService,
      screenshotService,
      profileService,
      achievementService,
      moderationService,
      notificationService,
    },
    limits,
    trustedProxies,
    github,
    baseUrl,
    serveClient,
    onHallChanged: () => live.announceHallChange(),
  });
  const server = createHttpServer(app);
  const live = attachLiveServer(server, {
    authService,
    trustProxy: app.get('trust proxy fn'),
  });
  return { server, live };
}
