import { HttpError } from '../lib/http-error.js';

const MAX_SHOWN = 50;

/** Tells people what others did with their projects. */
export function createNotificationService({ notifications }) {
  function notifyOwner(project, actor, commentId) {
    if (project.userId === actor.id) return;
    notifications.create({
      userId: project.userId,
      actorId: actor.id,
      projectId: project.id,
      commentId,
    });
  }

  return {
    addLike: (project, actor) => notifyOwner(project, actor),
    removeLike: (project, actor) => notifications.deleteLike(project.id, actor.id),
    addComment: (project, actor, commentId) => notifyOwner(project, actor, commentId),

    list: (user) => ({ notifications: notifications.listByUser(user.id, MAX_SHOWN) }),
    /** Always 0 for someone who is not signed in. */
    countUnread: (user) => (user ? notifications.countUnread(user.id) : 0),

    /** Marks everything up to the last one the person saw, so later ones stay unread. */
    markRead(user, { lastId }) {
      if (!Number.isSafeInteger(lastId)) throw new HttpError(400, 'Say which one was seen last.');
      notifications.markRead(user.id, lastId);
    },
  };
}
