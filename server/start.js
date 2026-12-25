import { createGitHubClient } from './clients/github-client.js';
import { loadConfig } from './config.js';
import { createServer } from './create-server.js';
import { openDatabase } from './database/connection.js';

/** Starts the site with settings from the environment. */
export function start({ serveClient }) {
  const config = loadConfig();
  const db = openDatabase(config.databasePath);
  const github = createGitHubClient(config.github);
  const { server } = createServer({
    db,
    github,
    baseUrl: config.baseUrl,
    adminGitHubIds: config.adminGitHubIds,
    trustedProxies: config.trustedProxies,
    serveClient,
  });

  server.listen(config.port, config.host, () => {
    console.log(`Hall of Achievements is open at ${config.baseUrl}`);
    if (!github.isConfigured) {
      console.warn('GitHub sign-in is off. See "Set up GitHub sign-in" in README.md.');
    }
  });
}
