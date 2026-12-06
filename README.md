# MTV UI

The web player for [Minusten.TV](https://minusten.tv): a synchronised watch-party video player.
Everyone watching sees the same moment of the stream.

Built with React 19 (with the React Compiler), Vite, Tailwind CSS v4, dash.js, socket.io and zustand.

## Commands

```sh
bun install
bun dev          # dev server
bun run typecheck
bun run lint
bun run test     # unit and component tests (Vitest); `bun run test:watch` to rerun on save
bun run build    # type-check, then build to dist/
```

The socket connects to `https://minusten.tv`. The `/api` and `/session` requests are relative, so they only work when the page is served from the site itself.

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
