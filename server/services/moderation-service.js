import { REPORT_REASONS } from '../../shared/report-reasons.js';
import { HttpError } from '../lib/http-error.js';

const MAX_DETAILS_LENGTH = 280;

function validateReport({ reason, details = '' }) {
  if (typeof reason !== 'string' || !Object.hasOwn(REPORT_REASONS, reason)) {
    throw new HttpError(400, 'Choose a reason.');
  }
  if (typeof details !== 'string' || details.trim().length > MAX_DETAILS_LENGTH) {
    throw new HttpError(400, `Details can be at most ${MAX_DETAILS_LENGTH} characters.`);
  }
  return { reason, details: details.trim() };
}

/** Adds each item's reports to it, and leaves out items that have none. */
function attachReports(items, reports) {
  const reportsByItem = Map.groupBy(reports, (report) => report.itemId);
  return items
    .filter((item) => reportsByItem.has(item.id))
    .map((item) => ({ ...item, reports: reportsByItem.get(item.id) }));
}

/** `onUserBanned(userId)` runs after a ban, so that live connections can be closed. */
export function createModerationService({
  projectReports,
  commentReports,
  projects,
  comments,
  users,
  isAdmin,
  onUserBanned,
}) {
  function find(repository, id, message) {
    const item = repository.findById(id);
    if (!item) throw new HttpError(404, message);
    return item;
  }
  const getProject = (id) => find(projects, id, 'That project is no longer here.');
  const getComment = (id) => find(comments, id, 'That comment is no longer here.');
  const getUser = (id) => find(users, id, 'That person does not exist.');

  function report(user, item, reports, input) {
    if (item.userId === user.id) {
      throw new HttpError(400, 'This is your own. You can remove it instead.');
    }
    reports.create({ itemId: item.id, reporterId: user.id, ...validateReport(input) });
  }

  return {
    reportProject: (user, id, input) => report(user, getProject(id), projectReports, input),
    reportComment: (user, id, input) => report(user, getComment(id), commentReports, input),

    /** How many things are waiting for a decision. Always 0 for people who cannot decide. */
    countOpen: (user) =>
      user?.isAdmin ? projectReports.countItems() + commentReports.countItems() : 0,

    /** Everything reported, with its reports, and everyone who is banned. */
    getOverview: () => ({
      reportedProjects: attachReports(projects.list(null), projectReports.listOpen()),
      reportedComments: attachReports(comments.listReported(), commentReports.listOpen()),
      bannedUsers: users.listBanned(),
    }),

    dismissProjectReports: (id) => projectReports.dismissByItem(getProject(id).id),
    dismissCommentReports: (id) => commentReports.dismissByItem(getComment(id).id),

    /** Signs someone out for good and deletes everything they added. */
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
