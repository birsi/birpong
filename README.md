# Birpong

Online beer pong for the browser. 2D, bird's-eye view, minimal and a little retro.

Throw by dragging back from the ball and letting go: direction sets the aim, pull length sets the power. Choose an air shot or a bounce shot, sink the cups, and try for balls back.

> **Status:** early development. The rules engine is done and tested. The table, throwing and everything after it are not built yet.

## Features (planned)

- **Solo** against a CPU on easy, medium or hard.
- **Online** 1 v 1 in a room joined by a 4-character code or invite link. No account needed, no game server: players connect directly with WebRTC.
- **Guest stats** stored on your device: hit rate, streaks, balls back, hits per rack position, recent matches.
- **Records per opponent** as a local leaderboard.
- **Almost all-time high** leaderboard on the home screen: most wins by everyone who plays on the site. It is ephemeral: it carries over between deploys, but lives in a cache that can drop it.
- No accounts: you choose a name before you play. Apart from the almost all-time high board, everything stays in your browser.

## Rules

Table 240 x 60 cm, 10 cups per side in a 4-3-2-1 pyramid, 2 balls per turn.

- An air shot that hits removes 1 cup. A bounce shot that hits removes 2.
- If both balls of a turn hit, you throw both again (once per turn).
- At 6, 3 or 1 cups left, the cups are re-racked into a pyramid.
- If the side that threw first clears the rack, the other side gets one last turn. If that clears the rack too, sudden death decides.

The full rules, project decisions and open questions are in [`docs/SPEC.md`](docs/SPEC.md). The screen designs are in [`docs/design/`](docs/design/).

## Getting started

Requires Node.js 20 or newer.

```sh
npm install
npm run dev            # play in the browser; also serves the leaderboard API from api/ (kept in memory)
npm run check          # typecheck + lint + tests
npm test               # tests only
npm run format         # Prettier
npm run build          # production bundle
```

## Stack

TypeScript, Vite, Vitest. The table scene runs on [Phaser 4](https://phaser.io); online rooms use [Trystero](https://github.com/dmotz/trystero) (WebRTC); the rules engine and throw model run without a browser (the throw model only uses Phaser's seeded `RandomDataGenerator`).

## Project layout

```
docs/
  SPEC.md            rules, modes, screens, open decisions
  design/            static HTML screens, PNG renders, colour tokens
src/
  domain/            pure game logic: no DOM, no Phaser scene
    engine/          rules state machine (rps, throw, turn, sudden death) and tests
    throw/           aim, scatter, cup rim and ricochet model, seeded RNG, tuning constants
    cpu/             CPU opponent: target, shot and aim per level
    stats/           per-match summary and totals
  storage/           localStorage stores (matches, nickname) behind interfaces
  online/            room protocol, Trystero link, OnlineSession (no DOM)
  app/               screen manager and screens (home, first throw, lobby, result, stats)
api/                 Vercel Function for the almost all-time high leaderboard
  game/              Phaser: TableScene composes parts/ (backdrop, cups, aim, ball flight, drag)
  match/             MatchController wires domain, game and UI; drivers supply throw outcomes (CPU or online)
  ui/                DOM components and styles
```

Dependencies point one way: `domain` <- `game` and `ui` <- `match` <- `main.ts`.
The engine is a deterministic state machine that knows nothing about rendering or networking;
solo, online and stats will all run on it. Throw outcomes come from a seeded model in
`domain/throw`, not from simulated physics, so the same seed always replays the same match.

## Deploy

The game is a static Vite build plus one Vercel Function, `api/leaderboard.ts`, so it deploys to Vercel as is: import the repository in Vercel (build command `npm run build`, output `dist`, both detected automatically and set in `vercel.json`) or run `vercel` from the project folder. No environment variables are needed. The leaderboard keeps its data in Vercel's Runtime Cache under a fixed key, so it carries over between deploys; it expires 90 days after the last result, and the cache may evict it sooner. Online rooms need no backend; the site only has to be served over HTTPS, which Vercel does. Invite links use the site's own address.

The game is live at https://birpong.birsak.net (Vercel project `birpong`, connected to this repository, so every merge to `main` deploys to production). For a manual deploy, run `vercel --prod` from the project folder.

## Roadmap

1. Rules engine with tests (done)
2. Table rendering and the drag throw (done, on Phaser 4)
3. CPU opponent, three levels (done)
4. Local stats (done)
5. Online rooms (done)
6. Local leaderboard (records per opponent) (done)

## License

See [`LICENSE`](LICENSE).
