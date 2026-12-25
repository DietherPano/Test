import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fillPageHead } from '../../server/lib/page-head.js';
import { serveBuild } from '../../server/serve-build.js';
import { createVisitor, startApp } from '../helpers/start-app.js';

let app;
let folder;
before(async () => {
  folder = mkdtempSync(path.join(tmpdir(), 'hall-build-'));
  mkdirSync(path.join(folder, 'assets'));
  writeFileSync(path.join(folder, 'index.html'), '<head><title>Hall</title></head>');
  writeFileSync(path.join(folder, 'assets', 'app-1.js'), '1');
  app = await startApp({ serveClient: serveBuild(folder) });
});
after(() => {
  app.stop();
  rmSync(folder, { recursive: true });
});

const load = async (address) => {
  const response = await fetch(app.url + address);
  return { status: response.status, headers: response.headers, html: await response.text() };
};

test('links to a project or person say what they are about', async () => {
  const ada = createVisitor(app.url);
  await ada.signIn();
  const body = { url: 'github.com/ada/engine', slot: 0, note: '<b>"Fast"</b>' };
  const { data } = await ada.send('POST', '/api/projects', { body });
  const project = await load(`/projects/${data.projects[0].id}`);
  assert.match(project.html, /<title>ada\/engine in the Hall of Achievements<\/title>/);
  assert.match(project.html, /&lt;b&gt;&quot;Fast&quot;&lt;\/b&gt;/);
  assert.doesNotMatch(project.html, /<b>/);
  assert.match((await load('/people/ada')).html, /1 project and 1 achievement\./);
});

test('links that lead nowhere still open the hall', async () => {
  for (const address of ['/', '/projects/99', '/projects/x', '/people/nobody', '/moderation']) {
    const { status, html } = await load(address);
    assert.equal(status, 200, address);
    assert.match(html, /<title>Hall of Achievements<\/title>/);
  }
  assert.equal((await load('/people/%')).status, 400);
});

test('browsers keep built files, but always check the page', async () => {
  assert.match((await load('/assets/app-1.js')).headers.get('cache-control'), /immutable/);
  assert.equal((await load('/')).headers.get('cache-control'), 'no-cache');
});

test('special patterns in a title are left alone', () => {
  assert.match(
    fillPageHead('<title>x</title>', { title: "$& $'" }),
    /<title>\$&amp; \$&#39;<\/title>/,
  );
});
