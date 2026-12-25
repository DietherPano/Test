import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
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

const add = (visitor, url, slot, note) =>
  visitor.send('POST', '/api/projects', { body: { url, slot, note } });

test('anyone can look, but only signed-in people can change things', async () => {
  const { data } = await add(ada, 'github.com/ada/engine', 0);
  const [{ id }] = data.projects;
  const guest = createVisitor(app.url);
  assert.equal((await guest.send('GET', '/api/projects')).data.projects.length, 1);
  assert.equal((await add(guest, 'github.com/ada/other', 1)).status, 401);
  assert.equal((await guest.send('PUT', `/api/projects/${id}/like`)).status, 401);
  assert.equal((await guest.send('DELETE', `/api/projects/${id}`)).status, 401);
});

test('stores a project with its GitHub details and owner', async () => {
  const { status, data } = await add(ada, 'https://github.com/Ada/engine.git', 2, ' Proud ');
  assert.equal(status, 200);
  const [{ id, addedById, ...project }] = data.projects;
  assert.ok(id && addedById);
  assert.deepEqual(project, {
    slot: 2,
    url: 'https://github.com/ada/engine',
    owner: 'ada',
    repo: 'engine',
    description: 'About engine',
    language: 'JavaScript',
    stars: 7,
    note: 'Proud',
    addedBy: 'ada',
    isMine: true,
    likes: 0,
    commentCount: 0,
    isLiked: false,
  });
});

test('people can only add their own repositories and profile', async () => {
  assert.equal((await add(bob, 'github.com/ada/engine', 0)).status, 403);
  assert.equal((await add(bob, 'github.com/ada', 0)).status, 403);
  assert.equal((await add(bob, 'github.com/bob', 0)).status, 200);
});

test('rejects bad input', async () => {
  await add(ada, 'github.com/ada/engine', 0);
  const cases = [
    ['gitlab.com/ada/engine', 1, '', 400],
    ['github.com/ada/new', 99, '', 400],
    ['github.com/ada/new', '1', '', 400],
    ['github.com/ada/new', 1, 'x'.repeat(281), 400],
    ['github.com/ada/new', 1, { evil: true }, 400],
    ['github.com/ada/missing', 1, '', 404],
    ['github.com/ADA/engine', 1, '', 409],
    ['github.com/ada/new', 0, '', 409],
  ];
  for (const [url, slot, note, expected] of cases) {
    const { status, data } = await add(ada, url, slot, note);
    assert.equal(status, expected, `${url} ${slot}`);
    assert.ok(data.error);
  }
  assert.equal((await ada.send('POST', '/api/projects')).status, 400, 'no body');
});

test('one like per person, and only the owner can remove a project', async () => {
  const { data } = await add(ada, 'github.com/ada/engine', 0);
  const route = `/api/projects/${data.projects[0].id}`;
  await bob.send('PUT', `${route}/like`);
  const [liked] = (await bob.send('PUT', `${route}/like`)).data.projects;
  assert.equal(liked.likes, 1);
  assert.equal(liked.isLiked, true);
  assert.equal((await ada.send('GET', '/api/projects')).data.projects[0].isLiked, false);
  assert.equal((await bob.send('DELETE', `${route}/like`)).data.projects[0].likes, 0);

  await bob.send('PUT', `${route}/like`);
  assert.equal((await bob.send('DELETE', route)).status, 403);
  assert.equal((await ada.send('DELETE', route)).data.projects.length, 0);
  assert.equal((await ada.send('DELETE', route)).status, 404);
});

test('blocks changes sent from other websites', async () => {
  const headers = { Origin: 'https://evil.example' };
  const body = { url: 'github.com/ada/engine', slot: 0 };
  assert.equal((await ada.send('POST', '/api/projects', { body, headers })).status, 403);
  const own = { Origin: app.url };
  assert.equal((await ada.send('POST', '/api/projects', { body, headers: own })).status, 200);
});

test('the hall grows so there is always an empty row', async () => {
  assert.equal((await add(ada, 'github.com/ada/last', 11)).data.slots, 16);
});
