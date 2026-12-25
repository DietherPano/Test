import path from 'node:path';

function readWholeNumber(env, name, fallback) {
  const value = Number(env[name] || fallback);
  if (!Number.isInteger(value) || value < 0) throw new Error(`${name} must be a whole number.`);
  return value;
}

function readIds(text = '') {
  const parts = text.split(',').map((part) => part.trim());
  const ids = parts.filter(Boolean).map(Number);
  if (!ids.every((id) => Number.isSafeInteger(id) && id > 0)) {
    throw new Error('ADMIN_GITHUB_IDS must be numbers separated by commas, not usernames.');
  }
  return ids;
}

function readGitHubCredentials(env) {
  const clientId = env.GITHUB_CLIENT_ID || null;
  const clientSecret = env.GITHUB_CLIENT_SECRET || null;
  if (Boolean(clientId) !== Boolean(clientSecret)) {
    throw new Error('Set both GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET, or neither.');
  }
  return { clientId, clientSecret };
}

/** Reads settings from environment variables, failing early on mistakes. */
export function loadConfig(env = process.env) {
  const port = readWholeNumber(env, 'PORT', 4000);
  return {
    port,
    host: env.HOST || '127.0.0.1',
    baseUrl: new URL(env.BASE_URL || `http://localhost:${port}`).origin,
    databasePath: path.resolve(env.DATABASE_PATH || 'data/hall.db'),
    trustedProxies: readWholeNumber(env, 'TRUSTED_PROXIES', 0),
    adminGitHubIds: readIds(env.ADMIN_GITHUB_IDS),
    github: readGitHubCredentials(env),
  };
}
