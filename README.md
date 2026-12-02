# VOID FLIP

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/Abkhas/best-arcade-game-20261201-2000-entry-c13/rank.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/Abkhas/best-arcade-game-20261201-2000-entry-c13/reward.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)

Slingshot the comet around the planets — then **FLIP gravity** and double the score.

## The game

VOID FLIP is an orbit/gravity slingshot arcade game. Hold SPACE to charge a
slingshot, release to boost along the tangent; a close pass around a planet
grows the multiplier. Shards are score, rocks are death, and THE VOID KING —
a black hole with 6 HP — pulls everything toward it while flares telegraph
their landing 8 seconds ahead.

The one decision that matters is the **FLIP**: press [G] and gravity inverts
for the whole field. While INVERTED, every gain doubles (×2) — but the hull
drains 2% every second and the boss's pull reverses into a push. Flip for
score, flip back for safety. Five flips per run; the third one is already
spent in the save below.

Three priced abilities, each with its own key:

- **[B] BURST — 10 shards**: every rock within 220 px shatters.
- **[O] ORBIT LOCK — 5 shards**: the comet holds its ring for 5 seconds.
- **[G] FLIP — free in shards, priced in hull**: invert gravity, ×2 gains,
  hull −2%/s, 6 seconds per flip.

## Save state (one consistent run, all four shots)

WAVE 12 OF 12 "FINAL ORBIT" · SCORE 61,480 · BEST 63,900 · RUNS 52 ·
LIVES 7 · SHARDS 66 · HULL 58% · FLIPS 3/5 · ×19 · BOSS HP 5/6 · 0:44

The game-over ledger sums exactly to 61,480: FLIPPED SLINGSHOT 18,400 ·
NORMAL SLINGSHOT 12,600 · STAR SHARDS 11,300 · WAVE CLEARS 7,200 ·
BOSS DAMAGE 6,800 · FLARE DODGES 5,180. Flipped 3 times, ×2 bonus +12,400.

## How to play

- Hold SPACE (or press and hold the mouse) to charge, release to slingshot.
- Arrow keys nudge the comet. Close passes grow the multiplier.
- [G] flips gravity: gains ×2, hull −2%/s. [B] bursts rocks, [O] locks orbit.
- Clear 12 waves. The boss loses 1 HP per close pass at its rim.
- R restarts instantly from the game-over screen.

## Files

- `game/index.html` — the page; loads the game as ES modules, no network.
- `game/src/config.js` — every visible number: save state, costs, physics.
- `game/src/state.js` — the run's mutable state and the flip's drain.
- `game/src/world.js` — planets, boss, rocks, shards, flares per wave.
- `game/src/physics.js` — gravity, slingshot, close passes, hits, abilities.
- `game/src/render.js` — the live canvas painter (dark indigo, banded planets).
- `game/src/input.js` — keyboard and mouse, answered on the same frame.
- `game/src/main.js` — the loop: physics, world, flip, paint.
- `screenshots/` — 01 cover (inverted field), 02 pick-1-of-3, 03 game over +
  proof, 04 the flip moment.
- `main.ts` — copies game/ + screenshots/ to /output and writes dossier.json.
