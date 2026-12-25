import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filterChoices, findFreeSlot, planTour } from '../../client/src/projects.js';

test('finds a pedestal for a new project', () => {
  const taken = [
    { room: 'main', slot: 0 },
    { room: 'main', slot: 1 },
    { room: 'web', slot: 2 },
  ];
  const hall = { rooms: { main: 4, web: 4 }, projects: taken };
  assert.equal(findFreeSlot(hall, 'main', 3), 3, 'the nearby one if it is free');
  assert.equal(findFreeSlot(hall, 'main', 1), 2, 'otherwise the first free one');
  assert.equal(findFreeSlot(hall, 'main'), 2);
  assert.equal(findFreeSlot(hall, 'web'), 0, 'other rooms do not matter');
  assert.equal(findFreeSlot({ rooms: {}, projects: [] }, 'main'), null, 'still loading');
});

test('searching the choices keeps the chosen one', () => {
  const choices = [
    { url: 'a', repo: 'engine', description: 'Fast', language: 'Rust' },
    { url: 'b', repo: 'notes', description: null, language: null },
    { url: 'c', repo: null, description: null, language: null },
  ];
  const urls = (search, chosen) => filterChoices(choices, search, chosen).map(({ url }) => url);
  assert.deepEqual(urls('', ''), ['a', 'b', 'c']);
  assert.deepEqual(urls('RUST fast', ''), ['a']);
  assert.deepEqual(urls('profile', 'b'), ['b', 'c']);
});

test('a tour goes room by room and shows the most liked first', () => {
  const projects = [
    { id: 1, room: 'games', likes: 9 },
    { id: 2, room: 'main', likes: 1 },
    { id: 3, room: 'main', likes: 4 },
    { id: 4, room: 'main', likes: 1 },
  ];
  assert.deepEqual(
    planTour(projects).map(({ id }) => id),
    [3, 2, 4, 1],
  );
});
