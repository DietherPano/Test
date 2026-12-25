import { LIVE_PATH, UPDATE_INTERVAL_MS } from '../../../shared/live-protocol.js';

const FIRST_RETRY_MS = 1000;
const MAX_RETRY_MS = 30_000;

/**
 * Keeps a live connection open, reconnecting with growing pauses if it drops.
 * `onHallChange` runs when anyone changed a project, a like or a comment.
 */
export function createLiveConnection({ getState, onUpdate, onHallChange, onDisconnect }) {
  const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${LIVE_PATH}`;
  let socket;
  let ownId;
  let lastSent;
  let retryTimer;
  let retryMs = FIRST_RETRY_MS;
  let isClosed = false;

  function send(message) {
    if (socket.readyState === WebSocket.OPEN) socket.send(message);
  }

  /** Sends our position and look, but only when they changed. */
  function sendState() {
    if (socket.readyState !== WebSocket.OPEN) return;
    const message = JSON.stringify({ type: 'state', state: getState() });
    if (message === lastSent) return;
    lastSent = message;
    send(message);
  }

  function handleMessage({ data }) {
    if (isClosed) return;
    const message = JSON.parse(data);
    if (message.type === 'hall-changed') {
      onHallChange();
      return;
    }
    if (message.type === 'welcome') {
      ownId = message.id;
      retryMs = FIRST_RETRY_MS;
    }
    // The welcome lists everyone, so updates that arrive before it can be skipped.
    if (!ownId) return;
    onUpdate({
      visitors: message.visitors.filter((visitor) => visitor.id !== ownId),
      left: message.left ?? [],
    });
  }

  function handleClose() {
    if (isClosed) return;
    onDisconnect();
    retryTimer = setTimeout(connect, retryMs);
    retryMs = Math.min(retryMs * 2, MAX_RETRY_MS);
  }

  function connect() {
    ownId = null;
    lastSent = null;
    socket = new WebSocket(url);
    socket.addEventListener('message', handleMessage);
    socket.addEventListener('close', handleClose);
  }

  /**
   * Browsers may keep a page alive for the Back button, so leave the hall ourselves. If the
   * person does come back, the close event runs then and reconnects.
   */
  function leavePage() {
    socket.close();
  }

  connect();
  addEventListener('pagehide', leavePage);
  const sendTimer = setInterval(sendState, UPDATE_INTERVAL_MS);

  return {
    sendEmote: (emote) => send(JSON.stringify({ type: 'emote', emote })),
    close() {
      isClosed = true;
      removeEventListener('pagehide', leavePage);
      clearInterval(sendTimer);
      clearTimeout(retryTimer);
      socket.close();
      onDisconnect();
    },
  };
}
