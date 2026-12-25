import { once } from 'node:events';
import { createServer as createPortFinder } from 'node:net';
import { createGitHubClient } from '../../server/clients/github-client.js';
import { createServer } from '../../server/create-server.js';
import { openDatabase } from '../../server/database/connection.js';
import { CREDENTIALS, startFakeGitHub } from './fake-github.js';

const skipClient = (_req, _res, next) => next();

async function findFreePort() {
  const finder = createPortFinder().listen(0, '127.0.0.1');
  await once(finder, 'listening');
  const { port } = finder.address();
  finder.close();
  await once(finder, 'close');
  return port;
}

/** Starts the real app, on any free port by default, with an in-memory database and a stand-in GitHub. */
export async function startApp({
  credentials = CREDENTIALS,
  serveClient = skipClient,
  port,
  ...options
} = {}) {
  const fakeGitHub = await startFakeGitHub();
  const db = openDatabase(':memory:');
  // The app needs to know its own address before it starts.
  const ownPort = port ?? (await findFreePort());
  const url = `http://127.0.0.1:${ownPort}`;
  const github = createGitHubClient({
    ...credentials,
    webUrl: fakeGitHub.url,
    apiUrl: fakeGitHub.url,
  });
  const { server, live } = createServer({ db, github, baseUrl: url, serveClient, ...options });
  server.listen(ownPort, '127.0.0.1');
  await once(server, 'listening');

  return {
    url,
    db,
    fakeGitHub,
    stop() {
      live.close();
      server.close();
      fakeGitHub.stop();
      db.close();
    },
  };
}

/**
 * A minimal browser: keeps cookies and does not follow redirects by itself. Sends a Buffer as it
 * is, and any other body as JSON.
 */
export function createVisitor(baseUrl) {
  const cookies = new Map();

  async function send(method, route, { body, headers } = {}) {
    const isRaw = Buffer.isBuffer(body);
    const response = await fetch(new URL(route, baseUrl), {
      method,
      redirect: 'manual',
      headers: {
        Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; '),
        ...(body && !isRaw && { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: isRaw ? body : body && JSON.stringify(body),
    });
    for (const cookie of response.headers.getSetCookie()) {
      const [, name, value] = cookie.match(/^([^=]+)=([^;]*)/);
      if (value) cookies.set(name, value);
      else cookies.delete(name);
    }
    const isJson = response.headers.get('content-type')?.includes('application/json');
    return {
      status: response.status,
      headers: response.headers,
      location: response.headers.get('location'),
      data: isJson ? await response.json() : null,
    };
  }

  async function signIn(startPath = '/auth/github') {
    const start = await send('GET', startPath);
    const approval = await fetch(start.location, { redirect: 'manual' });
    return send('GET', approval.headers.get('location'));
  }

  return { send, signIn, cookies };
}
