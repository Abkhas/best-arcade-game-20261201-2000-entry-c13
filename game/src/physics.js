// VOID FLIP — physics.js
// The slingshot: gravity pulls the comet around planets, a charged release
// boosts it along the tangent, and a close pass grows the multiplier. The flip
// inverts every pull in the field — planets push, the boss pushes, rocks fall
// the other way — while the multiplier doubles and the hull drains. All of it
// is one sign flip: `dir` is +1 normal, -1 inverted.

import { PHYSICS } from './config.js';
import { addScore } from './state.js';

export function makeComet() {
  return {
    x: 640,
    y: 560,
    vx: 190,
    vy: -60,
    r: 11,
    charging: false,
    charge: 0, // 0..1 while the slingshot is held
    locked: 0, // seconds of orbit lock left
    passed: new Set(), // planet names already credited this orbit
  };
}

function gravityFrom(body, comet, dir) {
  const dx = body.x - comet.x;
  const dy = body.y - comet.y;
  const d2 = dx * dx + dy * dy;
  const d = Math.sqrt(d2) || 1;
  // Pull falls off with distance squared; the boss pulls harder at its rim.
  const strength = (body.pull ?? PHYSICS.gravity) * (body.r * body.r) / d2;
  const s = Math.min(strength, 2600) * dir;
  return { ax: (dx / d) * s, ay: (dy / d) * s };
}

export function stepComet(comet, world, state, dt) {
  const dir = state.inverted ? -1 : 1;
  let ax = 0;
  let ay = 0;
  for (const planet of world.planets) {
    const g = gravityFrom(planet, comet, dir);
    ax += g.ax;
    ay += g.ay;
  }
  const boss = gravityFrom(world.boss, comet, dir);
  ax += boss.ax;
  ay += boss.ay;

  if (comet.locked > 0) {
    // Orbit lock: the comet holds its ring, no drift, no new pull.
    comet.locked -= dt;
    ax = 0;
    ay = 0;
  } else {
    comet.vx += ax * dt;
    comet.vy += ay * dt;
  }
  comet.x += comet.vx * dt;
  comet.y += comet.vy * dt;

  // The field wraps at the edges: the comet never leaves the screen.
  if (comet.x < 12) { comet.x = 12; comet.vx = Math.abs(comet.vx); }
  if (comet.x > 1268) { comet.x = 1268; comet.vx = -Math.abs(comet.vx); }
  if (comet.y < 52) { comet.y = 52; comet.vy = Math.abs(comet.vy); }
  if (comet.y > 708) { comet.y = 708; comet.vy = -Math.abs(comet.vy); }

  if (comet.charging) comet.charge = Math.min(1, comet.charge + dt * 1.4);
}

export function releaseSlingshot(comet, state) {
  // Release along the current tangent: the boost is the charge, the score is
  // the close pass that follows. A charged release near a planet is the
  // highest-scoring move in the game.
  if (!comet.charging) return;
  const speed = Math.hypot(comet.vx, comet.vy) || 1;
  const tx = comet.vx / speed;
  const ty = comet.vy / speed;
  const boost = PHYSICS.slingBoost * (0.4 + comet.charge);
  comet.vx += tx * boost;
  comet.vy += ty * boost;
  comet.charging = false;
  comet.charge = 0;
}

export function checkClosePass(comet, world, state) {
  // A close pass: inside the ring, once per planet per orbit. It grows the
  // multiplier by one and pays score — doubled while inverted, which is why
  // the flip is worth the drain.
  for (const planet of world.planets) {
    const d = Math.hypot(planet.x - comet.x, planet.y - comet.y);
    if (d < PHYSICS.closePassRadius && !comet.passed.has(planet.name)) {
      comet.passed.add(planet.name);
      state.multiplier = Math.min(99, state.multiplier + 1);
      const kind = state.inverted ? 'flipped' : 'normal';
      addScore(state, 400 + state.multiplier * 20, kind);
      if (d < planet.r + 60) {
        // Brushing the boss's rim hurts it: one HP per close pass.
        world.boss.hp = Math.max(0, world.boss.hp - PHYSICS.bossDamagePerPass);
        addScore(state, 1200, 'boss');
      }
    }
    if (d > PHYSICS.closePassRadius + 60) comet.passed.delete(planet.name);
  }
}

export function checkPickups(comet, world, state) {
  for (const shard of world.shards) {
    if (shard.taken) continue;
    if (Math.hypot(shard.x - comet.x, shard.y - comet.y) < comet.r + shard.r + 6) {
      shard.taken = true;
      state.shards += 1;
      addScore(state, PHYSICS.shardValue, 'shards');
    }
  }
}

export function checkHits(comet, world, state) {
  // A rock hit costs hull; a live flare costs a life. Either can end the run.
  for (const rock of world.rocks) {
    if (Math.hypot(rock.x - comet.x, rock.y - comet.y) < comet.r + rock.r) {
      state.hull -= PHYSICS.hullPerRockHit;
      // The rock shatters so one hit cannot chain into three.
      rock.x = -100;
      rock.y = -100;
      return 'rock';
    }
  }
  for (const flare of world.flares) {
    if (flare.live && Math.hypot(flare.x - comet.x, flare.y - comet.y) < comet.r + flare.r) {
      flare.live = false;
      flare.warn = -99;
      return 'flare';
    }
  }
  return null;
}

export function burst(comet, world, state) {
  // [B] BURST: 10 shards, every rock within 220 px shatters.
  if (state.shards < 10) return 0;
  state.shards -= 10;
  let cleared = 0;
  for (const rock of world.rocks) {
    if (Math.hypot(rock.x - comet.x, rock.y - comet.y) < 220) {
      rock.x = -100;
      rock.y = -100;
      cleared += 1;
    }
  }
  return cleared;
}

export function orbitLock(comet, state) {
  // [O] ORBIT LOCK: 5 shards, the comet holds its ring for 5 seconds.
  if (state.shards < 5 || comet.locked > 0) return false;
  state.shards -= 5;
  comet.locked = 5;
  return true;
}
