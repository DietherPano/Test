import { useState } from 'react';
import { projectName, screenshotAddress } from '../projects.js';

/**
 * A project's pictures: a large one, which opens at full size, and small ones to choose from.
 * Shows nothing if it has none. The first one is the main one.
 * Leave out `onRemove` and `onMakeMain` for people who may not do that.
 */
export function Gallery({ project, isBusy, onRemove, onMakeMain }) {
  const [chosenId, setChosenId] = useState(null);
  const { id: projectId, screenshotIds } = project;
  if (screenshotIds.length === 0) return null;
  // The chosen one may have been removed.
  const id = screenshotIds.includes(chosenId) ? chosenId : screenshotIds[0];
  const address = screenshotAddress(projectId, id);
  const position = `${screenshotIds.indexOf(id) + 1} of ${screenshotIds.length}`;

  function remove() {
    if (confirm('Remove this picture?')) onRemove(projectId, id);
  }

  return (
    <section className="gallery">
      <a href={address} target="_blank" rel="noreferrer">
        <img src={address} alt={`Picture ${position} of ${projectName(project)}`} />
      </a>
      {screenshotIds.length > 1 && (
        <div className="thumbnails">
          {screenshotIds.map((other, index) => (
            <button
              key={other}
              type="button"
              aria-label={`Show picture ${index + 1}`}
              aria-pressed={other === id}
              onClick={() => setChosenId(other)}
            >
              <img src={screenshotAddress(projectId, other)} alt="" />
            </button>
          ))}
        </div>
      )}
      <div className="gallery-actions">
        {onMakeMain && id !== screenshotIds[0] && (
          <button type="button" disabled={isBusy} onClick={() => onMakeMain(projectId, id)}>
            Show this one at the stand
          </button>
        )}
        {onRemove && (
          <button type="button" disabled={isBusy} onClick={remove}>
            Remove this picture
          </button>
        )}
      </div>
    </section>
  );
}
