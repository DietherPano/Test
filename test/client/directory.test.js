import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_FILTERS, filterProjects, listLanguages } from '../../client/src/directory.js';

const project = (id, owner, repo, details) => ({
  id,
  owner,
  repo,
  addedBy: owner,
  description: null,
  note: '',
  language: null,
  likes: 0,
  ...details,
});
const PROJECTS = [
  project(1, 'ada', 'engine', { language: 'Rust', likes: 2, note: 'My first program' }),
  project(2, 'bob', 'robot', { language: 'Python', likes: 5, description: 'It walks (mostly)' }),
  project(3, 'eve', null),
  project(4, 'bob', 'chess', { language: 'Rust', likes: 2 }),
];
const find = (filters) =>
  filterProjects(PROJECTS, { ...DEFAULT_FILTERS, ...filters }).map(({ id }) => id);

test('sorts by likes, newest or name', () => {
  assert.deepEqual(find({}), [2, 4, 1, 3]);
  assert.deepEqual(find({ sort: 'newest' }), [4, 3, 2, 1]);
  assert.deepEqual(find({ sort: 'name' }), [1, 4, 2, 3]);
  assert.deepEqual(
    PROJECTS.map(({ id }) => id),
    [1, 2, 3, 4],
    'leaves the original list alone',
  );
});

test('searches names, people, descriptions, notes and languages', () => {
  assert.deepEqual(find({ search: 'ROBOT' }), [2]);
  assert.deepEqual(find({ search: 'bob/ch' }), [4]);
  assert.deepEqual(find({ search: 'eve' }), [3]);
  assert.deepEqual(find({ search: '(mostly)' }), [2]);
  assert.deepEqual(find({ search: 'first' }), [1]);
  assert.deepEqual(find({ search: 'python' }), [2]);
});

test('needs every word of the search, in any order', () => {
  assert.deepEqual(find({ search: '  rust   bob ' }), [4]);
  assert.deepEqual(find({ search: 'bob engine' }), []);
  assert.deepEqual(find({ search: '   ' }).length, 4);
});

test('filters by room', () => {
  const projects = [
    { ...PROJECTS[0], room: 'main' },
    { ...PROJECTS[1], room: 'games' },
  ];
  const found = filterProjects(projects, { ...DEFAULT_FILTERS, room: 'games' });
  assert.deepEqual(
    found.map(({ id }) => id),
    [2],
  );
});

test('filters by language together with a search', () => {
  assert.deepEqual(find({ language: 'Rust' }), [4, 1]);
  assert.deepEqual(find({ language: 'Rust', search: 'ada' }), [1]);
  assert.deepEqual(listLanguages(PROJECTS), ['Python', 'Rust']);
});
