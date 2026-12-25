import { findFreeSlot } from './projects.js';

const CONFLICT = 409;

/** Adds pictures to the project that was just put in this place. */
async function uploadPictures(store, { room, slot }, pictures) {
  if (pictures.length === 0) return;
  const { projects } = store.getState().hall;
  const { id } = projects.find((project) => project.room === room && project.slot === slot);
  await store.addScreenshots(id, pictures);
}

/** Puts a project on a free stand: the preferred `{ room, slot }` if possible. Returns where. */
async function claimStand(store, values, preferred) {
  const { room } = values;
  const preferredSlot = preferred.room === room ? preferred.slot : null;
  const place = { room, slot: findFreeSlot(store.getState().hall, room, preferredSlot) };
  await store.addProject({ ...values, ...place });
  return place;
}

/**
 * Adds a project and its pictures. Returns its `place`, and in `pictureProblem` why not every
 * picture is there, or null.
 */
export async function addProject(store, values, pictures, preferred) {
  let place;
  try {
    place = await claimStand(store, values, preferred);
  } catch (error) {
    if (error.status !== CONFLICT) throw error;
    // Someone may have taken the stand in the meantime. Look again and take the next one.
    await store.refreshHall();
    place = await claimStand(store, values, preferred);
  }
  try {
    await uploadPictures(store, place, pictures);
    return { place, pictureProblem: null };
  } catch (error) {
    return { place, pictureProblem: error.message };
  }
}
