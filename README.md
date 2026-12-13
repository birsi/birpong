<div align="center">

# 🍺 Birpong

**Online beer pong for the browser.** 2D, bird's-eye view, minimal and a little retro.

[![Play now](https://img.shields.io/badge/▶_play_now-birpong.birsak.net-27d17f?style=for-the-badge)](https://birpong.birsak.net)

[![License: GPL-3.0](https://img.shields.io/github/license/birsi/birpong?color=blue)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Phaser](https://img.shields.io/github/package-json/dependency-version/birsi/birpong/phaser?label=Phaser&color=8a2be2)](https://phaser.io)
[![Trystero](https://img.shields.io/github/package-json/dependency-version/birsi/birpong/trystero?label=Trystero&logo=webrtc&logoColor=white&color=e5533d)](https://github.com/dmotz/trystero)
[![Vite](https://img.shields.io/github/package-json/dependency-version/birsi/birpong/dev/vite?logo=vite&logoColor=white&label=Vite&color=646cff)](https://vite.dev)
[![Deployed on Vercel](https://img.shields.io/badge/deployed_on-Vercel-000000?logo=vercel)](https://birpong.birsak.net)
[![Last commit](https://img.shields.io/github/last-commit/birsi/birpong)](https://github.com/birsi/birpong/commits/main)

<img src="docs/screenshots/match.png" alt="A Birpong match against the CPU: both racks seen from above, the aim line running from the ball to a cup in the CPU's rack, with the turn card, power bar and last throws around the table" width="820">

</div>

---

## 🎯 How to play

- Open **[birpong.birsak.net](https://birpong.birsak.net)** and pick a name
- Play **solo** vs the CPU or **online** vs a friend
- Win rock, paper, scissors to throw first
- Sink all 10 cups before the other side does

## 🏀 Throwing

- **Drag back** from the ball and release: direction = aim, pull = power
- **Air** shot hits: 1 cup
- **Bounce** shot hits: 2 cups, power must sit in the marked window
- After a bounce hit, **click the second cup**
- Both balls hit: **balls back**, throw again

## 🌐 Online

- **Create room**, then share the code or **Copy invite link**
- Both pick rock, paper, scissors, host presses **Start match**
- **Rematch** stays in the same room
- Direct browser connection, no server: strict networks may block it

## 📊 Stats

- **Stats**: hit rate, streaks, balls back, records per opponent (saved in your browser)
- **Almost all-time high**: most wins site-wide, saved in a Vercel Blob

## 📏 Rules

- 10 cups per side, 4-3-2-1 pyramid, 2 balls per turn
- Re-rack at 6, 3 and 1 cups
- First thrower clears the rack: the other side gets one last turn
- Both clear: sudden death with 3 cups each
- Full rules: [`beerpongsaustria.com`](https://www.beerpongaustria.com/beer-pong-austria-game-rules/)

## 📄 License

[GPL-3.0](LICENSE)
