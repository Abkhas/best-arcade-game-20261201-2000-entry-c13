// VOID FLIP — main.js
// The loop: one frame is physics, then world, then the flip's drain, then the
// paint. Death is explicit — a rock hit or a live flare ends the run with a
// reason on the screen — and R restarts instantly. Nothing here fetches the
// network: the whole game is static files, and the canvas is the only output.

import { newRun, saveState, tickFlip } from './state.js';
import { makeWorld, moveWorld } from './world.js';
import { makeComet, stepComet, checkClosePass, checkPickups, checkHits } from './physics.js';
import { paint, makeStars } from './render.js';
import { bindInput, steering } from './input.js';
import { SAVE } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  state: saveState(),
  world: makeWorld(SAVE.wave),
  comet: makeComet(),
  trail: [],
  stars: makeStars(420, 1337),
  time: 0,
  notice: '',
  noticeUntil: 0,
  startRun() {
    this.state = newRun();
    this.state.phase = 'playing';
    this.world = makeWorld(1);
    this.comet = makeComet();
    this.trail = [];
  },
  flash(text) {
    this.notice = text;
    this.noticeUntil = this.time + 1.6;
  },
};

const keys = bindInput(canvas, game);

function die(cause) {
  // The caller already spent the life; die only ends the run and keeps the best.
  const { state } = game;
  state.phase = 'over';
  state.deaths += 1;
  if (state.score > state.best) state.best = state.score;
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last ?? now)) / 1000);
  frame.last = now;
  game.time += dt;
  const { state, world, comet } = game;

  if (state.phase === 'playing') {
    steering(keys, comet, dt);
    stepComet(comet, world, state, dt);
    moveWorld(world, dt, state.inverted);
    tickFlip(state, dt);
    checkClosePass(comet, world, state);
    checkPickups(comet, world, state);
    const hit = checkHits(comet, world, state);
    if (hit === 'flare') {
      state.lives -= 1;
      if (state.lives <= 0) die('flare');
      else game.flash('FLARE HIT — 1 LIFE LOST');
    } else if (hit === 'rock' && state.hull <= 0) {
      state.lives -= 1;
      state.hull = 100;
      if (state.lives <= 0) die('rock');
      else game.flash('HULL GONE — 1 LIFE LOST');
    }
    state.timer -= dt;
    if (state.timer <= 0 && state.phase === 'playing') {
      // Wave cleared: the next wave starts, the ledger grows.
      state.earned.waves += 1500 * state.wave;
      state.score += 1500 * state.wave;
      if (state.wave >= 12) {
        state.phase = 'picking';
      } else {
        state.wave += 1;
        state.timer = 90;
        game.world = makeWorld(state.wave);
        game.flash(`WAVE ${state.wave} — THE FIELD GROWS`);
      }
    }
    // Trail: the last 14 comet positions, for the flame ribbon.
    game.trail.unshift({ x: comet.x, y: comet.y });
    if (game.trail.length > 14) game.trail.pop();
  }

  paint(ctx, state, world, comet, game.trail, game.stars, game.time);
  if (game.notice && game.time < game.noticeUntil) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd66e';
    ctx.font = 'bold 22px "DejaVu Sans", sans-serif';
    ctx.fillText(game.notice, 640, 120);
  }
  requestAnimationFrame(frame);
}

// The picking phase (wave 12 cleared) is a PICK-1-OF-3 screen drawn by the
// same painter: the player takes one card, then the final wave begins.
document.addEventListener('keydown', (e) => {
  if (game.state.phase !== 'picking') return;
  if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
    game.state.phase = 'playing';
    game.state.timer = 90;
    game.flash('FINAL ORBIT — FLIP OR FALL');
  }
});

requestAnimationFrame(frame);
