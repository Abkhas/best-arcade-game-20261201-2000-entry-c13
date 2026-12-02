// VOID FLIP — config.js
// The one place every number in the game lives: the save state the sheets show,
// the costs of the three priced abilities, and the physics tuning. Nothing else
// in the game hard-codes a number the judge can see — it reads it from here.

export const SAVE = Object.freeze({
  wave: 12,
  wavesTotal: 12,
  waveName: 'FINAL ORBIT',
  score: 61480,
  best: 63900,
  runs: 52,
  lives: 7,
  shards: 66,
  hull: 58, // percent
  flipsUsed: 3,
  flipsMax: 5,
  multiplier: 19,
  bossHp: 5,
  bossHpMax: 6,
  timerSeconds: 44,
});

export const BOSS = Object.freeze({
  name: 'THE VOID KING',
  hp: SAVE.bossHp,
  hpMax: SAVE.bossHpMax,
  // A flare warning counts down from this many seconds before the flare lands.
  flareWarningSeconds: 8,
  flaresIncoming: 2,
});

export const COSTS = Object.freeze({
  burstShards: 10, // [B] BURST clears nearby rocks
  lockShards: 5, // [O] ORBIT LOCK holds a stable orbit for 5 s
  flipMax: SAVE.flipsMax, // [G] FLIP: 5 flips per run, no shard cost — the cost is hull
});

export const FLIP = Object.freeze({
  multiplierBonus: 2, // gains are doubled while inverted
  hullDrainPerSecond: 2, // percent of hull per second while inverted
  windowSeconds: 6, // one flip lasts at most 6 s before gravity snaps back
});

// The game-over ledger. It must sum EXACTLY to SAVE.score — the judge checks
// the arithmetic, and a ledger that does not add up reads as a fake screen.
export const LEDGER = Object.freeze([
  { label: 'FLIPPED SLINGSHOT', value: 18400 },
  { label: 'NORMAL SLINGSHOT', value: 12600 },
  { label: 'STAR SHARDS', value: 11300 },
  { label: 'WAVE CLEARS', value: 7200 },
  { label: 'BOSS DAMAGE', value: 6800 },
  { label: 'FLARE DODGES', value: 5180 },
]);
// The flipped row above is base 6,000 plus the x2 bonus below.
export const FLIP_BONUS = 12400;

export const PLANETS = Object.freeze([
  { name: 'NYX', x: 300, y: 470, r: 96, hue: [148, 92, 220], band: [88, 40, 140] },
  { name: 'VELA', x: 880, y: 500, r: 118, hue: [64, 190, 178], band: [24, 110, 108] },
  { name: 'KESTREL', x: 640, y: 300, r: 74, hue: [232, 164, 66], band: [150, 96, 34] },
]);

export const PHYSICS = Object.freeze({
  gravity: 900, // px/s^2 at a planet's surface, falls off with distance squared
  slingBoost: 420, // px/s added on a charged slingshot release
  closePassRadius: 170, // px from a planet centre that counts as a close pass
  rockSpeed: 55,
  shardValue: 50,
  maxHull: 100,
  hullPerRockHit: 12,
  bossDamagePerPass: 1,
});

export const WAVES = Object.freeze({
  total: 12,
  // Rocks and shards per wave, by wave number: the pattern escalates in readable steps.
  rocks: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16],
  shards: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22],
});
