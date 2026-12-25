import path from 'node:path';

/** Reads settings from environment variables, failing early on mistakes. */
export function loadConfig(env = process.env) {
  const port = Number(env.PORT || 4000);
  if (!Number.isInteger(port)) throw new Error('PORT must be a whole number.');

  const clientId = env.GITHUB_CLIENT_ID || null;
  const clientSecret = env.GITHUB_CLIENT_SECRET || null;
  if (Boolean(clientId) !== Boolean(clientSecret)) {
    throw new Error('Set both GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET, or neither.');
  }

  return {
    port,
    host: env.HOST || '127.0.0.1',
    baseUrl: new URL(env.BASE_URL || `http://localhost:${port}`).origin,
    databasePath: path.resolve(env.DATABASE_PATH || 'data/hall.db'),
    github: { clientId, clientSecret },
  };
}
