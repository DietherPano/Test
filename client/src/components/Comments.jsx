import { MAX_COMMENT_LENGTH } from '../../../shared/comments.js';
import { formatDay } from '../dates.js';
import { useAction } from '../hooks/useAction.js';
import { useComments } from '../hooks/useComments.js';
import { ErrorText } from './ErrorText.jsx';

function CommentForm({ onSubmit }) {
  const { isBusy, error, run } = useAction();

  function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    run(async () => {
      await onSubmit(form.elements.body.value);
      form.reset();
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Write a comment
        <textarea name="body" rows={2} maxLength={MAX_COMMENT_LENGTH} required />
      </label>
      <ErrorText>{error}</ErrorText>
      <div className="actions">
        <button disabled={isBusy}>Post comment</button>
      </div>
    </form>
  );
}

function Comment({ comment, isBusy, onRemove, onReport, onOpenProfile }) {
  const { author, body, createdAt, isMine, canRemove } = comment;

  return (
    <li>
      <div className="comment-header">
        <button type="button" className="link" onClick={() => onOpenProfile(author)}>
          {author}
        </button>
        <span className="meta">{formatDay(createdAt)}</span>
        {!isMine && (
          <button type="button" className="link" onClick={() => onReport(comment)}>
            Report
          </button>
        )}
        {canRemove && (
          <button type="button" className="link" disabled={isBusy} onClick={onRemove}>
            Remove
          </button>
        )}
      </div>
      <p>{body}</p>
    </li>
  );
}

/** A project's guestbook. `user` is null for someone who is not signed in. */
export function Comments({
  project,
  user,
  onAdd,
  onRemove,
  onReport,
  onOpenProfile,
  onNeedSignIn,
}) {
  const { comments, error: loadError, canShowMore, showMore, reload } = useComments(project);
  const { isBusy, error, run } = useAction();

  async function add(body) {
    await onAdd(project.id, body);
    reload();
  }

  function remove(id) {
    if (!confirm('Remove this comment?')) return;
    run(async () => {
      await onRemove(id);
      reload();
    });
  }

  return (
    <section>
      <h3>Comments ({project.commentCount})</h3>
      {user ? (
        <CommentForm onSubmit={add} />
      ) : (
        <button type="button" onClick={onNeedSignIn}>
          Sign in to comment
        </button>
      )}
      <ErrorText>{error || loadError}</ErrorText>
      {!comments && !loadError && <p className="meta">Loading…</p>}
      {comments?.length === 0 && <p className="meta">No comments yet.</p>}
      <ul className="comments">
        {comments?.map((comment) => (
          <Comment
            key={comment.id}
            comment={comment}
            isBusy={isBusy}
            onRemove={() => remove(comment.id)}
            onReport={user ? onReport : onNeedSignIn}
            onOpenProfile={onOpenProfile}
          />
        ))}
      </ul>
      {canShowMore && (
        <button type="button" onClick={showMore}>
          Show older comments
        </button>
      )}
    </section>
  );
}
