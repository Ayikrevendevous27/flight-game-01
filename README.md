# Kawah Runner — Volcano Mail Flight

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Ayikrevendevous27/flight-game-01/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Ayikrevendevous27/flight-game-01/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

A chase-view flight game over a volcanic archipelago. You fly **KAWAH-1**, a
striped mail plane, between sea, rice terraces, a coastal town and the smoking
cone of Gunung Kawah. The signature mechanic: **amber thermal updraft columns**
spiralling off the volcano and islands — glide inside one and lift is free, so
fuel becomes a route-planning decision, not just a timer. Wind gusts are
telegraphed three seconds ahead with a direction banner, so danger is readable
and bankable-against rather than random.

## How to play

Run `node serve.ts`, open the printed local address, pick a sortie with
`1`/`2`/`3` or the mouse, and press Enter.

- **W/S or Shift/Ctrl** — throttle · **↑/↓** — pitch · **←/→ or A/D** — roll/turn · mouse also steers
- **SPACE** — drop a mail sack (it falls forward: lead the pink pad)
- **P/Esc** — pause · **H** — help · **M** — mute · **R** — refly · **Q** — title

Below 52 kt the wing stalls and the nose drops until speed returns. Fuel burns
with the square of throttle and is nearly free inside a thermal; red **F**
canisters refuel. Scraping terrain bends the hull; a dead hull or dry tanks at
low altitude ends the sortie.

## Sorties

1. **Ring Run** — thread 8 sky rings over the strait; centred passes pay extra.
2. **Mail Drop** — drop mail sacks onto 5 island pads, from Strip Village to the North Lighthouse.
3. **Storm Landing** — 5 rings in strong telegraphed gusts, then land on Kawah Strip 36; graded GENTLE / ROUGH / CRASH by sink rate, speed and wings-level.

## Systems (source map)

- `game/src/flight.js` — `updateFlightPhysics`, `applyThermalLift`, `telegraphWindGust`, stall, fuel burn, hull scrapes
- `game/src/missions.js` — sorties, `updateObjectives`, mail-drop ballistics, `gradeLanding`, score breakdown
- `game/src/world.js` — archipelago, volcano, terraces, runway, thermals, ring course, mail pads
- `game/src/render.js` — chase-view projection, terrain, thermal columns, the built mail plane
- `game/src/hud.js` — `drawInstrumentPanel` (ALT/SPD/HDG/V/S), compass strip, fuel/hull bars, minimap, warnings
- `game/src/screens.js` — title + sortie select, pause, help, win/loss debrief
- `game/src/input.js`, `game/src/audio.js` — keyboard/mouse; WebAudio engine hum and chimes, no audio files
- `game/src/shots.js` — deterministic `?shot=flight|title|thermal|win|loss&seed=n` scenes

Static files only, no network, no library. `main.ts` hands the game in:
`MAKEFUN_OUTPUT_DIR=/tmp/flight-out node main.ts` copies `game/` and
`screenshots/` and writes `dossier.json` with the vendored make.fun library.
