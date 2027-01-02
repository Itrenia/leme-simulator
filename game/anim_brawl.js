// Push, punch and crawl. Pure functions: targets for the hands [outward, height, forward] in metres of an average body, angles in radians.
const { sin, cos, PI, max } = Math,
  ss = (a, b, v) => {
    const t = Math.min(1, max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, k) => a + (b - a) * k;
/** secs: whole length, hit: when it lands, reach: how far, v: [forward, up] metres a second for whoever is in the way. */
export const PUSH = { secs: 0.76, hit: 0.3, reach: 1.25, v: [5.2, 1.6] },
  PUNCH = { secs: 0.85, hit: 0.34, reach: 1.3, v: [7.4, 3.4] };
export function push(t) {
  const load = ss(0, 0.17, t),
    go = ss(0.2, PUSH.hit, t),
    off = ss(0.48, PUSH.secs, t),
    k = go * (1 - off);
  return {
    hands: [0, 1].map(() => [mix(0.2, 0.13, k), mix(1.08, mix(1.22, 1.32, go), load) - 0.2 * off, mix(mix(0.2, 0.1, load), 0.57, k)]),
    lean: -0.14 * load * (1 - go) + 0.36 * k,
    turn: 0,
    knee: 0.1 * load * (1 - go) + 0.22 * k,
    stride: 0.55 * k,
    curl: 0,
  };
}
/** The right fist goes round behind him and comes over the top. The other hand guards the chin. */
export function punch(t) {
  const load = ss(0, 0.2, t),
    go = ss(0.22, PUNCH.hit, t),
    off = ss(0.52, PUNCH.secs, t),
    k = go * (1 - off),
    w = load * (1 - go) * (1 - off);
  return {
    hands: [
      [
        mix(mix(0.2, 0.42, load), -0.06, go) + 0.24 * off,
        mix(mix(1.1, 1.5, load), 1.5, go) - 0.35 * off,
        mix(mix(0.2, -0.16, load), 0.68, go) - 0.3 * off,
      ],
      [0.12, mix(1.05, 1.38, load) - 0.3 * off, mix(0.2, 0.27, load) - 0.12 * k],
    ],
    lean: -0.16 * w + 0.3 * k,
    turn: -0.75 * w + 0.7 * k,
    knee: 0.2 * w + 0.2 * k,
    stride: 0.6 * k,
    curl: 1.9 * load * (1 - 0.6 * off),
  };
}
/** ph: 2 pi for one right and one left pull. go: 0 lies still, 1 crawls. */
export function crawl(ph, go, t) {
  const br = 0.012 * sin(t * 2);
  return {
    hands: [0, 1].map((j) => {
      const s = sin(ph + j * PI),
        c = cos(ph + j * PI);
      return [0.25 + 0.05 * s * go, 0.055 + 0.1 * max(0, c) * go, 0.68 + 0.19 * s * go];
    }),
    legs: [0, 1].map((j) => {
      const k = max(0, sin(ph + (1 - j) * PI)) * go;
      return { out: 0.14 + 1.0 * k, knee: 0.08 + 1.5 * k, tw: 1.3 * k };
    }),
    y: 0.17 + br * 0.5,
    x: 0.035 * sin(ph) * go,
    spine: 1.36 + br,
    chest: -0.2,
    yaw: 0.2 * sin(ph) * go,
    roll: 0.12 * cos(ph) * go,
    head: -0.95,
  };
}
