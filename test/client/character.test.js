import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GLASSES, HATS } from '../../client/src/art/accessories.js';
import { HAIRSTYLES } from '../../client/src/art/hairstyles.js';
import { DEFAULT_LOOK, LOOK_SHAPES, createRandomLook, toLook } from '../../shared/character.js';

const OLD_LOOK = { hair: 'red', skin: 'honey', outfit: 'blue' };

test('characters saved before hairstyles existed keep their colors', () => {
  const look = toLook(OLD_LOOK);
  assert.deepEqual(look, { ...OLD_LOOK, hairstyle: 'short', hat: 'none', glasses: 'none' });
});

test('only known choices make a character, and extras are dropped', () => {
  for (const bad of [null, 'x', {}, { ...OLD_LOOK, hat: 'constructor' }, { ...OLD_LOOK, hat: 1 }]) {
    assert.equal(toLook(bad), null);
  }
  assert.equal('extra' in toLook({ ...OLD_LOOK, extra: 1 }), false);
  assert.deepEqual(toLook(DEFAULT_LOOK), DEFAULT_LOOK);
  for (let i = 0; i < 50; i++) assert.ok(toLook(createRandomLook()));
});

test('every hairstyle, hat and pair of glasses has art that fits the character', () => {
  const art = { hairstyle: HAIRSTYLES, hat: HATS, glasses: GLASSES };
  for (const [part, names] of Object.entries(LOOK_SHAPES)) {
    assert.deepEqual(Object.keys(art[part]).sort(), [...names].sort());
    const layers = Object.values(art[part]).flatMap(({ front, back, underHat }) =>
      [front, back, underHat].filter(Boolean),
    );
    for (const { top, rows } of layers) {
      assert.ok(top + rows.length <= 24);
      assert.ok(rows.every((row) => row.length === 20));
    }
  }
});
