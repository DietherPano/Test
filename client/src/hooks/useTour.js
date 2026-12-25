import { useState } from 'react';
import { planTour } from '../projects.js';

/** A walk past every project, one at a time. `stop` is null when there is no tour. */
export function useTour(game, projects) {
  const [tour, setTour] = useState(null); // { ids, index } or null
  // A project may be removed during the tour.
  const stops = (tour?.ids ?? [])
    .map((id) => projects.find((project) => project.id === id))
    .filter(Boolean);
  const index = Math.min(tour?.index ?? 0, stops.length - 1);

  function goTo(newStops, newIndex) {
    setTour({ ids: newStops.map(({ id }) => id), index: newIndex });
    // Nothing opens on arrival: the visitor decides whether to look closer.
    game.walkToSlot(newStops[newIndex], () => {});
  }

  return {
    stop: stops.length > 0 ? { project: stops[index], index, count: stops.length } : null,
    start: () => goTo(planTour(projects), 0),
    move: (steps) => goTo(stops, index + steps),
    end: () => setTour(null),
  };
}
