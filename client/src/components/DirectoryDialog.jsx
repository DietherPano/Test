import { projectName } from '../projects.js';
import { Dialog } from './Dialog.jsx';

export function DirectoryDialog({ projects, onPick, onClose }) {
  const ranked = projects.toSorted((a, b) => b.likes - a.likes);

  return (
    <Dialog title="Directory" onClose={onClose}>
      {ranked.length === 0 && <p>No projects yet. Yours can be the first.</p>}
      <ol className="directory">
        {ranked.map((project) => (
          <li key={project.id}>
            <button type="button" onClick={() => onPick(project.slot)}>
              <span>{projectName(project)}</span>
              <span className="likes">♥ {project.likes}</span>
            </button>
          </li>
        ))}
      </ol>
    </Dialog>
  );
}
