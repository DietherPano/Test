import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { WebSocket } from 'ws';
import { LIVE_PATH } from '../../shared/live-protocol.js';
import { createVisitor, startApp } from '../helpers/start-app.js';

const LOOK = {
  hair: 'red',
  skin: 'honey',
  outfit: 'blue',
  hairstyle: 'long',
  hat: 'cap',
  glasses: 'round',
};
const STATE = { room: 'games', x: 10, y: 20, direction: 'down-left', isMoving: false, look: LOOK };

let app;
before(async () => {
  app = await startApp();
});
after(() => app.stop());

/** Connects and collects messages. waitFor resolves with the first match, past or future. */
async function connect(cookie, origin = app.url) {
  const socket = new WebSocket(app.url.replace('http', 'ws') + LIVE_PATH, {
    headers: { ...(cookie && { Cookie: cookie }), Origin: origin },
  });
  const messages = [];
  socket.on('message', (data) => messages.push(JSON.parse(data)));
  await once(socket, 'open');
  return {
    socket,
    send: (message) => socket.send(JSON.stringify(message)),
    async waitFor(matches) {
      const signal = AbortSignal.timeout(3000);
      while (!messages.some(matches)) await once(socket, 'message', { signal });
      return messages.find(matches);
    },
  };
}

const isWelcome = (message) => message.type === 'welcome';

test('visitors see each other arrive, move, emote and leave', async () => {
  const ada = createVisitor(app.url);
  await ada.signIn();
  const first = await connect(`hall_session=${ada.cookies.get('hall_session')}`);
  first.send({ type: 'state', state: STATE });
  const { id: adaId } = await first.waitFor(isWelcome);

  const guest = await connect();
  guest.send({ type: 'state', state: { ...STATE, name: 'ada' } });
  const welcome = await guest.waitFor(isWelcome);
  assert.deepEqual(
    welcome.visitors.find((visitor) => visitor.id === adaId),
    { id: adaId, name: 'ada', ...STATE },
  );
  const guestEntry = welcome.visitors.find((visitor) => visitor.id === welcome.id);
  assert.equal(guestEntry.name, null, 'guests cannot pick a name');

  first.send({ type: 'state', state: { ...STATE, x: 99 } });
  await guest.waitFor(({ visitors }) => visitors.some((v) => v.id === adaId && v.x === 99));
  first.send({ type: 'emote', emote: 'wave' });
  await guest.waitFor(({ visitors }) => visitors.some((v) => v.emote === 'wave'));
  first.socket.close();
  await guest.waitFor(({ left }) => left?.includes(adaId));
  guest.socket.close();
});

test('ignores malformed messages without dropping the connection', async () => {
  const guest = await connect();
  guest.socket.send('not json');
  guest.socket.send('null');
  const badStates = [
    null,
    { ...STATE, x: 'NaN' },
    { ...STATE, y: -1 },
    { ...STATE, room: 'attic' },
    { ...STATE, direction: 'sideways' },
    { ...STATE, look: { ...LOOK, hair: 'constructor' } },
  ];
  for (const state of badStates) guest.send({ type: 'state', state });
  guest.send({ type: 'emote', emote: 'wave' });
  guest.send({ type: 'state', state: { ...STATE, x: 7 } });
  const { id, visitors } = await guest.waitFor(isWelcome);
  assert.equal(visitors.find((visitor) => visitor.id === id).x, 7);
  guest.socket.close();
});

test('disconnects someone who floods the server', async () => {
  const guest = await connect();
  for (let i = 0; i < 200; i++) guest.send({ type: 'state', state: STATE });
  const [code] = await once(guest.socket, 'close');
  assert.equal(code, 1008);
});

test('refuses connections from other websites', async () => {
  await assert.rejects(connect(null, 'https://evil.example'), /401/);
});

test('everyone hears about changes to the hall, but not about private ones', async () => {
  const ada = createVisitor(app.url);
  await ada.signIn();
  const guest = await connect();
  const isChange = ({ type }) => type === 'hall-changed';
  let count = 0;
  guest.socket.on('message', (data) => {
    if (isChange(JSON.parse(data))) count++;
  });
  await ada.send('PUT', '/api/session/look', { body: LOOK });
  await ada.send('POST', '/api/projects', { body: { url: 'not a link', slot: 0 } });
  await new Promise((resolve) => {
    setTimeout(resolve, 500);
  });
  assert.equal(count, 0);
  await ada.send('POST', '/api/projects', { body: { url: 'github.com/ada/live', slot: 0 } });
  await guest.waitFor(isChange);
  guest.socket.close();
});
