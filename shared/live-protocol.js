// Messages on the live connection. All are JSON.
//
// Browser to server:
//   { type: 'state', state: { room, x, y, direction, isMoving, look } }  the first joins the hall
//   { type: 'emote', emote }
// Server to browser:
//   { type: 'welcome', id, visitors }       your id, and everyone in every room
//   { type: 'update', visitors, left }      whoever changed, and the ids of whoever left
//   { type: 'hall-changed' }                projects, likes or comments changed: fetch them again

export const LIVE_PATH = '/live';
export const UPDATE_INTERVAL_MS = 100;
// Which way someone faces on screen.
export const DIRECTIONS = ['up-left', 'up-right', 'down-left', 'down-right'];
export const EMOTES = ['wave', 'clap', 'heart'];
