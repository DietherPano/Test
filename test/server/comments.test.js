import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { createVisitor, startApp } from '../helpers/start-app.js';

let app;
let ada; // the admin
let bob; // owns the project
let eve;
let projectId;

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
  projectId = (await bob.send('POST', '/api/projects', { body })).data.projects[0].id;
});
afterEach(() => app.stop());

const write = (visitor, body, id = projectId) =>
  visitor.send('POST', `/api/projects/${id}/comments`, { body: { body } });
const read = async (visitor, query = '') =>
  (await visitor.send('GET', `/api/projects/${projectId}/comments${query}`)).data;
const remove = async (visitor, id) => (await visitor.send('DELETE', `/api/comments/${id}`)).status;

test('people write comments and everyone reads them, newest first', async () => {
  await write(ada, 'First');
  const { data } = await write(eve, '  <b>Second</b>  ');
  assert.equal(data.projects[0].commentCount, 2);

  const guest = createVisitor(app.url);
  const { comments, hasMore } = await read(guest);
  assert.equal(hasMore, false);
  assert.deepEqual(
    comments.map(({ author, body, isMine, canRemove }) => [author, body, isMine, canRemove]),
    [
      ['eve', '<b>Second</b>', false, false],
      ['ada', 'First', false, false],
    ],
  );
  assert.equal((await write(guest, 'Hi')).status, 401);
});

test('rejects bad comments', async () => {
  for (const body of ['', '   ', 'x'.repeat(281), null, { a: 1 }]) {
    assert.equal((await write(eve, body)).status, 400);
  }
  assert.equal((await write(eve, 'Hi', 999)).status, 404);
  for (const limit of ['0', '-1', 'all', '201']) {
    const route = `/api/projects/${projectId}/comments?limit=${limit}`;
    assert.equal((await eve.send('GET', route)).status, 400, limit);
  }
});

test('long guestbooks load in steps', async () => {
  for (let i = 1; i <= 11; i++) await write(eve, `Comment ${i}`);
  const first = await read(eve);
  assert.equal(first.comments.length, 10);
  assert.equal(first.hasMore, true);
  const all = await read(eve, '?limit=20');
  assert.equal(all.comments.length, 11);
  assert.equal(all.hasMore, false);
});

test('authors, the project owner and admins can remove a comment, others cannot', async () => {
  for (const text of ['one', 'two', 'three']) await write(eve, text);
  await write(ada, 'from ada');
  const [fromAda, three, two, one] = (await read(eve)).comments;
  assert.deepEqual([fromAda.canRemove, one.canRemove, one.isMine], [false, true, true]);
  assert.equal(await remove(eve, fromAda.id), 403);
  assert.equal(await remove(createVisitor(app.url), one.id), 401);
  assert.equal(await remove(eve, one.id), 200, 'author');
  assert.equal(await remove(bob, two.id), 200, 'project owner');
  assert.equal(await remove(ada, three.id), 200, 'admin');
  assert.equal(await remove(ada, three.id), 404);
});

test('admins handle reported comments', async () => {
  await write(eve, 'Buy now');
  const [{ id }] = (await read(bob)).comments;
  const report = (visitor) =>
    visitor.send('POST', `/api/comments/${id}/reports`, { body: { reason: 'spam' } });
  assert.equal((await report(eve)).status, 400, 'own comment');
  await report(bob);
  assert.equal((await ada.send('GET', '/api/projects')).data.reportedItemCount, 1);

  const { reportedComments } = (await ada.send('GET', '/api/moderation')).data;
  assert.equal(reportedComments[0].body, 'Buy now');
  assert.equal(reportedComments[0].author, 'eve');
  assert.equal(reportedComments[0].reports[0].reportedBy, 'bob');

  const route = `/api/moderation/comments/${id}/reports`;
  assert.equal((await bob.send('DELETE', route)).status, 403);
  assert.deepEqual((await ada.send('DELETE', route)).data.reportedComments, []);
  assert.equal((await read(bob)).comments.length, 1, 'the comment stays');
});

test('a ban removes comments, and so does removing the project', async () => {
  await write(eve, 'spam');
  await write(ada, 'nice');
  const { id } = (await ada.send('GET', '/api/people/eve')).data;
  await ada.send('PUT', `/api/moderation/bans/${id}`);
  assert.deepEqual(
    (await read(bob)).comments.map((comment) => comment.author),
    ['ada'],
  );
  await bob.send('DELETE', `/api/projects/${projectId}`);
  assert.equal(app.db.prepare('SELECT COUNT(*) AS count FROM comments').get().count, 0);
});
