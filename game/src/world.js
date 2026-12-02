// VOID FLIP — world.js
// Everything the comet shares the field with: planets, the boss, rocks, shards
// and flares. One object per thing, spawned per wave, moved per frame. The
// world never touches the score — physics and the main loop decide that.

import { PLANETS, WAVES, PHYSICS, BOSS } from './config.js';

export function makeWorld(wave) {
  const n = Math.min(wave, WAVES.rocks.length);
  return {
    wave,
    planets: PLANETS.map((p) => ({ ...p })),
    boss: {
      name: BOSS.name,
      x: 640,
      y: 96,
      r: 58,
      hp: BOSS.hp,
      hpMax: BOSS.hpMax,
      pull: 1400, // px/s^2 at the rim; reversed while inverted
    },
    rocks: spawnRocks(WAVES.rocks[n - 1], wave),
    shards: spawnShards(WAVES.shards[n - 1], wave),
    flares: [],
    flareTimer: BOSS.flareWarningSeconds,
  };
}

function mulberry(seed) {
  // Deterministic per wave, so the same wave always plays the same field.
  let t = seed * 2654435761 % 4294967296;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function spawnRocks(count, wave) {
  const rnd = mulberry(wave * 7 + 3);
  const rocks = [];
  for (let i = 0; i < count; i++) {
    const angle = rnd() * Math.PI * 2;
    const dist = 260 + rnd() * 320;
    rocks.push({
      x: 640 + Math.cos(angle) * dist,
      y: 360 + Math.sin(angle) * dist * 0.62,
      vx: (rnd() - 0.5) * PHYSICS.rockSpeed,
      vy: (rnd() - 0.5) * PHYSICS.rockSpeed,
      r: 12 + rnd() * 14,
      spin: (rnd() - 0.5) * 1.4,
      rot: rnd() * Math.PI * 2,
    });
  }
  return rocks;
}

function spawnShards(count, wave) {
  const rnd = mulberry(wave * 13 + 11);
  const shards = [];
  for (let i = 0; i < count; i++) {
    const angle = rnd() * Math.PI * 2;
    const dist = 150 + rnd() * 380;
    shards.push({
      x: 640 + Math.cos(angle) * dist,
      y: 360 + Math.sin(angle) * dist * 0.62,
      r: 7,
      taken: false,
      pulse: rnd() * Math.PI * 2,
    });
  }
  return shards;
}

export function spawnFlare(world) {
  // A flare telegraphs for 8 seconds, then lands where it was aimed.
  world.flares.push({
    x: 200 + Math.random() * 880,
    y: 140 + Math.random() * 380,
    r: 46,
    warn: BOSS.flareWarningSeconds,
    live: false,
  });
}

export function moveWorld(world, dt, inverted) {
  // Rocks drift; while inverted they fall the other way — the flip is a
  // physical fact of the field, not just a HUD number.
  const dir = inverted ? -1 : 1;
  for (const rock of world.rocks) {
    rock.x += rock.vx * dt * dir;
    rock.y += rock.vy * dt * dir;
    rock.rot += rock.spin * dt;
    if (rock.x < 20 || rock.x > 1260) rock.vx *= -1;
    if (rock.y < 60 || rock.y > 700) rock.vy *= -1;
  }
  for (const shard of world.shards) shard.pulse += dt * 3;
  for (const flare of world.flares) {
    flare.warn -= dt;
    if (flare.warn <= 0 && !flare.live) flare.live = true;
  }
  world.flares = world.flares.filter((f) => f.warn > -1.2);
  world.flareTimer -= dt;
  if (world.flareTimer <= 0) {
    spawnFlare(world);
    if (world.flares.length < BOSS.flaresIncoming) spawnFlare(world);
    world.flareTimer = BOSS.flareWarningSeconds + 4;
  }
}
