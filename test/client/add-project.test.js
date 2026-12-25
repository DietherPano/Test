import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addProject } from '../../client/src/add-project.js';

const PICTURE = { name: 'a picture' };
const values = { url: 'github.com/ada/new', note: '', room: 'main' };

/** A store whose server already has projects this page may not know about. */
function createFakeStore({ onServer = [], uploadError = null }) {
  const projects = onServer.map((slot, index) => ({ id: index + 1, room: 'main', slot }));
  const hall = () => ({ rooms: { main: 4, web: 4 }, projects: [...projects] });
  let known = { ...hall(), projects: [] };
  const uploads = [];
  return {
    uploads,
    projects,
    getState: () => ({ hall: known }),
    async refreshHall() {
      known = hall();
    },
    async addProject({ room, slot }) {
      if (projects.some((project) => project.room === room && project.slot === slot)) {
        throw Object.assign(new Error('Taken'), { status: 409 });
      }
      projects.push({ id: projects.length + 1, room, slot });
      known = hall();
    },
    async addScreenshots(id, images) {
      if (uploadError) throw new Error(uploadError);
      uploads.push({ id, images });
    },
  };
}

test('a new project gets the stand someone chose', async () => {
  const store = createFakeStore({});
  const added = await addProject(store, values, [PICTURE], { room: 'main', slot: 2 });
  assert.deepEqual(added, { place: { room: 'main', slot: 2 }, pictureProblem: null });
  assert.deepEqual(store.uploads, [{ id: 1, images: [PICTURE] }]);
});

test('it takes the next free stand if someone was faster', async () => {
  const store = createFakeStore({ onServer: [0, 2] });
  const { place } = await addProject(store, values, [PICTURE], { room: 'main', slot: 2 });
  assert.deepEqual(place, { room: 'main', slot: 1 });
  assert.equal(store.uploads[0].id, 3, 'its pictures go to the right project');
});

test('a stand chosen in one room does not count in another', async () => {
  const store = createFakeStore({});
  const web = { ...values, room: 'web' };
  const { place } = await addProject(store, web, [], { room: 'main', slot: 3 });
  assert.deepEqual(place, { room: 'web', slot: 0 });
});

test('other problems are passed on, and failed pictures do not undo the project', async () => {
  const broken = createFakeStore({});
  broken.addProject = async () => {
    throw Object.assign(new Error('Not yours'), { status: 403 });
  };
  await assert.rejects(addProject(broken, values, [], { room: 'main', slot: 0 }), /Not yours/);

  const store = createFakeStore({ uploadError: 'Too big' });
  const added = await addProject(store, values, [PICTURE], { room: 'main', slot: 0 });
  assert.equal(added.pictureProblem, 'Too big');
  assert.equal(store.projects.length, 1);
});
