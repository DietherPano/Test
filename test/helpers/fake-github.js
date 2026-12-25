import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import express from 'express';

export const CREDENTIALS = { clientId: 'test-client', clientSecret: 'test-secret' };

const USERS = { ada: 1, bob: 2, eve: 3 };
const REPOSITORIES = [
  'engine',
  'website',
  'notes',
  'garden-planner',
  'compiler',
  'dotfiles',
  'recipes',
];

function renderAccountPage(query) {
  const links = Object.keys(USERS).map((login) => {
    const address = new URLSearchParams({ ...query, login });
    return `<p><a href="?${address.toString().replaceAll('&', '&amp;')}">${login}</a></p>`;
  });
  return `<!doctype html><meta name="viewport" content="width=device-width"><title>Demo sign-in</title>
    <style>body { font: 20px/1.6 monospace; padding: 24px; }</style>
    <h1>Who are you?</h1><p>This stands in for GitHub in the demo.</p>${links.join('')}`;
}

/**
 * A stand-in for GitHub's sign-in and API. Approves every sign-in as `currentLogin`, until
 * `letPeopleChoose()` makes it ask instead.
 */
export async function startFakeGitHub() {
  const grants = new Map();
  const tokens = new Map();
  const fake = { currentLogin: 'ada' };
  let isAsking = false;
  fake.letPeopleChoose = () => {
    isAsking = true;
  };
  const app = express();

  app.get('/login/oauth/authorize', (req, res) => {
    const { redirect_uri: redirectUri, state, code_challenge: challenge } = req.query;
    if (isAsking && !Object.hasOwn(USERS, req.query.login ?? '')) {
      res.send(renderAccountPage(req.query));
      return;
    }
    const code = randomUUID();
    const login = isAsking ? req.query.login : fake.currentLogin;
    grants.set(code, { login, challenge, redirectUri });
    res.redirect(`${redirectUri}?${new URLSearchParams({ code, state })}`);
  });

  app.post('/login/oauth/access_token', express.json(), (req, res) => {
    const grant = grants.get(req.body.code);
    grants.delete(req.body.code);
    const challenge = createHash('sha256').update(req.body.code_verifier).digest('base64url');
    const isValid =
      grant?.challenge === challenge &&
      grant.redirectUri === req.body.redirect_uri &&
      req.body.client_id === CREDENTIALS.clientId &&
      req.body.client_secret === CREDENTIALS.clientSecret;
    if (!isValid) {
      res.json({ error: 'bad_verification_code' });
      return;
    }
    const token = randomUUID();
    tokens.set(token, grant.login);
    res.json({ access_token: token });
  });

  app.get('/user', (req, res) => {
    const login = tokens.get(req.headers.authorization?.replace('Bearer ', ''));
    if (login) res.json({ id: USERS[login], login });
    else res.status(401).json({});
  });

  app.get('/users/:login', (req, res) => {
    const login = req.params.login.toLowerCase();
    if (USERS[login]) res.json({ id: USERS[login], login, bio: 'Hello' });
    else res.status(404).json({});
  });

  app.get('/users/:login/repos', (req, res) => {
    const login = req.params.login.toLowerCase();
    const names = fake.repositories ?? REPOSITORIES;
    const start = (req.query.page - 1) * req.query.per_page;
    res.json(
      names.slice(start, start + Number(req.query.per_page)).map((name) => ({
        owner: { id: fake.repositoryOwnerId ?? USERS[login], login },
        name,
        description: `About ${name}`,
        language: 'JavaScript',
        fork: name === 'dotfiles',
      })),
    );
  });

  app.get('/repos/:owner/:repo', (req, res) => {
    const login = req.params.owner.toLowerCase();
    if (!USERS[login] || req.params.repo === 'missing') {
      res.status(404).json({});
      return;
    }
    res.json({
      owner: { id: USERS[login], login },
      name: req.params.repo,
      description: `About ${req.params.repo}`,
      language: 'JavaScript',
      stargazers_count: 7,
    });
  });

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  fake.url = `http://127.0.0.1:${server.address().port}`;
  fake.stop = () => server.close();
  return fake;
}
