// Buildings 1, 2, 3, 5 and the bridge: facade bands, glass, slabs, court corridors, roofs, lifts. Rooms are furnished by the interior modules.
import { tame } from '../sports/sports_kit.js';
import { painted, foliage, canvas } from '../../engine/kit.js';
export const part = { kind: 'place', order: 20, title: 'buildings 1, 2, 3 and 5', weight: 5, first: true, detail: 0.8 };
export default function (ctx, { T, PLAN }) {
  const SPOT = tame(ctx).spot;
  const { LEVEL: LV, W, inset, smooth, inside, ROOM } = PLAN,
    w = (x, y) => W([[x, y]])[0],
    hyp = Math.hypot,
    TH = 0.45,
    GI = 1.3,
    L1I = 1.25;
  let sd = 4711;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647,
    R = (a, b) => a + rnd() * (b - a);
  const hex = {},
    C = (c) => (hex[c] ??= new T.Color(c).toArray());
  // ------------------------------------------------------------ quads into one indexed mesh. q = [arc, height, flag, glow] per corner
  class Mesh {
    constructor() {
      this.p = [];
      this.n = [];
      this.c = [];
      this.q = [];
      this.i = [];
    }
    v(p, n, c, q) {
      this.p.push(p[0], p[1], p[2]);
      this.n.push(n[0], n[1], n[2]);
      this.c.push(c[0], c[1], c[2]);
      this.q.push(q[0], q[1], q[2], q[3]);
      return this.p.length / 3 - 1;
    }
    /** Corners a b c d in a loop; turned round if needed so that it faces the normal. */
    quad(a, b, c, d, n, col, qa, qb = qa, qc = qa, qd = qa, nb = n, nc = nb, nd = n) {
      const ux = c[0] - a[0],
        uy = c[1] - a[1],
        uz = c[2] - a[2],
        vx = d[0] - b[0],
        vy = d[1] - b[1],
        vz = d[2] - b[2],
        f = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
      const k = this.v(a, n, col, qa);
      this.v(b, nb, col, qb);
      this.v(c, nc, col, qc);
      this.v(d, nd, col, qd);
      if (f > 0) this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
      else this.i.push(k, k + 2, k + 1, k, k + 3, k + 2);
    }
    /** Box in the frame of (x, z, h): a = to the right, b = forward (h), sizes w (right), t (height), d (forward). */
    box(F, a, y, b, w, t, d, color, q = [0, 1, 0, 0]) {
      const col = C(color),
        P = (i, j, k) => [
          F.x + F.r[0] * (a + (i * w) / 2) + F.f[0] * (b + (k * d) / 2),
          y + ((j + 1) * t) / 2,
          F.z + F.r[1] * (a + (i * w) / 2) + F.f[1] * (b + (k * d) / 2),
        ],
        r = [F.r[0], 0, F.r[1]],
        f = [F.f[0], 0, F.f[1]],
        m = (n) => n.map((v) => -v),
        up = [0, 1, 0];
      this.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), f, col, q);
      this.quad(P(-1, -1, -1), P(1, -1, -1), P(1, 1, -1), P(-1, 1, -1), m(f), col, q);
      this.quad(P(1, -1, -1), P(1, -1, 1), P(1, 1, 1), P(1, 1, -1), r, col, q);
      this.quad(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), m(r), col, q);
      this.quad(P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1), up, col, q);
      this.quad(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), m(up), col, q);
    }
    /** Flat polygon with holes, facing up (dir 1) or down (-1). */
    flat(poly, holes, y, dir, color, glow = 0, flag = 0) {
      const v2 = (p) => p.map(([x, z]) => new T.Vector2(x, z)),
        tri = T.ShapeUtils.triangulateShape(v2(poly), holes.map(v2)),
        all = [...poly, ...holes.flat()],
        col = C(color),
        k0 = this.p.length / 3;
      for (const [x, z] of all) this.v([x, y, z], [0, dir, 0], col, [0, 1, flag, glow]);
      for (const [a, b, c] of tri) {
        const A = all[a],
          B = all[b],
          D = all[c],
          up = (B[1] - A[1]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[1] - A[1]) > 0;
        if (up === dir > 0) this.i.push(k0 + a, k0 + b, k0 + c);
        else this.i.push(k0 + a, k0 + c, k0 + b);
      }
    }
    cyl(x, y, z, r, h, color, n = 12, r2 = r, glow = 0) {
      const col = C(color);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.2832,
          b = ((i + 1) / n) * 6.2832,
          A = [Math.cos(a), 0, Math.sin(a)],
          B = [Math.cos(b), 0, Math.sin(b)],
          q = [0, 1, 0, glow];
        this.quad(
          [x + A[0] * r, y, z + A[2] * r],
          [x + B[0] * r, y, z + B[2] * r],
          [x + B[0] * r2, y + h, z + B[2] * r2],
          [x + A[0] * r2, y + h, z + A[2] * r2],
          A,
          col,
          q,
          q,
          q,
          q,
          B,
          B,
          A,
        );
      }
    }
    build(mat, name, uv) {
      const g = new T.BufferGeometry(),
        A = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s));
      A('position', this.p, 3);
      A('normal', this.n, 3);
      A('color', this.c, 3);
      A(uv ?? 'aQ', uv ? this.q.filter((_, i) => i % 4 < 2) : this.q, uv ? 2 : 4);
      g.setIndex(this.i);
      g.computeBoundingSphere();
      const m = new T.Mesh(g, mat);
      m.name = 'academic ' + name;
      m.receiveShadow = true;
      ctx.scene.add(m);
      return m;
    }
  }
  // ------------------------------------------------------------ materials
  const night = { value: 0 };
  const skinM = painted({ roughness: 0.62 }, 0.55),
    base = skinM.onBeforeCompile;
  skinM.onBeforeCompile = (s) => {
    base(s);
    s.uniforms.uN = night;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aQ; varying vec4 vQ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=aQ;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec4 vQ; uniform float uN; float h1(float x){return fract(sin(x*12.9898)*43758.5453);}\nfloat ln(float x,float p,float w){float f=abs(fract(x/p+.5)-.5)*p,a=fwidth(x)+.0001;return (1.-smoothstep(w,w+a,f))*clamp(w*3./a,0.,1.);}',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
int fl=int(vQ.z+.5);
if(fl==1){ diffuseColor.rgb*=1.-.5*ln(vQ.x,3.,.018); float st=n3(vec3(vQ.x*3.1,vQ.y*.35,1.)); diffuseColor.rgb*=1.-.13*smoothstep(.55,.9,st); }
else if(fl==2){ float u=vQ.x+vQ.y*.95, k=floor(u/9.5), r=h1(k+3.); vec3 c=r<.4?vec3(.62,.60,.57):r<.75?vec3(.075,.058,.088):vec3(.23,.2,.26); diffuseColor.rgb*=c; float d=mod(vQ.x+2.,8.), e=h1(floor((vQ.x+2.)/8.)+9.);
  if(e<.62){ if(d<1.12&&vQ.y<2.2){ diffuseColor.rgb=vec3(.16,.155,.17); if(d<.06||d>1.06||vQ.y>2.14) diffuseColor.rgb=vec3(.4); if(abs(d-.18)<.025&&abs(vQ.y-1.05)<.16) diffuseColor.rgb=vec3(.75); } } else if(d<5.5&&vQ.y>.95&&vQ.y<2.65){ diffuseColor.rgb=vec3(.02,.04,.045)+vec3(.05)*ln(vQ.x+2.,1.1,.03); if(d<.05||d>5.45||vQ.y<1.||vQ.y>2.6) diffuseColor.rgb=vec3(.3); }
  diffuseColor.rgb*=1.-.35*ln(vQ.y,20.,.12); }
else if(fl==3){ diffuseColor.rgb*=.62+.5*smoothstep(.1,.5,abs(fract(vQ.x/.42)-.5)*mix(1.,.0,clamp(fwidth(vQ.x)*2.,0.,1.))+.25*clamp(fwidth(vQ.x)*2.,0.,1.)); diffuseColor.rgb*=1.-.4*ln(vQ.x,4.2,.05); }
else if(fl==4){ diffuseColor.rgb*=1.-.55*max(ln(vQ.x,1.5,.014),ln(vQ.y,1.52,.012)); diffuseColor.rgb*=.94+.12*h1(floor(vQ.x/1.5)+floor(vQ.y/1.52)*7.); }
else if(fl==5){ float w5=n3(vec3(vW.xz*.11,2.)), far=clamp(1.-fwidth(vW.x)*14.,0.,1.), path=smoothstep(.485,.5,w5); float g5=h3(floor(vec3(vW.xz*42.,1.))); diffuseColor.rgb*=mix(.74+.62*(g5-.45)*far,1.22,path); diffuseColor.rgb*=1.-.3*max(ln(vW.x+vW.z*.2,6.,.012),ln(vW.z-vW.x*.2,6.,.012)); }
else if(fl==7){ float x7=vQ.x,y7=vQ.y,c7=floor(x7/4.5),d7=mod(x7,4.5),e7=h1(c7+5.); diffuseColor.rgb*=1.-.3*ln(x7,1.5,.012); diffuseColor.rgb*=.93+.12*h1(floor(x7/1.5)+3.);
  if(e7<.55&&d7<1.05&&y7<2.12){ diffuseColor.rgb*=.55; if(d7<.05||d7>1.||y7>2.07) diffuseColor.rgb*=.45; if(abs(d7-.16)<.03&&abs(y7-1.05)<.14) diffuseColor.rgb=vec3(.7); } else if(e7>.8&&d7>1.2&&d7<3.8&&y7>.9&&y7<2.2){ diffuseColor.rgb=vec3(.03,.045,.05)+vec3(.09)*ln(d7-1.2,1.3,.03); }
  if(y7>2.66){ diffuseColor.rgb=mix(vec3(.05,.065,.07),vec3(.17),max(ln(x7,1.5,.05),1.-smoothstep(.02,.05,y7-2.66))); } diffuseColor.rgb*=.8+.2*smoothstep(0.,.25,y7); }
else if(fl==6){ diffuseColor.rgb*=1.-.3*max(ln(vW.x+vW.z*.12,2.4,.012),ln(vW.z-vW.x*.12,1.2,.01)); }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vQ.w*mix(vec3(.36,.335,.3),vec3(1.05,.86,.6),uN);',
      );
  };
  skinM.customProgramCacheKey = () => 'academic-skin';
  // Ribbon glass: mullions, blinds and lit rooms all in the shader. q = [arc, height, seed, clear height]
  function glassMat(o, clear) {
    const m = new T.MeshStandardMaterial({ color: '#fff', roughness: 0.1, metalness: 0.3, vertexColors: true, envMapIntensity: 2.6, ...o });
    m.onBeforeCompile = (s) => {
      s.uniforms.uN = night;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aQ; varying vec4 vQ;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=aQ;');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec4 vQ; uniform float uN; float glo; float bar; float man; float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\nfloat ln(float x,float p,float w){float f=abs(fract(x/p+.5)-.5)*p,a=fwidth(x)+.0001;return (1.-smoothstep(w,w+a,f))*clamp(w*2.6/a,0.,1.);}',
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
float sd=mod(floor(vQ.z*2.+.5),61.); float cell=floor(vQ.x/1.5), rm=floor(vQ.x/9.), h=vQ.y/vQ.w; float a=h2(vec2(cell,sd)), b=h2(vec2(rm,sd+3.)); bar=max(ln(vQ.x,1.5,.035),max(ln(vQ.y-${clear ? '2.7' : '3.05'},50.,.035),ln(vQ.y,50.,.08)));
float blind=${clear ? '0.' : 'step(1.-(b<.3?.55:.08)*a*1.6,h)*step(.35,b+a*.3)'}; diffuseColor.rgb*=(.78+.4*a)*mix(.8,1.35,smoothstep(.2,1.,h)); diffuseColor.rgb+=vec3(.10,.115,.11)*(1.-smoothstep(0.,.1,abs(h-.9)))*step(.25,b); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.27,.27),blind*.8);
float lit=smoothstep(.42,.5,b)*(.55+.45*b)*(.75+.25*a); glo=lit*(.42+.75*smoothstep(.25,1.,h))*(1.-.45*blind)*(1.-.75*step(.86,h2(vec2(floor(vQ.x/.75),sd)))*step(h,.72)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.038,.04),bar);${clear ? 'diffuseColor.a=mix(diffuseColor.a,1.,bar); float fx=clamp(fwidth(vQ.x)*30.,0.,1.); man=max(1.-smoothstep(.02,.032,abs(vQ.y-1.02)),1.-smoothstep(.02,.032,abs(vQ.y-1.5)))*mix(smoothstep(.3,.2,abs(fract(vQ.x/.1)-.5)),.5,fx)*step(vQ.y,2.6)*(1.-bar); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.76,.76),man*.85); diffuseColor.a=mix(diffuseColor.a,.8,man);' : 'man=0.;'}`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.6,max(bar,blind));',
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(vec3(1.,.8,.52),vec3(.86,.93,1.),step(.8,h2(vec2(rm,sd+8.))))*glo*(1.-bar)*uN*${clear ? '.35' : '1.15'};${clear ? ' totalEmissiveRadiance+=vec3(.2,.22,.22)*man*(1.-.55*uN); float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.5); diffuseColor.a=mix(diffuseColor.a,1.,fr*.5);' : ''}`,
        );
    };
    m.customProgramCacheKey = () => 'academic-glass' + clear;
    return m;
  }
  const glassM = glassMat({}, false),
    clearM = glassMat({ transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide, forceSinglePass: true }, true),
    railM = new T.MeshStandardMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.32,
      roughness: 0.08,
      metalness: 0.2,
      side: T.DoubleSide,
      depthWrite: false,
      envMapIntensity: 1.6,
    }),
    glowM = new T.MeshBasicMaterial({ vertexColors: true });
  (ctx.onNight ??= []).push((n) => {
    night.value = n;
    glowM.color.setScalar(0.9 + n * 0.9);
  });
  const clear = new Mesh(),
    rail = new Mesh(),
    glow = new Mesh(),
    signs = new Mesh();
  // ------------------------------------------------------------ rings: an outline as a list of samples with outward normals and arc length
  const area = (p) =>
    p.reduce((s, a, i) => {
      const b = p[(i + 1) % p.length];
      return s + a[0] * b[1] - b[0] * a[1];
    }, 0);
  /** out = 1: normals away from the polygon; -1: into it (courts). breaks: arc lengths that must be samples. open: a line, not a loop (its outward side is on the left of its direction * out). */
  function ring(poly, out = 1, breaks = [], open = false) {
    const o = open ? out : (area(poly) > 0 ? 1 : -1) * out,
      n = poly.length,
      pts = [];
    let s = 0;
    const E = open ? n - 1 : n;
    for (let i = 0; i < E; i++) {
      const a = poly[i],
        b = poly[(i + 1) % n],
        l = hyp(b[0] - a[0], b[1] - a[1]);
      if (l < 1e-3) continue;
      const cut = [0];
      if (l > 3) cut.push(0.3, l - 0.3);
      for (const k of breaks) if (k > s + 0.02 && k < s + l - 0.02) cut.push(k - s);
      cut.sort((x, y) => x - y);
      for (const t of cut) {
        const u = t / l;
        pts.push({
          x: a[0] + (b[0] - a[0]) * u,
          z: a[1] + (b[1] - a[1]) * u,
          s: s + t,
          ex: ((b[1] - a[1]) / l) * o,
          ez: (-(b[0] - a[0]) / l) * o,
          v: t === 0,
        });
      }
      s += l;
    }
    const last = open ? { ...pts[pts.length - 1], x: poly[n - 1][0], z: poly[n - 1][1], s } : { ...pts[0], s };
    pts.push(last);
    pts.forEach((p, i) => {
      const q = i ? pts[i - 1] : open ? p : pts[pts.length - 2],
        m = 1 + p.ex * q.ex + p.ez * q.ez,
        k = Math.min(1.6, 1 / Math.max(0.4, m));
      p.ox = (p.ex + q.ex) * k;
      p.oz = (p.ez + q.ez) * k;
      const l = hyp(p.ox, p.oz) || 1;
      p.nx = p.ox / l;
      p.nz = p.oz / l;
    });
    if (!open) {
      const e = pts[pts.length - 1],
        f = pts[0];
      e.ox = f.ox;
      e.oz = f.oz;
      e.nx = f.nx;
      e.nz = f.nz;
    }
    return { pts, L: s, open };
  }
  const off = (p, o, y) => [p.x + p.ox * o, y, p.z + p.oz * o];
  function nearest(rg, x, z) {
    let bd = 1e9,
      bs = 0;
    for (let i = 0; i + 1 < rg.pts.length; i++) {
      const a = rg.pts[i],
        b = rg.pts[i + 1],
        dx = b.x - a.x,
        dz = b.z - a.z,
        t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))),
        d = hyp(x - a.x - dx * t, z - a.z - dz * t);
      if (d < bd) {
        bd = d;
        bs = a.s + (b.s - a.s) * t;
      }
    }
    return bs;
  }
  const cuts = (poly, out, gaps) => {
      const r = ring(poly, out);
      return gaps.map(([x, z, wd]) => {
        const s = nearest(r, x, z);
        return [s - wd / 2, s + wd / 2, r.L];
      });
    },
    inCut = (s, cs) => cs.some(([a, b, L]) => (s > a && s < b) || (s + L > a && s + L < b) || (s - L > a && s - L < b)),
    cutBreaks = (cs) => cs.flatMap(([a, b, L]) => [(a + L) % L, (b + L) % L]);
  // ------------------------------------------------------------ the bands
  const trap = (s, e, L) => {
    let d = s - e.s0;
    d = ((d % L) + L) % L;
    const l = e.s1 - e.s0;
    return d >= l ? 0 : d < e.r ? d / e.r : d > l - e.r2 ? (l - d) / e.r2 : 1;
  };
  function profile(L, ev, b) {
    return {
      breaks: ev.flatMap((e) => [e.s0, e.s0 + e.r, e.s1 - e.r2, e.s1].map((s) => ((s % L) + L) % L)),
      at(s) {
        let t = b.top,
          w1 = b.w1,
          w0 = b.w0,
          bo = b.bot;
        for (const e of ev) {
          const k = trap(s, e, L);
          if (!k) continue;
          t += k * (e.t ?? 0);
          w1 += k * (e.w1 ?? 0);
          w0 += k * (e.w0 ?? 0);
          bo += k * (e.b ?? 0);
        }
        if (w1 > t) w1 = t;
        if (w0 < bo) w0 = bo;
        if (w1 - w0 < 0.35) w1 = Math.min(t, w0 + 0.35);
        return [t, w1, w0, bo];
      },
    };
  }
  const KIND = {
    fold: { w1: -0.68, b: -0.08, w0: 0.1 },
    low: { b: -0.38, w0: 0.42 },
    both: { w1: -0.6, w0: 0.28, b: -0.4 },
    dip: { t: -0.62, w1: -0.62, w0: -0.22, b: -0.22 },
    swell: { t: 0.28, w1: 0.28, w0: -0.3, b: -0.3 },
    wedge: { t: 0.78, w1: -0.5, w0: 0.05, b: -0.1 },
    glassy: { t: -0.72, w1: -1.0, w0: -0.1, b: -0.32 },
  };
  /** A run of long folds round a ring: same order on every storey, drifting sideways as one goes up. */
  function folds(L, k, kinds, [l0, l1], [g0, g1], drift, seed, r0 = 2, r1 = 4.6) {
    const keep = sd;
    sd = seed;
    const ev = [];
    let s = R(2, 14);
    const seq = [];
    while (s < L - 8) {
      const l = R(l0, l1),
        kind = kinds[Math.floor(rnd() * kinds.length)];
      if (s + l > L - 4) break;
      seq.push([s, l, kind, R(r0, r1), R(r0, r1)]);
      s += l + R(g0, g1);
    }
    sd = seed * 31 + k * 977 + 5;
    for (let i = 0; i < 4; i++) rnd();
    for (const [a, l, kind, r, r2] of seq) {
      if (rnd() < 0.12) continue;
      const j = R(-1.6, 1.6) + (k - 4) * drift,
        x = l * R(0.8, 1.08);
      ev.push({ s0: a + j, s1: a + j + x, r, r2, kind, ...KIND[kind] });
    }
    sd = keep;
    return ev;
  }
  function band(
    M,
    rg,
    pf,
    y,
    col,
    { gaps = [], inner = GI + 0.12, planters = null, solid = true, soffitGlow = 0.12, joint = 1, face = 0.035 } = {},
  ) {
    const P = rg.pts.map((p) => {
      let [t, w1, w0, bo] = pf.at(p.s % rg.L);
      const g =
        inCut(p.s, gaps) || gaps.some(([a, b, L]) => [a, b].some((e) => Math.abs(((((p.s - e) % L) + L * 1.5) % L) - L / 2) < 0.04));
      if (g) {
        t = 0.015;
        w1 = Math.min(w1, 0.015);
        w0 = Math.min(w0, -0.35);
      }
      const cu = Math.min(0.42, (t - w1) * 0.52),
        cl = Math.min(0.32, (w0 - bo) * 0.4);
      return [
        [-0.5, 0],
        [-0.5, t],
        [-cu - 0.06, t],
        [-cu, t - 0.05],
        [0, Math.min(w1, t - 0.05)],
        [0, w0],
        [-cl, bo],
        [-inner, -TH - 0.01],
      ].map(([o, h]) => [o, h + y]);
    });
    const cols = [col.in ?? col.up, col.up, col.up, col.up, col.white, col.low, col.soffit].map(C),
      fl = [0, 0, 0, joint, joint, joint, 0],
      gl = [0.05, 0, face, face, face, face, soffitGlow];
    for (let i = 0; i + 1 < rg.pts.length; i++) {
      const a = rg.pts[i],
        b = rg.pts[i + 1],
        A = P[i],
        B = P[i + 1];
      if (b.s - a.s < 1e-3) continue;
      for (let k = 0; k < 7; k++) {
        const ha = hyp(A[k + 1][0] - A[k][0], A[k + 1][1] - A[k][1]),
          hb = hyp(B[k + 1][0] - B[k][0], B[k + 1][1] - B[k][1]);
        if (ha < 0.012 && hb < 0.012) continue;
        const N = (p, X, h) => {
          if (h < 0.012) return null;
          const no = (X[k][1] - X[k + 1][1]) / h,
            ny = (X[k + 1][0] - X[k][0]) / h;
          return [p.nx * no, ny, p.nz * no];
        };
        const na = N(a, A, ha) ?? N(a, B, hb),
          nb = N(b, B, hb) ?? N(b, A, ha),
          white = (k === 1 || k === 2 || k === 3) && A[3][1] - A[4][1] < 0.03 && B[3][1] - B[4][1] < 0.03;
        M.quad(
          off(a, ...A[k]),
          off(b, ...B[k]),
          off(b, ...B[k + 1]),
          off(a, ...A[k + 1]),
          na,
          white ? cols[4] : cols[k],
          [a.s, A[k][1], fl[k], gl[k]],
          [b.s, B[k][1], fl[k], gl[k]],
          [b.s, B[k + 1][1], fl[k], gl[k]],
          [a.s, A[k + 1][1], fl[k], gl[k]],
          nb,
          nb,
          na,
        );
      }
      const ta = P[i][1][1] - y,
        tb = P[i + 1][1][1] - y;
      if (ta > 0.1 && Math.min(ta, tb) < 0.86)
        for (const [o0, h0, h1] of [[-0.3, 0, 1.12]]) {
          const q = [0, 1, 0, 0];
          rail.quad(
            off(a, o0, y + Math.max(h0, ta - 0.05)),
            off(b, o0, y + Math.max(h0, tb - 0.05)),
            off(b, o0, y + h1),
            off(a, o0, y + h1),
            [a.nx, 0, a.nz],
            C('#a9cfc6'),
            q,
          );
          M.quad(
            off(a, o0 - 0.04, y + h1 + 0.03),
            off(b, o0 - 0.04, y + h1 + 0.03),
            off(b, o0 + 0.04, y + h1 + 0.03),
            off(a, o0 + 0.04, y + h1 + 0.03),
            [0, 1, 0],
            C('#b9bcbd'),
            q,
          );
          M.quad(
            off(a, o0 + 0.04, y + h1 + 0.03),
            off(b, o0 + 0.04, y + h1 + 0.03),
            off(b, o0 + 0.04, y + h1 - 0.03),
            off(a, o0 + 0.04, y + h1 - 0.03),
            [a.nx, 0, a.nz],
            C('#b9bcbd'),
            q,
          );
        }
      if (solid && !inCut((a.s + b.s) / 2, gaps)) edgeSolid(rg, i, y);
    }
    if (planters) planters(rg, pf, y);
  }
  let run = null;
  const flush = () => {
    if (run) ctx.wall(run.a[0], run.a[1], run.b[0], run.b[1], 0.5, run.y - 0.3, run.y + 1.15, false);
    run = null;
  };
  function edgeSolid(rg, i, y) {
    const a = rg.pts[i],
      b = rg.pts[i + 1],
      A = off(a, -0.25, 0),
      B = off(b, -0.25, 0);
    if (run && run.y === y && run.rg === rg && run.i === i - 1 && Math.abs(run.ex - a.ex) + Math.abs(run.ez - a.ez) < 1e-4) {
      run.b = [B[0], B[2]];
      run.i = i;
    } else {
      flush();
      run = { a: [A[0], A[2]], b: [B[0], B[2]], y, rg, i, ex: a.ex, ez: a.ez };
    }
  }
  // ------------------------------------------------------------ planters: leaf cards that spill over the band
  const fol = foliage(),
    leaf = { p: [], n: [], uv: [], c: [], i: [] },
    tcol = new T.Color();
  // sprays of small leaves hanging from the top edge of the picture
  fol.leafM.map = canvas(512, 512, (g, W) => {
    g.clearRect(0, 0, W, W);
    for (let i = 0; i < 9; i++) {
      const f = (i - 4) / 4;
      let x = 256 + f * 60 + R(-14, 14),
        y = 8,
        a = 1.57 - f * R(0.75, 1.05);
      const len = Math.round((i % 2 ? 30 : 42) * R(0.7, 1) * (1 - 0.3 * Math.abs(f)));
      for (let k = 0; k < len; k++) {
        const t = k / len,
          r = 17 * (1 - t * 0.6),
          nx = x + Math.cos(a) * 11,
          ny = y + Math.sin(a) * 11;
        g.strokeStyle = '#7c7a45';
        g.lineWidth = 4 * (1 - t) + 1.5;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(nx, ny);
        g.stroke();
        for (const e of [-1, 1]) {
          g.save();
          g.translate(nx, ny);
          g.rotate(a + e * R(0.7, 1.25));
          g.fillStyle = `hsl(${R(76, 104)},${R(36, 52)}%,${R(38, 74)}%)`;
          g.beginPath();
          g.moveTo(0, 0);
          g.quadraticCurveTo(r * 0.8, -r * 0.6, r * 1.8, 0);
          g.quadraticCurveTo(r * 0.8, r * 0.6, 0, 0);
          g.fill();
          g.restore();
        }
        x = nx;
        y = ny;
        a += R(-0.1, 0.1) + (1.57 - a) * 0.035;
        if (x < 34 || x > 478 || y > 470) break;
      }
    }
  });
  function card(x, y, z, nx, nz, size, tint, hang = false) {
    const k = leaf.p.length / 3;
    let ux, uz, vx, vy, vz;
    if (hang) {
      const a = Math.atan2(nz, nx) + 1.571 + R(-0.55, 0.55),
        o = R(0.1, 0.42);
      ux = Math.cos(a);
      uz = Math.sin(a);
      vx = -nx * o;
      vz = -nz * o;
      vy = 1;
    } else {
      const a = R(0, 6.28),
        t = R(-0.6, 0.6);
      ux = Math.cos(a);
      uz = Math.sin(a);
      vy = -Math.cos(t);
      vx = -uz * Math.sin(t);
      vz = ux * Math.sin(t);
    }
    tcol.set(tint).multiplyScalar(R(0.7, 1.12));
    for (const [e, f] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const sh = hang ? 1 : f < 0 ? 1.08 : 0.72;
      leaf.p.push(x + (ux * e + vx * f) * size, y + vy * f * size, z + (uz * e + vz * f) * size);
      leaf.n.push(nx * 0.5, 0.85, nz * 0.5);
      leaf.uv.push(e / 2 + 0.5, f / 2 + 0.5);
      leaf.c.push(tcol.r * sh, tcol.g * sh, tcol.b * sh);
    }
    leaf.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  function plant(M, rg, pf, y, s0, s1, dense, flowers, gaps = []) {
    let n = 0;
    for (let s = s0 + 0.4; s < s1 - 0.4; s += (R(0.42, 0.72) / dense) * (ctx.low ? 2 : 1)) {
      const m = ((s % rg.L) + rg.L) % rg.L;
      if (inCut(m, gaps) || inCut(m - 0.7, gaps) || inCut(m + 0.7, gaps)) continue;
      let i = rg.pts.findIndex((p) => p.s > m) - 1;
      if (i < 0) continue;
      const a = rg.pts[i],
        b = rg.pts[i + 1],
        t = (m - a.s) / (b.s - a.s || 1),
        x = a.x + (b.x - a.x) * t,
        z = a.z + (b.z - a.z) * t,
        top = pf.at(m)[0],
        sz = R(0.36, 0.58) * (0.7 + 0.45 * Math.sin(s * 0.7) ** 2),
        tn = rnd() < 0.5 ? '#94b45c' : '#769c48';
      if (n++ % 5 < 2) card(x + a.nx * R(-0.02, 0.1), y + top + 0.1 - sz * 0.8, z + a.nz * R(-0.02, 0.1), a.nx, a.nz, sz, tn, true);
      else card(x + a.nx * R(-0.5, -0.12), y + top + sz * 0.62, z + a.nz * R(-0.5, -0.12), a.nx, a.nz, sz * 0.85, tn);
      if (flowers && rnd() < 0.75)
        for (let f = 0; f < 4; f++) {
          const c = rnd() < 0.62 ? '#d55fae' : '#f1e6ee',
            px = x + a.nx * R(-0.35, 0.2) + R(-0.3, 0.3),
            pz = z + a.nz * R(-0.35, 0.2) + R(-0.3, 0.3),
            py = y + top + R(0.02, 0.6),
            h = 0.045;
          M.quad(
            [px - a.nz * h, py - h, pz + a.nx * h],
            [px + a.nz * h, py - h, pz - a.nx * h],
            [px + a.nz * h, py + h, pz - a.nx * h],
            [px - a.nz * h, py + h, pz + a.nx * h],
            [a.nx * 0.6, 0.8, a.nz * 0.6],
            C(c),
            [0, 1, 0, 0],
          );
        }
    }
  }
  // ------------------------------------------------------------ glass and walls
  const roomsAt = (y) =>
    Object.entries(ROOM)
      .filter(([n, r]) => Math.abs(r.y - y) < 0.2 && !['roofgarden', 'centre', 'hostelroom', 'lounge', 'rooftop'].includes(n))
      .map(([, r]) => r.poly);
  const wallSolid = (a, b, y0, y1, t = 0.3) => ctx.wall(a[0], a[1], b[0], b[1], t, y0, y1, true);
  function ribbon(G, M, poly, k, bid, { gaps = [], walk = false, blades = true, tint = '#3d555d', wall = null } = {}) {
    const y = LV[k],
      H = LV[k + 1] - LV[k] - TH,
      cs = cuts(poly, 1, gaps),
      nine = wall ? Array.from({ length: 80 }, (_, i) => i * 9) : [],
      rg = ring(poly, 1, [...cutBreaks(cs), ...nine]),
      col = C(tint),
      seed = k * 17 + bid * 5;
    for (let i = 0; i + 1 < rg.pts.length; i++) {
      const a = rg.pts[i],
        b = rg.pts[i + 1];
      if (b.s - a.s < 1e-3) continue;
      const open = inCut((a.s + b.s) / 2, cs),
        n = [a.nx, 0, a.nz],
        nb = [b.nx, 0, b.nz];
      const wc = open || !wall ? null : wall(Math.floor((a.s + b.s) / 18));
      if (wc)
        M.quad(
          [a.x, y, a.z],
          [b.x, y, b.z],
          [b.x, y + H, b.z],
          [a.x, y + H, a.z],
          n,
          C(wc[0]),
          [a.s, 0, 7, wc[1]],
          [b.s, 0, 7, wc[1]],
          [b.s, H, 7, wc[1]],
          [a.s, H, 7, wc[1]],
          nb,
          nb,
          n,
        );
      if (!open && !wc)
        G.quad(
          [a.x, y, a.z],
          [b.x, y, b.z],
          [b.x, y + H, b.z],
          [a.x, y + H, a.z],
          n,
          col,
          [a.s, 0, seed, H],
          [b.s, 0, seed, H],
          [b.s, H, seed, H],
          [a.s, H, seed, H],
          nb,
          nb,
          n,
        );
      if (blades && !open) {
        const h = y + 2.5,
          q = [0, 1, 0, 0],
          c = C('#9da3a6'),
          o0 = 0.35,
          o1 = 0.72;
        M.quad(off(a, o0, h), off(b, o0, h), off(b, o1, h), off(a, o1, h), [0, 1, 0], c, q);
        M.quad(off(a, o0, h - 0.05), off(b, o0, h - 0.05), off(b, o1, h - 0.05), off(a, o1, h - 0.05), [0, -1, 0], c, q);
        M.quad(off(a, o1, h - 0.05), off(b, o1, h - 0.05), off(b, o1, h), off(a, o1, h), n, c, q);
      }
    }
    if (!walk) return rg; // on walkable storeys: mullions seen from inside, and solids
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length],
        l = hyp(b[0] - a[0], b[1] - a[1]);
      let s0 = 0;
      {
        let s = 0;
        for (let j = 0; j < i; j++) s += hyp(poly[j + 1][0] - poly[j][0], poly[j + 1][1] - poly[j][1]);
        s0 = s;
      }
      if (l < 0.01) continue;
      const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        e = rg.pts.find((p) => p.s >= s0 - 1e-3),
        nx = -e.ex,
        nz = -e.ez,
        d = C('#33383b'),
        q = [0, 1, 0, 0.1];
      for (let t = Math.ceil(s0 / 1.5) * 1.5 - s0; t < l; t += 1.5) {
        if (inCut(s0 + t, cs)) continue;
        const x = a[0] + u[0] * t + nx * 0.03,
          z = a[1] + u[1] * t + nz * 0.03,
          h = 0.04;
        M.quad(
          [x - u[0] * h, y, z - u[1] * h],
          [x + u[0] * h, y, z + u[1] * h],
          [x + u[0] * h, y + H, z + u[1] * h],
          [x - u[0] * h, y + H, z - u[1] * h],
          [nx, 0, nz],
          d,
          q,
        );
      }
      const at = [0, l];
      for (const [c0, c1, L] of cs)
        for (const c of [c0, c1]) for (const v of [c - s0, c + L - s0, c - L - s0]) if (v > 0 && v < l) at.push(v);
      at.sort((x, z) => x - z);
      for (let j = 0; j + 1 < at.length; j++)
        if (at[j + 1] - at[j] > 0.05 && !inCut(s0 + (at[j] + at[j + 1]) / 2, cs)) {
          const A = [a[0] + u[0] * at[j], a[1] + u[1] * at[j]],
            B = [a[0] + u[0] * at[j + 1], a[1] + u[1] * at[j + 1]];
          wallSolid(A, B, y - 0.2, y + 3);
          const c = C('#33383b'),
            hq = (h, t) =>
              M.quad(
                [A[0] + nx * 0.035, y + h, A[1] + nz * 0.035],
                [B[0] + nx * 0.035, y + h, B[1] + nz * 0.035],
                [B[0] + nx * 0.035, y + h + t, B[1] + nz * 0.035],
                [A[0] + nx * 0.035, y + h + t, A[1] + nz * 0.035],
                [nx, 0, nz],
                c,
                [0, 1, 0, 0.1],
              );
          hq(3.01, 0.08);
          hq(0, 0.1);
        }
    }
    return rg;
  }
  /** One painted wall seen from both sides. */
  function wall2(M, a, b, y, H, s0 = 0, solid = true, n = null) {
    const l = hyp(b[0] - a[0], b[1] - a[1]);
    if (l < 0.05) return;
    const N = n ?? [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l],
      t = 0.1,
      c = [1, 1, 1],
      Q = (s, v) => [s, v, 2, 0.32];
    for (const e of [1, -1]) {
      const x = N[0] * t * e,
        z = N[2] * t * e;
      M.quad(
        [a[0] + x, y, a[1] + z],
        [b[0] + x, y, b[1] + z],
        [b[0] + x, y + H, b[1] + z],
        [a[0] + x, y + H, a[1] + z],
        [N[0] * e, 0, N[2] * e],
        c,
        Q(s0, 0),
        Q(s0 + l, 0),
        Q(s0 + l, H),
        Q(s0, H),
      );
    }
    for (const [p, e] of [
      [a, -1],
      [b, 1],
    ]) {
      const x = N[0] * t,
        z = N[2] * t,
        d = [((b[0] - a[0]) / l) * e, 0, ((b[1] - a[1]) / l) * e];
      M.quad(
        [p[0] + x, y, p[1] + z],
        [p[0] - x, y, p[1] - z],
        [p[0] - x, y + H, p[1] - z],
        [p[0] + x, y + H, p[1] + z],
        d,
        C('#8d8794'),
        [0, 1, 0, 0.3],
      );
    }
    if (solid) wallSolid(a, b, y - 0.2, y + 3.2, 0.25);
  }
  const segD = (x, z, [a, b]) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    return hyp(x - a[0] - dx * t, z - a[1] - dz * t);
  };
  /** Wall behind the balcony corridor of a court. Leaves out rooms, lobbies and ways; closes its ends towards the outside glass. */
  function courtWall(M, court, k, footprint, free, shafts, walk) {
    const poly = smooth(inset(court, -3.3), 4, 3),
      rg = ring(poly, -1),
      y = LV[k],
      H = LV[k + 1] - LV[k] - TH,
      rooms = walk ? roomsAt(y) : [],
      hits = (x, z) => rooms.some((p) => inside(p, x, z)),
      bad = (x, z) =>
        hits(x, z) ||
        free.some((f) => (f.x0 !== undefined ? x > f.x0 && x < f.x1 : segD(x, z, f.seg) < f.w / 2)) ||
        shafts.some((p) => inside(p, x, z)) ||
        rooms.some((p) => p.some((q, i) => segD(x, z, [q, p[(i + 1) % p.length]]) < 0.7)),
      step = [];
    for (let i = 0; i + 1 < rg.pts.length; i++) {
      const a = rg.pts[i],
        b = rg.pts[i + 1],
        n = Math.max(1, Math.round((b.s - a.s) / 1.5));
      if (b.s - a.s < 1e-3) continue;
      for (let j = 0; j < n; j++) {
        const P = (t) => [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t],
          A = P(j / n),
          B = P((j + 1) / n);
        step.push({ A, B, s: a.s + ((b.s - a.s) * j) / n, ex: a.ex, ez: a.ez, ok: !(bad(...A) || bad(...B)) });
      }
    }
    const n = step.length;
    if (!step.some((q) => q.ok)) return;
    let st = step.findIndex((q, i) => q.ok && !step[(i + n - 1) % n].ok);
    const whole = st < 0;
    if (whole) st = 0;
    let cur = null;
    const end = (p, q) => {
      const o = [-q.ex, -q.ez];
      let d = 0,
        i = p[0],
        j = p[1];
      while (d < 40) {
        d += 0.4;
        i = p[0] + o[0] * d;
        j = p[1] + o[1] * d;
        if (!inside(footprint, i, j) || hits(i, j) || shafts.some((r) => inside(r, i, j))) break;
      }
      if (d < 39 && d > 0.9) wall2(M, p, [i, j], y, H, q.s, walk);
    };
    for (let c = 0; c <= n; c++) {
      const q = step[(st + c) % n],
        same = cur && c < n && q.ok && Math.abs(q.ex - cur.ex) + Math.abs(q.ez - cur.ez) < 1e-3;
      if (same) {
        cur.B = q.B;
        cur.q = q;
        continue;
      }
      if (cur) {
        wall2(M, cur.A, cur.B, y, H, cur.s, walk, [cur.ex, 0, cur.ez]);
        if (!whole && !(c < n && q.ok)) end(cur.B, cur.q);
      }
      cur = null;
      if (c < n && q.ok) {
        if (!whole && !step[(st + c + n - 1) % n].ok) end(q.A, q);
        cur = { ...q, q };
      }
    }
    const mid = ring(smooth(inset(court, -1.7), 3, 2), -1);
    for (const p of along(mid, 4.4)) lightAt(p.x, LV[k + 1] - TH - 0.02, p.z, 0.16);
  }
  const along = (rg, d) => {
    const o = [];
    let s = d / 2;
    for (let i = 0; i + 1 < rg.pts.length; i++) {
      const a = rg.pts[i],
        b = rg.pts[i + 1];
      while (s <= b.s) {
        const t = (s - a.s) / (b.s - a.s || 1);
        o.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, nx: a.ex, nz: a.ez });
        s += d;
      }
    }
    return o;
  };
  const lightAt = (x, y, z, r, c = '#ffe9c8') =>
    glow.quad([x - r, y, z - r], [x + r, y, z - r], [x + r, y, z + r], [x - r, y, z + r], [0, -1, 0], C(c), [0, 0, 0, 0]);
  // ------------------------------------------------------------ signs
  const TX = [
    '1',
    '2',
    '3',
    '5',
    'Level 1',
    'Level 2',
    'Level 3',
    'Level 5',
    'Lobby F',
    'Lobby E',
    'Lobby C',
    'Lobby O',
    'Library',
    'Lecture theatre',
    'Fab Lab',
    'Food row',
    'Auditorium',
    'Lift lobby F',
    'Lift lobby O',
    'Building 3',
    'Canteen, level 2',
    'Campus Centre',
    'Studios, level 5',
    'Print room, Pi Lab',
    'Lobby B',
  ];
  const atlas = canvas(1024, 896, (g) =>
    TX.forEach((t, i) => {
      const x = (i % 4) * 256,
        y = Math.floor(i / 4) * 128;
      g.fillStyle = i < 4 ? '#43474a' : i < 12 || i > 23 ? '#2f2b36' : '#26292b';
      g.fillRect(x, y, 256, 128);
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      let s = i < 4 ? 128 : 62;
      do {
        g.font = `${i < 4 ? 800 : 600} ${s}px Archivo, Arial, sans-serif`;
        s *= 0.95;
      } while (g.measureText(t).width > 226);
      g.fillText(t, x + 128, y + 68);
      if (i > 11 && i < 24) {
        g.fillStyle = '#a9c832';
        g.fillRect(x, y + 118, 256, 10);
      }
    }),
  );
  const signM = new T.MeshStandardMaterial({ map: atlas, emissiveMap: atlas, emissive: '#fff', emissiveIntensity: 0.25, roughness: 0.55 });
  ctx.onNight.push((n) => {
    signM.emissiveIntensity = 0.12 + n * 0.6;
  });
  function sign(t, x, y, z, h, wd, ht = wd / 2) {
    const i = TX.indexOf(t),
      u0 = (i % 4) / 4,
      v1 = 1 - Math.floor(i / 4) / 7,
      e = 0.003,
      r = [Math.cos(h), -Math.sin(h)],
      P = (a, b) => [x + (r[0] * a * wd) / 2, y + (b * ht) / 2, z + (r[1] * a * wd) / 2];
    signs.quad(
      P(-1, -1),
      P(1, -1),
      P(1, 1),
      P(-1, 1),
      [Math.sin(h), 0, Math.cos(h)],
      [1, 1, 1],
      [u0 + e, v1 - 1 / 7 + e, 0, 0],
      [u0 + 0.25 - e, v1 - 1 / 7 + e, 0, 0],
      [u0 + 0.25 - e, v1 - e, 0, 0],
      [u0 + e, v1 - e, 0, 0],
    );
  }
  const frame = (x, z, h) => ({ x, z, h, f: [Math.sin(h), Math.cos(h)], r: [Math.cos(h), -Math.sin(h)] }),
    local = (F, a, b) => [F.x + F.r[0] * a + F.f[0] * b, F.z + F.r[1] * a + F.f[1] * b];
  // ------------------------------------------------------------ lifts. F = middle of the shaft front, h = the way the doors face
  const SW = 4.2,
    SD = 2.6;
  const shaftPoly = (F, m = 0) => [
    local(F, -SW / 2 - m, m),
    local(F, SW / 2 + m, m),
    local(F, SW / 2 + m, -SD - m),
    local(F, -SW / 2 - m, -SD - m),
  ];
  const LIFT = {
    F: { b: 'B2', at: frame(...w(257.7, 436), Math.PI / 2) },
    E: { b: 'B2', at: frame(...w(387.7, 359), 0) },
    C: { b: 'B1', at: frame(...w(257.7, 491.5), Math.PI / 2) },
    B: {
      b: 'B3',
      at: (() => {
        const p = w(422, 438.8),
          h = Math.atan2(-0.995, 0.1);
        return frame(p[0] - Math.sin(h) * 6.45, p[1] - Math.cos(h) * 6.45, h);
      })(),
    },
    O: {
      b: 'B5',
      at: (() => {
        const p = w(306.4, 295.6),
          n = [0.907, 0.421];
        return frame(p[0] - n[0] * 4, p[1] - n[1] * 4, Math.atan2(n[0], n[1]));
      })(),
    },
  };
  function lift(M, id, name, levels, notes, top) {
    const F = LIFT[id].at;
    for (let k = 1; k < top; k++) {
      const y = LV[k],
        H = LV[k + 1] - LV[k] - TH;
      M.box(F, 0, y, -SD / 2, SW, H, SD, k % 2 ? '#4a4356' : '#5a5366', [0, 1, 0, 0.3]);
    }
    ctx.solid(shaftPoly(F), 0, LV[top], true);
    const stops = [];
    for (const k of levels) {
      const y = LV[k],
        g = [0, 1, 0, 0.35];
      M.box(F, 0, y, 0.03, SW, 2.62, 0.05, '#2b2832', g);
      for (const a of [-1.02, 1.02]) {
        M.box(F, a, y, 0.07, 1.36, 2.32, 0.08, '#85898c', g);
        for (const e of [-1, 1]) M.box(F, a + e * 0.283, y + 0.02, 0.12, 0.55, 2.16, 0.04, '#b9bdc0', g);
        M.box(F, a, y, 0.55, 1.2, 0.045, 0.9, '#6d7074', [0, 1, 0, 0]);
        const p = local(F, a, 0.17),
          n = [F.f[0], 0, F.f[1]],
          u = (dx, dy) => [p[0] + F.r[0] * dx, y + 2.46 + dy, p[1] + F.r[1] * dx];
        M.box(F, a, y + 2.36, 0.1, 0.5, 0.2, 0.1, '#15171a');
        glow.quad(u(-0.16, -0.05), u(0.16, -0.05), u(0.16, 0.05), u(-0.16, 0.05), n, C('#ff8a3c'), [0, 0, 0, 0]);
      }
      M.box(F, 0, y + 0.95, 0.09, 0.2, 0.42, 0.06, '#d4d7d8', g);
      for (const e of [0, 1]) {
        const p = local(F, 0, 0.125),
          yy = y + 1.1 + e * 0.13,
          r = 0.035;
        glow.quad(
          [p[0] - F.r[0] * r, yy - r, p[1] - F.r[1] * r],
          [p[0] + F.r[0] * r, yy - r, p[1] + F.r[1] * r],
          [p[0] + F.r[0] * r, yy + r, p[1] + F.r[1] * r],
          [p[0] - F.r[0] * r, yy + r, p[1] - F.r[1] * r],
          [F.f[0], 0, F.f[1]],
          C(e ? '#ffd9a0' : '#8fb7ff'),
          [0, 0, 0, 0],
        );
      }
      let q = local(F, -0.85, 0.075);
      sign('Level ' + k, q[0], y + 3.1, q[1], F.h, 1.5, 0.66);
      q = local(F, 0.85, 0.075);
      sign('Lobby ' + id, q[0], y + 3.1, q[1], F.h, 1.5, 0.66);
      q = local(F, 0, 1.9);
      lightAt(q[0], LV[k + 1] - TH - 0.03, q[1], 0.35);
      ctx.lamp(q[0], y + 3.4, q[1], 26, 12, '#ffe6c4', 0.7);
      q = local(F, 0, 2.1);
      stops.push({ level: 'Level ' + k, y, x: q[0], z: q[1], h: F.h, note: notes[k] });
    }
    ctx.lift('academic-' + id, name, stops);
  }
  // ------------------------------------------------------------ colours and styles
  const LIME = '#a3c12c',
    LIME2 = '#8bab24',
    PALE = '#bcd07a',
    WHITE = '#f7f7f3',
    GREY = '#474b4e';
  const COURTC = [
    null,
    null,
    { up: '#cf6f86', low: '#b34a66' },
    { up: '#bfd552', low: '#a4bf25' },
    { up: '#b3204a', low: '#b3204a' },
    { up: '#b9d03a', low: '#a9c874' },
    { up: '#b3204a', low: '#c4486c' },
    { up: '#b9d03a', low: '#b5d08e' },
    { up: '#e6e9e4', low: PALE },
  ];
  const px = (a) => a.map(([x, y, d]) => [...w(x, y), d]),
    X0 = w(257, 0)[0],
    X1 = w(289, 0)[0],
    pass = { x0: X0 - 0.4, x1: X1 + 0.4 },
    way = (a, b, wd) => ({ seg: [w(...a), w(...b)], w: wd });
  const clip = (poly, keep) => {
    const o = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length],
        a = keep(p),
        b = keep(q);
      if (a >= 0) o.push(p);
      if (a >= 0 !== b >= 0) {
        const t = a / (a - b);
        o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    });
    return o;
  };
  const dedupe = (p) =>
    p.filter((a, i) => {
      const b = p[(i + 1) % p.length];
      return hyp(a[0] - b[0], a[1] - b[1]) > 0.05;
    });
  const tower5 = clip(PLAN.B5.outer, ([x, z]) => {
    const [a, b] = [w(359, 238), w(320, 325)];
    return (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
  });
  const BRX = (283.3 - 259) * PLAN.S - 0.9,
    brN = w(271.2, 448),
    brS = w(271.6, 479.3),
    RG = { B1: [...w(377, 502.5), 5], B2: [...w(382, 443.3), 5], B3: [...w(422, 438.8), 5] };
  const outerCol = { white: WHITE, up: LIME, low: LIME2, soffit: '#93b02c', in: '#c9cdc6' };
  // the library is two storeys high under the east court of building 1, behind a slanted glass diagonal: level 2 has one hole for the open triangle and the tall room
  const LIB = W([
      [288.3, 513.3],
      [302.4, 514.9],
      [305.2, 516.9],
      [349.1, 521.7],
      [346, 563.7],
      [335.9, 561.6],
      [333, 563.9],
      [289.3, 558],
      [287, 554.7],
    ]),
    LIBROOF = W([
      [300.5, 511.5],
      [354.4, 516.2],
      [351.6, 569],
      [337, 567],
      [333.2, 559.5],
    ]);
  const BLD = {
    B1: {
      id: 1,
      hole2: LIB,
      top: 8,
      outer: () => PLAN.B1.outer,
      courts: PLAN.B1.courts,
      deck: [2, 2.5],
      gaps: { 3: [[...brS, BRX], RG.B1], 5: [[...brS, BRX]] },
      gi: { 5: 0.9 },
      kinds: ['wedge', 'low', 'both', 'dip', 'wedge', 'swell'],
      col: outerCol,
      drift: 1.5,
      seed: 91,
      free: { 3: [way([347, 523], [377, 502.5], 7)], 5: [way([291, 509], [371, 514], 11)] },
      walk: [2, 3, 5],
    },
    B2: {
      id: 2,
      top: 8,
      outer: () => PLAN.B2.outer,
      courts: PLAN.B2.courts,
      deck: [1, 2],
      courtGaps: { 2: [[-116.1, -28.5, 17, 0]] },
      gaps: { 3: [[...brN, BRX], RG.B2], 5: [[...brN, BRX]] },
      gi: {},
      kinds: ['fold', 'wedge', 'low', 'dip', 'fold', 'both'],
      col: outerCol,
      drift: -1.7,
      seed: 57,
      free: {
        2: [way([362, 370], [388, 363], 7)],
        3: [way([355, 419], [382, 443.3], 7), way([362, 370], [388, 363], 7)],
        5: [way([362, 370], [388, 363], 7)],
      },
      walk: [2, 3, 5],
    },
    B3: {
      id: 3,
      top: 8,
      outer: () => PLAN.B3.outer,
      courts: [],
      deck: [],
      gaps: { 3: [RG.B3] },
      gi: {},
      kinds: ['low', 'dip', 'swell'],
      col: { white: WHITE, up: '#cfccd6', low: '#8b8a92', soffit: '#87858c', in: '#c9cdc6' },
      drift: 0.8,
      seed: 23,
      free: {},
      walk: [3],
      glass: '#475558',
      wall: { p: 0.7, c: ['#b3b1aa', '#a3a19b', '#b3b1aa'] },
    },
    B5: {
      id: 5,
      top: 7,
      outer: (k) => (k > 3 ? tower5 : PLAN.B5.outer),
      foot: (k) => (k > 2 ? tower5 : PLAN.B5.outer),
      courts: [],
      deck: [],
      gaps: {},
      gi: {},
      kinds: ['both', 'low', 'fold', 'both', 'dip'],
      col: { white: WHITE, up: '#9389a4', low: '#7f7494', soffit: '#726884', in: '#c9c7cf' },
      drift: 1.2,
      seed: 77,
      free: {},
      walk: [2],
      glass: '#474c5a',
      wall: { p: 0.55, c: ['#8d859c', '#77727f', '#a19ea3', '#847b95'] },
    },
  };
  const holeJoin = (o, hs) => {
    let p = [...o];
    for (const h of hs) {
      let bi = 0,
        bj = 0,
        bd = 1e9;
      p.forEach((a, i) =>
        h.forEach((b, j) => {
          const d = hyp(a[0] - b[0], a[1] - b[1]);
          if (d < bd) {
            bd = d;
            bi = i;
            bj = j;
          }
        }),
      );
      p = [...p.slice(0, bi + 1), ...h.slice(bj), ...h.slice(0, bj + 1), ...p.slice(bi)];
    }
    return p;
  };
  // ------------------------------------------------------------ level 1: dark grey panels and tall glass, set back under the first band
  const DOORS = [],
    B3DOOR = [];
  function ground(M, poly, bid, { doors = [], glassy = 0.6 }) {
    const ds = doors.map((d) => ({ ...d, p: w(...d.at) })),
      cs = cuts(
        poly,
        1,
        ds.map((d) => [...d.p, d.wd]),
      ),
      rg0 = ring(poly, 1),
      br = [];
    for (let s = 0; s < rg0.L; s += 6) br.push(s);
    const rg = ring(poly, 1, [...cutBreaks(cs), ...br]),
      H = LV[2] - TH;
    const m0 = (a, b, i) => (i ? (a.z + b.z) / 2 : (a.x + b.x) / 2);
    let prev = null;
    const done = () => {
      if (prev) wallSolid(prev.a, prev.b, 0, H);
      prev = null;
    };
    for (let i = 0; i + 1 < rg.pts.length; i++) {
      const a = rg.pts[i],
        b = rg.pts[i + 1],
        m = (a.s + b.s) / 2;
      if (b.s - a.s < 1e-3) continue;
      const open = inCut(m, cs),
        near = ds.some((d) => !d.skip && hyp((a.x + b.x) / 2 - d.p[0], (a.z + b.z) / 2 - d.p[1]) < 11),
        hash = Math.abs(Math.sin(Math.floor(m / 6) * 37.7 + bid * 5.1)),
        gls = near || hash < glassy,
        n = [a.nx, 0, a.nz],
        nb = [b.nx, 0, b.nz],
        y0 = open ? 2.9 : 0,
        Q = (p, y) => [p.s, y, 4, 0],
        G4 = (p, y) => [p.s, y, 4, 0.03 + 0.3 * (y / H)];
      if (open && ds.some((d) => d.skip && hyp(m0(a, b, 0) - d.p[0], m0(a, b, 1) - d.p[1]) < d.wd / 2)) {
        done();
        continue;
      }
      if (gls || open) {
        const q = (p, y) => [p.s, y, bid * 5, H];
        clear.quad(
          [a.x, y0, a.z],
          [b.x, y0, b.z],
          [b.x, H, b.z],
          [a.x, H, a.z],
          n,
          C('#22363a'),
          q(a, y0),
          q(b, y0),
          q(b, H),
          q(a, H),
          nb,
          nb,
          n,
        );
        if (!open)
          M.quad(
            [a.x + a.nx * 0.05, 0, a.z + a.nz * 0.05],
            [b.x + b.nx * 0.05, 0, b.z + b.nz * 0.05],
            [b.x + b.nx * 0.05, 0.16, b.z + b.nz * 0.05],
            [a.x + a.nx * 0.05, 0.16, a.z + a.nz * 0.05],
            n,
            C('#2c2f31'),
            Q(a, 0),
          );
      } else {
        M.quad([a.x, 0, a.z], [b.x, 0, b.z], [b.x, H, b.z], [a.x, H, a.z], n, C(GREY), G4(a, 0), G4(b, 0), G4(b, H), G4(a, H), nb, nb, n);
        M.quad(off(a, -0.15, 0), off(b, -0.15, 0), off(b, -0.15, H), off(a, -0.15, H), [-a.nx, 0, -a.nz], C('#a9a6ae'), [0, 1, 0, 0.3]);
      }
      if (open) {
        done();
        continue;
      }
      if (prev && Math.abs(prev.ex - a.ex) + Math.abs(prev.ez - a.ez) < 1e-3 && prev.i === i - 1) {
        prev.b = [b.x, b.z];
        prev.i = i;
      } else {
        done();
        prev = { a: [a.x, a.z], b: [b.x, b.z], ex: a.ex, ez: a.ez, i };
      }
    }
    done();
    ds.filter((d) => !d.skip).forEach((d) => {
      const s = nearest(rg, ...d.p),
        i = Math.max(0, rg.pts.findIndex((p) => p.s > s) - 1),
        a = rg.pts[i],
        b = rg.pts[i + 1],
        t = (s - a.s) / (b.s - a.s || 1),
        F = frame(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, Math.atan2(a.ex, a.ez));
      let W0 = d.wd,
        dp = 0.5;
      if (d.chord) {
        const at = (v) => {
            const m = ((v % rg.L) + rg.L) % rg.L,
              j = Math.max(0, rg.pts.findIndex((p) => p.s > m) - 1),
              p = rg.pts[j],
              q = rg.pts[j + 1],
              u = (m - p.s) / (q.s - p.s || 1);
            return [p.x + (q.x - p.x) * u, p.z + (q.z - p.z) * u];
          },
          p = at(s - d.wd / 2),
          q = at(s + d.wd / 2),
          l = hyp(q[0] - p[0], q[1] - p[1]),
          n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l],
          sg = n[0] * a.ex + n[1] * a.ez > 0 ? 1 : -1;
        Object.assign(F, frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(n[0] * sg, n[1] * sg)));
        W0 = l;
        dp = 1.3;
        B3DOOR.push(p, q);
      }
      const c = d.color ?? LIME;
      for (const e of [-1, 1]) M.box(F, e * (W0 / 2 + 0.09), 0, 0.1, 0.18, 2.95, dp, c);
      M.box(F, 0, 2.95, 0.1, W0 + 0.36, 0.2, dp, c);
      lightAt(...(([x, z]) => [x, 2.94, z])(local(F, 0, 0.1)), 0.2);
      if (d.sign) {
        const q = local(F, 0, 0.13 + dp / 2);
        sign(d.sign, q[0], 3.5, q[1], F.h, 2.6, 0.66 * 1.0);
      }
      DOORS.push({ name: d.sign ?? d.name, x: F.x, z: F.z, h: F.h, wd: d.wd });
    });
    return rg;
  }
  // ------------------------------------------------------------ put a building together
  const skins = {},
    meshes = [];
  for (const [bn, B] of Object.entries(BLD)) {
    const M = (skins[bn] = new Mesh()),
      G = new Mesh(),
      sm = (p, r = 5) => dedupe(smooth(p, r, 4)),
      foot = B.foot ?? B.outer,
      shafts = Object.values(LIFT)
        .filter((l) => l.b === bn)
        .map((l) => shaftPoly(l.at, 0.2)),
      tops = new Set([8, 7]);
    for (let k = 2; k <= B.top; k++) {
      const roof = k === B.top,
        y = LV[k],
        out = B.outer(k),
        op = sm(out),
        holes = [...(k === 2 && B.hole2 ? [B.hole2] : []), ...B.courts.filter((_, i) => k > B.deck[i]).map((c) => sm(c, 4))],
        flatRoof = bn === 'B5' && k === 3;
      // slab: floor and ceiling
      M.flat(op, holes, y, 1, roof || flatRoof ? '#a8a49a' : '#8b8983', roof || flatRoof ? 0 : 0.26, roof || flatRoof ? 0 : 5);
      M.flat(op, holes, y - TH, -1, k % 2 ? '#c4bfcb' : '#b4adbd', 0.5, 6);
      // outer band
      const L = ring(op).L,
        ev = folds(
          L,
          k,
          B.kinds,
          bn === 'B5' ? [26, 48] : [15, 33],
          bn === 'B3' ? [16, 34] : bn === 'B5' ? [3, 9] : [5, 15],
          B.drift,
          B.seed,
        ),
        pf = profile(L, ev, roof ? { top: 1.45, w1: 1.45, w0: -0.7, bot: -0.7 } : { top: 1.08, w1: 1.08, w0: -0.78, bot: -0.78 }),
        gaps = cuts(op, 1, B.gaps[k] ?? []),
        rg = ring(op, 1, [...pf.breaks, ...cutBreaks(gaps), ...gaps.flatMap(([a, b, l]) => [(a - 0.05 + l) % l, (b + 0.05) % l])]);
      band(M, rg, pf, y, B.col, {
        gaps,
        solid: B.walk.includes(k),
        planters:
          bn === 'B3' || bn === 'B5' || roof
            ? null
            : (r, p, yy) => {
                for (const e of ev)
                  if (e.kind === 'fold' && (k + Math.round(e.s0 / 40)) % 3) plant(M, r, p, yy, e.s0 + e.r, e.s1 - e.r2, 1.5, false, gaps);
              },
      });
      // thin lime slots in the white
      if (bn !== 'B3') {
        const S1 = bn === 'B5' ? '#948ba6' : LIME,
          S2 = bn === 'B5' ? '#625a72' : '#56701a';
        sd = B.seed * 7 + k * 131;
        for (let i = 0; i < 26; i++) {
          const s = R(4, L - 18),
            l = R(7, 15),
            h = 0.26,
            yy = R(-0.3, 0.45),
            i0 = rg.pts.findIndex((p) => p.s > s) - 1,
            q = [s, s + l / 2, s + l].map((t) => pf.at(t));
          if (
            i0 < 0 ||
            q.some((t) => t[1] < yy + h + 0.22 || t[2] > yy - 0.2) ||
            inCut(s, gaps) ||
            inCut(s + l, gaps) ||
            inCut(s + l / 2, gaps)
          )
            continue;
          const a = rg.pts[i0],
            e = rg.pts.findIndex((p) => p.s > s + l) - 1,
            b = rg.pts[e];
          if (!b || Math.abs(a.ex - b.ex) + Math.abs(a.ez - b.ez) > 1e-3) continue;
          const tx = -a.ez,
            tz = a.ex,
            sg = (rg.pts[i0 + 1].x - a.x) * tx + (rg.pts[i0 + 1].z - a.z) * tz > 0 ? 1 : -1,
            P = (d, hh, o = 0.045) => [a.x + tx * sg * (s - a.s + d) + a.ex * o, y + yy + hh, a.z + tz * sg * (s - a.s + d) + a.ez * o],
            n = [a.ex, 0, a.ez],
            z = [0, 1, 0, 0];
          M.quad(P(0.9, 0), P(l, 0), P(l - 0.9, h), P(0, h), n, C(S1), z);
          M.quad(P(0.05, h - 0.07, 0.055), P(l - 0.85, h - 0.07, 0.055), P(l - 0.9, h, 0.055), P(0, h, 0.055), n, C(S2), z);
        }
      }
      // court bands
      B.courts.forEach((c, ci) => {
        if (k <= B.deck[ci]) return;
        const cp = sm(c, 4),
          Lc = ring(cp).L,
          ce = folds(
            Lc,
            k,
            ['fold', 'glassy', 'swell', 'both', 'glassy', 'fold'],
            [9, 20],
            [4, 9],
            k % 2 ? 2.2 : -2.6,
            B.seed + ci * 13 + 7,
            1.3,
            2.4,
          ),
          cf = profile(Lc, ce, roof ? { top: 1.3, w1: 0.6, w0: -0.2, bot: -0.7 } : { top: 1.1, w1: 0.5, w0: -0.42, bot: -1.0 }),
          gp = cuts(
            cp,
            -1,
            (B.courtGaps?.[k] ?? []).filter((g) => g[3] === ci),
          ),
          cg = ring(cp, -1, [...cf.breaks, ...cutBreaks(gp), ...gp.flatMap(([a, b, l]) => [(a - 0.05 + l) % l, (b + 0.05) % l])]);
        band(
          M,
          cg,
          cf,
          y,
          { white: WHITE, ...COURTC[k], soffit: '#8f8799', in: COURTC[k].up },
          {
            inner: 0.9,
            gaps: gp,
            solid: B.walk.includes(k),
            soffitGlow: 0.35,
            face: 0.16,
            planters: roof
              ? null
              : (r, p, yy) => {
                  for (const e of ce)
                    if (e.kind === 'fold' || e.kind === 'both' || e.kind === 'swell')
                      plant(
                        M,
                        r,
                        p,
                        yy,
                        e.s0 + e.r * 0.4,
                        e.s1 - e.r2 * 0.4,
                        1.7,
                        COURTC[k].up !== '#bfd552' && COURTC[k].up !== '#b9d03a',
                        gp,
                      );
                },
          },
        );
      });
      if (roof) continue;
      // glass of this storey, court walls, floors for walking
      const fp = sm(inset(foot(k), B.gi[k] ?? GI), 4),
        walk = B.walk.includes(k);
      ribbon(G, M, fp, k, B.id, {
        gaps: (B.gaps[k] ?? []).map(([x, z, d]) => [x, z, d]),
        walk,
        tint: B.glass,
        blades: true,
        wall:
          !B.wall || (walk && bn === 'B5')
            ? null
            : (i) => {
                const h = Math.abs(Math.sin(i * 12.99 + k * 3.1 + B.id) * 437.5) % 1;
                return h < B.wall.p ? [B.wall.c[(i + k) % B.wall.c.length], h < B.wall.p * 0.7 ? 0.42 : 0.1] : null;
              },
      });
      B.courts.forEach((c, i) =>
        courtWall(
          M,
          c,
          k,
          fp,
          [...(B.walk.includes(k) ? [pass] : []), ...(B.free[k] ?? [])],
          k === 2 && B.hole2 && i === 1 ? [...shafts, LIBROOF] : shafts,
          walk,
        ),
      );
      if ([2, 3, 5].includes(k))
        ctx.floor(holeJoin(inset(out, -0.5), holes), y, {
          ceil: flatRoof ? null : LV[k + 1] - TH - 0.05,
          name: `Building ${B.id}, level ${k}`,
        });
      if (B.courts.length)
        for (const [cx, cz] of [
          [261, 0],
          [284.5, 0],
        ])
          for (const f of bn === 'B1' ? [500, 540, 578] : [370, 405, 440]) {
            const [x, z] = w(cx, f);
            if (bn === 'B2' && walk && roomsAt(y).some((p) => inside(p, x, z))) continue;
            M.cyl(x, y, z, 0.36, LV[k + 1] - y - TH, '#d9d6d2', 12, 0.36, 0.25);
            if (walk) ctx.disc(x, z, 0.4, y - 0.2, LV[k + 1] - TH, true);
          }
    }
    // decks over the library and the lecture theatre and the auditorium: low planting, open to the sky
    B.courts.forEach((c, i) => {
      if (B.deck[i] !== 2) return;
      const y = LV[2],
        cc = PLAN.centre(c),
        g0 = sm(inset(c, 0.4), 4),
        in3 = inset(c, 3.6);
      M.flat(g0, [], y + 0.012, 1, '#b7b3a9', 0, 6);
      for (const e of [-1, 1]) {
        const half = dedupe(clip(in3, ([x]) => (x - cc[0]) * e - 1.9));
        if (half.length < 3) continue;
        const o = sm(half, 2),
          q = inset(o, 0.32),
          r = ring(o, 1),
          ri = ring(q, -1),
          h = 0.44,
          z = [0, 1, 0, 0];
        M.flat(o, [], y + h - 0.1, 1, '#647a40');
        o.forEach((a, j) => {
          const b = o[(j + 1) % o.length],
            d = q[(j + 1) % o.length],
            e2 = q[j];
          M.quad([a[0], y + h, a[1]], [b[0], y + h, b[1]], [d[0], y + h, d[1]], [e2[0], y + h, e2[1]], [0, 1, 0], C('#e3e3dd'), z);
        });
        for (const [rr, h0] of [
          [r, 0],
          [ri, h - 0.1],
        ])
          for (let j = 0; j + 1 < rr.pts.length; j++) {
            const a = rr.pts[j],
              b = rr.pts[j + 1];
            M.quad(
              [a.x, y + h0, a.z],
              [b.x, y + h0, b.z],
              [b.x, y + h, b.z],
              [a.x, y + h, a.z],
              [a.nx, 0, a.nz],
              C(h0 ? '#c9c9c2' : '#dcdcd5'),
              z,
            );
          }
        ctx.solid(o, y - 0.1, y + h, false);
        const b = q.reduce(
            (v, p) => [Math.min(v[0], p[0]), Math.max(v[1], p[0]), Math.min(v[2], p[1]), Math.max(v[3], p[1])],
            [1e9, -1e9, 1e9, -1e9],
          ),
          st = ctx.low ? 1.7 : 1.05;
        for (let x = b[0]; x < b[1]; x += st)
          for (let zz = b[2]; zz < b[3]; zz += st) {
            const X = x + R(-0.3, 0.3),
              Z = zz + R(-0.3, 0.3);
            if (!inside(inset(q, 0.35), X, Z)) continue;
            const k = Math.sin(X * 0.45 + Z * 0.3) + R(-0.5, 0.5),
              s = k > 0.4 ? R(0.5, 0.75) : R(0.34, 0.5);
            card(X, y + h - 0.12 + s * 0.8, Z, 0, 0, s, k > 0.4 ? '#a3c268' : k > -0.4 ? '#b8d27a' : '#cbd184');
          }
        (ctx.land.roofTrees ??= []).push([...PLAN.centre(q), y + h - 0.1, q]);
      }
      for (const e of [-1, 1]) {
        const F = frame(cc[0], cc[1] + e * 3, Math.PI / 2);
        M.box(F, 0, y + 0.4, 0, 1.9, 0.07, 0.45, '#a87c50');
        for (const a of [-0.7, 0.7]) M.box(F, a, y, 0, 0.12, 0.4, 0.4, '#c9c9c2');
        ctx.rbox(F.x, F.z, 0.45, 1.9, 0, y, y + 0.47);
      }
    });
    // roof: plant screens, boxes, masts, red lamps for the planes
    {
      const y = LV[B.top],
        o = foot(B.top - 1),
        sc = sm(inset(o, 4.2), 3),
        hs = B.courts.map((c) => sm(inset(c, -3.4), 3)),
        dark = '#3d4144',
        scr = (p, out, h, lean) => {
          const r = ring(p, out);
          for (let i = 0; i + 1 < r.pts.length; i++) {
            const a = r.pts[i],
              b = r.pts[i + 1];
            if (b.s - a.s < 1e-3) continue;
            const q = (s, v) => [s, v + 1, 3, 0];
            M.quad(
              [a.x, y, a.z],
              [b.x, y, b.z],
              off(b, -lean, y + h),
              off(a, -lean, y + h),
              [a.nx, 0.15, a.nz],
              C(dark),
              q(a.s, 0),
              q(b.s, 0),
              q(b.s, h),
              q(a.s, h),
              [b.nx, 0.15, b.nz],
              [b.nx, 0.15, b.nz],
              [a.nx, 0.15, a.nz],
            );
          }
        };
      const H = 3.6;
      scr(sc, 1, H, 0.9);
      hs.forEach((h) => scr(h, -1, H, 0.6));
      M.flat(
        inset(sc, 0.9),
        hs.map((h) => inset(h, -0.6)),
        y + H,
        1,
        '#55585a',
      );
      M.flat(
        inset(sc, 0.9),
        hs.map((h) => inset(h, -0.6)),
        y + H - 0.02,
        -1,
        '#2c2f31',
      );
      sd = B.seed * 3 + 11;
      const bb = o.reduce(
          (q, p) => [Math.min(q[0], p[0]), Math.max(q[1], p[0]), Math.min(q[2], p[1]), Math.max(q[3], p[1])],
          [1e9, -1e9, 1e9, -1e9],
        ),
        ins = inset(sc, 3.2),
        ho = B.courts.map((c) => inset(c, -7)),
        main = o[0],
        sec = o[1],
        ang = Math.atan2(-(B.id === 5 ? 56 : B.id === 3 ? 40 : 10), 60) * (B.id === 1 ? -0.5 : 1);
      let n = 0;
      for (let j = 0; j < 400 && n < (B.id < 3 ? 26 : 12); j++) {
        const x = R(bb[0], bb[1]),
          z = R(bb[2], bb[3]);
        if (!inside(ins, x, z) || ho.some((h) => inside(h, x, z))) continue;
        const F = frame(x, z, ang),
          hh = R(0.9, 2.1);
        M.box(F, 0, y + H, 0, R(1.6, 4.2), hh, R(1.6, 3), rnd() < 0.5 ? '#a7acae' : '#83898c');
        n++;
        if (n % 6 === 0) {
          M.cyl(x, y + H + hh, z, 0.06, 4, '#9a9ea0', 5);
          const s = 0.17,
            yy = y + H + hh + 4;
          for (const [a, b2] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ])
            glow.quad(
              [x + a * s - b2 * s, yy, z + b2 * s - a * s],
              [x + a * s + b2 * s, yy, z + b2 * s + a * s],
              [x + a * s + b2 * s, yy + 0.34, z + b2 * s + a * s],
              [x + a * s - b2 * s, yy + 0.34, z + b2 * s - a * s],
              [a, 0, b2],
              C('#ff2a1c'),
              [0, 0, 0, 0],
            );
        }
      }
    }
    // ground floor
    const g1 = inset(B.outer(2), L1I);
    if (bn === 'B1') {
      ground(
        M,
        dedupe(
          smooth(
            clip(g1, (p) => X0 - p[0]),
            3,
            3,
          ),
        ),
        1,
        {
          glassy: 0.3,
          doors: [
            { at: [257, 515.9], wd: 3.6, sign: 'Lecture theatre' },
            { at: [257, 534.3], wd: 3.6, name: 'Lecture theatre, back' },
          ],
        },
      );
      const e = clip(g1, (p) => p[0] - X1),
        i = e.findIndex((p, j) => Math.abs(p[0] - X1) < 1e-6 && Math.abs(e[(j + 1) % e.length][0] - X1) < 1e-6),
        d = W([
          [289, 488],
          [290.3, 498],
          [322, 564.4],
          [289, 564.4],
        ]),
        n2s = e[i][1] < e[(i + 1) % e.length][1];
      ground(M, dedupe(smooth([...e.slice(0, i + 1), ...(n2s ? d : d.reverse()), ...e.slice(i + 1)], 1.5, 3)), 1.3, {
        glassy: 0.8,
        doors: [
          { at: [377.5, 507.5], wd: 4.6, sign: 'Library' },
          { at: [306.2, 531.2], wd: 44.2, skip: true },
        ],
      });
    }
    if (bn === 'B2') {
      const west = clip(g1, (p) => X0 - p[0]),
        i = west.findIndex((p, j) => Math.abs(p[0] - X0) < 1e-6 && Math.abs(west[(j + 1) % west.length][0] - X0) < 1e-6),
        c = inset(PLAN.B2.courts[0], -1.4),
        n2s = west[i][1] < west[(i + 1) % west.length][1],
        notch = [[X0, c[0][1]], c[4], c[3], c[2], [X0, c[1][1]]],
        z = [...west.slice(0, i + 1), ...(n2s ? notch : notch.reverse()), ...west.slice(i + 1)];
      ground(M, dedupe(smooth(z, 2, 3)), 2, { glassy: 0.35 });
      ground(
        M,
        dedupe(
          smooth(
            clip(g1, (p) => p[0] - X1),
            3,
            3,
          ),
        ),
        2.3,
        {
          glassy: 0.75,
          doors: [
            { at: [307, 446], wd: 4, sign: 'Food row' },
            { at: [328, 446.5], wd: 4, name: 'Food row, middle' },
            { at: [350, 447], wd: 4, name: 'Food row, east' },
            { at: [386.5, 409], wd: 5, sign: 'Auditorium' },
            { at: [385, 428], wd: 4, name: 'Auditorium foyer to the Campus Centre' },
            { at: [391.5, 366], wd: 4, sign: 'Studios, level 5' },
          ],
        },
      );
    }
    if (bn === 'B3')
      ground(M, dedupe(smooth(g1, 3, 3)), 3, {
        glassy: 0.55,
        doors: [{ at: [424, 441.5], wd: 5, sign: 'Building 3', chord: true, color: '#b9b4c4' }],
      });
    if (bn === 'B5')
      ground(M, dedupe(smooth(g1, 3, 3)), 5, {
        glassy: 0.7,
        doors: [
          { at: [354.54, 315.24], wd: 5, sign: 'Fab Lab', color: '#75698a' },
          { at: [332.8, 318.8], wd: 4, name: 'Fab Lab, west door', color: '#75698a' },
          { at: [297, 325.5], wd: 4, sign: 'Lift lobby O', color: '#75698a' },
        ],
      });
    {
      const o = sm(inset(B.outer(2), 0.2)),
        h = B.courts.filter((_, i) => B.deck[i] < 2).map((c) => sm(c, 4));
      M.flat(o, h, 0.03, 1, '#8f8d88', 0.26, 5);
      ctx.floor(holeJoin(o, h), 0, { ceil: LV[2] - TH - 0.05, name: `Building ${B.id}, level 1` });
    }
    if (B.courts.length)
      for (const cx of [261, 284.5])
        for (const f of bn === 'B1' ? [486, 512, 538, 564] : [366, 392, 418, 442]) {
          const [x, z] = w(cx, f);
          M.cyl(x, 0, z, 0.42, LV[2] - TH, '#dcdad6', 14, 0.42, 0.2);
          ctx.disc(x, z, 0.46, 0, LV[2] - TH, true);
          lightAt(x + 2.2, LV[2] - TH - 0.02, z, 0.18);
          lightAt(x - 2.2, LV[2] - TH - 0.02, z + 4, 0.18);
        }
    meshes.push([M, G, bn]);
  }
  // ------------------------------------------------------------ the bridge between 1 and 2: decks on levels 3 and 5
  {
    const M = skins.B1,
      A = [w(259.6, 447.2), w(260.4, 478.6)],
      D = [w(283.3, 447.2), w(283.3, 482.6)],
      poly = [A[0], A[1], D[1], D[0]],
      mid = PLAN.centre(poly);
    for (const k of [3, 5]) {
      const y = LV[k];
      M.flat(poly, [], y + 0.004, 1, '#9a968f', 0.16, 5);
      M.flat(poly, [], y - 0.7, -1, k === 5 ? '#aab7a0' : '#93b02c', 0.4);
      ctx.floor(inset(poly, -0.4), y, { ceil: k === 3 ? LV[5] - 0.75 : null, name: `Bridge, level ${k}` });
      for (const line of [A, D]) {
        const p = line.map((q) => [...q]),
          rt = (p[1][0] - p[0][0]) * (mid[1] - p[0][1]) - (p[1][1] - p[0][1]) * (mid[0] - p[0][0]) > 0 ? 1 : -1,
          L = hyp(p[1][0] - p[0][0], p[1][1] - p[0][1]),
          ev =
            line === A
              ? [
                  { s0: 2.5, s1: 12, r: 2.6, r2: 2.6, ...KIND.fold },
                  { s0: 12.6, s1: 18.5, r: 2, r2: 2, ...KIND.glassy },
                ]
              : [
                  { s0: 2, s1: 8.5, r: 2, r2: 2.4, ...KIND.glassy },
                  { s0: 9, s1: 19, r: 2.6, r2: 2.6, ...KIND.both },
                ],
          pf = profile(1e3, ev, { top: 1.1, w1: 0.75, w0: -0.35, bot: -0.8 }),
          rg = ring(p, rt, pf.breaks, true);
        band(M, rg, pf, y, { white: WHITE, up: LIME, low: LIME2, soffit: '#7e9a26', in: PALE }, { inner: 0.8, soffitGlow: 0.25 });
        flush();
        plant(M, rg, pf, y, line === A ? 4.5 : 11, line === A ? 10 : 17, 2, k === 5);
      }
      for (let i = 0; i < 4; i++) lightAt(mid[0] + (i % 2 ? 4 : -4), y - 0.72, mid[1] + (i < 2 ? -5 : 5), 0.2);
    }
    for (const [x, y] of [
      [263, 455.5],
      [280, 455.5],
      [263, 472],
      [280, 473],
    ]) {
      const q = w(x, y);
      M.cyl(q[0], 0, q[1], 0.4, LV[3] - 0.7, '#e2e2de', 14);
      ctx.disc(q[0], q[1], 0.45, 0, 9, true);
    }
    ctx.lamp(mid[0], LV[3] + 3.8, mid[1], 22, 15, '#ffe6c4', 0);
    ctx.lamp(mid[0], 5.6, mid[1], 30, 18, '#ffe6c4', 0);
  }
  flush();
  for (const [x, y] of [
    [271, 380],
    [271, 412],
    [240, 404],
    [212, 408],
    [271, 510],
    [271, 552],
    [306, 545],
  ]) {
    const q = w(x, y);
    ctx.lamp(q[0], 4.2, q[1], 30, 17, '#ffe6c4', 0);
  }
  // over the library: a flat white roof with a lime edge, dark walls down to level 2, a band round the open triangle
  {
    const M = skins.B1,
      y0 = LV[2],
      y1 = 9.05,
      r = ring(LIBROOF, 1);
    M.flat(inset(LIBROOF, -0.25), [], y1 + 0.35, 1, '#d9d9d3');
    M.flat(inset(LIBROOF, -0.25), [], y1, -1, LIME2, 0.3);
    for (let i = 0; i + 1 < r.pts.length; i++) {
      const a = r.pts[i],
        b = r.pts[i + 1],
        n = [a.ex, 0, a.ez];
      M.quad(off(a, 0.25, y1), off(b, 0.25, y1), off(b, 0.25, y1 + 0.35), off(a, 0.25, y1 + 0.35), n, C(WHITE), [0, 1, 0, 0]);
      const diag = a.ex < -0.3 && a.ez > 0.3;
      if (!diag)
        M.quad(
          [a.x, y0, a.z],
          [b.x, y0, b.z],
          [b.x, y1, b.z],
          [a.x, y1, a.z],
          n,
          C(GREY),
          [a.s, 0, 4, 0],
          [b.s, 0, 4, 0],
          [b.s, y1 - y0, 4, 0],
          [a.s, y1 - y0, 4, 0],
        );
    }
    const line = [LIB[1], LIB[0], LIB[8], LIB[7], LIB[6]],
      q = PLAN.centre(LIB),
      o = (line[1][0] - line[0][0]) * (q[1] - line[0][1]) - (line[1][1] - line[0][1]) * (q[0] - line[0][0]) > 0 ? -1 : 1,
      pf = profile(
        1e3,
        [
          { s0: 3, s1: 9, r: 1.5, r2: 1.5, ...KIND.fold },
          { s0: 11, s1: 24, r: 2, r2: 2, ...KIND.low },
          { s0: 28, s1: 44, r: 2, r2: 2, ...KIND.fold },
          { s0: 46, s1: 58, r: 2, r2: 2, ...KIND.dip },
        ],
        { top: 1.1, w1: 0.5, w0: -0.42, bot: -0.9 },
      ),
      rg = ring(line, o, pf.breaks, true);
    band(M, rg, pf, y0, { white: WHITE, ...COURTC[2], soffit: '#8f8799', in: COURTC[2].up }, { inner: 0.8, soffitGlow: 0.3, face: 0.14 });
    flush();
    plant(M, rg, pf, y0, 3.5, 8.5, 1.7, true);
    plant(M, rg, pf, y0, 29, 43, 1.7, true);
  }
  // building 3 at the roof garden: a small lobby, closed at the back. building 5: end walls of the lift lobby
  {
    const M = skins.B3,
      [x, z] = RG.B3,
      y = LV[3],
      h = Math.atan2(-0.995, 0.1),
      F = frame(x, z, h),
      H = LV[4] - y - TH,
      a = local(F, -2.7, -1.2),
      b = local(F, -2.7, -6.5),
      c = local(F, 2.7, -6.5),
      d = local(F, 2.7, -1.2);
    const b1 = local(F, -2, -6.5),
      c1 = local(F, 2, -6.5);
    wall2(M, a, b, y, H, 2);
    wall2(M, b, b1, y, H, 31);
    wall2(M, c1, c, y, H, 31);
    wall2(M, c, d, y, H, 46);
    lightAt(...(([p, r]) => [p, LV[4] - TH - 0.02, r])(local(F, 0, -3.8)), 0.3);
    ctx.lamp(...(([p, r]) => [p, y + 3.4, r])(local(F, 0, -3.8)), 18, 9, '#ffe6c4', 0.6);
  }
  // the same lobby on level 1, door to the Campus Centre
  {
    const M = skins.B3,
      h = Math.atan2(-0.995, 0.1),
      F = frame(...w(422, 438.8), h),
      H = LV[2] - TH,
      g = [0, 1, 0, 0.25],
      ln = (p) => (p[0] - F.x) * F.r[0] + (p[1] - F.z) * F.r[1],
      [p, q] = ln(B3DOOR[0]) < ln(B3DOOR[1]) ? B3DOOR : [B3DOOR[1], B3DOOR[0]],
      b = local(F, -2.9, -6.5),
      b1 = local(F, -2, -6.5),
      c1 = local(F, 2, -6.5),
      c = local(F, 4.6, -6.5);
    wall2(M, p, b, 0, H, 21);
    wall2(M, b, b1, 0, H, 31);
    wall2(M, c1, c, 0, H, 31);
    wall2(M, c, q, 0, H, 3);
    M.flat([p, b, c, q], [], 0.04, 1, '#a7a39b', 0.2, 6);
    for (const a of [-0.6, 2.6]) {
      const o = local(F, a, -4.2);
      lightAt(o[0], H - 0.03, o[1], 0.24);
    }
    {
      const o = local(F, 1, -4);
      ctx.lamp(o[0], 3.6, o[1], 28, 11, '#ffe6c4', 0.7);
    }
    M.box(F, 3.3, 0.38, -6.05, 1.7, 0.07, 0.42, '#a87c50', g);
    for (const a of [2.65, 3.95]) M.box(F, a, 0, -6.05, 0.1, 0.38, 0.38, '#85898c', g);
    {
      const o = local(F, 3.3, -6.05);
      ctx.rbox(o[0], o[1], 1.7, 0.42, h, 0, 0.45);
    }
    M.box(F, 3.3, 1.2, -6.36, 1.9, 1.15, 0.05, '#8a6a45', g);
    const pap = [
      ['#f4efe2', -0.6, 0.1, 0.42, 0.6],
      ['#e6b84a', -0.12, 0.3, 0.36, 0.5],
      ['#d9718e', 0.32, 0.08, 0.4, 0.56],
      ['#9ec4d8', -0.1, -0.02 + 0.02, 0.36, 0.24],
      ['#f4efe2', 0.72, 0.4, 0.3, 0.42],
    ];
    for (const [cl, a, y, wd, ht] of pap) M.box(F, 3.3 + a, 1.25 + y, -6.325, wd, ht, 0.015, cl, g);
    const s = local(F, 3.3, -5.4);
    SPOT({
      id: 'ac-board3',
      at: [s[0], 0, s[1]],
      r: 1.7,
      text: 'Read the notice board',
      min: 2,
      fx: { sanity: 2 },
      say: [
        '"Free chairs, level 4, come and take." Dated in March. You check anyway.',
        'A poster for a talk on bubble tea shop design. It is ten metres from the bubble tea shop.',
        'Lift to level 3 goes straight to the roof garden. Two years here, and you find out from a notice board.',
      ],
    });
  }
  // building 5 to building 2: two green decks over the road
  {
    const M = skins.B2,
      yb = (x) => 371 - (x - 179.7) * 0.1702 + 1.4,
      yt = (x) => 329 - (x - 289.3) * 0.2 - 1.4,
      A = [w(299.5, yb(299.5)), w(299.5, yt(299.5))],
      D = [w(308.5, yb(308.5)), w(308.5, yt(308.5))],
      poly = [A[0], A[1], D[1], D[0]],
      mid = PLAN.centre(poly);
    (ctx.land.keep ??= []).push({ poly, m: 4.5 });
    for (const k of [2, 3]) {
      const y = LV[k];
      M.flat(poly, [], y + 0.004, 1, '#9a968f', 0.1, 5);
      M.flat(poly, [], y - 0.62, -1, '#93b02c', 0.4);
      for (const line of [A, D]) {
        const rt = (line[1][0] - line[0][0]) * (mid[1] - line[0][1]) - (line[1][1] - line[0][1]) * (mid[0] - line[0][0]) > 0 ? 1 : -1,
          ev = line === A ? [{ s0: 1, s1: 9, r: 2.4, r2: 2.4, ...KIND.fold }] : [{ s0: 5, s1: 14, r: 2.4, r2: 2.4, ...KIND.both }],
          pf = profile(1e3, ev, { top: 1.1, w1: 0.62, w0: -0.3, bot: -0.7 }),
          rg = ring(line, rt, pf.breaks, true);
        band(
          M,
          rg,
          pf,
          y,
          { white: WHITE, up: LIME, low: LIME2, soffit: '#7e9a26', in: PALE },
          { inner: 0.7, soffitGlow: 0.25, solid: false },
        );
        plant(M, rg, pf, y, ev[0].s0 + 1.5, ev[0].s1 - 1.5, 1.6, false);
      }
      for (const e of [-4, 0, 4]) lightAt(mid[0], y - 0.64, mid[1] + e, 0.2);
    }
    ctx.lamp(mid[0], 4.1, mid[1], 26, 15, '#ffe6c4', 0);
  }
  // building 3, north end: the low block with the garden on its roof, dark walls and a loading bay
  if (ctx.land.PODIUM) {
    const M = skins.B3,
      P = dedupe(smooth(ctx.land.PODIUM, 6, 4)),
      y = LV[2],
      L = ring(P).L,
      ev = folds(L, 2, ['low', 'swell', 'dip'], [14, 26], [10, 20], 0, 313),
      pf = profile(L, ev, { top: 0.95, w1: 0.95, w0: -0.95, bot: -0.95 }),
      rg = ring(P, 1, pf.breaks),
      z = [0, 1, 0, 0];
    band(M, rg, pf, y, { white: WHITE, up: '#d6d6d2', low: '#a9a8ad', soffit: '#6d6b73', in: '#d9d9d4' }, { inner: 1.1, solid: false });
    M.flat(P, [], y, 1, '#6e4f42', 0, 0);
    const base = ring(
        inset(P, 1),
        1,
        Array.from({ length: 30 }, (_, i) => i * 6),
      ),
      H = y - TH,
      bays = ctx.land.BAYS.map((p) => nearest(base, ...w(...p)));
    for (let i = 0; i + 1 < base.pts.length; i++) {
      const a = base.pts[i],
        b = base.pts[i + 1];
      if (b.s - a.s < 1e-3) continue;
      M.quad(
        [a.x, 0, a.z],
        [b.x, 0, b.z],
        [b.x, H, b.z],
        [a.x, H, a.z],
        [a.nx, 0, a.nz],
        C('#55585a'),
        [a.s, 0, 4, 0],
        [b.s, 0, 4, 0],
        [b.s, H, 4, 0.05],
        [a.s, H, 4, 0.05],
        [b.nx, 0, b.nz],
      );
    }
    bays.forEach((s, j) => {
      const i = Math.max(0, base.pts.findIndex((p) => p.s > s) - 1),
        a = base.pts[i],
        F = frame(
          a.x - a.ez * (s - a.s) * ((base.pts[i + 1].x - a.x) * -a.ez + (base.pts[i + 1].z - a.z) * a.ex > 0 ? 1 : -1),
          a.z + a.ex * (s - a.s) * ((base.pts[i + 1].x - a.x) * -a.ez + (base.pts[i + 1].z - a.z) * a.ex > 0 ? 1 : -1),
          Math.atan2(a.ex, a.ez),
        );
      if (j < 1) {
        M.box(F, 0, 0, 0.03, 7.4, 3.9, 0.06, '#101214', z);
        M.box(F, 0, 3.2, 0.09, 7.4, 0.7, 0.1, '#7b7e80', z);
        for (let q = 0; q < 5; q++) M.box(F, 0, 3.25 + q * 0.13, 0.15, 7.3, 0.03, 0.03, '#606365', z);
        for (const e of [-3.8, 3.8]) {
          M.box(F, e, 0, 0.35, 0.2, 1, 0.2, '#d9b233', z);
          M.box(F, e, 0.35, 0.35, 0.21, 0.2, 0.21, '#26292b', z);
        }
        const q = local(F, 0, 0.5);
        ctx.lamp(q[0], 3.4, q[1], 30, 14, '#ffe6c4', 0);
      } else {
        M.box(F, 0, 0, 0.04, 2.2, 2.4, 0.06, '#3b3e40', z);
        M.box(F, 0, 0, 0.08, 0.03, 2.35, 0.03, '#77797b', z);
        M.box(F, 2.4, 1.2, 0.06, 1, 0.5, 0.06, '#8b8e90', z);
      }
    });
    const gd = dedupe(smooth(inset(ctx.land.PODIUM, 3.2), 5, 4)),
      r = ring(gd, 1);
    M.flat(gd, [], y + 0.36, 1, '#4c6233');
    for (let j = 0; j + 1 < r.pts.length; j++) {
      const a = r.pts[j],
        b = r.pts[j + 1];
      M.quad([a.x, y, a.z], [b.x, y, b.z], [b.x, y + 0.4, b.z], [a.x, y + 0.4, a.z], [a.nx, 0, a.nz], C('#dededa'), z);
    }
    ctx.land.podium = { poly: gd, y: y + 0.3 };
    ctx.solid(inset(P, 0.6), 0, y + 1, true);
  }
  // the low east part of building 5: plant room, hatches and pipes on the bare roof
  {
    const M = skins.B5,
      y = LV[3],
      F = frame(...w(388, 281), 0.16),
      g = [0, 1, 0, 0];
    M.box(F, 0, y, 0, 13, 2.9, 7, '#e4e3dc', g);
    M.box(F, -6.9, y, 0, 1.2, 3.1, 7.2, '#55585b', g);
    M.box(F, 0, y + 2.9, 0, 13.4, 0.25, 7.4, '#c9c8c0', g);
    for (let i = 0; i < 14; i++) M.box(F, -20 + (i % 7) * 6.2, y, i < 7 ? 7.5 : -7.5, 0.9, 0.35, 0.9, '#c4c3bb', g);
    for (const [a, b] of [
      [10, 1],
      [12.2, 1],
      [10, -2],
    ])
      M.box(F, a, y, b, 1.7, 1.5, 1.7, '#a7acae', g);
    M.box(F, 16, y + 0.25, 2.5, 12, 0.16, 0.16, '#b9bdbf', g);
  }
  {
    const M = skins.B5,
      p = w(315.5, 276),
      q = [p[0] - 0.907 * 9.2, p[1] - 0.421 * 9.2];
    for (const k of [1, 2]) wall2(M, p, q, LV[k], LV[k + 1] - LV[k] - TH, 5 + k * 7);
  }
  lift(
    skins.B2,
    'F',
    'Lift lobby F, building 2',
    [1, 2, 3, 5],
    { 1: 'food row, learning spine', 2: 'canteen', 3: 'bridge to building 1, roof garden', 5: 'studios 3 and 4, crit space, bridge' },
    8,
  );
  lift(
    skins.B2,
    'E',
    'Lift lobby E, building 2',
    [1, 2, 3, 5],
    { 1: 'auditorium foyer, way to the Fab Lab', 2: 'auditorium roof, offices', 3: 'roof garden', 5: 'studios 3 and 4' },
    8,
  );
  lift(
    skins.B1,
    'C',
    'Lift lobby C, building 1',
    [1, 3, 5],
    { 1: 'library, lecture theatre', 3: 'cohort classrooms, bridge to building 2', 5: 'print room and Pi Lab, bridge' },
    8,
  );
  lift(skins.B3, 'B', 'Lift lobby B, building 3', [1, 3], { 1: 'Campus Centre, bubble tea', 3: 'roof garden' }, 8);
  lift(skins.B5, 'O', 'Lift lobby O, building 5', [1, 2], { 1: 'Fab Lab, machines', 2: 'Makerspace 2, printers and lasers' }, 7);
  // big building numbers on the dark panels by the passages, and names of what is upstairs
  for (const [t, x, y, h] of [
    ['1', 296, 484.6, Math.PI],
    ['2', 296, 447, 0],
    ['1', 250, 479, Math.PI],
    ['2', 250, 447.6, 0],
    ['5', 343.5, 318.35, 0.16],
    ['3', 434, 448.6, 0.09],
  ]) {
    const p = w(x, y),
      q = h > 3 ? [p[0], p[1] - 0.4] : [p[0], p[1] + 0.4];
    sign(t, q[0], 2.35, q[1], h, 3.2, 2.3);
  }
  {
    const F = LIFT.F.at,
      C1 = LIFT.C.at;
    let p = local(F, 3.6, 0.1);
    sign('Canteen, level 2', p[0], 2.6, p[1], F.h, 2.4, 0.6);
    sign('Studios, level 5', p[0], 1.95, p[1], F.h, 2.4, 0.6);
    p = local(C1, -3.6, 0.1);
    sign('Print room, Pi Lab', p[0], 2.3, p[1], C1.h, 2.4, 0.6);
  }
  // ------------------------------------------------------------ meshes
  for (const [M, G, bn] of meshes) {
    M.build(skinM, bn + ' skin').castShadow = true;
    G.build(glassM, bn + ' glass');
  }
  clear.build(clearM, 'level 1 glass').renderOrder = 2;
  rail.build(railM, 'balustrades').renderOrder = 3;
  glow.build(glowM, 'lights').receiveShadow = false;
  signs.build(signM, 'signs', 'uv');
  {
    const g = new T.BufferGeometry();
    for (const [n, a, s] of [
      ['position', leaf.p, 3],
      ['normal', leaf.n, 3],
      ['uv', leaf.uv, 2],
      ['color', leaf.c, 3],
    ])
      g.setAttribute(n, new T.Float32BufferAttribute(a, s));
    g.setIndex(leaf.i);
    const m = new T.Mesh(g, fol.leafM);
    m.name = 'academic planters';
    m.receiveShadow = true;
    ctx.scene.add(m);
  }
  // ------------------------------------------------------------ people and things to do in the lobbies and on the bridge
  const bm = PLAN.centre(PLAN.BRIDGE12),
    y5 = LV[5],
    y3 = LV[3],
    Fp = local(LIFT.F.at, 3.6, 1.2),
    Cp = local(LIFT.C.at, -3.6, 1.2);
  SPOT({
    id: 'ac-bridge5',
    at: [w(281.8, 0)[0] - 0.6, y5, bm[1]],
    r: 2.4,
    text: 'Lean on the bridge parapet',
    min: 8,
    fx: { sanity: 6 },
    say: [
      'The whole learning spine is below you. Someone is carrying a foamcore model against the wind. The wind is winning.',
      'A plane comes in low. Everybody on the bridge stops talking, waits, continues the same sentence.',
      'From here every band looks like one line somebody drew and refused to lift the pen.',
    ],
  });
  SPOT({
    id: 'ac-bridge3',
    at: [w(261.5, 0)[0] + 0.6, y3, bm[1] + 3],
    r: 2.2,
    text: 'Check the plants on the bridge',
    min: 5,
    fx: { sanity: 4 },
    act: async (api) => {
      const a = await api.ask('Planter', 'One plant is hanging over the lime green edge, very dry.', [
        ['Give it your water', 1],
        ['Not your plant, not your problem', 0],
      ]);
      if (a) {
        api.flag('watered', true);
        api.fx({ sanity: 4, energy: -1 });
        api.sfx('good');
      } else api.sfx('tick');
    },
  });
  SPOT({
    id: 'ac-board2',
    at: [Fp[0], 0, Fp[1]],
    r: 2,
    text: 'Read the lobby directory',
    min: 2,
    say: [
      'Level 2 canteen. Level 3 bridge and roof garden. Level 5 studios. Your legs already know this.',
      'Somebody taped a note under the directory: "Lost: one steel ruler, 60 cm, sentimental value."',
    ],
  });
  SPOT({
    id: 'ac-board1',
    at: [Cp[0], 0, Cp[1]],
    r: 2,
    text: 'Read the lobby directory',
    min: 2,
    say: [
      'Level 5: print room and Pi Lab. If the lift is slow, that is the queue moving one floor early.',
      'Three posters for career talks, one for a lost water bottle. The water bottle one has more people reading it.',
    ],
  });
  SPOT({
    id: 'ac-court',
    at: [...w(271, 402)].flatMap((v, i) => (i ? [0, v] : [v])),
    r: 2.6,
    text: 'Look up into the courtyard',
    min: 4,
    fx: { sanity: 3 },
    say: [
      'Magenta, lime, magenta, lime. In first year you counted the floors by colour.',
      'Someone on level 6 waves. You wave back. They were waving at somebody else.',
    ],
  });
  ctx.person({
    at: [bm[0] + 4.6, y5, bm[1] + 5],
    h: Math.PI / 2,
    look: 14,
    pose: 'phone',
    name: 'Student on the bridge',
    hours: [9, 22],
    lines: ['The signal is best here. Studio got zero bars.', 'I come here when my laptop is rendering. So, every day.'],
  });
  ctx.person({
    at: [bm[0] - 3.4, y3, bm[1] - 3],
    h: 2.4,
    look: 21,
    pose: 'talk',
    name: 'Freshmore',
    hours: [9, 20],
    lines: [
      'Level 3 is the bridge, level 5 also the bridge, then why level 4 cannot cross?',
      'I walked from building 1 to the canteen without going outside. Personal best.',
    ],
  });
  ctx.person({
    at: [bm[0] - 2, y3, bm[1] - 1.7],
    h: -0.75,
    look: 8,
    pose: 'talk',
    name: 'Freshmore',
    hours: [9, 20],
    lines: ['Just follow the green. If you see purple, you are at building 5.'],
  });
  ctx.person({
    at: [w(271, 0)[0], 0, w(0, 395)[1]],
    h: 0,
    look: 'staff',
    pose: 'walk',
    path: [w(270, 372), w(272, 440), w(271, 484), w(272, 560)],
    name: 'Facilities technician',
    hours: [8, 18],
    lines: ['Lift is working today. Do not say it so loudly.', 'Every planter up there has its own drain. Ask me how I know.'],
  });
  ctx.person({
    at: [w(268, 0)[0], 0, w(0, 520)[1]],
    h: 1.6,
    look: 'guard',
    name: 'Security officer',
    hours: [18, 30],
    lines: ['Late again ah. Studio people never sleep one.', 'Mind the lift door, your model box very big.'],
  });
  ctx.academicDoors = DOORS; // for the lead: every opening on level 1
}
