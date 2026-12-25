import {
  COMMENT_PAGE_SIZE,
  MAX_COMMENTS_SHOWN,
  MAX_COMMENT_LENGTH,
} from '../../shared/comments.js';
import { HttpError } from '../lib/http-error.js';

export function createCommentService({ comments, projects, notificationService }) {
  function getProject(id) {
    const project = projects.findById(id);
    if (!project) throw new HttpError(404, 'That project is no longer here.');
    return project;
  }

  /** Authors can remove their own comments, and project owners any comment on their project. */
  function canRemove(user, { userId, projectOwnerId }) {
    return Boolean(user) && (user.isAdmin || user.id === userId || user.id === projectOwnerId);
  }

  return {
    /** The newest comments, as seen by one person. Pass null for someone not signed in. */
    list(user, projectId, requestedLimit = COMMENT_PAGE_SIZE) {
      const project = getProject(projectId);
      const limit = Number(requestedLimit);
      if (!Number.isInteger(limit) || limit < 1 || limit > MAX_COMMENTS_SHOWN) {
        throw new HttpError(400, 'That number of comments is not available.');
      }
      // Ask for one extra to learn whether there are more.
      const rows = comments.listByProject(project.id, limit + 1);
      return {
        hasMore: rows.length > limit,
        comments: rows.slice(0, limit).map(({ userId, ...comment }) => ({
          ...comment,
          isMine: user?.id === userId,
          canRemove: canRemove(user, { userId, projectOwnerId: project.userId }),
        })),
      };
    },

    add(user, projectId, { body }) {
      const project = getProject(projectId);
      const text = typeof body === 'string' ? body.trim() : '';
      if (!text) throw new HttpError(400, 'Write something first.');
      if (text.length > MAX_COMMENT_LENGTH) {
        throw new HttpError(400, `Comments can be at most ${MAX_COMMENT_LENGTH} characters.`);
      }
      const id = comments.create({ projectId: project.id, userId: user.id, body: text });
      notificationService.addComment(project, user, id);
    },

    remove(user, id) {
      const comment = comments.findById(id);
      if (!comment) throw new HttpError(404, 'That comment is no longer here.');
      if (!canRemove(user, comment)) throw new HttpError(403, 'You cannot remove that comment.');
      comments.delete(comment.id);
    },
  };
}
