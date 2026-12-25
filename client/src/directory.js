import { projectName } from './projects.js';

export const SORT_ORDERS = {
  likes: { label: 'Most liked', compare: (a, b) => b.likes - a.likes || b.id - a.id },
  // Later projects get higher ids.
  newest: { label: 'Newest', compare: (a, b) => b.id - a.id },
  name: {
    label: 'Name',
    compare: (a, b) => projectName(a).localeCompare(projectName(b)),
  },
};

/** An empty `room` or `language` means any. */
export const DEFAULT_FILTERS = { search: '', room: '', language: '', sort: 'likes' };

/** Every language in the hall, in alphabetical order. */
export function listLanguages(projects) {
  const languages = new Set(projects.map((project) => project.language).filter(Boolean));
  return [...languages].sort((a, b) => a.localeCompare(b));
}

function matchesSearch(project, words) {
  const { description, note, language, addedBy } = project;
  const text = [projectName(project), description, note, language, addedBy]
    .filter(Boolean)
    .join('\n')
    .toLowerCase();
  return words.every((word) => text.includes(word));
}

/** The projects to show, in order. A project has to contain every word of the search. */
export function filterProjects(projects, { search, room, language, sort }) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return projects
    .filter((project) => !room || project.room === room)
    .filter((project) => !language || project.language === language)
    .filter((project) => matchesSearch(project, words))
    .sort(SORT_ORDERS[sort].compare);
}
