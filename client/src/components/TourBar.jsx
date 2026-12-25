import { ROOMS } from '../../../shared/rooms.js';
import { projectName } from '../projects.js';

/** Controls for the tour, in place of the usual buttons. */
export function TourBar({ stop, onMove, onOpen, onEnd }) {
  const { project, index, count } = stop;
  const isLast = index === count - 1;

  return (
    <section className="tour-bar" aria-label="Tour">
      <p role="status">
        <span className="meta">
          Stop {index + 1} of {count}, {ROOMS[project.room]}
        </span>
        <strong>{projectName(project)}</strong>
        {project.description && <span className="description">{project.description}</span>}
      </p>
      <div className="actions">
        <button type="button" disabled={index === 0} onClick={() => onMove(-1)}>
          Previous
        </button>
        <button type="button" onClick={() => onOpen(project.id)}>
          Look closer
        </button>
        <button type="button" className="primary" onClick={() => (isLast ? onEnd() : onMove(1))}>
          {isLast ? 'Finish' : 'Next'}
        </button>
      </div>
      <button type="button" className="close" aria-label="End tour" onClick={onEnd}>
        ×
      </button>
    </section>
  );
}
