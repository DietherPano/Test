import { useModeration } from '../hooks/useModeration.js';
import { Dialog } from './Dialog.jsx';
import { ErrorText } from './ErrorText.jsx';
import { ReportedItem } from './ReportedItem.jsx';
import { Screenshot } from './Screenshot.jsx';

function Overview({ moderation }) {
  const { overview, isBusy, ban, unban } = moderation;
  const { reportedProjects, reportedComments, bannedUsers } = overview;
  const isAllHandled = reportedProjects.length + reportedComments.length === 0;

  return (
    <>
      {isAllHandled && <p>Nothing to review. All reports are handled.</p>}
      <ul className="moderation-list">
        {reportedProjects.map((project) => (
          <ReportedItem
            key={`project-${project.id}`}
            item={project}
            kind="project"
            author={project.addedBy}
            text={project.note}
            isBusy={isBusy}
            onKeep={() => moderation.dismissProjectReports(project.id)}
            onRemove={() => moderation.removeProject(project.id)}
            onBan={() => ban(project.addedById)}
          >
            <Screenshot project={project} />
            {project.screenshotVersion && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => moderation.removeScreenshot(project.id)}
              >
                Remove screenshot
              </button>
            )}
          </ReportedItem>
        ))}
        {reportedComments.map((comment) => (
          <ReportedItem
            key={`comment-${comment.id}`}
            item={comment}
            kind="comment"
            author={comment.author}
            text={comment.body}
            isBusy={isBusy}
            onKeep={() => moderation.dismissCommentReports(comment.id)}
            onRemove={() => moderation.removeComment(comment.id)}
            onBan={() => ban(comment.authorId)}
          />
        ))}
      </ul>
      {bannedUsers.length > 0 && <h3>Banned people</h3>}
      <ul className="banned-list">
        {bannedUsers.map(({ id, login }) => (
          <li key={id}>
            {login}
            <button type="button" disabled={isBusy} onClick={() => unban(id)}>
              Lift ban
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function ModerationDialog({ store, onClose }) {
  const moderation = useModeration(store);
  const { overview, error } = moderation;

  return (
    <Dialog title="Moderation" onClose={onClose}>
      <ErrorText>{error}</ErrorText>
      {overview && <Overview moderation={moderation} />}
      {!overview && !error && <p className="meta">Loading…</p>}
    </Dialog>
  );
}
