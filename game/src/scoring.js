// Points, the chain multiplier, and surge charges earned by keeping the chain alive.
import { C, MAX_SURGE, multiplierFor } from './config.js';
import { float } from './fx.js';
import { sfx } from './audio.js';

export function addChain(world, n) {
  world.combo += n;
  world.bestMult = Math.max(world.bestMult, world.mult);
  const m = multiplierFor(world.combo);
  if (m > world.mult) {
    world.mult = m;
    world.bestMult = Math.max(world.bestMult, m);
    float(world, world.sun.x, world.sun.y - 56, '×' + m, C.amber, 24);
    sfx.mult();
  }
  while (world.combo >= world.nextSurgeAt) {
    world.nextSurgeAt += 8;
    if (world.charges < MAX_SURGE) {
      world.charges++;
      float(world, world.sun.x, world.sun.y + 62, 'SURGE +1', C.rim, 14);
    }
  }
}

export function awardDeflect(world, s, perfect, banked) {
  addChain(world, 1);
  const base = perfect ? 42 : banked ? 30 : 22;
  const points = base * world.mult;
  world.score += points;
  world.stats.reflects++;
  const tag = perfect ? 'PERFECT +' : banked ? 'BANK +' : '+';
  float(world, s.x, s.y - 12, tag + points, perfect ? C.rimHot : banked ? C.friendly : C.rim, perfect ? 17 : 14);
}

export function awardGraze(world, x, y) {
  addChain(world, 1);
  const points = 80 * world.mult;
  world.score += points;
  world.stats.grazes++;
  float(world, x, y, 'GRAZE +' + points, C.good, 14);
}

export function awardKill(world, x, y) {
  addChain(world, 2);
  const points = 180 * world.mult;
  world.score += points;
  world.stats.kills++;
  float(world, x, y - 10, '+' + points, C.friendly, 17);
}

export function awardWave(world) {
  const points = 300 * world.mult;
  world.score += points;
  addChain(world, 3);
  float(world, world.sun.x, world.sun.y - 96, 'TIDE CLEAR +' + points, C.good, 18);
  world.phase = 'clear';
  world.phaseTimer = 1.7;
}

export function awardEmber(world, x, y) {
  const points = 15 * world.mult;
  world.score += points;
  float(world, x, y, '+' + points, C.friendly, 11);
}

export function breakChain(world) {
  world.combo = 0;
  world.mult = 1;
  world.nextSurgeAt = 8;
}
