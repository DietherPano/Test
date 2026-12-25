import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { createVisitor, startApp } from '../helpers/start-app.js';

let app;
let ada; // the admin
let bob; // owns the project
let eve;
let project;

beforeEach(async () => {
  app = await startApp({ adminGitHubIds: [1] });
  const visitors = [];
  for (const login of ['ada', 'bob', 'eve']) {
    app.fakeGitHub.currentLogin = login;
    const visitor = createVisitor(app.url);
    await visitor.signIn();
    visitors.push(visitor);
  }
  [ada, bob, eve] = visitors;
  const body = { url: 'github.com/bob/robot', slot: 0 };
  const { data } = await bob.send('POST', '/api/projects', { body });
  project = `/api/projects/${data.projects[0].id}`;
});
afterEach(() => app.stop());

const like = (visitor) => visitor.send('PUT', `${project}/like`);
const comment = (visitor, body) => visitor.send('POST', `${project}/comments`, { body: { body } });
const list = async (visitor) =>
  (await visitor.send('GET', '/api/notifications')).data.notifications;
const countUnread = async (visitor) =>
  (await visitor.send('GET', '/api/projects')).data.unreadNotificationCount;
const markRead = (visitor, lastId) =>
  visitor.send('PUT', '/api/notifications/read', { body: { lastId } });

test('owners hear about likes and comments, newest first', async () => {
  await like(ada);
  await comment(eve, 'Nice robot');
  assert.equal(await countUnread(bob), 2);
  assert.deepEqual(
    (await list(bob)).map((item) => [item.actor, item.comment, item.repo, item.isRead]),
    [
      ['eve', 'Nice robot', 'robot', false],
      ['ada', null, 'robot', false],
    ],
  );
  assert.deepEqual(await list(ada), [], 'only the owner');
});

test('nobody hears about their own actions', async () => {
  await like(bob);
  await comment(bob, 'My own');
  assert.deepEqual(await list(bob), []);
});

test('liking twice tells once, and taking it back removes it', async () => {
  await like(ada);
  await like(ada);
  assert.equal((await list(bob)).length, 1);
  await comment(ada, 'Stays');
  await ada.send('DELETE', `${project}/like`);
  assert.deepEqual(
    (await list(bob)).map((item) => item.comment),
    ['Stays'],
  );
});

test('reading marks only what was seen, and only your own', async () => {
  await like(ada);
  const [{ id }] = await list(bob);
  await comment(eve, 'Arrived a moment later');
  await markRead(eve, id + 100);
  assert.equal(await countUnread(bob), 2);
  assert.equal((await markRead(bob, id)).data.unreadNotificationCount, 1);
  assert.deepEqual(
    (await list(bob)).map((item) => item.isRead),
    [false, true],
  );
  for (const bad of [undefined, 'all', 1.5]) {
    assert.equal((await markRead(bob, bad)).status, 400);
  }
});

test('guests have none', async () => {
  const guest = createVisitor(app.url);
  assert.equal((await guest.send('GET', '/api/notifications')).status, 401);
  assert.equal((await markRead(guest, 1)).status, 401);
  assert.equal(await countUnread(guest), 0);
});

test('they go away with the comment, the project or a banned person', async () => {
  await comment(eve, 'Remove me');
  const { comments } = (await bob.send('GET', `${project}/comments`)).data;
  await bob.send('DELETE', `/api/comments/${comments[0].id}`);
  assert.deepEqual(await list(bob), []);

  await like(eve);
  await comment(eve, 'Spam');
  await like(ada);
  const { id } = (await ada.send('GET', '/api/people/eve')).data;
  await ada.send('PUT', `/api/moderation/bans/${id}`);
  assert.deepEqual(
    (await list(bob)).map((item) => item.actor),
    ['ada'],
  );
  await bob.send('DELETE', project);
  assert.deepEqual(await list(bob), []);
});
