import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { readJpegSize } from '../../server/lib/jpeg.js';
import { MAX_SCREENSHOTS } from '../../shared/screenshots.js';
import { createVisitor, startApp } from '../helpers/start-app.js';

/** The start of a JPEG, which is all the server reads. `extra` makes pictures differ. */
function createJpeg(width, height, extra = 0) {
  const appSegment = [0xff, 0xe0, 0, 4, 1, 2];
  const size = [
    0xff,
    0xc0,
    0,
    11,
    8,
    height >> 8,
    height & 255,
    width >> 8,
    width & 255,
    1,
    1,
    17,
    0,
  ];
  return Buffer.from([0xff, 0xd8, ...appSegment, ...size, extra, 0xff, 0xd9]);
}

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

const upload = (visitor, body = createJpeg(800, 600), type = 'image/jpeg') =>
  visitor.send('POST', `${project}/screenshots`, { body, headers: { 'Content-Type': type } });

test('reads the size of a JPEG, and nothing else', () => {
  assert.deepEqual(readJpegSize(createJpeg(1280, 720)), { width: 1280, height: 720 });
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
  const broken = [Buffer.alloc(0), png, Buffer.from('<svg></svg>'), Buffer.from([0xff, 0xd8])];
  for (const data of broken) assert.equal(readJpegSize(data), null);
  assert.equal(readJpegSize(createJpeg(10, 10).subarray(0, 12)), null, 'cut short');
});

const listIds = (response) => response.data.projects[0].screenshotIds;

test('owners add and remove pictures that everyone can see', async () => {
  const [first] = listIds(await upload(bob));
  const ids = listIds(await upload(bob, createJpeg(800, 600, 1)));
  assert.equal(ids[0], first);
  assert.equal(ids.length, 2);

  const shown = await fetch(`${app.url}${project}/screenshots/${ids[1]}`);
  assert.equal(shown.headers.get('content-type'), 'image/jpeg');
  assert.equal(shown.headers.get('x-content-type-options'), 'nosniff');
  assert.match(shown.headers.get('cache-control'), /immutable/);
  assert.deepEqual(Buffer.from(await shown.arrayBuffer()), createJpeg(800, 600, 1));

  assert.deepEqual(listIds(await bob.send('DELETE', `${project}/screenshots/${ids[1]}`)), [first]);
  const [, next] = listIds(await upload(bob));
  assert.ok(next > ids[1], 'browsers keep pictures by ID, so none is used twice');
  const guest = createVisitor(app.url);
  assert.equal((await guest.send('GET', `${project}/screenshots/${ids[1]}`)).status, 404);
});

test('a project has a limited number of pictures, and they stay with it', async () => {
  for (let i = 0; i < MAX_SCREENSHOTS; i++) assert.equal((await upload(bob)).status, 200);
  assert.equal((await upload(bob)).status, 409);
  const [id] = listIds(await bob.send('GET', '/api/projects'));
  await eve.send('POST', '/api/projects', { body: { url: 'github.com/eve/site', slot: 1 } });
  const other = project.replace(/\d+$/, (number) => Number(number) + 1);
  await eve.send('DELETE', `${other}/screenshots/${id}`);
  assert.equal(listIds(await bob.send('GET', '/api/projects')).length, MAX_SCREENSHOTS);
});

test('only the owner adds one, and the owner or an admin removes it', async () => {
  assert.equal((await upload(createVisitor(app.url))).status, 401);
  assert.equal((await upload(eve)).status, 403);
  assert.equal((await upload(ada)).status, 403, 'not even an admin');
  const [id] = listIds(await upload(bob));
  assert.equal((await eve.send('DELETE', `${project}/screenshots/${id}`)).status, 403);
  assert.equal((await ada.send('DELETE', `${project}/screenshots/${id}`)).status, 200);
});

test('refuses anything that is not a reasonable JPEG', async () => {
  const html = Buffer.from('<script>alert(1)</script>');
  const huge = Buffer.concat([createJpeg(800, 600), Buffer.alloc(1_000_000)]);
  const cases = [
    [html, 'image/jpeg', 400],
    [createJpeg(800, 600), 'text/html', 400],
    [createJpeg(30_000, 30_000), 'image/jpeg', 400],
    [createJpeg(0, 600), 'image/jpeg', 400],
    [huge, 'image/jpeg', 413],
  ];
  for (const [body, type, expected] of cases) {
    assert.equal((await upload(bob, body, type)).status, expected);
  }
  assert.deepEqual(listIds(await bob.send('GET', '/api/projects')), []);
});

test('a new screenshot can be reported even after an earlier report was dismissed', async () => {
  const report = () => eve.send('POST', `${project}/reports`, { body: { reason: 'spam' } });
  const countReported = async () => (await ada.send('GET', '/api/projects')).data.reportedItemCount;
  await report();
  await ada.send('DELETE', `/api/moderation/projects/${project.split('/').at(-1)}/reports`);
  await report();
  assert.equal(await countReported(), 0, 'the same thing stays dismissed');
  await upload(bob);
  await report();
  assert.equal(await countReported(), 1);
});

test('a screenshot goes away with its project', async () => {
  await upload(bob);
  await bob.send('DELETE', project);
  assert.equal(app.db.prepare('SELECT COUNT(*) AS count FROM screenshots').get().count, 0);
});

test('owners choose the main picture, and the rest keep their order', async () => {
  for (let i = 0; i < 3; i++) await upload(bob, createJpeg(800, 600, i));
  const [a, b, c] = listIds(await bob.send('GET', '/api/projects'));
  const makeMain = (visitor, id) => visitor.send('PUT', `${project}/screenshots/${id}/main`);
  assert.deepEqual(listIds(await makeMain(bob, c)), [c, a, b]);
  assert.equal((await makeMain(ada, b)).status, 403, 'not even an admin');
  assert.equal((await makeMain(bob, 999)).status, 404);
  assert.deepEqual(listIds(await bob.send('DELETE', `${project}/screenshots/${c}`)), [a, b]);
});
