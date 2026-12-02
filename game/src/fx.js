// Particles and floating score text: the only things allowed to be purely cosmetic.
import { C } from './config.js';

export function burst(world, x, y, count, color, speed = 180, size = 3, life = 0.65) {
  const rng = world.rng;
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, Math.PI * 2);
    const v = speed * rng.range(0.25, 1);
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: life * rng.range(0.6, 1.15),
      max: life,
      size: size * rng.range(0.6, 1.4),
      color,
      drag: rng.range(2.2, 4.4),
    });
  }
}

export function spark(world, x, y, color, count = 4, speed = 90) {
  burst(world, x, y, count, color, speed, 2, 0.35);
}

export function float(world, x, y, text, color = C.ink, size = 16) {
  world.floats.push({ x, y, text, color, size, life: 1.1, max: 1.1 });
}

export function updateFx(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      world.particles.splice(i, 1);
      continue;
    }
    const drag = Math.exp(-p.drag * dt);
    p.vx *= drag;
    p.vy *= drag;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  for (let i = world.floats.length - 1; i >= 0; i--) {
    const f = world.floats[i];
    f.life -= dt;
    f.y -= 22 * dt;
    if (f.life <= 0) world.floats.splice(i, 1);
  }
  world.shake = Math.max(0, world.shake - world.shake * 5 * dt - 6 * dt);
  world.rimFlash = Math.max(0, world.rimFlash - dt * 3.2);
  world.chipFlash = Math.max(0, world.chipFlash - dt * 2.4);
  world.surgeFlash = Math.max(0, world.surgeFlash - dt * 2.4);
  if (world.hitShock) world.hitShock.t = Math.max(0, world.hitShock.t - dt * 2.2);
}
