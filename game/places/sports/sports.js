// The sports side: sports centre, 50 m pool, running track with football field, two tennis courts.
import { painted, canvas, U } from '../../engine/kit.js';
import { Fast, Panes, TILE, glassMat, frame } from '../hostel/hostel_kit.js';
import { tame, figs, vacant } from './sports_kit.js';
import { hall } from './sports_hall.js';
import { football } from './sports_ball.js';
import { swimming, track } from './sports_swim.js';
import { pullups } from './sports_climb.js';
import { cooler, vending } from '../landscape/landscape_toys.js';
export const part = { kind: 'place', order: 50, title: 'the sports centre', weight: 2, first: true, detail: 0.8 };
export default function (ctx, { T, PLAN }) {
  const kids = ctx.scene.children.length,
    { spot, person } = tame(ctx);
  figs(ctx);
  let sd = 9187;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647,
    R = (a, b) => a + rnd() * (b - a),
    pick = (a) => a[Math.floor(rnd() * a.length)],
    V = (x, y, z) => new T.Vector3(x, y, z),
    clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const B = new Fast(),
    S = new Fast(),
    L = new Fast(),
    G = new Panes(),
    net = { p: [], uv: [], n: [] };
  // ---------------------------------------------------------------- two frames. pool: u along the lanes (south-east), v away from the sports centre. track: a along the straight (north-east), b away from the sports centre
  const C0 = PLAN.centre(PLAN.POOL),
    ul = Math.hypot(PLAN.POOL[3][0] - PLAN.POOL[0][0], PLAN.POOL[3][1] - PLAN.POOL[0][1]),
    ux = (PLAN.POOL[3][0] - PLAN.POOL[0][0]) / ul,
    uz = (PLAN.POOL[3][1] - PLAN.POOL[0][1]) / ul,
    pr = Math.atan2(-uz, ux),
    pw = (u, v) => [C0[0] + ux * u + uz * v, C0[1] + uz * u - ux * v],
    pu = (x, z) => [(x - C0[0]) * ux + (z - C0[1]) * uz, (x - C0[0]) * uz - (z - C0[1]) * ux];
  const TR = PLAN.TRACK,
    ax = Math.sin(TR.axis),
    az = Math.cos(TR.axis),
    tr = Math.atan2(-az, ax),
    tw = (a, b) => [TR.c[0] + ax * a - az * b, TR.c[1] + az * a + ax * b];
  const y3 = (p, y) => [p[0], y, p[1]],
    pb = (c, u, y, v, w, h, d, k) => {
      const p = pw(u, v);
      (k ?? B).box(c, p[0], y, p[1], w, h, d, pr);
    },
    tb = (c, a, y, b, w, h, d) => {
      const p = tw(a, b);
      B.box(c, p[0], y, p[1], w, h, d, tr);
    },
    p3 = (u, y, v) => {
      const p = pw(u, v);
      return V(p[0], y, p[1]);
    },
    t3 = (a, y, b) => {
      const p = tw(a, b);
      return V(p[0], y, p[1]);
    },
    rect = (f, a0, a1, b0, b1) => [f(a0, b0), f(a1, b0), f(a1, b1), f(a0, b1)];
  const stripe = (f, a0, b0, a1, b1, w, y, c = '#f1efe8') => {
      const l = Math.hypot(a1 - a0, b1 - b0) || 1,
        nx = ((-(b1 - b0) / l) * w) / 2,
        nz = (((a1 - a0) / l) * w) / 2;
      L.quad(c, y3(f(a0 + nx, b0 + nz), y), y3(f(a1 + nx, b1 + nz), y), y3(f(a1 - nx, b1 - nz), y), y3(f(a0 - nx, b0 - nz), y), [0, 1, 0]);
    },
    arc = (f, a, b, r, t0, t1, w, y, c, n = 24) => {
      for (let i = 0; i < n; i++) {
        const p = t0 + ((t1 - t0) * i) / n,
          q = t0 + ((t1 - t0) * (i + 1)) / n;
        stripe(f, a + Math.cos(p) * r, b + Math.sin(p) * r, a + Math.cos(q) * r, b + Math.sin(q) * r, w, y, c);
      }
    };
  const mesh = (a, b, y0, y1, k = 1) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) * k,
      h = (y1 - y0) * k,
      P = [y3(a, y0), y3(b, y0), y3(b, y1), y3(a, y1)],
      q = [
        [0, 0],
        [l, 0],
        [l, h],
        [0, h],
      ];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      net.p.push(...P[i]);
      net.uv.push(...q[i]);
      net.n.push(0, 1, 0);
    }
  };
  const fence = (f, a0, b0, a1, b1, h, y = 0, gap = null, solid = true) => {
    const l = Math.hypot(a1 - a0, b1 - b0),
      at = (s) => f(a0 + ((a1 - a0) * s) / l, b0 + ((b1 - b0) * s) / l);
    for (const [s, e] of gap
      ? [
          [0, gap[0]],
          [gap[1], l],
        ]
      : [[0, l]]) {
      if (e - s < 0.1) continue;
      const p = at(s),
        q = at(e);
      mesh(p, q, y + 0.05, y + h);
      for (const t of h > 2.5 ? [0.03, h * 0.5, h] : [h]) B.bar('#6d7377', V(p[0], y + t, p[1]), V(q[0], y + t, q[1]), 0.03, 4);
      const n = Math.max(1, Math.round((e - s) / 3));
      for (let i = 0; i <= n; i++) {
        const c = at(s + ((e - s) * i) / n);
        B.cyl('#6d7377', c[0], y, c[1], 0.04, h, 0.04, 5);
      }
      if (solid) ctx.wall(p[0], p[1], q[0], q[1], 0.12, 0, y + h, false);
    }
  };
  // ================================================================ TRACK
  const h2 = TR.straight / 2,
    stad = (r, n = 26) => {
      const o = [];
      for (const s of [1, -1])
        for (let i = 0; i <= n; i++) {
          const t = -Math.PI / 2 + (i / n) * Math.PI;
          o.push([s * (h2 + Math.cos(t) * r), s * Math.sin(t) * r]);
        }
      return o;
    };
  const ring = (K, r0, r1, y, c) => {
    const a = stad(r0),
      b = stad(r1);
    a.forEach((p, i) => {
      const j = (i + 1) % a.length;
      K.quad(c, y3(tw(...a[i]), y), y3(tw(...a[j]), y), y3(tw(...b[j]), y), y3(tw(...b[i]), y), [0, 1, 0]);
    });
  };
  ring(S, TR.r0, TR.r1, 0.05, '#a8432e');
  const LW = (TR.r1 - TR.r0) / 8;
  for (let i = 0; i <= 8; i++) ring(L, TR.r0 + i * LW - 0.03, TR.r0 + i * LW + 0.03, 0.065, '#efece2');
  ring(S, TR.r0 - 0.35, TR.r0, 0.07, '#c9c8c0');
  stripe(tw, h2, -TR.r0, h2, -TR.r1, 0.09, 0.066);
  for (let i = 0; i < 8; i++) {
    const r = TR.r0 + (i + 0.5) * LW,
      t = -Math.PI / 2 + (i * 7.67) / r,
      c = Math.cos(t),
      s = Math.sin(t);
    stripe(tw, h2 + c * (r - LW / 2), s * (r - LW / 2), h2 + c * (r + LW / 2), s * (r + LW / 2), 0.08, 0.066);
    stripe(tw, -h2 + 2, -r + LW / 2, -h2 + 2, -r - LW / 2, 0.08, 0.066);
  }
  S.flat('#a09e97', PLAN.inset(PLAN.SRC.outer, -0.4), 0.045, 1);
  const field = [...stad(TR.r0 - 0.4, 14)].map((p) => tw(...p));
  {
    const K = new Fast();
    K.flat('#ffffff', field, 0.045, 1);
    for (let i = 0; i < 10; i++) K.flat(i % 2 ? '#c4d6b4' : '#ffffff', rect(tw, -50 + i * 10, -40 + i * 10, -32, 32), 0.055, 1);
    const g = K.geo(),
      P = g.attributes.position,
      uv = new Float32Array(P.count * 2),
      m0 = ctx.land?.grass?.material;
    for (let i = 0; i < P.count; i++) {
      uv[i * 2] = P.getX(i) / 5;
      uv[i * 2 + 1] = P.getZ(i) / 5;
    }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    const m = new T.MeshStandardMaterial({
      map: m0?.map ?? null,
      color: '#e6f2d2',
      roughness: 1,
      envMapIntensity: 0.5,
      vertexColors: true,
    });
    if (m0) {
      m.onBeforeCompile = m0.onBeforeCompile;
      m.customProgramCacheKey = () => 'leme-field';
    }
    const f = new T.Mesh(g, m);
    f.receiveShadow = true;
    ctx.scene.add(f);
  }
  {
    const w = 0.12,
      y = 0.07,
      X = 50,
      Z = 32;
    for (const s of [-1, 1]) {
      stripe(tw, -X, s * Z, X, s * Z, w, y);
      stripe(tw, s * X, -Z, s * X, Z, w, y);
      for (const [d, b] of [
        [16.5, 20.16],
        [5.5, 9.16],
      ]) {
        stripe(tw, s * (X - d), -b, s * (X - d), b, w, y);
        for (const q of [-1, 1]) stripe(tw, s * X, q * b, s * (X - d), q * b, w, y);
      }
      arc(tw, s * (X - 11), 0, 0.12, 0, 6.29, 0.2, y, undefined, 8);
      const t = Math.acos(5.5 / 9.15),
        m = s > 0 ? Math.PI : 0;
      arc(tw, s * (X - 11), 0, 9.15, m - t, m + t, w, y, undefined, 14);
      for (const q of [-1, 1]) {
        arc(
          tw,
          s * X,
          q * Z,
          1,
          s > 0 ? (q > 0 ? Math.PI : Math.PI / 2) : q > 0 ? -Math.PI / 2 : 0,
          s > 0 ? (q > 0 ? 1.5 * Math.PI : Math.PI) : q > 0 ? 0 : Math.PI / 2,
          w,
          y,
          undefined,
          5,
        );
        const c = tw(s * X, q * Z);
        B.cyl('#e9e7de', c[0], 0, c[1], 0.025, 1.5, 0.025, 5);
        B.quad('#e4532d', [c[0], 1.5, c[1]], [c[0] + 0.4, 1.4, c[1]], [c[0] + 0.4, 1.25, c[1]], [c[0], 1.15, c[1]], [0, 0, 1]);
      }
      const gl = 3.66,
        pst = '#f4f3ee';
      for (const q of [-gl, gl]) {
        B.bar(pst, t3(s * X, 0, q), t3(s * X, 2.44, q), 0.06, 8);
        B.bar(pst, t3(s * X, 2.44, q), t3(s * (X + 1), 2.3, q), 0.03, 5);
        B.bar(pst, t3(s * (X + 1), 2.3, q), t3(s * (X + 2), 0, q), 0.03, 5);
        const c = tw(s * X, q);
        ctx.disc(c[0], c[1], 0.12, 0, 2.4);
      }
      B.bar(pst, t3(s * X, 2.44, -gl), t3(s * X, 2.44, gl), 0.06, 8);
      mesh(tw(s * (X + 1.6), -gl), tw(s * (X + 1.6), gl), 0, 2.3, 1.4);
      for (const q of [-gl, gl]) mesh(tw(s * X, q), tw(s * (X + 1.6), q), 0, 2.3, 1.4);
      const c = tw(s * (X + 1.6), 0);
      ctx.rbox(c[0], c[1], 0.15, gl * 2, tr, 0, 2.2);
    }
    stripe(tw, 0, -Z, 0, Z, w, y);
    arc(tw, 0, 0, 9.15, 0, Math.PI * 2, w, y, undefined, 40);
    arc(tw, 0, 0, 0.12, 0, 6.29, 0.2, y, undefined, 8);
  }
  // long jump pit, dugouts, stretching bars, benches
  S.flat('#a8432e', rect(tw, -30, 8, TR.r1 + 2, TR.r1 + 3.3), 0.05, 1);
  S.flat('#d9c79c', rect(tw, 8, 16, TR.r1 + 1.3, TR.r1 + 4), 0.06, 1);
  for (const b of [1.2, 4.1]) tb('#dcd9cf', 12, 0, TR.r1 + b, 8.3, 0.12, 0.2);
  for (const a of [-14, 14]) {
    const p = tw(a, TR.r0 - 2.6);
    tb('#3c6f8f', a, 0.45, TR.r0 - 2.4, 5, 0.08, 0.5);
    tb('#50555a', a, 0, TR.r0 - 2.1, 5.2, 2, 0.06);
    tb('#50555a', a, 2, TR.r0 - 2.7, 5.4, 0.08, 1.4);
    for (const q of [-2.6, 2.6]) tb('#50555a', a + q, 0, TR.r0 - 2.7, 0.06, 2, 1.3);
    ctx.rbox(p[0], p[1], 5.2, 1, tr, 0, 2);
  }
  const bars = [-24, -27];
  for (const a of bars) {
    for (const q of [-1.1, 1.1]) B.bar('#c7702a', t3(a + q, 0, -TR.r0 + 3), t3(a + q, a === -24 ? 2.2 : 1.1, -TR.r0 + 3), 0.04, 8);
    B.bar('#d9dcdc', t3(a - 1.1, a === -24 ? 2.2 : 1.1, -TR.r0 + 3), t3(a + 1.1, a === -24 ? 2.2 : 1.1, -TR.r0 + 3), 0.03, 8);
    const p = tw(a, -TR.r0 + 3);
    ctx.rbox(p[0], p[1], 2.3, 0.12, tr, 0, 1.1);
  }
  // floodlights
  const flood = [
    [-46, -50],
    [58, -53.2],
    [-40, 50.5],
    [40, 50.5],
  ];
  for (const [a, b] of flood) {
    const p = tw(a, b);
    if (PLAN.inside(PLAN.SRC.outer, ...p)) continue;
    B.cyl('#8f9698', p[0], 0, p[1], 0.28, 24, 0.14, 8);
    B.box('#4b5054', p[0], 0, p[1], 0.8, 0.7, 0.8, tr);
    ctx.disc(p[0], p[1], 0.45, 0, 4);
    const s = b < 0 ? 1 : -1,
      n = [-az * s * 0.86, -0.5, ax * s * 0.86];
    for (let i = 0; i < 6; i++) {
      const x = a + ((i % 3) - 1) * 1.3,
        y = 22.6 + Math.floor(i / 3) * 1.1,
        at = (o, e) => {
          const q = tw(x + o, b + s * (0.35 - e * 0.25));
          return [q[0], y + e * 0.42, q[1]];
        };
      tb('#3b4044', x, y - 0.45, b, 1.15, 0.9, 0.3);
      G.quad(TILE.lamp, at(-0.5, -1), at(0.5, -1), at(0.5, 1), at(-0.5, 1), n, 22.5);
    }
    tb('#6d7377', a, 23, b - s * 0.2, 4, 0.12, 0.12);
  }
  for (const [a, b] of [
    [0, -41],
    [35, -41],
    [-35, -41],
    [0, 41],
    [35, 41],
    [-35, 41],
    [75, 0],
    [-75, 0],
    [0, 0],
  ]) {
    const p = tw(a, b);
    ctx.lamp(p[0], 9, p[1], 230, 34, '#eef3ff', 0);
  }
  // ================================================================ POOL. The deck is 25 cm above the ground, the water lies in it
  const DY = 0.25,
    WU = 25,
    W0 = -9,
    W1 = 9.4,
    D0 = -23.8,
    D1 = 14.6,
    DU = 31.5;
  S.flat('#cfcdc6', rect(pw, -DU, DU, D0, W0), DY, 1);
  S.flat('#cfcdc6', rect(pw, -DU, DU, W1, D1), DY, 1);
  for (const s of [-1, 1]) S.flat('#cfcdc6', rect(pw, ...(s < 0 ? [-DU, -WU] : [WU, DU]), W0, W1), DY, 1);
  ctx.floor(rect(pw, -DU, DU, D0, D1), DY, { name: 'pool deck' });
  for (const [a0, b0, a1, b1] of [
    [-DU, D0, DU, D0],
    [-DU, D1, DU, D1],
    [-DU, D0, -DU, D1],
    [DU, D0, DU, D1],
  ]) {
    const p = pw(a0, b0),
      q = pw(a1, b1);
    for (const s of [1, -1]) B.quad('#8f918f', y3(p, 0), y3(q, 0), y3(q, DY), y3(p, DY), [(q[1] - p[1]) * s, 0, -(q[0] - p[0]) * s]);
  }
  for (let u = -DU + 1.5; u < DU; u += 1.5) {
    stripe(pw, u, -14, u, W0 - 0.7, 0.03, DY + 0.012, '#a9a8a3');
    stripe(pw, u, W1 + 0.7, u, D1, 0.03, DY + 0.012, '#a9a8a3');
  }
  for (let v = -13; v < -10; v += 1.5) stripe(pw, -DU, v, DU, v, 0.03, DY + 0.012, '#a9a8a3');
  for (let k = 0; k < 46; k++) {
    const u = R(-30, 29),
      v = pick([-13.4, -12.2, -11, 11.5, 13]);
    stripe(pw, u, v, u + 0.9, v, 0.1, DY + 0.014, '#85868a');
  }
  for (const [a0, b0, a1, b1] of [
    [-WU - 0.3, W0 - 0.3, WU + 0.3, W0 - 0.3],
    [-WU - 0.3, W1 + 0.3, WU + 0.3, W1 + 0.3],
    [-WU - 0.3, W0 - 0.3, -WU - 0.3, W1 + 0.3],
    [WU + 0.3, W0 - 0.3, WU + 0.3, W1 + 0.3],
  ]) {
    stripe(pw, a0, b0, a1, b1, 0.6, DY + 0.016, '#ddd2b6');
  }
  for (const [a0, b0, a1, b1, n] of [
    [-WU, W0, WU, W0, 1],
    [-WU, W1, WU, W1, -1],
  ]) {
    const p = pw(a0, b0),
      q = pw(a1, b1);
    B.quad('#2a62a8', y3(p, 0.05), y3(q, 0.05), y3(q, DY + 0.01), y3(p, DY + 0.01), [uz * n, 0, -ux * n]);
  }
  for (const s of [-1, 1]) {
    const p = pw(s * WU, W0),
      q = pw(s * WU, W1);
    B.quad('#2a62a8', y3(p, 0.05), y3(q, 0.05), y3(q, DY + 0.01), y3(p, DY + 0.01), [-ux * s, 0, -uz * s]);
  }
  {
    const p = pw(0, (W0 + W1) / 2);
    ctx.rbox(p[0], p[1], WU * 2, W1 - W0, pr, 0, 1, false);
  }
  const uni = {
    ...T.UniformsUtils.clone(T.UniformsLib.fog),
    uTime: U.time,
    uDay: U.day,
    uDusk: U.dusk,
    uSun: U.sun,
    uDip: { value: new T.Vector3(0, 0, -99) },
  };
  const water = new T.Mesh(
    new T.PlaneGeometry(WU * 2, W1 - W0).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      fog: true,
      uniforms: uni,
      vertexShader: `varying vec2 q;varying vec3 e;varying vec3 vw;
#include <fog_pars_vertex>
void main(){q=position.xz;vec4 w=modelMatrix*vec4(position,1.);vw=w.xyz-cameraPosition;e=transpose(mat3(modelMatrix))*vw;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
      fragmentShader: `varying vec2 q;varying vec3 e;varying vec3 vw;uniform float uTime,uDay,uDusk;uniform vec3 uSun,uDip;
#include <common>
#include <fog_pars_fragment>
float ca(vec2 p,float t){vec2 i=p;float c=1.;for(int n=0;n<4;n++){float s=t*(1.-3.5/float(n+1));i=p+vec2(cos(s-i.x)+sin(s+i.y),sin(s-i.y)+cos(s+i.x));c+=1./length(vec2(p.x/(sin(i.x+s)/.005),p.y/(cos(i.y+s)/.005)));}c/=4.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}
void main(){float t=uTime;vec3 v=normalize(e);vec2 g=vec2(sin(q.x*2.1+t*1.3+sin(q.y*1.7))+.6*sin(q.x*5.3-t*2.1+q.y*3.1),sin(q.y*2.7-t*1.1+sin(q.x*1.3))+.6*sin(q.y*6.1+t*1.7-q.x*2.3))*.022;
vec2 dq=q-uDip.xy;float dr=length(dq),da=t-uDip.z;if(da<5.)g+=normalize(dq+.001)*sin(dr*7.-da*11.)*.16*exp(-dr*.55)*exp(-da*.7)*step(dr,da*2.4);
vec3 n=normalize(vec3(g.x,1.,g.y)),r=refract(v,n,.75);float dep=1.7;vec2 f=q+r.xz/max(-r.y,.25)*dep;vec2 hs=vec2(25.,9.2);float wall=step(hs.x,abs(f.x))+step(hs.y,abs(f.y));f=clamp(f,-hs,hs);
float lw=2.3,l=abs(mod(f.y+hs.y,lw)-lw*.5),ln=smoothstep(.17,.13,l)*step(abs(f.x),23.);ln=max(ln,step(abs(abs(f.x)-23.),.14)*step(l,.55));vec2 tl=abs(fract(f*2.)-.5);float gl=smoothstep(.46,.49,max(tl.x,tl.y));gl*=clamp(1.-length(e)/45.,0.,1.);
vec3 c=mix(vec3(.015,.47,.62),vec3(.01,.08,.36),ln);c*=1.-gl*.14;c=mix(c,vec3(.02,.36,.54),min(wall,1.)*.8);float k=ca(mod(f*1.15,6.2832)-250.,t*.55);c+=vec3(.45,.8,.75)*min(k,1.2)*.3*uDay*(1.-uDusk*.6);c*=mix(vec3(.9,.98,1.),vec3(1.),.5);
float glow=(1.-uDay);c=c*(.18+.82*uDay)+vec3(.03,.42,.5)*glow*(.35+.65*exp(-abs(abs(f.y)-9.2)*.35))*(1.-ln*.6);
float fr=.03+.97*pow(1.-max(dot(-v,n),0.),5.);vec3 rf=reflect(normalize(vw),vec3(g.x,1.,g.y));float ry=clamp(rf.y,0.,1.);vec3 sk=mix(mix(vec3(.02,.03,.06),vec3(.62,.78,.9),uDay),mix(vec3(.01,.02,.05),vec3(.2,.42,.72),uDay),pow(ry,.5));sk=mix(sk,vec3(.95,.55,.35),uDusk*.55*uDay);c=mix(c,sk,min(fr,.75));vec3 wn=normalize(vec3(g.x*1.6,1.,g.y*1.6));c+=vec3(1.,.95,.85)*pow(max(dot(reflect(normalize(vw),wn),normalize(uSun)),0.),260.)*3.*uDay;
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`,
    }),
  );
  {
    const p = pw(0, (W0 + W1) / 2);
    water.position.set(p[0], DY - 0.09, p[1]);
    water.rotation.y = pr;
  }
  ctx.scene.add(water);
  // lane ropes: half tubes with rings of colour
  for (let k = 1; k < 8; k++) {
    const v = W0 + k * 2.3,
      c1 = k % 3 === 1 ? '#e08a14' : k % 3 === 2 ? '#1f8a3c' : '#e08a14',
      y = DY - 0.09;
    const N = 160;
    for (let i = 0; i < N; i++) {
      const a = -WU + (i / N) * WU * 2,
        b = a + (WU * 2) / N,
        m = Math.abs((a + b) / 2),
        c = m > 20 || (m > 9.8 && m < 10.3) ? '#b3202c' : c1,
        kk = i % 2 ? 0.72 : 1.1,
        r = i % 2 ? 0.07 : 0.085;
      const O = [
        [-1, 0],
        [-0.55, 0.85],
        [0.55, 0.85],
        [1, 0],
      ];
      for (let j = 0; j < 3; j++)
        B.quad(
          c,
          y3(pw(a, v + O[j][0] * r), y + O[j][1] * r),
          y3(pw(b, v + O[j][0] * r), y + O[j][1] * r),
          y3(pw(b, v + O[j + 1][0] * r), y + O[j + 1][1] * r),
          y3(pw(a, v + O[j + 1][0] * r), y + O[j + 1][1] * r),
          [uz * (O[j][0] + O[j + 1][0]), O[j][1] + O[j + 1][1], -ux * (O[j][0] + O[j + 1][0])],
          kk,
        );
    }
  }
  for (let k = 0; k < 8; k++) {
    const v = W0 + (k + 0.5) * 2.3,
      u = -WU - 0.75;
    pb('#c9cdce', u, DY, v, 0.35, 0.5, 0.4);
    const p = pw(u + 0.05, v);
    B.box('#3f9fae', p[0], DY + 0.5, p[1], 0.75, 0.07, 0.6, pr, 0, -0.14);
    B.bar('#c9cdce', p3(u + 0.3, DY + 0.3, v - 0.25), p3(u + 0.3, DY + 0.3, v + 0.25), 0.02, 5);
  }
  {
    const p = pw(-WU - 0.75, (W0 + W1) / 2);
    for (let k = 0; k < 8; k++) {
      const q = pw(-WU - 0.75, W0 + (k + 0.5) * 2.3);
      ctx.rbox(q[0], q[1], 0.7, 0.6, pr, 0, 0.85);
    }
  }
  for (const u of [-20, 20]) {
    for (const v of [W0 - 0.75, W1 + 0.75]) {
      const p = pw(u, v);
      B.cyl('#b9c0c2', p[0], DY, p[1], 0.05, 2.1, 0.05, 8);
      ctx.disc(p[0], p[1], 0.1, 0, 2.2);
    }
    let q = null;
    for (let i = 0; i <= 16; i++) {
      const t = i / 16,
        v = W0 - 0.75 + t * (W1 - W0 + 1.5),
        y = DY + 2.05 - Math.sin(t * Math.PI) * 0.16,
        p = p3(u, y, v);
      if (q) B.bar('#e8e6df', q, p, 0.012, 3);
      q = p;
      if (i < 16) {
        const v2 = v + 0.35,
          d = [p3(u, y - 0.02, v2), p3(u, y - 0.02, v2 + 0.42), p3(u, y - 0.42, v2 + 0.33), p3(u, y - 0.42, v2 + 0.09)].map((e) => [
            e.x,
            e.y,
            e.z,
          ]);
        for (const s of [1, -1]) B.quad('#d8404a', ...d, [ux * s, 0, uz * s]);
      }
    }
  }
  for (const [u, v, s] of [
    [-21.5, W0, -1],
    [22, W0, -1],
    [-21.5, W1, 1],
    [22, W1, 1],
  ])
    for (const o of [-0.28, 0.28]) {
      const a = [
        p3(u + o, 0.1, v - s * 0.12),
        p3(u + o, DY + 0.8, v - s * 0.12),
        p3(u + o, DY + 0.95, v + s * 0.2),
        p3(u + o, DY + 0.8, v + s * 0.55),
        p3(u + o, DY, v + s * 0.65),
      ];
      for (let i = 1; i < 5; i++) B.bar('#d5dbdd', a[i - 1], a[i], 0.025, 6);
    }
  const chair = (u, v) => {
    const w = '#dfe3e3';
    for (const o of [-0.4, 0.4]) {
      B.bar(w, p3(u + o, DY, v + 0.75), p3(u + o * 0.8, DY + 2, v + 0.15), 0.03, 6);
      B.bar(w, p3(u + o, DY, v - 0.7), p3(u + o * 0.8, DY + 2, v - 0.3), 0.03, 6);
      B.bar(w, p3(u + o * 0.8, DY + 1.9, v - 0.3), p3(u + o * 0.8, DY + 2.8, v - 0.35), 0.025, 6);
    }
    for (let i = 1; i < 6; i++)
      B.bar(w, p3(u - 0.38, DY + i * 0.33, v + 0.75 - i * 0.1), p3(u + 0.38, DY + i * 0.33, v + 0.75 - i * 0.1), 0.022, 5);
    pb('#f0f0ec', u, DY + 1.95, v - 0.05, 0.75, 0.06, 0.6);
    pb('#f0f0ec', u, DY + 2.3, v - 0.38, 0.7, 0.55, 0.05);
    const g = new T.TorusGeometry(0.3, 0.075, 8, 18),
      p = pw(u + 0.48, v);
    B.add(g, '#e4581e', p[0], DY + 1.15, p[1], pr + Math.PI / 2);
    ctx.rbox(p[0] - ux * 0.48, p[1] - uz * 0.48, 1, 1.5, pr, 0, 2.6);
  };
  chair(-10, W0 - 2.2);
  chair(12, W0 - 2.2);
  // stands: nine steps under the big overhang, rails, side stairs
  const ST0 = -23.4,
    ST1 = -14.6,
    SU0 = -23,
    SU1 = 25,
    RW = 9,
    rd = (ST1 - ST0) / RW;
  for (let i = 0; i < RW; i++) {
    const y = DY + (i + 1) * 0.4,
      v1 = ST1 - i * rd,
      v0 = v1 - rd,
      f0 = pw(SU0, v1),
      f1 = pw(SU1, v1);
    B.quad('#878d92', y3(f0, y - 0.4), y3(f1, y - 0.4), y3(f1, y), y3(f0, y), [uz, 0, -ux]);
    B.quad('#a3a8ab', y3(f0, y), y3(f1, y), y3(pw(SU1, v0), y), y3(pw(SU0, v0), y), [0, 1, 0]);
    for (const u of [SU0, SU1])
      B.quad('#7d8388', y3(pw(u, v1), DY), y3(pw(u, ST0), DY), y3(pw(u, ST0), y), y3(pw(u, v1), y), [
        ux * Math.sign(u),
        0,
        uz * Math.sign(u),
      ]);
    ctx.floor(rect(pw, SU0, SU1, ST0 - 0.4, v1), y, { name: 'stands' });
    for (const u of [-14, -1, 12]) {
      pb('#92989c', u, y - 0.4, v1 + 0.2, 1.3, 0.2, 0.4);
      L.quad(
        '#e3c23c',
        y3(pw(u - 0.65, v1 - 0.02), y + 0.012),
        y3(pw(u + 0.65, v1 - 0.02), y + 0.012),
        y3(pw(u + 0.65, v1 - 0.09), y + 0.012),
        y3(pw(u - 0.65, v1 - 0.09), y + 0.012),
        [0, 1, 0],
      );
    }
  }
  for (const u of [-14, -1, 12])
    for (const [a, b] of [
      [0, 3],
      [3.6, 6.6],
    ]) {
      const A = p3(u + 0.8, DY + 0.4 * (a + 1) + 0.95, ST1 - a * rd - 0.3),
        Z = p3(u + 0.8, DY + 0.4 * (b + 1) + 0.95, ST1 - b * rd - 0.3);
      B.bar('#3a3f44', A, Z, 0.03, 6);
      for (const q of [A, Z]) B.bar('#3a3f44', q, V(q.x, q.y - 0.95, q.z), 0.03, 6);
    }
  {
    const p = pw(SU0, -19),
      q = pw(SU1, -19);
    for (const [u, s] of [
      [SU0, -1],
      [SU1, 1],
    ]) {
      const a = pw(u, ST1 - 1.2),
        b = pw(u, ST0);
      ctx.wall(a[0], a[1], b[0], b[1], 0.1, 0, 0.9, false);
      fence(pw, u, ST1 - 2.6, u, ST0, 1.05, DY + 0.4 * 9 - 0.05, null, false);
    }
  }
  fence(pw, -DU, D0 + 1, -DU, D1, 2.1, DY, [10.2, 13]);
  fence(pw, -DU, D1, DU, D1, 2.1, DY);
  fence(pw, DU, D1, DU, -20, 2.1, DY, [24.6, 27.4]);
  for (const [u, v] of [
    [-22, -12],
    [0, -13],
    [22, -12],
    [-12, 13],
    [12, 13],
  ]) {
    const p = pw(u, v);
    ctx.lamp(p[0], 6, p[1], 30, 20, '#ffe9c4', 0);
  }
  for (const [u, v, c] of [
    [-3, -10.4, '#6a3fa0'],
    [-2.2, -10.7, '#3f8f8a'],
    [6, -10.6, '#6a3fa0'],
  ])
    pb(c, u, DY + 0.02, v, 0.45, 0.05, 0.3);
  for (const [u, i, c] of [
    [3, 0, '#2f3440'],
    [3.7, 0, '#d8604c'],
    [-7, 1, '#3f6d94'],
    [17, 0, '#e3b33f'],
  ])
    pb(c, u, DY + 0.4 * (i + 1), ST1 - i * rd - 0.45, 0.4, 0.28, 0.3);
  // ================================================================ SPORTS CENTRE
  const O = PLAN.SRC.outer,
    n0 = O.length,
    inn = PLAN.inset(O, 5.6),
    base = [pw(-30.4, -24), ...inn.slice(1, 10), pw(25.8, -24)],
    BH = 8.2;
  base.forEach((a, i) => {
    const b = base[(i + 1) % base.length],
      F = frame(a, b, base),
      pool = i === base.length - 1;
    const q = Math.max(1, Math.round(F.L / 6.2)),
      m = F.L / q;
    const gate = i === 4 ? [F.L / 2 - 1.5, F.L / 2 + 1.5] : null;
    if (gate) {
      F.face(B, '#53575b', 0, gate[0], 0, BH, 0);
      F.face(B, '#53575b', gate[1], F.L, 0, BH, 0);
      F.face(B, '#53575b', ...gate, 2.9, BH, 0);
      for (const [q, e] of [
        [0, gate[0]],
        [gate[1], F.L],
      ])
        F.face(B, '#3a3e44', q, e, 0, 0.5, 0.05);
      for (const [q, dir] of [
        [gate[0], 1],
        [gate[1], -1],
      ])
        F.side(B, '#53575b', q, 0, 2.9, -0.36, 0, dir);
      F.lid(B, '#53575b', ...gate, 2.9, -0.36, 0, -1);
    } else {
      F.face(B, pool ? '#dedcd6' : '#53575b', 0, F.L, 0, BH, 0);
      F.face(B, '#3a3e44', 0, F.L, 0, pool ? 5.1 : 0.5, 0.05);
    }
    if (pool) {
      for (let s = 1.5; s < F.L; s += 1.5) F.face(B, '#565b61', s, s + 0.03, 3.6, 5.1, 0.07);
      F.face(B, '#565b61', 0, F.L, 4.4, 4.43, 0.07);
    }
    for (let k = 0; k < q; k++) {
      const s = k * m,
        e = s + m;
      F.box(B, pool ? '#cfcdc8' : '#484c50', s - 0.3, s + 0.3, pool ? 5.1 : 0, BH, 0, 0.35, 'fs');
      if (pool) {
        if (k === 0 || k > q - 1) continue;
        F.pane(G, TILE.blue, s + 0.6, e - 0.6, 5.3, 7.2, 0.06, 22.2);
        const A = F.at(s + 0.6, 7.7, 0.1),
          Z = F.at(e - 0.6, 7.7, 0.1),
          Y = F.at(e - 0.6, 7.05, 0.9),
          X = F.at(s + 0.6, 7.05, 0.9);
        B.quad('#2d3135', A, Z, Y, X, [F.N[0], 1, F.N[2]]);
        B.quad('#2d3135', A, Z, Y, X, [-F.N[0], -1, -F.N[2]]);
      } else if (!(i === 4 && k === Math.floor(q / 2))) {
        F.pane(G, i === 0 || i === 9 || i === 3 ? TILE.blue : TILE.wall, s + 0.6, e - 0.6, 4.3, 7.4, 0.06, 22.2 + (k % 3) * 0.4);
      }
      if (!pool) {
        for (const o of [0.6, m / 2, m - 0.6]) {
          const a0 = F.at(s + o, 3.9, 0.1),
            a1 = F.at(s + o + (o < m / 2 ? 1.6 : o > m / 2 ? -1.6 : 0), 6.7, 4.7),
            a2 = F.at(s + o, 7, 0.1);
          B.bar('#2f3337', V(...a0), V(...a1), 0.09, 4);
          B.bar('#2f3337', V(...a2), V(...a1), 0.07, 4);
        }
      }
    }
  });
  // the skin: big triangles of dark metal mesh, bulging out over the ground floor; over the pool a brown folded soffit
  const PTS = [];
  {
    let per = 0;
    const seg = O.map((a, i) => {
      const b = O[(i + 1) % n0],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      per += l;
      return l;
    });
    const N = 58;
    let i = 0,
      s = 0;
    for (let k = 0; k < N; k++) {
      const t = (k / N) * per;
      while (s + seg[i] < t) s += seg[i++];
      const a = O[i],
        b = O[(i + 1) % n0],
        q = (t - s) / seg[i];
      PTS.push([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]);
    }
  }
  const NN = PTS.length,
    nor = PTS.map((p, i) => {
      const a = PTS[(i + NN - 1) % NN],
        b = PTS[(i + 1) % NN],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let x = (b[1] - a[1]) / l,
        z = -(b[0] - a[0]) / l;
      if (PLAN.inside(O, p[0] + x, p[1] + z)) {
        x = -x;
        z = -z;
      }
      return [x, z];
    }),
    wt = PTS.map((p) => {
      const [u, v] = pu(...p);
      return v > -23 ? clamp((u + 36) / 12, 0, 1) * clamp((34 - u) / 14, 0, 1) : 0;
    });
  const LV = [
      [6.9, -0.7],
      [11.4, 1.1],
      [16.4, 0.5],
      [20.9, -2],
    ],
    rings = LV.map(([y, o], j) =>
      PTS.map((p, i) => {
        const w = wt[i],
          j0 = j === 3 ? 0.25 : j === 0 ? 0.35 : 0.9,
          d = o + w * [5.6, 5, 2.6, 0.5][j] + R(-j0, j0),
          sh = (j % 2) * 0.5,
          q = PTS[(i + 1) % NN];
        return [
          p[0] + (q[0] - p[0]) * sh + nor[i][0] * d,
          y + (j < 3 ? w * [3.7, 1.6, 0.6][j] : 0) + (j && j < 3 ? R(-0.7, 0.7) : 0),
          p[1] + (q[1] - p[1]) * sh + nor[i][1] * d,
        ];
      }),
    );
  const sk = { p: [], n: [], c: [], uv: [] },
    face = (a, b, c, nn) => {
      const u = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        v = V(c[0] - a[0], c[1] - a[1], c[2] - a[2]),
        n = u.cross(v).normalize();
      if (n.x * nn[0] + n.z * nn[1] < 0) {
        [b, c] = [c, b];
        n.negate();
      }
      const k = R(0.82, 1.15);
      for (const q of [a, b, c]) {
        sk.p.push(...q);
        sk.n.push(n.x, n.y, n.z);
        sk.c.push(k, k, k * 1.02);
        sk.uv.push((q[0] * -nn[1] + q[2] * nn[0]) / 1.6, q[1] / 1.6);
      }
      for (const [f, t] of [
        [a, b],
        [b, c],
      ])
        B.bar('#2b2f33', V(...f), V(...t), 0.085, 4);
    };
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < NN; i++) {
      const k = (i + 1) % NN,
        A = rings[j],
        Z = rings[j + 1],
        m = nor[i];
      if (j % 2) {
        face(A[i], A[k], Z[k], m);
        face(A[i], Z[k], Z[i], m);
      } else {
        face(A[i], A[k], Z[i], m);
        face(A[k], Z[k], Z[i], m);
      }
    }
  const near = (p) => {
    let bd = 1e9,
      o = null;
    base.forEach((a, i) => {
      const b = base[(i + 1) % base.length],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        t = clamp(((p[0] - a[0]) * dx + (p[2] - a[1]) * dz) / (dx * dx + dz * dz), 0, 1),
        x = a[0] + dx * t,
        z = a[1] + dz * t,
        d = Math.hypot(p[0] - x, p[2] - z);
      if (d < bd) {
        bd = d;
        o = [x, BH - 0.1, z];
      }
    });
    return o;
  };
  {
    const BR = ['#784126', '#8b4d2c', '#683821', '#985734'],
      DR = ['#2c3034', '#363a3f', '#24282b'],
      K = 4,
      inP = rings[0].map(near),
      at = (i, t) => {
        const a = inP[i % NN],
          b = rings[0][i % NN],
          w = wt[i % NN],
          y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.5 * w;
        return [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t];
      },
      mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
      dn = [0, -1, 0];
    const tri = (a, b, c, w) => {
      if (w > 0.04) {
        B.tri('#b08a5e', a, b, c, dn);
        const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3 - 0.04, (a[2] + b[2] + c[2]) / 3],
          s = 0.05;
        B.tri(pick(BR), ...[a, b, c].map((q) => mix([q[0], q[1] - 0.04, q[2]], m, s)), dn);
      } else B.tri(pick(DR), a, b, c, dn);
    };
    for (let i = 0; i < NN; i++) {
      const w = Math.max(wt[i], wt[(i + 1) % NN]),
        sub = w > 0.04 ? 2 : 1,
        kk = w > 0.04 ? K : 1;
      for (let h = 0; h < sub; h++)
        for (let j = 0; j < kk; j++) {
          const P = (e, t) => mix(at(i, t), at(i + 1, t), e / sub),
            a = P(h, j / kk),
            b = P(h + 1, j / kk),
            c = P(h + 1, (j + 1) / kk),
            d = P(h, (j + 1) / kk);
          if ((h + j + i) % 2) {
            tri(a, b, c, w);
            tri(a, c, d, w);
          } else {
            tri(a, b, d, w);
            tri(b, c, d, w);
          }
          if (w > 0.6 && j === 2 && (i * 2 + h) % 3 === 0) {
            const m = mix(a, c, 0.5),
              r = 0.55;
            G.quad(
              TILE.lamp,
              [m[0] - r, m[1] - 0.12, m[2] - 0.12],
              [m[0] + r, m[1] - 0.12, m[2] - 0.12],
              [m[0] + r, m[1] - 0.12, m[2] + 0.12],
              [m[0] - r, m[1] - 0.12, m[2] + 0.12],
              [0, -1, 0],
              22.5,
            );
          }
        }
    }
  }
  B.flat(
    '#8b8e8f',
    rings[3].map((p) => [p[0], p[2]]),
    20.6,
    1,
  );
  {
    const c = PLAN.centre(O);
    for (let i = -2; i <= 2; i++) {
      const p = pw(i * 11, -62);
      B.box('#a9acac', p[0], 20.6, p[1], 7, 0.7, 52, pr);
    }
    for (const [u, v] of [
      [-20, -30],
      [8, -30],
      [20, -96],
    ]) {
      const p = pw(u, v);
      B.box('#73777a', p[0], 20.6, p[1], 8, 2.4, 5, pr);
    }
  }
  // picture window at the end of the stands
  {
    const u0 = -29.6,
      u1 = -23.6,
      v1 = -17.2,
      y0 = 3.1,
      y1 = 8.4,
      F = frame(pw(u0, v1), pw(u1, v1), rect(pw, u0, u1, -24, v1)),
      fr = '#4c4b4d';
    F.box(B, fr, 0, F.L, y0, y1, -7, 0, 'tb');
    F.box(B, fr, 0, F.L, y0, y0 + 0.4, -0.5, 0, 'ft');
    F.box(B, fr, 0, F.L, y1 - 0.4, y1, -0.5, 0, 'fb');
    for (const s of [0, F.L - 0.4]) F.box(B, fr, s, s + 0.4, y0, y1, -0.5, 0, 'fs');
    for (const [s, d] of [
      [0, -1],
      [F.L, 1],
    ])
      F.side(B, fr, s, y0, y1, -7, 0, d);
    F.pane(G, TILE.blue, 0.4, F.L - 0.4, y0 + 0.4, y1 - 0.4, -0.4, 22.2);
  }
  // entrance on the south-west corner, bicycle racks along the wall beside it
  const Fe = frame(base[4], base[5], base),
    Fb = frame(base[5], base[6], base),
    Fc = frame(base[6], base[7], base),
    em = Fe.L / 2;
  Fe.box(B, '#c65f17', em - 2.9, em + 2.9, 3.2, 3.5, 0, 2.6);
  for (const s of [em - 2.9, em + 2.7]) Fe.box(B, '#c65f17', s, s + 0.2, 0, 3.2, 0, 0.5, 'fs');
  {
    const p = Fe.at(em, 2.9, 1.6);
    ctx.lamp(p[0], p[1], p[2], 40, 14, '#ffe6bd', 0.2);
  }
  const sg = canvas(1024, 256, (g, w, h) => {
      g.fillStyle = '#26292d';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f2efe6';
      g.textBaseline = 'middle';
      g.font = '800 84px Archivo, Arial, sans-serif';
      g.fillText('Sports and Recreation', 36, 90, 950);
      g.font = '600 46px Archivo, Arial, sans-serif';
      g.fillStyle = '#e88a4c';
      g.fillText('Pool   Gym   Hall   Track', 38, 186, 900);
    }),
    sm = new T.Mesh(
      new T.PlaneGeometry(5.6, 1.4),
      new T.MeshStandardMaterial({ map: sg, emissiveMap: sg, emissive: '#fff', emissiveIntensity: 0.35, roughness: 0.6 }),
    );
  {
    const p = Fe.at(em, 4.4, 0.45);
    sm.position.set(...p);
    sm.rotation.y = Fe.h;
  }
  ctx.scene.add(sm);
  const bike = new Fast();
  {
    const F = '#ffffff',
      K = '#17181a',
      M = '#8c9194';
    for (const x of [-0.52, 0.52]) {
      bike.add(new T.TorusGeometry(0.32, 0.022, 4, 14), K, x, 0.34, 0);
      bike.bar(M, V(x - 0.3, 0.34, 0), V(x + 0.3, 0.34, 0), 0.006, 3);
      bike.bar(M, V(x, 0.04, 0), V(x, 0.64, 0), 0.006, 3);
    }
    const b = (c, a, z, r = 0.018) => bike.bar(c, V(...a), V(...z), r, 4);
    b(F, [-0.12, 0.3, 0], [-0.24, 0.78, 0]);
    b(F, [-0.12, 0.3, 0], [0.36, 0.74, 0]);
    b(F, [-0.2, 0.7, 0], [0.34, 0.8, 0]);
    b(F, [-0.52, 0.34, 0], [-0.12, 0.3, 0], 0.012);
    b(F, [-0.52, 0.34, 0], [-0.22, 0.7, 0], 0.012);
    b(M, [0.52, 0.34, 0], [0.33, 0.9, 0], 0.016);
    b(K, [0.33, 0.95, -0.27], [0.33, 0.95, 0.27], 0.016);
    b(M, [0.33, 0.86, 0], [0.33, 0.95, 0]);
    bike.box(K, -0.27, 0.8, 0, 0.25, 0.05, 0.13);
    b(M, [-0.24, 0.78, 0], [-0.26, 0.82, 0]);
    bike.add(new T.CylinderGeometry(0.09, 0.09, 0.02, 10), M, -0.12, 0.3, 0.03, 0, Math.PI / 2);
    b(K, [-0.12, 0.3, 0.05], [-0.02, 0.18, 0.1], 0.014);
  }
  const slots = [],
    CB = ['#d9dcdc', '#d9dcdc', '#b5242b', '#2b4fae', '#d98a1e', '#26282b', '#4f8f3a', '#7d8488', '#e5e2d8'];
  for (const [F, m] of [
    [Fb, 1.2],
    [Fc, 1],
  ]) {
    const n = Math.floor((F.L - 2 * m) / 0.62);
    F.box(B, '#8b9094', m - 0.3, F.L - m, 1.24, 1.32, 0.35, 0.45, 'ftb');
    for (let i = 0; i < n; i++) {
      const s = m + i * 0.62;
      if (i % 2 === 0) {
        F.box(B, '#8b9094', s - 0.35, s - 0.29, 0, 1.3, 0.35, 0.45, 'fs');
      }
      F.box(B, '#9da2a5', s - 0.05, s + 0.05, 1.3, 1.36, 0.1, 1.85, 'ftbs');
      F.box(B, '#7fae2e', s - 0.07, s + 0.07, 1.36, 1.46, 0.95, 1.15, 'fts');
      for (const up of [0, 1])
        if (rnd() < (up ? 0.72 : 0.8))
          slots.push({ p: F.at(s, up ? 1.36 : 0, up ? 0.95 : 1.15), h: F.h - Math.PI / 2 + R(-0.05, 0.05), c: pick(CB) });
    }
    const a = F.at(m - 0.4, 0, 1),
      b = F.at(F.L - m, 0, 1);
    ctx.wall(a[0], a[2], b[0], b[2], 1.9, 0, 2.2, false);
    const l = F.at(F.L / 2, 3.4, 2.4);
    ctx.lamp(l[0], l[1], l[2], 34, 14, '#ffe9c8', 0.15);
    for (let s = 2; s < F.L; s += 5) F.pane(G, TILE.lamp, s, s + 1.4, 3.3, 3.42, 0.12, 30);
  }
  const own = Fb.at(0.3, 0, 3),
    rep = Fc.at(4, 0, 4.1);
  slots.push({ p: own, h: Fb.h - 0.5, c: '#3f9fae' }, { p: [rep[0], 0.42, rep[2]], h: Fc.h, c: '#d98a1e' });
  const OB = slots.length - 2,
    bikes = new T.InstancedMesh(bike.geo(), painted({ roughness: 0.5, metalness: 0.2 }, 0), slots.length),
    mt = new T.Matrix4(),
    qt = new T.Quaternion(),
    UP = V(0, 1, 0),
    setBike = (i, x, y, z, h, lean = 0) => {
      qt.setFromEuler(new T.Euler(lean, h, 0, 'YXZ'));
      mt.compose(V(x, y, z), qt, V(1, 1, 1));
      bikes.setMatrixAt(i, mt);
      bikes.instanceMatrix.needsUpdate = true;
    };
  slots.forEach((s, i) => {
    setBike(i, ...s.p, s.h, i === OB ? 0.08 : 0);
    bikes.setColorAt(i, new T.Color(s.c));
  });
  bikes.castShadow = true;
  bikes.computeBoundingSphere();
  ctx.scene.add(bikes);
  B.cyl('#5c6065', rep[0], 0, rep[2], 0.05, 0.8, 0.05, 8);
  B.cyl('#3b3f43', rep[0], 0, rep[2], 0.3, 0.04, 0.3, 12);
  {
    const p = Fc.at(5.6, 0, 4.3);
    B.box('#b5242b', p[0], 0, p[2], 0.5, 0.26, 0.25, Fc.r);
  }
  ctx.disc(rep[0], rep[2], 0.45, 0, 1.2);
  {
    const p = Fb.at(0.3, 0, 3);
    ctx.rbox(p[0], p[2], 1.5, 0.4, Fb.h - 0.5, 0, 0.9);
  }
  // ================================================================ TENNIS: two hard courts north-east of the pool
  const TC = [0, 40],
    tc = (c) => (a, b) => pw(TC[0] + c + b, TC[1] + a);
  S.flat('#3c6b52', rect(pw, -18, 18, 21.5, 58.5), 0.05, 1);
  for (const c of [-8.7, 8.7]) {
    const f = tc(c),
      y = 0.075;
    S.flat('#2f5f8c', rect(f, -11.89, 11.89, -5.49, 5.49), 0.06, 1);
    for (const s of [-1, 1]) {
      stripe(f, -11.89, s * 5.49, 11.89, s * 5.49, 0.06, y);
      stripe(f, -11.89, s * 4.12, 11.89, s * 4.12, 0.05, y);
      stripe(f, s * 11.89, -5.49, s * 11.89, 5.49, 0.08, y);
      stripe(f, s * 6.4, -4.12, s * 6.4, 4.12, 0.05, y);
      const p = f(0, s * 6.4);
      B.cyl('#3b4044', p[0], 0, p[1], 0.05, 1.07, 0.05, 8);
    }
    stripe(f, -6.4, 0, 6.4, 0, 0.05, y);
    const a = f(0, -6.4),
      b = f(0, 6.4);
    mesh(a, b, 0.08, 0.95, 2.2);
    B.bar('#f1efe8', V(a[0], 0.97, a[1]), V(b[0], 0.97, b[1]), 0.04, 5);
    ctx.wall(a[0], a[1], b[0], b[1], 0.15, 0, 1, false);
  }
  fence(pw, -18, 21.5, 18, 21.5, 3.2, 0, [16.8, 19.2]);
  fence(pw, 18, 21.5, 18, 58.5, 3.2);
  fence(pw, 18, 58.5, -18, 58.5, 3.2);
  fence(pw, -18, 58.5, -18, 21.5, 3.2);
  for (const [u, v] of [
    [-17.4, 40],
    [0, 40],
    [17.4, 40],
  ]) {
    const p = pw(u, v);
    B.cyl('#8f9698', p[0], 0, p[1], 0.09, 8, 0.07, 8);
    pb('#3b4044', u, 8, v, 1.6, 0.14, 0.5);
    const q = (a, b) => y3(pw(u + a, v + b), 7.98);
    G.quad(TILE.lamp, q(-0.7, -0.2), q(0.7, -0.2), q(0.7, 0.2), q(-0.7, 0.2), [0, -1, 0], 22.5);
    ctx.disc(p[0], p[1], 0.14, 0, 3);
    ctx.lamp(p[0], 6.5, p[1], 120, 26, '#eef3ff', 0);
  }
  ctx.sports = { courts: rect(pw, -18, 18, 21.5, 58.5), deck: rect(pw, -DU, DU, D0, D1) };
  // ================================================================ put it together
  const uN = { value: 0 };
  (ctx.onNight ??= []).push((n, h) => {
    const k = h % 24;
    uN.value = n * (k > 17 && k < 22.5 ? 0.24 : 0.03);
  });
  const flatM = painted({ roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, 0.5),
    lift = (m, key) => {
      const f = m.onBeforeCompile;
      m.onBeforeCompile = (s) => {
        f(s);
        s.uniforms.uFl = uN;
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uFl;')
          .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.9,.97,1.05)*uFl;');
      };
      m.customProgramCacheKey = () => key;
      return m;
    };
  const sM = S.mesh(lift(flatM, 'sportsflat'), false),
    lM = L.mesh(
      lift(painted({ roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }, 0.5), 'sportsline'),
      false,
    );
  ctx.scene.add(sM, lM, B.mesh(painted({ roughness: 0.75 }, 0.7)), G.mesh(glassMat(ctx)));
  const skT = canvas(128, 128, (g, w) => {
    g.fillStyle = '#2f3338';
    g.fillRect(0, 0, w, w);
    for (let j = 0; j < 8; j++)
      for (let i = -1; i < 9; i++) {
        const x = i * 16 + (j % 2) * 8,
          y = j * 16;
        g.fillStyle = '#868c92';
        g.beginPath();
        g.moveTo(x, y + 8);
        g.lineTo(x + 8, y + 2);
        g.lineTo(x + 16, y + 8);
        g.lineTo(x + 8, y + 11);
        g.fill();
        g.fillStyle = '#b4babf';
        g.fillRect(x + 4, y + 3, 8, 2);
      }
  });
  skT.wrapS = skT.wrapT = T.RepeatWrapping;
  {
    const g = new T.BufferGeometry();
    for (const [k, a, s] of [
      ['position', sk.p, 3],
      ['normal', sk.n, 3],
      ['color', sk.c, 3],
      ['uv', sk.uv, 2],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(a, s));
    const m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({ map: skT, vertexColors: true, roughness: 0.5, metalness: 0.35, color: '#c9ced4' }),
    );
    m.castShadow = m.receiveShadow = true;
    ctx.scene.add(m);
  }
  const nt = canvas(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    g.strokeStyle = 'rgba(176,184,186,.8)';
    g.lineWidth = 2.2;
    for (const i of [0, 16, 32, 48, 64]) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 64);
      g.moveTo(0, i);
      g.lineTo(64, i);
      g.stroke();
    }
  });
  nt.wrapS = nt.wrapT = T.RepeatWrapping;
  {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(net.p, 3));
    g.setAttribute(
      'uv',
      new T.Float32BufferAttribute(
        net.uv.map((v) => v * 3.2),
        2,
      ),
    );
    g.setAttribute('normal', new T.Float32BufferAttribute(net.n, 3));
    ctx.scene.add(
      new T.Mesh(g, new T.MeshStandardMaterial({ map: nt, transparent: true, depthWrite: false, side: T.DoubleSide, roughness: 0.8 })),
    );
  }
  // ================================================================ what one can do: real strokes, a real ball, the hall inside
  const dip = (u, v, k = 1) => uni.uDip.value.set(u, -v + (W0 + W1) / 2, U.time.value - (1 - Math.min(1, k)) * 0.8),
    fb = football(ctx, { T, tw });
  swimming(ctx, { T, pw, pr, W0, W1, WU, DY, dip });
  track(ctx, { T, TR, tw, LW, inv: fb.inv });
  hall(ctx, { T, PLAN, pw, pr, base, Fe, em });
  {
    const p = tw(-24, -TR.r0 + 3);
    pullups(ctx, { at: [p[0], 2.2, p[1]], h: Math.atan2(tw(0, -TR.r0)[0] - tw(0, 0)[0], tw(0, -TR.r0)[1] - tw(0, 0)[1]) + Math.PI });
  }
  for (const i of [1, 3, 5])
    for (let u = -19; u < 24; u += ctx.low ? 9 : 5.5) {
      if ([-14, -1, 12].some((q) => Math.abs(q - u) < 1.1)) continue;
      const p = pw(u, ST1 - i * rd - 0.16);
      ctx.seat({
        at: [p[0], DY + i * 0.4, p[1]],
        h: Math.atan2(pw(0, 1)[0] - pw(0, 0)[0], pw(0, 1)[1] - pw(0, 0)[1]),
        height: 0.4,
        kind: 'bench',
        name: 'Pool stands',
        when: vacant(ctx, p[0], p[1]),
      });
    }
  {
    const p = Fe.at(em + 3.5, 0, 0.45),
      q = Fe.at(em - 3.6, 0, 0.32);
    vending(ctx, { at: p, h: Fe.h, id: 'sports' });
    cooler(ctx, { at: q, h: Fe.h });
  }
  // ================================================================ things to do
  const at = (f, a, b, y = 0) => {
      const p = f(a, b);
      return [p[0], y, p[1]];
    },
    open = (h) => (h % 24 >= 7 && h % 24 < 21.5 ? true : 'Pool is closed. Opens 7 am.'),
    wait = (ms) => new Promise((r) => setTimeout(r, ms));
  void open;
  spot({
    id: 'sp-bike',
    at: [Fb.at(0.3, 0, 4.1)[0], 0, Fb.at(0.3, 0, 4.1)[2]],
    text: 'The bicycle nobody owns',
    act: async (api) => {
      if (!api.flag('tealbike')) {
        const a = await api.ask(
          'Teal bicycle',
          'Dusty, chained, a paper tag: "Free to use, please return. Code = level of the best studio, level of the canteen, level of the deck on 59."',
          [
            ['5 2 12', 1],
            ['3 2 12', 0],
            ['5 1 11', 0],
            ['Leave it', 2],
          ],
        );
        if (a === 2) return;
        if (!a) {
          api.sfx('bad');
          api.toast('Click. No. The chain does not care about your opinion.');
          return;
        }
        api.sfx('snap');
        api.flag('tealbike', 1);
        const q = Fb.at(0.3, 0, 3),
          f = [Fb.N[0], Fb.N[2]];
        for (let i = 0; i < 14; i++) {
          setBike(OB, q[0], 0, q[2], Fb.h - 0.5 + i * 0.03, 0.08 - i * 0.006);
          await wait(30);
        }
        api.sfx('good');
        api.fx({ sanity: 6 });
      }
      const go = await api.ask('Teal bicycle', 'The bell works. The brakes mostly work. Where to?', [
        ['Campus Centre', 1],
        ['Block 59', 2],
        ['One round of the track', 3],
        ['Not now', 0],
      ]);
      if (!go) return;
      for (let i = 0; i < 2; i++) {
        api.sfx('note');
        await wait(180);
      }
      const q = [null, [18, -15], [92, -112.5], null][go];
      await api.fade(() => {
        if (q) {
          api.P.x = q[0];
          api.P.z = q[1];
          api.P.y = 0;
          api.P.v = 0;
        }
        api.pass(3, false);
        api.fx({ energy: -1, sanity: 5 });
      });
      api.toast(
        go === 3
          ? 'You do one round and get overtaken by a jogger.'
          : 'Two minutes, with wind. Somebody will ride it back. Somebody always does.',
        4.5,
      );
    },
  });
  // ================================================================ people
  const ph = (f, a, b, a2, b2) => {
      const p = f(a, b),
        q = f(a2, b2);
      return Math.atan2(q[0] - p[0], q[1] - p[1]);
    },
    lane = (r, k, n = 14) => {
      const o = [];
      for (const s of [1, -1])
        for (let i = 0; i <= n; i++) {
          const t = -Math.PI / 2 + (i / n) * Math.PI;
          o.push(tw(s * (h2 + Math.cos(t) * r), s * Math.sin(t) * r));
        }
      return [...o.slice(k), ...o.slice(0, k)];
    },
    jogger = (o, l, k, speed) => {
      const path = lane(TR.r0 + LW * (l - 0.5), k);
      person({ at: [path[0][0], 0.05, path[0][1]], pose: 'walk', path, speed, ...o });
    };
  person({
    at: at(pw, -5, W0 - 1.6, DY),
    h: ph(pw, -5, -10, -5, 0),
    look: 'staff',
    hours: [7, 11],
    name: 'Coach Faridah',
    lines: [
      'Elbow high! High! That one is a noodle.',
      'You are architecture? Then you know load goes through the core. So hold your core.',
      'Come at seven. Water is flat, nobody is around, no excuse.',
    ],
  });
  person({
    at: at(pw, -5, W0 - 1.6, DY),
    h: ph(pw, -5, -10, -5, 0),
    look: 'staff',
    hours: [16, 20.5],
    name: 'Coach Faridah',
    talk: async (api) => {
      const a = await api.ask('Coach Faridah', 'You. Architecture, right? I can see from the shoulders.', [
        ['Teach me to breathe', 1],
        ['How are they doing?', 2],
        ['Just passing', 0],
      ]);
      if (a === 1) {
        api.fx({ sanity: 8 });
        api.pass(5, false);
        api.sfx('ok');
        await api.talk('Coach Faridah', 'In, two, three. Out, two, three, four, five.', 'Do that before the jury talks. Not after.');
      } else if (a === 2)
        await api.talk(
          'Coach Faridah',
          'Lane one is steady. Lane three is fast for forty metres, then prays.',
          'Same like your submissions, I heard.',
        );
    },
    lines: [
      'Six times fifty, then you can complain.',
      'Lane three, your turn is slower than the canteen queue.',
      'Sleep is training also. I say that to all the ASD ones.',
    ],
  });
  person({
    at: at(pw, 0.5, W0 - 0.35, DY),
    h: ph(pw, 0, -10, 0, 0),
    look: 7,
    pose: 'sit',
    seat: 0.12,
    hours: [8, 20],
    name: 'Elise',
    lines: [
      'Rest interval. Has been rest interval for fifteen minutes.',
      'From the water the ceiling looks like a folded-paper study model.',
      'You can come in. It is only cold until your stomach.',
    ],
  });
  person({
    at: at(pw, 12, W0 - 2.15, DY),
    h: ph(pw, 12, -11, 12, 0),
    look: 'uncle',
    pose: 'sit',
    seat: 2.02,
    hours: [7, 21],
    name: 'Uncle Osman',
    lines: [
      'No running, no diving, no scale models in the pool. Last one happened before.',
      'From up here I can see who is really swimming.',
      'Thunder means everybody out. Even if you are winning.',
    ],
  });
  jogger(
    {
      look: 3,
      hours: [17, 23],
      name: 'Boon Kiat',
      talk: async (api) => {
        const a = await api.ask('Boon Kiat', 'Eh, ASD also? Which one is killing you now?', [
          ['The section', 1],
          ['The model', 2],
          ['Everything', 3],
        ]);
        await api.talk(
          'Boon Kiat',
          [
            0,
            'Cut it through the stairs. When in doubt, always the stairs.',
            'Smaller scale, better glue. Nobody ever said "wish it was bigger".',
            'Okay then you need a lap, not advice. Start line is there.',
          ][a],
        );
        if (!api.flag('kiat')) {
          api.flag('kiat', 1);
          api.fx({ sanity: 5 });
        }
      },
      lines: [
        'I do ASD too, Term 6. This is my only meeting with daylight.',
        'Pace of my last five laps: 5:10, 5:20, 5:20, crit, 7:00.',
        'If the section is stuck, I run. Now I am very fit. Section still stuck.',
      ],
    },
    2,
    3,
    2.9,
  );
  jogger(
    {
      look: 8,
      hours: [19, 25],
      name: 'Khadijah',
      lines: ['Night run is better. No sun, no email.', 'Lane one is for people who know what they are doing. I take lane four.'],
    },
    4,
    8,
    2.5,
  );
  jogger(
    {
      look: 15,
      hours: [19, 25],
      name: 'Kelvin',
      lines: ['She says easy pace. This is not easy pace.', 'I came for the bubble tea after. Honest.'],
    },
    5,
    8,
    2.45,
  );
  jogger(
    {
      look: 'prof',
      hours: [6.5, 9],
      name: 'A professor on lap nine',
      lines: [
        'Good morning. No, I am not thinking about your thesis. I am counting.',
        'The track is 400 metres. I verified it. Naturally.',
      ],
    },
    3,
    26,
    2.3,
  );
  {
    const p = Fc.at(4.2, 0, 5.1);
    person({
      at: [p[0], 0, p[2]],
      h: Fc.h + Math.PI,
      look: 10,
      pose: 'cut',
      hours: [11, 20],
      name: 'Zikri',
      talk: async (api) => {
        const a = await api.ask('Zikri', 'Eh, free hands! Hold this wheel, or ask me something?', [
          ['Hold the wheel', 1],
          ['What is wrong with it?', 2],
          ['The teal one, whose?', 3],
          ['Later', 0],
        ]);
        if (a === 1) {
          for (let i = 0; i < 24; i++) {
            setBike(OB + 1, rep[0], 0.42, rep[2], Fc.h + Math.sin(i * 0.8) * 0.12, Math.sin(i * 1.3) * 0.05);
            if (i % 6 === 0) api.sfx('tick');
            await wait(45);
          }
          setBike(OB + 1, rep[0], 0.42, rep[2], Fc.h);
          api.pass(10, false);
          api.fx({ sanity: 7, energy: -2 });
          api.sfx('good');
          await api.talk(
            'Zikri',
            api.flag('wheel')
              ? 'Second time you help. You want a job? Pay is still snacks.'
              : 'Straight! First time in its life. You got steady hands. Must be the penknife.',
          );
          api.flag('wheel', 1);
        } else if (a === 2)
          await api.talk('Zikri', 'No brakes, no bell, one spoke missing.', 'Owner says "almost new". I say almost bicycle.');
        else if (a === 3)
          await api.talk(
            'Zikri',
            'Nobody knows. It was here before me.',
            'Read the tag. Your studio level, canteen level, then the deck at 59.',
          );
      },
      lines: [
        'Free repair, every afternoon. You pay in snacks.',
        'This one: no brakes, no bell, one spoke. The owner says it is "almost new".',
        'The teal one? Been here since before me. Read the tag, the code is a campus quiz.',
        'I am EPD actually. Bicycles are the only thing I finish.',
      ],
    });
  }
  person({
    at: at(pw, -8.7, 40 - 11.5),
    h: ph(pw, 0, 0, 0, 10),
    look: 4,
    hours: [17.5, 22],
    name: 'Hui Wen',
    lines: ['Fifteen love. Or fifteen all. We stopped counting.', 'Wind from the airport side. I blame that for everything.'],
  });
  person({
    at: at(pw, -8.2, 40 + 11.6),
    h: ph(pw, 0, 10, 0, 0),
    look: 9,
    hours: [17.5, 22],
    name: 'Sanjay',
    lines: ['She learned from videos. It is very annoying.', 'One set, then back to the lab.'],
  });
  person({
    at: at(pw, 7, ST1 - rd * 3 - 0.35, DY + 1.6),
    h: ph(pw, 0, 0, 0, 10),
    look: 20,
    pose: 'sit',
    seat: 0.02,
    hours: [14, 22],
    name: 'Rui En',
    lines: ['I am timing my friend. He thinks I started the watch.', 'Best free seat on campus. Shade, wind, no critique.'],
  });
  ctx.scene.children.slice(kids).forEach((m) => (m.name = 'sports'));
}
