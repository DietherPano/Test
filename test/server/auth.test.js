import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createVisitor, startApp } from '../helpers/start-app.js';

let app;
before(async () => {
  app = await startApp();
});
after(() => app.stop());

const getUser = async (visitor) => (await visitor.send('GET', '/api/session')).data.user;

test('signs in with GitHub, stays signed in, and signs out', async () => {
  const visitor = createVisitor(app.url);
  assert.equal(await getUser(visitor), null);

  const result = await visitor.signIn();
  assert.equal(result.location, '/');
  const sessionCookie = result.headers.getSetCookie().find((c) => c.startsWith('hall_session'));
  assert.match(sessionCookie, /HttpOnly/);
  assert.match(sessionCookie, /SameSite=Lax/);
  assert.deepEqual(await getUser(visitor), { login: 'ada', look: null, isAdmin: false });

  const stolen = visitor.cookies.get('hall_session');
  await visitor.send('POST', '/auth/sign-out');
  assert.equal(await getUser(visitor), null);
  visitor.cookies.set('hall_session', stolen);
  assert.equal(await getUser(visitor), null, 'the old token no longer works');
});

test('stores only a hash of the session token', async () => {
  const visitor = createVisitor(app.url);
  await visitor.signIn();
  const hashes = app.db.prepare('SELECT token_hash FROM sessions').all();
  assert.ok(hashes.length > 0);
  assert.ok(hashes.every((row) => row.token_hash !== visitor.cookies.get('hall_session')));
});

test('rejects a callback this browser did not start', async () => {
  const attacker = createVisitor(app.url);
  const start = await attacker.send('GET', '/auth/github');
  const approval = await fetch(start.location, { redirect: 'manual' });
  const callback = approval.headers.get('location');

  const victim = createVisitor(app.url);
  assert.equal((await victim.send('GET', callback)).location, '/?sign-in=failed');
  await victim.send('GET', '/auth/github');
  assert.equal((await victim.send('GET', callback)).location, '/?sign-in=failed');
  assert.equal(await getUser(victim), null);
});

test('handles a cancelled sign-in', async () => {
  const visitor = createVisitor(app.url);
  await visitor.send('GET', '/auth/github');
  const result = await visitor.send('GET', '/auth/github/callback?error=access_denied');
  assert.equal(result.location, '/?sign-in=failed');
});

test('expired sessions stop working', async () => {
  const visitor = createVisitor(app.url);
  await visitor.signIn();
  app.db.exec('UPDATE sessions SET expires_at = 1');
  assert.equal(await getUser(visitor), null);
});

test('offers no sign-in link until GitHub is set up', async () => {
  const bare = await startApp({ credentials: {} });
  try {
    const { data } = await createVisitor(bare.url).send('GET', '/api/session');
    assert.deepEqual(data, { user: null, signInUrl: null });
  } finally {
    bare.stop();
  }
});

test('returns to the page someone signed in from, but never to another website', async () => {
  const signInFrom = async (page) => {
    const path = `/auth/github?return=${encodeURIComponent(page)}`;
    return (await createVisitor(app.url).signIn(path)).location;
  };
  assert.equal(await signInFrom('/projects/7'), '/projects/7');
  assert.equal(await signInFrom('/add'), '/add');
  for (const page of ['https://evil.example', '//evil.example', '/projects/7/../..', '/\\evil']) {
    assert.equal(await signInFrom(page), '/', page);
  }

  const visitor = createVisitor(app.url);
  await visitor.send('GET', '/auth/github?return=/projects/7');
  const cancelled = await visitor.send('GET', '/auth/github/callback?error=access_denied');
  assert.equal(cancelled.location, '/projects/7?sign-in=failed');
});
