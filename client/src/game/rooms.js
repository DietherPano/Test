import { DEFAULT_ROOM } from '../../../shared/rooms.js';
import { DOORS } from './doors.js';
import { SHOWCASE, createLayout } from './layout.js';

/** Each room's shape and projects, kept in step with what the server says. */
export function createRooms() {
  const rooms = new Map();

  return {
    /**
     * A room's `{ id, layout, projects }`, with projects by pedestal, or null before loading.
     * `projectOfTheWeek` can be from any room, and is null if there is none.
     */
    get: (id) => rooms.get(id) ?? null,

    setHall(hall) {
      const projectOfTheWeek =
        hall.projects.find((project) => project.id === hall.projectOfTheWeekId) ?? null;
      for (const [id, slots] of Object.entries(hall.rooms)) {
        const known = rooms.get(id)?.layout;
        const layout =
          known?.slots === slots
            ? known
            : createLayout(slots, DOORS[id], id === DEFAULT_ROOM ? SHOWCASE : null);
        const projects = hall.projects.filter((project) => project.room === id);
        const projectsBySlot = new Map(projects.map((project) => [project.slot, project]));
        rooms.set(id, { id, layout, projects: projectsBySlot, projectOfTheWeek });
      }
    },
  };
}
