import { Dialog } from './Dialog.jsx';
import { ProjectList } from './ProjectList.jsx';

export function DirectoryDialog({ projects, onPick, onClose }) {
  const ranked = projects.toSorted((a, b) => b.likes - a.likes);

  return (
    <Dialog title="Directory" onClose={onClose}>
      {ranked.length === 0 && <p>No projects yet. Yours can be the first.</p>}
      <ProjectList projects={ranked} onPick={onPick} />
    </Dialog>
  );
}
