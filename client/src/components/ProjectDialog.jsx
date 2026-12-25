import { useEffect, useEffectEvent } from 'react';
import { ROOMS } from '../../../shared/rooms.js';
import { TIERS, tierOf } from '../art/trophies.js';
import { useAction } from '../hooks/useAction.js';
import { canManage, projectName, projectPath } from '../projects.js';
import { CopyLinkButton } from './CopyLinkButton.jsx';
import { Dialog } from './Dialog.jsx';
import { ErrorText } from './ErrorText.jsx';
import { Gallery } from './Gallery.jsx';

function describe({ likes, language, stars }) {
  const parts = [`${TIERS[tierOf(likes)].name} trophy`];
  if (language) parts.push(language);
  if (stars !== null) parts.push(`${stars.toLocaleString()} GitHub star${stars === 1 ? '' : 's'}`);
  return parts.join(', ');
}

function AddedBy({ project, onOpenProfile }) {
  return (
    <p className="meta">
      Added by{' '}
      <button type="button" className="link" onClick={() => onOpenProfile(project.addedBy)}>
        {project.addedBy}
      </button>
      , {ROOMS[project.room]}
    </p>
  );
}

function LikeButton({ project, isBusy, onClick }) {
  return (
    <button
      type="button"
      className="like"
      aria-pressed={project.isLiked}
      disabled={isBusy}
      onClick={onClick}
    >
      {project.isLiked ? '♥ Liked' : '♡ Like'} ({project.likes})
    </button>
  );
}

/** `children` go below the project, inside the same window. */
export function ProjectDialog({
  project,
  isOfTheWeek,
  user,
  onToggleLike,
  onRemove,
  onRemoveScreenshot,
  onMakeMainScreenshot,
  onReport,
  onOpenProfile,
  onNeedSignIn,
  onGone,
  onClose,
  children,
}) {
  const { isBusy, error, run } = useAction();
  const isGone = !project;
  const leave = useEffectEvent(onGone);

  // Its owner may remove the project while someone else is reading about it.
  useEffect(() => {
    if (isGone) leave();
  }, [isGone]);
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
      <Gallery
        project={project}
        isBusy={isBusy}
        onRemove={
          canManage(project, user)
            ? (projectId, id) => run(() => onRemoveScreenshot(projectId, id))
            : null
        }
        onMakeMain={
          project.isMine ? (projectId, id) => run(() => onMakeMainScreenshot(projectId, id)) : null
        }
      />
      {project.description && <p>{project.description}</p>}
      {project.note && <blockquote>{project.note}</blockquote>}
      <AddedBy project={project} onOpenProfile={onOpenProfile} />
      <ErrorText>{error}</ErrorText>
      <div className="actions">
        <LikeButton project={project} isBusy={isBusy} onClick={toggleLike} />
        <a className="button primary" href={project.url} target="_blank" rel="noreferrer">
          Open on GitHub
        </a>
        <CopyLinkButton path={projectPath(project.id)} />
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
