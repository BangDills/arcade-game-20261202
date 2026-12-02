// All drawing: the instrument-panel arena, entities, HUD, title, and game over.
import { C, MAX_SURGE, ORBIT, SHIELD, SUN, VIEW, waveName } from './config.js';
import { huskPos } from './entities.js';
import { makeRng } from './rng.js';

const MONO = "ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace";
const TAU = Math.PI * 2;

const stars = (() => {
  const rng = makeRng(8128);
  return Array.from({ length: 150 }, () => ({
    x: rng.range(0, VIEW.w),
    y: rng.range(0, VIEW.h),
    r: rng.range(0.4, 1.5),
    a: rng.range(0.06, 0.4),
    p: rng.range(0, TAU),
  }));
})();

function spacedWidth(ctx, text, gap) {
  let w = 0;
  for (const ch of text) w += ctx.measureText(ch).width + gap;
  return Math.max(0, w - gap);
}

function spaced(ctx, text, x, y, size, gap, color, align = 'left', weight = 600) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${MONO}`;
  const width = spacedWidth(ctx, text, gap);
  let cx = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  for (const ch of text) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + gap;
  }
  ctx.restore();
}

function label(ctx, text, x, y, color, align = 'left') {
  spaced(ctx, text, x, y, 10, 2.4, color, align, 600);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function diamond(ctx, x, y, rx, ry, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(rx, 0);
  ctx.lineTo(0, -ry);
  ctx.lineTo(-rx * 0.55, 0);
  ctx.lineTo(0, ry);
  ctx.closePath();
  ctx.restore();
}

function grouped(n) {
  return Math.floor(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function padded(n) {
  return String(Math.max(0, Math.floor(n))).padStart(7, '0');
}

// ---------------------------------------------------------------- background

function background(ctx, now) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, C.bgTop);
  g.addColorStop(1, C.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  const warm = ctx.createRadialGradient(VIEW.cx, VIEW.cy, 30, VIEW.cx, VIEW.cy, 520);
  warm.addColorStop(0, 'rgba(255,181,71,0.075)');
  warm.addColorStop(0.55, 'rgba(255,181,71,0.02)');
  warm.addColorStop(1, 'rgba(255,181,71,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  for (const s of stars) {
    ctx.globalAlpha = s.a * (0.55 + 0.45 * Math.sin(now * 1.1 + s.p));
    ctx.fillStyle = '#cddcff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(VIEW.cx, VIEW.cy);
  for (let i = 1; i <= 5; i++) {
    const rx = 606 * (i / 5);
    const ry = 324 * (i / 5);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
    ctx.strokeStyle = `rgba(96,132,196,${i === 5 ? 0.15 : 0.055})`;
    ctx.lineWidth = i === 5 ? 1.4 : 1;
    ctx.stroke();
  }
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU;
    const x = Math.cos(a) * 606;
    const y = Math.sin(a) * 324;
    const long = i % 5 === 0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * (long ? 10 : 4), y + Math.sin(a) * (long ? 8 : 3));
    ctx.strokeStyle = `rgba(120,160,230,${long ? 0.22 : 0.1})`;
    ctx.stroke();
  }
  const sweep = now * 0.16;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(sweep) * 606, Math.sin(sweep) * 324);
  ctx.strokeStyle = 'rgba(100,240,255,0.045)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  const vig = ctx.createRadialGradient(VIEW.cx, VIEW.cy, 240, VIEW.cx, VIEW.cy, 780);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

// ---------------------------------------------------------------- entities

function drawHusks(ctx, world, now) {
  for (const h of world.husks) {
    const p = huskPos(h);
    const grow = Math.min(1, h.born / 0.5);
    const scale = 0.55 + 0.45 * (1 - Math.pow(1 - grow, 3));
    const r = h.r * scale;
    const toSun = Math.atan2(world.sun.y - p.y, world.sun.x - p.x);

    const halo = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, r * 2.7);
    halo.addColorStop(0, 'rgba(166,139,255,0.22)');
    halo.addColorStop(0.55, 'rgba(166,139,255,0.07)');
    halo.addColorStop(1, 'rgba(166,139,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 2.7, 0, TAU);
    ctx.fill();

    if (h.charge > 0) {
      const prog = Math.max(0, Math.min(1, 1 - h.charge / h.tele));
      ctx.save();
      ctx.globalAlpha = 0.06 + 0.16 * prog;
      ctx.strokeStyle = C.danger;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 9]);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(world.sun.x, world.sun.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.12 + 0.5 * prog;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 8 + (1 - prog) * 26, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 0.25 + 0.65 * prog;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 4, toSun - 0.3, toSun + 0.3);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = grow;
    ctx.rotate(h.angle + now * 0.12);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(36,27,70,0.95)';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = h.flash > 0 ? '#ffffff' : 'rgba(190,170,255,0.92)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, TAU);
    ctx.strokeStyle = 'rgba(166,139,255,0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, TAU);
    ctx.strokeStyle = 'rgba(166,139,255,0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.strokeStyle = h.flash > 0 ? '#ffffff' : C.violet;
    ctx.fillStyle = h.flash > 0 ? '#ffffff' : C.violet;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.12, 0, TAU);
    ctx.fillStyle = 'rgba(220,210,255,0.85)';
    ctx.fill();
    ctx.fillStyle = h.flash > 0 ? '#ffffff' : C.violet;
    if (h.type === 'fan') {
      for (const off of [-0.42, 0, 0.42]) {
        ctx.beginPath();
        ctx.moveTo(Math.cos(off) * r * 0.16, Math.sin(off) * r * 0.16);
        ctx.lineTo(Math.cos(off) * r * 0.52, Math.sin(off) * r * 0.52);
        ctx.stroke();
      }
    } else if (h.type === 'spiral') {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.38, 0.2, 4.4);
      ctx.stroke();
    } else if (h.type === 'dart') {
      ctx.beginPath();
      ctx.moveTo(r * 0.52, 0);
      ctx.lineTo(-r * 0.24, -r * 0.3);
      ctx.lineTo(-r * 0.24, r * 0.3);
      ctx.closePath();
      ctx.fill();
    } else if (h.type === 'heavy') {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.14, 0, TAU);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.17, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    if (h.maxHp > 1) {
      const pipW = 7;
      const start = p.x - ((h.maxHp - 1) * pipW) / 2;
      for (let i = 0; i < h.maxHp; i++) {
        ctx.fillStyle = i < h.hp ? 'rgba(166,139,255,0.9)' : 'rgba(90,104,145,0.35)';
        ctx.fillRect(start + i * pipW, p.y - r - 11, 4, 2);
      }
    }
  }
}

function drawShards(ctx, world) {
  for (const s of world.shards) {
    const color = s.hostile ? C.hostile : s.kind === 'perfect' ? C.rimHot : C.friendly;
    const angle = Math.atan2(s.vy, s.vx);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = color;
    for (let i = 1; i < s.trail.length; i++) {
      const t = 1 - i / s.trail.length;
      ctx.globalAlpha = t * 0.38;
      ctx.lineWidth = Math.max(0.7, s.r * 1.8 * t);
      ctx.beginPath();
      ctx.moveTo(s.trail[i - 1].x, s.trail[i - 1].y);
      ctx.lineTo(s.trail[i].x, s.trail[i].y);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * 3.2, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(s.r * 2.5, 0);
    ctx.lineTo(0, -s.r * 0.95);
    ctx.lineTo(-s.r * 1.15, 0);
    ctx.lineTo(0, s.r * 0.95);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s.r * 1.1, 0);
    ctx.lineTo(0, -s.r * 0.34);
    ctx.lineTo(-s.r * 0.3, 0);
    ctx.lineTo(0, s.r * 0.34);
    ctx.closePath();
    ctx.fillStyle = '#fff8ee';
    ctx.fill();
    ctx.restore();
  }
}

function drawEmbers(ctx, world, now) {
  for (const e of world.embers) {
    const blink = e.life < 1.6 ? 0.35 + 0.65 * Math.abs(Math.sin(now * 12)) : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.16 * blink;
    ctx.fillStyle = C.friendly;
    ctx.beginPath();
    ctx.arc(e.x, e.y, 11, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = blink;
    ctx.translate(e.x, e.y);
    ctx.rotate(now * 1.6 + e.phase);
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(0, -3.2);
    ctx.lineTo(-5, 0);
    ctx.lineTo(0, 3.2);
    ctx.closePath();
    ctx.fillStyle = C.friendly;
    ctx.fill();
    ctx.restore();
  }
}

function drawShield(ctx, world) {
  const sun = world.sun;
  const a = sun.aim;
  const half = SHIELD.half;
  const R = SHIELD.r;
  ctx.save();
  ctx.translate(sun.x, sun.y);
  ctx.globalCompositeOperation = 'lighter';

  ctx.beginPath();
  ctx.arc(0, 0, R, a - half, a + half);
  ctx.strokeStyle = 'rgba(100,240,255,0.07)';
  ctx.lineWidth = 26;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, R, a - half, a + half);
  ctx.strokeStyle = 'rgba(100,240,255,0.14)';
  ctx.lineWidth = 18;
  ctx.stroke();

  if (world.rimFlash > 0) {
    ctx.globalAlpha = Math.min(1, world.rimFlash) * 0.28;
    ctx.beginPath();
    ctx.arc(0, 0, R, a - half - 0.08, a + half + 0.08);
    ctx.strokeStyle = C.rimHot;
    ctx.lineWidth = 22;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.beginPath();
  ctx.arc(0, 0, R, a - half, a + half);
  ctx.strokeStyle = C.rim;
  ctx.lineWidth = 9.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, R - 4.5, a - half, a + half);
  ctx.strokeStyle = 'rgba(226,255,255,0.78)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  for (const sign of [-1, 1]) {
    const ang = a + sign * half;
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * R, Math.sin(ang) * R, 3.4, 0, TAU);
    ctx.fillStyle = C.rimHot;
    ctx.fill();
  }

  const nx = Math.cos(a);
  const ny = Math.sin(a);
  ctx.beginPath();
  ctx.moveTo(nx * (R - 13), ny * (R - 13));
  ctx.lineTo(nx * (R + 11), ny * (R + 11));
  ctx.strokeStyle = C.rimHot;
  ctx.lineWidth = 2;
  ctx.stroke();

  for (const sign of [-1, 1]) {
    const ang = a + sign * 0.085;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * (R + 2), Math.sin(ang) * (R + 2));
    ctx.lineTo(Math.cos(ang) * (R - 7), Math.sin(ang) * (R - 7));
    ctx.strokeStyle = 'rgba(226,255,255,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

function drawSun(ctx, world, now) {
  const sun = world.sun;
  const blink = sun.invuln > 0 ? 0.55 + 0.45 * Math.sin(now * 34) : 1;
  ctx.save();
  ctx.translate(sun.x, sun.y);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = blink;

  const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 108);
  glow.addColorStop(0, 'rgba(255,236,180,0.55)');
  glow.addColorStop(0.35, 'rgba(255,181,71,0.16)');
  glow.addColorStop(1, 'rgba(255,181,71,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 108, 0, TAU);
  ctx.fill();

  ctx.rotate(now * 0.14);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    const len = 30 + Math.sin(now * 2.2 + i * 1.7) * 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 26, Math.sin(a) * 26);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.strokeStyle = 'rgba(255,181,71,0.35)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  const core = ctx.createRadialGradient(-3, -4, 1, 0, 0, 23);
  core.addColorStop(0, C.sunHot);
  core.addColorStop(0.55, C.sun);
  core.addColorStop(1, 'rgba(255,160,60,0.9)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, TAU);
  ctx.fill();

  ctx.globalAlpha = blink * 0.55;
  ctx.beginPath();
  ctx.arc(0, 0, 37, 0, TAU);
  ctx.setLineDash([2, 8]);
  ctx.strokeStyle = 'rgba(255,200,120,0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawParticles(ctx, world) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of world.particles) {
    const t = Math.max(0, p.life / p.max);
    ctx.globalAlpha = t * 0.9;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(0.3, p.size * (0.35 + 0.65 * t)), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawFloats(ctx, world) {
  for (const f of world.floats) {
    const a = Math.min(1, f.life * 3);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `700 ${f.size}px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(f.text, f.x + 1, f.y + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function drawSurge(ctx, world) {
  if (world.surgeFlash <= 0) return;
  const t = Math.min(1, world.surgeFlash / 1.2);
  const r = 50 + (1 - t) * 300;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = t * 0.5;
  ctx.strokeStyle = C.rimHot;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(world.sun.x, world.sun.y, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

function drawHitShock(ctx, world) {
  const h = world.hitShock;
  if (!h || h.t <= 0) return;
  const grow = 1 - h.t;
  ctx.save();
  ctx.globalAlpha = h.t * 0.7;
  ctx.strokeStyle = C.danger;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(h.x, h.y, 10 + grow * 76, 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = h.t * 0.35;
  ctx.beginPath();
  ctx.arc(h.x, h.y, 6 + grow * 44, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- HUD

function drawScore(ctx, value, cx, y) {
  const digits = padded(value);
  const lead = digits.length - String(Math.max(0, Math.floor(value))).length;
  ctx.save();
  ctx.font = `700 38px ${MONO}`;
  ctx.textBaseline = 'alphabetic';
  const widths = [...digits].map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0);
  let x = cx - total / 2;
  for (let i = 0; i < digits.length; i++) {
    ctx.fillStyle = i < lead ? 'rgba(234,242,255,0.2)' : C.ink;
    ctx.fillText(digits[i], x, y);
    x += widths[i];
  }
  ctx.restore();
}

function drawHud(ctx, world, state) {
  const g = ctx.createLinearGradient(0, 0, 0, 118);
  g.addColorStop(0, 'rgba(3,5,12,0.92)');
  g.addColorStop(1, 'rgba(3,5,12,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, 118);
  ctx.fillStyle = 'rgba(110,140,200,0.18)';
  ctx.fillRect(0, 95, VIEW.w, 1);
  for (let x = 0; x <= VIEW.w; x += 64) {
    ctx.fillStyle = 'rgba(110,140,200,0.2)';
    ctx.fillRect(x, 95, 1, x % 256 === 0 ? 5 : 2);
  }

  label(ctx, 'HULL', 48, 30, C.dim);
  for (let i = 0; i < SUN.hull; i++) {
    const x = 54 + i * 22;
    const on = i < world.sun.hull;
    ctx.save();
    if (on) {
      ctx.shadowBlur = 8;
      ctx.shadowColor = C.amber;
    }
    diamond(ctx, x, 58, 7, 7);
    if (on) {
      ctx.fillStyle = C.amber;
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(117,132,168,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }
  spaced(ctx, `${Math.max(0, world.sun.hull)}/${SUN.hull}`, 54 + SUN.hull * 22 + 6, 62, 11, 0.5, C.dim, 'left', 600);

  label(ctx, 'SCORE', VIEW.cx, 26, C.dim, 'center');
  drawScore(ctx, world.score, VIEW.cx, 66);
  const chainColor = world.mult > 1 ? C.amber : 'rgba(117,132,168,0.65)';
  spaced(ctx, `CHAIN ${world.combo}   ×${world.mult}`, VIEW.cx, 86, 10, 1.6, chainColor, 'center', 600);
  const chainProgress = world.mult >= 8 ? 1 : (world.combo % 6) / 6;
  ctx.fillStyle = 'rgba(117,132,168,0.22)';
  ctx.fillRect(VIEW.cx - 64, 90, 128, 2);
  ctx.fillStyle = world.mult > 1 ? C.amber : 'rgba(117,132,168,0.4)';
  ctx.fillRect(VIEW.cx - 64, 90, 128 * chainProgress, 2);

  label(ctx, 'TIDE', 1232, 30, C.dim, 'right');
  spaced(ctx, String(world.wave).padStart(2, '0'), 1232, 64, 30, 2, C.ink, 'right', 700);
  spaced(ctx, waveName(Math.max(1, world.wave)), 1232, 82, 9, 1.8, C.dim, 'right', 600);

  if (state !== 'title') {
    label(ctx, 'SURGE', 40, 678, C.dim);
    for (let i = 0; i < MAX_SURGE; i++) {
      const x = 108 + i * 30;
      roundRect(ctx, x, 669, 24, 8, 2);
      if (i < world.charges) {
        ctx.fillStyle = C.rim;
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(117,132,168,0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    spaced(ctx, 'SPACE', 108 + MAX_SURGE * 30 + 4, 678, 9, 1.6, C.dim, 'left', 500);
    spaced(ctx, 'R  RELIGHT', 1240, 694, 9, 1.8, 'rgba(117,132,168,0.55)', 'right', 500);
  }
}

function drawBanner(ctx, world) {
  const b = world.banner;
  if (!b || b.t <= 0) return;
  const a = Math.min(1, (2.4 - b.t) * 4) * Math.min(1, b.t * 2.2);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  const y = 176;
  const text = `TIDE ${String(b.wave).padStart(2, '0')}`;
  spaced(ctx, text, VIEW.cx, y, 42, 8, C.amber, 'center', 700);
  spaced(ctx, waveName(b.wave), VIEW.cx, y + 24, 10, 4, C.dim, 'center', 600);
  ctx.strokeStyle = 'rgba(255,181,71,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(VIEW.cx - 230, y - 14);
  ctx.lineTo(VIEW.cx - 140, y - 14);
  ctx.moveTo(VIEW.cx + 140, y - 14);
  ctx.lineTo(VIEW.cx + 230, y - 14);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- title

function keyChip(ctx, x, yTop, text) {
  ctx.save();
  ctx.font = `600 10px ${MONO}`;
  const w = ctx.measureText(text).width + 20;
  roundRect(ctx, x, yTop, w, 22, 5);
  ctx.fillStyle = 'rgba(100,240,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(100,240,255,0.38)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = C.rim;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x + 10, yTop + 15);
  ctx.restore();
  return w;
}

function drawSigil(ctx, now) {
  ctx.save();
  ctx.translate(930, 366);
  const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 270);
  halo.addColorStop(0, 'rgba(255,181,71,0.12)');
  halo.addColorStop(0.55, 'rgba(166,139,255,0.04)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 270, 0, TAU);
  ctx.fill();

  for (const [r, alpha] of [
    [214, 0.14],
    [172, 0.09],
    [132, 0.12],
  ]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.strokeStyle = `rgba(120,160,230,${alpha})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU;
    const long = i % 4 === 0;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 214, Math.sin(a) * 214);
    ctx.lineTo(Math.cos(a) * (214 + (long ? 9 : 4)), Math.sin(a) * (214 + (long ? 9 : 4)));
    ctx.strokeStyle = `rgba(120,160,230,${long ? 0.28 : 0.13})`;
    ctx.stroke();
  }

  ctx.save();
  ctx.setLineDash([2, 10]);
  ctx.lineDashOffset = -now * 12;
  ctx.beginPath();
  ctx.arc(0, 0, 172, 0, TAU);
  ctx.strokeStyle = 'rgba(100,240,255,0.22)';
  ctx.stroke();
  ctx.restore();

  for (let i = 0; i < 6; i++) {
    const a = now * 0.05 + i * (TAU / 6) + 0.35;
    const x = Math.cos(a) * 190;
    const y = Math.sin(a) * 190;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.PI);
    ctx.globalCompositeOperation = 'lighter';
    for (let t = 1; t <= 4; t++) {
      ctx.globalAlpha = 0.06 * (5 - t);
      ctx.fillStyle = C.hostile;
      ctx.beginPath();
      ctx.ellipse(-t * 8, 0, 7, 2.6, 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(0, -6);
    ctx.lineTo(-6, 0);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fillStyle = C.hostile;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(0, -2.2);
    ctx.lineTo(-2, 0);
    ctx.lineTo(0, 2.2);
    ctx.closePath();
    ctx.fillStyle = '#fff1f5';
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 110);
  glow.addColorStop(0, 'rgba(255,236,180,0.5)');
  glow.addColorStop(0.4, 'rgba(255,181,71,0.16)');
  glow.addColorStop(1, 'rgba(255,181,71,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 110, 0, TAU);
  ctx.fill();
  const core = ctx.createRadialGradient(-3, -4, 1, 0, 0, 26);
  core.addColorStop(0, C.sunHot);
  core.addColorStop(0.6, C.sun);
  core.addColorStop(1, 'rgba(255,160,60,0.9)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, 25, 0, TAU);
  ctx.fill();
  ctx.restore();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + now * 0.1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
    ctx.lineTo(Math.cos(a) * (40 + Math.sin(now * 1.8 + i) * 5), Math.sin(a) * (40 + Math.sin(now * 1.8 + i) * 5));
    ctx.strokeStyle = 'rgba(255,181,71,0.4)';
    ctx.stroke();
  }

  const aim = -0.9 + Math.sin(now * 0.4) * 0.05;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath();
  ctx.arc(0, 0, 78, aim - 0.55, aim + 0.55);
  ctx.strokeStyle = 'rgba(100,240,255,0.07)';
  ctx.lineWidth = 24;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 78, aim - 0.55, aim + 0.55);
  ctx.strokeStyle = C.rim;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 73, aim - 0.55, aim + 0.55);
  ctx.strokeStyle = 'rgba(226,255,255,0.75)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  for (const sign of [-1, 1]) {
    const a = aim + sign * 0.55;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 78, Math.sin(a) * 78, 3, 0, TAU);
    ctx.fillStyle = C.rimHot;
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  spaced(ctx, 'THE DARK THROWS · YOU RETURN', 930, 642, 9, 3, 'rgba(117,132,168,0.8)', 'center', 500);
}

function drawTitle(ctx, now) {
  const g = ctx.createLinearGradient(0, 0, 800, 0);
  g.addColorStop(0, 'rgba(3,5,13,0.93)');
  g.addColorStop(0.62, 'rgba(3,5,13,0.78)');
  g.addColorStop(1, 'rgba(3,5,13,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 96, 840, 624);

  label(ctx, 'A ONE-SUN ARCADE', 104, 198, C.rim);
  ctx.save();
  ctx.globalAlpha = 0.3;
  spaced(ctx, 'ORBWRIGHT', 108, 292, 76, 6, C.amber, 'left', 700);
  ctx.restore();
  spaced(ctx, 'ORBWRIGHT', 104, 288, 76, 6, C.ink, 'left', 700);
  ctx.font = `500 18px ${MONO}`;
  ctx.fillStyle = C.dim;
  ctx.fillText('Bank the shards. Keep the light.', 106, 336);

  ctx.strokeStyle = 'rgba(120,160,230,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(104, 362);
  ctx.lineTo(560, 362);
  ctx.stroke();

  const rows = [
    ['MOUSE', 'aim the rim'],
    ['WASD', 'drift the sun'],
    ['SPACE', 'surge · clears the air'],
    ['R', 'relight instantly'],
  ];
  for (let i = 0; i < rows.length; i++) {
    const top = 396 + i * 38;
    const w = keyChip(ctx, 104, top, rows[i][0]);
    ctx.font = `500 13px ${MONO}`;
    ctx.fillStyle = i === 3 ? C.dim : 'rgba(234,242,255,0.82)';
    ctx.fillText(rows[i][1], 104 + w + 14, top + 16);
  }

  const pulse = 0.55 + 0.45 * Math.sin(now * 3);
  spaced(ctx, 'PERFECT CENTRE · BANKED EDGES · GRAZES PAY MOST', 104, 550, 9, 2.2, 'rgba(117,132,168,0.75)', 'left', 500);
  ctx.save();
  ctx.globalAlpha = pulse;
  spaced(ctx, 'CLICK OR PRESS ENTER TO LIGHT THE SUN', 104, 592, 13, 2.2, C.amber, 'left', 600);
  ctx.restore();
  spaced(ctx, 'SEEDED RUNS · 60 FPS · NO NETWORK', 104, 678, 9, 2.2, 'rgba(117,132,168,0.75)', 'left', 500);
  spaced(ctx, 'v1.0', 1240, 694, 9, 2, 'rgba(117,132,168,0.5)', 'right', 500);

  drawSigil(ctx, now);
}

// ---------------------------------------------------------------- game over

function drawOver(ctx, world, now) {
  ctx.fillStyle = 'rgba(2,3,9,0.78)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  const glow = ctx.createRadialGradient(VIEW.cx, 520, 30, VIEW.cx, 520, 460);
  glow.addColorStop(0, 'rgba(255,59,92,0.14)');
  glow.addColorStop(1, 'rgba(255,59,92,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  const x = 268;
  const y = 186;
  const w = 744;
  const h = 374;
  ctx.save();
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(7,10,20,0.94)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,79,120,0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const accent = ctx.createLinearGradient(x, 0, x + w, 0);
  accent.addColorStop(0, 'rgba(255,79,120,0)');
  accent.addColorStop(0.5, 'rgba(255,79,120,0.8)');
  accent.addColorStop(1, 'rgba(255,79,120,0)');
  ctx.fillStyle = accent;
  ctx.fillRect(x + 1, y, w - 2, 2);

  for (const [cx, cy, sx, sy] of [
    [x + 12, y + 12, 1, 1],
    [x + w - 12, y + 12, -1, 1],
    [x + 12, y + h - 12, 1, -1],
    [x + w - 12, y + h - 12, -1, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + sy * 10);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + sx * 10, cy);
    ctx.strokeStyle = 'rgba(255,79,120,0.55)';
    ctx.stroke();
  }
  ctx.restore();

  spaced(ctx, 'GAME OVER', VIEW.cx, 228, 11, 6, C.danger, 'center', 700);
  spaced(ctx, 'SUN EXTINGUISHED', VIEW.cx, 286, 42, 4, C.ink, 'center', 700);
  ctx.strokeStyle = 'rgba(120,160,230,0.25)';
  ctx.beginPath();
  ctx.moveTo(VIEW.cx - 240, 308);
  ctx.lineTo(VIEW.cx + 240, 308);
  ctx.stroke();

  label(ctx, 'FINAL SCORE', VIEW.cx, 338, C.dim, 'center');
  spaced(ctx, grouped(world.score), VIEW.cx, 414, 82, 3, C.amber, 'center', 700);

  spaced(
    ctx,
    `TIDE ${String(Math.max(1, world.wave)).padStart(2, '0')}   ·   ${world.stats.kills} HUSKS   ·   BEST ×${world.bestMult}`,
    VIEW.cx,
    450,
    12,
    1.4,
    C.dim,
    'center',
    500,
  );
  spaced(ctx, (world.lastCause || 'A shard reached the sun.').toUpperCase(), VIEW.cx, 480, 10, 2.2, 'rgba(255,59,92,0.85)', 'center', 600);

  const pulse = 0.55 + 0.45 * Math.sin(now * 3.4);
  ctx.save();
  ctx.globalAlpha = pulse;
  spaced(ctx, 'PRESS R OR CLICK TO RELIGHT', VIEW.cx, 528, 12, 2.6, C.amber, 'center', 600);
  ctx.restore();
}

// ---------------------------------------------------------------- frame

export function draw(ctx, world, state, now) {
  ctx.save();
  if (world.shake > 0.3) {
    ctx.translate(Math.sin(now * 97) * world.shake * 0.45, Math.cos(now * 83) * world.shake * 0.4);
  }
  background(ctx, now);
  if (state !== 'title') {
    drawEmbers(ctx, world, now);
    drawHusks(ctx, world, now);
    drawShards(ctx, world);
    drawShield(ctx, world);
    drawSun(ctx, world, now);
    drawSurge(ctx, world);
    drawHitShock(ctx, world);
    drawParticles(ctx, world);
    drawFloats(ctx, world);
  }
  ctx.restore();

  drawHud(ctx, world, state);
  if (state === 'play') drawBanner(ctx, world);
  if (state === 'play' && world.hint > 0 && world.wave === 1) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.hint * 0.6);
    spaced(ctx, 'CATCH SHARDS ON THE RIM · CENTRE IS A PERFECT RETURN', VIEW.cx, 636, 10, 1.8, 'rgba(255,227,160,0.85)', 'center', 500);
    ctx.restore();
  }
  if (state === 'title') drawTitle(ctx, now);
  if (state === 'over') drawOver(ctx, world, now);
}
