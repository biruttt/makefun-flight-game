# Senja Run

[![make.fun competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![make.fun rank](https://make.fun/badge/best-flight-game-20261219-1200/biruttt/makefun-flight-game/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![make.fun reward](https://make.fun/badge/best-flight-game-20261219-1200/biruttt/makefun-flight-game/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

Bounty: https://make.fun/bounty/best-flight-game-20261219-1200

An original static flight game: chase the sunset in a little prop plane,
thread five glowing rings over patchwork farmland, a winding river and a
lamplit town, then land on the home runway before dark — on a limited tank.

![Senja Run cover](screenshots/1-cover.png)

## How to play

Open `game/index.html` in a desktop browser. No build step, no network, no
libraries — it plays offline straight from its own files.

- **A / D** or **← / →** — bank and turn
- **W / S** or **↑ / ↓** — throttle up / down (mouse wheel works too)
- **Q / E** — descend / climb
- **Mouse** — steer by pointing; hold the mouse button to boost
- **Shift** — boost (watch the boost gauge; rings refill it)
- **P** — pause · **R** — restart · **Enter** — fly again after landing

## The mission

1. Fly through the five rings in order — the next one glows gold, with a
   pillar of light and a distance tag. Dead-centre passes earn a bonus.
2. Mind the fuel gauge: full throttle and boost burn it fast, and an empty
   tank means gliding home on hope.
3. Land on the runway — slow, gentle and centred — for the touchdown bonus
   plus points for every ring and every percent of fuel left.

The HUD shows altitude, airspeed, vertical speed and heading, with a compass
strip, a mini artificial horizon, and fuel / throttle / boost gauges. The
world is drawn on a 2.5D chase-view canvas: layered sunset mountains,
patchwork fields, a sparkling river, trees, a town with lit windows, approach
lights and a detailed aircraft with spinning propeller and navigation lights.

Deterministic screenshot poses are built in at `game/index.html#shot1`,
`#shot2` and `#shot3`.

## Layout

- `game/index.html` — canvas, HUD DOM and CSS
- `game/src/config.js` — course layout, physics constants, palette
- `game/src/world.js` — sky, terrain, river, town, runway and rings
- `game/src/aircraft.js` — the chase-view aircraft
- `game/src/input.js` — keyboard, mouse and touch controls
- `game/src/hud.js` — instruments, gauges and the target tag
- `game/src/main.js` — flight model, mission logic and the main loop
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` with the vendored `vendor/makefun-game.ts`

Run the hand-in locally with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
