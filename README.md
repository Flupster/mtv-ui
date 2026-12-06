# MTV UI

The web player for [Minusten.TV](https://minusten.tv): a synchronised watch-party video player.
Everyone watching sees the same moment of the stream.

Built with React 19 (with the React Compiler), Vite, Tailwind CSS v4, dash.js, socket.io and zustand.

## Commands

Works with [Bun](https://bun.sh) or with Node.js (22.12+, 24, or 26+) and npm.

| Bun                 | npm                 | What it does                                                   |
| ------------------- | ------------------- | -------------------------------------------------------------- |
| `bun install`       | `npm install`       | Install dependencies                                           |
| `bun dev`           | `npm run dev`       | Dev server                                                     |
| `bun run typecheck` | `npm run typecheck` | Type-check (TypeScript 7)                                      |
| `bun run lint`      | `npm run lint`      | Lint (oxlint)                                                  |
| `bun run format`    | `npm run format`    | Format (oxfmt); `format:check` only reports                    |
| `bun run test`      | `npm test`          | Unit and component tests (Vitest); `test:watch` reruns on save |
| `bun run build`     | `npm run build`     | Type-check, then build to `dist/`                              |

Only `bun.lock` is committed, so npm installs resolve the newest versions allowed by `package.json`.

The socket connects to `https://minusten.tv`. The `/api` requests are relative: in production nginx sends them to the backend, and in dev (and `vite preview`) Vite proxies them to minusten.tv. So in dev they hit the **live** backend; an uploaded subtitle reaches real viewers. `/session` (Discord sign-in) only works on the site itself.

## How it works

- **Playback**: [`src/features/Player/usePlayer.ts`](src/features/Player/usePlayer.ts) sets up dash.js on `https://<server>/<strategy>/stream.mpd`.
  - [`src/features/Player/dash.ts`](src/features/Player/dash.ts) rewrites each manifest so the live transcode plays as a static file (see the comment there).
  - Servers are listed in [`src/config/servers.ts`](src/config/servers.ts).
  - `dash` is the low-bandwidth "Dialup" stream and `remux` is the original quality.
- **Sync**: the server sends a shared start time. [`src/features/Sync/syncer.ts`](src/features/Sync/syncer.ts) estimates the server clock offset (NTP-style pings) and works out where the stream should be.
  - [`src/features/Sync/SyncController.tsx`](src/features/Sync/SyncController.tsx) checks every second. It seeks if playback is more than 5 s off, and otherwise nudges the playback rate.
- **Layout**: each feature lives in [`src/features/`](src/features/) with its own components and zustand store. Shared pieces are in `components/ui`, `hooks`, `lib`, `config` and `types`. Import across folders with `@/…`.
- **Not-live screens**: [`src/features/NotLive/Screens/`](src/features/NotLive/Screens/) has one folder per screen shown while nothing is playing.
- **State**: Player settings (server, quality, volume, subtitle size and position) persist in localStorage.

## Tests

Tests sit next to the code they test, as `*.test.ts(x)`. They run on [Vitest](https://vitest.dev) with
[React Testing Library](https://testing-library.com/react) in a fake DOM (happy-dom).
[`src/test/`](src/test/) has the shared helpers:

- `mockSocket.ts`: a stand-in for `@/lib/socket`, which would otherwise connect to minusten.tv on import.
- `player.tsx`: a fake dash.js player, and `renderWithPlayer` to render inside the player context.

## Shortcuts

Press `?` in the player for the full list. Admin-only shortcuts appear when you're signed in as an admin.
