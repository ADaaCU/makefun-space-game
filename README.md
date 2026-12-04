# Starlight Salvage

[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ADaaCU/makefun-space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ADaaCU/makefun-space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete, original space exploration game that plays offline in a desktop
browser from its own static files. No library, no build step, no network
request: just open `game/index.html` (or `node serve.ts` and visit
http://localhost:8080).

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

## The game

You are a salvage pilot in **Kepler's Reach**, a star system with a burning
sun, five chartable planets, an asteroid belt, two stations and three
anomalies that should not exist.

**Your mission:**
1. **Chart all 5 planets** — fly close and hold **Space** to scan each one:
   Vulcanis (lava), Thalassa (ocean), Verdant (jungle), Cryo (ice) and the
   ringed giant Aurelia. Each charted world yields resources and a line in
   your discovery log.
2. **Recover the 6 lost relics** — golden shards of the old fleet, hidden in
   the asteroid belt and near the anomalies.
3. **Come home** — dock at Haven Station once the charting and the salvage
   are done, and the mission is complete.

**Flying:** WASD / arrow keys thrust (with real inertia), **Space** scans,
**E** docks at stations and collects, **M** mutes, **P** pauses. Mouse clicks
drive the station menus.

**Systems:**
- **Hull & fuel** — asteroids hurt, solar flares burn, thrust drinks fuel.
  Drift too far and you will be begging fuel cells off the void.
- **Cargo & credits** — every planet pays in its own resource; sell salvage
  at stations and spend the credits on engine, shield and scanner upgrades.
- **Discovery log** — everything you find is written down, with the time
  you found it. Anomalies talk back in your own voice.
- **Juice** — parallax starfield, painted nebulae, engine flames, scan
  pulses, screen shake, floating score text and synthesized WebAudio blips
  (no audio files).

## Files

- `game/index.html` — the page; loads `game/src/main.js` as a module.
- `game/src/main.js` — game state, physics, missions and the main loop.
- `game/src/world.js` — seeded generation of the star system.
- `game/src/render.js` — all canvas drawing: sky, planets, ship, HUD, menus.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files).
- `game/src/random.js` — seeded RNG and small math helpers.
- `game/src/shots.js` — screenshot staging (`?shot=start|orbit|salvage|victory|docked`).
- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `screenshots/` — 4 real renders of the game's own code.

## Screenshot scenes

`screenshots/` holds four renders, taken in a browser from the game itself
with a fixed seed (`keplers-reach-1`):

1. `1-start.jpg` — title screen over Haven Station.
2. `2-orbit.jpg` — scanning the ringed giant Aurelia, log filling up.
3. `3-salvage.jpg` — threading the asteroid belt after a relic.
4. `4-victory.jpg` — mission complete, back home with everything found.

Reproduce any of them with `?shot=<name>&seed=keplers-reach-1`, e.g.
`game/index.html?shot=orbit&seed=keplers-reach-1`.

## Build the hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/game/`, `out/screenshots/` and `out/dossier.json`.

## License

MIT — see `LICENSE`.
