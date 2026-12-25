const OWNER_PATTERN = /^[a-z\d](?:[a-z\d-]{0,38})$/i;
const REPO_PATTERN = /^(?!\.+$)[\w.-]{1,100}$/;
const GITHUB_HOSTS = ['github.com', 'www.github.com'];

/**
 * Reads a link to a repository or profile. Returns { owner, repo }, where repo is null for a
 * profile, or null if the text is not a GitHub link.
 */
export function parseGitHubUrl(input) {
  const text = String(input ?? '').trim();
  const url = URL.parse(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  if (!url || !GITHUB_HOSTS.includes(url.hostname)) return null;

  const [owner = '', repoPart] = url.pathname.split('/').filter(Boolean);
  if (!OWNER_PATTERN.test(owner)) return null;
  if (!repoPart) return { owner, repo: null };

  const repo = repoPart.replace(/\.git$/i, '');
  return REPO_PATTERN.test(repo) ? { owner, repo } : null;
}

export function buildGitHubUrl({ owner, repo }) {
  return `https://github.com/${owner}${repo ? `/${repo}` : ''}`;
}
