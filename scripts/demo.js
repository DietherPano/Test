// Runs the real app with pretend GitHub accounts and sample projects, for trying things out.
// Everything is kept in memory and is gone when it stops.
import { createViteClient } from '../server/vite-client.js';
import { createVisitor, startApp } from '../test/helpers/start-app.js';

const PORT = 4001;
const ADMIN_GITHUB_ID = 1; // ada
const FAN_COUNT = 9;
const PROJECTS = {
  ada: [
    ['engine', 'main', 'My first real program.'],
    ['notes', 'web', ''],
    ['compiler', 'main', 'Took three rewrites.'],
  ],
  bob: [
    ['robot', 'main', 'It walks! Mostly.'],
    ['weather', 'mobile', 'Forecasts for my balcony.'],
    ['chess', 'games', ''],
  ],
  eve: [
    ['prize-winner', 'web', 'CLICK HERE to win a FREE phone!!!'],
    ['cipher', 'main', 'Secret messages for friends.'],
  ],
};
const LANGUAGES = {
  engine: 'Rust',
  notes: 'TypeScript',
  compiler: 'Rust',
  robot: 'Python',
  weather: 'Python',
  cipher: 'Go',
};
const COMMENTS = [
  ['ada', 'robot', 'The walking animation is great. How long did it take?'],
  ['bob', 'robot', 'Two weekends, and one broken table.'],
  ['eve', 'robot', 'Get 10,000 followers TODAY, ask me how!!!'],
  ['bob', 'compiler', 'Three rewrites is the normal number.'],
];

async function addSampleData(app) {
  const visitors = {};
  const ids = {};
  const nextSlots = {};
  for (const [login, projects] of Object.entries(PROJECTS)) {
    app.fakeGitHub.currentLogin = login;
    visitors[login] = createVisitor(app.url);
    await visitors[login].signIn();
    for (const [repo, room, note] of projects) {
      const slot = nextSlots[room] ?? 0;
      nextSlots[room] = slot + 1;
      const body = { url: `github.com/${login}/${repo}`, note, room, slot };
      const { data } = await visitors[login].send('POST', '/api/projects', { body });
      ids[repo] = data.projects.find((project) => project.repo === repo).id;
    }
  }

  // The stand-in GitHub calls everything JavaScript.
  const setLanguage = app.db.prepare('UPDATE projects SET language = ? WHERE id = ?');
  for (const [repo, language] of Object.entries(LANGUAGES)) setLanguage.run(language, ids[repo]);

  for (const [login, repo, body] of COMMENTS) {
    await visitors[login].send('POST', `/api/projects/${ids[repo]}/comments`, { body: { body } });
  }

  await visitors.bob.send('PUT', `/api/projects/${ids.engine}/like`);
  await visitors.eve.send('PUT', `/api/projects/${ids.notes}/like`);

  // Nine more people like the robot, so one more like turns its trophy gold.
  for (let fan = 1; fan <= FAN_COUNT; fan++) {
    const { lastInsertRowid: userId } = app.db
      .prepare('INSERT INTO users (github_id, login) VALUES (?, ?)')
      .run(1000 + fan, `fan-${fan}`);
    app.db.prepare('INSERT INTO likes (project_id, user_id) VALUES (?, ?)').run(ids.robot, userId);
  }
  await visitors.bob.send('POST', `/api/projects/${ids['prize-winner']}/reports`, {
    body: { reason: 'spam', details: 'There is no phone.' },
  });
  const spam = app.db.prepare("SELECT id FROM comments WHERE body LIKE 'Get 10,000%'").get();
  await visitors.bob.send('POST', `/api/comments/${spam.id}/reports`, {
    body: { reason: 'spam' },
  });
}

const app = await startApp({
  port: PORT,
  serveClient: await createViteClient(),
  adminGitHubIds: [ADMIN_GITHUB_ID],
});
await addSampleData(app);
app.fakeGitHub.letPeopleChoose();

console.log(`
Demo hall is open at ${app.url}

  Sign in as ada (admin), bob or eve. No password, and GitHub is not involved.
  To be two people at once, open a second window in private mode.
  Stop with Ctrl+C. Nothing is saved.
`);
