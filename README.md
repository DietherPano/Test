# Hall of Achievements

A walkable pixel-art museum where people put their GitHub projects on display and like each other's work.

    npm install
    npm run dev      # http://localhost:4000, reloads as you edit

Needs Node 24 or newer. Anyone can look around and see who else is there. Adding, liking and commenting on projects needs GitHub sign-in.

## Try it without GitHub

    npm run demo     # http://127.0.0.1:4001

This runs the real app with three pretend accounts, sample projects and comments, and two reports to handle. Sign in as `ada` to be an admin. Use a private window to be a second person. Nothing is saved. Links to these made-up projects do not work.

## Set up GitHub sign-in

1. Go to <https://github.com/settings/developers>, then **OAuth Apps > New OAuth App**.
2. Set the homepage URL to `http://localhost:4000` and the callback URL to `http://localhost:4000/auth/github/callback`.
3. Copy `.env.example` to `.env` and paste in the client ID and a new client secret.
4. Restart the server.

For production, run `npm run build` and then `npm start`.

When you deploy, create a second OAuth App for the public address and set `BASE_URL` to it. Use `https`, which also makes the session cookies HTTPS-only.

## Rooms

The main hall has doors to the Web, Games, AI and Mobile rooms. People choose a room when they add a project, and can move it later from the project's window. Admins can move any project.

## Screenshots

Owners can add one picture to each project. The browser shrinks it to at most 1280 pixels and saves it as a JPEG, which also removes hidden details such as a photo's location. The server checks the type and size again. Pictures are kept in the database, so a backup of that file has everything.

People report a bad picture by reporting its project, and admins can remove just the picture.

## Project of the week

The golden pedestal in the main hall shows the project that got the most likes from other people in the last seven days. It is worked out from the likes each time, so there is nothing to schedule. If two are level, the one that got there first wins.

## Notifications

Owners are told when someone else likes or comments on their project. The **Notifications** button shows how many are new. Taking back a like or removing a comment also removes its notification.

## Moderation

Anyone signed in can report a project or a comment. Admins get a **Reports** button to keep it, remove it or ban the person. A ban signs them out, deletes their projects, likes and comments, and stops them signing in until it is lifted.

To make someone an admin, add their GitHub user ID to `ADMIN_GITHUB_IDS` in `.env` and restart. The ID is the `id` number at `https://api.github.com/users/USERNAME`.

Limits on how often people can do things are in `server/middleware/rate-limits.js`. If the site runs behind a proxy, set `TRUSTED_PROXIES`, or everyone will share one limit.

## Structure

    client/                 Browser: React for the interface, a canvas for the hall
      src/App.jsx           Puts the page together
      src/components/       What you see: toolbar, dialogs, emote bar
      src/hooks/            State and side effects used by components
      src/store.js          The page's one copy of server data
      src/api.js            All HTTP calls
      src/directory.js      How the directory searches, filters and sorts
      src/live/             The WebSocket connection
      src/game/             The isometric view (projection.js), movement, layout, input, other visitors and drawing. No React
      src/art/              Pixel art and the bitmap font, drawn in code
    server/                 Node, Express and SQLite
      index.js, dev.js      Entry points for production and development
      create-server.js      Wires everything together
      routes/               HTTP only: reads the request, sends the response
      services/             The rules: who may do what, and what counts as valid
      repositories/         All SQL, one file per main table
      live/                 Who is in the hall right now. Kept in memory
      clients/              Calls to other systems (GitHub)
      middleware/           Sessions, security checks, error responses
      database/migrations/  Database changes, applied in order at startup
      lib/                  Small helpers
    shared/                 Rules both sides need: character options, live messages
    scripts/                demo.js, the pretend hall
    test/                   Mirrors the above; helpers/ has a stand-in GitHub

## Conventions

- **One direction.** Routes call services, and services call repositories. Never skip a layer or call back up.
- **Pass dependencies in.** Files export `createSomething({ ... })` functions. Only `start.js` reads the environment, through `config.js`.
- **React stays out of the game.** Components call methods on the game object, and the game reports back through callbacks.
- **Errors.** Throw `HttpError` for anything the visitor should read. Everything else is logged and shown as a generic message.
- **Database changes.** Add a numbered file to `migrations/`. Never edit one that has already run anywhere.
- **New rooms.** Add it to `shared/rooms.js`, give it doors in `client/src/game/doors.js`, colors in `client/src/art/room-themes.js` and a prop in `client/src/art/decor.js`.
- **New hairstyles, hats and glasses.** Add the name to `shared/character.js` and its picture to `client/src/art/hairstyles.js` or `accessories.js`.
- **New achievements.** Add it to `shared/achievements.js`, give it a rule in `achievement-service.js` and a badge in `client/src/art/badges.js`.
- **Names.** Files are `kebab-case`, except components (`Dialog.jsx`) and hooks (`useLook.js`); functions are verbs, and booleans start with `is` or `has`.
- **Before committing,** run `npm run format`, `npm run lint` and `npm test`. Lint also limits file length, nesting and complexity.

## API

| Route                                         | Does                                                                  | Needs sign-in |
| --------------------------------------------- | --------------------------------------------------------------------- | ------------- |
| `GET /api/session`                            | Who is signed in                                                      |               |
| `GET /auth/github`                            | Starts sign-in                                                        |               |
| `POST /auth/sign-out`                         | Signs out                                                             |               |
| `PUT /api/session/look`                       | Saves your character                                                  | Yes           |
| `PUT /api/session/achievements/:id/seen`      | Stops announcing an achievement                                       | Yes           |
| `GET /api/people/:login`                      | Someone's projects and achievements                                   |               |
| `GET /api/moderation`                         | Reported projects and comments, and banned people                     | Admin         |
| `DELETE /api/moderation/projects/:id/reports` | Dismisses the reports on a project                                    | Admin         |
| `DELETE /api/moderation/comments/:id/reports` | Dismisses the reports on a comment                                    | Admin         |
| `PUT` / `DELETE /api/moderation/bans/:userId` | Bans someone / lifts a ban                                            | Admin         |
| `GET /api/notifications`                      | Your 50 newest notifications                                          | Yes           |
| `PUT /api/notifications/read`                 | Marks yours as read, up to `{ lastId }`                               | Yes           |
| `GET /api/projects`                           | Lists projects and the number of pedestals in each room               |               |
| `POST /api/projects`                          | Adds one: `{ url, room, slot, note }`                                 | Yes           |
| `PUT /api/projects/:id/room`                  | Moves your own project, or any if you are an admin: `{ room }`        | Yes           |
| `DELETE /api/projects/:id`                    | Removes your own project, or any if you are an admin                  | Yes           |
| `GET /api/projects/:id/screenshot`            | Its picture                                                           |               |
| `PUT /api/projects/:id/screenshot`            | Adds or replaces your own project's picture. The body is a JPEG       | Yes           |
| `DELETE /api/projects/:id/screenshot`         | Removes the picture from your own project, or any if you are an admin | Yes           |
| `PUT /api/projects/:id/visit`                 | Remembers that you opened a project                                   | Yes           |
| `POST /api/projects/:id/reports`              | Reports it: `{ reason, details }`                                     | Yes           |
| `PUT` / `DELETE /api/projects/:id/like`       | Likes / unlikes                                                       | Yes           |
| `GET /api/projects/:id/comments?limit=10`     | Its newest comments, newest first                                     |               |
| `POST /api/projects/:id/comments`             | Adds one: `{ body }`                                                  | Yes           |
| `DELETE /api/comments/:id`                    | Removes your own, any on your project, or any if you are an admin     | Yes           |
| `POST /api/comments/:id/reports`              | Reports it: `{ reason, details }`                                     | Yes           |

`/live` is a WebSocket. Its messages are described in `shared/live-protocol.js`.

## Known limits

- Live visitors and rate limits are kept in memory, so the site must run as a single server process.
- You can add repositories from your own account, but not ones owned by an organization.
