import assert from 'node:assert/strict';
import { once } from 'node:events';
import { afterEach, beforeEach, test } from 'node:test';
import { WebSocket } from 'ws';
import { loadConfig } from '../../server/config.js';
import { DEFAULT_LIMITS } from '../../server/middleware/rate-limits.js';
import { LIVE_PATH } from '../../shared/live-protocol.js';
import { createVisitor, startApp } from '../helpers/start-app.js';

const ADA_GITHUB_ID = 1;

let app;
let ada; // the admin
let bob;
let eve;

async function signInAs(login) {
  app.fakeGitHub.currentLogin = login;
  const visitor = createVisitor(app.url);
  const { location } = await visitor.signIn();
  return Object.assign(visitor, { location });
}

beforeEach(async () => {
  app = await startApp({ adminGitHubIds: [ADA_GITHUB_ID] });
  ada = await signInAs('ada');
  bob = await signInAs('bob');
  eve = await signInAs('eve');
});
afterEach(() => app.stop());

async function addProject(visitor, url, slot) {
  const { data } = await visitor.send('POST', '/api/projects', { body: { url, slot } });
  return data.projects.find((project) => project.slot === slot).id;
}
const report = (visitor, id, body = { reason: 'spam', details: ' Bad ' }) =>
  visitor.send('POST', `/api/projects/${id}/reports`, { body });
const getOverview = async () => (await ada.send('GET', '/api/moderation')).data;
const getUserId = async (login) => (await ada.send('GET', `/api/people/${login}`)).data.id;

test('admins see reports, and only admins', async () => {
  const id = await addProject(eve, 'github.com/eve/spam', 0);
  assert.equal((await report(bob, id)).data.reportedProjectCount, 0);
  await report(bob, id);
  await report(ada, id, { reason: 'other' });
  assert.equal((await ada.send('GET', '/api/projects')).data.reportedProjectCount, 1);

  const [project] = (await getOverview()).reportedProjects;
  assert.equal(project.id, id);
  const summary = project.reports.map(({ reportedBy, reason, details }) => [
    reportedBy,
    reason,
    details,
  ]);
  assert.deepEqual(summary.sort(), [
    ['ada', 'other', ''],
    ['bob', 'spam', 'Bad'],
  ]);

  assert.equal((await bob.send('GET', '/api/moderation')).status, 403);
  assert.equal((await bob.send('PUT', '/api/moderation/bans/3')).status, 403);
  assert.equal((await createVisitor(app.url).send('GET', '/api/moderation')).status, 401);
});

test('rejects bad reports', async () => {
  const id = await addProject(eve, 'github.com/eve/spam', 0);
  assert.equal((await report(eve, id)).status, 400, 'own project');
  assert.equal((await report(bob, 999)).status, 404);
  assert.equal((await report(bob, id, { reason: 'constructor' })).status, 400);
  assert.equal((await report(bob, id, {})).status, 400);
  assert.equal((await report(bob, id, { reason: 'spam', details: 'x'.repeat(281) })).status, 400);
  assert.equal((await report(createVisitor(app.url), id)).status, 401);
});

test('a dismissed report does not come back', async () => {
  const id = await addProject(eve, 'github.com/eve/fine', 0);
  await report(bob, id);
  const { data } = await ada.send('DELETE', `/api/moderation/projects/${id}/reports`);
  assert.deepEqual(data.reportedProjects, []);
  await report(bob, id);
  assert.deepEqual((await getOverview()).reportedProjects, []);
});

test('admins can remove any project', async () => {
  const id = await addProject(eve, 'github.com/eve/spam', 0);
  await report(bob, id);
  assert.equal((await bob.send('DELETE', `/api/projects/${id}`)).status, 403);
  assert.equal((await ada.send('DELETE', `/api/projects/${id}`)).data.projects.length, 0);
  assert.deepEqual((await getOverview()).reportedProjects, []);
});

test('a ban signs someone out, deletes their things and keeps them out until lifted', async () => {
  const bobsProject = await addProject(bob, 'github.com/bob/robot', 0);
  await addProject(eve, 'github.com/eve/spam', 1);
  await eve.send('PUT', `/api/projects/${bobsProject}/like`);
  const socket = new WebSocket(app.url.replace('http', 'ws') + LIVE_PATH, {
    headers: { Cookie: `hall_session=${eve.cookies.get('hall_session')}` },
  });
  await once(socket, 'open');

  const eveId = await getUserId('eve');
  const { data } = await ada.send('PUT', `/api/moderation/bans/${eveId}`);
  assert.deepEqual(
    data.bannedUsers.map((user) => user.login),
    ['eve'],
  );
  await once(socket, 'close');
  assert.equal((await eve.send('GET', '/api/session')).data.user, null);
  const { projects } = (await bob.send('GET', '/api/projects')).data;
  assert.deepEqual(
    projects.map(({ id, likes }) => [id, likes]),
    [[bobsProject, 0]],
  );
  assert.equal((await bob.send('GET', '/api/people/eve')).status, 404);
  assert.equal((await signInAs('eve')).location, '/?sign-in=blocked');

  await ada.send('DELETE', `/api/moderation/bans/${eveId}`);
  assert.equal((await signInAs('eve')).location, '/');
});

test('admins cannot be banned', async () => {
  const id = await getUserId('ada');
  assert.equal((await ada.send('PUT', `/api/moderation/bans/${id}`)).status, 400);
  assert.equal((await ada.send('PUT', '/api/moderation/bans/999')).status, 404);
});

test('limits apply per person, and sign-in returns to the hall', async () => {
  app.stop();
  const twice = { limit: 2, windowMs: 60_000 };
  app = await startApp({
    limits: { ...DEFAULT_LIMITS, addProject: twice, signIn: { ...twice, limit: 4 } },
  });
  ada = await signInAs('ada');
  bob = await signInAs('bob');
  const add = (visitor) =>
    visitor.send('POST', '/api/projects', { body: { url: 'nope', slot: 0 } });
  await add(ada);
  await add(ada);
  const blocked = await add(ada);
  assert.equal(blocked.status, 429);
  assert.match(blocked.data.error, /Try again/);
  assert.equal((await add(bob)).status, 400, 'bob has a separate limit');
  const guest = createVisitor(app.url);
  assert.equal((await guest.send('GET', '/auth/github')).location, '/?sign-in=busy');
});

test('settings reject usernames as admin ids', () => {
  assert.deepEqual(loadConfig({ ADMIN_GITHUB_IDS: '12, 34' }).adminGitHubIds, [12, 34]);
  assert.deepEqual(loadConfig({}).adminGitHubIds, []);
  assert.throws(() => loadConfig({ ADMIN_GITHUB_IDS: 'ada' }), /numbers/);
});
