import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseGitHubUrl } from '../../server/lib/github-url.js';

test('reads repository and profile links', () => {
  const engine = { owner: 'ada', repo: 'engine' };
  assert.deepEqual(parseGitHubUrl('github.com/ada/engine.git'), engine);
  assert.deepEqual(parseGitHubUrl('https://github.com/ada/engine/tree/main'), engine);
  assert.deepEqual(parseGitHubUrl('https://www.github.com/ada'), { owner: 'ada', repo: null });
});

test('rejects anything that is not a GitHub link', () => {
  const links = [
    undefined,
    '',
    'javascript:alert(1)',
    'https://github.com.evil.io/a/b',
    'https://github.com/',
    'https://github.com/ada/..%2f',
    'https://gitlab.com/a/b',
  ];
  for (const link of links) assert.equal(parseGitHubUrl(link), null, link);
});
