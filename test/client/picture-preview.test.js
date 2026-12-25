import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeCard } from '../../client/src/game/picture-preview.js';

const card = { width: 200, height: 130 };
const view = { width: 1000, height: 700 };

test('a picture hangs above its stand when there is room', () => {
  const stand = { left: 400, right: 500, top: 300 };
  assert.deepEqual(placeCard({ stand, visitorX: 420, card, view }), { left: 350, top: 170 });
});

test('otherwise it goes on the side away from the visitor', () => {
  const stand = { left: 400, right: 500, top: 100 };
  assert.deepEqual(placeCard({ stand, visitorX: 420, card, view }), { left: 500, top: 100 });
  assert.deepEqual(placeCard({ stand, visitorX: 480, card, view }), { left: 200, top: 100 });
});

test('it never leaves the page', () => {
  const stand = { left: 960, right: 1060, top: -50 };
  assert.deepEqual(placeCard({ stand, visitorX: 900, card, view }), { left: 792, top: 8 });
});
