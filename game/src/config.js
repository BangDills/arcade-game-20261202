// Every tuned number lives here: the arena, the palette, and the wave curve.
export const VIEW = { w: 1280, h: 720, cx: 640, cy: 380 };

export const SUN = {
  r: 15,
  speed: 310,
  roam: 152,
  hull: 3,
  invuln: 1.5,
};

export const SHIELD = {
  r: 66,
  half: 0.5,
  keyTurn: 3.6,
  band: 18,
};

export const ORBIT = { rx: 520, ry: 268 };
export const MAX_MULT = 8;
export const MAX_SURGE = 3;

export const C = {
  bgTop: '#070b18',
  bgBottom: '#02030a',
  ink: '#eaf2ff',
  dim: '#7584a8',
  faint: '#26314d',
  line: '#3d4d75',
  sun: '#ffe3a0',
  sunHot: '#fffdf3',
  amber: '#ffb547',
  rim: '#64f0ff',
  rimHot: '#d9ffff',
  hostile: '#ff4f78',
  hostileHot: '#ffd3de',
  friendly: '#ffd166',
  violet: '#a68bff',
  violetDeep: '#2a2050',
  danger: '#ff3b5c',
  good: '#7dffb0',
};

// One name per tenth wave, cycling.
export const WAVE_NAMES = [
  'FIRST LIGHT',
  'TWIN WATCH',
  'SPIRAL CHOIR',
  'NEEDLE RAIN',
  'DEEP TIDE',
  'CROSSFIRE',
  'THE LONG DARK',
  'EMBER STORM',
  'COLD ORBIT',
  'LAST TIDE',
];

export const HUSK_TYPES = {
  drone: { r: 22, hp: 1, interval: 2.6, tele: 0.55, speed: 1.0 },
  fan: { r: 24, hp: 1, interval: 3.2, tele: 0.7, speed: 0.95 },
  spiral: { r: 24, hp: 2, interval: 2.15, tele: 0.5, speed: 1.0 },
  dart: { r: 20, hp: 1, interval: 2.0, tele: 0.42, speed: 1.45 },
  heavy: { r: 30, hp: 4, interval: 3.6, tele: 0.9, speed: 0.72 },
};

// Wave n: how fast its shards travel, how tightly it fires, and how many husks.
export function tuning(wave) {
  return {
    speed: 172 + Math.min(150, wave * 9),
    fire: Math.max(0.58, 1 - wave * 0.035),
    count: Math.min(8, 2 + Math.floor(wave * 0.7)),
  };
}

export function multiplierFor(combo) {
  return Math.min(MAX_MULT, 1 + Math.floor(combo / 6));
}

export const waveName = (wave) => WAVE_NAMES[(wave - 1) % WAVE_NAMES.length];
