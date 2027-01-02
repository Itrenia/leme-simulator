// Leme, everybody else on campus, the cats, and the paper model you build.
// A person is ONE skinned mesh (one draw call): lofted tubes with vertex colours, bent by about 20 bones, so joints never open.
import { cleanLook } from './look.js';
import { backpat } from './anim_backpat.js';
import { push, punch, crawl, box } from './anim_brawl.js';
import { danceOf } from './dances.js';
import * as T from '../engine/three.module.min.js';
import { Build, painted, U } from '../engine/kit.js';
/** Rooms glow a little in their own colour at night (indoor.js); somebody standing in one must too, or clothes go black between the lamps. U.folk is 0 out of doors and by day. */
const roomLit = (m) => {
  const was = m.onBeforeCompile,
    key = m.customProgramCacheKey?.() ?? '';
  m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r);
    s.uniforms.uFolk = U.folk;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uFolk;')
      .replace(
        '#include <lights_fragment_end>',
        '#include <lights_fragment_end>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.95,.87)*uFolk;',
      );
  };
  m.customProgramCacheKey = () => key + 'folk';
  return m;
};
const skin = roomLit(painted({ roughness: 0.75 }, 0)),
  metal = painted({ roughness: 0.3, metalness: 0.85, envMapIntensity: 1.6 }, 0),
  V = (x, y, z) => new T.Vector3(x, y, z);
const { sin, cos, abs, min, max, sign, PI, hypot } = Math,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
const random = (n) => {
  let a = (n * 2654435761 + 12345) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// ---------------------------------------------------------------- the skeleton. Side 0 = her right hand (x < 0), side 1 = her left (x > 0)
const HIP = 0.89,
  SP = 0.92,
  CH = 1.13,
  SHY = 1.372,
  SHX = 0.16,
  L1 = 0.42,
  L2 = 0.395,
  A1 = 0.27,
  A2 = 0.245,
  HY = 1.478,
  HC = 0.113,
  HZ = 0.014,
  EY = 0.004;
const BONES = [
    'spine',
    'chest',
    'head',
    'lids',
    'mouth',
    'bag',
    'hold',
    'u0',
    'e0',
    'h0',
    'u1',
    'e1',
    'h1',
    't0',
    'k0',
    'f0',
    't1',
    'k1',
    'f1',
    'g0',
    'g1',
    'phone',
    'knife',
  ],
  BI = Object.fromEntries(BONES.map((b, i) => [b, i]));

// ---------------------------------------------------------------- the mesher
class Body {
  constructor(far) {
    this.far = far;
    this.p = [];
    this.c = [];
    this.n = [];
    this.i = [];
    this.im = [];
    this.metal = false;
    this.si = [];
    this.sw = [];
  }
  vert(p, c, w) {
    this.p.push(p.x, p.y, p.z);
    this.n.push(0, 0, 0);
    this.c.push(c.r, c.g, c.b);
    const k = typeof w === 'string' ? [[w, 1]] : w;
    for (let j = 0; j < 4; j++) {
      this.si.push(k[j] ? BI[k[j][0]] : 0);
      this.sw.push(k[j] ? k[j][1] : 0);
    }
  }
  /** A grid of points P[row][col]; wrap: the columns close. out(point, row): a point inside, to know which side is outside. */
  grid(P, C, W, wrap, out, both) {
    const base = this.p.length / 3,
      nc = P[0].length,
      tri = [];
    P.forEach((r, a) => r.forEach((p, b) => this.vert(p, C(a, b, p), W(p, a))));
    for (let a = 0; a + 1 < P.length; a++)
      for (let b = 0; b < (wrap ? nc : nc - 1); b++) {
        const q = (b + 1) % nc,
          i0 = base + a * nc + b,
          i1 = base + a * nc + q,
          i2 = i0 + nc,
          i3 = i1 + nc;
        tri.push([i0, i1, i3], [i0, i3, i2]);
      }
    const N = new Float32Array(P.length * nc * 3),
      pt = (i) => V(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]);
    let vote = 0;
    const keep = [];
    for (const [a, b, c] of tri) {
      const A = pt(a),
        n = pt(b).sub(A).cross(pt(c).sub(A));
      if (n.lengthSq() < 1e-17) continue;
      keep.push([a, b, c]);
      vote += n.dot(A.clone().sub(out(A, Math.floor((a - base) / nc))));
      for (const i of [a, b, c]) {
        const k = (i - base) * 3;
        N[k] += n.x;
        N[k + 1] += n.y;
        N[k + 2] += n.z;
      }
    }
    const f = vote < 0 ? -1 : 1;
    for (let i = 0; i < N.length; i += 3) {
      const l = hypot(N[i], N[i + 1], N[i + 2]) || 1;
      for (let j = 0; j < 3; j++) this.n[base * 3 + i + j] = (N[i + j] / l) * f;
    }
    const I = this.metal ? this.im : this.i;
    for (const [a, b, c] of keep) f > 0 ? I.push(a, b, c) : I.push(a, c, b);
    if (both) this.grid(P, C, W, wrap, (A, a) => A.clone().multiplyScalar(2).sub(out(A, a)), false);
  }
  /** Rings [y, a, b, z = 0, n = 2, x = 0]: half width a (x), half depth b (z), n > 2 = squarer. o: { seg, fold, k, shade, axes }. */
  tube(R, col, W, o = {}) {
    const seg = this.far ? max(6, Math.round((o.seg ?? 14) * 0.6)) : (o.seg ?? 14),
      C0 = new T.Color(col),
      axes = o.axes ?? ((c, u, v) => V(c[0] + u, c[1], c[2] + v)),
      F = o.fold ?? 0,
      K = o.k ?? 5;
    const P = R.map(([y, a, b, z = 0, n = 2, x = 0]) =>
      Array.from({ length: seg }, (_, i) => {
        const t = (2 * PI * i) / seg,
          S = sin(t),
          Q = cos(t),
          e = 2 / n,
          r = 1 + F * (sin(K * t + y * 31) * 0.6 + sin((K - 2) * t - y * 47 + 1.3) * 0.4);
        if (o.crease && (i === 0 || i * 2 === seg)) return axes([x, y, z], 0, sign(Q) * b * (1 + o.crease), a);
        return axes([x, y, z], sign(S) * abs(S) ** e * a * r, sign(Q) * abs(Q) ** e * b * r, a);
      }),
    );
    const D = R.map((r) => axes([r[5] ?? 0, r[0], r[3] ?? 0], 0, 0, 1)),
      tmp = new T.Color();
    this.grid(
      P,
      (a, b, p) => {
        tmp.copy(C0);
        return o.shade ? tmp.multiplyScalar(o.shade(p, a, b)) : tmp;
      },
      typeof W === 'function' ? W : () => W,
      true,
      (A, a) => D[a],
    );
  }
  /** A round bar through points with radius r (number or list). */
  rod(pts, r, col, W, seg = 6, flat = 1, skinny = false) {
    if (this.far) {
      seg = max(3, seg - 3);
      if ((Array.isArray(r) ? max(...r) : r) < 0.0032) return;
    }
    const n = pts.length,
      rr = (i) => (Array.isArray(r) ? r[i] : r);
    let u = null;
    const P = [],
      D = [];
    pts.forEach((p, i) => {
      const d = pts[min(n - 1, i + 1)]
          .clone()
          .sub(pts[max(0, i - 1)])
          .normalize(),
        b = u ?? (abs(d.y) > 0.8 ? V(1, 0, 0) : V(0, 1, 0));
      u = skinny
        ? d
            .clone()
            .cross(V(p.x * 0.8, p.y > 1.4 ? 0.3 : 0, p.z).normalize())
            .normalize()
        : b.clone().addScaledVector(d, -b.dot(d)).normalize();
      const v = d.clone().cross(u),
        at = u.clone(),
        ring = (k) =>
          Array.from({ length: seg }, (_, j) =>
            p
              .clone()
              .addScaledVector(at, cos((j / seg) * 2 * PI) * rr(i) * k)
              .addScaledVector(v, sin((j / seg) * 2 * PI) * rr(i) * k * flat),
          );
      if (i === 0) {
        P.push(ring(0.01));
        D.push(p);
      }
      P.push(ring(1));
      D.push(p);
      if (i === n - 1) {
        P.push(ring(0.01));
        D.push(p);
      }
    });
    const C = new T.Color(col);
    this.grid(
      P,
      () => C,
      typeof W === 'function' ? W : () => W,
      true,
      (A, a) => D[a],
    );
  }
  ball(x, y, z, r, col, W, s = [1, 1, 1], seg = 10, rows = 6, shade) {
    if (this.far) {
      if (r < 0.009) return;
      seg = max(5, Math.round(seg * 0.6));
      rows = max(4, Math.round(rows * 0.6));
    }
    const P = [],
      C = new T.Color(col),
      t = new T.Color();
    for (let a = 0; a <= rows; a++) {
      const th = (PI * a) / rows;
      P.push(
        Array.from({ length: seg }, (_, b) =>
          V(x + sin(th) * sin((b / seg) * 2 * PI) * r * s[0], y + cos(th) * r * s[1], z + sin(th) * cos((b / seg) * 2 * PI) * r * s[2]),
        ),
      );
    }
    const c = V(x, y, z);
    this.grid(
      P,
      (a, b, p) => (shade ? t.copy(C).multiplyScalar(shade(p)) : C),
      typeof W === 'function' ? W : () => W,
      true,
      () => c,
    );
  }
  box(x, y, z, w, h, d, col, W, q) {
    if (this.far && w * h * d < 2e-6 && max(w, h, d) < 0.05) return;
    const C = new T.Color(col),
      c = V(x, y, z),
      f = (a, b, e) => {
        const p = V((a * w) / 2, (b * h) / 2, (e * d) / 2);
        if (q) p.applyEuler(q);
        return p.add(c);
      },
      G = (P) =>
        this.grid(
          P,
          () => C,
          () => W,
          false,
          () => c,
        );
    for (const s of [-1, 1]) {
      G([
        [f(s, -1, -1), f(s, -1, 1)],
        [f(s, 1, -1), f(s, 1, 1)],
      ]);
      G([
        [f(-1, s, -1), f(-1, s, 1)],
        [f(1, s, -1), f(1, s, 1)],
      ]);
      G([
        [f(-1, -1, s), f(-1, 1, s)],
        [f(1, -1, s), f(1, 1, s)],
      ]);
    }
  }
  geo() {
    const g = new T.BufferGeometry(),
      F = (a, n) => new T.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(this.p, 3));
    g.setAttribute('normal', F(this.n, 3));
    g.setAttribute('color', F(this.c, 3));
    g.setAttribute('skinIndex', new T.Uint8BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', F(this.sw, 4));
    g.setIndex(this.i.concat(this.im));
    if (this.im.length) {
      g.addGroup(0, this.i.length, 0);
      g.addGroup(this.i.length, this.im.length, 1);
    }
    g.boundingSphere = new T.Sphere(V(0, 0.9, 0), 1.35);
    return g;
  }
}
// which bones pull a point
const two = (a, b, k) =>
  k <= 0
    ? [[a, 1]]
    : k >= 1
      ? [[b, 1]]
      : [
          [a, 1 - k],
          [b, k],
        ];
const torsoW = (p) => (p.y > 1.4 ? two('chest', 'head', ss(1.425, 1.51, p.y)) : two('spine', 'chest', ss(1.0, 1.24, p.y)));
const armW = (j) => (p) => {
  const d = SHY - p.y;
  return d < 0.1
    ? two('chest', 'u' + j, mix(0.35, 1, ss(-0.05, 0.05, d)))
    : d < A1 + 0.08
      ? two('u' + j, 'e' + j, ss(A1 - 0.045, A1 + 0.045, d))
      : two('e' + j, 'h' + j, ss(A1 + A2 - 0.035, A1 + A2 + 0.012, d));
};
const legW = (j) => (p) =>
  p.y > 0.7
    ? two('spine', 't' + j, ss(0.96, 0.82, p.y))
    : p.y > 0.25
      ? two('t' + j, 'k' + j, ss(0.525, 0.415, p.y))
      : two('k' + j, 'f' + j, ss(0.105, 0.07, p.y));
const hangW = (m) => (p) => {
  if (p.y > 0.95) return torsoW(p);
  const k = ss(0.95, 0.78, p.y) * m,
    s = ss(-0.09, 0.09, p.x),
    lo = ss(0.55, 0.4, p.y) * 0.75;
  return lo > 0
    ? [
        ['t0', (1 - s) * (1 - lo)],
        ['t1', s * (1 - lo)],
        ['k0', (1 - s) * lo],
        ['k1', s * lo],
      ]
    : [
        ['spine', 1 - k],
        ['t0', k * (1 - s)],
        ['t1', k * s],
      ];
};

// ---------------------------------------------------------------- who they are
const SKIN = ['#efc6a4', '#e8b993', '#e0ad84', '#d49d72', '#bd8259', '#9c6642', '#7d4e33', '#f3cfb3'],
  HAIR = ['#17151a', '#1d1917', '#251c18', '#1a1817', '#33241c'],
  DYE = ['#7a4a2c', '#8d6a49', '#5a2f35', '#a98a63'];
const TEE = [
    '#22252a',
    '#e9e5db',
    '#7d8a7b',
    '#33506e',
    '#b9b2a3',
    '#c4644a',
    '#3d6b62',
    '#d8c08a',
    '#8d86a8',
    '#5a4038',
    '#9fb6c4',
    '#f1efe9',
    '#2f3d33',
    '#d9a7a0',
  ],
  HOOD = ['#8b8d90', '#2b2e35', '#39463d', '#c9bda6', '#5b3a46', '#2f4664', '#d9d6cf'],
  PANT = ['#2c3340', '#24262a', '#a3957a', '#5d6552', '#6f7683', '#3f4c63', '#8a7a63', '#cfc6b3'],
  BAG = ['#24272c', '#3b4a5e', '#5b6150', '#7a3f3a', '#a08a68', '#2e3c3a'];
const ROLE = {
  leme: {
    sex: 'm',
    skin: '#e3b08a',
    tone: 1,
    hair: 'fringe',
    hairC: '#18161a',
    top: 'tee',
    topC: '#1f2125',
    loose: 1,
    print: null,
    bottom: 'wide',
    bottomC: '#8b826f',
    shoe: 'sneaker',
    shoeC: '#ece8df',
    glasses: 'round',
    bag: 'tote',
    bagC: '#ece4d0',
    bagLogo: '#2f7a5b',
    tube: true,
    k: 1.01,
    w: 0,
    age: 0,
    cap: null,
    lanyard: false,
    stub: false,
    hands: 'strap',
  },
  prof: {
    sex: 'm',
    skin: '#dba985',
    tone: 2,
    hair: 'swept',
    hairC: '#8f8d8b',
    top: 'turtle',
    topC: '#1b1c1f',
    loose: 0.15,
    bottom: 'slim',
    bottomC: '#26272b',
    shoe: 'dress',
    shoeC: '#15130f',
    glasses: 'square',
    bag: null,
    k: 1.03,
    w: 0.25,
    age: 0.8,
    cap: null,
    lanyard: false,
    hands: 'back',
  },
  staff: {
    top: 'polo',
    topC: '#2f5e7a',
    loose: 0.35,
    bottom: 'slim',
    bottomC: '#2b2d33',
    shoe: 'sneaker',
    shoeC: '#2a2b2e',
    lanyard: true,
    bag: null,
    cap: null,
    age: 0.4,
    print: null,
  },
  uncle: {
    sex: 'm',
    hair: 'thin',
    hairC: '#7e7b78',
    top: 'polo',
    loose: 0.5,
    bottom: 'bermuda',
    shoe: 'slipper',
    bag: null,
    age: 0.9,
    w: 0.75,
    k: 0.97,
    lanyard: false,
    cap: null,
    hands: 'back',
  },
  auntie: {
    sex: 'f',
    hair: 'perm',
    hairC: '#3a2b27',
    top: 'blouse',
    loose: 0.5,
    bottom: 'crop',
    bottomC: '#2d2c33',
    shoe: 'slipper',
    bag: 'sling',
    age: 0.85,
    w: 0.55,
    k: 0.92,
    lanyard: false,
    cap: null,
    hands: 'hang',
  },
  guard: {
    sex: 'm',
    hair: 'crop',
    cap: '#1c2230',
    top: 'uniform',
    topC: '#dfe5ea',
    loose: 0.3,
    bottom: 'slacks',
    belt: '#121318',
    bottomC: '#1b2130',
    shoe: 'laced',
    shoeC: '#111111',
    lanyard: true,
    bag: null,
    age: 0.75,
    w: 0.45,
    hands: 'back',
  },
  cleaner: {
    top: 'polo',
    topC: '#3f7d6a',
    loose: 0.6,
    bottom: 'straight',
    bottomC: '#26292e',
    shoe: 'sneaker',
    shoeC: '#26282b',
    age: 0.8,
    w: 0.35,
    k: 0.94,
    bag: null,
    cap: null,
    lanyard: true,
    gloves: '#d9b23c',
    hands: 'hang',
  },
  cook: {
    top: 'tee',
    topC: '#eceae4',
    loose: 0.5,
    bottom: 'straight',
    bottomC: '#25282c',
    shoe: 'dress',
    shoeC: '#1a1a1a',
    cap: '#f0eee8',
    apron: '#27424c',
    age: 0.7,
    w: 0.5,
    bag: null,
    lanyard: false,
    print: null,
    hands: 'hang',
  },
};
/** What Leme can wear. style = 'leme:' + id ('leme' for the first). */
export const OUTFITS = [
  { id: 'studio', name: 'Studio black', note: 'Black tee, wide trousers, the tote. Long nights cost half the energy.' },
  { id: 'polo', name: 'Polo and chinos', note: 'Navy polo, stone chinos. People like you faster.' },
  { id: 'dhs', name: 'Dunman High uniform', note: 'White shirt, metal buttons, navy long trousers. Runs faster, eats cheaper.' },
  { id: 'scout', name: 'Dunman High Scouts', note: 'Pale green shirt, red scarf with white piping, badges. Falls up to 5 m do not hurt.' },
  { id: 'vest', name: 'Yellow vest', note: 'Puffer vest, office shirt, slacks. Shifts pay 25% more.' },
  { id: 'santa', name: 'Santa hat', note: 'Red hoodie, floppy hat, big pompom. Every wave cheers you up.' },
  { id: 'own', name: 'My own clothes', note: 'Your pick. No special power, only style.' },
];
/** What the player changed on Leme (look.js). Nobody else gets it: the friends are drawn from LEME0. */
let MINE = cleanLook();
export function setLeme(look) {
  MINE = cleanLook(look);
  for (const k of [...CACHE.keys()]) if (/leme/.test(k)) CACHE.delete(k);
}
const WEAR = {
  studio: {},
  santa: {
    santa: '#c3202b',
    top: 'hoodie',
    topC: '#b3262e',
    print: null,
    loose: 0.55,
    bottom: 'slacks',
    bottomC: '#2a3347',
    shoe: 'sneaker',
    shoeC: '#f3f1ec',
    bag: null,
    tube: false,
    hands: 'pocket',
  },
  vest: {
    top: 'shirt',
    topC: '#bcd3ea',
    loose: 0.3,
    vest: '#f2bd1d',
    bottom: 'slacks',
    bottomC: '#2b3242',
    belt: '#4a3222',
    shoe: 'dress',
    shoeC: '#5a3a26',
    sock: '#2b3242',
    bag: null,
    tube: false,
    hands: 'pocket',
  },
  polo: {
    top: 'polo2',
    topC: '#1e2f4f',
    loose: 0.32,
    bottom: 'slacks',
    bottomC: '#bfb197',
    belt: '#4a3222',
    shoe: 'sneaker',
    shoeC: '#f1efe9',
    sock: '#eceae4',
  },
  dhs: {
    top: 'school',
    topC: '#f3f4f2',
    loose: 0.3,
    bottom: 'slacks',
    bottomC: '#1d2437',
    belt: '#15161a',
    shoe: 'sneaker',
    shoeC: '#f4f3ef',
    sock: '#f2f2ee',
    bag: null,
    tube: false,
    hands: 'hang',
  },
  scout: {
    top: 'scout',
    topC: '#cfe0db',
    loose: 0.32,
    bottom: 'slacks',
    bottomC: '#123b33',
    belt: '#131416',
    shoe: 'laced',
    shoeC: '#121214',
    sock: '#a8966c',
    bag: null,
    tube: false,
    hands: 'hang',
  },
};
/** Everything about one person, decided by a number. Keys in `over` win. */
function describe(n, over = {}) {
  const r = random(n),
    P = (a) => a[Math.floor(r() * a.length)],
    coin = r(),
    sex = over.sex ?? (coin < 0.5 ? 'f' : 'm'),
    f = sex === 'f',
    L = { n, sex };
  L.tone = Math.floor(r() ** 1.25 * 8) % 8;
  if (L.tone === 7) L.tone = 0;
  L.skin = SKIN[L.tone];
  const dark = L.tone >= 3;
  L.hairC = !dark && r() < 0.16 ? P(DYE) : P(HAIR);
  L.age = 0;
  L.w = r() ** 2 * 0.8;
  L.k = f ? mix(0.915, 0.99, r()) : mix(0.965, 1.06, r());
  L.hair = f
    ? dark && r() < 0.5
      ? 'tudung'
      : P(['long', 'long', 'pony', 'bun', 'bob', 'pony', 'curly', 'bangs'])
    : P(['fringe', 'short', 'swept', 'crop', 'fringe', 'curly', 'short', 'curtain']);
  const q = r();
  L.tudungC = P(['#c9b7a4', '#2b2d33', '#8d98a6', '#b98a86', '#5d6b5c']);
  L.top =
    L.hair === 'tudung'
      ? P(['long', 'hoodie', 'long'])
      : q < 0.52
        ? 'tee'
        : q < 0.72
          ? 'hoodie'
          : q < 0.84
            ? 'shirt'
            : q < 0.9
              ? 'long'
              : f
                ? 'dress'
                : 'polo';
  L.topC = L.top === 'hoodie' ? P(HOOD) : P(TEE);
  L.loose = mix(0.35, 1, r());
  L.print = L.top === 'tee' && r() < 0.45 ? P(['#e8e2d2', '#d9694a', '#3f9a86', '#e2b23f', '#23262b']) : null;
  L.bottom =
    L.hair === 'tudung'
      ? P(['wide', 'straight', 'maxi'])
      : P(
          f
            ? ['wide', 'shorts', 'straight', 'shorts', 'skirt', 'cargo', 'slim']
            : ['cargo', 'shorts', 'bermuda', 'straight', 'wide', 'bermuda', 'slim'],
        );
  L.bottomC = P(PANT);
  const bare = ['shorts', 'bermuda', 'skirt'].includes(L.bottom) || L.top === 'dress';
  L.shoe = bare && r() < 0.5 ? P(['slipper', 'slipper', 'sandal']) : 'sneaker';
  L.shoeC = P(['#eeeae2', '#2c2e33', '#eeeae2', '#b8b3a8', '#7b8794']);
  L.glasses = r() < 0.42 ? P(['round', 'square', 'square']) : null;
  L.bag = P(['tote', 'pack', 'pack', 'pack', 'sling', null, null]);
  L.bagC = L.bag === 'tote' ? P(['#ece4d0', '#26282c', '#d9cbb0', '#7e8f7a']) : P(BAG);
  L.bagLogo = P(['#2f7a5b', '#c25a3c', '#3b4a6e', null]);
  L.lanyard = r() < 0.38;
  L.lanC = P(['#a5203a', '#a5203a', '#2c2f36', '#dd8a2f']);
  L.cap = r() < 0.08 && L.hair !== 'tudung' && L.hair !== 'bun' ? P(['#23262b', '#6a7059', '#b9aa8d']) : null;
  L.hands = P(['hang', 'strap', 'pocket', 'strap', 'pocket', 'hang']);
  L.jaw = r();
  L.nose = r();
  L.eye = r();
  L.brow = r();
  L.lip = r();
  L.stub = !f && r() < 0.25;
  L.watch = r() < 0.4;
  Object.assign(L, over);
  if (L.hair === 'tudung') L.cap = null;
  if (L.top === 'dress') L.bottom = 'shorts';
  return L;
}
function lookOf(style) {
  if (typeof style === 'string' && style.startsWith('leme:')) {
    const id = style.slice(5),
      over = { ...ROLE.leme, ...(id === 'own' ? MINE.own : WEAR[id]), ...MINE.face },
      n = lookOf('leme').n;
    return { ...describe(n, over), over };
  }
  if (style && typeof style === 'object') {
    const { like = 1, ...o } = style,
      b = lookOf(like),
      over = { ...b.over, ...o };
    return { ...describe(b.n, over), over };
  }
  if (typeof style === 'number') return { ...describe(Math.floor(abs(style))), over: {} };
  const m = /^([a-z]+)(\d*)$/.exec(String(style ?? '')),
    role = m && ROLE[m[1]];
  let n = 0;
  for (const c of String(style)) n = (n * 31 + c.charCodeAt(0)) % 99991;
  if (!role) return { ...describe(n), over: {} };
  const over = { ...role, ...(m[1] === 'leme' && MINE.face) },
    r = random(n + 5),
    pk = (a) => a[Math.floor(r() * a.length)],
    k = m[1];
  if (k !== 'leme' && k !== 'prof' && m[2]) over.k = (over.k ?? 0.98) + (r() - 0.5) * 0.05;
  if (k === 'uncle') {
    over.topC = pk(['#5f7d8c', '#a4553f', '#c9b98e', '#4d5a49']);
    over.bottomC = pk(['#6f6857', '#3d4148', '#8d8470']);
    if (m[2]) over.hair = pk(['thin', 'short']);
  }
  if (k === 'auntie') over.topC = pk(['#b5566a', '#5c7fa3', '#c98f4e', '#6b8f6a']);
  if (k === 'prof' && m[2])
    Object.assign(
      over,
      r() < 0.5 ? { top: 'linen', topC: '#ddd5c4' } : {},
      r() < 0.5 ? { sex: 'f', hair: 'bob', k: 0.96, skin: '#e6ba96' } : { hair: pk(['swept', 'thin']) },
    );
  if (k === 'cleaner' || k === 'cook' || k === 'guard') {
    const d = describe(n);
    over.hairC = pk(['#4a4644', '#8b8885', '#2a2523']);
    if (k !== 'guard') over.hair = d.sex === 'f' ? (d.hair === 'tudung' ? 'tudung' : 'bun') : 'crop';
  }
  return { ...describe(n, over), over };
}

// ---------------------------------------------------------------- the head. Head space: middle of the skull = 0, half height 0.118
function headShape(L) {
  const f = L.sex === 'f',
    jaw = mix(0.93, 1.06, L.jaw) * (f ? 0.95 : 1.03) + L.w * 0.07,
    G = (x, y, s) => Math.exp(-(x * x + y * y) / (s * s));
  const at = (d) => {
    const t = d.y,
      s = max(0, -t),
      y = t * 0.118;
    let x =
        d.x *
        0.0765 *
        mix(1, jaw, ss(0.1, 0.6, s)) *
        (1 + 0.13 * ss(0.25, 0.75, t) * ss(1.02, 0.8, t)) *
        (1 + 0.1 * ss(0.35, 0.7, s) * ss(1, 0.7, s)),
      z = d.z * (d.z > 0 ? 0.09 : 0.1);
    if (d.z > 0) {
      const q = min(1, d.z * 1.7);
      z +=
        q *
        (0.021 * ss(0.35, 0.86, s) * Math.exp(-((x / 0.05) ** 2)) -
          0.0065 * (G(x - 0.031, y - EY, 0.016) + G(x + 0.031, y - EY, 0.016)) +
          0.003 * G(x * 0.6, y - 0.026, 0.02) +
          (0.003 + L.w * 0.003) * (G(x - 0.042, y + 0.034, 0.02) + G(x + 0.042, y + 0.034, 0.02)));
    } else z *= (1 - 0.36 * ss(0.15, 0.85, s)) * (1 + 0.1 * ss(0.3, 0.75, t));
    return V(x, t > 0 ? 0.118 * (t + 0.1 * t * (1 - t)) : y, z);
  };
  /** Front of the face at x, y (metres), lifted by off. */
  const face = (x, y, off = 0) => {
    const dy = clamp(y / 0.118, -0.98, 0.98),
      dir = () => V(dx, dy, Math.sqrt(max(0, 1 - dy * dy - dx * dx)));
    let dx = 0;
    for (let i = 0; i < 4; i++) dx = clamp(dx + (x - at(dir()).x) / 0.076, -0.99, 0.99);
    const p = at(dir());
    return p.addScaledVector(V(p.x / 0.0059, (p.y / 0.0139) * 0.6, p.z / 0.0083).normalize(), off);
  };
  return { at, face };
}
const wr = (u) => Math.atan2(sin(u), cos(u)),
  HL = (tab) => (u) => {
    const a = (abs(wr(u)) / PI) * 180;
    for (let i = 1; i < tab.length; i++)
      if (a <= tab[i][0]) {
        const [a0, y0] = tab[i - 1],
          [a1, y1] = tab[i];
        return mix(y0, y1, ss(a0, a1, a));
      }
    return tab.at(-1)[1];
  };
const LINE = {
  std: HL([
    [0, 0.066],
    [38, 0.06],
    [58, 0.034],
    [72, -0.012],
    [84, -0.014],
    [92, 0.024],
    [112, 0.012],
    [130, -0.05],
    [180, -0.078],
  ]),
  low: HL([
    [0, 0.034],
    [42, 0.03],
    [60, 0.02],
    [74, -0.014],
    [84, -0.014],
    [92, 0.022],
    [112, 0.012],
    [130, -0.05],
    [180, -0.078],
  ]),
  thin: HL([
    [0, 0.112],
    [40, 0.1],
    [62, 0.05],
    [80, -0.006],
    [92, 0.024],
    [112, 0.01],
    [130, -0.05],
    [180, -0.074],
  ]),
  over: HL([
    [0, 0.058],
    [36, 0.05],
    [58, 0.012],
    [75, -0.05],
    [110, -0.075],
    [180, -0.08],
  ]),
  overlow: HL([
    [0, 0.026],
    [36, 0.024],
    [54, 0.0],
    [70, -0.06],
    [110, -0.075],
    [180, -0.08],
  ]),
};
function addHead(b, L) {
  const S = headShape(L),
    f = L.sex === 'f',
    C = new T.Color(L.skin),
    rose = C.clone().lerp(new T.Color('#c0503f'), 0.35),
    tmp = new T.Color(),
    at = V(0, HY + HC, HZ),
    put = (p) => p.add(at),
    dir = (th, ph) => V(sin(th) * sin(ph), cos(th), sin(th) * cos(ph)),
    old = L.age,
    G = (x, y, s) => Math.exp(-(x * x + y * y) / (s * s)),
    hex = (c) => '#' + c.getHexString();
  {
    const P = [],
      nu = b.far ? 14 : 24,
      nt = b.far ? 10 : 17;
    for (let a = 0; a <= nt; a++) {
      const th = (PI * a) / nt;
      P.push(
        Array.from({ length: nu }, (_, i) => {
          const u = (i / nu) * 2 * PI;
          return put(S.at(dir(th, u - 0.38 * sin(u))));
        }),
      );
    }
    b.grid(
      P,
      (a, i, p) => {
        const x = p.x,
          y = p.y - at.y,
          z = p.z - at.z;
        tmp.copy(C);
        if (z > 0) {
          tmp.lerp(rose, 0.42 * G(abs(x) - 0.043, y + 0.03, 0.022) + 0.1);
          tmp.multiplyScalar(1 - 0.16 * G(abs(x) - 0.031, y - EY - 0.004, 0.02) - old * 0.1 * G(abs(x) - 0.03, y + 0.052, 0.012));
          if (L.stub) tmp.lerp(new T.Color('#4a3c37'), 0.24 * ss(-0.045, -0.075, y));
        }
        return tmp.multiplyScalar(1 - 0.22 * ss(-0.085, -0.118, y));
      },
      () => 'head',
      true,
      () => at,
    );
  }
  const lk = L.skin,
    dk = hex(C.clone().multiplyScalar(0.82));
  // ears, nose
  for (const s of [-1, 1])
    if (L.hair !== 'tudung') {
      b.ball(s * 0.08, at.y - 0.008, at.z - 0.01, 0.03, lk, 'head', [0.32, 1.06, 0.66], 9, 6);
      b.ball(s * 0.0865, at.y - 0.006, at.z - 0.008, 0.014, dk, 'head', [0.24, 1.1, 0.62], 6, 4);
    }
  const nw = mix(0.86, 1.2, L.nose) * (f ? 0.92 : 1.04),
    nl = mix(0.9, 1.12, 1 - L.nose);
  b.tube(
    [
      [0.014, 0.002, 0.002, 0.078],
      [0.01, 0.0055, 0.006, 0.0795],
      [-0.008, 0.0068, 0.0115 * nl, 0.081],
      [-0.023, 0.0095 * nw, 0.0175 * nl, 0.0815],
      [-0.032, 0.0132 * nw, 0.0205 * nl, 0.081],
      [-0.0385, 0.0125 * nw, 0.0175 * nl, 0.081],
      [-0.042, 0.007, 0.01, 0.082],
      [-0.0425, 0.001, 0.001, 0.082],
    ].map(([y, a, d, z]) => [y + at.y, a, d, z + at.z]),
    lk,
    'head',
    { seg: 10, shade: (p) => 1 - 0.3 * ss(-0.036, -0.043, p.y - at.y) },
  );
  for (const s of [-1, 1]) b.ball(s * 0.0105 * nw, at.y - 0.0335, at.z + 0.088, 0.0074, lk, 'head', [0.95, 0.85, 1.1], 7, 5);
  // eyes: ball, iris, lids that close, lashes, brows
  const er = 0.0128 * mix(0.96, 1.06, L.eye),
    ez = S.face(0.031, EY).z - 0.0058,
    open = mix(0.0, 0.14, L.eye);
  for (const s of [-1, 1]) {
    const ex = s * 0.031,
      ey = at.y + EY,
      z = at.z + ez,
      mid = V(ex, ey, z);
    b.ball(ex, ey, z, er, '#efeae4', 'head', [1.12, 1, 1], 10, 6);
    const ir = (r, up, c) => {
      const K = new T.Color(c);
      b.grid(
        [0.02, 1].map((k) =>
          Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * 2 * PI,
              X = cos(a) * r * k,
              Y = sin(a) * r * k;
            return V(ex + X - s * 0.0006, ey + Y - 0.0004, z + Math.sqrt(max(0, er * er - (X * X + Y * Y))) + up);
          }),
        ),
        () => K,
        () => 'head',
        true,
        () => mid,
      );
    };
    ir(0.0064, 0.0004, L.tone >= 4 ? '#2b1a12' : '#38241a');
    ir(0.0034, 0.0007, '#0b0a0c');
    b.box(ex + 0.0022, ey + 0.0026, z + er + 0.0006, 0.0018, 0.0018, 0.0006, '#ffffff', 'head');
    const lid = (t0, t1, r, c, w, n) => {
      const K = new T.Color(c);
      b.grid(
        Array.from({ length: n + 1 }, (_, a) => {
          const th = mix(t0, t1, a / n);
          return Array.from({ length: 11 }, (_, i) => {
            const h = -PI / 2 + (PI * i) / 10;
            return V(ex + sin(h) * r * 1.13, ey + cos(th) * cos(h) * r, z + sin(th) * cos(h) * r);
          });
        }),
        () => K,
        () => w,
        false,
        () => mid,
      );
    };
    lid(-0.35, 1.1 - open, er + 0.0012, lk, 'lids', b.far ? 2 : 5);
    lid(1.06 - open, 1.21 - open, er + 0.0017, '#1a1413', 'lids', 1);
    lid(2.02 + open * 0.6, 3.3, er + 0.0011, lk, 'head', 3);
    const bh = 0.0225,
      bt = mix(0.0021, 0.0034, L.brow) * (f ? 0.8 : 1.1);
    b.rod(
      [
        [0.0135, bh - 0.001],
        [0.024, bh + 0.0025],
        [0.036, bh + 0.0025],
        [0.047, bh - 0.003],
      ].map(([x, y]) => put(S.face(s * x, EY + y, 0.0008))),
      [bt, bt * 1.15, bt, bt * 0.4],
      L.hair === 'tudung' ? '#1d1917' : L.hairC,
      'head',
      5,
      0.7,
    );
  }
  // mouth: the lower lip hangs on its own bone; behind it is dark
  {
    const lipC = C.clone().lerp(new T.Color(f ? '#b4434a' : '#a24c45'), f ? 0.52 : 0.36),
      w = mix(0.019, 0.0245, L.lip),
      pt = (x, y, o) => put(S.face(x, y, o)),
      row = (l, r, c, B, q) =>
        b.rod(
          l.map(([x, y, o = 0.0007]) => pt(x * w, y, o)),
          r,
          c,
          B,
          q,
          0.8,
        );
    const K = new T.Color('#3a1517');
    b.grid(
      [-0.0785, -0.074, -0.0685, -0.065].map((y, a) =>
        Array.from({ length: 7 }, (_, i) => pt((i / 3 - 1) * w * [0.35, 0.72, 0.85, 0.7][a], y, 0.0004)),
      ),
      () => K,
      () => 'head',
      false,
      () => at,
    );
    row(
      [
        [-1, -0.0637],
        [-0.55, -0.0643],
        [-0.18, -0.0629],
        [0, -0.0637],
        [0.18, -0.0629],
        [0.55, -0.0643],
        [1, -0.0637],
      ],
      [0.0008, 0.0026, 0.0033, 0.003, 0.0033, 0.0026, 0.0008],
      hex(lipC),
      'head',
      6,
    );
    row(
      [
        [-0.8, -0.069],
        [-0.4, -0.0721],
        [0, -0.0729],
        [0.4, -0.0721],
        [0.8, -0.069],
      ],
      [0.0012, 0.0042, 0.0048, 0.0042, 0.0012],
      hex(lipC.clone().multiplyScalar(1.12)),
      'mouth',
      6,
    );
    row(
      [
        [-1.02, -0.0652, 0.001],
        [-0.4, -0.0672, 0.0026],
        [0, -0.0672, 0.003],
        [0.4, -0.0672, 0.0026],
        [1.02, -0.0652, 0.001],
      ],
      0.0009,
      '#5a2a28',
      'mouth',
      4,
    );
  }
  if (L.glasses) {
    const c = L.glasses === 'round' ? '#2b2522' : '#17181b',
      n = L.glasses === 'round' ? 2 : 3.4,
      z = at.z + 0.093,
      e = 2 / n;
    for (const s of [-1, 1]) {
      b.rod(
        Array.from({ length: 15 }, (_, i) => {
          const a = (i / 14) * 2 * PI,
            X = sign(cos(a)) * abs(cos(a)) ** e;
          return V(
            s * 0.0325 + X * 0.0225,
            at.y + EY - 0.002 + sign(sin(a)) * abs(sin(a)) ** e * (n > 2 ? 0.0165 : 0.0215),
            z + 0.001 - 0.011 * max(0, X * s) ** 2,
          );
        }),
        0.0014,
        c,
        'head',
        5,
      );
      b.rod(
        [
          V(s * 0.0545, at.y + 0.007, z - 0.0095),
          V(s * 0.0775, at.y + 0.006, at.z + 0.055),
          V(s * 0.0835, at.y + 0.004, at.z - 0.004),
          V(s * 0.082, at.y - 0.012, at.z - 0.024),
        ],
        0.0014,
        c,
        'head',
        4,
      );
    }
    b.rod([V(-0.0105, at.y + 0.005, z), V(0, at.y + 0.008, z + 0.001), V(0.0105, at.y + 0.005, z)], 0.0014, c, 'head', 4);
  }
  // ---- hair
  const HCo = new T.Color(L.hairC),
    n1 = L.n % 7,
    strand = (u, t) => 0.86 + 0.2 * sin(u * 13 + n1) * sin(u * 7 + t * 2) + 0.1 * t,
    r = random(L.n + 3),
    tone = () => hex(HCo.clone().multiplyScalar(0.8 + r() * 0.5));
  /** A shell over the skull from the crown down to the hairline. thick(u, t, dir) in metres. */
  const shell = (line, thick, o = {}) => {
    const nu = b.far ? 14 : (o.nu ?? 24),
      nt = b.far ? 5 : (o.nt ?? 8),
      P = [],
      K = o.col && new T.Color(o.col);
    for (let a = 0; a <= nt + 1; a++) {
      const t = min(1, a / nt);
      P.push(
        Array.from({ length: nu }, (_, i) => {
          const u = (i / nu) * 2 * PI,
            d = dir(t * Math.acos(clamp(line(u) / 0.118, -1, 1)), u);
          return put(
            S.at(d).addScaledVector(
              V(d.x, d.y * 0.8, d.z).normalize(),
              a > nt ? -0.004 : thick(u, t, d) * ((L.cap || L.santa) && !o.col ? 0.4 : 1),
            ),
          );
        }),
      );
    }
    b.grid(
      P,
      (a, i) =>
        K
          ? tmp.copy(K)
          : tmp
              .copy(HCo)
              .multiplyScalar(strand((i / nu) * 2 * PI, min(1, a / nt)))
              .lerp(C, (o.fade ?? 0) * ss(0.62, 1, a / nt) * ss(0.75, 0.2, cos((i / nu) * 2 * PI))),
      () => 'head',
      true,
      () => at,
    );
  };
  /** Locks lying on the hair: from angle u0 at th0 (share of the way down) to u1, th1; r thick, lift off the skull. */
  const lock = (line, u0, t0, u1, t1, r2, lift, curl = 0) =>
    L.cap || L.santa
      ? 0
      : b.rod(
          [0, 0.35, 0.7, 1].map((k) => {
            const u = mix(u0, u1, k) + curl * sin(k * 5),
              t = mix(t0, t1, k),
              d = dir(t * Math.acos(clamp(line(u) / 0.118, -1, 1)), u);
            return put(S.at(d).addScaledVector(d, lift * (0.75 + 0.5 * sin(k * PI))));
          }),
          [r2 * 0.5, r2, r2 * 0.85, r2 * 0.12],
          tone(),
          'head',
          5,
          0.55,
        );
  const locks = (line, n, f0, f1, t1, r2, lift, sweep) => {
    for (let i = 0; i < n; i++) {
      const u = mix(f0, f1, (i + 0.5) / n) + (r() - 0.5) * 0.15;
      lock(
        line,
        u * 0.55 + sweep * 0.4,
        0.12 + r() * 0.2,
        u + sweep * (0.6 + r() * 0.5),
        t1 * mix(0.88, 1.04, r()),
        r2 * mix(0.8, 1.2, r()),
        lift * mix(0.85, 1.15, r()),
        0.06,
      );
    }
  };
  const front = (u) => max(0, cos(u)),
    part = (u, c, w) => Math.exp(-((wr(u) - c) ** 2) / w);
  if (L.hair === 'tudung') {
    const K = new T.Color(L.tudungC),
      P = [],
      back = V(0, 0, -1);
    for (let a = 0; a <= 11; a++)
      P.push(
        Array.from({ length: 24 }, (_, i) => {
          const u = (i / 24) * 2 * PI,
            q = S.face(sin(u) * 0.061, -0.018 + cos(u) * 0.077),
            d = V(q.x / 0.0765, q.y / 0.118, q.z / 0.09).normalize(),
            dd = back.clone().applyAxisAngle(back.clone().cross(d).normalize(), back.angleTo(d) * min(1, max(a, 0.01) / 10));
          return put(S.at(dd).addScaledVector(dd, a > 10 ? -0.003 : 0.011 + 0.006 * sin((a / 10) * PI) + 0.0016 * sin(u * 8 + a)));
        }),
      );
    b.grid(
      P,
      (a) => tmp.copy(K).multiplyScalar(a > 9 ? 0.86 : 1),
      () => 'head',
      true,
      () => at,
    );
    b.tube(
      [
        [-0.05, 0.05, 0.055, -0.012],
        [-0.085, 0.066, 0.078, -0.004],
        [-0.12, 0.076, 0.082, -0.008],
        [-0.15, 0.1, 0.092, -0.012],
        [-0.19, 0.148, 0.118, -0.016],
        [-0.24, 0.182, 0.136, -0.014],
        [-0.3, 0.188, 0.145, -0.01],
        [-0.345, 0.15, 0.142, -0.006],
        [-0.34, 0.13, 0.12, -0.006],
      ].map(([y, a, d, z]) => [at.y + y, a, d, at.z + z, 2.2]),
      L.tudungC,
      (p) => two('head', 'chest', ss(-0.08, -0.17, p.y - at.y)),
      { seg: 22, fold: 0.03, k: 7, shade: (p, a, i) => 0.92 + 0.1 * sin(i * 2.1 + a) },
    );
  } else if (L.hair === 'crop') {
    shell(
      LINE.std,
      (u, t) =>
        0.004 +
        (0.017 + 0.008 * front(u)) * ss(0.92, 0.42, t) * (0.88 + 0.12 * sin(u * 17 + t * 9)) +
        0.009 * front(u) ** 2 * ss(1.1, 0.8, t),
      { nu: 32, fade: 0.55 },
    );
    locks(LINE.std, 13, -0.95, 0.95, 1.0, 0.0085, 0.021, L.n % 2 ? 0.3 : -0.3);
    locks(LINE.std, 12, -2.7, 2.7, 0.5, 0.0095, 0.022, 0.25);
  } else if (L.hair === 'thin') shell(LINE.thin, (u, t) => 0.0025 + 0.0045 * ss(0.5, 0.8, t) * ss(1.02, 0.86, t));
  else if (L.hair === 'short')
    (shell(
      LINE.std,
      (u, t, d) =>
        (0.009 + 0.02 * ss(0.95, 0.3, t) * (1 + 0.35 * d.x) + 0.008 * front(u) * ss(0.5, 0.9, t)) *
        (0.75 + 0.25 * sin(u * 9 + n1)) *
        ss(1.12, 0.9, t),
    ),
      locks(LINE.std, 9, -0.9, 1.1, 1.02, 0.013, 0.028, 0.25),
      locks(LINE.std, 8, -2.6, 2.6, 0.55, 0.014, 0.024, 0.2));
  else if (L.hair === 'swept')
    (shell(
      LINE.std,
      (u, t) =>
        (0.007 + 0.021 * ss(1, 0.45, t) * (0.7 + 0.5 * front(u)) + 0.01 * front(u) * ss(0.55, 0.85, t)) *
        (0.85 + 0.15 * sin(u * 12)) *
        ss(1.1, 0.92, t),
    ),
      locks(LINE.std, 10, -1, 1, 0.98, 0.013, 0.027, -0.45));
  else if (L.hair === 'fringe')
    (shell(
      (u) => LINE.low(u) + 0.006 * sin(u * 11 + n1) * front(u),
      (u, t) => (0.007 + 0.021 * ss(0.95, 0.35, t) * (0.8 + 0.2 * sin(u * 10 + n1)) + 0.008 * front(u) ** 2) * (t > 0.99 ? 0.75 : 1),
      { nu: 30 },
    ),
      locks((u) => LINE.low(u) - 0.004, 11, -0.95, 0.95, 1.06, 0.0135, 0.026, 0.12),
      locks(LINE.std, 8, 1.3, 5, 0.7, 0.016, 0.024, 0.1));
  else if (L.hair === 'curtain')
    (shell(
      (u) => LINE.low(u) + 0.04 * part(u, 0.12, 0.05),
      (u, t) => (0.009 + 0.02 * ss(1, 0.4, t) + 0.01 * front(u)) * (0.86 + 0.14 * sin(u * 11)),
      { nu: 30 },
    ),
      locks(LINE.low, 5, 0.12, 1.05, 1.1, 0.014, 0.027, 0.18),
      locks(LINE.low, 5, -1.0, 0.05, 1.1, 0.014, 0.027, -0.18));
  else if (L.hair === 'curly' || L.hair === 'perm') {
    const ln = f ? LINE.over : LINE.std,
      m = f ? 34 : 26;
    shell(ln, (u, t) => 0.018 * (0.8 + 0.2 * sin(u * 8)) * ss(1.1, 0.85, t));
    for (let i = 0; i < m; i++) {
      const t = Math.sqrt((i + 0.5) / m),
        u = i * 2.4 + r() * 0.4,
        p = S.at(dir(t * Math.acos(clamp(ln(u) / 0.118, -1, 1)) * 0.93, u));
      p.addScaledVector(p.clone().normalize(), 0.013);
      b.ball(p.x + at.x, p.y + at.y, p.z + at.z, mix(0.021, 0.028, r()), tone(), 'head', [1, 1, 1], 6, 4);
    }
    if (f && L.hair === 'curly')
      for (let i = 0; i < 14; i++) {
        const u = mix(1.5, 4.78, i / 13);
        b.ball(
          sin(u) * 0.088,
          at.y - 0.07 - (i % 3) * 0.035,
          at.z - 0.02 + cos(u) * 0.085,
          0.03,
          tone(),
          (p) => two('head', 'chest', 0.3),
          [1, 1.1, 1],
          6,
          4,
        );
      }
  } else {
    const bangs = L.hair === 'bangs' || (L.hair !== 'long' && L.n % 3 === 0),
      tied = L.hair === 'pony' || L.hair === 'bun',
      ln = tied ? (bangs ? LINE.low : LINE.std) : bangs ? LINE.overlow : LINE.over;
    shell(
      (u) => ln(u) + (bangs ? 0.004 * sin(u * 14) * front(u) : tied ? 0 : 0.027 * part(u, 0.2, 0.03)),
      (u, t) =>
        (tied ? 0.009 + 0.01 * ss(1, 0.4, t) : 0.012 + 0.015 * ss(1, 0.5, t)) *
        (tied ? 0.86 + 0.2 * sin(u * 18) : 0.92 + 0.08 * sin(u * 16)) *
        (bangs ? 1 + 0.5 * front(u) : 1),
      { nu: bangs ? 30 : tied ? 40 : 26 },
    );
    if (tied)
      for (let i = 0; i < 12; i++) {
        const u = mix(-1.25, 1.25, i / 11);
        lock(ln, u, 0.97, u * 1.25 + (u < 0 ? -1 : 1) * 0.35, 0.32, 0.008, 0.017);
      }
    if (bangs) locks((u) => ln(u) - 0.003, 11, -0.85, 0.85, 1.05, 0.012, 0.022, 0.04);
    else if (!tied) {
      locks(ln, 5, 0.2, 1.15, 1.05, 0.014, 0.026, 0.15);
      locks(ln, 5, -1.15, 0.15, 1.05, 0.014, 0.026, -0.15);
    }
    if (tied)
      for (const s of [-1, 1])
        if (!bangs || L.n % 2)
          b.rod(
            [
              [0.03, 0.062],
              [0.052, 0.045],
              [0.064, 0.01],
              [0.068, -0.03],
            ].map(([x, y]) => put(S.face(s * x, y, 0.004))),
            [0.002, 0.006, 0.005, 0.0015],
            L.hairC,
            'head',
            5,
            0.6,
          );
    if (L.hair === 'pony') {
      b.ball(0, at.y + 0.045, at.z - 0.107, 0.016, L.lanC, 'head', [1, 1, 0.9], 8, 5);
      b.rod(
        [
          V(0, at.y + 0.045, at.z - 0.1),
          V(0, at.y + 0.055, at.z - 0.135),
          V(0, at.y + 0.02, at.z - 0.158),
          V(0.004, at.y - 0.05, at.z - 0.155),
          V(0.006, at.y - 0.13, at.z - 0.146),
          V(0.004, at.y - 0.2, at.z - 0.14),
        ],
        [0.014, 0.026, 0.032, 0.031, 0.024, 0.006],
        L.hairC,
        (p) => two('head', 'chest', ss(0.0, -0.22, p.y - at.y) * 0.6),
        9,
        0.8,
      );
    } else if (L.hair === 'bun')
      b.ball(
        0,
        at.y + (L.n % 2 ? 0.095 : 0.03),
        at.z + (L.n % 2 ? -0.075 : -0.118),
        0.041,
        L.hairC,
        'head',
        [1.05, 0.95, 0.9],
        12,
        7,
        (p) => 0.9 + 0.22 * sin(p.x * 160 + p.y * 120),
      );
    else {
      const bob = L.hair === 'bob',
        low = bob ? -0.115 : L.n % 2 ? -0.3 : -0.24;
      b.tube(
        [
          [0.03, 0.06, 0.05, -0.04],
          [0.012, 0.091, 0.082, -0.032],
          [-0.03, 0.095, 0.082, -0.036],
          [-0.075, 0.095, 0.073, -0.043],
          [mix(-0.075, low, 0.45), bob ? 0.096 : 0.1, bob ? 0.07 : 0.06, -0.052],
          [mix(-0.075, low, 0.8), bob ? 0.092 : 0.1, bob ? 0.064 : 0.052, -0.068],
          [low, bob ? 0.08 : 0.078, bob ? 0.05 : 0.03, -0.074],
          [low + 0.004, 0.05, 0.02, -0.07],
        ].map(([y, a, d, z]) => [at.y + y, a, d, at.z + z, 2.3]),
        L.hairC,
        (p) => two('head', 'chest', ss(0.02, -0.22, p.y - at.y) * 0.85),
        { seg: 20, fold: 0.045, k: 9, shade: (p, a, i) => strand((i / 20) * 6.28, a / 8) },
      );
      for (const s of [-1, 1])
        b.rod(
          [
            put(S.face(s * 0.045, 0.05, 0.008)),
            put(S.face(s * 0.064, 0.012, 0.009)),
            put(S.face(s * 0.069, -0.03, 0.01)),
            V(s * 0.078, at.y - 0.08, at.z + 0.025),
            V(s * 0.082, at.y + min(-0.1, low * 0.62), at.z + 0.008),
          ],
          [0.006, 0.013, 0.014, 0.015, 0.004],
          L.hairC,
          'head',
          7,
          0.8,
        );
    }
  }
  // a floppy santa hat: fur band, cone that bends over to one side, pompom
  if (L.santa) {
    const ay = at.y + 0.016,
      RED = new T.Color(L.santa),
      RED2 = new T.Color(tint(L.santa, 0.72)),
      FUR = new T.Color('#f4f1ea'),
      nu = b.far ? 12 : 30,
      C0 = [
        [0, 0.028, -0.004, 0.1, 0.113],
        [0, 0.07, -0.006, 0.0985, 0.11],
        [0.002, 0.108, -0.012, 0.086, 0.094],
        [0.01, 0.146, -0.02, 0.069, 0.074],
        [0.03, 0.178, -0.03, 0.053, 0.055],
        [0.06, 0.198, -0.038, 0.04, 0.041],
        [0.092, 0.196, -0.043, 0.03, 0.03],
        [0.117, 0.172, -0.045, 0.022, 0.022],
        [0.13, 0.138, -0.045, 0.015, 0.015],
        [0.135, 0.11, -0.044, 0.009, 0.009],
      ].map(([x, y, z, rx, rz]) => ({ c: V(x, ay + y, at.z + z), rx, rz }));
    b.grid(
      C0.map((q, k) => {
        const p0 = C0[max(0, k - 1)].c,
          p1 = C0[min(C0.length - 1, k + 1)].c,
          d = V(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z).normalize(),
          side = V(d.y, -d.x, 0).normalize(),
          fr = V().crossVectors(side, d).normalize();
        return Array.from({ length: nu }, (_, i) => {
          const u = (i / nu) * 2 * PI,
            w = 1 + (k > 1 && k < 8 ? 0.05 * sin(u * 3 + k * 1.7) : 0);
          return V(q.c.x, q.c.y, q.c.z)
            .addScaledVector(side, cos(u) * q.rx * w)
            .addScaledVector(fr, sin(u) * q.rz * w);
        });
      }),
      (a, i) => (sin((i / nu) * 2 * PI * 3 + a * 1.7) < -0.72 && a > 1 ? RED2 : RED),
      () => 'head',
      true,
      () => at,
      true,
    );
    const nb = b.far ? 14 : 40,
      nr = b.far ? 5 : 9;
    b.grid(
      Array.from({ length: nr + 1 }, (_, a) => {
        const v = (a / nr) * 2 * PI;
        return Array.from({ length: nb }, (_, i) => {
          const u = (i / nb) * 2 * PI,
            k = 0.0205 + 0.0028 * sin(i * 2.6 + a * 1.9) + 0.0018 * sin(i * 5.3 - a * 2.7);
          return V(
            cos(u) * (0.099 + cos(v) * k),
            ay + 0.03 + sin(v) * k * 1.15 + 0.006 * sin(u),
            at.z - 0.004 + sin(u) * (0.111 + cos(v) * k),
          );
        });
      }),
      () => FUR,
      () => 'head',
      true,
      (A) => V(A.x * 0.8, ay + 0.03, at.z + (A.z - at.z) * 0.8),
      true,
    );
    b.ball(0.137, ay + 0.084, at.z - 0.044, 0.03, '#f4f1ea', 'head', [1, 1, 1], b.far ? 8 : 18, b.far ? 6 : 14);
    if (!b.far)
      for (let i = 0; i < 26; i++) {
        const y = 1 - (2 * (i + 0.5)) / 26,
          q = Math.sqrt(1 - y * y),
          a = i * 2.4;
        b.ball(
          0.137 + cos(a) * q * 0.026,
          ay + 0.084 + y * 0.026,
          at.z - 0.044 + sin(a) * q * 0.026,
          0.0085,
          '#fbf9f4',
          'head',
          [1, 1, 1],
          6,
          5,
        );
      }
  }
  if (L.cap) {
    const y = 0.034;
    shell(
      () => y,
      (u, t) => 0.016 + 0.012 * sin(t * 2.4),
      { col: L.cap, nu: 22, nt: 6 },
    );
    b.ball(0, at.y + 0.142, at.z - 0.002, 0.006, L.cap, 'head', [1, 0.6, 1], 6, 4);
    if (!L.apron) {
      const k = new T.Color(L.cap).multiplyScalar(0.86);
      b.grid(
        [0.7, 1].map((q) =>
          Array.from({ length: 13 }, (_, i) => {
            const a = -PI / 2 + (PI * i) / 12;
            return V(
              sin(a) * 0.082,
              at.y + y + 0.004 - 0.012 * q * abs(sin(a)) - (q > 0.8 ? 0.012 * cos(a) : 0),
              at.z + 0.04 + cos(a) * (q > 0.8 ? 0.13 : 0.03),
            );
          }),
        ),
        () => k,
        () => 'head',
        false,
        (A) => V(A.x, A.y - 1, A.z),
        true,
      );
    }
  }
}

// ---------------------------------------------------------------- body and clothes
const tint = (c, k) => '#' + new T.Color(c).multiplyScalar(k).getHexString();
function addBody(b, L) {
  const f = L.sex === 'f',
    w = L.w,
    sk = L.skin,
    dress = L.top === 'dress',
    lo = L.loose,
    shW = f ? 0.93 : 1.03,
    hipW = (f ? 1.04 : 0.97) + w * 0.12,
    belly = w * 0.05 + L.age * 0.012;
  // height, half width, half depth, middle of the bare body
  const BODY = [
    [0.78, 0.145 * hipW, 0.1, -0.012],
    [0.87, 0.164 * hipW, 0.116, -0.012],
    [0.95, 0.155 * hipW, 0.108 + belly * 0.5, -0.006],
    [1.05, (f ? 0.122 : 0.138) + w * 0.03, 0.092 + belly, belly * 0.4],
    [1.15, (f ? 0.127 : 0.146) + w * 0.025, 0.098 + belly * 0.8, belly * 0.35],
    [1.25, 0.15 * shW + w * 0.015, 0.108 + (f ? 0.014 : 0.004) + w * 0.012, f ? 0.008 : 0.002],
    [1.32, 0.16 * shW, 0.104, -0.002],
    [1.37, 0.158 * shW, 0.088, -0.008],
    [1.4, 0.128 * shW, 0.072, -0.011],
    [1.418, 0.1 * shW, 0.064, -0.011],
    [1.44, 0.069, 0.058, -0.01],
    [1.47, f ? 0.05 : 0.058, f ? 0.052 : 0.058, -0.004],
    [1.53, f ? 0.047 : 0.055, f ? 0.05 : 0.057, 0.0],
  ];
  const pick3 = (Q, y, dn) => {
      let i = 1;
      while (i < Q.length - 1 && (dn ? y < Q[i][0] : y > Q[i][0])) i++;
      const t = ss(Q[i - 1][0], Q[i][0], y);
      return [1, 2, 3].map((k) => mix(Q[i - 1][k], Q[i][k], t));
    },
    body = (y) => pick3(BODY, y);
  b.tube(
    [1.395, 1.415, 1.43, 1.445, 1.475, 1.505, 1.54].map((y) => {
      const [a, d, z] = body(y),
        k = y < 1.44 ? 0.02 : 0;
      return [y, a - k, d - k, z];
    }),
    sk,
    torsoW,
    { seg: 16, shade: (p) => 1 - 0.2 * ss(1.485, 1.53, p.y) },
  );
  // the shell of the top: hem, looseness, neckline
  const tuck = ['school', 'scout', 'uniform'].includes(L.top) || !!L.vest,
    collared = ['shirt', 'linen', 'polo', 'polo2', 'uniform', 'blouse', 'school', 'scout'].includes(L.top),
    fine = tuck || L.top === 'polo2',
    long = ['hoodie', 'shirt', 'long', 'turtle', 'linen'].includes(L.top),
    hem = dress ? 0.5 : L.top === 'turtle' ? 0.9 : tuck ? 0.985 : L.top === 'polo2' ? 0.85 : mix(0.86, 0.79, lo),
    ease = 0.008 + lo * 0.02 + (L.top === 'hoodie' ? 0.012 : 0),
    neck = 1.437,
    bn = mix(2.15, 2.6, lo),
    open = ['tee', 'dress', 'long'].includes(L.top) ? 0.012 : L.top === 'turtle' ? 0 : collared ? 0.011 : 0.006;
  const shape = (y) => {
    let [a, d, z] = body(min(y, 1.46));
    if (y < 1.28) {
      const [ca, cd] = body(1.27),
        k = lo * ss(1.28, 1.15, y);
      a = mix(a, max(a, ca * 1.02), k);
      d = mix(d, max(d, cd * 0.98), k);
    }
    const e = ease * ss(1.44, 1.36, y) + 0.005 + open * ss(1.4, 1.437, y) + (tuck ? 0 : 0.01 * ss(0.98, 0.86, y));
    return [a + e, d + e, z];
  };
  const tors = (y, u, off = 0) => {
    const [a, d, z] = shape(y),
      e = 2 / mix(2, bn, ss(1.42, 1.3, y)),
      S = sin(u),
      Q = cos(u);
    return V(sign(S) * abs(S) ** e * (a + off), y, z + sign(Q) * abs(Q) ** e * (d + off));
  };
  const TW = dress ? 1 : tuck ? 0.6 : 0.85,
    patch = (y0, y1, u0, u1, off, c, nu = 4, nv = 3, W = hangW(TW)) => {
      const K = new T.Color(c);
      b.grid(
        Array.from({ length: nv + 1 }, (_, i) =>
          Array.from({ length: nu + 1 }, (_, j) => tors(mix(y0, y1, i / nv), mix(u0, u1, j / nu), off)),
        ),
        () => K,
        W,
        false,
        (A) => V(0, A.y, 0),
      );
    };
  const ys = dress
      ? [1.0, 1.06, 1.14, 1.22, 1.29, 1.34, 1.38, 1.41, neck]
      : [hem, mix(hem, 0.95, 0.5), 0.96, 1.05, 1.14, 1.22, 1.29, 1.34, 1.38, 1.41, neck],
    rg = ys.map((y) => [y, ...shape(y), mix(2, bn, ss(1.42, 1.3, y))]);
  if (dress) {
    const [a, d, z] = shape(1.0);
    rg.unshift(
      [hem + 0.02, 0.19, 0.17, z, 2.1],
      [hem, 0.215, 0.19, z, 2.1],
      [0.6, 0.2, 0.175, z, 2.1],
      [0.74, 0.188, 0.155, z, 2.1],
      [0.87, a + 0.026, d + 0.018, z, 2.2],
      [0.95, a + 0.008, d + 0.004, z, 2.2],
    );
  } else {
    const [a, d, z] = shape(hem);
    rg.unshift([hem + 0.03, a - 0.014, d - 0.014, z, bn]);
    if (L.top === 'hoodie') rg[1] = [hem, a - 0.012, d - 0.012, z, bn];
  }
  {
    const [a, d, z] = shape(neck);
    if (L.top === 'turtle')
      rg.splice(
        -1,
        1,
        [1.437, a + 0.004, d + 0.004, z],
        [1.465, 0.063, 0.065, -0.006],
        [1.5, 0.061, 0.063, -0.002],
        [1.507, 0.054, 0.056, -0.002],
      );
    else rg.push([neck + 0.007, a - 0.002, d - 0.002, z, 2], [neck + 0.004, a - 0.011, d - 0.011, z, 2]);
  }
  if (tuck) {
    const [a, d, z] = body(1.0);
    rg.splice(
      0,
      4,
      [0.97, a + 0.002, d + 0.002, z, 2.15],
      [1.0, a + 0.004, d + 0.004, z, 2.15],
      [1.022, a + 0.012, d + 0.012, z, 2.2],
      [1.045, a + 0.022, d + 0.021, z, 2.25],
    );
  }
  const flower = L.top === 'blouse',
    st = L.top === 'long' && L.n % 3 === 0;
  b.tube(rg, L.topC, hangW(TW), {
    seg: fine ? 30 : 22,
    fold: dress ? 0.02 : tuck ? 0.012 : 0.01 + lo * 0.02,
    k: 6,
    shade: (p, a, i) =>
      (flower ? 0.86 + 0.34 * ((a * 7 + i * 5) % 3 === 0) : st ? (a % 2 ? 1 : 0.72) : 1) *
      (1 - 0.13 * ss(0.1, 0.17, abs(p.x)) * ss(1.38, 1.28, p.y) * ss(0.95, 1.1, p.y)) *
      (collared ? 1 - 0.24 * ss(1.365, 1.41, p.y) : 1),
  });
  if (['tee', 'hoodie', 'dress', 'long'].includes(L.top)) {
    const [a, d, z] = shape(neck);
    b.tube(
      [
        [neck - 0.006, a + 0.0045, d + 0.0045, z],
        [neck + 0.009, a + 0.001, d + 0.001, z],
        [neck + 0.0085, a - 0.008, d - 0.008, z],
      ],
      tint(L.topC, 0.8),
      torsoW,
      { seg: 16 },
    );
  }
  if (L.print && L.top === 'tee') {
    patch(1.17, 1.29, -0.42, 0.42, 0.004, L.print, 6, 3);
    patch(1.2, 1.215, -0.3, 0.34, 0.006, L.topC, 4, 1);
    patch(1.235, 1.265, -0.32, -0.02, 0.006, L.topC, 2, 1);
  }
  if (L.top === 'hoodie') {
    patch(hem + 0.05, hem + 0.2, -0.72, 0.72, 0.009, tint(L.topC, 0.94), 8, 3);
    b.tube(
      [
        [1.34, 0.05, 0.02, -0.105, 2],
        [1.36, 0.105, 0.045, -0.098, 2.3],
        [1.41, 0.118, 0.052, -0.083, 2.3],
        [1.45, 0.106, 0.052, -0.064, 2.2],
        [1.475, 0.085, 0.04, -0.056, 2],
        [1.47, 0.05, 0.02, -0.056, 2],
      ],
      L.topC,
      'chest',
      { seg: 16, fold: 0.03, k: 4 },
    );
    for (const s of [-1, 1]) {
      b.rod(
        [tors(1.425, s * 0.45, 0.006), tors(1.36, s * 0.34, 0.006), tors(1.27 - s * 0.012, s * 0.32, 0.007)],
        0.003,
        '#e6e2d8',
        'chest',
        5,
      );
      b.rod([V(s * 0.03, 1.425, 0.062), V(s * 0.075, 1.45, 0.02), V(s * 0.085, 1.462, -0.03)], [0.008, 0.016, 0.018], L.topC, 'chest', 6);
    }
  }
  // surfaces one can sew things on: the torso and (below) the sleeves
  const TS = { at: tors, W: hangW(TW), mid: (A) => V(0, A.y, 0) },
    span = (S, y, u) => S.at(y, u + 0.03, 0).distanceTo(S.at(y, u - 0.03, 0)) / 0.06;
  /** Raised cloth with soft edges. tip: the lower edge comes to a point; edge: shade of the rim. */
  const pad = (S, y0, y1, u0, u1, off, c, o = {}) => {
    const nu = o.nu ?? 6,
      nv = o.nv ?? 4,
      K = new T.Color(c),
      t = new T.Color(),
      e = 0.0025,
      eu = (e / span(S, (y0 + y1) / 2, (u0 + u1) / 2)) * sign(u1 - u0);
    b.grid(
      Array.from({ length: nv + 3 }, (_, a) =>
        Array.from({ length: nu + 3 }, (_, i) => {
          const p = clamp((i - 1) / nu),
            q = clamp((a - 1) / nv),
            rim = i === 0 || i === nu + 2 || a === 0 || a === nv + 2;
          return S.at(
            mix(y0 - (o.tip ?? 0) * (1 - abs(p * 2 - 1)), y1, q) + (a === 0 ? -e : a === nv + 2 ? e : 0),
            mix(u0, u1, p) + (i === 0 ? -eu : i === nu + 2 ? eu : 0),
            rim ? 0 : off,
          );
        }),
      ),
      (a, i) => (i <= 1 || i >= nu + 1 || a <= 1 || a >= nv + 1 ? t.copy(K).multiplyScalar(o.edge ?? 0.9) : K),
      S.W,
      false,
      S.mid,
    );
  };
  /** A flat badge: rings of colour from the middle out, n corners. cols: [[share of radius, colour or (angle) => colour], ...] */
  const badge = (S, y, u, R, cols, n = 16, off = 0.006, turn = 0, tall = 1) => {
    const k = span(S, y, u);
    cols.forEach(([share, c], q) => {
      const r0 = q ? cols[q - 1][0] : 0.01,
        K = typeof c === 'string' ? new T.Color(c) : null;
      b.grid(
        [...(q ? [] : []), r0, share, ...(q === cols.length - 1 ? [share + 0.06] : [])].map((rr, a) =>
          Array.from({ length: n }, (_, i) => {
            const an = (i / n) * 2 * PI + turn;
            return S.at(y + cos(an) * R * rr * tall, u + (sin(an) * R * rr) / k, a === 2 ? 0 : off);
          }),
        ),
        (a, i) => K ?? new T.Color(c((i / n) * 2 * PI + turn)),
        S.W,
        true,
        S.mid,
      );
    });
  };
  const stud = (y, u, r, c, off = 0.006, shiny = false) => {
    const p = tors(y, u, off),
      W = hangW(TW);
    b.metal = shiny;
    if (shiny) {
      b.ball(p.x, p.y, p.z, r, c, W, [1, 1, 0.42], 14, 8);
      b.ball(p.x, p.y, p.z - 0.0005, r * 1.22, tint(c, 0.75), W, [1, 1, 0.2], 14, 6);
    } else {
      b.ball(p.x, p.y, p.z, r, c, W, [1, 1, 0.45], 10, 5);
      if (fine)
        for (const q of [-1, 1]) b.box(p.x + q * r * 0.28, p.y, p.z + r * 0.43, r * 0.22, r * 0.22, r * 0.08, tint(c, 0.4), 'chest');
    }
    b.metal = false;
  };
  if (collared) {
    const po = L.top === 'polo' || L.top === 'polo2',
      rib = L.top === 'polo2',
      cc = tint(L.topC, po ? 0.84 : fine ? 0.985 : 1.05),
      K = new T.Color(cc),
      tk = new T.Color(),
      nu = fine ? 22 : 9,
      long2 = L.top === 'school' || L.top === 'scout' ? 0.018 : 0;
    b.tube(
      [
        [1.428, 0.078, 0.076, -0.01],
        [1.446, 0.0685, 0.069, -0.009],
        [1.466, 0.0655, 0.067, -0.007],
        [1.4655, 0.061, 0.062, -0.007],
      ],
      tint(cc, 0.9),
      torsoW,
      { seg: fine ? 24 : 16 },
    );
    for (const s of [-1, 1])
      b.grid(
        [0, 0.25, 0.6, 1].map((k) =>
          Array.from({ length: nu + 1 }, (_, i) => {
            const q = i / nu,
              u = mix(mix(0.05, 0.36, k), PI, q),
              fr = max(0, 1 - q / 0.36) ** 1.35,
              top = V(s * sin(u) * 0.0665, 1.469 - 0.012 * fr, -0.007 + cos(u) * 0.068),
              low = tors(1.414 - fr * (0.03 + long2), s * u, 0.0105);
            return top.lerp(low, k).add(V(s * sin(u), 0.35, cos(u)).multiplyScalar(0.0065 * sin(k * PI) + (k > 0.9 ? 0 : 0.002)));
          }),
        ),
        (a, i) => tk.copy(K).multiplyScalar((rib ? (i % 2 ? 0.86 : 1.1) : 1) * (a === 3 ? 0.78 : a === 2 ? 0.97 : 1)),
        torsoW,
        false,
        () => V(0, 1.41, -0.01),
        true,
      );
    if (rib) {
      pad(TS, 1.255, 1.428, -0.105, 0.105, 0.0045, L.topC, { nu: 3, nv: 9, edge: 0.78 });
      patch(1.262, 1.43, 0.088, 0.1, 0.0062, tint(L.topC, 0.6), 1, 8);
      for (const y of [1.395, 1.345, 1.29]) stud(y, 0, 0.0062, '#d9d5c9', 0.0062);
      pad(TS, hem + 0.002, hem + 0.024, -PI, PI - 0.01, 0.0025, tint(L.topC, 0.97), { nu: 36, nv: 1, edge: 0.8 });
      for (const s of [-1, 1])
        pad(TS, hem - 0.002, hem + 0.05, (s * PI) / 2 - 0.05, (s * PI) / 2 + 0.05, 0.0045, tint(L.topC, 0.7), { nu: 2, nv: 2 });
    } else if (tuck) {
      const m = L.top === 'school';
      pad(TS, 1.02, 1.43, -0.105, 0.105, 0.004, L.topC, { nu: 3, nv: 16, edge: 0.84 });
      for (let y = m ? 1.4 : 1.24, i = 0; y > 1.03; y -= m ? 0.068 : 0.085, i++)
        stud(y, 0, m ? 0.0082 : 0.0055, m ? '#d3d8de' : '#e9eee9', 0.006, m);
    } else {
      patch(po ? 1.27 : hem + 0.01, 1.425, -0.07, 0.07, 0.004, cc, 1, 8);
      for (let y = 1.4; y > (po ? 1.29 : hem + 0.05); y -= po ? 0.05 : 0.09)
        stud(y, 0, 0.005, po || L.top === 'uniform' ? '#e8e6e0' : '#6a6257', 0.0055);
    }
  }
  const pocket = (s, flap, u0 = 0.36, u1 = 0.92) => {
    const y0 = 1.128,
      y1 = 1.238;
    pad(TS, y0, y1, s * u0, s * u1, 0.0055, L.topC, { nu: 6, nv: 4, tip: 0.012, edge: 0.82 });
    if (flap) {
      pad(TS, y1 - 0.024, y1 + 0.008, s * (u0 - 0.02), s * (u1 + 0.02), 0.009, tint(L.topC, 0.985), { nu: 8, nv: 2, tip: 0.02, edge: 0.8 });
      stud(y1 - 0.034, (s * (u0 + u1)) / 2, 0.0055, '#e9eee9', 0.0105);
    } else pad(TS, y1 - 0.018, y1 + 0.002, s * u0, s * u1, 0.0075, L.topC, { nu: 6, nv: 1, edge: 0.84 });
  };
  if (L.top === 'school') {
    pocket(1, false);
    badge(
      TS,
      1.29,
      0.62,
      0.0135,
      [
        [0.9, (a) => (sin(a + 0.6) > 0 ? '#c4252e' : '#1f4a9a')],
        [1, '#d9dce0'],
      ],
      18,
      0.005,
    );
  }
  if (L.top === 'scout') {
    pocket(1, true);
    pocket(-1, true);
    const D = '#143c34';
    badge(
      TS,
      1.352,
      -0.84,
      0.0175,
      [
        [0.5, '#e6cf3c'],
        [1, '#2f8a4a'],
      ],
      4,
      0.006,
    );
    badge(
      TS,
      1.308,
      -0.66,
      0.0165,
      [
        [0.78, '#bcd9ea'],
        [1, '#d9688f'],
      ],
      5,
      0.006,
      PI,
      1.12,
    );
    pad(TS, 1.254, 1.279, -0.36, -0.92, 0.005, D, { nu: 6, nv: 1, edge: 1 });
    pad(TS, 1.2585, 1.2745, -0.385, -0.895, 0.0062, '#f2f3ef', { nu: 6, nv: 1, edge: 1 });
    pad(TS, 1.142, 1.182, -0.48, -0.8, 0.0075, '#16171a', { nu: 4, nv: 2, edge: 1 });
    b.rod(
      Array.from({ length: 9 }, (_, i) => tors(1.162 + 0.009 * sin(i * 1.7), -0.51 - i * 0.0325, 0.009)),
      0.0016,
      '#e8c93a',
      'chest',
      4,
    );
    badge(
      TS,
      1.165,
      0.64,
      0.022,
      [
        [0.38, '#f1eef4'],
        [0.9, '#6b3f98'],
        [1, '#4f2c78'],
      ],
      20,
      0.0082,
    );
    badge(
      TS,
      1.284,
      0.64,
      0.0125,
      [
        [0.5, '#7d8a5a'],
        [1, '#20262e'],
      ],
      14,
      0.006,
    );
    // shoulder straps with their wide slide
    for (const s of [-1, 1]) {
      const TT = [
          [0.07, 1.449],
          [0.1, 1.436],
          [0.12, 1.4275],
          [0.145, 1.418],
          [0.17, 1.4035],
          [0.19, 1.383],
        ],
        top = (x) => {
          let i = 1;
          while (i < 5 && x > TT[i][0]) i++;
          return V(s * x, mix(TT[i - 1][1], TT[i][1], (x - TT[i - 1][0]) / (TT[i][0] - TT[i - 1][0])) - 0.001, -0.008);
        };
      b.rod(
        [0.074, 0.095, 0.12, 0.145, 0.172].map(top),
        0.0205,
        tint(L.topC, 0.97),
        (p) => two('chest', 'u' + (s > 0 ? 1 : 0), ss(0.13, 0.2, abs(p.x)) * 0.5),
        8,
        0.2,
        true,
      );
      b.rod(
        [0.118, 0.134, 0.15, 0.166].map((x) => top(x).add(V(0, 0.0012, 0))),
        0.0235,
        D,
        (p) => two('chest', 'u' + (s > 0 ? 1 : 0), ss(0.13, 0.2, abs(p.x)) * 0.5),
        10,
        0.26,
        true,
      );
      const p = top(0.086);
      b.ball(p.x, p.y + 0.004, p.z, 0.0055, '#e9eee9', 'chest', [1, 0.5, 1], 8, 5);
    }
    // the scarf: rolled over the collar, woggle, two tails, the triangle on the back
    const RED = '#d8202c',
      WH = '#f4f1ec',
      zf = (y) => tors(y, 0, 0).z,
      WY = 1.318;
    for (const s of [-1, 1]) {
      const path = [
        V(0, 1.462, -0.094),
        V(s * 0.05, 1.464, -0.082),
        V(s * 0.085, 1.458, -0.045),
        V(s * 0.096, 1.444, 0.0),
        V(s * 0.086, 1.42, 0.05),
        V(s * 0.064, 1.388, zf(1.388) + 0.016),
        V(s * 0.036, 1.352, zf(1.352) + 0.02),
        V(s * 0.01, WY, zf(WY) + 0.021),
      ];
      b.rod(path, [0.0205, 0.021, 0.0215, 0.0215, 0.021, 0.02, 0.0165, 0.011], RED, torsoW, 10, 0.72, true);
      for (const [q, up] of [
        [0.0165, 0.6],
        [-0.0165, 0.4],
      ])
        b.rod(
          path.map((p, i) => {
            const f = 1 - i / 14,
              o = V(p.x, 0, p.z).normalize();
            return p
              .clone()
              .addScaledVector(o, (up * 0.012 + 0.001) * f + (q < 0 ? 0.006 : 0))
              .add(V(0, q * 0.92 * f, 0));
          }),
          0.0038,
          WH,
          torsoW,
          5,
        );
      b.rod(
        path.slice(1).map((p, i) =>
          p
            .clone()
            .addScaledVector(V(p.x, 0.02, p.z).normalize(), 0.0145 * (1 - i / 14))
            .add(V(0, 0.003 - i * 0.001, 0)),
        ),
        0.002,
        '#a8141f',
        torsoW,
        4,
      );
    }
    {
      const z = zf(WY) + 0.024;
      b.tube(
        [
          [WY - 0.019, 0.013, 0.01, z],
          [WY - 0.018, 0.0195, 0.016, z],
          [WY, 0.021, 0.0175, z],
          [WY + 0.018, 0.0195, 0.016, z],
          [WY + 0.019, 0.013, 0.01, z],
        ].map((q) => [...q, 2.6]),
        '#4a2a19',
        'chest',
        { seg: 14 },
      );
      for (const y of [-0.011, 0.011])
        b.rod(
          Array.from({ length: 9 }, (_, i) => {
            const a = -1.5 + i * 0.375;
            return V(sin(a) * 0.0208, WY + y, z + cos(a) * 0.0175);
          }),
          0.0012,
          '#8a5a38',
          'chest',
          4,
        );
    }
    for (const s of [-1, 1]) {
      const end = s < 0 ? 1.04 : 1.065,
        N = 12,
        off = s < 0 ? 0.025 : 0.016,
        cx = (t) => s * (0.003 + 0.017 * t),
        hw = (t) => mix(0.01, 0.028, ss(0, 0.6, t)) * (t > 0.8 ? (1 - t) / 0.2 : 1) + 0.0001,
        P2 = (t, k, o = 0) => {
          const y = mix(WY - 0.016, end, t),
            x = cx(t) + k;
          return V(x, y, zf(y) - x * x * 1.6 + off + o + 0.004 * sin(t * 5 + k * 60) * t);
        },
        strip = (k0, k1, c, o) => {
          const K = new T.Color(c);
          b.grid(
            Array.from({ length: N + 1 }, (_, i) => {
              const t = i / N,
                h = hw(t),
                e = min(0.0095, h),
                at = (k) => (abs(k) === 1 ? k * h : sign(k) * (h - e));
              return [
                P2(t, k0 === k1 ? 0 : at(k0), o),
                P2(t, 0.5 * (at(k0) + at(k1)), o + (abs(k0) === 0.5 && abs(k1) === 0.5 ? 0.004 : 0)),
                P2(t, at(k1), o),
              ];
            }),
            () => K,
            hangW(0.3),
            false,
            (A) => V(0, A.y, 0),
            true,
          );
        };
      strip(-0.5, 0.5, RED, 0);
      strip(-1, -0.5, WH, 0.0004);
      strip(0.5, 1, WH, 0.0004);
    }
    {
      const N = 9,
        bk = (t, k, o = 0) => {
          const y = mix(1.448, 1.165, t),
            w = mix(0.135, 0.0, t) * (0.72 + 0.28 * ss(0, 0.25, t)),
            a = shape(y)[0],
            u = Math.asin(clamp((w * k) / (a + 0.02), -0.97, 0.97));
          const p = tors(y, PI - u, 0.0125 + o + 0.014 * ss(1.36, 1.41, y));
          return p;
        },
        G = (k0, k1, c, o, n) => {
          const K = new T.Color(c);
          b.grid(
            Array.from({ length: N + 1 }, (_, i) =>
              Array.from({ length: n + 1 }, (_, j) =>
                bk((i / N) * (abs(k0) + abs(k1) > 1.9 && k0 * k1 > 0 ? 1 : 0.955), mix(k0, k1, j / n), o + 0.0025 * sin(j * 1.9 + i)),
              ),
            ),
            () => K,
            torsoW,
            false,
            (A) => V(0, A.y, 0),
            true,
          );
        };
      G(-1, 1, RED, 0, 10);
      for (const s of [-1, 1])
        b.rod(
          Array.from({ length: N + 1 }, (_, i) => bk(i / N, s, 0.001)),
          0.0052,
          WH,
          torsoW,
          6,
          0.45,
          true,
        );
      badge(
        { at: (y, u, o) => tors(y, u, 0.0125 + o), W: torsoW, mid: (A) => V(0, A.y, 0) },
        1.245,
        PI,
        0.019,
        [
          [0.55, '#e9e4d4'],
          [0.88, '#2c5fa0'],
          [1, '#f1e08a'],
        ],
        18,
        0.005,
      );
    }
  }
  if (L.top === 'uniform') {
    for (const s of [-1, 1]) {
      patch(1.2, 1.28, s * 0.62 - 0.2, s * 0.62 + 0.2, 0.004, tint(L.topC, 0.93), 2, 2);
      b.box(s * 0.125, 1.425, -0.01, 0.075, 0.008, 0.045, '#1c2230', 'chest', new T.Euler(0, 0, -s * 0.42));
    }
    patch(1.275, 1.292, 0.45, 0.78, 0.007, '#c9a94b', 2, 1);
  }
  // a quilted vest over the shirt: stitched bands that puff out, stand-up collar, zip, hem and armhole tape, one plain label (no brand)
  if (L.vest) {
    const C1 = new T.Color(L.vest),
      C2 = new T.Color(tint(L.vest, 0.8)),
      DK = '#2a2c30',
      n = 44,
      m = 48,
      y0 = 0.93,
      y1 = 1.44,
      row = (y) => {
        const gap = 0.012 + 0.2 * ss(1.27, 1.425, y);
        return Array.from({ length: m + 1 }, (_, i) => {
          const u = mix(gap, 2 * PI - gap, i / m),
            q = Math.abs(sin(((y - y0) / 0.052) * PI)) ** 0.55,
            side = abs(sin(u)),
            o = 0.013 + 0.013 * q * (1 - 0.5 * ss(1.33, 1.42, y)) + 0.004 * side * ss(1.3, 1.2, y) + 0.016 * ss(1.38, 1.44, y),
            p = tors(max(y, 0.99), u, o);
          if (y < 0.99) p.y = y;
          return p;
        });
      };
    b.grid(
      Array.from({ length: n + 1 }, (_, i) => row(mix(y0, y1, i / n))),
      (a, i, p) => {
        const q = Math.abs(sin(((p.y - y0) / 0.052) * PI));
        return q < 0.3 ? C2 : C1;
      },
      torsoW,
      false,
      (A) => V(0, A.y, 0),
      true,
    );
    {
      const K = new T.Color(tint(L.vest, 0.8));
      b.grid(
        [0, 1, 2].map((k) =>
          Array.from({ length: m + 1 }, (_, i) => {
            const u = mix(0.012, 2 * PI - 0.012, i / m),
              p = tors(0.99, u, [0.013, 0.02, 0.013][k]);
            p.y = [0.915, 0.925, 0.937][k];
            return p;
          }),
        ),
        () => K,
        torsoW,
        false,
        (A) => V(0, A.y, 0),
        true,
      );
    }
    {
      const K = new T.Color(tint(L.vest, 0.94));
      b.grid(
        [1.405, 1.428, 1.452, 1.476, 1.478, 1.45].map((y, k) =>
          Array.from({ length: 29 }, (_, i) => {
            const u = mix(0.62, 2 * PI - 0.62, i / 28),
              w2 = [0.128, 0.113, 0.104, 0.1, 0.092, 0.092][k];
            return V(sin(u) * w2, y - 0.012 * max(0, cos(u)), -0.016 + cos(u) * w2 * 0.96);
          }),
        ),
        () => K,
        torsoW,
        false,
        (A) => V(0, A.y, 0),
        true,
      );
    }
    b.rod(
      [0.93, 1.0, 1.08, 1.16, 1.24, 1.3].map((y) => {
        const p = tors(max(y, 0.99), 0, 0.017);
        p.y = y;
        return p;
      }),
      0.0042,
      DK,
      torsoW,
      6,
    );
    for (const s2 of [-1, 1])
      b.rod([tors(1.3, s2 * 0.05, 0.018), tors(1.35, s2 * 0.11, 0.018), tors(1.405, s2 * 0.2, 0.016)], 0.0036, DK, torsoW, 6);
    b.grid(
      [1.262, 1.29].map((y) => [0.42, 0.5, 0.6].map((u) => tors(y, u, 0.031))),
      () => new T.Color('#3a4356'),
      torsoW,
      false,
      (A) => V(0, A.y, 0),
      true,
    );
    for (const s2 of [-1, 1]) b.rod([tors(1.09, s2 * 0.62, 0.028), tors(1.0, s2 * 0.82, 0.028)], 0.003, tint(L.vest, 0.5), torsoW, 6);
  }
  if (L.coat) {
    const K = new T.Color('#f2f2ef'),
      u0 = 0.42;
    b.grid(
      [0.55, 0.68, 0.8, 0.9, 1.0, 1.1, 1.2, 1.29, 1.34, 1.385, 1.415, 1.442].map((y) => {
        const [a, d, z] = shape(max(y, 0.8)),
          o = 0.012 + max(0, 0.85 - y) * 0.12;
        return Array.from({ length: 23 }, (_, i) => {
          const u = mix(u0, 2 * PI - u0, i / 22),
            e = 2 / 2.3;
          return V(sign(sin(u)) * abs(sin(u)) ** e * (a + o), y, z + sign(cos(u)) * abs(cos(u)) ** e * (d + o));
        });
      }),
      () => K,
      hangW(0.75),
      false,
      (A) => V(0, A.y, 0),
      true,
    );
    for (const s of [-1, 1])
      b.grid(
        [0, 1].map((k) => [1.24, 1.31, 1.38, 1.445].map((y, i) => tors(y, s * (k ? 0.45 + [0, 0.28, 0.4, 0.3][i] : 0.42), 0.017))),
        () => K,
        torsoW,
        false,
        (A) => V(0, A.y, 0),
        true,
      );
  }
  if (L.apron) {
    const K = new T.Color(L.apron);
    patch(0.8, 1.02, -1.25, 1.25, 0.014, L.apron, 10, 4, hangW(0.8));
    patch(1.02, 1.3, -0.62, 0.62, 0.011, L.apron, 6, 4);
    b.grid(
      [0.56, 0.68, 0.8].map((y) =>
        Array.from({ length: 11 }, (_, i) => {
          const p = tors(0.82, mix(-1.25, 1.25, i / 10), 0.02 + (0.8 - y) * 0.06);
          p.y = y;
          return p;
        }),
      ),
      () => K,
      hangW(0.95),
      false,
      (A) => V(0, A.y, -0.1),
      true,
    );
    for (const s of [-1, 1])
      b.rod(
        [tors(1.295, s * 0.55, 0.012), tors(1.4, s * 0.75, 0.008), V(s * 0.066, 1.455, -0.02), V(0, 1.462, -0.075)],
        0.005,
        tint(L.apron, 1.3),
        'chest',
        5,
        0.4,
        true,
      );
    patch(1.0, 1.02, -PI, PI, 0.013, tint(L.apron, 0.8), 18, 1);
  }

  // ---- arms and hands
  for (const j of [0, 1]) {
    const s = j ? 1 : -1,
      X = s * SHX * shW,
      W = armW(j),
      at = (d) => SHY - d,
      th = (f ? 0.88 : 1) * (1 + w * 0.28),
      A = [
        [-0.045, 0.012, 0.012],
        [-0.03, 0.036, 0.038],
        [0, 0.049, 0.052],
        [0.06, 0.046, 0.05],
        [0.14, 0.043, 0.045],
        [0.22, 0.038, 0.039],
        [A1, 0.037, 0.038],
        [A1 + 0.06, 0.038, 0.041],
        [A1 + 0.13, 0.034, 0.035],
        [A1 + 0.2, 0.026, 0.028],
        [A1 + A2, 0.021, 0.026],
        [A1 + A2 + 0.02, 0.018, 0.028],
      ];
    const rolled = !L.coat && (L.top === 'linen' || (L.top === 'shirt' && lo > 0.6)),
      S = rolled ? 0.33 : L.coat || long ? 0.505 : fine ? 0.215 : dress || L.top === 'blouse' ? 0.13 + lo * 0.05 : mix(0.17, 0.26, lo);
    b.tube(
      A.filter(([d]) => d > S - 0.05).map(([d, a, bb]) => [at(d), a * th, bb * th, d > A1 ? 0.003 : 0, 2, X]),
      sk,
      W,
      { seg: 12 },
    );
    {
      const g = 0.008 + lo * 0.016 + (L.top === 'hoodie' ? 0.008 : 0) + (L.coat ? 0.012 : 0),
        R = [
          [-0.043 - g * 0.3, 0.001, 0.001, -0.045],
          [-0.036 - g * 0.3, 0.036, 0.034, -0.034],
          [-0.018 - g * 0.1, 0.05, 0.051 + g * 0.4, -0.014],
        ];
      for (let i = 0; i <= 7; i++) {
        const d = mix(0.012, S, i / 7),
          q = max(
            1,
            A.findIndex((r) => r[0] > d),
          ),
          k = clamp((d - A[q - 1][0]) / (A[q][0] - A[q - 1][0]));
        R.push([d, mix(A[q - 1][1], A[q][1], k), mix(A[q - 1][2], A[q][2], k)]);
      }
      const cuff = ['hoodie', 'long', 'turtle'].includes(L.top),
        n = R.length - 1,
        rr = R.map(([d, a, bb, dx = 0], i) => {
          const gg = long || L.coat ? g * (cuff && i === n ? 0.35 : mix(0.45, 1, ss(3, 6, i))) : g * mix(0.3, 1.5, ss(3, n, i));
          return [at(d), i < 3 ? a : a * th + gg, i < 3 ? bb : bb * th + gg, i < 3 ? -0.006 : 0, 2, X + s * dx];
        }),
        e = rr[n],
        SA = (c, u, v) => V(c[0] + u, c[1] - 0.62 * ss(0.15, -0.03, SHY - c[1]) * (u * s + 0.02), c[2] + v);
      rr.push([e[0] + 0.004, e[1] - 0.007, e[2] - 0.007, 0, 2, X], [e[0] + 0.03, e[1] - 0.012, e[2] - 0.012, 0, 2, X]);
      b.tube(rr, L.coat ? '#f2f2ef' : L.topC, W, {
        seg: fine ? 20 : 14,
        axes: SA,
        fold: long ? 0.04 : 0.02 + lo * 0.02,
        k: 4,
        shade: (p) => 1 - 0.14 * ss(SHX * shW + 0.01, SHX * shW - 0.05, p.x * s) * ss(1.36, 1.3, p.y),
      });
      if (fine) {
        const RR = rr.slice(3, n + 1),
          SS = {
            W,
            mid: (A) => V(X, A.y, 0),
            at: (y, u, off) => {
              const i = clamp(
                  RR.findIndex((q) => q[0] <= y),
                  1,
                  RR.length - 1,
                ),
                A0 = RR[i - 1],
                B0 = RR[i],
                t = clamp((A0[0] - y) / (A0[0] - B0[0])),
                a = mix(A0[1], B0[1], t) + off + 0.001,
                d = mix(A0[2], B0[2], t) + off + 0.001;
              return SA([X, y, 0], s * sin(u) * a, cos(u) * d);
            },
          },
          lo2 = at(S),
          band = L.top === 'polo2';
        b.tube(
          [
            [lo2 - 0.0015, e[1] - 0.004, e[2] - 0.004],
            [lo2 - 0.001, e[1] + 0.0028, e[2] + 0.0028],
            [lo2 + (band ? 0.026 : 0.022), e[1] + 0.002, e[2] + 0.002],
            [lo2 + (band ? 0.0275 : 0.0225), e[1] - 0.004, e[2] - 0.004],
          ].map((q) => [...q, 0, 2, X]),
          tint(L.topC, band ? 0.9 : 0.98),
          W,
          { seg: band ? 40 : 20, shade: (p, a, i) => (band ? (i % 2 ? 0.8 : 1.15) : a === 3 || a === 0 ? 0.8 : 1) },
        );
        if (L.top === 'scout') {
          const u = PI / 2;
          pad(SS, at(0.068), at(0.05), u - 0.36, u + 0.36, 0.003, '#c8242f', { nu: 6, nv: 1, edge: 1 });
          pad(SS, at(0.0655), at(0.0595), u - 0.31, u + 0.31, 0.0042, '#f2f0ea', { nu: 6, nv: 1, edge: 1 });
          if (!j) {
            badge(
              SS,
              at(0.107),
              u + 0.27,
              0.0155,
              [
                [0.55, '#e8d64a'],
                [1, '#6f9a3a'],
              ],
              16,
              0.004,
            );
            badge(
              SS,
              at(0.107),
              u - 0.35,
              0.0155,
              [
                [0.5, '#f0d9a0'],
                [1, '#c8343a'],
              ],
              16,
              0.004,
            );
            badge(
              SS,
              at(0.147),
              u - 0.02,
              0.0155,
              [
                [0.55, '#a9c65a'],
                [1, '#3d7a4a'],
              ],
              16,
              0.004,
            );
          } else
            badge(
              SS,
              at(0.12),
              u,
              0.019,
              [
                [0.45, '#e9e2c8'],
                [0.85, '#2f6f8a'],
                [1, '#e2b84a'],
              ],
              6,
              0.004,
            );
        }
      }
    }
    // hand: palm faces the thigh, thumb forward
    const hc = L.gloves ?? sk,
      wy = at(A1 + A2),
      H = 'h' + j,
      hs = f ? 0.88 : 0.97;
    if (L.gloves)
      b.tube(
        [
          [wy + 0.03, 0.03, 0.034, 0, 2, X],
          [wy - 0.01, 0.027, 0.033, 0, 2, X],
        ],
        hc,
        W,
        { seg: 10 },
      );
    b.tube(
      [
        [0.012, 0.019, 0.026, 0],
        [-0.015, 0.017, 0.032, 0.002],
        [-0.05, 0.0155, 0.04, 0.003],
        [-0.08, 0.014, 0.041, 0.002],
        [-0.094, 0.011, 0.037, 0],
        [-0.1, 0.004, 0.02, 0],
      ].map(([y, a, d, z]) => [wy + y * hs, a * hs, d * hs, z, 2.5, X]),
      hc,
      W,
      { seg: 10 },
    );
    [
      [0.029, 0.066],
      [0.01, 0.075],
      [-0.009, 0.07],
      [-0.027, 0.054],
    ].forEach(([z, l]) =>
      b.rod(
        [
          V(X, wy - 0.08 * hs, z * hs),
          V(X - s * 0.001, wy - 0.1 * hs, z * hs),
          V(X - s * 0.005, wy - (0.092 + l * 0.42) * hs, z * hs * 1.03),
          V(X - s * 0.016, wy - (0.09 + l * 0.78) * hs, z * hs),
          V(X - s * 0.026, wy - (0.086 + l) * hs, z * hs * 0.96),
        ],
        [0.0105, 0.0105, 0.01, 0.009, 0.0065].map((q) => q * hs),
        hc,
        (p) => two(H, 'g' + j, ss(wy - 0.082 * hs, wy - 0.1 * hs, p.y)),
        6,
      ),
    );
    b.rod(
      [
        V(X - s * 0.002, wy - 0.02, 0.026),
        V(X - s * 0.012, wy - 0.05, 0.048),
        V(X - s * 0.018, wy - 0.078, 0.056),
        V(X - s * 0.021, wy - 0.1, 0.056),
      ],
      [0.012, 0.0125, 0.0105, 0.007],
      hc,
      H,
      6,
    );
    if (L.watch && j && S < 0.4)
      b.tube(
        [
          [0.032, 0.0255, 0.0305],
          [0.03, 0.028, 0.033],
          [0.013, 0.0265, 0.031],
          [0.011, 0.024, 0.03],
        ].map(([y, a, d]) => [wy + y, a * th, d * th, 0.001, 2, X]),
        '#1d1f22',
        'e1',
        { seg: 10 },
      );
  }

  // ---- hips, legs, feet
  const B = L.bottom,
    skirt = B === 'skirt' || B === 'maxi',
    bc = dress ? '#3a3c42' : L.bottomC,
    legL = dress ? 0.72 : skirt ? 0.74 : ({ shorts: 0.63, bermuda: 0.5, crop: 0.2 }[B] ?? 0.055),
    wide =
      { wide: 0.034, cargo: 0.02, straight: 0.012, slim: 0.002, slacks: 0.013, shorts: 0.026, bermuda: 0.022, crop: 0.012 }[
        dress ? 'none' : B
      ] ?? 0.004;
  b.tube(
    [
      [0.775, 0.02, 0.02, -0.01],
      ...[0.79, 0.83, 0.88, 0.94, 0.99, 1.03].map((y) => {
        const [a, d, z] = body(y);
        const e = B === 'slacks' ? 0.009 : 0.004;
        return [y, y < 0.8 ? a * 0.72 : a + e, y < 0.8 ? d * 0.6 : (d + e) * mix(0.78, 1, ss(0.82, 0.95, y)), z, 2.2];
      }),
    ],
    bc,
    hangW(0.35),
    { seg: 18 },
  );
  if (B === 'slacks') addSlacks(b, L, body, bc, hangW(0.35), tuck);
  if (skirt) {
    const h = B === 'maxi' ? 0.12 : 0.55,
      [a, d, z] = body(1.0);
    b.tube(
      [
        [h + 0.02, 0.19, 0.17, z],
        [h, B === 'maxi' ? 0.225 : 0.21, 0.2, z],
        [mix(h, 0.87, 0.35), 0.2, 0.178, z],
        [mix(h, 0.87, 0.7), 0.19, 0.155, z],
        [0.87, 0.172 * hipW, 0.128, z],
        [0.95, 0.162 * hipW, 0.117, z],
        [1.03, a + 0.006, d + 0.006, z],
      ].map((r) => [...r, 2.1]),
      bc,
      hangW(1),
      { seg: 24, fold: 0.03, k: 9 },
    );
  }
  for (const j of [0, 1]) {
    const s = j ? 1 : -1,
      X = s * 0.086 * hipW,
      W = legW(j),
      m = (f ? 0.98 : 1) * (1 + w * 0.25),
      Q = [
        [0.94, 0.056, 0.088, -0.01],
        [0.9, 0.076, 0.103, -0.012],
        [0.84, 0.084, 0.103, -0.012],
        [0.76, 0.081, 0.091, -0.006],
        [0.66, 0.072, 0.08, -0.002],
        [0.56, 0.06, 0.066, 0],
        [0.5, 0.053, 0.058, 0.002],
        [0.46, 0.05, 0.055, 0.002],
        [0.41, 0.049, 0.054, -0.004],
        [0.33, 0.05, 0.057, -0.013],
        [0.25, 0.043, 0.049, -0.012],
        [0.15, 0.031, 0.036, -0.006],
        [0.085, 0.029, 0.035, -0.004],
        [0.06, 0.03, 0.038, -0.002],
      ];
    if (legL > 0.1)
      b.tube(
        Q.filter((q) => q[0] < legL + 0.09).map(([y, a, d, z]) => [y, a * m, d * m, z, 2, X]),
        sk,
        W,
        { seg: 12 },
      );
    const R = [],
      rn = B === 'slacks' ? 18 : 11;
    for (let i = 0; i <= rn; i++) {
      const y = mix(0.945, legL, i / rn),
        [a, d, z] = pick3(Q, y, true),
        k = ss(0.9, 0.55, y),
        taper = B === 'cargo' && i === rn ? 0.012 : 0;
      let A = a * m + 0.006 + wide * k,
        D = d * m + 0.006 + wide * k;
      if (wide > 0.03 && y < 0.8) {
        A = max(A, 0.082);
        D = max(D, 0.088);
      } else if (wide > 0.011 && y < 0.5 && B !== 'crop') {
        A = max(A, 0.062);
        D = max(D, 0.068);
      }
      R.push([y, min(A, 0.094) - taper, D - taper, B === 'slim' ? z : z * mix(1, 0.4, k), 2.1, X]);
    }
    if (B === 'slacks') {
      for (const q of R) {
        const y = q[0];
        if (y < 0.24) {
          q[1] += 0.004 * sin((y - 0.055) * 42);
          q[2] += 0.007 * sin((y - 0.055) * 42) + 0.004;
          q[3] += 0.004;
        }
      }
    }
    const e = R.at(-1);
    R.push([e[0] + 0.004, e[1] - 0.008, e[2] - 0.008, e[3], 2.1, X], [e[0] + 0.035, e[1] - 0.012, e[2] - 0.012, e[3], 2.1, X]);
    b.tube(R, bc, W, {
      seg: B === 'slacks' ? 20 : 14,
      crease: B === 'slacks' ? 0.055 : 0,
      fold: B === 'slim' ? 0.008 : B === 'slacks' ? 0.01 : 0.022,
      k: 5,
      shade: (p) => 1 - 0.18 * ss(0.05, 0.015, abs(p.x)) * ss(0.8, 0.66, p.y),
    });
    if (B === 'cargo' && !dress) {
      b.box(X + s * (0.081 * m + 0.012), 0.63, 0, 0.022, 0.15, 0.115, tint(bc, 0.95), 't' + j);
      b.box(X + s * (0.081 * m + 0.015), 0.698, 0, 0.022, 0.035, 0.122, tint(bc, 0.85), 't' + j);
    }
    // feet: rings along z, flat below
    const F = 'f' + j,
      fs = f ? 0.92 : 1.02,
      foot = (R2, c, sh) =>
        b.tube(
          R2.map(([z, a, h, y0, n]) => [y0 + h, a * fs, h, z * fs, n, X]),
          c,
          F,
          { seg: 12, axes: ([x, y, z], u, v, a) => V(x + (v < 0 ? sign(u) * mix(a, abs(u), 0.25) : u), y + v, z), shade: sh },
        ),
      c = L.shoeC;
    const plate = (y0, y1, grow, col) => {
      const O = [
          [-0.066, 0.022],
          [-0.055, 0.033],
          [-0.02, 0.036],
          [0.04, 0.038],
          [0.1, 0.046],
          [0.145, 0.045],
          [0.175, 0.034],
          [0.19, 0.016],
        ],
        side =
          (g) =>
          ([z, a]) =>
            V(X + g * (a + grow) * fs, 0, (z + sign(z) * grow * 0.6) * fs),
        out = [...O.map(side(1)), ...O.slice().reverse().map(side(-1))],
        lev = (y, k) => out.map((p) => V(mix(X, p.x, k), y, mix(0.05, p.z, k))),
        K = new T.Color(col),
        o = () => V(X, (y0 + y1) / 2, 0.05),
        G = (A, B2) =>
          b.grid(
            [A, B2],
            () => K,
            () => F,
            true,
            o,
          );
      G(lev(y0, 1), lev(y1, 1));
      G(lev(y1, 1), lev(y1, 0.02));
      G(lev(y0, 1), lev(y0, 0.02));
    };
    if (L.shoe === 'slipper' || L.shoe === 'sandal') {
      foot(
        [
          [-0.058, 0.004, 0.012, 0.016, 2],
          [-0.052, 0.024, 0.024, 0.014, 2.2],
          [-0.02, 0.03, 0.036, 0.014, 2.2],
          [0.02, 0.031, 0.036, 0.014, 2.3],
          [0.07, 0.037, 0.022, 0.014, 2.4],
          [0.115, 0.042, 0.0135, 0.014, 2.5],
          [0.135, 0.041, 0.01, 0.014, 2.6],
          [0.142, 0.036, 0.007, 0.014, 2.4],
        ],
        sk,
      );
      [
        [-0.026, 0.158, 0.0115],
        [-0.008, 0.16, 0.0085],
        [0.007, 0.156, 0.008],
        [0.02, 0.15, 0.0075],
        [0.032, 0.141, 0.007],
      ].forEach(([x, z, r]) => b.rod([V(X + s * x * fs, 0.025, 0.125 * fs), V(X + s * x * fs, 0.024, z * fs)], r * fs, sk, F, 6));
      plate(0, 0.016, 0.004, L.age ? '#2f4a66' : c);
      if (L.shoe === 'slipper')
        for (const q of [-1, 1])
          b.rod(
            [V(X - s * 0.014, 0.036, 0.13 * fs), V(X + q * 0.022, 0.053, 0.09 * fs), V(X + q * 0.041 * fs, 0.022, 0.035 * fs)],
            [0.005, 0.007, 0.006],
            tint(c, 0.6),
            F,
            6,
          );
      else
        for (const z of [0.085, 0.03])
          b.rod(
            [-1, -0.6, 0, 0.6, 1].map((q) => V(X + q * 0.044 * fs, 0.018 + (z > 0.05 ? 0.036 : 0.062) * (1 - q * q) + 0.004, z * fs)),
            0.009,
            tint(c, 0.55),
            F,
            6,
          );
    } else {
      const dr = L.shoe !== 'sneaker';
      plate(0, dr ? 0.014 : 0.026, 0.003, dr ? '#0e0d0c' : '#f2efe8');
      foot(
        [
          [-0.066, 0.006, 0.02, 0.018, 2],
          [-0.06, 0.028, 0.037, 0.016, 2.3],
          [-0.035, 0.036, 0.044, 0.014, 2.4],
          [0.0, 0.038, 0.046, 0.014, 2.4],
          [0.04, 0.0385, 0.039, 0.014, 2.3],
          [0.08, 0.042, 0.029, 0.014, 2.3],
          [0.12, 0.045, 0.0225, 0.014, 2.3],
          [0.155, 0.041, 0.019, 0.014, 2.3],
          [0.178, 0.029, 0.015, 0.015, 2.1],
          [0.188, 0.008, 0.008, 0.018, 2],
        ],
        c,
        (p) => (!dr && p.z < -0.045 ? 0.82 : 1),
      );
      b.tube(
        [
          [0.09, 0.034, 0.041, -0.006, 2.2, X],
          [0.112, 0.036, 0.043, -0.007, 2.2, X],
          [0.11, 0.026, 0.032, -0.006, 2, X],
        ],
        L.sock ?? (dr ? '#1b1b1e' : tint(c, 0.8)),
        W,
        { seg: 10 },
      );
      if (L.sock)
        b.tube(
          [
            [0.09, 0.034, 0.041, -0.005],
            [0.16, 0.036, 0.042, -0.008],
            [0.24, 0.047, 0.054, -0.012],
            [0.3, 0.051, 0.058, -0.013],
            [0.302, 0.044, 0.05, -0.013],
          ].map((q) => [...q, 2, X]),
          L.sock,
          W,
          { seg: 12 },
        );
      if (L.shoe === 'laced') {
        b.rod(
          [-1, -0.5, 0, 0.5, 1].map((q) =>
            V(X + q * 0.0445 * fs, 0.024 + 0.034 * Math.sqrt(1 - q * q * 0.98), (0.118 - 0.01 * abs(q)) * fs),
          ),
          0.0016,
          '#2b2c30',
          F,
          5,
        );
      }
      if (L.sock && !dr)
        b.rod(
          [-1, -0.5, 0, 0.5, 1].map((q) =>
            V(X + q * 0.0455 * fs, 0.022 + 0.035 * Math.sqrt(1 - q * q * 0.98), (0.128 - 0.018 * abs(q)) * fs),
          ),
          0.0024,
          tint(c, 0.86),
          F,
          5,
        );
      if (!dr || L.shoe === 'laced')
        for (const [z, y] of [
          [0.05, 0.088],
          [0.068, 0.078],
          [0.086, 0.069],
        ])
          b.box(
            X,
            y,
            z * fs,
            0.04,
            0.005,
            0.007,
            L.shoe === 'laced' ? '#2e3035' : tint(c, c === '#2c2e33' ? 2.2 : 0.9),
            F,
            new T.Euler(0.5, 0, 0),
          );
    }
  }

  // ---- what they carry on the body
  if (L.lanyard) {
    const e = 0.008;
    for (const s of [-1, 1])
      b.rod(
        [
          V(s * 0.063, 1.455, -0.03),
          V(s * (collared ? 0.082 : 0.07), 1.445, 0.02),
          tors(1.4, s * 0.6, e + (collared ? 0.012 : 0)),
          tors(1.35, s * 0.43, e + (collared ? 0.011 : 0)),
          tors(1.28, s * 0.26, e + 0.003),
          tors(1.14, s * 0.03, e + 0.006),
        ],
        0.0065,
        L.lanC,
        'chest',
        5,
        0.35,
        true,
      );
    const z = tors(1.09, 0, e + 0.008).z,
      W = 'chest';
    b.box(0, 1.085, z, 0.058, 0.088, 0.004, '#f3f1ec', W);
    b.box(0, 1.117, z + 0.001, 0.058, 0.022, 0.004, L.lanC, W);
    b.box(-0.012, 1.083, z + 0.001, 0.022, 0.028, 0.004, '#b98f74', W);
    b.box(0.013, 1.075, z + 0.001, 0.018, 0.005, 0.004, '#777777', W);
  }
  const c = L.bagC ?? '#24272c',
    drum = (a, d, r, W = 'bag') => {
      b.rod([a, d], r, '#c9a878', W, 12);
      b.rod([a.clone().lerp(d, 0.96), a.clone().lerp(d, 1.03)], r * 1.07, '#24262a', W, 12);
    };
  if (L.bag === 'tote') {
    const x = 0.255 * mix(1, hipW, 0.5);
    b.tube(
      [
        [0.7, 0.004, 0.12, -0.03, 5, x],
        [0.702, 0.034, 0.158, -0.03, 5, x],
        [0.74, 0.044, 0.165, -0.03, 4, x],
        [0.9, 0.04, 0.17, -0.03, 4, x - 0.004],
        [1.03, 0.024, 0.17, -0.03, 4, x - 0.01],
        [1.045, 0.021, 0.168, -0.03, 4, x - 0.01],
        [1.03, 0.017, 0.16, -0.03, 4, x - 0.01],
        [0.95, 0.006, 0.1, -0.03, 4, x - 0.01],
      ],
      c,
      'bag',
      { seg: 16, fold: 0.03, k: 5, shade: (p, a) => (a > 5 ? 0.55 : 1) },
    );
    if (L.bagLogo) {
      b.box(x + 0.043, 0.88, -0.03, 0.004, 0.09, 0.11, L.bagLogo, 'bag', new T.Euler(0, 0, 0.03));
      b.box(x + 0.045, 0.81, -0.03, 0.004, 0.012, 0.13, L.bagLogo, 'bag');
    }
    for (const z of [0.045, -0.105])
      b.rod(
        [
          V(x - 0.012, 1.03, z),
          V(x - 0.03, 1.15, z * 1.25 + 0.02),
          V(x - 0.07, 1.28, z > 0 ? 0.108 : -0.118),
          V(0.15, 1.375, z > 0 ? 0.096 : -0.108),
          V(0.124, 1.425, z > 0 ? 0.06 : -0.068),
          V(0.116, 1.443, -0.008),
        ],
        0.012,
        c,
        'bag',
        5,
        0.35,
        true,
      );
    if (L.tube) {
      drum(V(x - 0.008, 0.78, -0.13), V(x + 0.022, 1.32, -0.165), 0.036);
      b.rod([V(x - 0.006, 0.8, 0.06), V(x + 0.01, 1.2, 0.075)], 0.017, '#f3f0e8', 'bag', 8);
    }
  } else if (L.bag === 'pack') {
    const z = -0.2 - belly * 0.3;
    b.tube(
      [
        [0.93, 0.05, 0.03, z],
        [0.935, 0.125, 0.07, z],
        [0.98, 0.145, 0.085, z],
        [1.12, 0.147, 0.088, z],
        [1.26, 0.14, 0.078, z + 0.004],
        [1.34, 0.118, 0.06, z + 0.012],
        [1.375, 0.075, 0.035, z + 0.018],
        [1.382, 0.01, 0.01, z + 0.018],
      ].map((r) => [...r, 3.2]),
      c,
      'bag',
      { seg: 18, shade: (p, a) => (a === 4 ? 0.8 : 1) },
    );
    b.tube(
      [
        [0.96, 0.02, 0.01, z - 0.075],
        [0.965, 0.1, 0.034, z - 0.07],
        [1.1, 0.102, 0.04, z - 0.07],
        [1.15, 0.09, 0.02, z - 0.068],
        [1.155, 0.02, 0.01, z - 0.068],
      ].map((r) => [...r, 3.2]),
      tint(c, 1.18),
      'bag',
      { seg: 14 },
    );
    for (const s of [-1, 1])
      b.rod(
        [
          V(s * 0.085, 1.36, z + 0.05),
          V(s * 0.102, 1.435, -0.05),
          V(s * 0.108, 1.43, 0.01),
          tors(1.36, s * 0.78, 0.011),
          tors(1.24, s * 0.95, 0.012),
          tors(1.12, s * 1.35, 0.01),
          V(s * 0.13, 1.02, z + 0.06),
        ],
        0.019,
        tint(c, 0.85),
        'bag',
        6,
        0.32,
        true,
      );
    if (L.n % 3 === 0)
      b.tube(
        [
          [0.97, 0.02, 0.02, z],
          [0.972, 0.034, 0.034, z],
          [1.12, 0.034, 0.034, z],
          [1.13, 0.02, 0.02, z],
          [1.16, 0.02, 0.02, z],
          [1.162, 0.002, 0.002, z],
        ].map((r) => [...r, 2, 0.17]),
        '#7fa7b3',
        'bag',
        { seg: 8 },
      );
    if (L.tube) drum(V(-0.1, 0.98, z - 0.02), V(0.12, 1.62, z - 0.02), 0.042);
  } else if (L.bag === 'sling') {
    const p = tors(0.99, -1.2, 0.045);
    b.tube(
      [
        [-0.07, 0.03, 0.03],
        [-0.068, 0.045, 0.095],
        [0.05, 0.045, 0.1],
        [0.072, 0.03, 0.08],
        [0.074, 0.004, 0.03],
      ].map(([y, a, d]) => [p.y + y, a, d, p.z, 3.5, p.x]),
      c,
      'bag',
      { seg: 14 },
    );
    b.rod(
      [
        V(p.x + 0.03, 1.05, p.z + 0.05),
        tors(1.15, -0.75, 0.01),
        tors(1.28, -0.02, 0.011),
        tors(1.37, 0.6, 0.011),
        V(0.095, 1.435, -0.005),
        tors(1.38, PI - 0.6, 0.011),
        tors(1.25, PI + 0.1, 0.011),
        tors(1.12, PI + 0.8, 0.011),
        V(p.x + 0.03, 1.05, p.z - 0.05),
      ],
      0.011,
      tint(c, 0.85),
      'bag',
      5,
      0.35,
      true,
    );
  }
  if (L.tube && L.bag !== 'tote' && L.bag !== 'pack') {
    drum(V(-0.17, 0.86, -0.165), V(0.17, 1.5, -0.165), 0.045);
    b.rod(
      [
        V(-0.15, 0.93, -0.12),
        tors(1.0, -1.2, 0.012),
        tors(1.2, -0.3, 0.012),
        tors(1.37, 0.62, 0.012),
        V(0.1, 1.44, -0.01),
        V(0.13, 1.42, -0.12),
      ],
      0.011,
      '#2a2c30',
      'bag',
      5,
      0.35,
      true,
    );
  }
}
/** Waistband, belt with buckle, loops, fly, pockets. */
function addSlacks(b, L, body, c, W, seen) {
  const at = (y, u, off) => {
      const [a, d, z] = body(y),
        e = 2 / 2.2,
        S = sin(u),
        Q = cos(u);
      return V(sign(S) * abs(S) ** e * (a + off), y, z + sign(Q) * abs(Q) ** e * (d + off));
    },
    ring = (y, o) => {
      const [a, d, z] = body(y);
      return [y, a + o, d + o, z, 2.2];
    },
    dk = tint(c, 0.62),
    line = (P, r = 0.0014) => b.rod(P, r, dk, W, 4);
  if (!seen) return;
  b.tube([ring(0.978, 0.008), ring(0.98, 0.012), ring(1.03, 0.012), ring(1.032, 0.005)], tint(c, 0.95), W, { seg: 28 });
  b.tube([ring(0.984, 0.011), ring(0.986, 0.0165), ring(1.022, 0.0165), ring(1.024, 0.011)], L.belt, W, { seg: 30 });
  for (const u of [0.55, -0.55, 1.45, -1.45, 2.5, -2.5, PI]) {
    const p = at(1.004, u, 0.018);
    b.box(p.x, p.y, p.z, 0.011, 0.052, 0.006, tint(c, 0.92), 'spine', new T.Euler(0, u, 0));
  }
  const f = at(1.004, 0, 0.018);
  b.metal = true;
  if (L.top === 'scout') {
    b.ball(f.x, f.y, f.z, 0.0285, '#c9ced3', 'spine', [1, 1, 0.24], 22, 8);
    b.rod(
      Array.from({ length: 19 }, (_, i) => V(f.x + sin((i / 9) * PI) * 0.0215, f.y + cos((i / 9) * PI) * 0.0215, f.z + 0.0052)),
      0.0016,
      '#8f959b',
      'spine',
      5,
    );
    b.ball(f.x, f.y, f.z + 0.005, 0.0105, '#b3b9bf', 'spine', [1, 1, 0.3], 12, 5);
  } else {
    for (const s of [-1, 1]) {
      b.box(f.x + s * 0.0215, f.y, f.z + 0.002, 0.004, 0.044, 0.004, '#c4c8cc', 'spine');
      b.box(f.x, f.y + s * 0.02, f.z + 0.002, 0.046, 0.004, 0.004, '#c4c8cc', 'spine');
    }
    b.box(f.x + 0.004, f.y, f.z + 0.004, 0.034, 0.0032, 0.003, '#d5d9dc', 'spine');
  }
  b.metal = false;
  if (L.top !== 'scout') {
    const p = at(1.004, 0.36, 0.0185);
    b.box(p.x, p.y, p.z, 0.009, 0.041, 0.005, tint(L.belt, 1.5), 'spine', new T.Euler(0, 0.36, 0));
  }
  line([0.975, 0.94, 0.9, 0.875].map((y, i) => at(y, i === 3 ? 0 : 0.09, 0.0105)));
  for (const s of [-1, 1]) {
    line(
      [
        [0.972, 0.98],
        [0.93, 1.12],
        [0.885, 1.3],
        [0.86, 1.42],
      ].map(([y, u]) => at(y, s * u, 0.0105)),
      0.0018,
    );
    line(
      [2.25, 2.45, 2.65, 2.82].map((u) => at(0.915, s * u, 0.0105)),
      0.0022,
    );
    const p = at(0.9, s * 2.54, 0.012);
    b.ball(p.x, p.y, p.z, 0.005, dk, W, [1, 1, 0.5], 7, 4);
    if (L.top === 'scout')
      line(
        [
          [2.22, 0.915],
          [2.25, 0.892],
          [2.54, 0.882],
          [2.83, 0.892],
          [2.85, 0.915],
        ].map(([u, y]) => at(y, s * u, 0.011)),
      );
  }
}
// ---------------------------------------------------------------- things in the hands. Phone and knife are always there, folded away
const HOLD = [0, 1.075, 0.41],
  HAND = SHY - A1 - A2 - 0.09,
  PROP = {
    model(b, L) {
      const [x, y, z] = HOLD,
        r = random(L.n + 9),
        B = (dx, dy, dz, w, h, d, c) => b.box(x + dx, y + dy + h / 2, z + dz, w, h, d, c, 'hold');
      B(0, 0.012, 0.05, 0.44, 0.012, 0.34, '#d9c9a6');
      let h = 0.024,
        w = 0.2;
      for (let i = 0; i < 5; i++) {
        const ox = (r() - 0.5) * 0.09,
          oz = 0.05 + (r() - 0.5) * 0.06;
        B(ox, h, oz, w, 0.006, 0.16, '#f2eee4');
        B(ox, h + 0.006, oz, w * 0.8, 0.034, 0.125, i % 2 ? '#cfd9da' : '#e4d8c0');
        h += 0.04;
        w *= mix(0.82, 1.08, r());
      }
      B(-0.16, 0.024, -0.05, 0.06, 0.05, 0.05, '#ece7da');
      B(0.16, 0.024, 0.15, 0.07, 0.03, 0.08, '#ece7da');
      for (const [tx, tz] of [
        [-0.17, 0.13],
        [0.18, -0.04],
        [-0.1, 0.18],
      ])
        b.ball(x + tx, y + 0.045, z + tz, 0.02, '#8a9a63', 'hold', [1, 1, 1], 6, 4);
    },
    box(b) {
      const [x, y, z] = HOLD;
      b.box(x, y + 0.13, z + 0.05, 0.4, 0.24, 0.3, '#b98f5e', 'hold');
      b.box(x, y + 0.251, z + 0.05, 0.05, 0.004, 0.302, '#d8c7a0', 'hold');
    },
    laptop(b) {
      const [x, y, z] = HOLD;
      b.box(x, y + 0.02, z, 0.33, 0.018, 0.23, '#9b9ea3', 'hold');
    },
    board(b) {
      const q = new T.Euler(0, 0, 0.05);
      b.box(-0.232, 1.04, 0.02, 0.012, 0.52, 0.8, '#f1eee6', 'spine', q);
      b.box(-0.24, 1.05, 0.05, 0.004, 0.4, 0.66, '#93a3a6', 'spine', q);
    },
    cup(b) {
      const y = HAND + 0.015,
        x = -SHX + 0.032;
      b.rod([V(x, y, -0.075), V(x, y, 0.055)], [0.028, 0.036], '#c98d57', 'h0', 10);
      b.rod([V(x, y, 0.055), V(x, y, 0.064)], 0.038, '#efece6', 'h0', 10);
      b.rod([V(x, y, 0.05), V(x + 0.012, y, 0.12)], 0.0045, '#2f7a5b', 'h0', 5);
    },
    bag(b) {
      const y = HAND,
        x = -SHX;
      b.tube(
        [
          [y - 0.31, 0.03, 0.04],
          [y - 0.3, 0.07, 0.09],
          [y - 0.2, 0.078, 0.1],
          [y - 0.12, 0.06, 0.085],
          [y - 0.02, 0.012, 0.03],
          [y, 0.01, 0.028],
        ].map((r) => [...r, 0, 2.4, x]),
        '#e9e6df',
        'h0',
        { seg: 10, fold: 0.08, k: 5 },
      );
      b.box(x - 0.071, y - 0.2, 0, 0.012, 0.07, 0.09, '#d9694a', 'h0');
    },
    racket(b) {
      const y = HAND,
        x = -SHX + 0.012;
      b.rod([V(x, y, -0.08), V(x, y, 0.1)], 0.013, '#23262b', 'h0', 6);
      b.rod([V(x, y, 0.1), V(x, y, 0.33)], 0.005, '#c0c5ca', 'h0', 5);
      b.rod(
        Array.from({ length: 17 }, (_, i) => V(x, y + sin((i / 8) * PI) * 0.095, 0.45 - cos((i / 8) * PI) * 0.12)),
        0.0055,
        '#c8443a',
        'h0',
        5,
      );
      for (let i = -3; i <= 3; i++) {
        const k = Math.sqrt(1 - (i / 4) ** 2);
        b.box(x, y + i * 0.024, 0.45, 0.0015, 0.0015, 0.22 * k, '#eeeeee', 'h0');
        b.box(x, y, 0.45 + i * 0.03, 0.0015, 0.17 * k, 0.0015, '#eeeeee', 'h0');
      }
    },
    ball(b) {
      b.ball(-0.29, 0.93, 0.06, 0.12, '#c8703a', 'chest', [1, 1, 1], 14, 10, (p) =>
        abs(p.x + 0.29) < 0.012 || abs(p.y - 0.93) < 0.012 ? 0.3 : 1,
      );
    },
    mop(b) {
      const [x, y, z] = HOLD;
      b.rod([V(x - 0.03, y + 0.42, z - 0.12), V(x + 0.05, 0.03, z + 0.33)], 0.012, '#3f7fa6', 'hold', 7);
      b.rod([V(x + 0.05, 0.09, z + 0.3), V(x + 0.055, 0.02, z + 0.35)], [0.03, 0.09], '#d8d4c8', 'hold', 9);
    },
  };
const CARRY = ['model', 'box', 'laptop', 'mop'];
function addProps(b, L) {
  const y = HAND + 0.005,
    x = -SHX + 0.024;
  b.box(x, y - 0.03, 0.005, 0.009, 0.15, 0.074, '#17181b', 'phone');
  b.box(x + 0.005, y - 0.03, 0.005, 0.001, 0.142, 0.068, '#8fb4cc', 'phone');
  b.rod([V(x, y, 0.06), V(x, y, -0.065)], 0.0085, '#d9a43a', 'knife', 6);
  b.box(x, y, -0.09, 0.002, 0.009, 0.05, '#c9ced2', 'knife');
  if (L.prop) PROP[L.prop]?.(b, L);
}

// ---------------------------------------------------------------- a person: skeleton, poses, steps
/** Another face for the player: skin, hair, glasses, build. {} gives Leme his own back. */
const LEME0 = { ...ROLE.leme };
ROLE.friend = LEME0;
/** How another player looks: { fit: outfit id, look: { face, own } } -> what person() takes. */
export const playerLook = ({ fit, look }) => ({ like: 'friend', ...(fit === 'own' ? look.own : WEAR[fit]), ...look.face });
const CACHE = new Map(),
  REST = {
    spine: [null, 0, SP, 0],
    chest: ['spine', 0, CH, 0],
    head: ['chest', 0, HY, -0.006],
    lids: ['head', 0, HY + HC + EY, HZ],
    mouth: ['head', 0, HY + HC - 0.07, HZ + 0.09],
    bag: ['chest', 0, 1.3, 0],
    hold: [null, ...HOLD],
  };
for (const j of [0, 1]) {
  const s = j ? 1 : -1;
  REST['u' + j] = ['chest', s * SHX, SHY, 0];
  REST['e' + j] = ['u' + j, s * SHX, SHY - A1, 0];
  REST['h' + j] = ['e' + j, s * SHX, SHY - A1 - A2, 0];
  REST['t' + j] = [null, s * 0.086, HIP, 0];
  REST['k' + j] = ['t' + j, s * 0.086, HIP - L1, 0];
  REST['f' + j] = ['k' + j, s * 0.086, HIP - L1 - L2, 0];
}
for (const j of [0, 1]) REST['g' + j] = ['h' + j, (j ? 1 : -1) * SHX, SHY - A1 - A2 - 0.086, 0];
REST.phone = REST.knife = ['h0', -SHX + 0.024, HAND, 0];
function dressed(style) {
  const key = typeof style === 'object' ? JSON.stringify(style) : String(style);
  let c = CACHE.get(key);
  if (!c) {
    const L = lookOf(style),
      build = (far) => {
        const b = new Body(far);
        addHead(b, L);
        addBody(b, L);
        addProps(b, L);
        return b.geo();
      };
    c = {
      L,
      geo: build(false),
      low: null,
      get far() {
        return (this.low ??= build(true));
      },
    };
  } else CACHE.delete(key);
  CACHE.set(key, c);
  if (CACHE.size > 60) CACHE.delete(CACHE.keys().next().value);
  return c;
}
const m1 = new T.Matrix4(),
  m2 = new T.Matrix4(),
  q1 = new T.Quaternion(),
  q2 = new T.Quaternion(),
  sh = V(0, 0, 0),
  dn = V(0, 0, 0),
  up = V(0, 0, 0),
  fo = V(0, 0, 0),
  pl = V(0, 0, 0),
  ax = V(0, 0, 0);
/** style: 'leme', 'prof', 'staff', 'uncle', 'auntie', 'guard', 'cleaner', 'cook' (a number behind it gives another one: 'uncle2'), a number for a passer-by,
 *  or { like: any of those, ...changes }: sex, skin, hair, hairC, top, topC, bottom, bottomC, shoe, glasses, bag, tube, lanyard, coat, apron, cap, w (weight 0 to 1), age, sit,
 *  prop: 'model' | 'box' | 'laptop' | 'board' | 'cup' | 'bag' | 'racket' | 'ball' | 'mop'.
 *  Properties: pose, sit, carry, lookAt (relative yaw of the head or null), talking. */
export function person(style) {
  const look = dressed(style),
    { L, geo } = look,
    g = new T.Group(),
    B = {},
    bones = BONES.map((n) => {
      const b = new T.Bone();
      b.name = n;
      return (B[n] = b);
    });
  for (const n of BONES) {
    const [par, x, y, z] = REST[n],
      q = par ? REST[par] : [0, 0, 0, 0];
    B[n].position.set(x - q[1], y - q[2], z - q[3]);
    (par ? B[par] : g).add(B[n]);
  }
  const mesh = new T.SkinnedMesh(geo, geo.groups.length ? [skin, metal] : skin);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.boundingSphere = new T.Sphere(V(0, 0.9, 0), 1.45);
  g.add(mesh);
  g.updateMatrixWorld(true);
  const sk = new T.Skeleton(bones);
  mesh.bind(sk, new T.Matrix4());
  // far away a lighter mesh of the same person
  const drop = () => {
    sk.dispose();
    geo.removeEventListener('dispose', drop);
    look.low?.removeEventListener('dispose', drop);
    geo.dispose();
    look.low?.dispose();
  };
  geo.addEventListener('dispose', drop);
  let farOn = false;
  mesh.onBeforeRender = (_r, _s, cam) => {
    const e = mesh.matrixWorld.elements,
      c = cam.matrixWorld.elements,
      d = hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]) * (cam.fov ? cam.fov / 55 : 1),
      far = d > (farOn ? 8.5 : 9.5);
    if (far !== farOn) {
      farOn = far;
      if (far && !look.far.hasEventListener('dispose', drop)) look.low.addEventListener('dispose', drop);
      mesh.geometry = far ? look.far : geo;
      mesh.material = mesh.geometry.groups.length
        ? [skin, metal]
        : skin; /* the far body has no metal parts: a list of materials without groups draws nothing at all */
    }
  };
  g.scale.setScalar(L.k);
  const K = L.k,
    moved = ['spine', 'chest', 'head', 'u0', 'e0', 'h0', 'u1', 'e1', 'h1', 't0', 'k0', 'f0', 't1', 'k1', 'f1'].map((n) => B[n]),
    old = moved.map((b) => ({ q: b.quaternion.clone(), p: b.position.clone() })),
    was = moved.map((b) => ({ q: b.quaternion.clone(), p: b.position.clone() }));
  let cyc = Math.random(),
    sv = 0,
    ph = 0,
    t = Math.random() * 60,
    key = null,
    fade = 1,
    tp = 0,
    land = 0,
    hy = 0,
    gaze = 0,
    gazeT = 0,
    blink = 1,
    hangTime = false,
    wasGo = false;
  const curl = [0.3, 0.3];
  const bend = [0, 0],
    shW = L.sex === 'f' ? 0.93 : 1.03,
    seed = (L.n * 0.37) % 6.28;
  B.u0.position.x *= shW;
  B.u1.position.x *= shW;
  const hangs = L.hands === 'strap' && !['tote', 'pack'].includes(L.bag) ? 'hang' : L.hands,
    zero = 1e-4;
  /** Wrist of arm j to x, y, z (outward x, metres of an average body). The elbow points to the pole. twist: 1 palm up, -1 palm down. */
  const reach = (j, x, y, z, twist = 0, wx = 0, px = 0.35, py = -1, pz = -0.35) => {
    const s = j ? 1 : -1;
    m2.compose(B.chest.position, B.chest.quaternion, B.chest.scale);
    m1.compose(B.spine.position, B.spine.quaternion, B.spine.scale).multiply(m2);
    sh.copy(B['u' + j].position).applyMatrix4(m1);
    dn.set(s * x, y, z).sub(sh);
    const d = clamp(dn.length(), 0.1, A1 + A2 - 0.003);
    dn.normalize();
    pl.set(s * px, py, pz)
      .addScaledVector(dn, -(s * px * dn.x + py * dn.y + pz * dn.z))
      .normalize();
    const c = clamp((A1 * A1 + d * d - A2 * A2) / (2 * A1 * d), -1, 1),
      u = up
        .copy(dn)
        .multiplyScalar(c)
        .addScaledVector(pl, Math.sqrt(1 - c * c));
    fo.copy(dn).multiplyScalar(d).addScaledVector(u, -A1).normalize();
    const be = Math.acos(clamp(fo.dot(u), -1, 1));
    fo.addScaledVector(u, -fo.dot(u)).normalize();
    u.negate();
    ax.crossVectors(u, fo);
    m2.makeBasis(ax, u, fo);
    q1.setFromRotationMatrix(m2);
    q2.setFromRotationMatrix(m1).invert();
    B['u' + j].quaternion.copy(q2.multiply(q1));
    B['e' + j].rotation.set(-be, s * twist * 0.75, 0);
    B['h' + j].rotation.set(wx, s * twist * 0.75, 0);
  };
  const swing = (j, ux, uz, ex, wx = 0) => {
    const s = j ? 1 : -1;
    B['u' + j].rotation.set(ux, 0, s * uz);
    B['e' + j].rotation.set(-ex, s * -0.25, 0);
    B['h' + j].rotation.set(wx, s * -0.1, s * -0.06);
  };
  let beat = 0;
  const leg = (j, tx, kx, world = 0, tz = 0, ty = 0) => {
    const s = j ? 1 : -1;
    B['t' + j].rotation.set(tx, s * ty, tz);
    B['k' + j].rotation.set(kx, 0, 0);
    B['f' + j].rotation.set(world - tx - kx, 0, 0);
    bend[j] = L1 * cos(tx) + L2 * cos(tx + kx) + max(0.075 * cos(world) - 0.055 * sin(world), 0.075 * cos(world) + 0.14 * sin(world));
  };
  /** Ankle of leg j at z before the hip and height y, for a hip at height hip; the sole tilts by world. */
  const step2 = (j, z, y, world, hip, tz) => {
    const h = hip - y,
      d = clamp(hypot(z, h), 0.2, L1 + L2 - 0.004),
      be = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)),
      kn = PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)),
      tx = Math.atan2(-z, h) - be;
    B['t' + j].rotation.set(tx, (j ? 1 : -1) * 0.06, tz);
    B['k' + j].rotation.set(kn, 0, 0);
    B['f' + j].rotation.set(world - tx - kn, 0, 0);
  };
  const trunk = (sx, cx, hx, cy = 0, sz = 0, hz = 0) => {
    B.spine.rotation.set(sx, 0, sz);
    B.chest.rotation.set(cx, cy, -sz * 0.8);
    B.head.rotation.set(hx, hy, hz);
  };
  let crawled = 0;
  const me = {
    g,
    bones: B,
    limp: null,
    rise: 0,
    getup: 0,
    flat: false,
    hold: B.hold,
    carry: false,
    pose: 'stand',
    lookAt: null,
    talking: false,
    look: L,
    _sit: false,
    get sit() {
      return this._sit || this.pose === 'sleep' || !!L.sit;
    },
    set sit(v) {
      this._sit = v;
    },
    /** For pictures: the walk at a share of its cycle (0 to 1). */
    setPhase(p, v) {
      cyc = p;
      this.step(1e-6, v);
    },
    /** v in m/s moves the feet; standing still she does what `pose` says. */
    step(dt, v = 0) {
      if (!(dt > 0)) return;
      if (!Number.isFinite(v)) v = 0;
      dt = min(dt, 0.1);
      t += dt;
      if (this.limp) {
        this.limp.step(dt);
        moved.forEach((b, i) => {
          was[i].q.copy(b.quaternion);
          was[i].p.copy(b.position);
        });
        key = 'limp';
        hangTime = wasGo = false;
        land = 0;
        fade = 1;
        for (const j of [0, 1]) B['g' + j].rotation.z = (j ? -1 : 1) * 0.35;
        B.bag.scale.setScalar(1);
        B.hold.scale.setScalar(zero);
        B.phone.scale.setScalar(zero);
        B.knife.scale.setScalar(zero);
        B.mouth.scale.set(0.88, 1, 1);
        B.lids.rotation.x = this.limp.t > 1 ? 0.98 : 0;
        return;
      }
      if (this.pose !== 'dance') {
        beat = 0;
        this.spin = 0;
      }
      const sit = this.sit && this.pose !== 'fall' && this.pose !== 'jump',
        air = this.pose === 'jump',
        act = ['wave', 'startled', 'fall', 'angry', 'laugh', 'highfive', 'backpat', 'push', 'punch', 'box', 'dance', 'jump'].includes(
          this.pose,
        ),
        go = v > 0.1 && !sit && !(this.flat && !act) && !['fall', 'startled', 'jump', 'dance'].includes(this.pose),
        pose = act
          ? this.pose
          : this.flat && !sit
            ? 'crawl'
            : go
              ? 'walk'
              : this.pose === 'walk' || (this.pose === 'stand' && sit)
                ? sit
                  ? 'sit'
                  : 'stand'
                : this.pose,
        now = pose + go + sit + (go && v > (sv > 2.4 && String(key).includes('J') ? 2.1 : 2.6) ? 'J' : ''),
        started = !wasGo;
      wasGo = go;
      const key0 = key === null;
      if (now !== key) {
        if (key !== null) {
          old.forEach((o, i) => {
            o.q.copy(was[i].q);
            o.p.copy(was[i].p);
          });
          fade = 0;
          if (hangTime && !air) land = 1;
        }
        key = now;
        tp = 0;
        hangTime = air;
      }
      fade = min(1, fade + dt / (this.rise || (pose === 'crawl' ? 0.35 : 0.2)));
      if (fade >= 1) this.rise = 0;
      tp += dt;
      land = max(0, land - dt / 0.28);
      const br = sin(t * 1.7 + seed),
        seat = 0.75 / K + 0.09,
        top = 1.03 / K,
        held = this.carry || CARRY.includes(L.prop);
      let y = null,
        x = 0,
        z = 0,
        hop = 0,
        mouth = 0,
        lids = 0;
      // where she looks: at lookAt, or about
      if ((gazeT -= dt) < 0) {
        gazeT = 1.5 + Math.random() * 3.5;
        gaze = Math.random() < 0.45 ? 0 : (Math.random() - 0.5) * 1.5;
      }
      const aim =
        this.lookAt !== null && this.lookAt !== undefined
          ? clamp(this.lookAt, -1.1, 1.1)
          : pose === 'walk'
            ? gaze * 0.35
            : pose === 'stand' || pose === 'sit'
              ? gaze
              : pose === 'talk'
                ? gaze * 0.3
                : 0;
      hy += (aim * 0.8 - hy) * min(1, dt * (this.lookAt == null ? 3.5 : 8));
      const turn = hy * 0.22;
      // legs
      if (this.getup > 0) this.getup = max(0, this.getup - dt);
      const duck = max(this.duck ?? 0, ss(0, 0.5, this.getup)),
        deep = this.deep ?? 0,
        dash = this.dash ?? 0,
        crouch = 0.62 * sin(PI * land) * (go ? 0.6 : 1) + (go ? 0 : duck * 1.02 + deep * 0.12);
      if (go) {
        sv = started ? v : sv + (v - sv) * min(1, dt * 9);
        const jog = ss(1.9, 2.8, sv),
          run = ss(4.1, 5.4, sv),
          G = (a, b2, c) => mix(mix(a, b2, jog), c, run),
          k = clamp(sv / 0.9, 0.25, 1);
        cyc = (cyc + dt * (G(0.5 + 0.45 * min(1.25, sv / 1.25), 1.35, 1.56) + dash * 0.3 + duck * 0.15)) % 1;
        ph = cyc * 2 * PI;
        // stance share, ankle before and behind the hip, lift in the swing, hip height, bounce, heel up at push-off
        const sta = G(0.61, 0.4, 0.33),
          fr = G(0.25, 0.25, 0.27) * k * (1 + dash * 0.4),
          bk = G(0.31, 0.37, 0.45) * k * (1 + dash * 0.3),
          lift = G(0.055, 0.2, 0.35) * mix(0.5, 1, k) * (1 + dash * 0.25),
          hip =
            HIP -
            duck * 0.36 -
            deep * 0.06 -
            dash * 0.05 -
            G(0.03, 0.062, 0.075) * mix(0.4, 1, k) -
            crouch * 0.17 +
            G(0.013, -0.02, -0.028) * cos(4 * PI * (cyc - sta / 2)),
          rise = G(0.055, 0.085, 0.11) * k,
          tip = G(0.5, 0.75, 0.95) * k,
          land2 = G(-0.26, -0.1, -0.04) * k;
        for (const j of [0, 1]) {
          const q = (cyc + (j ? 0 : 0.5)) % 1;
          let zz, yy, ww;
          if (q < sta) {
            const p = q / sta,
              up2 = ss(0.55, 1, p);
            zz = mix(fr, -bk, p);
            yy = 0.075 + rise * up2 + 0.012 * k * ss(0.18, 0, p) * (1 - jog);
            ww = land2 * ss(0.2, 0, p) + tip * up2;
          } else {
            const p = (q - sta) / (1 - sta),
              e = p - (sin(2 * PI * p) / (2 * PI)) * 0.75;
            zz = mix(-bk, fr, e) + 0.05 * run * sin(PI * p);
            yy =
              0.075 +
              rise * (1 - ss(0, 0.5, p)) +
              0.012 * k * (1 - jog) * ss(0.8, 1, p) +
              lift * sin(PI * p ** mix(0.8, 0.72, run)) ** 1.15;
            ww = mix(tip * (1 + 0.55 * jog * sin(PI * min(1, p * 1.6))), land2, ss(0.12, 0.95, p));
          }
          step2(j, zz + 0.1 * duck, yy, ww, hip, (j ? 1 : -1) * mix(-0.012, -0.03, jog));
        }
        y = hip;
        x = -0.012 * sin(ph) * (1 - run * 0.5);
        z = -0.1 * duck;
        this._j = jog;
        this._run = run;
      } else if (sit) {
        const v2 = L.n % 3;
        for (const j of [0, 1]) {
          const q = pose === 'sit' && v2 === 1 ? 0.22 : 0;
          leg(j, -1.42, 1.4 - q + (v2 === 2 && j ? 0.3 : 0), v2 === 2 && j ? 0.35 : 0, (j ? 1 : -1) * (L.sex === 'f' ? 0.03 : 0.12), 0.05);
        }
        y = seat;
      } else if (pose === 'dance' && danceOf(this.dance)) {
        const q = (this._q = danceOf(this.dance).move((beat += (dt * danceOf(this.dance).bpm) / 60)));
        this.spin = q.spin ?? 0;
        for (const j of [0, 1]) leg(j, ...q.legs[j]);
        x = q.x ?? 0;
        hop = q.hop ?? 0;
      } else if (air) {
        leg(0, -0.95, 1.35, 0.3);
        leg(1, -0.35, 1.05, 0.55);
        y = HIP;
      } else if (pose === 'crawl') {
        crawled += v * dt * 6;
        const q = crawl(crawled, ss(0.05, 0.5, v), t);
        q.legs.forEach((l, j) => {
          leg(j, 1.5, l.knee, 1.5 + l.knee + 0.6, (j ? 1 : -1) * l.out);
          B['t' + j].quaternion.multiply(q1.setFromAxisAngle(V(0, 1, 0), (j ? 1 : -1) * l.tw));
        });
        y = q.y;
        x = q.x;
      } else if ((pose === 'push' || pose === 'punch') && !go) {
        const q = (pose === 'push' ? push : punch)(tp);
        const s = q.stride / 0.55;
        z = 0.2 * s;
        y = HIP - 0.09 * s - 0.05 * q.knee;
        const w = 0.45 * s;
        step2(1, 0.33 * s, 0.075, 0, y, 0);
        step2(0, -0.2 * s, 0.075 * cos(w) + 0.14 * sin(w), w, y, 0);
      } else if (pose === 'box') {
        const q = box(this.box ?? {}, t);
        y = HIP - 0.05 - 0.13 * q.knee;
        x = 0.1 * q.side;
        step2(1, 0.17, 0.075, 0, y, 0.03);
        step2(0, -0.2, 0.1, 0.35, y, -0.05);
      } else if (pose === 'fall') {
        const k = ss(0, 0.36, tp);
        leg(0, mix(-0.5, -1.62, k), mix(0.9, 0.42, k), mix(0, -0.9, k), -0.16);
        leg(1, mix(-0.5, -1.75, k), mix(0.9, 0.75, k), mix(0, -0.7, k), 0.2);
        y = mix(HIP - 0.06, 0.115, k * k);
        z = -0.12 * k;
      } else {
        const slow = ss(-0.35, 0.35, sin(t * 0.33 + seed)) * 2 - 1,
          d = pose === 'dance' ? 0.045 * sin(t * 7) : pose === 'cut' || act ? 0.006 : 0.024 * slow;
        x = d;
        const beat = pose === 'dance' ? 0.16 + 0.16 * sin(t * 14) : pose === 'startled' ? 0.35 : pose === 'laugh' ? 0.1 : 0,
          tilt = pose === 'cut' ? -0.1 : 0;
        if (tilt) z = -0.085;
        if (pose === 'startled') {
          z = -0.2 * ss(0, 0.22, tp);
          hop = 0.09 * sin(PI * clamp(tp / 0.25));
        }
        for (const j of [0, 1]) {
          const s = j ? 1 : -1,
            free = pose === 'dance' ? max(0, s * -sin(t * 7)) * 0.5 : max(0, -s * slow) * (act ? 0 : 0.16),
            tap = pose === 'angry' && j ? -0.3 * max(0, sin(t * 9)) : 0;
          leg(
            j,
            tilt - crouch - beat - free * 0.55,
            2 * (crouch + beat) + free * 1.15 + 0.02,
            pose === 'dance' ? free * 0.5 : tap,
            -d / 0.85 + s * 0.035,
            0.12,
          );
        }
      }
      const dy = (y ?? max(bend[0], bend[1])) + hop - HIP;
      B.spine.position.set(x, SP + dy, z);
      B.t0.position.set(-0.086 + x, HIP + dy, z);
      B.t1.position.set(0.086 + x, HIP + dy, z);
      // trunk and arms
      const rest = () => {
        const h = hangs;
        if (h === 'strap') {
          swing(0, 0.03 + br * 0.015, 0.09, 0.26);
          strap(L.n % 2 && !L.prop);
        } else if (h === 'pocket') {
          swing(0, 0.02, 0.1, 0.2 + br * 0.02);
          reach(1, 0.225, 0.9 + dy, 0.045, -0.3, 0, 0.8, -0.3, -0.8);
        } else if (h === 'back') {
          reach(0, 0.03, 0.95 + dy, -0.2, 0.2, 0, 0.9, 0, -0.6);
          reach(1, 0.03, 0.92 + dy, -0.2, 0.2, 0, 0.9, 0, -0.6);
        } else for (const j of [0, 1]) swing(j, 0.03 + br * 0.015, 0.09, 0.26 + j * 0.07);
      };
      const strap = (two2) => {
        if (L.bag === 'tote') reach(1, 0.198, 1.25 + dy, 0.098, 0, -0.65, 0.3, -1, -0.2);
        else for (const q of two2 ? [0, 1] : [1]) reach(q, 0.172, 1.2 + dy, 0.115, 0, -0.6, 0.35, -1, -0.3);
      };
      const extras = () => {
        if (held) {
          for (const j of [0, 1])
            reach(
              j,
              L.prop === 'mop' ? 0.01 : 0.17,
              L.prop === 'mop' ? (j ? 1.27 : 1.0) + dy : HOLD[1] - 0.028 + dy,
              L.prop === 'mop' ? (j ? 0.33 : 0.4) : HOLD[2] - 0.09,
              L.prop === 'mop' ? 0 : 1,
              0,
            );
        } else if (L.prop === 'cup') reach(0, 0.17, 1.11 + dy, 0.27, 0.1);
        else if (L.prop === 'board') reach(0, 0.265, 0.88 + dy, 0.05, 0, 0.2, 1, 0, -0.5);
        else if (L.prop === 'ball') reach(0, 0.385, 0.99 + dy, 0.13, 0.1, 0, 0.9, 0, -0.8);
      };
      if (go) {
        const jog = this._j,
          run = this._run,
          k = clamp(sv / 0.9, 0.3, 1),
          c = cos(ph),
          fast = now.endsWith('J');
        trunk(
          mix(mix(0.025, 0.085, jog), 0.145, run) + dash * 0.2 + duck * 0.55 + deep * 0.4,
          0.02 + jog * 0.02 + dash * 0.05 + duck * 0.22 + deep * 0.12,
          -0.03 - jog * 0.05 - run * 0.05 - dash * 0.17 - duck * 0.62 - deep * 0.3,
          turn - c * mix(0.03, 0.075, jog),
          0,
          0,
        );
        B.spine.rotation.y = -c * mix(0.03, 0.05, jog);
        B.chest.rotation.y = c * mix(0.09, 0.15, jog);
        B.head.rotation.y = hy - c * mix(0.05, 0.09, jog);
        for (const j of [0, 1]) {
          const s = j ? 1 : -1,
            q = j ? c : -c,
            A = mix(mix(0.3 * k, 0.42, jog), 0.62, run) + dash * 0.28,
            m = mix(mix(0.02, 0.24, jog), 0.26, run);
          B['u' + j].rotation.set(m + q * A, -s * mix(0.05, 0.24, jog), s * mix(0.1, 0.13, jog));
          B['e' + j].rotation.set(-(mix(0.26, mix(1.72, 1.8, run), jog) - q * mix(0.14, 0.3, jog)), s * -0.2, 0);
          B['h' + j].rotation.set(-0.05 - jog * 0.05, s * -0.1, 0);
        }
        if (duck > 0.35)
          for (const j of [0, 1])
            reach(
              j,
              0.2,
              mix(0.74, 0.12, deep) + (j ? c : -c) * -0.04 * (1 - deep),
              mix(0.36, 0.5, deep) + (j ? c : -c) * mix(0.08, 0.16, deep),
              -0.6,
              0,
              0.9,
              -0.4,
              -0.5,
            );
        else if (hangs === 'strap' && !fast) strap();
        if (this.pose === 'phone' && !fast) {
          trunk(0.03, 0.05, 0.34, turn);
          reach(0, 0.05, 1.14 + dy, 0.27, 0.85);
        }
        extras();
      } else if (pose === 'stand') {
        trunk(
          0.005 + duck * 0.5 + deep * 0.5,
          0.01 + br * 0.008 + duck * 0.2 + deep * 0.12,
          0.02 + sin(t * 0.5 + seed) * 0.04 - duck * 0.55 - deep * 0.32,
          turn,
          x * -1.1,
          sin(t * 0.37) * 0.03,
        );
        if (duck > 0.35)
          for (const j of [0, 1]) reach(j, mix(0.17, 0.22, deep), mix(0.56, 0.1, deep), mix(0.42, 0.5, deep), -0.7, 0, 0.9, -0.3, -0.4);
        else rest();
        extras();
      } else if (pose === 'sit') {
        trunk(0.05, 0.05 + br * 0.008, 0.04, turn, 0, sin(t * 0.37) * 0.03);
        const u = L.n % 4;
        for (const j of [0, 1])
          reach(j, u ? 0.11 : 0.045, seat + 0.125 + (j && !u ? 0.03 : 0), u ? 0.3 : 0.23, u ? -0.9 : -0.5, 0.1, 0.8, -0.5, -0.5);
      } else if (pose === 'type') {
        trunk(0.09, 0.12 + br * 0.006, 0.14, turn);
        for (const j of [0, 1]) {
          const w = sin(t * 0.8 + seed) > -0.6 ? 1 : 0;
          reach(
            j,
            0.105 + 0.012 * sin(t * 2.1 + j),
            top + 0.048 + w * 0.006 * abs(sin(t * 13 + j * 2)),
            0.39,
            -0.95,
            0.1 + w * 0.09 * sin(t * 17 + j * 1.7),
          );
        }
      } else if (pose === 'cut') {
        const T2 = 0.76 / K,
          c = (t * 0.45 + seed) % 1,
          pull = c < 0.7 ? ss(0, 0.7, c) : 1 - ss(0.7, 1, c);
        trunk(0.42, 0.24, 0.32 + 0.05 * sin(t * 0.6), turn);
        reach(0, -0.02, T2 + 0.115 + (c > 0.7 ? 0.03 : 0), 0.5 - pull * 0.16, 0.1, 0.15, 0.8, -0.2, -0.6);
        reach(1, 0.1, T2 + 0.055, 0.46, -0.95, -0.2, 0.9, 0.1, -0.5);
      } else if (pose === 'phone') {
        trunk(0.02, 0.06 + br * 0.006, sit ? 0.4 : 0.36, turn, x * -1.1);
        reach(0, 0.05, 1.16 + dy, 0.27, 0.85, 0.02 * sin(t * 5));
        sit
          ? reach(1, 0.09, seat + 0.13, 0.26, -0.8, 0, 0.8, -0.5, -0.5)
          : L.n % 2
            ? reach(1, -0.04, 1.13 + dy, 0.27, 0.7)
            : swing(1, 0.02, 0.1, 0.2);
      } else if (pose === 'sleep') {
        trunk(0.74, 0.27, 0.42 + br * 0.01, 0, 0, L.n % 2 ? 0.35 : -0.35);
        B.chest.rotation.x += br * 0.012;
        reach(0, -0.1, top + 0.055, 0.5, -0.8, 0, 1, 0, 0.35);
        reach(1, -0.09, top + 0.06, 0.56, -0.8, 0, 1, 0, 0.35);
        lids = 1;
      } else if (pose === 'talk') {
        const e = 0.5 + 0.5 * sin(t * 0.7 + seed),
          n = 0.05 * sin(t * 2.6) * e;
        trunk(0.03, 0.03, 0.03 + n, turn + 0.05 * sin(t * 1.1), x * -1.1, 0.05 * sin(t * 0.9));
        for (const j of [0, 1])
          reach(
            j,
            0.17 + 0.05 * sin(t * 1.9 + j),
            1.07 + dy + 0.09 * e * max(0, sin(t * 2.7 + j * 1.3)),
            0.25 + 0.06 * sin(t * 2.3 + j * 2),
            0.65 + 0.3 * sin(t * 1.4 + j),
            0.12 * sin(t * 3.1 + j),
          );
        if (sin(t * 0.5 + seed) > -0.2) mouth = 0.8;
      } else if (pose === 'wave') {
        const s = sin(t * 11);
        trunk(0, -0.02, -0.04, turn, 0.03, 0.05);
        if (!sit) rest();
        else swing(1, -0.4, 0.1, 0.8);
        reach(0, 0.33 + 0.075 * s, 1.68 + dy, 0.13, -0.95, 0, 1, -0.6, 0.1);
        B.h0.rotation.z = s * 0.25;
        mouth = 0.35;
      } else if (pose === 'jump') {
        trunk(0.12, -0.02, -0.12, turn);
        for (const j of [0, 1]) reach(j, 0.36, 1.72, 0.12, -0.7, 0, 1, -0.4, 0.2);
        mouth = 0.7;
      } else if (pose === 'startled') {
        trunk(-0.14, -0.1, 0.08, turn);
        for (const j of [0, 1]) reach(j, 0.24, 1.4 + dy + 0.008 * sin(t * 30), 0.26 + z, -0.95, -0.25, 0.9, -1, 0);
        mouth = 1;
        lids = -0.5;
      } else if (pose === 'fall') {
        const k = ss(0, 0.36, tp);
        trunk(mix(0.2, -0.32, k), mix(0, 0.12, k), mix(-0.1, 0.22, k), turn);
        for (const j of [0, 1]) reach(j, 0.3, mix(0.95, 0.085, k), mix(0.1, -0.42, k), -0.8, mix(0, -0.9, k), 0.5, 0, -1);
        mouth = tp < 0.6 ? 1 : 0.2;
      } else if (pose === 'angry') {
        trunk(0.04, -0.03, 0.08, turn);
        B.head.rotation.y += 0.28 * sin(t * 8.5) * (sin(t * 1.6) > -0.3 ? 1 : 0.15);
        for (const j of [0, 1]) reach(j, 0.185 + L.w * 0.02, 1.0 + dy, 0.045, -0.3, 0.5, 1, 0, -0.55);
        lids = 0.25;
      } else if (pose === 'laugh') {
        const s = abs(sin(t * 9));
        trunk(0.1 + 0.05 * s, 0.1 + 0.06 * s, -0.2 - 0.08 * s, turn, 0, 0.06 * sin(t * 2));
        reach(0, -0.02, 1.08 + dy, 0.2, -0.4, 0, 0.8, -1, 0);
        reach(1, -0.02, sit ? seat + 0.2 : 1.02 + dy, 0.21, -0.4, 0, 0.8, -1, 0);
        mouth = 0.7 + 0.5 * s;
        lids = 0.6;
      } else if (pose === 'crawl') {
        const q = crawl(crawled, ss(0.05, 0.5, v), t);
        trunk(q.spine, q.chest, q.head, q.yaw, q.roll, 0);
        for (const j of [0, 1]) reach(j, q.hands[j][0], q.hands[j][1], q.hands[j][2], -0.9, -0.5, 1, 0.5, -0.3);
      } else if (pose === 'push' || pose === 'punch') {
        const q = (pose === 'push' ? push : punch)(tp);
        trunk(q.lean, q.lean * 0.4, 0.05 - q.lean * 0.6, q.turn);
        B.spine.rotation.y = q.turn * 0.4;
        for (const j of [0, 1])
          reach(
            j,
            q.hands[j][0],
            q.hands[j][1] + dy,
            q.hands[j][2] + z,
            pose === 'push' ? -0.9 : -1.2,
            pose === 'push' ? -0.5 : 0.35,
            0.8,
            -0.6,
            -0.4,
          );
        mouth = 0.7;
      } else if (pose === 'backpat') {
        const q = backpat(tp);
        trunk(q.lean, q.lean * 0.6, 0.14, q.turn);
        for (const j of [0, 1]) {
          const [ax, ay, az] = q.hands[j];
          reach(j, ax, ay + dy, az, -0.35, -0.8, 0.9, -0.7, -0.2);
        }
      } else if (pose === 'box') {
        const q = box(this.box ?? {}, t);
        trunk(q.lean, q.lean * 0.3, q.head - q.lean * 0.8, q.turn, q.side, 0);
        for (const j of [0, 1]) reach(j, q.hands[j][0], q.hands[j][1] + dy, q.hands[j][2] + z, -0.6, 0, 0.7, -0.9, -0.3);
      } else if (pose === 'highfive') {
        const k = ss(0, 0.18, tp);
        trunk(0.05, 0.02, -0.06, turn - 0.12);
        swing(1, 0.05, 0.1, 0.25);
        reach(0, 0.17, mix(1.3, 1.6, k) + dy, 0.33, -0.95, -0.1, 0.8, -1, 0);
        mouth = 0.4;
      } else if (pose === 'dance' && danceOf(this.dance)) {
        const q = this._q;
        trunk(...q.trunk);
        for (const j of [0, 1]) {
          const [ax, ay, az, tw = 0, wr = 0] = q.arms[j];
          reach(j, ax, ay + dy, az, tw, wr, 0.8, -0.8, -0.2);
        }
        mouth = q.mouth ?? 0.3;
      } else if (pose === 'dance') {
        const s = sin(t * 7),
          c = cos(t * 7);
        trunk(0.05, 0.05 + 0.04 * c * c, 0.06 * sin(t * 14), 0.18 * s, -x * 1.6, -x * 1.8);
        reach(0, 0.26, 1.28 + dy + 0.17 * s, 0.24, -0.6);
        reach(1, 0.26, 1.28 + dy - 0.17 * s, 0.24, -0.6);
        mouth = 0.3;
      } else {
        trunk(0, 0.01, 0.02, turn);
        rest();
      }
      // blend from the last pose, then face, bag, things in the hands
      const k = fade * fade * (3 - 2 * fade);
      const E = (a, b2) => (this.rise ? ss(a, b2, fade) : k),
        kA = E(0, 0.45),
        kL = E(0.3, 1),
        kP = E(0.4, 1);
      moved.forEach((b, i) => {
        if (k < 1) {
          const kq = [B.u0, B.u1, B.e0, B.e1, B.h0, B.h1].includes(b) ? kA : [B.t0, B.t1, B.k0, B.k1, B.f0, B.f1].includes(b) ? kL : k;
          b.quaternion.slerpQuaternions(old[i].q, q1.copy(b.quaternion), kq);
          b.position.lerpVectors(old[i].p, pl.copy(b.position), kP);
        }
        was[i].q.copy(b.quaternion);
        was[i].p.copy(b.position);
      });
      if (this.rise) {
        g.updateMatrixWorld(true);
        let up = 0;
        for (const n of ['k0', 'k1', 'f0', 'f1']) up = max(up, 0.075 - (sh.setFromMatrixPosition(B[n].matrixWorld).y - g.position.y) / K);
        for (const n of ['spine', 't0', 't1']) B[n].position.y += up;
      }
      if ((blink -= dt) < -0.13) blink = 1.5 + Math.random() * 4;
      const shut = blink < 0 ? 1 : lids;
      B.lids.rotation.x = shut * 0.98;
      if (this.talking) mouth = max(mouth, 1); // fingers: 0 flat, 1.4 a loose fist
      const cu =
        go && now.endsWith('J')
          ? [1.35, 1.35]
          : ({
              cut: [1.1, 0],
              phone: [0.8, 0.5],
              type: [0.3, 0.3],
              angry: [0.9, 0.9],
              dance: [1.3, 1.3],
              wave: [-0.12, 0.3],
              highfive: [-0.12, 0.3],
              startled: [-0.1, -0.1],
              jump: [0.1, 0.1],
              fall: [0, 0],
              sleep: [0.2, 0.2],
              talk: [0.2, 0.2],
            }[pose] ?? [0.35, 0.35]);
      if ((pose === 'stand' || pose === 'walk') && !now.endsWith('J')) {
        if (hangs === 'strap') {
          cu[1] = 1.45;
          if (L.bag === 'pack' && L.n % 2 && !L.prop && !go) cu[0] = 1.45;
        }
        if (['cup', 'bag', 'racket', 'mop'].includes(L.prop)) cu[0] = 1.3;
        if (L.prop === 'mop') cu[1] = 1.3;
        if (held && L.prop !== 'mop') cu[0] = cu[1] = 0.3;
      }
      if (pose === 'backpat') cu[0] = cu[1] = backpat(tp).curl;
      if (pose === 'box') cu[0] = cu[1] = 1.9;
      if (pose === 'push' || pose === 'punch') cu[0] = cu[1] = (pose === 'push' ? push : punch)(tp).curl;
      if (pose === 'crawl') cu[0] = cu[1] = 0.1;
      for (const j of [0, 1]) {
        curl[j] += (cu[j] - curl[j]) * (key0 ? 1 : min(1, dt * 12));
        B['g' + j].rotation.z = (j ? -1 : 1) * curl[j];
      }
      const speak = pose === 'talk' || this.talking ? abs(sin(t * 12) * 0.6 + sin(t * 7.3) * 0.5) : 1,
        open = mouth * min(1, speak);
      B.mouth.position.y = REST.mouth[2] - HY - 0.0078 * open;
      B.mouth.position.z = REST.mouth[3] + 0.006 - 0.003 * open;
      B.mouth.scale.set(1 - 0.12 * open, 1, 1);
      const away = sit || pose === 'cut' || pose === 'fall' || pose === 'crawl';
      B.bag.scale.setScalar(away ? zero : 1);
      B.bag.rotation.set(go ? sin(ph * 2) * 0.025 : 0, 0, go ? sin(ph) * 0.03 : 0);
      B.hold.position.set(HOLD[0] + x, HOLD[1] + dy, HOLD[2]);
      B.hold.scale.setScalar(CARRY.includes(L.prop) && (sit || (act && !go)) ? zero : 1);
      B.phone.scale.setScalar(this.pose === 'phone' ? 1 : zero);
      B.knife.scale.setScalar(pose === 'cut' ? 1 : zero);
    },
  };
  me.step(0, 0);
  key = null;
  return me;
}
export function cat(color, patch) {
  const b = new Build(),
    S = (r, c, x, y, z, s) => b.add(new T.SphereGeometry(r, 14, 10), c, x, y, z, 0, 0, 0, s);
  S(0.12, color, 0, 0.16, -0.05, [0.95, 1.1, 1.25]);
  S(0.095, color, 0, 0.26, 0.05, [0.85, 1.2, 0.8]);
  S(0.085, color, 0, 0.4, 0.09, [1.05, 0.92, 0.95]);
  S(0.05, '#f4efe6', 0, 0.375, 0.15, [0.9, 0.7, 0.7]);
  S(0.075, patch, 0.04, 0.24, -0.1, [1, 0.8, 1.2]);
  for (const s of [-1, 1]) {
    b.add(new T.ConeGeometry(0.034, 0.075, 4), patch, s * 0.05, 0.485, 0.08, 0.7);
    S(0.012, '#1c2a1e', s * 0.034, 0.41, 0.166);
    b.add(new T.CapsuleGeometry(0.027, 0.13, 4, 8), '#f4efe6', s * 0.045, 0.1, 0.1);
  }
  S(0.009, '#d98880', 0, 0.39, 0.188);
  let a = V(0, 0.08, -0.17);
  for (let i = 1; i < 8; i++) {
    const t = i / 7,
      n = V(Math.sin(t * 2.6) * 0.2, 0.05 + t * 0.03, -0.17 - Math.sin(t * 1.9) * 0.07);
    b.bar(i > 5 ? patch : color, a, n, 0.024, 7);
    a = n;
  }
  return b.mesh(skin);
}
export const CARD = ['#f1ede3', '#d8bf95', '#e6e1d5', '#c79f6b'];
/** floors: [{x, z, w, d}], in desk units of a 4 x 4 base. */
export function paperModel(floors, s = 1) {
  const b = new Build(),
    H = 0.44;
  b.box('#c9b48c', 0, -0.1, 0, 6.4, 0.1, 6.4);
  for (const [x, z, w, d, h] of [
    [-2.6, 2.4, 0.8, 1.2, 0.5],
    [2.6, -2.3, 1, 1, 0.7],
    [2.5, 2.5, 1, 0.8, 0.35],
    [-2.5, -2.4, 1.1, 0.9, 0.9],
  ])
    b.box('#d9d4c6', x, 0, z, w, h, d);
  floors.forEach((f, i) => {
    b.box(CARD[i % 4], f.x, i * H, f.z, f.w, 0.1, f.d);
    b.box(i % 2 ? '#a9c3c6' : '#9db8bd', f.x, i * H + 0.1, f.z, f.w * 0.86, H - 0.1, f.d * 0.86);
    for (const [p, q] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      b.box('#b98a58', f.x + p * f.w * 0.46, i * H + 0.1, f.z + q * f.d * 0.46, 0.07, H - 0.1, 0.07);
  });
  const m = b.mesh(skin);
  m.scale.setScalar(s);
  const g = new T.Group();
  g.add(m);
  return g;
}
