import { projectName } from '../projects.js';

/** A list of projects. Picking one passes its pedestal to `onPick`. */
export function ProjectList({ projects, onPick }) {
  return (
    <ol className="project-list">
      {projects.map((project) => (
        <li key={project.id}>
          <button type="button" onClick={() => onPick(project.slot)}>
            <span>
              {projectName(project)}
              {project.language && <span className="meta language">{project.language}</span>}
            </span>
            <span className="likes">♥ {project.likes}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
