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
    room: 'main',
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
    screenshotIds: [],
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

test('the project of the week got the most likes from others in seven days', async () => {
  await add(ada, 'github.com/ada/one', 0);
  const { data } = await add(bob, 'github.com/bob/two', 1);
  const [one, two] = data.projects.map(({ id }) => id);
  const winner = async () => (await ada.send('GET', '/api/projects')).data.projectOfTheWeekId;
  const like = (projectId, userId, daysAgo) =>
    app.db
      .prepare(
        `INSERT INTO likes (project_id, user_id, created_at)
         VALUES (?, ?, datetime('now', '-' || ? || ' days'))`,
      )
      .run(projectId, userId, daysAgo);
  const fans = [1, 2, 3].map(
    (fan) =>
      app.db.prepare('INSERT INTO users (github_id, login) VALUES (?, ?)').run(100 + fan, 'fan')
        .lastInsertRowid,
  );

  await ada.send('PUT', `/api/projects/${one}/like`);
  assert.equal(await winner(), null, 'your own like does not count');
  like(one, fans[0], 8);
  like(one, fans[1], 9);
  assert.equal(await winner(), null, 'old likes do not count');
  like(two, fans[0], 2);
  assert.equal(await winner(), two);
  like(one, fans[2], 1);
  assert.equal(await winner(), two, 'the first to get there wins a tie');
  await bob.send('PUT', `/api/projects/${one}/like`);
  assert.equal(await winner(), one);
  await ada.send('DELETE', `/api/projects/${one}`);
  assert.equal(await winner(), two, 'the next one takes over');
});

test('blocks changes sent from other websites', async () => {
  const headers = { Origin: 'https://evil.example' };
  const body = { url: 'github.com/ada/engine', slot: 0 };
  assert.equal((await ada.send('POST', '/api/projects', { body, headers })).status, 403);
  const own = { Origin: app.url };
  assert.equal((await ada.send('POST', '/api/projects', { body, headers: own })).status, 200);
});

test('the hall grows so there is always an empty row', async () => {
  assert.equal((await add(ada, 'github.com/ada/last', 11)).data.rooms.main, 16);
});

test('each room has its own pedestals', async () => {
  const addTo = (room, url) => ada.send('POST', '/api/projects', { body: { url, slot: 0, room } });
  await addTo('main', 'github.com/ada/engine');
  assert.equal((await addTo('games', 'github.com/ada/chess')).status, 200);
  assert.equal((await addTo('games', 'github.com/ada/other')).status, 409);
  for (const room of ['attic', 'constructor', '', null, 7]) {
    assert.equal((await addTo(room, 'github.com/ada/other')).status, 400, String(room));
  }
});

test('owners and admins move a project to a free pedestal in another room', async () => {
  await add(ada, 'github.com/ada/one', 0);
  const { data } = await add(ada, 'github.com/ada/two', 5);
  const [one, two] = data.projects;
  const move = (visitor, { id }, room) =>
    visitor.send('PUT', `/api/projects/${id}/room`, { body: { room } });
  const placeOf = (hall, { id }) => {
    const { room, slot } = hall.projects.find((project) => project.id === id);
    return [room, slot];
  };
  await bob.send('PUT', `/api/projects/${two.id}/like`);
  await move(ada, one, 'ai');
  const moved = (await move(ada, two, 'ai')).data;
  assert.deepEqual(
    [placeOf(moved, one), placeOf(moved, two)],
    [
      ['ai', 0],
      ['ai', 1],
    ],
  );
  assert.equal(moved.projects.find(({ id }) => id === two.id).likes, 1, 'likes come along');
  assert.deepEqual(placeOf((await move(ada, two, 'ai')).data, two), ['ai', 1], 'already there');
  assert.equal((await move(bob, one, 'web')).status, 403);
  assert.equal((await move(ada, one, 'attic')).status, 400);
  assert.equal((await move(createVisitor(app.url), one, 'web')).status, 401);
});

test('people can choose from their own public repositories and profile', async () => {
  app.fakeGitHub.repositories = ['engine', 'notes'];
  await add(ada, 'github.com/ada/engine', 0);
  const { status, data } = await ada.send('GET', '/api/projects/choices');
  assert.equal(status, 200);
  assert.deepEqual(
    data.choices.map(({ url, isOnDisplay }) => [url, isOnDisplay]),
    [
      ['https://github.com/ada/engine', true],
      ['https://github.com/ada/notes', false],
      ['https://github.com/ada', false],
    ],
  );
  const guest = createVisitor(app.url);
  assert.equal((await guest.send('GET', '/api/projects/choices')).status, 401);
});

test('the choices span several pages, and leave out what others own', async () => {
  app.fakeGitHub.repositories = Array.from({ length: 150 }, (_, i) => `repo-${i}`);
  const count = async () => (await ada.send('GET', '/api/projects/choices')).data.choices.length;
  assert.equal(await count(), 151);
  app.fakeGitHub.repositoryOwnerId = 99;
  assert.equal(await count(), 1);
});

test('only owners edit their note and refresh details from GitHub', async () => {
  const [{ id }] = (await add(ada, 'github.com/ada/engine', 0, 'Old')).data.projects;
  const edit = (visitor, note) =>
    visitor.send('PUT', `/api/projects/${id}/note`, { body: { note } });
  assert.equal((await edit(ada, ' New ')).data.projects[0].note, 'New');
  assert.equal((await edit(ada, 'x'.repeat(281))).status, 400);
  assert.equal((await edit(ada, 5)).status, 400);
  assert.equal((await edit(bob, 'Mine')).status, 403);

  app.db.exec('UPDATE projects SET stars = 0, language = NULL');
  assert.equal((await bob.send('PUT', `/api/projects/${id}/details`)).status, 403);
  const [project] = (await ada.send('PUT', `/api/projects/${id}/details`)).data.projects;
  assert.deepEqual([project.stars, project.language, project.note], [7, 'JavaScript', 'New']);
});
