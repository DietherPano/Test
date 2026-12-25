import { useSyncExternalStore } from 'react';
import { AddProjectDialog } from './AddProjectDialog.jsx';
import { CharacterDialog } from './CharacterDialog.jsx';
import { DirectoryDialog } from './DirectoryDialog.jsx';
import { ProjectDialog } from './ProjectDialog.jsx';
import { SignInDialog } from './SignInDialog.jsx';

/** Shows whichever dialog is open. */
export function HallDialogs({ dialog, store, look, onChangeLook, onOpen, onClose, onWalkToSlot }) {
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
    case 'character':
      return <CharacterDialog look={look} onChange={onChangeLook} onClose={onClose} />;
    case 'sign-in':
      return <SignInDialog signInUrl={session.signInUrl} onClose={onClose} />;
    default:
      return null;
  }
}
