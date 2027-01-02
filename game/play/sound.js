// Sound effects and music.
import './nearby.js';
import { M, hub } from './state.js';
import { pick, OPT } from './week.js';

// ---- sound, all synthesised
M.ac = null;
M.out = undefined;
let musicT = 0;
let bar = 0;
function wake() {
  if (M.ac) {
    if (M.ac.state === 'suspended') M.ac.resume();
    return;
  }
  try {
    M.ac = new AudioContext();
    M.out = M.ac.createGain();
    M.out.gain.value = OPT.sound / 120;
    M.out.connect(M.ac.destination);
  } catch {
    M.ac = null;
  }
}
function tone(f, at, len, g, type = 'sine', to = f) {
  const o = M.ac.createOscillator(),
    a = M.ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  o.frequency.exponentialRampToValueAtTime(to, at + len);
  a.gain.setValueAtTime(0, at);
  a.gain.linearRampToValueAtTime(g, at + 0.012);
  a.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(a).connect(M.out);
  o.start(at);
  o.stop(at + len + 0.05);
}
let nb;
function noise(at, len, g, f, q = 1) {
  if (!nb) {
    nb = M.ac.createBuffer(1, M.ac.sampleRate, M.ac.sampleRate);
    const d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = M.ac.createBufferSource(),
    a = M.ac.createGain(),
    b = M.ac.createBiquadFilter();
  s.buffer = nb;
  b.type = 'bandpass';
  b.frequency.value = f;
  b.Q.value = q;
  a.gain.setValueAtTime(g, at);
  a.gain.exponentialRampToValueAtTime(0.0001, at + len);
  s.connect(b).connect(a).connect(M.out);
  s.start(at, Math.random() * 0.5, len + 0.05);
}
function sfx(n) {
  if (M.hands?.sound(n)) return;
  if (!M.ac || M.S.mute) return;
  const t = M.ac.currentTime;
  ({
    tick: () => tone(900, t, 0.05, 0.12, 'triangle'),
    good: () => [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.08, 0.35, 0.16, 'triangle')),
    ok: () => tone(523, t, 0.25, 0.14, 'triangle'),
    bad: () => tone(210, t, 0.3, 0.2, 'triangle', 130),
    note: () => {
      tone(880, t, 0.12, 0.1);
      noise(t, 0.12, 0.12, 3500);
    },
    drop: () => {
      noise(t, 0.1, 0.5, 420);
      tone(170, t, 0.12, 0.25, 'sine', 90);
    },
    perfect: () => {
      tone(784, t, 0.3, 0.14, 'triangle');
      tone(1175, t + 0.06, 0.4, 0.12, 'triangle');
      noise(t, 0.06, 0.3, 600);
    },
    zap: () => noise(t, 0.09, 0.1, 5200, 3),
    hum: () => noise(t, 0.09, 0.03, 900),
    burn: () => noise(t, 0.2, 0.25, 900),
    plot: () => noise(t, 0.07, 0.12, 1900, 4),
    hop: () => tone(240, t, 0.16, 0.1, 'sine', 420),
    step: () => noise(t, 0.05, 0.1, 500 + Math.random() * 300),
    snap: () => {
      noise(t, 0.03, 0.4, 3000);
      noise(t + 0.09, 0.05, 0.3, 2000);
    },
    purr: () => {
      for (let i = 0; i < 16; i++) noise(t + i * 0.05, 0.035, 0.2, 160);
      tone(640, t + 0.1, 0.35, 0.08, 'triangle', 880);
    },
  })[n]?.();
}
const CH = [
  [220, 261.6, 329.6, 392],
  [174.6, 220, 261.6, 329.6],
  [130.8, 196, 246.9, 329.6],
  [196, 246.9, 293.7, 349.2],
];
function music() {
  if (!M.ac || M.S.mute || M.ac.state !== 'running') return;
  const t = M.ac.currentTime;
  if (t < musicT) return;
  musicT = Math.max(t, musicT) + 3.2;
  const c = CH[bar++ % 4];
  c.forEach((f, i) => tone(f, t + i * 0.03, 3, 0.028, 'triangle'));
  tone(c[0] / 2, t, 1.6, 0.08);
  for (let i = 0; i < 4; i++) if (Math.random() < 0.6) tone(pick(c) * 2, t + i * 0.8 + 0.4 * (Math.random() < 0.4), 0.7, 0.03, 'sine');
  const n = M.S.min / 60 > 19;
  if (n) for (let i = 0; i < 9; i++) noise(t + i * 0.33, 0.12, 0.012, 5200, 14);
  else if (Math.random() < 0.4) for (let i = 0; i < 3; i++) tone(980 + i * 60, t + 0.5 + i * 0.5, 0.35, 0.02, 'sine', 1350 + i * 80);
}

export { wake, tone, noise, sfx, music };
Object.assign(hub, { sfx }); // for files that come earlier
