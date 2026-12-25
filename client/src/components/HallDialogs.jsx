import { useSyncExternalStore } from 'react';
import { AddProjectDialog } from './AddProjectDialog.jsx';
import { CharacterDialog } from './CharacterDialog.jsx';
import { DirectoryDialog } from './DirectoryDialog.jsx';
import { ProfileDialog } from './ProfileDialog.jsx';
import { ProjectDialog } from './ProjectDialog.jsx';
import { SignInDialog } from './SignInDialog.jsx';

/** Shows whichever dialog is open. */
export function HallDialogs({
  dialog,
  store,
  look,
  onChangeLook,
  onOpen,
  onSignOut,
  onClose,
  onWalkToSlot,
}) {
  const { hall, session } = useSyncExternalStore(store.subscribe, store.getState);

  function closeAndWalkTo(slot) {
    onClose();
    onWalkToSlot(slot);
  }

  switch (dialog?.type) {
    case 'project':
      return (
        <ProjectDialog
          project={hall.projects.find((project) => project.id === dialog.id)}
          isSignedIn={session.user !== null}
          onToggleLike={store.toggleLike}
          onRemove={store.removeProject}
          onOpenProfile={(login) => onOpen({ type: 'profile', login })}
          onNeedSignIn={() => onOpen({ type: 'sign-in' })}
          onClose={onClose}
        />
      );
    case 'add':
      return (
        <AddProjectDialog
          onSubmit={(values) => store.addProject({ ...values, slot: dialog.slot })}
          onAdded={() => closeAndWalkTo(dialog.slot)}
          onClose={onClose}
        />
      );
    case 'directory':
      return <DirectoryDialog projects={hall.projects} onPick={closeAndWalkTo} onClose={onClose} />;
    case 'profile':
      return (
        <ProfileDialog
          key={dialog.login}
          login={dialog.login}
          ownLook={session.user?.login === dialog.login ? look : null}
          onPickSlot={closeAndWalkTo}
          onEditLook={() => onOpen({ type: 'character' })}
          onSignOut={onSignOut}
          onClose={onClose}
        />
      );
    case 'character':
      return <CharacterDialog look={look} onChange={onChangeLook} onClose={onClose} />;
    case 'sign-in':
      return <SignInDialog signInUrl={session.signInUrl} onClose={onClose} />;
    default:
      return null;
  }
}
