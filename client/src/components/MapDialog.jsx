import { ROOMS } from '../../../shared/rooms.js';
import { TIERS, tierOf } from '../art/trophies.js';
import { projectName } from '../projects.js';
import { Dialog } from './Dialog.jsx';

function describePeople(count, isHere) {
  if (isHere) return count > 1 ? `You and ${count - 1} more` : 'You are here';
  if (count === 0) return 'Nobody here';
  return `${count} ${count === 1 ? 'person' : 'people'}`;
}

/** One room's stands, laid out like in the hall. */
function RoomPlan({ slots, projects, projectOfTheWeekId, onPickProject }) {
  const bySlot = new Map(projects.map((project) => [project.slot, project]));

  return (
    <div className="room-plan">
      {Array.from({ length: slots }, (_, slot) => {
        const project = bySlot.get(slot);
        if (!project) return <span key={slot} className="free-stand" />;
        const name = projectName(project);
        return (
          <button
            key={slot}
            type="button"
            className={project.id === projectOfTheWeekId ? 'is-of-the-week' : undefined}
            title={name}
            aria-label={`Walk to ${name}, ${TIERS[tierOf(project.likes)].name} trophy`}
            onClick={() => onPickProject(project)}
          >
            <span>{project.repo ?? project.owner}</span>
            <span className="likes">♥ {project.likes}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Every room, its stands and who is there. `peopleByRoom` is a Map. */
export function MapDialog({ hall, room, peopleByRoom, onPickProject, onGoToRoom, onClose }) {
  return (
    <Dialog title="Map" onClose={onClose}>
      <p className="meta">Pick a stand to walk to it, or a room to go there.</p>
      <ul className="map">
        {Object.entries(ROOMS).map(([id, name]) => (
          <li key={id} aria-current={id === room ? 'location' : undefined}>
            <div className="map-room">
              <strong>{name}</strong>
              <span className="meta">{describePeople(peopleByRoom.get(id) ?? 0, id === room)}</span>
              {id !== room && (
                <button
                  type="button"
                  aria-label={`Go to the ${name}`}
                  onClick={() => onGoToRoom(id)}
                >
                  Go
                </button>
              )}
            </div>
            <RoomPlan
              slots={hall.rooms[id] ?? 0}
              projects={hall.projects.filter((project) => project.room === id)}
              projectOfTheWeekId={hall.projectOfTheWeekId}
              onPickProject={onPickProject}
            />
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
