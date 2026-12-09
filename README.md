<div align="center">

# 🍺 Birpong

**Online beer pong for the browser.** 2D, bird's-eye view, minimal and a little retro.

[![Play now](https://img.shields.io/badge/▶_play_now-birpong.birsak.net-27d17f?style=for-the-badge)](https://birpong.birsak.net)

[![License: GPL-3.0](https://img.shields.io/github/license/birsi/birpong?color=blue)](LICENSE)
[![TypeScript](https://img.shields.io/github/package-json/dependency-version/birsi/birpong/dev/typescript?logo=typescript&logoColor=white&label=TypeScript&color=3178c6)](https://www.typescriptlang.org)
[![Phaser](https://img.shields.io/github/package-json/dependency-version/birsi/birpong/phaser?label=Phaser&color=8a2be2)](https://phaser.io)
[![Vite](https://img.shields.io/github/package-json/dependency-version/birsi/birpong/dev/vite?logo=vite&logoColor=white&label=Vite&color=646cff)](https://vite.dev)
[![Deployed on Vercel](https://img.shields.io/badge/deployed_on-Vercel-000000?logo=vercel)](https://birpong.birsak.net)
[![Last commit](https://img.shields.io/github/last-commit/birsi/birpong)](https://github.com/birsi/birpong/commits/main)

<img src="docs/design/screens/match.png" alt="A Birpong match against the CPU: both racks seen from above, the aim line running from the ball to the target cup" width="820">

</div>

---

## 🎯 How to play

Drag back from the ball and let go. **Direction** sets the aim, **pull length** sets the power. Pick an **air** shot or a **bounce** shot, sink the cups, and try for balls back.

No account, no install: open the site, pick a name, play.

## ✨ Features

|                             |                                                                                                      |
| --------------------------- | ---------------------------------------------------------------------------------------------------- |
| 🤖 **Solo**                 | Play the CPU on easy, medium or hard. It throws through the same model you do.                       |
| 🌐 **Online 1 v 1**         | Share a 4-character room code or invite link. No game server: browsers connect directly over WebRTC. |
| 📊 **Stats**                | Hit rate, streaks, balls back, where your hits land, recent matches. Kept in your browser.           |
| 🗂️ **Records per opponent** | How you have done against each CPU level and each online player.                                     |
| 🏆 **Almost all-time high** | A shared board of the most wins on the site, with losses and each player's most played opponent.     |
| 🙅 **Clean names**          | Names with swear words or slurs are turned away, in the browser and again on the server.             |

The "almost" is honest: the board lives in a cache, not a database. It carries over between deploys, but it can get wiped now and then.

## 📏 Rules

Table 240 x 60 cm, 10 cups per side in a 4-3-2-1 pyramid, 2 balls per turn.

- 🎯 An **air** shot that hits removes 1 cup. A **bounce** shot that hits removes 2.
- 🔁 **Balls back:** if both balls of a turn hit, you throw both again (once per turn).
- 🔺 **Re-rack** at 6, 3 or 1 cups left.
- ⚡ **Last chance:** if the side that threw first clears the rack, the other side gets one last turn. If that clears the rack too, **sudden death** decides.
- ✊ The first throw is decided by rock, paper, scissors.

The full rules, project decisions and open questions are in [`docs/SPEC.md`](docs/SPEC.md). The screen designs are in [`docs/design/`](docs/design/).

## 🚀 Getting started

Requires Node.js 22 or newer.

```sh
npm install
npm run dev       # play in the browser; also serves the leaderboard API (kept in memory)
```

| Command          | What it does                        |
| ---------------- | ----------------------------------- |
| `npm run dev`    | Dev server with the leaderboard API |
| `npm run check`  | Typecheck, lint and tests           |
| `npm test`       | Tests only                          |
| `npm run format` | Prettier                            |
| `npm run build`  | Production bundle                   |

## 🧱 Stack

- **[TypeScript](https://www.typescriptlang.org)**, **[Vite](https://vite.dev)** and **[Vitest](https://vitest.dev)**
- **[Phaser 4](https://phaser.io)** draws the table scene
- **[Trystero](https://github.com/dmotz/trystero)** connects online players over WebRTC
- **[Vercel](https://vercel.com)** hosts the site; one Vercel Function keeps the leaderboard in Vercel's Runtime Cache
- **[obscenity](https://github.com/jo3-l/obscenity)** checks names for swear words

The rules engine and throw model run without a browser. Throw outcomes come from a seeded model, not simulated physics, so the same seed always replays the same match.

## 🗺️ Project layout

```
api/                 Vercel Function for the leaderboard
docs/
  SPEC.md            rules, modes, screens, open decisions
  design/            static HTML screens, PNG renders, colour tokens
src/
  domain/            pure game logic: no DOM, no Phaser scene
    engine/          rules state machine (rps, throw, turn, sudden death)
    throw/           aim, scatter, cup rim and ricochet model, seeded RNG
    cpu/             CPU opponent: target, shot and aim per level
    stats/           per-match summary and totals
    leaderboard/     shared board: counting results, ranking
  storage/           localStorage stores and the leaderboard client
  online/            room protocol, Trystero link, OnlineSession (no DOM)
  app/               screen manager and screens
  game/              Phaser: TableScene and its parts
  match/             MatchController wires domain, game and UI
  ui/                DOM components and styles
```

Dependencies point one way: `domain` ← `game` and `ui` ← `match` ← `main.ts`. The engine is a deterministic state machine that knows nothing about rendering or networking; solo, online and stats all run on it.

## ☁️ Deploy

The game is a static Vite build plus one Vercel Function, so it deploys to Vercel as is: import the repository (build command `npm run build`, output `dist`, both set in `vercel.json`) or run `vercel` from the project folder. No environment variables are needed.

It is live at **[birpong.birsak.net](https://birpong.birsak.net)**. Every merge to `main` deploys to production; for a manual deploy, run `vercel --prod`.

<details>
<summary>How the leaderboard is stored</summary>

The board lives in Vercel's Runtime Cache under a fixed key (`board:v1`), so it carries over between deploys. It expires 90 days after the last saved result, and the cache may evict it sooner. Preview deploys keep their own board. If the stored shape changes, bump the key's version so the new code starts a fresh board.

</details>

## 🛣️ Roadmap

- [x] Rules engine with tests
- [x] Table rendering and the drag throw, on Phaser 4
- [x] CPU opponent, three levels
- [x] Local stats
- [x] Online rooms
- [x] Records per opponent
- [x] Almost all-time high leaderboard

## 📄 License

[GPL-3.0](LICENSE)
