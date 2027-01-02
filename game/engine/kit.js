// Shared tools: the geometry builder, painted materials, signs, canvas textures. One line per helper in docs/KIT.md.
import * as T from './three.module.min.js';
export const U = {
  sun: { value: new T.Vector3(0.4, 0.8, 0.3) },
  day: { value: 1 },
  dusk: { value: 0 },
  time: { value: 0 },
  wet: { value: 0 },
  surf: { value: null },
  inside: { value: 0 },
  folk: { value: 0 },
}; // folk: how much people glow in their own colour, as rooms do at night (gfx.js sets it)
{
  const t = new T.DataArrayTexture(new Uint8Array(64).fill(128), 1, 1, 16);
  t.needsUpdate = true;
  U.surf.value = t;
} // grey until gfx_surf.js has drawn the real ones
let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const R = (a, b) => a + rnd() * (b - a),
  M = new T.Matrix4(),
  Q = new T.Quaternion(),
  V = (x, y, z) => new T.Vector3(x, y, z);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const PI = Math.PI;

// ---- how good it may look. Known before any module builds. ?tier=high|medium|low overrides
const QS = new URLSearchParams(globalThis.location?.search ?? '');
function weakGpu() {
  try {
    const g = document.createElement('canvas').getContext('webgl2');
    if (!g) return 'low';
    const e = g.getExtension('WEBGL_debug_renderer_info'),
      n = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : '';
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|basic render|software/i.test(n)
      ? 'potato' /* no graphics card at all: every pixel is worked out by the processor */
      : /intel(?!.*(arc|iris))|mali|adreno|powervr/i.test(n)
        ? 'medium'
        : 'high';
  } catch {
    return 'medium';
  }
}
export const TOUCH = !!globalThis.matchMedia?.('(pointer: coarse)').matches;
const WISH = (() => {
    try {
      return JSON.parse(localStorage.getItem('leme-settings'))?.gfx;
    } catch {
      return null;
    }
  })(),
  OK = (t) => ['high', 'medium', 'low'].includes(t);
/** 'high' | 'medium' (same shapes, no post effects) | 'low' (phones). From ?tier=, else the player's choice in the menu, else the machine. */
const PICK =
  QS.get('tier') === 'potato' || (!OK(QS.get('tier')) && WISH === 'potato')
    ? 'potato'
    : OK(QS.get('tier'))
      ? QS.get('tier')
      : TOUCH
        ? WISH === 'high'
          ? 'medium'
          : 'low'
        : OK(WISH)
          ? WISH
          : (globalThis.navigator?.hardwareConcurrency || 8) < 5
            ? 'low'
            : globalThis.document
              ? weakGpu()
              : 'high';
export const TIER = PICK === 'potato' ? 'low' : PICK;
/** The plainest picture there is, for machines that can hardly draw: everything of 'low', and on top simple light on every surface (no gloss), two lamps, no shadow map, no smoothed edges, fewer pixels. ?tier=potato, or "Lowest" in the menu, or no graphics card. */
export const POTATO = PICK === 'potato';
/** The player asked for the plainest picture: one pixel per point. */
export const SAVE = WISH === 'low' || POTATO;
export const LOW = TIER === 'low';
/** main.js sets k below 1 for modules that are only seen from far away (city, facades). */
export const detail = { k: 1 };
/** Segments for something round of radius r (metres). `asked` is kept on phones; 3 and 4 are always kept (prisms), so is any negative number (made positive). */
export const seg = (asked, r) =>
  asked < 0
    ? -asked
    : LOW || asked < 5
      ? asked
      : Math.max(asked, Math.round(clamp(64 * Math.pow(Math.max(r, 1e-4), 0.28) * detail.k, 8, 64) / 2) * 2);

// ---- what a surface is made of: names for Build.surface() and painted({ surface })
export const SURFACES = [
  'auto',
  'plaster',
  'concrete',
  'terrazzo',
  'plywood',
  'timber',
  'brushed',
  'metal',
  'fabric',
  'plastic',
  'glass',
  'tiles',
  'paper',
  'asphalt',
  'grass',
  'carpet',
];
const SID = Object.fromEntries(SURFACES.map((n, i) => [n, i])),
  HSL = new Map();
function guess(color, big, thin) {
  let h = HSL.get(color);
  if (!h) HSL.set(color, (h = new T.Color(color).getHSL({}, T.SRGBColorSpace)));
  const { h: a, s, l } = h;
  if (a > 0.055 && a < 0.135 && s > 0.22 && s < 0.78 && l > 0.26 && l < 0.86) return l > 0.64 ? 4 : 5;
  if (s < 0.15) return thin && l > 0.3 && l < 0.85 ? 6 : l < 0.2 ? 9 : l < 0.78 ? (big > 1 ? 2 : 7) : big > 0.7 ? 1 : 9;
  return big > 1 ? 1 : thin ? 7 : 9;
}

// every change of a three.js geometry goes through applyMatrix4: remembering it lets Build redraw the same shape rounder
{
  const P = T.BufferGeometry.prototype,
    was = P.applyMatrix4;
  if (!P.lemeKeeps) {
    P.lemeKeeps = true;
    P.applyMatrix4 = function (m) {
      this.lemeM = (this.lemeM ?? new T.Matrix4()).premultiply(m);
      const o = was.call(this, m);
      this.lemeV = this.attributes.position?.version;
      return o;
    };
  }
}
const REF = new Map(),
  same = (g) => {
    if (g.attributes.position.version !== (g.lemeV ?? 0)) return false;
    const k = g.type + JSON.stringify(g.parameters);
    let r = REF.get(k);
    if (!r) {
      const q = new T[g.type](...Object.values(g.parameters)).attributes.position;
      r = [
        q.count,
        ...[0, 0.31, 0.62, 1].flatMap((f) => {
          const i = Math.floor(f * (q.count - 1));
          return [i, q.getX(i), q.getY(i), q.getZ(i)];
        }),
      ];
      REF.set(k, r);
    }
    const p = g.attributes.position;
    if (p.count !== r[0]) return false;
    const v = new T.Vector3();
    for (let i = 1; i < r.length; i += 4) {
      v.set(r[i + 1], r[i + 2], r[i + 3]);
      if (g.lemeM) v.applyMatrix4(g.lemeM);
      if (Math.abs(v.x - p.getX(r[i])) + Math.abs(v.y - p.getY(r[i])) + Math.abs(v.z - p.getZ(r[i])) > 1e-3) return false;
    }
    return true;
  };

// box with a bevel: 24 corners, faces pulled in, smooth normals. Index lists are made once and turned to face outwards
const BV = [],
  BI = [],
  BP = [];
{
  const id = (s, a) => ((s[0] > 0) + (s[1] > 0) * 2 + (s[2] > 0) * 4) * 3 + a,
    S = [-1, 1];
  for (const z of S)
    for (const y of S)
      for (const x of S)
        for (let a = 0; a < 3; a++) {
          const s = [x, y, z];
          BV.push([...s, a]);
        }
  const at = (i) => {
      const [x, y, z, a] = BV[i],
        f = (v, k) => v * (k === a ? 1 : 0.8);
      return V(f(x, 0), f(y, 1), f(z, 2));
    },
    tri = (L, a, b, c) => {
      const A = at(a),
        n = at(b).sub(A).cross(at(c).sub(A));
      L.push(...(n.dot(A) > 0 ? [a, b, c] : [a, c, b]));
    };
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3,
      c = (a + 2) % 3,
      p = (sa, sb, sc, ax) => {
        const s = [];
        s[a] = sa;
        s[b] = sb;
        s[c] = sc;
        return id(s, ax);
      };
    for (const s of S) {
      const q = [p(s, -1, -1, a), p(s, 1, -1, a), p(s, 1, 1, a), p(s, -1, 1, a)];
      tri(BI, q[0], q[1], q[2]);
      tri(BI, q[0], q[2], q[3]);
    }
    for (const s of S)
      for (const t of S) {
        const q = [p(s, t, -1, a), p(s, t, 1, a), p(s, t, 1, b), p(s, t, -1, b)];
        tri(BP, q[0], q[1], q[2]);
        tri(BP, q[0], q[2], q[3]);
      }
  }
  for (const x of S) for (const y of S) for (const z of S) tri(BP, id([x, y, z], 0), id([x, y, z], 1), id([x, y, z], 2));
}

let shift = 1; // every piece takes its own part of the pattern
const CC = new Map(),
  colour = (c) => {
    if (typeof c !== 'string') return new T.Color(c);
    let q = CC.get(c);
    if (!q) CC.set(c, (q = new T.Color(c)));
    return q;
  };
const MM = new T.Matrix4(),
  NN = new T.Matrix3(),
  EU = new T.Euler(),
  P0 = new T.Vector3(),
  S0 = new T.Vector3();

// ---- one big builder: many shapes, one draw call
/** Shapes are kept as points + triangles. b.p, b.n, b.c (plain lists, three points per triangle) still work: the first use of one of them unrolls everything. */
export class Build {
  constructor() {
    this.uv = [];
    this.vb = new Float32Array(1536);
    this.vn = 0;
    this.ib = new Uint32Array(1024);
    this.in = 0;
    this.soup = null;
    this.kind = 0;
  }
  get p() {
    return this.unroll().p;
  }
  set p(v) {
    this.unroll().p = v;
  }
  get n() {
    return this.unroll().n;
  }
  set n(v) {
    this.unroll().n = v;
  }
  get c() {
    return this.unroll().c;
  }
  set c(v) {
    this.unroll().c = v;
  }
  /** The numbers are in a geometry now: the builder lets go of its own copy after a while, unless other builders copy from it. */
  spent() {
    if (this.gone)
      console.error('kit: a builder that was already let go is used again ' + new Error().stack.split('\n').slice(2, 6).join(' '));
    if (this.lent || this.going) return;
    this.going = true;
    const turn = Build.turn; /* slow phones build for longer than 12 s: never let go while the module that made it is still at work */
    const free = () => {
      if (Build.busy && Build.turn === turn) {
        setTimeout(free, 3000);
        return;
      }
      this.going = false;
      if (this.lent) return;
      this.gone = true;
      this.soup = null;
      this.vb = new Float32Array(0);
      this.ib = new Uint32Array(0);
      this.vn = this.in = 0;
    };
    setTimeout(free, 12000);
  }
  unroll() {
    if (this.soup) return this.soup;
    const s = (this.soup = { p: [], n: [], c: [], s: [] });
    this.flush();
    return s;
  }
  /** Moves what was drawn since the last call from the point store into the plain lists. */
  flush() {
    const s = this.soup,
      v = this.vb,
      m = s.p.length;
    for (let i = s.s.length; i < m; i++) s.s.push(0);
    s.s.length = m;
    for (let i = 0; i < this.in; i++) {
      const o = this.ib[i] * 12;
      s.p.push(v[o], v[o + 1], v[o + 2]);
      s.n.push(v[o + 3], v[o + 4], v[o + 5]);
      s.c.push(v[o + 6], v[o + 7], v[o + 8]);
      s.s.push(v[o + 9], v[o + 10], v[o + 11]);
    }
    this.vn = this.in = 0;
  }
  /** From here on everything is made of this: one of SURFACES, or nothing to let the colour decide. */
  surface(name = 'auto') {
    this.kind = SID[name] ?? 0;
    if (this.kind) this.wasNamed = true;
    return this;
  }
  room(v, i) {
    if ((this.vn + v) * 12 > this.vb.length) {
      const a = new Float32Array(Math.max(this.vb.length * 2, (this.vn + v) * 12));
      a.set(this.vb);
      this.vb = a;
    }
    if (this.in + i > this.ib.length) {
      const a = new Uint32Array(Math.max(this.ib.length * 2, this.in + i));
      a.set(this.ib);
      this.ib = a;
    }
  }
  /** Place for the shapes that follow: matrix, colour, surface. */
  begin(color, m, kind) {
    const e = m.elements,
      n = NN.getNormalMatrix(m).elements,
      c = colour(color);
    this.e = Array.from(e);
    this.f = Array.from(n);
    this.cr = c.r;
    this.cg = c.g;
    this.cb = c.b;
    this.sk = this.kind || kind;
    shift = (shift * 16807) % 2147483647;
    this.su = (shift % 997) / 131;
    this.sv = (shift % 883) / 127;
    this.flip = m.determinant() < 0;
    this.v0 = this.vn;
  }
  /** One point: place, normal, pattern place in metres. All before the matrix. */
  put(x, y, z, a, b, c, u, v) {
    const e = this.e,
      f = this.f,
      o = this.vn++ * 12,
      q = this.vb;
    q[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
    q[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    q[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    const i = f[0] * a + f[3] * b + f[6] * c,
      j = f[1] * a + f[4] * b + f[7] * c,
      k = f[2] * a + f[5] * b + f[8] * c,
      z2 = i * i + j * j + k * k,
      l = z2 > 0 ? 1 / Math.sqrt(z2) : 0;
    q[o + 3] = i * l;
    q[o + 4] = z2 > 0 ? j * l : 1;
    q[o + 5] = k * l;
    q[o + 6] = this.cr;
    q[o + 7] = this.cg;
    q[o + 8] = this.cb;
    q[o + 9] = u + this.su;
    q[o + 10] = v + this.sv;
    q[o + 11] = this.sk;
  }
  tri3(a, b, c) {
    const o = this.v0;
    this.ib[this.in++] = o + a;
    this.ib[this.in++] = o + (this.flip ? c : b);
    this.ib[this.in++] = o + (this.flip ? b : c);
  }
  end() {
    if (this.soup) this.flush();
    return this;
  }
  static at(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) {
    return MM.compose(P0.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz, 'YXZ')), typeof s === 'number' ? S0.setScalar(s) : S0.set(...s));
  }

  /** Any three.js geometry. Round ones are redrawn with more segments on desktop. */
  add(geo, color, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    const m = Build.at(x, y, z, ry, rx, rz, s),
      q = geo.parameters,
      t = geo.type;
    if (q && /^(Box|Cylinder|Cone|Sphere|Torus|Capsule|Circle)Geometry$/.test(t) && same(geo)) {
      if (geo.lemeM) m.multiply(geo.lemeM);
      const e = m.elements,
        big = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
      if (t === 'BoxGeometry') {
        if (q.widthSegments + q.heightSegments + q.depthSegments === 3 && q.width > 0 && q.height > 0 && q.depth > 0)
          return this.cube(
            color,
            m,
            q.width,
            q.height,
            q.depth,
            Math.min(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])),
          );
      } else if (t === 'CylinderGeometry' || t === 'ConeGeometry') {
        const R0 = q.radiusBottom ?? q.radius,
          R1 = q.radiusTop ?? 0;
        return this.drum(
          color,
          m,
          R0,
          R1,
          q.height,
          q.thetaLength > 6.28
            ? seg(q.radialSegments, Math.max(R0, R1) * big)
            : Math.ceil((seg(Math.max(q.radialSegments, 5), Math.max(R0, R1) * big) * q.thetaLength) / 6.28318),
          q.openEnded,
          q.thetaStart,
          q.thetaLength,
        );
      } else if (t === 'SphereGeometry') {
        const w = seg(q.widthSegments, q.radius * big),
          f = Math.min(1, q.phiLength / 6.2831),
          h = seg(q.widthSegments, q.radius * big) / 2;
        return this.orb(
          color,
          m,
          q.radius,
          w > q.widthSegments ? Math.max(q.widthSegments, Math.ceil(w * f)) : q.widthSegments,
          w > q.widthSegments ? Math.max(q.heightSegments, Math.ceil((h * q.thetaLength) / PI)) : q.heightSegments,
          q.phiStart,
          q.phiLength,
          q.thetaStart,
          q.thetaLength,
        );
      } else if (t === 'CircleGeometry') return this.pie(color, m, q.radius, seg(q.segments, q.radius * big), q.thetaStart, q.thetaLength);
      else if (!LOW && t === 'TorusGeometry') {
        geo = new T.TorusGeometry(
          q.radius,
          q.tube,
          q.radialSegments < 5 ? q.radialSegments : Math.max(q.radialSegments, seg(6, q.tube * big)),
          Math.max(q.tubularSegments, Math.ceil((seg(8, q.radius * big) * q.arc) / 6.28318)),
          q.arc,
        );
        if (this.kind === 0 && !geo.lemeM) return this.raw(geo, color, m, 7);
      } else if (!LOW && t === 'CapsuleGeometry')
        geo = new T.CapsuleGeometry(q.radius, q.height, Math.max(q.capSegments, 8), seg(q.radialSegments, q.radius * big));
    } else if (!LOW && q && t === 'LatheGeometry' && !geo.attributes.position.version && !geo.lemeM && q.segments > 4)
      geo = new T.LatheGeometry(
        q.points,
        Math.ceil(
          seg(
            q.segments,
            q.points.reduce((a, p) => Math.max(a, p.x), 0),
          ) * Math.min(1, q.phiLength / 6.283),
        ),
        q.phiStart,
        q.phiLength,
      );
    else if (!LOW && q && t === 'TubeGeometry' && !geo.attributes.position.version && !geo.lemeM && q.radialSegments > 4)
      geo = new T.TubeGeometry(q.path, Math.min(400, q.tubularSegments * 2), q.radius, seg(q.radialSegments, q.radius), q.closed);
    return this.raw(geo, color, m);
  }
  raw(geo, color, m, kind) {
    const p = geo.attributes.position,
      n = geo.attributes.normal ?? (geo.computeVertexNormals(), geo.attributes.normal),
      ix = geo.index,
      N = ix ? ix.count : p.count;
    if (kind === undefined && !this.kind) {
      geo.computeBoundingBox();
      const b = geo.boundingBox;
      kind = guess(color, Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z), false);
    }
    this.room(p.count, N);
    this.begin(color, m, kind);
    let a = 0,
      b = 0,
      c = 0;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      if (ix || i % 3 === 0) {
        a = Math.abs(n.getX(i));
        b = Math.abs(n.getY(i));
        c = Math.abs(n.getZ(i));
      }
      this.put(x, y, z, n.getX(i), n.getY(i), n.getZ(i), b >= a && b >= c ? x : a > c ? z : x, b >= a && b >= c ? z : y);
    }
    for (let i = 0; i + 2 < N; i += 3)
      if (ix) this.tri3(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2));
      else this.tri3(i, i + 1, i + 2);
    return this.end();
  }
  cube(color, m, w, h, d, k = 1, bevel) {
    const lo = Math.min(w, h, d),
      hi = Math.max(w, h, d);
    let b = bevel ?? (LOW || detail.k < 0.7 || lo * k < 0.009 || hi * k > 7 ? 0 : Math.min(0.2 * lo, 0.012 / k));
    b = Math.min(b, lo * 0.49);
    const H = [w / 2, h / 2, d / 2],
      L = [w, h, d];
    this.room(24, 132);
    this.begin(color, m, this.kind || guess(color, hi * k > 0 ? [w, h, d].sort((a, q) => q - a)[1] * k * 1.6 : 0, false));
    const wood = L[0] >= L[1] && L[0] >= L[2] ? 0 : L[1] >= L[2] ? 1 : 2;
    for (const v of BV) {
      const a = v[3],
        P = [0, 1, 2].map((i) => v[i] * (H[i] - (i === a ? 0 : b)));
      let i = (a + 1) % 3,
        j = (a + 2) % 3;
      if (j === wood || (i !== wood && L[j] > L[i])) [i, j] = [j, i];
      this.put(P[0], P[1], P[2], a === 0 ? v[0] : 0, a === 1 ? v[1] : 0, a === 2 ? v[2] : 0, P[i], P[j]);
    }
    for (let i = 0; i < 36; i += 3) this.tri3(BI[i], BI[i + 1], BI[i + 2]);
    if (b > 0) for (let i = 0; i < BP.length; i += 3) this.tri3(BP[i], BP[i + 1], BP[i + 2]);
    return this.end();
  }
  /** Rings of points [r, y, normal r, normal y, v] turned round the y axis; caps close the first and last ring. */
  turn(color, m, rings, S, start, len, capA, capB, kind) {
    const K = rings.length;
    this.room((K + 2) * (S + 1), S * 6 * K + S * 6);
    this.begin(color, m, kind);
    const big = rings.reduce((a, r) => Math.max(a, r[0]), 0);
    for (const [r, y, a, b, v] of rings)
      for (let i = 0; i <= S; i++) {
        const t = start + (i / S) * len,
          s = Math.sin(t),
          c = Math.cos(t);
        this.put(r * s, y, r * c, a * s, b, a * c, v, t * big);
      }
    for (let k = 0; k + 1 < K; k++) {
      const [r0] = rings[k],
        [r1] = rings[k + 1];
      for (let i = 0; i < S; i++) {
        const a = k * (S + 1) + i,
          b = a + S + 1;
        if (r1 > 1e-6) this.tri3(a, b + 1, b);
        if (r0 > 1e-6) this.tri3(a, a + 1, b + 1);
      }
    }
    for (const [on, k, up] of [
      [capA, 0, -1],
      [capB, K - 1, 1],
    ])
      if (on && rings[k][0] > 1e-6) {
        const [r, y] = rings[k],
          o = this.vn - this.v0;
        for (let i = 0; i <= S; i++) {
          const t = start + (i / S) * len;
          this.put(r * Math.sin(t), y, r * Math.cos(t), 0, up, 0, r * Math.sin(t), r * Math.cos(t));
        }
        if (len < 6.28) {
          this.room(1, 0);
          this.put(0, y, 0, 0, up, 0, 0, 0);
          for (let i = 0; i < S; i++) up > 0 ? this.tri3(o + S + 1, o + i, o + i + 1) : this.tri3(o + S + 1, o + i + 1, o + i);
        } else for (let i = 1; i < S - 1; i++) up > 0 ? this.tri3(o, o + i, o + i + 1) : this.tri3(o, o + i + 1, o + i);
      }
    return this.end();
  }
  drum(color, m, r0, r1, h, S, open = false, start = 0, len = PI * 2) {
    const l = Math.hypot(h, r0 - r1) || 1,
      nr = h / l,
      ny = (r0 - r1) / l,
      y = h / 2,
      big = Math.max(r0, r1),
      e = m.elements,
      k = Math.hypot(e[0], e[1], e[2]),
      b = LOW || open || S < 7 || detail.k < 0.7 || big * k < 0.008 || h < 0.004 ? 0 : Math.min(0.1 * k, 0.16 * big, 0.2 * h, 0.012 / k),
      R = [];
    if (b > 0 && r0 > b * 2) R.push([r0 - b, -y, 0, -1, -b], [r0 - ((ny * b) / nr) * 0, -y + b, nr, ny, 0]);
    else R.push([r0, -y, nr, ny, 0]);
    if (b > 0 && r1 > b * 2) R.push([r1, y - b, nr, ny, h - b], [r1 - b, y, 0, 1, h]);
    else R.push([r1, y, nr, ny, h]);
    return this.turn(
      color,
      m,
      R,
      Math.max(3, S),
      start,
      len,
      !open,
      !open,
      this.kind || guess(color, Math.max(big * 2, h) * k * (big * k > 0.25 ? 1 : 0.3), big * k < 0.045),
    );
  }
  orb(color, m, r, W, H, ps = 0, pl = PI * 2, ts = 0, tl = PI) {
    W = Math.max(3, W);
    H = Math.max(2, H);
    this.room((W + 1) * (H + 1), W * H * 6);
    this.begin(color, m, this.kind || guess(color, r, false));
    for (let j = 0; j <= H; j++)
      for (let i = 0; i <= W; i++) {
        const p = ps + (i / W) * pl,
          t = ts + (j / H) * tl,
          a = -Math.cos(p) * Math.sin(t),
          b = Math.cos(t),
          c = Math.sin(p) * Math.sin(t);
        this.put(a * r, b * r, c * r, a, b, c, p * r, t * r);
      }
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const a = j * (W + 1) + i + 1,
          b = a - 1,
          c = b + W + 1,
          d = c + 1;
        if (j > 0 || ts > 0) this.tri3(a, b, d);
        if (j < H - 1 || ts + tl < PI - 1e-4) this.tri3(b, c, d);
      }
    return this.end();
  }
  pie(color, m, r, S, start = 0, len = PI * 2) {
    this.room(S + 2, S * 3);
    this.begin(color, m, this.kind || guess(color, r, false));
    this.put(0, 0, 0, 0, 0, 1, 0, 0);
    for (let i = 0; i <= S; i++) {
      const t = start + (i / S) * len,
        x = r * Math.cos(t),
        y = r * Math.sin(t);
      this.put(x, y, 0, 0, 0, 1, x, y);
    }
    for (let i = 1; i <= S; i++) this.tri3(0, i, i + 1);
    return this.end();
  }
  /** Bent sheet: at(u, v, out) sets a Vector3 for u, v from 0 to 1. Normals come from the shape. both = also seen from behind. */
  sheet(color, m, nu, nv, at, { both = false, kind = 8, loop = false, flip = false, ends = false } = {}) {
    const W = nu + 1,
      H = nv + 1,
      P = new Float32Array(W * H * 3),
      v = new T.Vector3();
    for (let i = 0; i < W; i++)
      for (let j = 0; j < H; j++) {
        at(i / nu, j / nv, v);
        P.set([v.x, v.y, v.z], (i * H + j) * 3);
      }
    const g = (i, j, k) => P[(i * H + j) * 3 + k],
      w = (i) => (loop ? (i + nu) % nu : clamp(i, 0, nu));
    this.room(W * H * 2 + (ends ? W * 2 : 0), nu * nv * 12 + (ends ? nu * 6 : 0));
    this.begin(color, m, this.kind || kind);
    let run = 0;
    const N = [];
    for (let i = 0; i < W; i++) {
      let along = 0;
      if (i)
        run += Math.hypot(
          g(i, nv >> 1, 0) - g(i - 1, nv >> 1, 0),
          g(i, nv >> 1, 1) - g(i - 1, nv >> 1, 1),
          g(i, nv >> 1, 2) - g(i - 1, nv >> 1, 2),
        );
      for (let j = 0; j < H; j++) {
        if (j) along += Math.hypot(g(i, j, 0) - g(i, j - 1, 0), g(i, j, 1) - g(i, j - 1, 1), g(i, j, 2) - g(i, j - 1, 2));
        const a = w(loop ? (i % nu) + 1 : i + 1),
          b = w(loop ? (i % nu) - 1 : i - 1),
          c = Math.min(nv, j + 1),
          d = Math.max(0, j - 1),
          ux = g(a, j, 0) - g(b, j, 0),
          uy = g(a, j, 1) - g(b, j, 1),
          uz = g(a, j, 2) - g(b, j, 2),
          vx = g(i, c, 0) - g(i, d, 0),
          vy = g(i, c, 1) - g(i, d, 1),
          vz = g(i, c, 2) - g(i, d, 2);
        let x = uy * vz - uz * vy,
          y = uz * vx - ux * vz,
          z = ux * vy - uy * vx;
        if (flip) {
          x = -x;
          y = -y;
          z = -z;
        }
        N.push(x, y, z);
        this.put(g(i, j, 0), g(i, j, 1), g(i, j, 2), x, y, z, along, run);
      }
    }
    const put4 = (o, f) => {
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          const a = o + i * H + j,
            b = a + H;
          if (f) {
            this.tri3(a, b + 1, b);
            this.tri3(a, a + 1, b + 1);
          } else {
            this.tri3(a, b, b + 1);
            this.tri3(a, b + 1, a + 1);
          }
        }
    };
    put4(0, flip);
    if (both) {
      const o = W * H;
      for (let q = 0; q < o; q++) this.put(P[q * 3], P[q * 3 + 1], P[q * 3 + 2], -N[q * 3], -N[q * 3 + 1], -N[q * 3 + 2], 0, 0);
      for (let q = 0; q < o; q++) {
        const s = (this.v0 + q) * 12,
          t = (this.v0 + o + q) * 12;
        this.vb[t + 9] = this.vb[s + 9];
        this.vb[t + 10] = this.vb[s + 10];
      }
      put4(o, !flip);
    }
    if (ends)
      for (const j of [0, nv]) {
        const o = this.vn - this.v0,
          x0 = g(0, j, 0),
          n = V(0, 0, 0),
          a = V(g(0, j, 0), g(0, j, 1), g(0, j, 2));
        for (let i = 1; i < nu - 1; i++)
          n.add(
            V(g(i, j, 0), g(i, j, 1), g(i, j, 2))
              .sub(a)
              .cross(V(g(i + 1, j, 0), g(i + 1, j, 1), g(i + 1, j, 2)).sub(a)),
          );
        const k = j ? 1 : 0,
          q = V(
            g(0, k ? nv : 0, 0) - g(0, k ? nv - 1 : 1, 0),
            g(0, k ? nv : 0, 1) - g(0, k ? nv - 1 : 1, 1),
            g(0, k ? nv : 0, 2) - g(0, k ? nv - 1 : 1, 2),
          ),
          s = n.dot(q) < 0;
        if (s) n.negate();
        for (let i = 0; i < nu; i++) this.put(g(i, j, 0), g(i, j, 1), g(i, j, 2), n.x, n.y, n.z, g(i, j, 0) - x0, g(i, j, 2));
        for (let i = 1; i < nu - 1; i++) s ? this.tri3(o, o + i + 1, o + i) : this.tri3(o, o + i, o + i + 1);
      }
    return this.end();
  }

  // ---- what modules call
  /** Box standing on y. Gets a small bevel on desktop; bevel = 0 for none, or a size in metres. */
  box(color, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, bevel) {
    if (!(w > 0 && h > 0 && d > 0)) return this.raw(new T.BoxGeometry(w, h, d), color, Build.at(x, y + h / 2, z, ry, rx, rz));
    return this.cube(color, Build.at(x, y + h / 2, z, ry, rx, rz), w, h, d, 1, LOW ? 0 : bevel);
  }
  /** Box with truly round edges and corners (radius r): appliances, seats, phones, suitcases. */
  rbox(color, x, y, z, w, h, d, r = 0.02, ry = 0, rx = 0, rz = 0) {
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    const n = LOW ? 1 : r < 0.012 ? 2 : r < 0.05 ? 3 : 5,
      m = Build.at(x, y + h / 2, z, ry, rx, rz),
      C = 4 * (n + 1),
      K = 2 * (n + 1);
    this.room(C * K, C * K * 6 + 12);
    this.begin(color, m, this.kind || guess(color, Math.max(w, h, d), false));
    const X = w / 2 - r,
      Y = h / 2 - r,
      Z = d / 2 - r;
    for (let k = 0; k < K; k++) {
      const up = k <= n,
        t = ((up ? k : k - 1) / (2 * n)) * PI,
        st = Math.sin(t),
        ct = Math.cos(t);
      for (let q = 0; q < 4; q++)
        for (let i = 0; i <= n; i++) {
          const p = ((q + i / n) / 2) * PI,
            a = Math.cos(p) * st,
            c = Math.sin(p) * st,
            px = (q === 0 || q === 3 ? X : -X) + a * r,
            pz = (q < 2 ? Z : -Z) + c * r,
            py = (up ? Y : -Y) + ct * r,
            flat = Math.abs(ct) > 0.7;
          this.put(px, py, pz, a, ct, c, flat ? px : Math.abs(a) > Math.abs(c) ? pz : px, flat ? pz : py);
        }
    }
    for (let k = 0; k < K - 1; k++)
      for (let i = 0; i < C; i++) {
        const a = k * C + i,
          b = k * C + ((i + 1) % C);
        this.tri3(a, b, b + C);
        this.tri3(a, b + C, a + C);
      }
    const e = [0, 1, 2, 3].map((q) => q * (n + 1)),
      o = (K - 1) * C;
    this.tri3(e[0], e[2], e[1]);
    this.tri3(e[0], e[3], e[2]);
    this.tri3(o + e[0], o + e[1], o + e[2]);
    this.tri3(o + e[0], o + e[2], o + e[3]);
    return this.end();
  }
  /** Standing cylinder or cone: r below, r2 above. seg: how many sides on a phone (desktop chooses by size); 3, 4 and negative numbers are kept exactly. */
  cyl(color, x, y, z, r, h, r2 = r, s = 12, ry = 0, rx = 0, rz = 0) {
    return this.drum(color, Build.at(x, y + h / 2, z, ry, rx, rz), r, r2, h, seg(s, Math.max(r, r2)));
  }
  /** A bar from a to b (Vector3 or [x, y, z]). */
  bar(color, a, b, r, s = 6, r2 = r) {
    if (Array.isArray(a)) a = V(...a);
    if (Array.isArray(b)) b = V(...b);
    const d = V(b.x - a.x, b.y - a.y, b.z - a.z),
      l = d.length();
    MM.compose(
      P0.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2),
      Q.setFromUnitVectors(V(0, 1, 0), d.divideScalar(l || 1)),
      S0.setScalar(1),
    );
    return this.drum(color, MM, r, r2, l, seg(s, Math.max(r, r2) * 0.6), true);
  }
  /** Ball, or an egg with r = [rx, ry, rz]. Middle at x, y, z. */
  ball(color, x, y, z, r, s = 12, ry = 0, rx = 0, rz = 0) {
    const q = typeof r === 'number' ? [r, r, r] : r,
      n = seg(s, Math.max(...q));
    return this.orb(color, Build.at(x, y, z, ry, rx, rz, q), 1, n, Math.ceil(n / 2));
  }
  /** Cups, bowls, lamps, bottles: outline [[radius, height], ...] from below to above, turned round. Corners sharper than 40 degrees stay crisp. */
  lathe(color, outline, x, y, z, { seg: s = 14, ry = 0, rx = 0, rz = 0, scale = 1, inside = false } = {}) {
    const O = inside ? [...outline].reverse() : outline,
      R = [];
    let v = 0;
    const nor = (a, b) => {
      const dr = b[0] - a[0],
        dy = b[1] - a[1],
        l = Math.hypot(dr, dy) || 1;
      return [dy / l, -dr / l];
    };
    for (let i = 0; i < O.length; i++) {
      const p = O[i],
        a = i ? nor(O[i - 1], p) : null,
        b = i + 1 < O.length ? nor(p, O[i + 1]) : null;
      if (i) v += Math.hypot(p[0] - O[i - 1][0], p[1] - O[i - 1][1]);
      if (a && b && a[0] * b[0] + a[1] * b[1] > 0.76) R.push([p[0], p[1], a[0] + b[0], a[1] + b[1], v]);
      else {
        if (a) R.push([p[0], p[1], ...a, v]);
        if (b) R.push([p[0], p[1], ...b, v]);
      }
    }
    const big = O.reduce((a, p) => Math.max(a, p[0]), 0);
    return this.turn(
      color,
      Build.at(x, y, z, ry, rx, rz, scale),
      R,
      seg(s, big),
      0,
      PI * 2,
      false,
      false,
      this.kind || guess(color, big, false),
    );
  }
  /** Round tube along points ([x, y, z] or Vector3) with a smooth bend: cables, handles, rails, hoses. r may be a function of t (0..1). */
  tube(color, pts, r, { seg: s = 6, closed = false, steps, caps = true } = {}) {
    const P = pts.map((p) => (Array.isArray(p) ? V(...p) : p)),
      curve = P.length > 2 ? new T.CatmullRomCurve3(P, closed, 'centripetal') : new T.LineCurve3(P[0], P[1]),
      f = typeof r === 'function' ? r : () => r,
      n = P.length < 3 ? 1 : (steps ?? (P.length - 1) * (LOW ? 3 : 8)),
      S = seg(s, f(0.5) * 0.7),
      F = curve.computeFrenetFrames(n, closed),
      C = Array.from({ length: n + 1 }, (_, i) => curve.getPointAt(i / n));
    return this.sheet(
      color,
      MM.identity(),
      S,
      n,
      (u, v, o) => {
        const i = Math.round(v * n),
          a = u * PI * 2,
          q = f(v),
          N = F.normals[i],
          B = F.binormals[i],
          c = Math.cos(a) * q,
          d = Math.sin(a) * q;
        o.set(C[i].x + N.x * c + B.x * d, C[i].y + N.y * c + B.y * d, C[i].z + N.z * c + B.z * d);
      },
      { loop: true, kind: guess(color, 0.02, true), ends: caps && !closed },
    );
  }
  /** A flat outline [[x, y], ...] pushed along a path: skirting, picture frames, gutters, handrails. Outline y = up. */
  sweep(color, outline, path, { closed = false, smooth = false } = {}) {
    const P = path.map((p) => (Array.isArray(p) ? V(...p) : p.clone())),
      n = P.length,
      D = P.map((p, i) => {
        const a = closed ? P[(i + n - 1) % n] : P[Math.max(0, i - 1)],
          b = closed ? P[(i + 1) % n] : P[Math.min(n - 1, i + 1)],
          u = p.clone().sub(a).setY(0).normalize(),
          w = b.clone().sub(p).setY(0).normalize();
        if (!u.lengthSq()) u.copy(w);
        if (!w.lengthSq()) w.copy(u);
        const t = u.clone().add(w).normalize(),
          k = 1 / Math.max(0.3, t.dot(u));
        return [V(-t.z, 0, t.x).multiplyScalar(k), p];
      }),
      N = closed ? n : n - 1,
      O = outline,
      area = O.reduce((s, p, i) => {
        const q = O[(i + 1) % O.length];
        return s + p[0] * q[1] - q[0] * p[1];
      }, 0),
      k = this.kind || guess(color, 0.5, false),
      at = (i, p, o) => {
        const [s, c] = D[i % n];
        return o.set(c.x + s.x * p[0], c.y + p[1], c.z + s.z * p[0]);
      };
    const A = V(0, 0, 0),
      B = V(0, 0, 0),
      C = V(0, 0, 0),
      E = V(0, 0, 0);
    if (smooth)
      return this.sheet(color, MM.identity(), O.length, N, (u, v, o) => at(Math.round(v * N), O[Math.round(u * O.length) % O.length], o), {
        loop: true,
        kind: k,
        flip: area < 0,
        ends: !closed,
      });
    this.room(O.length * N * 4 + O.length * 2, O.length * N * 6 + O.length * 6);
    this.begin(color, MM.identity(), k);
    let run = 0;
    for (let i = 0; i < N; i++) {
      const len = D[i][1].distanceTo(D[(i + 1) % n][1]);
      for (let j = 0; j < O.length; j++) {
        let a = O[j],
          b = O[(j + 1) % O.length];
        if (area < 0) [a, b] = [b, a];
        at(i, a, A);
        at(i, b, B);
        at(i + 1, b, C);
        at(i + 1, a, E);
        const nn = B.clone().sub(A).cross(E.clone().sub(A));
        const o = this.vn - this.v0,
          w = Math.hypot(a[0] - b[0], a[1] - b[1]);
        this.put(A.x, A.y, A.z, nn.x, nn.y, nn.z, run, 0);
        this.put(B.x, B.y, B.z, nn.x, nn.y, nn.z, run, w);
        this.put(C.x, C.y, C.z, nn.x, nn.y, nn.z, run + len, w);
        this.put(E.x, E.y, E.z, nn.x, nn.y, nn.z, run + len, 0);
        this.tri3(o, o + 1, o + 2);
        this.tri3(o, o + 2, o + 3);
      }
      run += len;
    }
    if (!closed) {
      const F = T.ShapeUtils.triangulateShape(
        O.map((p) => new T.Vector2(p[0], p[1])),
        [],
      );
      for (const [i, s] of [
        [0, -1],
        [n - 1, 1],
      ]) {
        const o = this.vn - this.v0,
          d = V(-D[i][0].z, 0, D[i][0].x).normalize().multiplyScalar(-s);
        for (const p of O) {
          at(i, p, A);
          this.put(A.x, A.y, A.z, d.x, d.y, d.z, p[0], p[1]);
        }
        for (const f of F) {
          at(i, O[f[0]], A);
          at(i, O[f[1]], B);
          at(i, O[f[2]], C);
          const ok = B.clone().sub(A).cross(C.clone().sub(A)).dot(d) > 0;
          this.tri3(o + f[0], o + (ok ? f[1] : f[2]), o + (ok ? f[2] : f[1]));
        }
      }
    }
    return this.end();
  }
  /** Flat outline [[x, z], ...] made h thick, with a rounded rim. Lies on y. */
  prism(color, outline, x, y, z, h, { ry = 0, rx = 0, rz = 0, bevel = 0.006 } = {}) {
    return this.raw(prism(outline, h, bevel), color, Build.at(x, y, z, ry, rx, rz));
  }
  /** Cushion, pillow, bag of rice, bread: w wide (x), h thick, d deep, puffed up in the middle, pinched at the rim. sag pulls the top down in the middle. */
  pillow(color, x, y, z, w, h, d, { ry = 0, rx = 0, rz = 0, square = 4, sag = 0, pinch = 0.06, wrinkle = 0.02 } = {}) {
    const n = LOW ? 8 : Math.max(w, d) > 0.7 ? 28 : 20,
      m = Build.at(x, y + h / 2, z, ry, rx, rz),
      e = (t) => Math.sign(t) * Math.abs(t) ** 0.85;
    for (const s of [1, -1])
      this.sheet(
        color,
        m,
        n,
        n,
        (u, v, o) => {
          const a = e(u * 2 - 1),
            b = e(v * 2 - 1),
            k = Math.max(0, (1 - Math.abs(a) ** square) * (1 - Math.abs(b) ** square)) ** 0.42,
            c = 1 - pinch * (1 - (1 - a * a) * (1 - b * b)) * Math.abs(a * b),
            g = 1 - pinch * (1 - a * a) * Math.abs(b) ** 6,
            q = 1 - pinch * (1 - b * b) * Math.abs(a) ** 6;
          o.set(
            ((a * w) / 2) * c * q,
            ((s * h) / 2) * k * (s > 0 ? 1 - sag * (1 - a * a) * (1 - b * b) : 1) * (1 + wrinkle * Math.sin(a * 9 + b * 5) * (1 - k)),
            ((b * d) / 2) * c * g,
          );
        },
        { kind: 8, flip: s > 0 },
      );
    return this;
  }
  /** Sheet laid over a box w by d with its top at y, hanging down `drop` on all sides (or sides: 'xXzZ') in folds: table cloth, blanket, dust sheet. */
  cloth(color, x, y, z, w, d, { drop = 0.25, folds = 5, amp = 0.025, ry = 0, sides = 'xXzZ', wrinkle = 0.004 } = {}) {
    const n = LOW ? 14 : 48,
      m = Build.at(x, y, z, ry),
      D = (s) => (sides.includes(s) ? drop : 0),
      X0 = -w / 2 - D('x'),
      X1 = w / 2 + D('X'),
      Z0 = -d / 2 - D('z'),
      Z1 = d / 2 + D('Z'),
      r = 0.03,
      bend = (a, h) => {
        const o = Math.abs(a) - h;
        if (o <= 0) return [a, 0];
        const s = Math.sign(a),
          t = Math.min(o / r, PI / 2);
        return [s * (h + r * Math.sin(t)), -r * (1 - Math.cos(t)) - Math.max(0, o - (r * PI) / 2)];
      };
    return this.sheet(
      color,
      m,
      n,
      n,
      (u, v, o) => {
        const a = X0 + (X1 - X0) * u,
          b = Z0 + (Z1 - Z0) * v,
          [px, hx] = bend(a, w / 2),
          [pz, hz] = bend(b, d / 2),
          hang = Math.min(1, -(hx + hz) / Math.max(0.05, drop)),
          low = Math.min(hx, hz),
          wx = Math.sin((b / d) * folds * PI * 2 + 1.3),
          wz = Math.sin((a / w) * folds * PI * 2 + 0.4);
        o.set(
          px + (hx < -0.005 ? Math.sign(a) * amp * hang * (1 + wx) : 0),
          low + wrinkle * Math.sin(a * 13 + b * 7) * Math.sin(b * 11 - a * 5) * (1 - hang),
          pz + (hz < -0.005 ? Math.sign(b) * amp * hang * (1 + wz) : 0),
        );
      },
      { both: true, flip: true },
    );
  }
  /** Curtain, banner, hanging coat cover: top at y, h long, w wide along x, deep folds. open 0..1 gathers it to the left. */
  curtain(color, x, y, z, w, h, { ry = 0, folds = Math.max(3, Math.round(w * 7)), amp = 0.045, open = 0 } = {}) {
    const m = Build.at(x, y, z, ry),
      n = (LOW ? 4 : 10) * folds;
    return this.sheet(
      color,
      m,
      Math.min(220, n),
      LOW ? 2 : 8,
      (u, v, o) => {
        const f = 1 + 0.35 * Math.sin(u * 17) * v;
        o.set(
          (u - 0.5) * w * (1 - open * 0.75) - w * open * 0.375 + 0.012 * Math.sin(u * 40) * v,
          -h * v,
          Math.sin(u * folds * PI * 2) * amp * f * (0.75 + 0.35 * v) * (1 + open),
        );
      },
      { both: true },
    );
  }
  /** Towel or shirt thrown over a rail along x at height y: hangs a in front and b behind. */
  towel(color, x, y, z, w, a = 0.45, b = 0.35, { ry = 0, r = 0.015, amp = 0.012 } = {}) {
    const L = a + b + r * PI,
      m = Build.at(x, y, z, ry);
    return this.sheet(
      color,
      m,
      LOW ? 6 : 18,
      LOW ? 8 : 26,
      (u, v, o) => {
        const s = v * L,
          t = (s - a) / r,
          wave = Math.sin(u * 14 + 1) * amp;
        if (s < a) o.set((u - 0.5) * w * (1 - 0.05 * (1 - s / a)), -(a - s), r + wave * (1 - s / a));
        else if (s > L - b) o.set((u - 0.5) * w * (1 - (0.05 * (s - L + b)) / b), -(s - L + b), -r - wave * ((s - L + b) / b));
        else o.set((u - 0.5) * w, r * Math.sin(t), r * Math.cos(t));
      },
      { both: true, flip: true },
    );
  }
  /** Puts another Build into this one, moved, turned, scaled. Cheap: use it for repeated furniture. */
  copy(b, x = 0, y = 0, z = 0, ry = 0, s = 1) {
    b.lent = true;
    if (b.gone) console.error('kit: copied from a builder that was already let go ' + new Error().stack.split('\n').slice(2, 6).join(' '));
    if (b.soup) b.reindex();
    const m = Build.at(x, y, z, ry, 0, 0, s);
    this.room(b.vn, b.in);
    const o = this.vn,
      k = this.kind;
    this.begin('#fff', m, 0);
    this.su = this.sv = 0;
    for (let i = 0; i < b.vn; i++) {
      const q = i * 12,
        v = b.vb;
      this.cr = v[q + 6];
      this.cg = v[q + 7];
      this.cb = v[q + 8];
      this.sk = v[q + 11];
      this.put(v[q], v[q + 1], v[q + 2], v[q + 3], v[q + 4], v[q + 5], v[q + 9], v[q + 10]);
    }
    this.v0 = o;
    for (let i = 0; i < b.in; i += 3) this.tri3(b.ib[i], b.ib[i + 1], b.ib[i + 2]);
    this.kind = k;
    return this.end();
  }
  /** Plain lists back into points + triangles: equal neighbours are shared again. */
  reindex() {
    const s = this.soup;
    this.flush();
    const n = Math.floor(s.p.length / 3),
      seen = new Map();
    this.soup = null;
    this.vn = this.in = 0;
    this.room(n, n);
    const v = this.vb;
    for (let i = 0; i < n; i++) {
      const a = i * 3,
        o = this.vn * 12;
      v[o] = s.p[a];
      v[o + 1] = s.p[a + 1];
      v[o + 2] = s.p[a + 2];
      v[o + 3] = s.n[a];
      v[o + 4] = s.n[a + 1];
      v[o + 5] = s.n[a + 2];
      v[o + 6] = s.c[a];
      v[o + 7] = s.c[a + 1];
      v[o + 8] = s.c[a + 2];
      v[o + 9] = s.s[a];
      v[o + 10] = s.s[a + 1];
      v[o + 11] = s.s[a + 2];
      let hit = -1;
      const h = v[o] * 7.13 + v[o + 1] * 131.7 + v[o + 2] * 1931.3 + v[o + 3] * 3.1 + v[o + 4] * 5.7 + v[o + 5] * 11.3,
        c = seen.get(h);
      if (c !== undefined && this.vn - c < 9000) {
        hit = c;
        for (let k = 0; k < 12; k++)
          if (v[c * 12 + k] !== v[o + k]) {
            hit = -1;
            break;
          }
      }
      if (hit < 0) {
        seen.set(h, this.vn);
        hit = this.vn++;
      }
      this.ib[this.in++] = hit;
    }
    this.in -= this.in % 3;
  }
  /** The finished geometry. small = packed numbers (used by mesh()): 24 to 36 bytes a point. */
  geo(small = false) {
    this.spent();
    let keep = null;
    if (this.soup) {
      keep = this.soup;
      this.reindex();
    }
    const n = this.vn,
      v = this.vb,
      g = new T.BufferGeometry(),
      P = new Float32Array(n * 3),
      S = LOW && !this.wasNamed ? null : new Float32Array(n * 3);
    let hi = 0;
    if (small)
      for (let i = 0; i < n; i++) {
        const o = i * 12;
        hi = Math.max(hi, v[o + 6], v[o + 7], v[o + 8]);
      }
    if (hi > 1) small = false;
    const N = small ? new Int16Array(n * 6) : new Float32Array(n * 3),
      C = small ? null : new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const o = i * 12,
        a = i * 3;
      P[a] = v[o];
      P[a + 1] = v[o + 1];
      P[a + 2] = v[o + 2];
      if (small) for (let k = 0, b = i * 6; k < 6; k++) N[b + k] = Math.round(v[o + 3 + k] * 32767);
      else {
        N[a] = v[o + 3];
        N[a + 1] = v[o + 4];
        N[a + 2] = v[o + 5];
        C[a] = v[o + 6];
        C[a + 1] = v[o + 7];
        C[a + 2] = v[o + 8];
      }
      if (S) {
        S[a] = v[o + 9];
        S[a + 1] = v[o + 10];
        S[a + 2] = v[o + 11];
      }
    }
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    if (small) {
      const q = new T.InterleavedBuffer(N, 6);
      g.setAttribute('normal', new T.InterleavedBufferAttribute(q, 3, 0, true));
      g.setAttribute('color', new T.InterleavedBufferAttribute(q, 3, 3, true));
    } else {
      g.setAttribute('normal', new T.BufferAttribute(N, 3));
      g.setAttribute('color', new T.BufferAttribute(C, 3));
    }
    if (S) g.setAttribute('aS', new T.BufferAttribute(S, 3));
    g.setIndex(new T.BufferAttribute(n < 65536 ? new Uint16Array(this.ib.subarray(0, this.in)) : this.ib.slice(0, this.in), 1));
    g.computeBoundingSphere();
    if (keep) {
      this.soup = keep;
      this.vn = this.in = 0;
    }
    return g;
  }
  mesh(mat, shadow = true) {
    const m = new T.Mesh(this.geo(true), mat);
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.userData.build = true;
    return m;
  }
}
/** Set by main.js: which module is being built right now. */
Build.busy = false;
Build.turn = 0;
/** Flat outline [[x, z], ...] made h thick (y from 0 to h), rim rounded by `bevel` on desktop. */
export function prism(outline, h, bevel = 0.006) {
  let O = outline.map((p) => (Array.isArray(p) ? p : [p.x, p.y]));
  if (O.length > 3 && Math.hypot(O[0][0] - O.at(-1)[0], O[0][1] - O.at(-1)[1]) < 1e-6) O = O.slice(0, -1);
  if (
    O.reduce((s, p, i) => {
      const q = O[(i + 1) % O.length];
      return s + p[0] * q[1] - q[0] * p[1];
    }, 0) > 0
  )
    O = [...O].reverse(); // from above: clockwise in x, z
  const n = O.length,
    b = LOW ? 0 : Math.min(bevel, h * 0.4),
    E = O.map((p, i) => {
      const q = O[(i + 1) % n],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
    }),
    P = [],
    N = [],
    UV = [],
    I = [],
    add = (x, y, z, a, c, d, u, v) => {
      P.push(x, y, z);
      N.push(a, c, d);
      UV.push(u, v);
      return P.length / 3 - 1;
    };
  const K = O.map((p, i) => {
    const a = E[(i + n - 1) % n],
      c = E[i],
      k = 1 / Math.max(0.35, (1 + a[0] * c[0] + a[1] * c[1]) / 2),
      mx = ((a[0] + c[0]) / 2) * k,
      mz = ((a[1] + c[1]) / 2) * k;
    return { p, in: [p[0] - mx * b, p[1] - mz * b], ns: a[0] * c[0] + a[1] * c[1] > 0.76 ? [[mx, mz]] : [a, c] };
  });
  const Y = b
      ? [
          [0, 1, -1],
          [b, 0, 0],
          [h - b, 0, 0],
          [h, 1, 1],
        ]
      : [
          [0, 0, 0],
          [h, 0, 0],
        ],
    ids = K.map(({ p, in: q, ns }) =>
      ns.map((m) => Y.map(([y, pull, up]) => add(pull ? q[0] : p[0], y, pull ? q[1] : p[1], up ? 0 : m[0], up, up ? 0 : m[1], 0, 0))),
    );
  for (let i = 0; i < n; i++) {
    const A = ids[i].at(-1),
      B = ids[(i + 1) % n][0];
    for (let k = 0; k + 1 < Y.length; k++) I.push(A[k], B[k + 1], A[k + 1], A[k], B[k], B[k + 1]);
    if (ids[i].length > 1 && b) I.push(ids[i][0][0], A[1], ids[i][0][1], ids[i][0][3], ids[i][0][2], A[2]);
  }
  const F = T.ShapeUtils.triangulateShape(
    K.map((k) => new T.Vector2(...k.in)),
    [],
  );
  for (const [y, up] of [
    [h, 1],
    [0, -1],
  ]) {
    const o = P.length / 3;
    for (const k of K) add(k.in[0], y, k.in[1], 0, up, 0, k.in[0], k.in[1]);
    for (const [a, c, d] of F) {
      const A = K[a].in,
        C = K[c].in,
        D = K[d].in,
        s = (C[1] - A[1]) * (D[0] - A[0]) - (C[0] - A[0]) * (D[1] - A[1]) > 0;
      s === up > 0 ? I.push(o + a, o + c, o + d) : I.push(o + a, o + d, o + c);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2));
  g.setIndex(I);
  return g;
}

// ---- surfaces: one stack of small tileable pictures (rg = slope, b = lighter or darker, a = rougher or smoother), drawn once by gfx_surf.js
//  per surface: tiles per metre, slope, light and dark, | roughness, how much it counts, metal, how much a varies it
const K1 = [
  [1, 0.1, 0.05, 0],
  [1, 0.12, 0.05, 0],
  [0.5, 0.45, 0.15, 0],
  [1, 0.05, 0.3, 0],
  [0.8, 0.22, 0.17, 0],
  [0.8, 0.45, 0.25, 0],
  [1.6, 0.25, 0.08, 0],
  [2, 0.09, 0.03, 0],
  [2.5, 0.8, 0.16, 0],
  [2, 0.05, 0.02, 0],
  [1, 0, 0, 0],
  [0.8333, 0.9, 0.2, 0],
  [2, 0.3, 0.04, 0],
  [1, 1.1, 0.3, 0],
  [0.6, 1, 0.34, 0],
  [1.5, 1, 0.22, 0],
].map((q) => new T.Vector4(...q));
const K2 = [
  [0.8, 0, 0, 0.1],
  [0.86, 0.5, 0, 0.12],
  [0.8, 0.6, 0, 0.3],
  [0.36, 0.7, 0, 0.3],
  [0.58, 0.6, 0, 0.25],
  [0.52, 0.6, 0, 0.35],
  [0.36, 0.8, 0.62, 0.35],
  [0.46, 0.7, 0.08, 0.2],
  [0.96, 0.9, 0, 0.05],
  [0.44, 0.65, 0, 0.2],
  [0.06, 0.9, 0, 0],
  [0.3, 0.7, 0, 0.6],
  [0.92, 0.8, 0, 0.05],
  [0.9, 0.8, 0, 0.25],
  [0.98, 0.9, 0, 0],
  [0.99, 0.9, 0, 0],
].map((q) => new T.Vector4(...q));
const DETAIL = LOW ? 0 : 1,
  NOISE = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
/** Rain on a surface that is no painted() one: call once after making the material. Reads U.wet. */
export function wettable(m, porous = 1) {
  const was = m.onBeforeCompile,
    key = m.customProgramCacheKey?.() ?? '';
  m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r);
    s.uniforms.uWet = U.wet;
    s.uniforms.uTimeW = U.time;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWw;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWw=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform float uWet,uTimeW;varying vec3 vWw;float hw(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float nw(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hw(i),hw(i+vec2(1,0)),f.x),mix(hw(i+vec2(0,1)),hw(i+1.),f.x),f.y);}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>\nfloat pud=0.;if(uWet>.001){pud=smoothstep(.5,.66,nw(vWw.xz*.45)*.65+nw(vWw.xz*1.9)*.35)*smoothstep(.25,.9,uWet);if(diffuseColor.g>diffuseColor.r*1.1&&diffuseColor.g>diffuseColor.b*1.2)pud=0.;/* a lawn soaks it up: no mirror puddles on grass */diffuseColor.rgb*=mix(1.,${(1 - 0.42 * porous).toFixed(2)},uWet)*mix(1.,.82,pud);roughnessFactor=mix(roughnessFactor,mix(.42,.04,pud),uWet*${(0.5 + 0.5 * porous).toFixed(2)});}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nif(uWet>.001){vec2 rp=vec2(nw(vWw.xz*9.+uTimeW*2.),nw(vWw.zx*9.-uTimeW*2.3))-.5;normal=normalize(mix(normal,normalize((viewMatrix*vec4(rp.x*.06,1.,rp.y*.06,0.)).xyz),pud));}',
      );
  };
  m.customProgramCacheKey = () => key + 'wet' + porous;
  m.needsUpdate = true;
  return m;
}
/** Painted surfaces with a little dirt and unevenness, so nothing looks like plastic. o = MeshStandardMaterial settings, plus surface: one of SURFACES for everything on it, wet: false if rain never falls on it. */
export function painted(o = {}, grime = 1) {
  const { surface, wet, ...rest } = o,
    m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, ...rest }),
    all = surface ? (SID[surface] ?? 0) : 0,
    G = grime.toFixed(2);
  m.userData.painted = true;
  m.userData.roof = { value: wet === false ? 1 : 0 }; // roof = 1: indoors, 0: anywhere, -1: the outer shell of a building (gfx.js adopt), which the lamps inside rooms hardly reach
  m.onBeforeCompile = (s) => {
    s.uniforms.tSurf = U.surf;
    s.uniforms.uK1 = { value: K1 };
    s.uniforms.uK2 = { value: K2 };
    s.uniforms.uWet = U.wet;
    s.uniforms.uRoof = m.userData.roof;
    s.uniforms.uDayS = U.day;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 aS;varying vec3 vW;varying vec3 vL;varying vec3 vO;varying vec2 vS;flat varying float vSk;',
      )
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vL=transformed;vO=objectNormal;vS=aS.xy;vSk=aS.z;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vW;varying vec3 vL;varying vec3 vO;varying vec2 vS;flat varying float vSk;uniform highp sampler2DArray tSurf;uniform vec4 uK1[16];uniform vec4 uK2[16];uniform float uWet,uRoof,uDayS;
#define LAMPS_IN uRoof
 vec4 sD;vec4 sA,sB;vec2 sU;float pud; ${NOISE}
vec2 flatAt(){vec3 a=abs(vO);return a.y>=max(a.x,a.z)?vL.xz:a.x>a.z?vL.zy:vL.xy;}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{ int sk=int(vSk+.5); ${all ? `sk=${all};` : ''} vec2 fl=flatAt(); sU=vSk>.5?vS:fl;
#ifdef USE_COLOR
 if(sk==0){ vec3 k=vColor.rgb; float hi=max(k.r,max(k.g,k.b)),lo=min(k.r,min(k.g,k.b)),sa=(hi-lo)/max(hi,1e-3); sk=k.r>k.g&&k.g>k.b*1.15&&k.r<k.g*2.6&&sa>.38&&sa<.9&&hi>.09&&hi<.75?(hi>.42?4:5):1; }
#endif
 sA=uK1[sk]; sB=uK2[sk]; if(vSk<.5&&sk>3) sA.yz*=.5; sU*=sA.x; sD=texture(tSurf,vec3(sU,float(sk)));
 vec4 blot=texture(tSurf,vec3(fl*.125,0.)); float gr=blot.b;
 diffuseColor.rgb*=1.+(sD.b-.5)*2.*sA.z; diffuseColor.rgb*=mix(1.,.84+.24*gr,${G}); diffuseColor.rgb*=mix(1.,mix(.72,1.,smoothstep(0.,.7,vW.y)),${G});
 pud=0.; if(uWet>.001&&uRoof<.5){ float up=smoothstep(.2,.95,normalize(vO).y),w=uWet*mix(.45,1.,up); pud=smoothstep(.5,.62,blot.a)*up*smoothstep(.25,.9,uWet)*step(vW.y,1.5); if(sk==14||sk==15||sk==8) pud=0.; // grass, carpet and cloth soak it up: no mirror puddles on a lawn
#ifdef USE_COLOR
 if(vColor.g>vColor.r*1.1&&vColor.g>vColor.b*1.2) pud=0.;
#endif
 diffuseColor.rgb*=mix(1.,.62,w)*mix(1.,.85,pud); sB=vec4(mix(.38,.05,pud),w,0.,0.); } }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=clamp(mix(roughnessFactor,sB.x,sB.y)*(1.+(sD.a-.5)*2.*sB.w),.04,1.);',
      )
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=max(metalnessFactor,sB.z);')
      .replace(
        '#include <normal_fragment_maps>',
        DETAIL
          ? `#include <normal_fragment_maps>
{ vec2 dn=(sD.xy-.5)*2.*sA.y*(1.-pud); vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(sU),s1=dFdy(sU); vec3 q1p=cross(q1,normal),q0p=cross(normal,q0),tT=q1p*s0.x+q0p*s1.x,tB=q1p*s0.y+q0p*s1.y; float dd=max(dot(tT,tT),dot(tB,tB)); if(dd>1e-30) normal=normalize(normal+(tT*dn.x+tB*dn.y)*inversesqrt(dd)*faceDirection); }`
          : '#include <normal_fragment_maps>',
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
if(uRoof>.5){ float dn=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz); reflectedLight.indirectDiffuse*=mix(vec3(.90,.845,.77),vec3(.80,.81,.825),dn*.5+.5); reflectedLight.indirectSpecular*=.6; reflectedLight.directSpecular*=smoothstep(-1.,-.4,dn); }`,
      );
  };
  m.customProgramCacheKey = () => 'painted' + G + all;
  return m;
}
/** A soft dark round patch for the floor under something that can be pushed about: add it to the thing's own group, at its foot. r: radius in metres, k: how dark. One draw call each, so only for a handful of things; whatever stands still gets its patch from gfx.js by itself. */
let blobM = null;
export function blob(r = 0.5, k = 0.6) {
  const g = new T.RingGeometry(0, r, LOW ? 10 : 16, 2);
  g.rotateX(-PI / 2);
  const n = g.attributes.position.count,
    c = new Float32Array(n * 4),
    per = n / 3;
  if (TIER === 'high') k = 1 - (1 - k) ** 2;
  /* mixed in before the tone curve there: see the patches in gfx.js */ for (let i = 0; i < n; i++)
    c.set([0.03, 0.03, 0.04, [k, k * 0.8, 0][Math.floor(i / per)]], i * 4);
  g.setAttribute('color', new T.BufferAttribute(c, 4));
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  const m = new T.Mesh(
    g,
    (blobM ??= new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -6,
    })),
  );
  m.renderOrder = 1;
  m.name = 'blob';
  return m;
}
export function canvas(w, h, draw) {
  const c = document.createElement('canvas'),
    k = LOW ? Math.min(1, 512 / Math.max(w, h)) : 1;
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const g = c.getContext('2d');
  g.scale(c.width / w, c.height / h);
  draw(g, w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = LOW ? 4 : 8;
  return t;
}
export function sign(text, w, h, { bg = '#1d2b28', fg = '#fff', sub = '', size = 0.52, glow = 0.25, thick = 0 } = {}) {
  const t = canvas(Math.round((128 * w) / h), 128, (g, W, H) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let s = H * size;
    do {
      g.font = `800 ${s}px Archivo, Arial, sans-serif`;
      s *= 0.94;
    } while (g.measureText(text).width > W * 0.9);
    g.fillText(text, W / 2, H * (sub ? 0.4 : 0.53));
    if (sub) {
      g.font = `600 ${H * 0.2}px Archivo, Arial, sans-serif`;
      g.globalAlpha = 0.8;
      g.fillText(sub, W / 2, H * 0.78);
    }
  });
  let geo;
  if (thick) {
    geo = prism(
      roundRect(w, h, Math.min(w, h) * 0.12)
        .getPoints(LOW ? 3 : 8)
        .map((p) => [p.x, p.y]),
      thick,
      0.004,
    );
    geo.rotateX(PI / 2);
    geo.translate(0, 0, 0);
    const p = geo.attributes.position,
      u = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) u.setXY(i, clamp(p.getX(i) / w + 0.5, 0.01, 0.99), clamp(p.getY(i) / h + 0.5, 0.01, 0.99));
  } else geo = new T.PlaneGeometry(w, h);
  return new T.Mesh(geo, new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: glow, roughness: 0.6 }));
}
/** Text on a plate with rounded, bevelled corners and real thickness, one draw call. Same settings as sign(). Back of the plate at z = 0. */
export const plate = (text, w, h, o = {}) => sign(text, w, h, { thick: 0.012, glow: 0, ...o });
export const roundRect = (w, d, r) => {
  const s = new T.Shape(),
    x = w / 2,
    y = d / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  s.lineTo(x, y - r);
  s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y);
  s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-x, -y + r);
  s.absarc(-x + r, -y + r, r, Math.PI, 1.5 * Math.PI);
  return s;
};
export const slab = (w, d, r, h) => {
  if (!LOW)
    return prism(
      roundRect(w, d, r)
        .getPoints(8)
        .map((p) => [p.x, -p.y]),
      h,
      Math.min(0.006, h * 0.35),
    );
  const g = new T.ExtrudeGeometry(roundRect(w, d, r), { depth: h, bevelEnabled: false, curveSegments: 8 });
  g.rotateX(-Math.PI / 2);
  return g;
};

/** Leaf material and crown builder. crown([{p: Vector3, r, f}], cardsPerBlob, cardSize, tint) -> geometry for leafMaterial(). */
export function foliage() {
  const leafT = canvas(256, 256, (g, W) => {
    g.clearRect(0, 0, W, W);
    for (let i = 0; i < 95; i++) {
      const a = rnd() * 6.28,
        r = Math.sqrt(rnd()) * 104,
        x = 128 + Math.cos(a) * r,
        y = 128 + Math.sin(a) * r;
      g.save();
      g.translate(x, y);
      g.rotate(rnd() * 6.28);
      g.fillStyle = `hsl(${R(78, 108)},${R(34, 52)}%,${R(38, 74)}%)`;
      g.beginPath();
      g.ellipse(0, 0, R(12, 19), R(5, 8), 0, 0, 6.3);
      g.fill();
      g.restore();
    }
  });
  const leafM = new T.MeshStandardMaterial({
    map: leafT,
    alphaTest: 0.45,
    side: T.DoubleSide,
    roughness: 0.75,
    vertexColors: true,
    envMapIntensity: 0.6,
  });
  leafM.onBeforeCompile = (s) => {
    s.uniforms.uTime = U.time;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfloat wq=position.x*.7+position.z*.9;transformed+=vec3(sin(uTime*1.3+wq),sin(uTime*1.7+wq*1.3)*.5,cos(uTime*1.1+wq))*.05;',
      );
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal=normalize(vNormal);',
    );
  };
  function crown(blobs, n, size, tint) {
    const p = [],
      nn = [],
      uv = [],
      c = [],
      idx = [];
    const C = new T.Color();
    const mid = blobs.reduce((s, q) => s.add(q.p), V(0, 0, 0)).divideScalar(blobs.length);
    for (const q of blobs)
      for (let i = 0; i < n; i++) {
        const d = V(R(-1, 1), R(-0.7, 1), R(-1, 1)).normalize(),
          at = q.p.clone().add(
            d
              .clone()
              .multiply(V(q.r, q.r * q.f, q.r))
              .multiplyScalar(R(0.65, 1)),
          ),
          nrm = at
            .clone()
            .sub(mid)
            .setY((at.y - mid.y) * 2.2 + 1)
            .normalize(),
          u = V(R(-1, 1), R(-0.5, 0.5), R(-1, 1)).normalize(),
          w = d
            .clone()
            .lerp(V(0, 1, 0), 0.5)
            .cross(u)
            .normalize(),
          s = size * R(0.75, 1.25),
          k = p.length / 3;
        C.set(tint).multiplyScalar(R(0.75, 1.15) * (0.62 + 0.45 * clamp((d.y + 0.7) / 1.7, 0, 1)));
        for (const [a, e] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          p.push(at.x + (u.x * a + w.x * e) * s, at.y + (u.y * a + w.y * e) * s, at.z + (u.z * a + w.z * e) * s);
          nn.push(nrm.x, nrm.y, nrm.z);
          uv.push(a / 2 + 0.5, e / 2 + 0.5);
          c.push(C.r, C.g, C.b);
        }
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    g.setIndex(idx);
    return g;
  }
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: leafT, alphaTest: 0.45 });
  return { leafM, crown, depth };
}
/** A copy of a material with its shader changes. material.clone() alone loses them (rain, wear, glow). */
export const twin = (m) => {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile;
  c.customProgramCacheKey = m.customProgramCacheKey;
  return c;
};
