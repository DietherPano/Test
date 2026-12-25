import { randomUUID } from 'node:crypto';
import proxyAddr from 'proxy-addr';
import { WebSocketServer } from 'ws';
import { LIVE_PATH, UPDATE_INTERVAL_MS } from '../../shared/live-protocol.js';
import { isSameOrigin } from '../lib/same-origin.js';
import { readSessionToken } from '../middleware/session.js';
import { createVisitorRoom } from './visitor-room.js';

const MAX_CONNECTIONS = 200;
// Schools and offices often share one address.
const MAX_CONNECTIONS_PER_ADDRESS = 60;
const MAX_MESSAGE_BYTES = 512;
const MAX_MESSAGES_PER_SECOND = 40;
const HEALTH_CHECK_MS = 30_000;
// A burst of likes becomes one announcement.
const ANNOUNCE_DELAY_MS = 300;
// Every announcement makes every page fetch the hall, so leave time between them.
const ANNOUNCE_GAP_MS = 3000;
const CLOSE_POLICY_VIOLATION = 1008;
const CLOSE_TRY_LATER = 1013;

function parseMessage(data) {
  try {
    return JSON.parse(data) ?? {};
  } catch {
    return {};
  }
}

/** Shares visitors' positions and emotes over WebSockets on the given HTTP server. */
export function attachLiveServer(httpServer, { authService, trustProxy }) {
  const room = createVisitorRoom();
  const sockets = new WebSocketServer({
    server: httpServer,
    path: LIVE_PATH,
    maxPayload: MAX_MESSAGE_BYTES,
    verifyClient: ({ req }) => isSameOrigin(req),
  });

  function handleMessage(socket, visitor, message) {
    if (message.type === 'emote') {
      room.emote(visitor.id, message.emote);
      return;
    }
    if (message.type !== 'state') return;
    const isNew = !room.has(visitor.id);
    if (room.setState(visitor.id, visitor.name, message.state) && isNew) {
      socket.send(JSON.stringify({ type: 'welcome', id: visitor.id, visitors: room.list() }));
    }
  }

  function sendToAll(content) {
    const message = JSON.stringify(content);
    for (const socket of sockets.clients) {
      if (socket.readyState === socket.OPEN) socket.send(message);
    }
  }

  function broadcastUpdate() {
    const update = room.takeUpdate();
    if (!update) return;
    sendToAll({ type: 'update', ...update });
  }

  let announceTimer = null;
  let nextAnnouncement = 0;
  function announceHallChange() {
    const delay = Math.max(ANNOUNCE_DELAY_MS, nextAnnouncement - Date.now());
    announceTimer ??= setTimeout(() => {
      announceTimer = null;
      nextAnnouncement = Date.now() + ANNOUNCE_GAP_MS;
      sendToAll({ type: 'hall-changed' });
    }, delay);
  }

  /** Drops connections that did not answer the last ping, such as a phone that lost signal. */
  function checkHealth() {
    for (const socket of sockets.clients) {
      if (!socket.isAlive) {
        socket.terminate();
        continue;
      }
      socket.isAlive = false;
      socket.ping();
    }
  }

  function isFull(address) {
    const fromSameAddress = [...sockets.clients].filter((client) => client.address === address);
    return (
      sockets.clients.size > MAX_CONNECTIONS || fromSameAddress.length > MAX_CONNECTIONS_PER_ADDRESS
    );
  }

  sockets.on('connection', (socket, req) => {
    socket.on('error', () => socket.terminate());
    socket.address = proxyAddr(req, trustProxy);
    if (isFull(socket.address)) {
      socket.close(CLOSE_TRY_LATER, 'The hall is full.');
      return;
    }
    const user = authService.findUser(readSessionToken(req));
    const visitor = { id: randomUUID(), name: user?.login ?? null };
    socket.userId = user?.id;
    const budget = { second: 0, used: 0 };

    socket.isAlive = true;
    socket.on('pong', () => {
      socket.isAlive = true;
    });
    socket.on('close', () => room.leave(visitor.id));
    socket.on('message', (data) => {
      const second = Math.floor(Date.now() / 1000);
      if (budget.second !== second) Object.assign(budget, { second, used: 0 });
      budget.used++;
      if (budget.used > MAX_MESSAGES_PER_SECOND) {
        socket.close(CLOSE_POLICY_VIOLATION, 'Too many messages.');
        return;
      }
      handleMessage(socket, visitor, parseMessage(data));
    });
  });

  const timers = [
    setInterval(broadcastUpdate, UPDATE_INTERVAL_MS),
    setInterval(checkHealth, HEALTH_CHECK_MS),
  ];

  return {
    announceHallChange,
    disconnectUser(userId) {
      for (const socket of sockets.clients) {
        if (socket.userId === userId) socket.close(CLOSE_POLICY_VIOLATION, 'Banned.');
      }
    },
    close() {
      timers.forEach(clearInterval);
      clearTimeout(announceTimer);
      for (const socket of sockets.clients) socket.terminate();
      sockets.close();
    },
  };
}
