import { useSyncExternalStore } from 'react';
import { api } from '../api.js';
import { AddProjectDialog } from './AddProjectDialog.jsx';
import { CharacterDialog } from './CharacterDialog.jsx';
import { DirectoryDialog } from './DirectoryDialog.jsx';
import { ModerationDialog } from './ModerationDialog.jsx';
import { ProfileDialog } from './ProfileDialog.jsx';
import { ProjectDialog } from './ProjectDialog.jsx';
import { ReportDialog } from './ReportDialog.jsx';
import { SignInDialog } from './SignInDialog.jsx';

const findProject = (hall, id) => hall.projects.find((project) => project.id === id);

/** How to show each type of dialog. Each gets the open dialog's details and the shared props. */
const DIALOGS = {
  project: ({ id }, { hall, user, store, onOpen, onClose }) => (
    <ProjectDialog
      project={findProject(hall, id)}
      user={user}
      onToggleLike={store.toggleLike}
      onRemove={store.removeProject}
      onReport={() => onOpen({ type: 'report', id })}
      onOpenProfile={(login) => onOpen({ type: 'profile', login })}
      onNeedSignIn={() => onOpen({ type: 'sign-in' })}
      onClose={onClose}
    />
  ),
  add: ({ slot }, { store, closeAndWalkTo, onClose }) => (
    <AddProjectDialog
      onSubmit={(values) => store.addProject({ ...values, slot })}
      onAdded={() => closeAndWalkTo(slot)}
      onClose={onClose}
    />
  ),
  report: ({ id }, { hall, store, onClose }) => (
    <ReportDialog
      project={findProject(hall, id)}
      onSubmit={(report) => store.reportProject(id, report)}
      onClose={onClose}
    />
  ),
  profile: ({ login }, { user, look, store, closeAndWalkTo, onOpen, onSignOut, onClose }) => (
    <ProfileDialog
      key={login}
      login={login}
      ownLook={user?.login === login ? look : null}
      onPickSlot={closeAndWalkTo}
      onEditLook={() => onOpen({ type: 'character' })}
      onSignOut={onSignOut}
      onBan={user?.isAdmin ? (userId) => store.moderate(() => api.ban(userId)) : null}
      onClose={onClose}
    />
  ),
  directory: (_dialog, { hall, closeAndWalkTo, onClose }) => (
    <DirectoryDialog projects={hall.projects} onPick={closeAndWalkTo} onClose={onClose} />
  ),
  character: (_dialog, { look, onChangeLook, onClose }) => (
    <CharacterDialog look={look} onChange={onChangeLook} onClose={onClose} />
  ),
  moderation: (_dialog, { store, onClose }) => <ModerationDialog store={store} onClose={onClose} />,
  'sign-in': (_dialog, { signInUrl, onClose }) => (
    <SignInDialog signInUrl={signInUrl} onClose={onClose} />
  ),
};

/** Shows whichever dialog is open. */
export function HallDialogs({ dialog, onWalkToSlot, ...props }) {
  const { hall, session } = useSyncExternalStore(props.store.subscribe, props.store.getState);
  if (!dialog) return null;

  function closeAndWalkTo(slot) {
    props.onClose();
    onWalkToSlot(slot);
  }

  const { user, signInUrl } = session;
  return DIALOGS[dialog.type](dialog, { ...props, hall, user, signInUrl, closeAndWalkTo });
}
