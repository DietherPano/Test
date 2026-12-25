import { useState, useSyncExternalStore } from 'react';
import { addProject } from '../add-project.js';
import { api } from '../api.js';
import { DEFAULT_FILTERS } from '../directory.js';
import { ADD_PATH, canManage, projectName, projectPath } from '../projects.js';
import { AddProjectDialog } from './AddProjectDialog.jsx';
import { CharacterDialog } from './CharacterDialog.jsx';
import { Comments } from './Comments.jsx';
import { DirectoryDialog } from './DirectoryDialog.jsx';
import { ManageProject } from './ManageProject.jsx';
import { MapDialog } from './MapDialog.jsx';
import { ModerationDialog } from './ModerationDialog.jsx';
import { NotificationsDialog } from './NotificationsDialog.jsx';
import { ProfileDialog } from './ProfileDialog.jsx';
import { ProjectDialog } from './ProjectDialog.jsx';
import { ReportDialog } from './ReportDialog.jsx';
import { SignInDialog } from './SignInDialog.jsx';
import { WelcomeDialog } from './WelcomeDialog.jsx';

const findProject = (hall, id) => hall.projects.find((project) => project.id === id);

/** How to show each type of dialog. Each gets the open dialog's details and the shared props. */
const DIALOGS = {
  project: ({ id }, { hall, user, store, onOpen, onMessage, onClose }) => {
    // Someone with a link to it can be here before the hall has loaded.
    if (Object.keys(hall.rooms).length === 0) return null;
    const project = findProject(hall, id);
    const links = {
      onOpenProfile: (login) => onOpen({ type: 'profile', login }),
      onNeedSignIn: () => onOpen({ type: 'sign-in', returnTo: projectPath(id), projectId: id }),
    };
    return (
      <ProjectDialog
        project={project}
        isOfTheWeek={id === hall.projectOfTheWeekId}
        user={user}
        onToggleLike={store.toggleLike}
        onRemove={store.removeProject}
        onRemoveScreenshot={store.removeScreenshot}
        onMakeMainScreenshot={store.makeMainScreenshot}
        onReport={() => onOpen({ type: 'report-project', id, subject: projectName(project) })}
        onGone={() => {
          onClose();
          onMessage('That project is not in the hall any more.');
        }}
        onClose={onClose}
        {...links}
      >
        {project && canManage(project, user) && <ManageProject project={project} store={store} />}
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
  add: (place, { session, store, closeAndWalkTo, onMessage, onClose }) => {
    if (!session.isLoaded) return null;
    if (!session.user) {
      const { signInUrl } = session;
      return <SignInDialog signInUrl={signInUrl} returnTo={ADD_PATH} onClose={onClose} />;
    }
    return (
      <AddProjectDialog
        room={place.room}
        onSubmit={async (values, pictures) => {
          const added = await addProject(store, values, pictures, place);
          if (added.pictureProblem) {
            onMessage(`Your project is up, but not every picture is. ${added.pictureProblem}`);
          }
          closeAndWalkTo(added.place);
        }}
        onClose={onClose}
      />
    );
  },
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
  map: (_dialog, { hall, room, countPeople, closeAndWalkTo, onGoToRoom, onClose }) => (
    <MapDialog
      hall={hall}
      room={room}
      peopleByRoom={countPeople()}
      onPickProject={closeAndWalkTo}
      onGoToRoom={onGoToRoom}
      onClose={onClose}
    />
  ),
  welcome: (_dialog, { hall, user, onOpen, onStartTour, onClose }) => (
    <WelcomeDialog
      hasProjects={hall.projects.length > 0}
      onTour={onStartTour}
      onSignIn={user ? null : () => onOpen({ type: 'sign-in' })}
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
  'sign-in': ({ returnTo, projectId }, { session, onOpen, onClose }) => (
    <SignInDialog
      signInUrl={session.signInUrl}
      returnTo={returnTo}
      onClose={projectId ? () => onOpen({ type: 'project', id: projectId }) : onClose}
    />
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

  return DIALOGS[dialog.type](dialog, {
    ...props,
    hall,
    session,
    user: session.user,
    filters,
    onChangeFilters: setFilters,
    closeAndWalkTo,
  });
}
