// Boot, run state, fixed-step simulation, and the demo hook used for screenshots.
import { C, MAX_SURGE, SHIELD, SUN, VIEW } from './config.js';
import { makeRng } from './rng.js';
import { createInput } from './input.js';
import { beginRun, updateWaves } from './waves.js';
import { damageHusk, huskPos, updateEmbers, updateHusk, updateShard } from './entities.js';
import { burst, updateFx } from './fx.js';
import { draw } from './render.js';
import { sfx } from './audio.js';
import { stageOver, stagePlay } from './demo.js';

const STEP = 1 / 120;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const input = createInput(canvas);

function createWorld(seed) {
  return {
    seed,
    rng: makeRng(seed),
    time: 0,
    score: 0,
    combo: 0,
    mult: 1,
    bestMult: 1,
    charges: 1,
    nextSurgeAt: 8,
    surgeCd: 0,
    surgeFlash: 0,
    wave: 1,
    phase: 'idle',
    phaseTimer: 0,
    banner: { t: 0, wave: 1 },
    hint: 0,
    husks: [],
    shards: [],
    embers: [],
    particles: [],
    floats: [],
    sun: {
      x: VIEW.cx,
      y: VIEW.cy,
      vx: 0,
      vy: 0,
      aim: -Math.PI / 2,
      aimSource: 'mouse',
      hull: SUN.hull,
      invuln: 0,
    },
    stats: { kills: 0, reflects: 0, grazes: 0, hits: 0 },
    shake: 0,
    rimFlash: 0,
    chipFlash: 0,
    hitShock: { x: 0, y: 0, t: 0 },
    dead: false,
    lastCause: '',
  };
}

// Fresh seeds come from the platform, never Math.random, so a seed names a whole run.
let fallbackSeed = 0x2f6e2b1;
function nextSeed() {
  const word = new Uint32Array(1);
  if (globalThis.crypto?.getRandomValues) {
    crypto.getRandomValues(word);
    return word[0] || 1;
  }
  fallbackSeed = (fallbackSeed * 1664525 + 1013904223) >>> 0;
  return fallbackSeed;
}

let state = 'title';
let world = createWorld(1);
let demo = false;
let acc = 0;
let last = performance.now();

const params = new URLSearchParams(location.search);
const requested = params.get('state') ?? params.get('shot');
const requestedSeed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;

if (requested === 'play') {
  world = createWorld(requestedSeed);
  stagePlay(world);
  state = 'play';
  demo = true;
} else if (requested === 'over') {
  world = createWorld(requestedSeed);
  stageOver(world);
  state = 'over';
  demo = true;
}

function startRun(seed = nextSeed()) {
  world = createWorld(seed);
  state = 'play';
  acc = 0;
  beginRun(world);
}

function surge() {
  if (world.charges <= 0 || world.surgeCd > 0) return;
  world.charges--;
  world.surgeCd = 0.45;
  world.surgeFlash = 1.2;
  world.chipFlash = 1;
  world.shake = Math.max(world.shake, 10);
  sfx.surge();
  for (let i = world.shards.length - 1; i >= 0; i--) {
    const s = world.shards[i];
    if (s.hostile && Math.hypot(s.x - world.sun.x, s.y - world.sun.y) < 165) {
      burst(world, s.x, s.y, 7, C.rimHot, 200, 2, 0.5);
      world.shards.splice(i, 1);
    }
  }
  for (const h of [...world.husks]) {
    const p = huskPos(h);
    if (Math.hypot(p.x - world.sun.x, p.y - world.sun.y) < 250) damageHusk(world, h, 1, p.x, p.y);
  }
  burst(world, world.sun.x, world.sun.y, 36, C.rim, 420, 3, 0.75);
}

function updateSun(dt) {
  const sun = world.sun;
  const k = input.keys;
  if (input.mouse.moved) sun.aimSource = 'mouse';

  let ax = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0);
  let ay = (k.has('KeyS') ? 1 : 0) - (k.has('KeyW') ? 1 : 0);
  const len = Math.hypot(ax, ay);
  if (len > 0) {
    ax /= len;
    ay /= len;
  }
  const follow = 1 - Math.exp(-dt * 16);
  sun.vx += (ax * SUN.speed - sun.vx) * follow;
  sun.vy += (ay * SUN.speed - sun.vy) * follow;
  sun.x += sun.vx * dt;
  sun.y += sun.vy * dt;

  const dx = sun.x - VIEW.cx;
  const dy = sun.y - VIEW.cy;
  const away = Math.hypot(dx, dy);
  if (away > SUN.roam) {
    sun.x = VIEW.cx + (dx / away) * SUN.roam;
    sun.y = VIEW.cy + (dy / away) * SUN.roam;
    sun.vx *= 0.45;
    sun.vy *= 0.45;
  }

  const turn = (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0);
  if (turn !== 0) {
    sun.aimSource = 'keys';
    sun.aim += turn * SHIELD.keyTurn * dt;
  }
  if (sun.aimSource === 'mouse') sun.aim = Math.atan2(input.mouse.y - sun.y, input.mouse.x - sun.x);
  sun.invuln = Math.max(0, sun.invuln - dt);
}

function handleInput() {
  const pressed = input.pressed;
  const clicked = input.takeClick();
  if (state === 'title') {
    if (clicked || pressed.has('Enter') || pressed.has('Space')) startRun();
    return;
  }
  if (state === 'over') {
    if (clicked || pressed.has('KeyR') || pressed.has('Enter') || pressed.has('Space')) startRun();
    return;
  }
  if (pressed.has('KeyR')) {
    startRun();
    return;
  }
  if (clicked || pressed.has('Space')) surge();
}

function step(dt) {
  world.time += dt;
  world.surgeCd = Math.max(0, world.surgeCd - dt);
  updateSun(dt);
  updateWaves(world, dt);
  for (const h of [...world.husks]) updateHusk(world, h, dt);
  for (let i = world.shards.length - 1; i >= 0; i--) {
    if (!updateShard(world, world.shards[i], dt)) world.shards.splice(i, 1);
  }
  updateEmbers(world, dt);
  updateFx(world, dt);
  if (world.dead) state = 'over';
}

function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  if (!demo) handleInput();

  if (state === 'play' && !demo) {
    acc += dt;
    let guard = 0;
    while (acc >= STEP && guard++ < 8) {
      acc -= STEP;
      step(STEP);
      if (state !== 'play') break;
    }
  } else if (state === 'over' && !demo) {
    world.time += dt;
    updateFx(world, dt);
  }

  draw(ctx, world, state, now / 1000);
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
