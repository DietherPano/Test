import { HttpError } from '../lib/http-error.js';

const TIMEOUT_MS = 5000;
const REPOSITORIES_PER_PAGE = 100;
const MAX_REPOSITORY_PAGES = 3;
const UNAVAILABLE = 'GitHub is not answering right now. Try again in a minute.';

/** Talks to GitHub. The URLs are parameters so tests can point at a stand-in server. */
export function createGitHubClient({
  clientId,
  clientSecret,
  webUrl = 'https://github.com',
  apiUrl = 'https://api.github.com',
}) {
  const isConfigured = Boolean(clientId && clientSecret);
  // Signing lookups with the app's own credentials raises GitHub's hourly limit from 60 to 5,000.
  const appAuthorization = isConfigured
    ? `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`
    : undefined;

  async function send(url, { headers, ...options } = {}) {
    let response;
    try {
      response = await fetch(url, {
        ...options,
        headers: { 'User-Agent': 'hall-of-achievements', ...headers },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      throw new HttpError(503, UNAVAILABLE, { cause: error });
    }
    if (response.status === 404) {
      throw new HttpError(404, 'GitHub has no public page at that link.');
    }
    if (!response.ok) throw new HttpError(503, UNAVAILABLE);
    return response.json();
  }

  function callApi(route, authorization) {
    return send(`${apiUrl}${route}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        ...(authorization && { Authorization: authorization }),
      },
    });
  }

  /** Where to send someone to sign in. No scopes: we only learn their public identity. */
  function buildAuthorizeUrl({ state, codeChallenge, redirectUri }) {
    const query = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });
    return `${webUrl}/login/oauth/authorize?${query}`;
  }

  /** Swaps a sign-in code for the person's identity. The access token is used once, never kept. */
  async function fetchUserByCode({ code, codeVerifier, redirectUri }) {
    const grant = await send(`${webUrl}/login/oauth/access_token`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        code_verifier: codeVerifier,
        redirect_uri: redirectUri,
      }),
    });
    // GitHub reports a bad code with status 200 and an error field.
    if (!grant.access_token) {
      throw new HttpError(400, 'GitHub did not accept that sign-in.', { cause: grant.error });
    }
    const user = await callApi('/user', `Bearer ${grant.access_token}`);
    return { githubId: user.id, login: user.login };
  }

  /** Looks up public details of a repository, or of a profile when repo is null. */
  async function fetchProject({ owner, repo }) {
    if (!repo) {
      const profile = await callApi(`/users/${owner}`, appAuthorization);
      return {
        ownerId: profile.id,
        owner: profile.login,
        repo: null,
        description: profile.bio,
        language: null,
        stars: null,
      };
    }
    const data = await callApi(`/repos/${owner}/${repo}`, appAuthorization);
    return {
      ownerId: data.owner.id,
      owner: data.owner.login,
      repo: data.name,
      description: data.description,
      language: data.language,
      stars: data.stargazers_count,
    };
  }

  /** Lists the newest public repositories of an account, most recently changed first. */
  async function fetchRepositories(login) {
    const repositories = [];
    for (let page = 1; page <= MAX_REPOSITORY_PAGES; page++) {
      const query = new URLSearchParams({
        type: 'owner',
        sort: 'pushed',
        per_page: REPOSITORIES_PER_PAGE,
        page,
      });
      const batch = await callApi(
        `/users/${encodeURIComponent(login)}/repos?${query}`,
        appAuthorization,
      );
      repositories.push(...batch);
      if (batch.length < REPOSITORIES_PER_PAGE) break;
    }
    return repositories.map((data) => ({
      ownerId: data.owner.id,
      owner: data.owner.login,
      repo: data.name,
      description: data.description,
      language: data.language,
      isFork: data.fork,
    }));
  }

  return { isConfigured, buildAuthorizeUrl, fetchUserByCode, fetchProject, fetchRepositories };
}
