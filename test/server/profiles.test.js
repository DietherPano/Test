import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { ACHIEVEMENTS } from '../../shared/achievements.js';
import { ACHIEVEMENT_RULES } from '../../server/services/achievement-service.js';
import { createVisitor, startApp } from '../helpers/start-app.js';

let app;
let ada;
let bob;
beforeEach(async () => {
  app = await startApp();
  ada = createVisitor(app.url);
  await ada.signIn();
  app.fakeGitHub.currentLogin = 'bob';
  bob = createVisitor(app.url);
  await bob.signIn();
});
afterEach(() => app.stop());

async function addProjects(visitor, login, names, firstSlot = 0) {
  let hall;
  for (const [index, name] of names.entries()) {
    const body = { url: `github.com/${login}/${name}`, slot: firstSlot + index };
    hall = (await visitor.send('POST', '/api/projects', { body })).data;
  }
  return hall;
}
const getNew = async (visitor) => (await visitor.send('GET', '/api/projects')).data.newAchievements;

test('every listed achievement can be earned', () => {
  assert.deepEqual(ACHIEVEMENTS.map(({ id }) => id).sort(), Object.keys(ACHIEVEMENT_RULES).sort());
});

test('adding projects earns achievements, shown until marked as seen', async () => {
  assert.deepEqual((await addProjects(ada, 'ada', ['one'])).newAchievements, ['on-display']);
  await ada.send('PUT', '/api/session/achievements/on-display/seen');
  assert.deepEqual(await getNew(ada), []);
  assert.deepEqual((await addProjects(ada, 'ada', ['two', 'three'], 1)).newAchievements, [
    'curator',
  ]);
  await addProjects(bob, 'bob', ['one', 'two', 'three'], 4);
  assert.deepEqual(await getNew(bob), ['on-display', 'curator'], 'in the order earned');
  assert.deepEqual(await getNew(createVisitor(app.url)), []);
});

test('likes from others count, your own do not, and badges are kept', async () => {
  const [{ id }] = (await addProjects(ada, 'ada', ['one'])).projects;
  await ada.send('PUT', `/api/projects/${id}/like`);
  assert.ok(!(await getNew(ada)).includes('first-fan'));
  await bob.send('PUT', `/api/projects/${id}/like`);
  assert.ok((await getNew(ada)).includes('first-fan'));
  await bob.send('DELETE', `/api/projects/${id}/like`);
  assert.ok((await getNew(ada)).includes('first-fan'));
});

test('supporter and grand tour need five projects by other people', async () => {
  const { projects } = await addProjects(ada, 'ada', ['a', 'b', 'c', 'd', 'e']);
  for (const [index, { id }] of projects.entries()) {
    assert.deepEqual(await getNew(bob), [], `after ${index}`);
    await bob.send('PUT', `/api/projects/${id}/like`);
    await bob.send('PUT', `/api/projects/${id}/visit`);
  }
  assert.deepEqual((await getNew(bob)).sort(), ['grand-tour', 'supporter']);
});

test('a profile shows projects, badges and character to anyone', async () => {
  const [{ id }] = (await addProjects(ada, 'ada', ['one'])).projects;
  await bob.send('PUT', `/api/projects/${id}/like`);
  const look = {
    hair: 'red',
    skin: 'honey',
    outfit: 'blue',
    hairstyle: 'long',
    hat: 'cap',
    glasses: 'round',
  };
  assert.equal((await ada.send('PUT', '/api/session/look', { body: look })).status, 204);
  assert.deepEqual((await ada.send('GET', '/api/session')).data.user, {
    login: 'ada',
    look,
    isAdmin: false,
  });

  const { data } = await createVisitor(app.url).send('GET', '/api/people/ADA');
  assert.deepEqual(Object.keys(data).sort(), [
    'achievements',
    'id',
    'joinedAt',
    'login',
    'look',
    'projects',
  ]);
  assert.equal(data.login, 'ada');
  assert.deepEqual(data.look, look);
  assert.deepEqual(data.projects, [
    { id, room: 'main', slot: 0, owner: 'ada', repo: 'one', likes: 1 },
  ]);
  assert.deepEqual(data.achievements.map((earned) => earned.id).sort(), [
    'first-fan',
    'on-display',
  ]);
  assert.equal((await ada.send('GET', '/api/people/nobody')).status, 404);
});

test('rejects unknown characters, and changes by guests', async () => {
  const bad = { hair: 'constructor', skin: 'honey', outfit: 'blue' };
  assert.equal((await ada.send('PUT', '/api/session/look', { body: bad })).status, 400);
  assert.equal((await ada.send('PUT', '/api/session/look')).status, 400);
  const guest = createVisitor(app.url);
  assert.equal((await guest.send('PUT', '/api/session/look', { body: bad })).status, 401);
  assert.equal((await guest.send('PUT', '/api/projects/1/visit')).status, 401);
  assert.equal((await guest.send('PUT', '/api/session/achievements/curator/seen')).status, 401);
});

test('a reused username belongs to whoever signed in last', async () => {
  app.db.exec(
    `INSERT INTO users (github_id, login, signed_in_at) VALUES (77, 'ada', '2020-01-01')`,
  );
  await addProjects(ada, 'ada', ['one']);
  assert.equal((await bob.send('GET', '/api/people/ada')).data.projects.length, 1);
});
