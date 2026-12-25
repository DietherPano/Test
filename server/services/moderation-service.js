import { REPORT_REASONS } from '../../shared/report-reasons.js';
import { HttpError } from '../lib/http-error.js';

const MAX_DETAILS_LENGTH = 280;

/** `onUserBanned(userId)` runs after a ban, so that live connections can be closed. */
export function createModerationService({ reports, projects, users, isAdmin, onUserBanned }) {
  function getProject(id) {
    const project = projects.findById(id);
    if (!project) throw new HttpError(404, 'That project is no longer here.');
    return project;
  }

  function getUser(id) {
    const user = users.findById(id);
    if (!user) throw new HttpError(404, 'That person does not exist.');
    return user;
  }

  return {
    report(user, projectId, { reason, details = '' }) {
      const project = getProject(projectId);
      if (project.userId === user.id) {
        throw new HttpError(400, 'This is your own project. You can remove it instead.');
      }
      if (typeof reason !== 'string' || !Object.hasOwn(REPORT_REASONS, reason)) {
        throw new HttpError(400, 'Choose a reason.');
      }
      if (typeof details !== 'string' || details.trim().length > MAX_DETAILS_LENGTH) {
        throw new HttpError(400, `Details can be at most ${MAX_DETAILS_LENGTH} characters.`);
      }
      reports.create({
        projectId: project.id,
        reporterId: user.id,
        reason,
        details: details.trim(),
      });
    },

    /** How many projects are waiting for a decision. Always 0 for people who cannot decide. */
    countOpen: (user) => (user?.isAdmin ? reports.countReportedProjects() : 0),

    /** Reported projects with their reports, and everyone who is banned. */
    getOverview() {
      const reportsByProject = Map.groupBy(reports.listOpen(), (report) => report.projectId);
      return {
        reportedProjects: projects
          .list(null)
          .filter((project) => reportsByProject.has(project.id))
          .map((project) => ({ ...project, reports: reportsByProject.get(project.id) })),
        bannedUsers: users.listBanned(),
      };
    },

    dismissReports: (projectId) => reports.dismissByProject(getProject(projectId).id),

    /** Signs someone out for good and deletes their projects, likes and reports. */
    ban(userId) {
      const user = getUser(userId);
      if (isAdmin(user)) throw new HttpError(400, 'Admins cannot be banned.');
      users.ban(user.id);
      onUserBanned(user.id);
    },

    /** Lets someone sign in again. What the ban deleted does not come back. */
    unban: (userId) => users.unban(getUser(userId).id),
  };
}
