// Messages on the live connection. All are JSON.
//
// Browser to server:
//   { type: 'state', state: { x, y, direction, isMoving, look } }  the first one joins the hall
//   { type: 'emote', emote }
// Server to browser:
//   { type: 'welcome', id, visitors }       your id, and everyone who is here
//   { type: 'update', visitors, left }      whoever changed, and the ids of whoever left

export const LIVE_PATH = '/live';
export const UPDATE_INTERVAL_MS = 100;
// Which way someone faces on screen.
export const DIRECTIONS = ['up-left', 'up-right', 'down-left', 'down-right'];
export const EMOTES = ['wave', 'clap', 'heart'];
