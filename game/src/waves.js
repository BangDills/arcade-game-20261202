// Wave composition and progression: one anchor pattern per wave, then a growing mix.
import { C, MAX_SURGE, SUN, VIEW, tuning } from './config.js';
import { createHusk } from './entities.js';
import { awardWave } from './scoring.js';
import { float } from './fx.js';
import { sfx } from './audio.js';

export function beginRun(world) {
  world.wave = 1;
  world.husks.length = 0;
  world.hint = 8;
  startWave(world);
}

export function startWave(world) {
  const n = world.wave;
  world.phase = 'active';
  world.banner = { t: 2.4, wave: n };
  const t = tuning(n);
  const roster = composition(n, t.count, world.rng);
  for (let i = 0; i < roster.length; i++) {
    const angle = -Math.PI / 2 + (i / roster.length) * Math.PI * 2 + world.rng.range(-0.14, 0.14);
    world.husks.push(createHusk(world, angle, roster[i]));
  }
  sfx.wave();
}

function composition(wave, count, rng) {
  const pool = ['drone'];
  if (wave >= 2) pool.push('fan');
  if (wave >= 3) pool.push('spiral');
  if (wave >= 4) pool.push('dart');
  if (wave >= 5) pool.push('heavy');
  const anchors = ['drone', 'fan', 'spiral', 'dart', 'heavy'];
  const out = [anchors[(wave - 1) % anchors.length]];
  for (let i = 1; i < count; i++) out.push(rng.pick(pool));
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

export function updateWaves(world, dt) {
  if (world.banner.t > 0) world.banner.t -= dt;
  if (world.hint > 0) world.hint -= dt;
  if (world.phase === 'clear') {
    world.phaseTimer -= dt;
    if (world.phaseTimer <= 0) {
      world.wave += 1;
      startWave(world);
    }
    return;
  }
  if (world.phase !== 'active') return;
  if (world.husks.length === 0 && !world.shards.some((s) => s.hostile)) {
    awardWave(world);
    world.charges = Math.min(MAX_SURGE, world.charges + 1);
    if (world.wave % 3 === 0 && world.sun.hull < SUN.hull) {
      world.sun.hull += 1;
      float(world, VIEW.cx, VIEW.cy + 74, 'HULL RESTORED', C.good, 16);
    }
  }
}
