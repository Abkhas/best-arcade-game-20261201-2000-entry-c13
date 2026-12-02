// VOID FLIP — input.js
// Keyboard only, same-frame answers: the flip, the burst, the lock and the
// slingshot charge are all one keypress, no menus between the player and the
// decision. R restarts instantly from the game-over screen; Enter starts.

import { toggleFlip, spendShards } from './state.js';
import { burst, orbitLock, releaseSlingshot } from './physics.js';
import { COSTS } from './config.js';

export function bindInput(canvas, game) {
  const keys = new Set();

  function onKeyDown(e) {
    if (e.repeat) return;
    keys.add(e.code);
    const { state, comet, world } = game;
    if (state.phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      game.startRun();
      e.preventDefault();
      return;
    }
    if (state.phase === 'over' && e.code === 'KeyR') {
      game.startRun();
      return;
    }
    if (state.phase !== 'playing') return;
    if (e.code === 'Space') {
      comet.charging = true;
      e.preventDefault();
    }
    if (e.code === 'KeyG') {
      // [G] FLIP: free in shards, priced in hull — the whole bet of the game.
      // Toggles: invert, then flip back to restore before the drain bites.
      toggleFlip(state);
    }
    if (e.code === 'KeyB') {
      const cleared = burst(comet, world, state);
      if (cleared > 0) game.flash(`BURST! ${cleared} ROCKS SHATTERED`);
      else if (state.shards < COSTS.burstShards) game.flash('BURST NEEDS 10 SHARDS');
    }
    if (e.code === 'KeyO') {
      if (orbitLock(comet, state)) game.flash('ORBIT LOCKED — 5s');
      else if (state.shards < COSTS.lockShards) game.flash('LOCK NEEDS 5 SHARDS');
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
    if (e.code === 'Space' && game.state.phase === 'playing') {
      releaseSlingshot(game.comet, game.state);
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // Mouse: press and hold on the canvas charges the slingshot the same way.
  canvas.addEventListener('pointerdown', (e) => {
    if (game.state.phase !== 'playing') return;
    game.comet.charging = true;
    e.preventDefault();
  });
  window.addEventListener('pointerup', () => {
    if (game.state.phase === 'playing') releaseSlingshot(game.comet, game.state);
  });

  return keys;
}

export function steering(keys, comet, dt) {
  // Arrow keys nudge the comet: a small thrust, answered on the same frame.
  const thrust = 260;
  if (keys.has('ArrowLeft')) comet.vx -= thrust * dt;
  if (keys.has('ArrowRight')) comet.vx += thrust * dt;
  if (keys.has('ArrowUp')) comet.vy -= thrust * dt;
  if (keys.has('ArrowDown')) comet.vy += thrust * dt;
}
