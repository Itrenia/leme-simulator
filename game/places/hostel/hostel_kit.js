// Tools shared by hostel.js and sports.js: fast flat quads, wall frames, and one glass material whose windows light up at night.
import * as T from '../../engine/three.module.min.js';
import { Build, canvas } from '../../engine/kit.js';
import { inside } from '../../engine/plan.js';
const cols = new Map(),
  col = (c) => cols.get(c) ?? cols.set(c, new T.Color(c)).get(c);
/** Build with quick quads and triangles. Points are [x, y, z]; n = the side it is seen from. */
export class Fast extends Build {
  tri(color, a, b, c, n, k = 1) {
    const C = col(color),
      ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2];
    let x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    const l = Math.hypot(x, y, z) || 1;
    x /= l;
    y /= l;
    z /= l;
    if (n && x * n[0] + y * n[1] + z * n[2] < 0) {
      [b, c] = [c, b];
      x = -x;
      y = -y;
      z = -z;
    }
    this.p.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) {
      this.n.push(x, y, z);
      this.c.push(C.r * k, C.g * k, C.b * k);
    }
    return this;
  }
  quad(color, a, b, c, d, n, k = 1) {
    return this.tri(color, a, b, c, n, k).tri(color, a, c, d, n, k);
  }
  /** Flat polygon at height y, seen from above (up = 1) or below (-1). */
  flat(color, poly, y, up = 1, k = 1) {
    const v = poly.map((p) => new T.Vector2(p[0], p[1]));
    for (const f of T.ShapeUtils.triangulateShape(v, [])) this.tri(color, ...f.map((i) => [poly[i][0], y, poly[i][1]]), [0, up, 0], k);
    return this;
  }
}
export const TILE = { dark: 0, curtain: 1, blind: 2, desk: 3, louvre: 4, wall: 5, blue: 6, lamp: 7 };
/** Panes from one picture. lit = the hour the light goes off (0 = never on). */
export class Panes {
  constructor() {
    this.p = [];
    this.n = [];
    this.uv = [];
    this.l = [];
  }
  quad(tile, a, b, c, d, n, lit = 0, ru = 1, rv = 1) {
    const u0 = (tile % 4) / 4 + 0.002,
      v0 = 1 - (Math.floor(tile / 4) + 1) / 2 + 0.004,
      u1 = u0 + 0.246 * ru,
      v1 = v0 + 0.492 * rv;
    const f = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
      g = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      h = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
      P = [a, b, c, a, c, d],
      O = [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v0],
        [u1, v1],
        [u0, v1],
      ],
      I = f * n[0] + g * n[1] + h * n[2] < 0 ? [0, 2, 1, 3, 5, 4] : [0, 1, 2, 3, 4, 5];
    for (const i of I) {
      this.p.push(...P[i]);
      this.n.push(...n);
      this.uv.push(...O[i]);
      this.l.push(lit);
    }
  }
  mesh(mat) {
    const g = new T.BufferGeometry();
    for (const [k, a, s] of [
      ['position', this.p, 3],
      ['normal', this.n, 3],
      ['uv', this.uv, 2],
      ['lit', this.l, 1],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(a, s));
    const m = new T.Mesh(g, mat);
    m.receiveShadow = true;
    return m;
  }
}
let glass = null;
export function glassMat(ctx) {
  if (glass) return glass;
  const map = canvas(1024, 512, (g) => {
    const S = 256,
      FR = '#1c1f23',
      tile = (i, f) => {
        g.save();
        g.translate((i % 4) * S, Math.floor(i / 4) * S);
        g.beginPath();
        g.rect(0, 0, S, S);
        g.clip();
        f();
        g.restore();
      };
    const pane = (a, b) => {
        const q = g.createLinearGradient(0, 0, S * 0.7, S);
        q.addColorStop(0, a);
        q.addColorStop(1, b);
        g.fillStyle = q;
        g.fillRect(0, 0, S, S);
      },
      frame = () => {
        g.strokeStyle = FR;
        g.lineWidth = 20;
        g.strokeRect(0, 0, S, S);
        g.lineWidth = 11;
        g.beginPath();
        g.moveTo(S / 2, 0);
        g.lineTo(S / 2, S);
        g.moveTo(0, S * 0.74);
        g.lineTo(S, S * 0.74);
        g.stroke();
      };
    tile(0, () => {
      pane('#7690a6', '#465a6c');
      frame();
    });
    tile(1, () => {
      pane('#7690a6', '#465a6c');
      g.fillStyle = '#b9b3a4';
      g.fillRect(0, 0, S * 0.42, S);
      g.fillStyle = '#a49e90';
      for (let i = 0; i < 7; i++) g.fillRect(i * 16, 0, 5, S);
      frame();
    });
    tile(2, () => {
      pane('#6f889c', '#425464');
      g.fillStyle = '#c9c7bf';
      g.fillRect(0, 0, S, S * 0.55);
      g.fillStyle = '#aeaca4';
      for (let i = 0; i < 9; i++) g.fillRect(0, i * 16, S, 4);
      frame();
    });
    tile(3, () => {
      pane('#7a95aa', '#485c6e');
      g.fillStyle = '#26303a';
      g.fillRect(20, 170, 90, 90);
      g.fillStyle = '#8f7a5c';
      g.fillRect(150, 150, 70, 20);
      g.fillStyle = '#c86a4a';
      g.fillRect(156, 90, 34, 44);
      frame();
    });
    tile(4, () => {
      g.fillStyle = '#5b5e64';
      g.fillRect(0, 0, S, S);
      for (let i = 0; i < 16; i++) {
        g.fillStyle = '#3f4247';
        g.fillRect(0, i * 16, S, 6);
        g.fillStyle = '#74777c';
        g.fillRect(0, i * 16 + 6, S, 2);
      }
    });
    tile(5, () => {
      pane('#2b3540', '#1a2129');
      g.strokeStyle = '#6b7076';
      g.lineWidth = 3;
      g.beginPath();
      for (let i = 1; i < 4; i++) {
        g.moveTo(i * 64, 0);
        g.lineTo(i * 64, S);
      }
      g.moveTo(0, S / 2);
      g.lineTo(S, S / 2);
      g.stroke();
    });
    tile(6, () => {
      pane('#3f86ad', '#1d5675');
      g.fillStyle = 'rgba(255,255,255,.10)';
      g.beginPath();
      g.moveTo(40, S);
      g.lineTo(120, 0);
      g.lineTo(180, 0);
      g.lineTo(100, S);
      g.fill();
      g.strokeStyle = FR;
      g.lineWidth = 6;
      g.beginPath();
      for (let i = 0; i < 5; i++) {
        g.moveTo(i * 64, 0);
        g.lineTo(i * 64, S);
      }
      g.moveTo(0, 60);
      g.lineTo(S, 60);
      g.stroke();
    });
    tile(7, () => {
      g.fillStyle = '#f4f1e8';
      g.fillRect(0, 0, S, S);
    });
  });
  const uH = { value: 12 },
    uN = { value: 0 };
  (ctx.onNight ??= []).push((n, h) => {
    uN.value = n;
    uH.value = h % 24 < 7 ? (h % 24) + 24 : h % 24;
  });
  glass = new T.MeshStandardMaterial({ map, roughness: 0.14, metalness: 0.35, envMapIntensity: 1.5 });
  glass.onBeforeCompile = (s) => {
    s.uniforms.uH = uH;
    s.uniforms.uN = uN;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float lit;varying float vL;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=lit;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uH,uN;varying float vL;')
      .replace(
        '#include <emissivemap_fragment>',
        'float lu=dot(diffuseColor.rgb,vec3(.33)),on=step(uH,vL)*smoothstep(.25,.6,uN);totalEmissiveRadiance+=mix(vec3(1.,.62,.3),vec3(1.,.86,.66),fract(vL*7.3))*on*smoothstep(.016,.05,lu)*(.2+lu*1.);',
      );
  };
  glass.customProgramCacheKey = () => 'hostelglass';
  return glass;
}
/** A wall from a to b: s runs along it, y up, d = metres out of the wall. */
export function frame(a, b, poly) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    tx = (b[0] - a[0]) / L,
    tz = (b[1] - a[1]) / L,
    mx = (a[0] + b[0]) / 2,
    mz = (a[1] + b[1]) / 2;
  let nx = tz,
    nz = -tx;
  if (inside(poly, mx + nx * 0.2, mz + nz * 0.2)) {
    nx = -nx;
    nz = -nz;
  }
  const at = (s, y, d) => [a[0] + tx * s + nx * d, y, a[1] + tz * s + nz * d],
    N = [nx, 0, nz],
    T1 = [tx, 0, tz],
    T0 = [-tx, 0, -tz];
  return {
    L,
    at,
    N,
    T1,
    T0,
    h: Math.atan2(nx, nz),
    r: Math.atan2(-tz, tx),
    face: (B, c, s0, s1, y0, y1, d, k) => B.quad(c, at(s0, y0, d), at(s1, y0, d), at(s1, y1, d), at(s0, y1, d), N, k),
    pane: (G, t, s0, s1, y0, y1, d, lit, ru, rv) => G.quad(t, at(s0, y0, d), at(s1, y0, d), at(s1, y1, d), at(s0, y1, d), N, lit, ru, rv),
    side: (B, c, s, y0, y1, d0, d1, dir, k) => B.quad(c, at(s, y0, d0), at(s, y0, d1), at(s, y1, d1), at(s, y1, d0), dir > 0 ? T1 : T0, k),
    lid: (B, c, s0, s1, y, d0, d1, up, k) => B.quad(c, at(s0, y, d0), at(s1, y, d0), at(s1, y, d1), at(s0, y, d1), [0, up, 0], k),
    /** faces: f front, t top, b bottom, s both sides */
    box(B, c, s0, s1, y0, y1, d0, d1, faces = 'ftbs', k = 1) {
      if (faces.includes('f')) this.face(B, c, s0, s1, y0, y1, d1, k);
      if (faces.includes('t')) this.lid(B, c, s0, s1, y1, d0, d1, 1, k);
      if (faces.includes('b')) this.lid(B, c, s0, s1, y0, d0, d1, -1, k);
      if (faces.includes('s')) {
        this.side(B, c, s0, y0, y1, d0, d1, -1, k);
        this.side(B, c, s1, y0, y1, d0, d1, 1, k);
      }
    },
  };
}
