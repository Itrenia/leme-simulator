// Sounds of things, all synthesised: what it is made of, where it is, how hard. Used by hands.js and by api.sfx('wood') and so on.
const REC = {
  // p: partials [Hz, gain, seconds, glide to], n: noise [Hz, q, gain, seconds]
  wood: {
    p: [
      [310, 0.5, 0.07],
      [540, 0.3, 0.05],
    ],
    n: [900, 1.2, 0.5, 0.035],
  },
  metal: {
    p: [
      [1240, 0.22, 0.5],
      [2310, 0.16, 0.36],
      [3420, 0.1, 0.22],
    ],
    n: [4200, 1, 0.22, 0.03],
  },
  glass: {
    p: [
      [2100, 0.24, 0.32],
      [3900, 0.16, 0.22],
      [5600, 0.08, 0.12],
    ],
    n: [6000, 2, 0.12, 0.02],
  },
  ceramic: {
    p: [
      [1480, 0.26, 0.16],
      [2650, 0.16, 0.1],
    ],
    n: [3200, 1.4, 0.3, 0.022],
  },
  plastic: { p: [[720, 0.22, 0.045]], n: [1700, 1, 0.45, 0.035] },
  paper: { p: [], n: [2600, 0.6, 0.5, 0.09] },
  cloth: { p: [], n: [420, 0.7, 0.5, 0.11] },
  rubber: { p: [[150, 0.6, 0.13, 92]], n: [380, 1, 0.3, 0.05] },
  foam: { p: [], n: [700, 0.8, 0.28, 0.06] },
  click: { p: [[1900, 0.14, 0.02]], n: [3400, 2, 0.5, 0.014] },
  clack: { p: [[820, 0.25, 0.03]], n: [2100, 1.5, 0.6, 0.025] },
  latch: { p: [[420, 0.3, 0.05]], n: [2600, 1.6, 0.6, 0.02], again: 0.045 },
  thud: { p: [[118, 0.8, 0.14, 70]], n: [260, 0.8, 0.5, 0.09] },
  squeak: {
    p: [
      [980, 0.07, 0.11, 1240],
      [1960, 0.03, 0.1, 2400],
    ],
    n: [2400, 6, 0.06, 0.08],
  },
  creak: {
    p: [
      [210, 0.09, 0.12, 260],
      [430, 0.05, 0.1, 510],
    ],
    n: [700, 7, 0.2, 0.09],
  },
  scrape: { p: [], n: [1150, 1.6, 0.17, 0.09] },
  roll: { p: [], n: [240, 1.1, 0.24, 0.12] },
  pen: { p: [[1500, 0.012, 0.05, 1750]], n: [4300, 2.4, 0.1, 0.05] },
  chalk: { p: [], n: [3100, 1.1, 0.24, 0.05] },
  rub: { p: [], n: [950, 0.8, 0.16, 0.09] },
  rip: { p: [], n: [3800, 0.7, 0.55, 0.16] },
  pour: { p: [[520, 0.05, 0.09, 640]], n: [1500, 2.2, 0.2, 0.11] },
  splash: { p: [[340, 0.12, 0.1, 160]], n: [1300, 0.8, 0.6, 0.2] },
  whoosh: { p: [], n: [650, 0.9, 0.3, 0.2] },
  lift: { p: [], n: [520, 0.7, 0.16, 0.08] },
  kick: { p: [[120, 0.7, 0.11, 60]], n: [900, 0.8, 0.4, 0.04] },
  spark: { p: [], n: [5600, 3, 0.4, 0.05] },
};
export const SOUNDS = Object.keys(REC);
/** audio() -> { ac, out, mute }; ear() -> { x, y, z, yaw }. Returns play(name, [x, y, z] | Vector3 | null, loudness, pitch) -> false if there is no such sound. */
export function createSounds(audio, ear) {
  let buf = null,
    live = 0;
  const last = {};
  return function play(name, at = null, loud = 1, pitch = 1) {
    const r = REC[name];
    if (!r) return false;
    const A = audio?.();
    if (!A?.ac || A.mute || A.ac.state !== 'running' || !(loud > 0.02) || live > 26) return true;
    const ac = A.ac,
      t = ac.currentTime;
    if (t - (last[name] ?? -1) < 0.028) return true;
    let g = Math.min(1.3, loud),
      pan = 0;
    if (at) {
      const e = ear(),
        x = at.x ?? at[0],
        y = at.y ?? at[1],
        z = at.z ?? at[2],
        dx = x - e.x,
        dz = z - e.z,
        d = Math.hypot(dx, y - e.y, dz);
      if (d > 26) return true;
      g *= 1 / (1 + (d / 3.2) ** 1.7);
      pan = d < 0.3 ? 0 : Math.max(-0.8, Math.min(0.8, (-dx * Math.cos(e.yaw) + dz * Math.sin(e.yaw)) / d)) * Math.min(1, d / 2);
    }
    if (!(g > 0.012)) return true;
    last[name] = t;
    live++;
    const o = ac.createGain();
    o.gain.value = g;
    let end = o;
    if (ac.createStereoPanner) {
      const p = ac.createStereoPanner();
      p.pan.value = pan;
      o.connect(p);
      end = p;
    }
    end.connect(A.out);
    let len = 0.1;
    const wob = 0.94 + Math.random() * 0.12;
    if (!buf) {
      buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const hit = (t) => {
      for (const [f, a, s, to] of r.p) {
        const c = ac.createOscillator(),
          e = ac.createGain();
        c.frequency.setValueAtTime(f * pitch * wob, t);
        if (to) c.frequency.exponentialRampToValueAtTime(to * pitch * wob, t + s);
        e.gain.setValueAtTime(0, t);
        e.gain.linearRampToValueAtTime(a, t + 0.003);
        e.gain.exponentialRampToValueAtTime(0.0001, t + s);
        c.connect(e).connect(o);
        c.start(t);
        c.stop(t + s + 0.02);
        len = Math.max(len, s);
      }
      const [f, q, a, s] = r.n,
        n = ac.createBufferSource(),
        b = ac.createBiquadFilter(),
        e = ac.createGain();
      n.buffer = buf;
      b.type = 'bandpass';
      b.frequency.value = f * pitch * wob;
      b.Q.value = q;
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(a, t + 0.003);
      e.gain.exponentialRampToValueAtTime(0.0001, t + s);
      n.connect(b).connect(e).connect(o);
      n.start(t, Math.random() * 0.8, s + 0.03);
      len = Math.max(len, s);
    };
    hit(t);
    if (r.again) hit(t + r.again);
    setTimeout(
      () => {
        live--;
        end.disconnect();
      },
      (len + 0.2) * 1000,
    );
    return true;
  };
}
/** What a kind of thing is made of, if nobody says. */
export const STUFF = {
  cup: 'ceramic',
  mug: 'ceramic',
  bowl: 'ceramic',
  plate: 'ceramic',
  saucer: 'ceramic',
  glass: 'glass',
  bottle: 'plastic',
  kettle: 'metal',
  pot: 'metal',
  pan: 'metal',
  tin: 'metal',
  can: 'metal',
  knife: 'metal',
  ruler: 'metal',
  key: 'metal',
  spoon: 'metal',
  scissors: 'metal',
  weight: 'metal',
  tray: 'plastic',
  pen: 'plastic',
  laptop: 'plastic',
  phone: 'plastic',
  book: 'paper',
  paper: 'paper',
  roll: 'paper',
  card: 'paper',
  box: 'paper',
  model: 'paper',
  ball: 'rubber',
  football: 'rubber',
  basketball: 'rubber',
  shoe: 'rubber',
  bag: 'cloth',
  pillow: 'cloth',
  shirt: 'cloth',
  cushion: 'cloth',
  towel: 'cloth',
  foam: 'foam',
  sponge: 'foam',
};
