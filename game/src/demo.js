// Staged, deterministic frames for the ?state=title|play|over&seed=N screenshot hook.
import { C, VIEW } from './config.js';
import { createHusk, createShard } from './entities.js';
import { burst, float } from './fx.js';

function stageShard(world, angle, radius, speed, hostile, aimOffset = 0, kind = 'bolt') {
  const x = VIEW.cx + Math.cos(angle) * radius;
  const y = VIEW.cy + Math.sin(angle) * radius;
  const aim = Math.atan2(world.sun.y - y, world.sun.x - x) + aimOffset;
  const s = createShard(world, x, y, aim, speed, {
    hostile,
    r: hostile ? 5.5 : 6,
    damage: hostile ? 1 : 1,
    kind,
  });
  const dir = aim;
  for (let i = 1; i <= 8; i++) {
    s.trail.push({ x: x - Math.cos(dir) * i * (speed / 34), y: y - Math.sin(dir) * i * (speed / 34) });
  }
  s.prevD = Math.hypot(x - world.sun.x, y - world.sun.y);
  return s;
}

export function stagePlay(world) {
  world.wave = 6;
  world.phase = 'active';
  world.banner = { t: 0, wave: 6 };
  world.time = 19.4;
  world.score = 18420;
  world.combo = 17;
  world.mult = 3;
  world.bestMult = 3;
  world.charges = 2;
  world.stats = { kills: 23, reflects: 64, grazes: 5, hits: 1 };
  world.sun.hull = 2;
  world.sun.invuln = 0;
  world.sun.x = 626;
  world.sun.y = 372;
  world.sun.vx = 24;
  world.sun.vy = -8;
  world.sun.aim = -2.32;
  world.shake = 3.2;
  world.rimFlash = 0.8;

  const roster = [
    ['heavy', -2.66],
    ['spiral', -1.78],
    ['fan', -0.94],
    ['dart', 0.2],
    ['drone', 1.18],
    ['fan', 2.22],
  ];
  world.husks = roster.map(([type, angle], i) => {
    const h = createHusk(world, angle, type);
    h.born = 1;
    h.phase = i * 0.9;
    h.cd = 0.8 + i * 0.4;
    if (i === 0) {
      h.charge = 0.58;
      h.tele = 0.9;
      h.hp = 3;
    }
    return h;
  });

  stageShard(world, -2.32, 104, 230, true, 0.015);
  stageShard(world, -2.08, 210, 250, true, -0.02);
  stageShard(world, -1.28, 300, 265, true, 0.03);
  stageShard(world, -0.42, 172, 235, true, 0.01);
  stageShard(world, 0.62, 286, 245, true, -0.03);
  stageShard(world, 1.54, 360, 270, true, 0.02);
  stageShard(world, 2.42, 248, 240, true, 0.02);
  stageShard(world, -2.86, 330, 255, true, -0.015);

  stageShard(world, -2.5, 248, 330, false, 0, 'returned');
  stageShard(world, -0.16, 196, 350, false, 0, 'returned');

  for (const [x, y] of [
    [760, 294],
    [520, 252],
    [412, 520],
    [852, 470],
    [706, 556],
  ]) {
    world.embers.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 5,
      phase: x * 0.01,
    });
  }

  burst(world, 584, 292, 16, C.rimHot, 150, 2.2, 0.55);
  burst(world, 748, 454, 10, C.friendly, 140, 2, 0.5);
  burst(world, 512, 470, 8, C.violet, 120, 2, 0.5);
  burst(world, 920, 300, 7, C.violet, 100, 1.8, 0.45);

  float(world, 700, 306, 'PERFECT +120', C.rimHot, 16);
  float(world, 470, 478, 'GRAZE +240', C.good, 14);
  float(world, 846, 536, 'BANK +180', C.friendly, 16);
  world.floats[0].life = 0.75;
  world.floats[0].max = 1.1;
  world.floats[1].life = 0.85;
  world.floats[1].max = 1.1;
  world.floats[2].life = 0.65;
  world.floats[2].max = 1.1;
}

export function stageOver(world) {
  world.wave = 9;
  world.phase = 'over';
  world.banner = { t: 0, wave: 9 };
  world.time = 27.5;
  world.score = 38460;
  world.combo = 0;
  world.mult = 1;
  world.bestMult = 5;
  world.charges = 0;
  world.stats = { kills: 52, reflects: 133, grazes: 9, hits: 3 };
  world.sun.hull = 0;
  world.sun.invuln = 0;
  world.sun.x = 640;
  world.sun.y = 380;
  world.sun.aim = -1.15;
  world.shake = 0;
  world.lastCause = 'A shard reached the sun.';

  const roster = [
    ['heavy', -2.7],
    ['spiral', -1.4],
    ['fan', 0.5],
    ['dart', 1.9],
    ['drone', 2.8],
  ];
  world.husks = roster.map(([type, angle], i) => {
    const h = createHusk(world, angle, type);
    h.born = 1;
    h.phase = i;
    h.cd = 1.2 + i * 0.4;
    return h;
  });

  stageShard(world, -2.1, 260, 220, true, 0.02);
  stageShard(world, 0.9, 330, 240, true, -0.02);
  stageShard(world, 2.2, 200, 230, true, 0.04);

  world.embers.push({ x: 470, y: 560, vx: 0, vy: 0, life: 4, phase: 1 });
  world.embers.push({ x: 812, y: 540, vx: 0, vy: 0, life: 4, phase: 2 });

  burst(world, 640, 380, 26, C.danger, 240, 3, 0.8);
  burst(world, 640, 380, 12, C.hostileHot, 120, 2, 0.6);
}
