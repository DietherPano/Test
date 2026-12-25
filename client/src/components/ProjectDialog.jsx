import { useEffect } from 'react';
import { ROOMS } from '../../../shared/rooms.js';
import { TIERS, tierOf } from '../art/trophies.js';
import { useAction } from '../hooks/useAction.js';
import { canManage, projectName } from '../projects.js';
import { Dialog } from './Dialog.jsx';
import { ErrorText } from './ErrorText.jsx';
import { Screenshot } from './Screenshot.jsx';

function describe({ likes, language, stars }) {
  const parts = [`${TIERS[tierOf(likes)].name} trophy`];
  if (language) parts.push(language);
  if (stars !== null) parts.push(`${stars.toLocaleString()} GitHub star${stars === 1 ? '' : 's'}`);
  return parts.join(', ');
}

/** `children` go below the project, inside the same window. */
export function ProjectDialog({
  project,
  isOfTheWeek,
  user,
  onToggleLike,
  onRemove,
  onReport,
  onOpenProfile,
  onNeedSignIn,
  onClose,
  children,
}) {
  const { isBusy, error, run } = useAction();
  const isGone = !project;

  // Its owner may remove the project while someone else is reading about it.
  useEffect(() => {
    if (isGone) onClose();
  }, [isGone, onClose]);
  if (isGone) return null;

  function toggleLike() {
    if (user) run(() => onToggleLike(project));
    else onNeedSignIn();
  }

  function remove() {
    if (confirm('Remove this project, its likes and its comments from the hall?')) {
      run(() => onRemove(project.id));
    }
  }

  return (
    <Dialog title={projectName(project)} onClose={onClose}>
      {isOfTheWeek && <p className="of-the-week">Project of the week</p>}
      <p className="meta">{describe(project)}</p>
      <Screenshot project={project} />
      {project.description && <p>{project.description}</p>}
      {project.note && <blockquote>{project.note}</blockquote>}
      <p className="meta">
        Added by{' '}
        <button type="button" className="link" onClick={() => onOpenProfile(project.addedBy)}>
          {project.addedBy}
        </button>
        , {ROOMS[project.room]}
      </p>
      <ErrorText>{error}</ErrorText>
      <div className="actions">
        <button
          type="button"
          className="like"
          aria-pressed={project.isLiked}
          disabled={isBusy}
          onClick={toggleLike}
        >
          {project.isLiked ? '♥ Liked' : '♡ Like'} ({project.likes})
        </button>
        <a className="button primary" href={project.url} target="_blank" rel="noreferrer">
          Open on GitHub
        </a>
        {!project.isMine && (
          <button type="button" onClick={user ? onReport : onNeedSignIn}>
            Report
          </button>
        )}
        {canManage(project, user) && (
          <button type="button" className="quiet" disabled={isBusy} onClick={remove}>
            Remove project
          </button>
        )}
      </div>
      {children}
    </Dialog>
  );
}
