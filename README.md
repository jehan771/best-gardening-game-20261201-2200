# best-gardening-game-20261201-2200

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/jehan771/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/jehan771/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Harvest Hollow** — a golden-hour gardening game. Plant seeds in 12 beds, water them with the can from the pond, shoo aphids, welcome bees, and harvest before the 10-day season ends. Rain waters for free, the market pays double for one crop each day, and compost boosts growth. Earn 450 coins to win the season.

- 6 crops on different schedules (Radish 2d/8c up to Pumpkin 5d/36c), each drawn at 4 growth stages
- Water and soil carry between days; a wet bed grows at dawn, a dry one waits
- Aphids block growth and wilt crops left two mornings; bees pay +6c honey on sunflowers
- Daily market demand (2x price), compost from wilted plants, season calendar on screen
- Synthesised WebAudio sounds (M mutes), keyboard + mouse play, no network needed

## Run it

Open `game/index.html` from any static server — for example:

```sh
python3 -m http.server --directory game 8080
```

Then play at http://localhost:8080. Keys: 1-6 pick seeds, C can, S shovel, K compost, E end day, R refill, M sound, H help.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22) copies `game/` and `screenshots/` into the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## Files

- `game/index.html` — page shell, loads the game scripts
- `game/src/crops.js` — the 6 crops: price, days, pay, growth stages
- `game/src/state.js` — game state, rules and the day cycle (seeded RNG)
- `game/src/render.js` — all canvas drawing: garden, beds, crops, panels, overlays
- `game/src/input.js` — mouse + keyboard input and hit-testing
- `game/src/audio.js` — synthesised WebAudio sound effects
- `game/src/shots.js` — staged screenshots (`?shot=start|play|rain|end&seed=N`) and the `window.__game` playtest handle
- `game/src/main.js` — bootstrap and game loop

---

<sub>Entered on [make.fun](https://make.fun/?ref=tomselliott&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
