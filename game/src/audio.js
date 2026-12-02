// Tiny WebAudio synth: no files, no loops, just shaped oscillators and one noise buffer.
let ctx = null;
let master = null;
let noise = null;

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    const frames = Math.floor(ctx.sampleRate * 0.35);
    noise = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = noise.getChannelData(0);
    let seed = 0x9e3779b9;
    for (let i = 0; i < frames; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = (seed / 4294967296) * 2 - 1;
    }
  } catch {
    ctx = null;
  }
}

function tone(from, to, dur, type = 'triangle', vol = 0.07, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, from), t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.03);
}

function hiss(vol = 0.09, dur = 0.25, freq = 900, delay = 0) {
  if (!ctx || !noise) return;
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t);
  src.stop(t + dur);
}

export const sfx = {
  ui() {
    tone(420, 620, 0.07, 'sine', 0.04);
  },
  deflect(perfect) {
    tone(perfect ? 1180 : 820, perfect ? 1760 : 1080, perfect ? 0.16 : 0.08, 'triangle', 0.07);
    if (perfect) tone(1560, 2100, 0.12, 'sine', 0.04, 0.03);
  },
  graze() {
    tone(1500, 2300, 0.05, 'sine', 0.035);
  },
  kill() {
    hiss(0.1, 0.3, 520);
    tone(240, 60, 0.22, 'sawtooth', 0.05);
  },
  hull() {
    hiss(0.16, 0.5, 220);
    tone(170, 38, 0.55, 'sawtooth', 0.11);
  },
  surge() {
    hiss(0.08, 0.45, 1400);
    tone(130, 760, 0.3, 'sine', 0.06);
  },
  wave() {
    tone(523, 523, 0.1, 'triangle', 0.045);
    tone(784, 784, 0.16, 'triangle', 0.045, 0.09);
  },
  over() {
    tone(392, 370, 0.24, 'triangle', 0.06);
    tone(294, 276, 0.3, 'triangle', 0.06, 0.2);
    tone(196, 120, 0.7, 'sine', 0.07, 0.44);
  },
  mult() {
    tone(990, 1320, 0.09, 'square', 0.025);
  },
};
