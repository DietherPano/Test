import { useState, useSyncExternalStore } from 'react';
import { api } from '../api.js';
import { DEFAULT_FILTERS } from '../directory.js';
import { canManage, findFreeSlot, projectName } from '../projects.js';
import { AddProjectDialog } from './AddProjectDialog.jsx';
import { CharacterDialog } from './CharacterDialog.jsx';
import { Comments } from './Comments.jsx';
import { DirectoryDialog } from './DirectoryDialog.jsx';
import { ManageProject } from './ManageProject.jsx';
import { ModerationDialog } from './ModerationDialog.jsx';
import { NotificationsDialog } from './NotificationsDialog.jsx';
import { ProfileDialog } from './ProfileDialog.jsx';
import { ProjectDialog } from './ProjectDialog.jsx';
import { ReportDialog } from './ReportDialog.jsx';
import { SignInDialog } from './SignInDialog.jsx';

const findProject = (hall, id) => hall.projects.find((project) => project.id === id);

/** How to show each type of dialog. Each gets the open dialog's details and the shared props. */
const DIALOGS = {
  project: ({ id }, { hall, user, store, onOpen, onClose }) => {
    const project = findProject(hall, id);
    const links = {
      onOpenProfile: (login) => onOpen({ type: 'profile', login }),
      onNeedSignIn: () => onOpen({ type: 'sign-in' }),
    };
    return (
      <ProjectDialog
        project={project}
        isOfTheWeek={id === hall.projectOfTheWeekId}
        user={user}
        onToggleLike={store.toggleLike}
        onRemove={store.removeProject}
        onReport={() => onOpen({ type: 'report-project', id, subject: projectName(project) })}
        onClose={onClose}
        {...links}
      >
        {project && canManage(project, user) && (
          <ManageProject
            project={project}
            onMove={store.moveProject}
            onSaveScreenshot={store.saveScreenshot}
            onRemoveScreenshot={store.removeScreenshot}
          />
        )}
        <Comments
          project={project}
          user={user}
          onAdd={store.addComment}
          onRemove={store.removeComment}
          onReport={(comment) =>
            onOpen({
              type: 'report-comment',
              id: comment.id,
              subject: `a comment by ${comment.author}`,
              projectId: id,
            })
          }
          {...links}
        />
      </ProjectDialog>
    );
  },
  add: ({ room, slot }, { hall, store, closeAndWalkTo, onClose }) => (
    <AddProjectDialog
      room={room}
      onSubmit={async (values) => {
        const isHere = values.room === room;
        const place = { room: values.room, slot: isHere ? slot : findFreeSlot(hall, values.room) };
        await store.addProject({ ...values, ...place });
        closeAndWalkTo(place);
      }}
      onClose={onClose}
    />
  ),
  'report-project': ({ id, subject }, { store, onClose }) => (
    <ReportDialog
      subject={subject}
      onSubmit={(report) => store.reportProject(id, report)}
      onClose={onClose}
    />
  ),
  'report-comment': ({ id, subject, projectId }, { store, onOpen }) => (
    <ReportDialog
      subject={subject}
      onSubmit={(report) => store.reportComment(id, report)}
      onClose={() => onOpen({ type: 'project', id: projectId })}
    />
  ),
  profile: ({ login }, { user, look, store, closeAndWalkTo, onOpen, onSignOut, onClose }) => (
    <ProfileDialog
      key={login}
      login={login}
      ownLook={user?.login === login ? look : null}
      onPickProject={closeAndWalkTo}
      onEditLook={() => onOpen({ type: 'character' })}
      onSignOut={onSignOut}
      onBan={user?.isAdmin ? (userId) => store.moderate(() => api.ban(userId)) : null}
      onClose={onClose}
    />
  ),
  directory: (_dialog, { hall, filters, onChangeFilters, closeAndWalkTo, onClose }) => (
    <DirectoryDialog
      projects={hall.projects}
      filters={filters}
      onChangeFilters={onChangeFilters}
      onPick={closeAndWalkTo}
      onClose={onClose}
    />
  ),
  character: (_dialog, { look, onChangeLook, onClose }) => (
    <CharacterDialog look={look} onChange={onChangeLook} onClose={onClose} />
  ),
  notifications: (_dialog, { store, onOpen, onClose }) => (
    <NotificationsDialog
      store={store}
      onOpenProject={(id) => onOpen({ type: 'project', id })}
      onClose={onClose}
    />
  ),
  moderation: (_dialog, { store, onClose }) => <ModerationDialog store={store} onClose={onClose} />,
  'sign-in': (_dialog, { signInUrl, onClose }) => (
    <SignInDialog signInUrl={signInUrl} onClose={onClose} />
  ),
};

/** Shows whichever dialog is open. */
export function HallDialogs({ dialog, onWalkToSlot, ...props }) {
  const { hall, session } = useSyncExternalStore(props.store.subscribe, props.store.getState);
  // Kept here so the directory remembers them after a visit to one of its results.
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  if (!dialog) return null;

  /** Takes anything with a `room` and a `slot`, such as a project. */
  function closeAndWalkTo(place) {
    props.onClose();
    onWalkToSlot(place);
  }

  const { user, signInUrl } = session;
  return DIALOGS[dialog.type](dialog, {
    ...props,
    hall,
    user,
    signInUrl,
    filters,
    onChangeFilters: setFilters,
    closeAndWalkTo,
  });
}
