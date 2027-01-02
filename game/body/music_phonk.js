// A phonk loop of our own: 16 bars at 130 beats a minute in F sharp minor, made from oscillators and noise, no samples. Rendered once in the background, then it only plays a buffer (cheap on a phone, never out of time).
//   prepare(rate)            renders ahead of time; start() does it too if nobody has
//   start(ac, out, { at: seconds from now when beat 0 falls, fade: seconds, level })
//   beat()                   where the music is NOW in the ear: beats since beat 0 (negative before it), or null when it does not play
//   stop(fade = 0.6)
export const BPM = 120,
  BARS = 16;
const SPB = 60 / BPM,
  BEATS = BARS * 4,
  LEN = BEATS * SPB,
  S16 = SPB / 4,
  { min, max, tanh, pow } = Math,
  midi = (n) => 440 * pow(2, (n - 69) / 12);
let made = null,
  now = null;
const rnd = (
  (a) => () =>
    (a = (a * 16807) % 2147483647) / 2147483647
)(4711);
const curve = (k, bias = 0) => {
  const n = 1025,
    c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = i / 512 - 1;
    c[i] = (tanh((x + bias) * k) - tanh(bias * k)) / tanh(k);
  }
  return c;
};

// ---- the notes. A step is a sixteenth: [step, note, length]
const BELL_A = [
    [0, 66],
    [3, 66],
    [6, 69],
    [8, 68],
    [10, 66],
    [12, 65],
    [14, 61],
  ],
  BELL_B = [
    [0, 62],
    [3, 62],
    [6, 66],
    [8, 65],
    [11, 62],
    [13, 61],
    [14, 57],
  ],
  BELL_C = [
    [0, 66],
    [2, 73],
    [3, 66],
    [6, 69],
    [8, 71],
    [10, 69],
    [12, 68],
    [15, 65],
  ],
  BELL_D = [
    [0, 62],
    [3, 69],
    [6, 66],
    [8, 61],
    [10, 65],
    [12, 68],
    [14, 65],
    [15, 61],
  ];
const LOW_A = [
    [0, 30, 5],
    [6, 30, 3],
    [10, 33, 2, 30],
    [13, 29, 3],
  ],
  LOW_B = [
    [0, 26, 5],
    [6, 26, 3],
    [10, 26, 3, 25],
    [13, 25, 3],
  ],
  LOW_C = [
    [0, 30, 3],
    [3, 30, 3],
    [7, 42, 2, 30],
    [10, 33, 3],
    [13, 29, 3, 25],
  ];
const KICK_A = [0, 6, 10],
  KICK_B = [0, 3, 6, 10, 13];
/** bar: what plays there. The break (13, 14) is only the bell far away and the tape; 15 builds up, 16 stops for a breath before it starts again. */
const PLAN = Array.from({ length: BARS }, (_, b) => ({
  bell:
    b < 8
      ? [BELL_A, BELL_B][b % 2]
      : b < 12
        ? [BELL_C, BELL_D][b % 2]
        : b < 14
          ? [BELL_A, BELL_B][b % 2]
          : b === 14
            ? BELL_A
            : BELL_D.slice(0, 5),
  low: b < 8 ? [LOW_A, LOW_B][b % 2] : b < 12 ? [LOW_C, LOW_B][b % 2] : b === 14 ? [[0, 30, 14, 42]] : b === 15 ? [[0, 26, 6]] : [],
  kick: b === 15 ? [0] : b < 12 ? (b % 4 === 3 ? KICK_B : KICK_A) : b === 14 ? [0, 4, 8, 12] : [],
  clap: b < 12 ? [4, 12] : b === 14 ? [4, 12] : b === 15 ? [4] : [4, 12],
  hat: b < 12 ? 1 : b === 14 ? 2 : 0,
  far: b >= 12 && b < 14,
}));

function build(ac) {
  const N = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
    d = N.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
  const G = (v, to) => {
      const g = ac.createGain();
      g.gain.value = v;
      if (to) g.connect(to);
      return g;
    },
    F = (type, f, q, to) => {
      const b = ac.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      b.connect(to);
      return b;
    },
    W = (k, bias, to) => {
      const w = ac.createWaveShaper();
      w.curve = curve(k, bias);
      w.oversample = '2x';
      w.connect(to);
      return w;
    },
    pan = (v, to) => {
      if (!ac.createStereoPanner) return to;
      const p = ac.createStereoPanner();
      p.pan.value = v;
      p.connect(to);
      return p;
    };
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  comp.attack.value = 0.004;
  comp.release.value = 0.12;
  const end = G(0.8, ac.destination);
  comp.connect(end);
  const bus = W(1.35, 0.03, comp),
    drums = G(0.8, bus);
  const duck = G(1, bus),
    bells = G(0.5, duck),
    space = ac.createDelay(1);
  space.delayTime.value = S16 * 3;
  const back = G(0.26, space),
    wet = F('lowpass', 2600, 0.5, G(0.24, duck));
  space.connect(back);
  space.connect(wet);
  const env = (g, t, peak, len, att = 0.002) => {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + att);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    },
    osc = (type, f, t, len, to) => {
      const o = ac.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      o.connect(to);
      o.start(t);
      o.stop(t + len);
      return o;
    },
    hiss = (t, len, to) => {
      const s = ac.createBufferSource();
      s.buffer = N;
      s.connect(to);
      s.start(t, rnd() * 1.4, len);
    };
  const bass = F('lowpass', 1500, 0.6, G(0.55, duck)),
    dirt = W(5.5, 0.12, bass);
  const kick = (t, v = 1) => {
    const g = G(0, W(2.6, 0, drums));
    env(g, t, 0.95 * v, 0.3);
    const o = osc('sine', 190, t, 0.32, g);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.09);
    const c = G(0, F('highpass', 1800, 0.7, drums));
    env(c, t, 0.35 * v, 0.018, 0.0005);
    hiss(t, 0.03, c);
    duck.gain.setValueAtTime(1, max(0, t - 0.004));
    duck.gain.linearRampToValueAtTime(0.38, t + 0.012);
    duck.gain.linearRampToValueAtTime(1, t + 0.17);
  };
  const clap = (t, v = 1) => {
    const f = F('bandpass', 1500, 0.8, G(0.95 * v, pan(0.05, drums))),
      h = F('highpass', 2500, 0.5, G(0.28 * v, drums));
    for (const [o, a, l] of [
      [0, 0.7, 0.02],
      [0.011, 0.75, 0.02],
      [0.023, 1, 0.19],
    ]) {
      const g = G(0);
      g.connect(f);
      g.connect(h);
      env(g, t + o, a, l, 0.001);
      hiss(t + o, l + 0.02, g);
    }
  };
  const hat = (t, v, len = 0.035, p = 0) => {
    const g = G(0, F('highpass', 7600, 0.8, pan(p, drums)));
    env(g, t, v * 0.36, len, 0.001);
    hiss(t, len + 0.02, g);
  };
  const low = (t, n, len, to) => {
    const g = G(0, dirt),
      T = len * S16,
      f = midi(n),
      o = osc('sine', f * 1.9, t, T + 0.08, g);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.035);
    if (to) {
      o.frequency.setValueAtTime(f, t + T * 0.35);
      o.frequency.exponentialRampToValueAtTime(midi(to), t + T * 0.85);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.85, t + 0.006);
    g.gain.setValueAtTime(0.85, t + T * 0.6);
    g.gain.linearRampToValueAtTime(0.0001, t + T + 0.03);
  };
  // the cowbell: two square waves a rough fifth apart and a little out of tune, through a band-pass, a hard edge and a short tail
  const bell = (t, n, v, far) => {
    const f = midi(n),
      g = G(0),
      b = F('bandpass', min(3400, f * 2.55), 1.1, g),
      hi = F('highpass', 330, 0.6, far ? F('lowpass', 750, 0.9, bells) : bells);
    g.connect(hi);
    g.connect(space);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.0015);
    g.gain.exponentialRampToValueAtTime(v * 0.34, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
    const x = W(2.2, 0.05, b),
      m = G(0.5, x),
      m2 = G(0.36, x);
    osc('square', f * 1.004, t, 0.38, m);
    osc('square', f * 1.4983 * 0.995, t, 0.38, m2);
  };
  PLAN.forEach((p, b) => {
    const t0 = b * 4 * SPB,
      at = (s) => t0 + s * S16 + (s % 2 ? S16 * 0.07 : 0); // a touch of swing
    for (const [s, n] of p.bell) bell(at(s), n, (s % 8 ? 0.8 : 1) * (p.far ? 1.5 : 1), p.far);
    for (const [s, n, l, to] of p.low) low(at(s), n, l, to);
    for (const s of p.kick) kick(at(s), s ? 0.9 : 1);
    for (const s of p.clap) clap(at(s), p.far ? 0.35 : 1);
    if (p.hat === 1)
      for (let s = 0; s < 16; s++) {
        if (s % 2 && ![3, 7, 11].includes(s)) continue;
        const roll = (b % 2 && s === 14) || (b % 4 === 3 && s === 6);
        if (roll) for (let i = 0; i < 6; i++) hat(at(s) + (i * S16) / 3, 0.45 + i * 0.1, 0.022, -0.3 + i * 0.12);
        else hat(at(s), s % 4 === 2 ? 1 : 0.62, s === 10 && b % 2 ? 0.13 : 0.035, s % 4 ? 0.18 : -0.12);
      }
    if (p.hat === 2) for (let i = 0; i < 48; i++) hat(t0 + (i * S16) / 3, 0.15 + (i / 48) * 0.7, 0.02, Math.sin(i * 0.5) * 0.4);
  });
  // tape: hiss, slow and quiet, and a few clicks of dust; louder in the break
  const tape = ac.createBufferSource();
  tape.buffer = N;
  tape.loop = true;
  const tg = G(0.011, end);
  tape.connect(F('bandpass', 3800, 0.35, tg));
  tg.gain.setValueAtTime(0.011, 12 * 4 * SPB);
  tg.gain.linearRampToValueAtTime(0.026, 12.3 * 4 * SPB);
  tg.gain.setValueAtTime(0.026, 13.8 * 4 * SPB);
  tg.gain.linearRampToValueAtTime(0.011, 14.2 * 4 * SPB);
  tape.start(0);
  tape.stop(LEN);
  for (let i = 0; i < 46; i++) {
    const t = rnd() * (LEN - 0.1),
      g = G(0, F('bandpass', 1800 + rnd() * 3000, 2, end));
    env(g, t, 0.03 + rnd() * 0.06, 0.006, 0.0005);
    hiss(t, 0.01, g);
  }
}
/** The tail of the last bar is laid over the first one, so the seam cannot be heard. */
export function prepare(rate = 44100) {
  if (made) return made;
  const OAC = globalThis.OfflineAudioContext ?? globalThis.webkitOfflineAudioContext;
  if (!OAC) return (made = Promise.resolve(null));
  rate = min(48000, max(22050, rate));
  const n = Math.round(LEN * rate),
    tail = Math.round(1.2 * rate);
  return (made = (async () => {
    try {
      const ac = new OAC(2, n + tail, rate);
      build(ac);
      const b = await ac.startRendering(),
        o = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: rate });
      for (const c of [0, 1]) {
        const x = b.getChannelData(c),
          y = x.slice(0, n);
        for (let i = 0; i < tail; i++) y[i] += x[n + i];
        o.copyToChannel(y, c);
      }
      return o;
    } catch (e) {
      console.warn('phonk:', e.message);
      made = null;
      return null;
    }
  })());
}
export async function start(ac, out, { at = 0, fade = 0.8, level = 0.62 } = {}) {
  stop(0.05);
  if (!ac || !out) return false;
  const me = (now = { ac, zero: ac.currentTime + at, src: null, gain: null }),
    b = await prepare(ac.sampleRate);
  if (now !== me) return false;
  if (!b) {
    now = null;
    return false;
  }
  const t = max(ac.currentTime + 0.03, me.zero - fade * 0.9),
    g = (me.gain = ac.createGain()),
    s = (me.src = ac.createBufferSource());
  s.buffer = b;
  s.loop = true;
  s.connect(g).connect(out);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(level, t + fade);
  s.start(t, (((t - me.zero) % LEN) + LEN) % LEN);
  return true;
}
export function stop(fade = 0.6) {
  const q = now;
  now = null;
  if (!q?.src) return;
  const t = q.ac.currentTime,
    v = q.gain.gain;
  try {
    v.cancelScheduledValues(t);
    v.setValueAtTime(max(0.0001, v.value), t);
    v.exponentialRampToValueAtTime(0.0001, t + fade);
    q.src.stop(t + fade + 0.02);
  } catch {
    /* over already */
  }
}
export const beat = () =>
  now?.src && now.ac.state === 'running' ? (now.ac.currentTime - (now.ac.outputLatency || now.ac.baseLatency || 0) - now.zero) / SPB : null;
export const playing = () => !!now;
