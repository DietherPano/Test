/** Every room and its name. The keys are stored in the database, so do not rename them. */
export const ROOMS = {
  main: 'Main hall',
  web: 'Web room',
  games: 'Games room',
  ai: 'AI room',
  mobile: 'Mobile room',
};
export const DEFAULT_ROOM = 'main';

export const isRoom = (value) => typeof value === 'string' && Object.hasOwn(ROOMS, value);
