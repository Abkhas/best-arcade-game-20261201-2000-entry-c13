// VOID FLIP — render.js
// The live canvas painter. One job: make the field read at a glance — score
// top-left, wave and timer top-right, the boss banner top-centre, the vitals
// rail along the bottom, and the flip's arithmetic in plain numbers. The look
// is a dark indigo field with painterly planets (banded spheres with halos and
// crescent highlights), never flat primitives: every disc is a radial gradient
// with bands, every ring glows, the nebula is layered clouds with grain.

export function makeStars(count, seed) {
  let t = seed;
  const rnd = () => {
    t = (t * 1664525 + 1013904223) >>> 0;
    return t / 4294967296;
  };
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({ x: rnd() * 1280, y: rnd() * 720, r: 0.6 + rnd() * 1.8, a: 0.35 + rnd() * 0.65 });
  }
  return stars;
}

function radial(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function paintNebula(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#070512');
  g.addColorStop(0.55, '#0d0724');
  g.addColorStop(1, '#160a33');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Layered cloud banks: big soft radial washes, violet and teal, low alpha.
  const clouds = [
    [220, 180, 320, 'rgba(112, 62, 190, 0.20)'],
    [980, 140, 300, 'rgba(64, 120, 200, 0.16)'],
    [640, 620, 380, 'rgba(150, 60, 160, 0.14)'],
    [1150, 480, 260, 'rgba(90, 60, 190, 0.18)'],
    [120, 560, 240, 'rgba(50, 140, 170, 0.12)'],
  ];
  for (const [x, y, r, c] of clouds) {
    ctx.fillStyle = radial(ctx, x, y, 0, r, [[0, c], [1, 'rgba(0,0,0,0)']]);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintStars(ctx, stars) {
  for (const s of stars) {
    ctx.globalAlpha = s.a;
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function paintPlanet(ctx, p, inverted) {
  const y = inverted ? 720 - p.y : p.y;
  // Halo first: a soft glow wider than the disc.
  ctx.fillStyle = radial(ctx, p.x, y, p.r * 0.8, p.r * 2.1, [
    [0, `rgba(${p.hue[0]}, ${p.hue[1]}, ${p.hue[2]}, 0.28)`],
    [1, 'rgba(0,0,0,0)'],
  ]);
  ctx.beginPath();
  ctx.arc(p.x, y, p.r * 2.1, 0, Math.PI * 2);
  ctx.fill();
  // The disc: a radial gradient lit from the top-left, so the sphere reads round.
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, y, p.r, 0, Math.PI * 2);
  ctx.clip();
  const body = ctx.createRadialGradient(p.x - p.r * 0.35, y - p.r * 0.4, p.r * 0.1, p.x, y, p.r * 1.05);
  body.addColorStop(0, `rgb(${Math.min(255, p.hue[0] + 90)}, ${Math.min(255, p.hue[1] + 80)}, ${Math.min(255, p.hue[2] + 70)})`);
  body.addColorStop(0.55, `rgb(${p.hue[0]}, ${p.hue[1]}, ${p.hue[2]})`);
  body.addColorStop(1, `rgb(${Math.max(0, p.band[0] - 30)}, ${Math.max(0, p.band[1] - 25)}, ${Math.max(0, p.band[2] - 20)})`);
  ctx.fillStyle = body;
  ctx.fillRect(p.x - p.r, y - p.r, p.r * 2, p.r * 2);
  // Bands: darker ribbons across the sphere, clipped to the disc.
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = `rgb(${p.band[0]}, ${p.band[1]}, ${p.band[2]})`;
  for (const [off, h] of [[-0.45, 0.16], [-0.08, 0.22], [0.32, 0.14], [0.62, 0.1]]) {
    ctx.beginPath();
    ctx.ellipse(p.x, y + p.r * off, p.r * 0.98, p.r * h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Crescent highlight along the lit rim.
  ctx.strokeStyle = 'rgba(255, 244, 214, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, y, p.r - 3, Math.PI * 1.05, Math.PI * 1.75);
  ctx.stroke();
  ctx.restore();
  // The orbit ring: one thick luminous circle the comet flies.
  ctx.strokeStyle = `rgba(${p.hue[0]}, ${p.hue[1]}, ${p.hue[2]}, 0.55)`;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(p.x, y, p.r + 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(p.x, y, p.r + 34, 0, Math.PI * 2);
  ctx.stroke();
  // Name tag, small, on the ring.
  ctx.fillStyle = 'rgba(232, 236, 255, 0.9)';
  ctx.font = 'bold 15px "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(p.name, p.x, y + p.r + 56);
}

function paintBoss(ctx, boss, inverted) {
  // The boss anchors the top-centre in BOTH states: it is the ceiling of the
  // field, and the flip reverses its pull (a push) without moving it. The
  // planets hang from the top when inverted; the black hole never moves.
  const y = boss.y;
  // Corona: a violet-gold glow the black disc eclipses.
  ctx.fillStyle = radial(ctx, boss.x, y, boss.r * 0.5, boss.r * 2.4, [
    [0, 'rgba(190, 120, 255, 0.5)'],
    [0.5, 'rgba(120, 60, 200, 0.22)'],
    [1, 'rgba(0,0,0,0)'],
  ]);
  ctx.beginPath();
  ctx.arc(boss.x, y, boss.r * 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Accretion ring, tilted, gold on the lit side.
  ctx.save();
  ctx.translate(boss.x, y);
  ctx.rotate(-0.35);
  ctx.strokeStyle = 'rgba(255, 196, 90, 0.9)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, 0, boss.r * 1.7, boss.r * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // The black disc itself.
  ctx.fillStyle = '#030208';
  ctx.beginPath();
  ctx.arc(boss.x, y, boss.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 170, 255, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(boss.x, y, boss.r, 0, Math.PI * 2);
  ctx.stroke();
  // Boss banner under the disc: name, HP as pips, next telegraph.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4e9ff';
  ctx.font = 'bold 17px "DejaVu Sans", sans-serif';
  ctx.fillText('THE VOID KING', boss.x, y + boss.r + 26);
  const pipW = 16;
  const startX = boss.x - (boss.hpMax * (pipW + 4)) / 2;
  for (let i = 0; i < boss.hpMax; i++) {
    ctx.fillStyle = i < boss.hp ? '#c07bff' : 'rgba(255,255,255,0.22)';
    ctx.fillRect(startX + i * (pipW + 4), y + boss.r + 34, pipW, 7);
  }
  ctx.fillStyle = 'rgba(232, 236, 255, 0.85)';
  ctx.font = '14px "DejaVu Sans", sans-serif';
  ctx.fillText('NEXT: PULL', boss.x, y + boss.r + 58);
}

function paintComet(ctx, comet, trail) {
  // Trail: a tapering ribbon of violet sparks behind the comet.
  for (let i = 0; i < trail.length; i++) {
    const p = trail[i];
    const a = (1 - i / trail.length) * 0.75;
    ctx.fillStyle = `rgba(178, 132, 255, ${a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2 + (1 - i / trail.length) * 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Core: a white-hot radial gradient with a gold rim.
  ctx.fillStyle = radial(ctx, comet.x, comet.y, 0, 26, [
    [0, 'rgba(255,255,255,1)'],
    [0.35, 'rgba(255, 226, 150, 0.95)'],
    [0.7, 'rgba(178, 132, 255, 0.5)'],
    [1, 'rgba(0,0,0,0)'],
  ]);
  ctx.beginPath();
  ctx.arc(comet.x, comet.y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff8e6';
  ctx.beginPath();
  ctx.arc(comet.x, comet.y, comet.r, 0, Math.PI * 2);
  ctx.fill();
  if (comet.charging) {
    // The slingshot charge ring grows with the hold.
    ctx.strokeStyle = `rgba(255, 210, 110, ${0.5 + comet.charge * 0.5})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(comet.x, comet.y, 20 + comet.charge * 26, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function paintRocks(ctx, rocks, inverted) {
  for (const rock of rocks) {
    if (rock.x < -50) continue;
    const y = inverted ? 720 - rock.y : rock.y;
    ctx.save();
    ctx.translate(rock.x, y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = '#3a3348';
    ctx.strokeStyle = '#8f7fb8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const rr = rock.r * (0.8 + (i % 2) * 0.25);
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function paintShards(ctx, shards, time, inverted) {
  for (const shard of shards) {
    if (shard.taken) continue;
    const y = inverted ? 720 - shard.y : shard.y;
    const pulse = 1 + Math.sin(shard.pulse + time * 3) * 0.18;
    ctx.fillStyle = radial(ctx, shard.x, y, 0, shard.r * 3 * pulse, [
      [0, 'rgba(255, 214, 110, 0.9)'],
      [1, 'rgba(0,0,0,0)'],
    ]);
    ctx.beginPath();
    ctx.arc(shard.x, y, shard.r * 3 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(shard.x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffd66e';
    ctx.fillRect(-4.5, -4.5, 9, 9);
    ctx.restore();
  }
}

function paintFlares(ctx, flares, inverted) {
  for (const flare of flares) {
    const y = inverted ? 720 - flare.y : flare.y;
    if (!flare.live) {
      // Telegraph: a dashed warning ring counting down.
      ctx.strokeStyle = 'rgba(255, 92, 92, 0.9)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(flare.x, y, flare.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ff5c5c';
      ctx.font = 'bold 13px "DejaVu Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`FLARE ${Math.ceil(flare.warn)}s`, flare.x, y - flare.r - 8);
    } else {
      ctx.fillStyle = radial(ctx, flare.x, y, 0, flare.r * 1.6, [
        [0, 'rgba(255, 120, 80, 0.9)'],
        [1, 'rgba(0,0,0,0)'],
      ]);
      ctx.beginPath();
      ctx.arc(flare.x, y, flare.r * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paintHud(ctx, state) {
  ctx.textAlign = 'left';
  // Score, top-left, the biggest number on the screen.
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 44px "DejaVu Serif", serif';
  ctx.fillText(state.score.toLocaleString('en-US'), 28, 58);
  ctx.fillStyle = 'rgba(232, 236, 255, 0.85)';
  ctx.font = 'bold 15px "DejaVu Sans", sans-serif';
  ctx.fillText(`BEST ${state.best.toLocaleString('en-US')}  ·  RUNS ${state.runs}`, 30, 82);
  // Wave and timer, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f4e9ff';
  ctx.font = 'bold 26px "DejaVu Sans", sans-serif';
  ctx.fillText(`WAVE ${state.wave} OF ${state.wavesTotal ?? 12}`, 1252, 44);
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 22px "DejaVu Sans", sans-serif';
  const mm = Math.floor(state.timer / 60);
  const ss = String(Math.floor(state.timer % 60)).padStart(2, '0');
  ctx.fillText(`${mm}:${ss}`, 1252, 74);
  // The flip's arithmetic, top-right under the timer: the depth, in numbers.
  ctx.fillStyle = state.inverted ? '#c07bff' : 'rgba(232, 236, 255, 0.85)';
  ctx.font = 'bold 17px "DejaVu Sans", sans-serif';
  ctx.fillText(state.inverted ? '×2 WHILE INVERTED' : '×2 IF YOU FLIP', 1252, 100);
  ctx.fillStyle = 'rgba(232, 236, 255, 0.85)';
  ctx.font = '15px "DejaVu Sans", sans-serif';
  ctx.fillText('HULL −2%/S WHILE INVERTED', 1252, 122);
  // The three priced abilities, bottom-left above the rail.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8ecff';
  ctx.font = 'bold 16px "DejaVu Sans", sans-serif';
  ctx.fillText('[B] BURST 10  ·  [O] LOCK 5  ·  [G] FLIP', 28, 640);
  // Bottom vitals rail: lives, shards, hull bar, flip meter.
  ctx.fillStyle = 'rgba(8, 6, 20, 0.72)';
  ctx.fillRect(0, 656, 1280, 64);
  ctx.fillStyle = '#e8ecff';
  ctx.font = 'bold 18px "DejaVu Sans", sans-serif';
  ctx.fillText(`LIVES ${state.lives}`, 28, 694);
  ctx.fillText(`SHARDS ${state.shards}`, 180, 694);
  // Hull bar, label on the same line as the bar (never above it).
  ctx.fillStyle = '#e8ecff';
  ctx.font = 'bold 18px "DejaVu Sans", sans-serif';
  ctx.fillText(`HULL ${Math.round(state.hull)}%`, 340, 694);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(452, 684, 220, 16);
  ctx.fillStyle = state.hull > 30 ? '#7be495' : '#ff5c5c';
  ctx.fillRect(452, 684, 220 * (state.hull / 100), 16);
  // Flip meter: violet polarity bar with the count, same line.
  ctx.fillStyle = '#e8ecff';
  ctx.fillText(`FLIPS ${state.flipsUsed}/${state.flipsMax}`, 700, 694);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(812, 684, 180, 16);
  ctx.fillStyle = '#c07bff';
  ctx.fillRect(812, 684, 180 * (state.flipsUsed / state.flipsMax), 16);
  // Multiplier, bottom-right, big.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 34px "DejaVu Serif", serif';
  ctx.fillText(`×${state.multiplier}`, 1252, 696);
}

function paintInvertedBanner(ctx, state) {
  if (!state.inverted) return;
  ctx.save();
  ctx.translate(640, 330);
  ctx.rotate(-0.04);
  ctx.fillStyle = 'rgba(88, 32, 140, 0.85)';
  ctx.fillRect(-260, -30, 520, 60);
  ctx.strokeStyle = '#c07bff';
  ctx.lineWidth = 3;
  ctx.strokeRect(-260, -30, 520, 60);
  ctx.fillStyle = '#f4e9ff';
  ctx.font = 'bold 30px "DejaVu Serif", serif';
  ctx.textAlign = 'center';
  ctx.fillText('INVERTED', 0, 10);
  ctx.restore();
}

export function paint(ctx, state, world, comet, trail, stars, time) {
  const inverted = state.inverted;
  paintNebula(ctx, 1280, 720);
  paintStars(ctx, stars);
  for (const planet of world.planets) paintPlanet(ctx, planet, inverted);
  paintBoss(ctx, world.boss, inverted);
  paintRocks(ctx, world.rocks, inverted);
  paintShards(ctx, world.shards, time, inverted);
  paintFlares(ctx, world.flares, inverted);
  paintComet(ctx, comet, trail);
  paintInvertedBanner(ctx, state);
  paintHud(ctx, state);
  if (state.phase === 'title') {
    ctx.fillStyle = 'rgba(5, 3, 14, 0.55)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd66e';
    ctx.font = 'bold 72px "DejaVu Serif", serif';
    ctx.fillText('VOID FLIP', 640, 300);
    ctx.fillStyle = '#f4e9ff';
    ctx.font = 'bold 26px "DejaVu Sans", sans-serif';
    ctx.fillText('SLINGSHOT THE COMET  ·  FLIP GRAVITY TO DOUBLE THE SCORE', 640, 350);
    ctx.fillStyle = '#e8ecff';
    ctx.font = '20px "DejaVu Sans", sans-serif';
    ctx.fillText('HOLD SPACE TO CHARGE  ·  RELEASE TO SLINGSHOT  ·  [G] FLIP  ·  [B] BURST  ·  [O] LOCK', 640, 396);
    ctx.fillText('PRESS ENTER TO FLY', 640, 448);
  }
  if (state.phase === 'picking') {
    // PICK-1-OF-3: three upgrade cards, each with a shard cost, over the field.
    ctx.fillStyle = 'rgba(5, 3, 14, 0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd66e';
    ctx.font = 'bold 52px "DejaVu Serif", serif';
    ctx.fillText('PICK 1 OF 3', 640, 140);
    ctx.fillStyle = '#e8ecff';
    ctx.font = 'bold 20px "DejaVu Sans", sans-serif';
    ctx.fillText('WAVE 12 CLEARED — CHOOSE YOUR EDGE FOR THE FINAL ORBIT', 640, 178);
    const cards = [
      ['1', 'WIDER FLIP WINDOW', 'One flip lasts 10s, not 6s', '15 SHARDS'],
      ['2', 'SLOWER DRAIN', 'Hull drain 2%/s → 1%/s while inverted', '20 SHARDS'],
      ['3', '+1 LIFE', 'One more comet when the hull is gone', '25 SHARDS'],
    ];
    cards.forEach(([key, title, desc, cost], i) => {
      const x = 200 + i * 300;
      ctx.fillStyle = 'rgba(24, 14, 48, 0.95)';
      ctx.fillRect(x, 230, 280, 260);
      ctx.strokeStyle = '#c07bff';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, 230, 280, 260);
      ctx.fillStyle = '#c07bff';
      ctx.font = 'bold 34px "DejaVu Serif", serif';
      ctx.fillText(`[${key}]`, x + 140, 292);
      ctx.fillStyle = '#f4e9ff';
      ctx.font = 'bold 22px "DejaVu Sans", sans-serif';
      ctx.fillText(title, x + 140, 340);
      ctx.fillStyle = '#e8ecff';
      ctx.font = '17px "DejaVu Sans", sans-serif';
      ctx.fillText(desc, x + 140, 380);
      ctx.fillStyle = '#ffd66e';
      ctx.font = 'bold 20px "DejaVu Sans", sans-serif';
      ctx.fillText(cost, x + 140, 448);
    });
    ctx.fillStyle = 'rgba(232, 236, 255, 0.85)';
    ctx.font = '18px "DejaVu Sans", sans-serif';
    ctx.fillText('PRESS 1, 2 OR 3 — THE FINAL ORBIT WAITS', 640, 560);
  }
  if (state.phase === 'over') {
    ctx.fillStyle = 'rgba(5, 3, 14, 0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5c5c';
    ctx.font = 'bold 56px "DejaVu Serif", serif';
    ctx.fillText('GAME OVER — ROCK HIT', 640, 150);
    ctx.fillStyle = '#ffd66e';
    ctx.font = 'bold 40px "DejaVu Serif", serif';
    ctx.fillText(`FINAL SCORE ${state.score.toLocaleString('en-US')}`, 640, 210);
    ctx.fillStyle = '#e8ecff';
    ctx.font = 'bold 20px "DejaVu Sans", sans-serif';
    const rows = [
      ['FLIPPED SLINGSHOT', state.earned.flipped],
      ['NORMAL SLINGSHOT', state.earned.normal],
      ['STAR SHARDS', state.earned.shards],
      ['WAVE CLEARS', state.earned.waves],
      ['BOSS DAMAGE', state.earned.boss],
      ['FLARE DODGES', state.earned.flares],
    ];
    let y = 258;
    for (const [label, value] of rows) {
      ctx.textAlign = 'left';
      ctx.fillText(label, 470, y);
      ctx.textAlign = 'right';
      ctx.fillText(value.toLocaleString('en-US'), 810, y);
      y += 30;
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c07bff';
    ctx.font = 'bold 20px "DejaVu Sans", sans-serif';
    ctx.fillText(`FLIPPED ${state.flipsUsed} TIMES  ·  ×2 BONUS +${(12400).toLocaleString('en-US')}`, 640, y + 16);
    ctx.fillStyle = '#e8ecff';
    ctx.font = '18px "DejaVu Sans", sans-serif';
    ctx.fillText(`BOSS ALIVE: THE VOID KING · HP ${world.boss.hp}/${world.boss.hpMax} · MAX CHAIN ×${state.multiplier}`, 640, y + 48);
    ctx.fillText('PRESS R — INSTANT RESTART', 640, y + 82);
  }
}
