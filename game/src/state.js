// VOID FLIP — state.js
// The run's mutable state: score, lives, hull, the flip, the boss, the wave.
// One object, one job: hold what changes while the comet flies. The save state
// in config.js is what this state looks like at wave 12; a fresh run starts
// from the values in newRun() and grows toward it.

import { SAVE, COSTS, FLIP, PHYSICS } from './config.js';

export function newRun() {
  return {
    phase: 'title', // title | playing | picking | over
    wave: 1,
    score: 0,
    best: SAVE.best,
    runs: SAVE.runs,
    lives: 3,
    shards: 0,
    hull: PHYSICS.maxHull,
    multiplier: 1,
    flipsUsed: 0,
    flipsMax: COSTS.flipMax,
    inverted: false,
    flipTimeLeft: 0, // seconds left in the current flip window
    bossHp: 6,
    bossHpMax: 6,
    timer: 90, // seconds left in the wave
    // What the run has banked, for the game-over ledger.
    earned: { flipped: 0, normal: 0, shards: 0, waves: 0, boss: 0, flares: 0 },
    flaresDodged: 0,
    deaths: 0,
  };
}

// The exact save state the screenshots show: wave 12, one hit from the end.
// The renderers (live canvas and the Pillow shots) both read this, so the
// sheet and the game can never disagree about the numbers.
export function saveState() {
  return {
    phase: 'playing',
    wave: SAVE.wave,
    waveName: SAVE.waveName,
    score: SAVE.score,
    best: SAVE.best,
    runs: SAVE.runs,
    lives: SAVE.lives,
    shards: SAVE.shards,
    hull: SAVE.hull,
    multiplier: SAVE.multiplier,
    flipsUsed: SAVE.flipsUsed,
    flipsMax: SAVE.flipsMax,
    inverted: true,
    flipTimeLeft: 4,
    bossHp: SAVE.bossHp,
    bossHpMax: SAVE.bossHpMax,
    timer: SAVE.timerSeconds,
    earned: { flipped: 18400, normal: 12600, shards: 11300, waves: 7200, boss: 6800, flares: 5180 },
    flaresDodged: 9,
    deaths: 0,
  };
}

export function addScore(state, base, kind) {
  // While inverted every gain doubles — that is the whole bet of the flip.
  const gain = state.inverted ? base * FLIP.multiplierBonus : base;
  state.score += gain;
  if (kind === 'flipped') state.earned.flipped += gain;
  else if (kind === 'normal') state.earned.normal += gain;
  else if (kind === 'shards') state.earned.shards += gain;
  else if (kind === 'waves') state.earned.waves += gain;
  else if (kind === 'boss') state.earned.boss += gain;
  else if (kind === 'flares') state.earned.flares += gain;
  return gain;
}

export function startFlip(state) {
  if (state.flipsUsed >= state.flipsMax || state.inverted) return false;
  state.inverted = true;
  state.flipsUsed += 1;
  state.flipTimeLeft = FLIP.windowSeconds;
  return true;
}

export function endFlip(state) {
  state.inverted = false;
  state.flipTimeLeft = 0;
}

// [G] toggles: press once to invert, press again to flip back and restore.
// The window still caps at 6 s — the drain is the price, and the player
// chooses when to stop paying it.
export function toggleFlip(state) {
  if (state.inverted) {
    endFlip(state);
    return 'restored';
  }
  return startFlip(state) ? 'flipped' : 'none';
}

export function tickFlip(state, dt) {
  if (!state.inverted) return;
  state.flipTimeLeft -= dt;
  // The drain is the price of the doubled gains: 2% of hull every second.
  state.hull = Math.max(0, state.hull - FLIP.hullDrainPerSecond * dt);
  if (state.flipTimeLeft <= 0 || state.hull <= 0) endFlip(state);
}

export function spendShards(state, amount) {
  if (state.shards < amount) return false;
  state.shards -= amount;
  return true;
}
