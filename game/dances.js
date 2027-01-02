// Emotes: well known social steps. No copies of longer choreographed routines. Each is a pure function of the beat, so that any skeleton can play it.
// move(b, dt) with b = beats since the start -> { hop, x, spin, trunk: [spine, chest, nod, twist, lean, headTilt], legs: [[thigh, knee, foot, side], same], arms: [[x, y, z, twist, wrist], same], mouth }
// Arms: hand position in metres from the body's middle; x counts outwards on its own side, y is height, z is in front. Index 0 is one side, 1 the other.
const { sin, cos, abs, max, min, PI, floor } = Math,
  tri = (v) => abs((((v % 2) + 2) % 2) - 1) * 2 - 1,
  ease = (v) => v * v * (3 - 2 * v),
  snap = (v, k = 5) => {
    const n = floor(v),
      f = min(1, (v - n) * k);
    return n + ease(f);
  },
  bend = (k, side = 0) => [-k, 2 * k, 0, side];
const step = (b, k = 3.2) => {
  const n = Math.floor(b),
    f = min(1, (b - n) * k),
    v = ease(f) * 2 - 1;
  return n % 2 ? -v : v;
}; // -1 to 1 and back, one swing a beat, with a stop at each end
export const DANCES = [
  // well known social steps
  {
    id: 'floss',
    name: 'Floss',
    note: 'Arms one way, hips the other.',
    bpm: 120,
    move(b) {
      const q = b * 1.5,
        s = step(q, 1.7),
        f = floor(q / 2) % 2 ? 1 : -1,
        mid = 1 - s * s,
        w = 0.4 * s;
      return {
        x: -0.085 * s,
        hop: 0.012 * mid,
        trunk: [0.03, 0.02, 0, -0.1 * s, 0.13 * s, -0.08 * s],
        legs: [bend(0.07 + 0.05 * mid + max(0, s) * 0.06, 0.05 + 0.07 * s), bend(0.07 + 0.05 * mid + max(0, -s) * 0.06, -0.05 + 0.07 * s)],
        arms: [
          [-w + 0.04, 0.93 + 0.05 * s * s, 0.27 * f, -0.2],
          [w + 0.04, 0.93 + 0.05 * s * s, -0.27 * f, -0.2],
        ],
        mouth: 0.2,
      };
    },
  },
  {
    id: 'griddy',
    name: 'Griddy',
    note: 'Heels, heels, goggles.',
    bpm: 138,
    move(b) {
      const q = b % 8,
        s = cos(b * PI),
        l = max(0, s),
        r = max(0, -s),
        g = q > 5.4 ? min(1, (q - 5.4) * 4) * min(1, (8 - q) * 4) : 0,
        sw = sin(b * PI);
      const tap = (k) => [-0.12 - 0.42 * k, 0.24 - 0.16 * k, -0.5 * k, 0];
      return {
        hop: 0.045 * abs(sin(b * PI)),
        trunk: [0.1, 0.06, 0.06 - 0.15 * g, 0.12 * s, 0],
        legs: [tap(l), tap(r)],
        arms: [0, 1].map(() => [0.24 - 0.15 * g, 1.02 + 0.58 * g + 0.05 * sw * (1 - g), (0.05 + 0.3 * sw) * (1 - g) + 0.2 * g, -0.5 * g]),
        mouth: 0.4,
      };
    },
  },
  {
    id: 'dab',
    name: 'Dab',
    note: 'Still works. Barely.',
    bpm: 92,
    move(b) {
      const n = floor(b / 2),
        f = b / 2 - n,
        k = ease(min(1, f * 5)) * (1 - ease(max(0, min(1, (f - 0.78) * 5)))),
        d = n % 2,
        up = [0.24 + 0.32 * k, 1.05 + 0.72 * k, 0.12, -0.5 * k],
        face = [0.2 - 0.3 * k, 1.05 + 0.5 * k, 0.16 + 0.1 * k, -0.6 * k];
      return {
        x: (d ? 0.04 : -0.04) * k,
        trunk: [0.04, 0.12 * k, 0.5 * k, (d ? -0.4 : 0.4) * k, (d ? 0.1 : -0.1) * k, (d ? 0.25 : -0.25) * k],
        legs: [bend(0.12 + 0.12 * k, 0.05), bend(0.12 + 0.12 * k, -0.05)],
        arms: d ? [face, up] : [up, face],
        mouth: 0.1,
      };
    },
  },
  {
    id: 'runner',
    name: 'Running Man',
    note: 'Fast feet, no progress. Like thesis.',
    bpm: 116,
    move(b) {
      const q = b % 2,
        L = (o) => {
          const p = ((q + o) % 2) / 2;
          if (p < 0.5) {
            const u = sin(p * 2 * PI);
            return [-0.1 - 1.05 * u, 0.2 + 1.2 * u, 0.15 * u, 0];
          }
          const u = (p - 0.5) * 2;
          return [-0.2 + 0.62 * ease(u), 0.36 + 0.1 * u, 0.35 * u, 0];
        },
        s = sin(b * PI);
      return {
        hop: 0.03 * abs(s),
        trunk: [0.12, 0.05, 0.04, 0.16 * s, 0],
        legs: [L(0), L(1)],
        arms: [
          [0.21, 1.1 - 0.12 * s, 0.2 - 0.2 * s, 0],
          [0.21, 1.1 + 0.12 * s, 0.2 + 0.2 * s, 0],
        ],
        mouth: 0.35,
      };
    },
  },
  {
    id: 'twist',
    name: 'The Twist',
    note: 'Your grandparents were better.',
    bpm: 124,
    move(b) {
      const s = sin(b * PI),
        low = 0.2 + 0.16 * (0.5 - 0.5 * cos((b * PI) / 4));
      return {
        trunk: [0.06, 0, -0.02, -0.55 * s, 0, 0.08 * s],
        legs: [
          [-low, 2 * low, 0, 0.04, 0.45 * -s],
          [-low, 2 * low, 0, -0.04, 0.45 * s],
        ],
        arms: [
          [0.24, 1.08, 0.22 + 0.16 * s, 0],
          [0.24, 1.08, 0.22 - 0.16 * s, 0],
        ],
        mouth: 0.4,
      };
    },
  },
  {
    id: 'robot',
    name: 'The Robot',
    note: 'Beep. Boop. Deadline.',
    bpm: 104,
    move(b) {
      const A = [
          [1.42, 0.95, 0.3],
          [0.95, 1.42, -0.3],
          [1.2, 1.2, 0],
          [1.42, 1.42, 0.25],
        ],
        n = floor(b) % 4,
        p = A[(n + 3) % 4],
        c = A[n],
        f = ease(min(1, (b % 1) * 6)),
        m = (i) => p[i] + (c[i] - p[i]) * f,
        sh = f < 1 ? 0.008 * sin(b * 90) : 0;
      return {
        trunk: [0.1 * (n === 2 ? f : 0), 0, 0, m(2) + sh, 0, 0.12 * (n % 2 ? 1 : -1)],
        legs: [bend(0.05 + (n === 2 ? 0.1 * f : 0)), bend(0.05 + (n === 2 ? 0.1 * f : 0))],
        arms: [
          [0.28, m(0), 0.3, 0],
          [0.28, m(1), 0.3, 0],
        ],
        mouth: 0,
      };
    },
  },
];
export const danceOf = (id) => DANCES.find((d) => d.id === id) ?? null;
