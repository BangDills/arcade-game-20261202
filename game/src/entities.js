// The living pieces: husks that throw shards, the shards themselves, and the embers they drop.
import { C, HUSK_TYPES, ORBIT, SHIELD, SUN, VIEW, tuning } from './config.js';
import { burst, float, spark } from './fx.js';
import { awardDeflect, awardEmber, awardGraze, awardKill, breakChain } from './scoring.js';
import { sfx } from './audio.js';

export function huskPos(h) {
  return {
    x: VIEW.cx + Math.cos(h.angle) * ORBIT.rx,
    y: VIEW.cy + Math.sin(h.angle) * ORBIT.ry,
  };
}

export function createHusk(world, angle, type) {
  const base = HUSK_TYPES[type];
  const hp = base.hp + (type === 'heavy' ? Math.floor(world.wave / 8) : 0);
  return {
    type,
    angle,
    r: base.r,
    hp,
    maxHp: hp,
    born: 0,
    cd: world.rng.range(0.9, 1.7),
    charge: 0,
    tele: base.tele,
    phase: world.rng.range(0, Math.PI * 2),
    drift: world.rng.range(-0.028, 0.028),
    flash: 0,
  };
}

export function updateHusk(world, h, dt) {
  h.born += dt;
  h.flash = Math.max(0, h.flash - dt * 4);
  if (h.born < 0.85) return;
  h.angle += h.drift * dt;
  const t = tuning(world.wave);
  if (h.charge > 0) {
    h.charge -= dt;
    if (h.charge <= 0) fireHusk(world, h, t);
  } else {
    h.cd -= dt;
    if (h.cd <= 0) h.charge = h.tele * Math.max(0.72, t.fire);
  }
}

function fireHusk(world, h, t) {
  const p = huskPos(h);
  const lead = 0.14 + Math.min(0.1, world.wave * 0.006);
  const targetX = world.sun.x + world.sun.vx * lead;
  const targetY = world.sun.y + world.sun.vy * lead;
  const base = Math.atan2(targetY - p.y, targetX - p.x);
  const speed = t.speed * HUSK_TYPES[h.type].speed * world.rng.range(0.94, 1.08);
  const spread = world.wave < 4 ? 0.025 : 0.01;
  const throwOne = (offset, mul = 1, radius = 6) => {
    createShard(world, p.x, p.y, base + offset + world.rng.range(-spread, spread), speed * mul, {
      hostile: true,
      r: radius,
      damage: 1,
      kind: 'bolt',
    });
  };
  if (h.type === 'fan') {
    throwOne(-0.18);
    throwOne(0);
    throwOne(0.18);
  } else if (h.type === 'spiral') {
    const offset = Math.sin(h.phase) * 0.2;
    throwOne(offset);
    throwOne(offset + 0.3);
    h.phase += 0.7;
  } else if (h.type === 'heavy') {
    throwOne(0, 1, 9.5);
  } else {
    throwOne(0);
  }
  h.cd = HUSK_TYPES[h.type].interval * Math.max(0.58, t.fire);
}

export function createShard(world, x, y, angle, speed, opts = {}) {
  const s = {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    angle,
    speed,
    r: opts.r ?? 6,
    hostile: opts.hostile ?? true,
    damage: opts.damage ?? 1,
    kind: opts.kind ?? 'bolt',
    trail: [],
    life: 0,
    step: 0,
    grazed: false,
    prevD: 9999,
  };
  world.shards.push(s);
  return s;
}

function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Returns false when the shard should be removed.
export function updateShard(world, s, dt) {
  s.life += dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.step++ % 2 === 0) {
    s.trail.unshift({ x: s.x, y: s.y });
    if (s.trail.length > 8) s.trail.pop();
  }

  if (!s.hostile) {
    if (s.life > 2.6) return false;
    let killed = false;
    for (const h of [...world.husks]) {
      const p = huskPos(h);
      if (Math.hypot(p.x - s.x, p.y - s.y) < h.r + s.r + 10) {
        if (damageHusk(world, h, s.damage, s.x, s.y)) killed = true;
        else return false;
      }
    }
    if (killed) {
      s.life = Math.min(s.life, 1.4);
      return true;
    }
    return true;
  }

  const sun = world.sun;
  const dx = sun.x - s.x;
  const dy = sun.y - s.y;
  const d = Math.hypot(dx, dy);
  const ang = Math.atan2(s.y - sun.y, s.x - sun.x);
  const delta = angleDelta(ang, sun.aim);

  if (
    d <= SHIELD.r + s.r + 3 &&
    d >= SHIELD.r - SHIELD.band - s.r &&
    Math.abs(delta) <= SHIELD.half + 0.05
  ) {
    reflectShard(world, s, delta);
    return true;
  }

  if (d < SUN.r + s.r) {
    if (sun.invuln <= 0) hullHit(world, s);
    else spark(world, s.x, s.y, C.rimHot, 6, 120);
    return false;
  }

  // A shard that passed within 42 units and is now moving away was a close call.
  if (!s.grazed && d < 42 && d > s.prevD + 0.15 && s.prevD < 42) {
    s.grazed = true;
    awardGraze(world, s.x, s.y);
    sfx.graze();
    spark(world, s.x, s.y, C.good, 5, 80);
  }
  s.prevD = d;

  if (s.life > 8 || s.x < -160 || s.x > VIEW.w + 160 || s.y < -160 || s.y > VIEW.h + 160) return false;
  return true;
}

function reflectShard(world, s, delta) {
  const sun = world.sun;
  const perfect = Math.abs(delta) < 0.085;
  const banked = Math.abs(delta) > 0.27;
  const bank = Math.max(-1, Math.min(1, delta / SHIELD.half)) * 0.82;
  const out = sun.aim + bank;
  s.hostile = false;
  s.kind = perfect ? 'perfect' : 'returned';
  s.damage = perfect ? 2 : 1;
  s.speed *= perfect ? 1.72 : 1.45;
  s.vx = Math.cos(out) * s.speed;
  s.vy = Math.sin(out) * s.speed;
  s.angle = out;
  s.trail.length = 0;
  s.life = 0;
  s.grazed = true;
  world.rimFlash = perfect ? 1.6 : 1;
  world.shake = Math.max(world.shake, perfect ? 5 : 2);
  awardDeflect(world, s, perfect, banked);
  sfx.deflect(perfect);
  burst(world, s.x, s.y, perfect ? 12 : 6, perfect ? C.rimHot : C.rim, perfect ? 190 : 120, 2, 0.4);
}

function hullHit(world, s) {
  const sun = world.sun;
  sun.hull -= 1;
  sun.invuln = SUN.invuln;
  world.shake = 26;
  world.chipFlash = 1.4;
  world.hitShock = { x: s.x, y: s.y, t: 1 };
  world.stats.hits++;
  world.lastCause = 'A shard reached the sun.';
  breakChain(world);
  burst(world, s.x, s.y, 30, C.danger, 300, 3.4, 0.9);
  burst(world, s.x, s.y, 10, C.hostileHot, 110, 2, 0.5);
  float(world, sun.x, sun.y - 46, 'HULL BREACH', C.danger, 20);
  sfx.hull();
  if (sun.hull <= 0) {
    world.dead = true;
    sfx.over();
  }
}

export function damageHusk(world, h, dmg, sx, sy) {
  h.hp -= dmg;
  h.flash = 0.25;
  const p = huskPos(h);
  if (h.hp > 0) {
    spark(world, sx, sy, C.violet, 6, 130);
    return false;
  }
  const at = world.husks.indexOf(h);
  if (at !== -1) world.husks.splice(at, 1);
  awardKill(world, p.x, p.y);
  burst(world, p.x, p.y, 24, C.violet, 250, 3, 0.8);
  burst(world, p.x, p.y, 8, C.amber, 150, 2, 0.6);
  for (let i = 0; i < 3; i++) spawnEmber(world, p.x, p.y);
  world.shake = Math.max(world.shake, 7);
  sfx.kill();
  return true;
}

export function spawnEmber(world, x, y) {
  const a = world.rng.range(0, Math.PI * 2);
  const v = world.rng.range(40, 150);
  world.embers.push({
    x,
    y,
    vx: Math.cos(a) * v,
    vy: Math.sin(a) * v,
    life: 7,
    phase: world.rng.range(0, Math.PI * 2),
  });
}

export function updateEmbers(world, dt) {
  const sun = world.sun;
  for (let i = world.embers.length - 1; i >= 0; i--) {
    const e = world.embers[i];
    e.life -= dt;
    const dx = sun.x - e.x;
    const dy = sun.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 240) {
      const acc = 1600 * (1 - d / 280) + 240;
      e.vx += (dx / d) * acc * dt;
      e.vy += (dy / d) * acc * dt;
    }
    const drag = Math.exp(-1.4 * dt);
    e.vx *= drag;
    e.vy *= drag;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (d < 24) {
      awardEmber(world, e.x, e.y);
      spark(world, e.x, e.y, C.friendly, 6, 100);
      sfx.ui();
      world.embers.splice(i, 1);
      continue;
    }
    if (e.life <= 0) world.embers.splice(i, 1);
  }
}
