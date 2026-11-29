# Empire Tycoon

A Monopoly-inspired board game for the browser. Play online with friends in a private lobby or pass a single device around the table in local hot-seat mode.

Built as a TypeScript monorepo with React, Node.js, Socket.IO, and a framework-free game engine.

## Features

- **Classic 40-tile board** — properties, railroads, utilities, taxes, Chance, Community Chest, Jail, Free Parking, and GO.
- **Full property economy** — buy, build houses and hotels with the even-build rule, mortgage, and unmortgage.
- **Rent rules** — color-group rent, railroad counts, and dice-based utility rent.
- **Jail mechanics** — pay the fine, use a Get Out of Jail Free card, or roll for doubles.
- **Auctions and trading** — auction declined properties or trade properties and cash with other players.
- **Bankruptcy and elimination** — the last solvent player wins.
- **Two game modes** — online multiplayer over Socket.IO or local pass-and-play.
- **Private lobbies** — create or join with a six-character code, chat, and reconnect after a refresh.
- **Configurable house rules** — starting cash, house and hotel limits, Free Parking jackpot, double salary on GO, and auctions on or off.
- **Responsive game UI** — desktop, tablet, and mobile layouts with animated dice and tile-by-tile token movement.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Language | TypeScript 5.9 |
| Client | React 19, Vite 6, Tailwind CSS 3, Zustand 5, Framer Motion 12, React Router 7, Socket.IO client 4 |
| Server | Node.js, Express 5, Socket.IO 4, dotenv |
| Shared packages | `@monopoly/shared` (types, constants, board, cards), `@monopoly/game-engine` (pure rules), `@monopoly/config` (default settings) |
| Tooling | pnpm 10 workspaces, ESLint 9, Prettier 3, Vitest 3 |

## Repository layout

```text
apps/
  client/       React single-page app (home, lobby, online game, local setup/game)
  server/       Express + Socket.IO server (lobbies, sessions, real-time game sync)
packages/
  shared/       Shared types, constants, board layout, and card decks
  game-engine/  Framework-free game rules (dice, movement, rent, auctions, trades)
  config/       Default game settings used by the server and local client
```

## Requirements

- **Node.js 22 or newer**
- **pnpm 10** (the repo pins `pnpm@10.0.0` through `packageManager`)

If pnpm is not installed, enable it with Corepack:

```bash
corepack enable
```

## Setup

Install dependencies and build every workspace package:

```bash
pnpm setup
```

`pnpm setup` is equivalent to `pnpm install && pnpm build`. You only need it on the first checkout, or after changing dependencies.

## Development

```bash
pnpm dev
```

This builds the shared packages once, then starts:

- the API and Socket.IO server at `http://localhost:4000`
- the Vite client at `http://localhost:3000`
- TypeScript watchers for `packages/shared`, `packages/config`, and `packages/game-engine`

The Vite dev server proxies `/api` and `/socket.io` to the server, so the browser can use same-origin requests. Open `http://localhost:3000`.

To join from another device on your network, use the host machine's LAN address on port `3000`. Vite runs with `--host`, and the proxy keeps API and socket traffic on the same origin.

## Environment variables

Copy the example files when you need to override defaults.

### Server — `apps/server/.env`

```bash
cp apps/server/.env.example apps/server/.env
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | HTTP and Socket.IO port |
| `CLIENT_URL` | `http://localhost:3000` | Allowed browser origin(s); comma-separated for multiple origins |

### Client — `apps/client/.env`

```bash
cp apps/client/.env.example apps/client/.env
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_SERVER_URL` | page origin | Optional Socket.IO server URL. Leave blank to use the Vite proxy in development and same-origin requests in production |
| `VITE_PROXY_TARGET` | `http://localhost:4000` | Target for the Vite dev and preview proxy |

Vite only exposes variables prefixed with `VITE_` to browser code. Do not put secrets in the client environment.

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Build packages, then run package watchers, server, and client |
| `pnpm build` | Build all packages, the server, and the client |
| `pnpm build:packages` | Build only `shared`, `config`, and `game-engine` |
| `pnpm start` | Run the built server from `apps/server/dist` |
| `pnpm preview` | Preview the built client with Vite |
| `pnpm typecheck` | Build shared packages, then type-check every workspace |
| `pnpm lint` | Run ESLint across the repo |
| `pnpm test` | Run the Vitest suite once |
| `pnpm test:watch` | Run Vitest in watch mode |
| `pnpm check` | Run typecheck, lint, and tests |
| `pnpm format` | Format supported files with Prettier |

## Production build

```bash
pnpm build
```

Outputs:

- client assets in `apps/client/dist`
- server JavaScript in `apps/server/dist`
- package output in each `packages/*/dist`

Start the server:

```bash
pnpm start
```

The server does not serve the client bundle. Host `apps/client/dist` with a static file server or CDN, and either:

1. set `VITE_SERVER_URL` at build time to the public Socket.IO server URL, or
2. reverse-proxy `/api` and `/socket.io` from the client origin to the server.

Set `CLIENT_URL` on the server to the deployed client origin so CORS accepts browser connections.

## Testing

```bash
pnpm test
```

The suite covers the game engine (movement, rent, cards, jail, auctions, trades, bankruptcy, and regression cases) plus server validation and reconnect behavior. Vitest resolves `@monopoly/*` imports to workspace source, so tests do not depend on a previous `dist` build.

## How to play

1. Open the client and choose **online** to create a private lobby, or **local** to start a pass-and-play game.
2. Share the lobby code with friends, or join an existing code.
3. The host adjusts house rules and starts the game.
4. Roll dice, buy properties, build, trade, and bankrupt everyone else to win.

## Notes and limitations

- Lobbies, games, and sessions are held in memory. Restarting the server clears all active games.
- There are no user accounts or database persistence.
- The client requires a modern browser with WebSocket support.

## Disclaimer

This is a fan-made recreation inspired by the classic Monopoly board game. It is intended for educational purposes only and is not affiliated with or endorsed by the owners of the Monopoly trademark.
