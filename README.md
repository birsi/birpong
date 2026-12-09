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

1. **Open [birpong.birsak.net](https://birpong.birsak.net)** and type your name (2 to 16 characters). There are no accounts and nothing to install.
2. **Pick a mode:** solo against the CPU, or online against a friend.
3. **Win rock, paper, scissors** to throw first.
4. **Sink all ten of the other side's cups** before they sink yours.

### Throwing

- **Drag back from the ball** and let go. The direction sets the aim; how far you pull sets the power. A dotted line and a ring show where the ball will land.
- **Air shot:** straight into a cup, removes 1 cup.
- **Bounce shot:** off the table into a cup, removes 2. Harder to land: the power has to sit in the marked window on the power bar, or the ball dies on the table or flies over the rack.
- **After a bounce hit,** click the second cup you want gone.
- **Hit with both balls** and you get them back for another round (once per turn).

### 🤖 Solo

Choose easy, medium or hard and press **Start match**. The CPU throws through the same throw model you do, so it misses, rattles out and gets lucky too.

### 🌐 Online with a friend

1. Press **Create room**. You get a 4-character code and an invite link.
2. Send your friend the link with **Copy invite link**, or tell them the code to type under **Join**.
3. You both pick rock, paper, scissors in the lobby, then the host presses **Start match**.
4. After the match, both press **Rematch** for another round in the same room.

Browsers connect directly to each other: there is no game server, and some strict company or school networks block that kind of connection.

### 📊 Stats and leaderboards

- **Stats** (button next to your name): your hit rate, streaks, balls back, where your hits land and recent matches. **Records** shows how you have done against each CPU level and each online player. All of it is kept in your browser, so clearing site data clears it.
- **Almost all-time high** on the home screen: the most wins by everyone who plays on the site, with losses and each player's most played opponent. Every finished match counts. It is "almost" because the board lives in a cache and can get wiped now and then.

## 📏 Rules

Table 240 x 60 cm, 10 cups per side in a 4-3-2-1 pyramid, 2 balls per turn.

- 🔺 **Re-rack:** at 6, 3 or 1 cups left, the cups are pushed back into a pyramid.
- ⚡ **Last chance:** if the side that threw first clears the rack, the other side gets one last turn.
- 💀 **Sudden death:** if that last turn clears the rack too, both sides get 3 fresh cups and play it out.

The full rules and project decisions are in [`docs/SPEC.md`](docs/SPEC.md).

## 📄 License

[GPL-3.0](LICENSE)
