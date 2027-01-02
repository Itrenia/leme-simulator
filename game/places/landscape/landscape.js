// Trees, beds, the eco pond, the four old timber houses, street furniture, animals, and the people who are outside for them.
import { Build, painted, canvas, rnd, R, V, U, clamp } from '../../engine/kit.js';
import { createVeg } from './landscape_veg.js';
import { createHouses } from './landscape_house.js';
import { peopleAndSpots } from './landscape_life.js';
import * as FURN from './landscape_furn.js';
import { tame, vacant } from '../sports/sports_kit.js';
export const part = { kind: 'place', order: 60, title: 'the rain trees', weight: 9, first: true, detail: 0.8 };
export default function (ctx, { T, PLAN }) {
  const L = ctx.land,
    { w, W, inside, inset } = PLAN,
    { low } = ctx,
    veg = createVeg(ctx, T),
    house = createHouses(T),
    b = new Build(),
    glass = new Build(),
    glow = new Build(),
    fine = new Build(),
    { segD, ringD, inB, onRoad, onWalk, off, along, POND } = L;
  // places that other modules keep free: bridges overhead, racks, the timber pavilion
  const PAV2 = [...w(508, 520), 0.5],
    KEEP = (L.keep ??= []),
    kept = (x, z, m = 0) => KEEP.some((k) => inside(k.poly, x, z) || ringD(k.poly, x, z) < k.m + m),
    box0 = (x, z, r) => [
      [x - r, z - r],
      [x + r, z - r],
      [x + r, z + r],
      [x - r, z + r],
    ],
    hard = (x, z, m = 0) => L.hard(x, z, m) || kept(x, z, m);
  KEEP.push(
    { poly: box0(122.3, -99.9, 2.2), m: 0.6 },
    { poly: box0(127.2, -103.6, 0.8), m: 0.4 },
    { poly: box0(PAV2[0], PAV2[1], 5), m: 1.5 },
  );
  const WATER = -0.24,
    n0 = ctx.scene.children.length,
    loc = (h, x, z) => {
      const c = Math.cos(h.r),
        s = Math.sin(h.r);
      return [h.c[0] + c * x + s * z, h.c[1] - s * x + c * z];
    },
    rect = (h, sx, sz) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, c]) => loc(h, (a * sx) / 2, (c * sz) / 2)),
    HS = PLAN.HOUSES;

  // ---------------------------------------------------------------- flat timber and stone floors, same patterns as the ground
  const F = { p: [], c: [], u: [], k: [] },
    C = new T.Color(),
    fquad = (P, uv, col, k, y = 0.015) => {
      C.set(col);
      for (let t of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        const [a, c, d] = t.map((i) => P[i]);
        if ((c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0]) > 0) t = [t[0], t[2], t[1]];
        for (const i of t) {
          F.p.push(P[i][0], y, P[i][1]);
          F.c.push(C.r, C.g, C.b);
          F.u.push(...uv[i]);
          F.k.push(k);
        }
      }
    };

  // ---------------------------------------------------------------- the pond: banks, water, decks, boardwalks, rails
  const dry = [],
    deck = (P, long = 0) => {
      const l0 = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]),
        l1 = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]);
      fquad(
        P,
        long
          ? [
              [0, 0],
              [l0, 0],
              [l0, l1],
              [0, l1],
            ]
          : [
              [0, 0],
              [0, l0],
              [l1, l0],
              [l1, 0],
            ],
        '#8a6f57',
        3,
      );
      const m = PLAN.centre(P),
        a = Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0]);
      b.box('#4d4a48', m[0], -0.34, m[1], l0, 0.34, l1, -a);
      dry.push(P);
    };
  const D0 = [HS[0].s[0] + 2.4, HS[0].s[1] + 2.4],
    D1 = [HS[1].s[0] + 2.6, HS[1].s[1] + 2.6];
  deck(rect(HS[0], ...D0));
  deck(rect(HS[1], ...D1));
  const bridge = (pts, wd = 2.3) => {
    for (let i = 1; i < pts.length; i++) {
      const [a, c] = [pts[i - 1], pts[i]],
        dx = c[0] - a[0],
        dz = c[1] - a[1],
        l = Math.hypot(dx, dz),
        ux = dx / l,
        uz = dz / l,
        e = 1.0,
        A = [a[0] - ux * (i > 1 ? e : 0), a[1] - uz * (i > 1 ? e : 0)],
        B = [c[0] + ux * (i < pts.length - 1 ? e : 0), c[1] + uz * (i < pts.length - 1 ? e : 0)],
        q = wd / 2;
      deck(
        [
          [A[0] - uz * q, A[1] + ux * q],
          [B[0] - uz * q, B[1] + ux * q],
          [B[0] + uz * q, B[1] - ux * q],
          [A[0] + uz * q, A[1] - ux * q],
        ],
        1,
      );
    }
  };
  bridge([loc(HS[0], D0[0] / 2 - 0.6, 1), w(556, 103), w(568, 97), w(581, 91)]);
  bridge([w(556, 104.5), w(552.5, 120), w(546, 130.5)]);
  bridge([loc(HS[1], D1[0] / 2 - 0.6, -2.5), w(533, 142), w(538, 142)]);
  bridge([loc(HS[1], -1, D1[1] / 2 - 0.6), w(503, 173), w(490, 180), w(484, 183)]);
  {
    const h = HS[1],
      P = [loc(h, D1[0] / 2 - 0.3, 2), w(527.5, 152.5), w(533, 163.5), loc(h, D1[0] / 2 - 0.3, D1[1] / 2)];
    fquad(
      P,
      P.map((p) => [p[0], p[1]]),
      '#8a6f57',
      3,
    );
    dry.push(P);
    const m = PLAN.centre(P);
    b.box('#4d4a48', m[0], -0.32, m[1], 6, 0.3, 4.5, -h.r);
  }
  const wet = (x, z, m = 0) => inside(POND, x, z) && !dry.some((p) => inside(p, x, z) || (m && ringD(p, x, z) < m)),
    rails = [];
  const rail = (a, c, real = true) => {
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (l < 0.3) return;
    ctx.wall(a[0], a[1], c[0], c[1], 0.24, -1, 1.12, false);
    if (!real) return;
    const r = -Math.atan2(c[1] - a[1], c[0] - a[0]),
      mx = (a[0] + c[0]) / 2,
      mz = (a[1] + c[1]) / 2,
      n = Math.max(1, Math.round(l / 1.5)),
      col = '#4a5053';
    b.box('#5d6467', mx, 1.02, mz, l + 0.04, 0.055, 0.075, r);
    b.box(col, mx, 0.12, mz, l, 0.035, 0.035, r);
    b.box(col, mx, 0.9, mz, l, 0.03, 0.03, r);
    for (let i = 0; i <= n; i++) b.box(col, a[0] + ((c[0] - a[0]) * i) / n, -0.12, a[1] + ((c[1] - a[1]) * i) / n, 0.05, 1.15, 0.05, r);
    const k = Math.round(l / (low ? 0.42 : 0.24)),
      P = [],
      N = [],
      c1 = Math.cos(r),
      s1 = Math.sin(r);
    for (let i = 1; i < k; i++) {
      const x = a[0] + ((c[0] - a[0]) * i) / k,
        z = a[1] + ((c[1] - a[1]) * i) / k;
      for (const [ux, uz] of [
        [c1, -s1],
        [s1, c1],
      ]) {
        const h = 0.009;
        P.push(
          x - ux * h,
          0.13,
          z - uz * h,
          x + ux * h,
          0.13,
          z + uz * h,
          x + ux * h,
          0.9,
          z + uz * h,
          x - ux * h,
          0.13,
          z - uz * h,
          x + ux * h,
          0.9,
          z + uz * h,
          x - ux * h,
          0.9,
          z - uz * h,
        );
        for (let j = 0; j < 6; j++) N.push(0.4, 0.8, 0.4);
      }
    }
    if (P.length) {
      const g = new T.BufferGeometry();
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute([...P, ...P.map((_, i) => P[Math.floor(i / 9) * 9 + [0, 1, 2, 6, 7, 8, 3, 4, 5][i % 9]])], 3),
      );
      g.setAttribute('normal', new T.Float32BufferAttribute([...N, ...N], 3));
      fine.add(g, col);
    }
    rails.push([a, c]);
  };
  const edges = (P, keep, real) => {
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        c = P[(i + 1) % P.length],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]),
        n = Math.max(1, Math.ceil(l / 0.4));
      let s = -1;
      const at = (j) => [a[0] + ((c[0] - a[0]) * j) / n, a[1] + ((c[1] - a[1]) * j) / n];
      for (let j = 0; j <= n; j++) {
        const q = j < n && keep(...at(j + 0.5), (c[1] - a[1]) / l, -(c[0] - a[0]) / l);
        if (q && s < 0) s = j;
        if (!q && s >= 0) {
          rail(at(s), at(j), typeof real === 'function' ? real(...at((s + j) / 2)) : real);
          s = -1;
        }
      }
    }
  };
  for (const P of dry)
    edges(
      P,
      (x, z, nx, nz) => {
        const o = [
          [x + nx * 0.35, z + nz * 0.35],
          [x - nx * 0.35, z - nz * 0.35],
        ].find((q) => !inside(P, ...q));
        return o && wet(...o);
      },
      true,
    );
  const HB = Object.values(PLAN.HOSTEL).map((h) => h.outer);
  edges(
    POND,
    (x, z) => !dry.some((p) => inside(p, x, z)),
    (x, z) => HB.some((p) => ringD(p, x, z) < 7),
  );
  {
    // banks: earth and grass going down into the water
    const I = POND.map((p, i) => {
        const a = POND[(i + POND.length - 1) % POND.length],
          c = POND[(i + 1) % POND.length],
          l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
        let n = [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
        if (!inside(POND, p[0] + n[0] * 0.4, p[1] + n[1] * 0.4)) n = [-n[0], -n[1]];
        return [p, [p[0] + n[0] * 0.6, p[1] + n[1] * 0.6], [p[0] + n[0] * 1.9, p[1] + n[1] * 1.9]];
      }),
      g = [],
      nn = [];
    for (const [k, y0, y1, col] of [
      [0, -0.02, -0.3, '#66713a'],
      [1, -0.3, -1, '#6a5438'],
    ]) {
      g.length = nn.length = 0;
      I.forEach((q, i) => {
        const r = I[(i + 1) % I.length],
          A = V(q[k][0], y0, q[k][1]),
          B = V(r[k][0], y0, r[k][1]),
          Cc = V(r[k + 1][0], y1, r[k + 1][1]),
          D = V(q[k + 1][0], y1, q[k + 1][1]);
        for (let [a, c, d] of [
          [A, B, Cc],
          [A, Cc, D],
        ]) {
          const m = c.clone().sub(a).cross(d.clone().sub(a)).normalize();
          if (m.y < 0) {
            [c, d] = [d, c];
            m.negate();
          }
          for (const v of [a, c, d]) {
            g.push(v.x, v.y, v.z);
            nn.push(m.x, m.y + 0.4, m.z);
          }
        }
      });
      const G = new T.BufferGeometry();
      G.setAttribute('position', new T.Float32BufferAttribute(g, 3));
      G.setAttribute('normal', new T.Float32BufferAttribute(nn, 3));
      b.add(G, col);
    }
  }
  const wm = (() => {
    // water: a real mirror where the machine is strong enough, the sky otherwise
    const g = new T.ShapeGeometry(new T.Shape(POND.map(([x, z]) => new T.Vector2(x, -z))));
    g.rotateX(-Math.PI / 2);
    g.translate(0, WATER, 0);
    const make = () => new T.WebGLRenderTarget(768, 432, { type: T.HalfFloatType, samples: 0 }),
      VP = new T.Matrix4(),
      cam = new T.PerspectiveCamera();
    const u = {
      tR: { value: null },
      uVP: { value: VP },
      uHas: { value: 0 },
      uTime: U.time,
      uDay: U.day,
      uDusk: U.dusk,
      uSun: U.sun,
      uRip: { value: new T.Vector4(0, 0, -99, 0) },
    };
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: u,
        vertexShader:
          'varying vec3 p;varying vec4 q;uniform mat4 uVP;void main(){p=(modelMatrix*vec4(position,1.)).xyz;q=uVP*vec4(p,1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
        fragmentShader: `varying vec3 p;varying vec4 q;uniform sampler2D tR;uniform float uHas,uTime,uDay,uDusk;uniform vec3 uSun;uniform vec4 uRip;
float h(vec2 a){return fract(sin(dot(a,vec2(12.7,78.2)))*43758.5);}float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float H(vec2 a){float t=uTime;float v=n(a*.9+t*.22)*.6+n(a*2.3-t*.35)*.3+n(a*6.+t*.6)*.1;float d=distance(a,uRip.xy),s=t-uRip.z;v+=uRip.w*sin(d*9.-s*8.)*exp(-d*.55-s*.8)*step(d,s*2.4)*1.6;return v;}
void main(){vec3 e=normalize(cameraPosition-p);float D=distance(cameraPosition,p);float x0=H(p.xz),k=.14,wa=(uHas>.5?.16:.05)/(1.+D*.035);vec2 g=vec2(H(p.xz+vec2(k,0.))-x0,H(p.xz+vec2(0.,k))-x0)/k;vec3 N=normalize(vec3(-g.x*wa,1.,-g.y*wa));float c=max(dot(N,e),0.),fr=.1+.9*pow(1.-c,3.2);
vec3 r=reflect(-e,N);float y=max(r.y,0.);vec3 sky=mix(mix(vec3(.45,.6,.72),vec3(.1,.27,.55),pow(y,.5)),mix(vec3(.9,.42,.2),vec3(.16,.16,.36),pow(y,.42)),uDusk);sky=mix(vec3(.012,.018,.035),sky,uDay);if(uHas<.5)sky=mix(mix(vec3(.004,.007,.009),vec3(.06,.085,.05),uDay),sky,smoothstep(.1,.42,r.y+.12*n(r.xz*7.)));
vec3 refl=sky;if(uHas>.5){vec2 uv=q.xy/q.w+g*.013/(1.+D*.02);refl=texture2D(tR,clamp(uv,.002,.998)).rgb;}
vec3 deep=mix(vec3(.006,.012,.012),vec3(.055,.085,.05)+.035*n(p.xz*.35),uDay);vec3 o=mix(deep,refl,clamp(fr+.12,0.,1.));o+=vec3(1.,.9,.7)*pow(max(dot(r,uSun),0.),420.)*2.5*uDay;gl_FragColor=vec4(o,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
      }),
    );
    m.material.polygonOffset = true;
    m.material.polygonOffsetFactor = -1;
    m.material.polygonOffsetUnits = -8;
    g.computeBoundingSphere();
    ctx.scene.add(m);
    const mirror = () => {
      const rt = make();
      u.tR.value = rt.texture;
      let on = false;
      const f = V(0, 0, 0),
        up = V(0, 0, 0),
        cl = new T.Vector4(),
        pl = new T.Plane(),
        qq = new T.Vector4(),
        bias = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
      m.onBeforeRender = (rd, scene, c) => {
        if (on || !c.isPerspectiveCamera || c === cam) return;
        const p = V(0, 0, 0).setFromMatrixPosition(c.matrixWorld);
        if (p.y < WATER + 0.3 || (ringD(POND, p.x, p.z) > 75 && !inside(POND, p.x, p.z))) {
          u.uHas.value = 0;
          return;
        }
        on = true;
        c.getWorldDirection(f);
        up.set(0, 1, 0).transformDirection(c.matrixWorld);
        cam.position.set(p.x, 2 * WATER - p.y, p.z);
        cam.up.set(up.x, -up.y, up.z);
        cam.lookAt(p.x + f.x, 2 * WATER - p.y - f.y, p.z + f.z);
        cam.projectionMatrix.copy(c.projectionMatrix);
        cam.updateMatrixWorld();
        cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
        VP.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
        pl.setFromNormalAndCoplanarPoint(V(0, 1, 0), V(0, WATER - 0.02, 0)).applyMatrix4(cam.matrixWorldInverse);
        cl.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
        const P = cam.projectionMatrix,
          e = P.elements;
        qq.set((Math.sign(cl.x) + e[8]) / e[0], (Math.sign(cl.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
        cl.multiplyScalar(2 / cl.dot(qq));
        e[2] = cl.x;
        e[6] = cl.y;
        e[10] = cl.z + 1;
        e[14] = cl.w;
        m.visible = false;
        const t0 = rd.getRenderTarget(),
          sh = rd.shadowMap.autoUpdate,
          ar = rd.info.autoReset;
        rd.shadowMap.autoUpdate = false;
        rd.info.autoReset = false;
        rd.setRenderTarget(rt);
        rd.clear();
        rd.render(scene, cam);
        rd.setRenderTarget(t0);
        rd.shadowMap.autoUpdate = sh;
        rd.info.autoReset = ar;
        m.visible = true;
        u.uHas.value = 1;
        on = false;
        const vp = c.viewport;
        if (vp) rd.state.viewport(vp);
      };
    };
    if (!low) mirror();
    L.mirror = mirror;
    return u;
  })();

  // ---------------------------------------------------------------- houses
  const halls = [],
    hallAt = (h, o) => {
      const q = house.hall(o);
      house.put(q.L, b, h.c[0], h.c[1], h.r);
      house.put(q.K, fine, h.c[0], h.c[1], h.r);
      house.put(q.G, glass, h.c[0], h.c[1], h.r);
      const wl = (x0, z0, x1, z1, t = 0.3) => {
          const a = loc(h, x0, z0),
            c = loc(h, x1, z1);
          ctx.wall(a[0], a[1], c[0], c[1], t, 0, 4, true);
        },
        hw = q.w / 2,
        m = q.bw / 2 - 0.12;
      for (const s of [-1, 1]) wl(s * hw, -q.d / 2, s * hw, q.d / 2, 0.4);
      wl(-hw, -q.zf, hw, -q.zf);
      wl(-hw, q.zf, -m, q.zf);
      wl(m, q.zf, hw, q.zf);
      for (const [x, z] of q.cols) ctx.disc(...loc(h, x, z), 0.22, 0, 3, false);
      ctx.floor(rect(h, q.w + 1, q.d + 1.4), 0, { ceil: 4.2, name: 'timber house' });
      fquad(
        rect(h, q.w - 0.3, q.d - 0.5),
        [
          [0, 0],
          [q.w, 0],
          [q.w, q.d],
          [0, q.d],
        ],
        '#8c8274',
        5,
      );
      const p = loc(h, 0, 0);
      ctx.lamp(p[0], 3.5, p[1], 34, 13, '#ffca8c', 0);
      halls.push({ h, q });
      return q;
    };
  const h0 = hallAt(HS[0], { w: HS[0].s[0] - 2.6, d: HS[0].s[1] - 3.6, eave: 4.1, rise: 3 }),
    h1 = hallAt(HS[1], { w: HS[1].s[0] - 2.4, d: HS[1].s[1] - 4, eave: 3.9, rise: 2.7 }),
    h3 = hallAt(HS[3], { w: HS[3].s[0] - 0.6, d: HS[3].s[1] - 2.6, eave: 3.5, rise: 2.3, lattice: true, bays: 3 });
  // lanterns, a long table, a display panel inside
  for (const [h, q] of [
    [HS[0], h0],
    [HS[1], h1],
    [HS[3], h3],
  ])
    for (const x of [-q.w * 0.3, q.w * 0.3]) {
      const p = loc(h, x, 0);
      glow.add(new T.CylinderGeometry(0.2, 0.2, 0.42, 10), '#ffd9a0', p[0], 3.05, p[1]);
      b.bar('#2a2320', V(p[0], 3.25, p[1]), V(p[0], 4.6, p[1]), 0.012, 3);
    }
  {
    const p = loc(HS[0], -3.6, -1.1);
    b.box('#6b4530', p[0], 0.7, p[1], 2.2, 0.07, 0.8, HS[0].r);
    for (const s of [-0.9, 0.9]) {
      const q = loc(HS[0], -3.6 + s, -1.1);
      b.box('#54362a', q[0], 0, q[1], 0.09, 0.7, 0.7, HS[0].r);
    }
    ctx.rbox(p[0], p[1], 2.2, 0.8, HS[0].r, 0, 0.8);
    for (let i = 0; i < 3; i++) {
      const q = loc(HS[0], -4.35 + i * 0.5, -1.1);
      b.box('#c39a63', q[0], 0.77, q[1], 0.07, 0.28, 0.07, HS[0].r);
      b.box('#a97b4a', q[0], 0.9, q[1], 0.32, 0.07, 0.07, HS[0].r + (i % 2) * 0.8);
      b.box('#c39a63', q[0], 0.99, q[1], 0.07, 0.07, 0.3, HS[0].r);
    }
  }
  const pav = house.pavilion({ w: HS[2].s[0], d: HS[2].s[1] }),
    H2 = HS[2];
  {
    const h = H2;
    house.put(pav.L, b, h.c[0], h.c[1], h.r);
    house.put(pav.K, fine, h.c[0], h.c[1], h.r);
    house.put(pav.G, glass, h.c[0], h.c[1], h.r);
    ctx.floor(rect(h, pav.w, pav.d), pav.h0, { ceil: pav.eave - 0.25, name: 'pavilion' });
    const wl = (x0, z0, x1, z1) => {
      const a = loc(h, x0, z0),
        c = loc(h, x1, z1);
      ctx.wall(a[0], a[1], c[0], c[1], 0.34, pav.h0, 4, true);
    };
    wl(-pav.w / 2 + 0.2, pav.zb, pav.w / 2 - 0.2, pav.zb);
    for (const s of [-1, 1]) wl(s * (pav.w / 2 - 0.35), pav.zb, s * (pav.w / 2 - 0.35), pav.zb + 2.2);
    for (const [x, z] of pav.cols) ctx.disc(...loc(h, x, z), 0.24, pav.h0, 3.5, false);
    const p = loc(h, 0, 0);
    ctx.lamp(p[0], 3.4, p[1] + 0.3, 26, 12, '#ffd2a0', 0);
    glow.box('#ffdcae', p[0], 3.62, p[1], 0.5, 0.06, 0.5, h.r);
    for (const s of [-1, 1]) {
      const q = loc(h, s * 4.1, pav.d / 2 + 4.2),
        st = '#d6d2c6',
        S = (r, x, y, z, k) => {
          const g = new T.SphereGeometry(r, 10, 8),
            c = Math.cos(h.r),
            n = Math.sin(h.r);
          b.add(g, st, q[0] + c * x + n * z, y, q[1] - n * x + c * z, h.r, 0, 0, k);
        };
      b.box('#c6c2b5', q[0], 0, q[1], 0.6, 0.5, 0.6, h.r);
      b.box(st, q[0], 0.5, q[1], 0.5, 0.12, 0.5, h.r);
      S(0.24, 0, 0.82, -0.05, [0.9, 1.1, 1.1]);
      S(0.19, 0, 1.1, 0.03, [0.95, 1.25, 0.85]);
      S(0.19, 0, 1.42, 0.07, [1.05, 0.95, 1]);
      S(0.09, 0, 1.36, 0.23, [1.1, 0.8, 0.9]);
      for (let i = 0; i < 8; i++) S(0.075, Math.cos(i * 0.785) * 0.19, 1.45 + Math.sin(i * 0.785) * 0.17, 0, 1);
      for (const k of [-1, 1]) {
        S(0.07, k * 0.13, 0.78, 0.19, [0.9, 2.2, 0.9]);
        S(0.05, k * 0.09, 1.6, 0.05, 1);
      }
      ctx.rbox(q[0], q[1], 0.6, 0.6, h.r, 0, 1.7);
    }
  }

  // ---------------------------------------------------------------- trees and plants
  const trees = [],
    TR = PLAN.TRACK,
    tx = (Math.sin(TR.axis) * TR.straight) / 2,
    tz = (Math.cos(TR.axis) * TR.straight) / 2,
    trackD = (x, z) =>
      segD(
        [
          [TR.c[0] - tx, TR.c[1] - tz],
          [TR.c[0] + tx, TR.c[1] + tz],
        ],
        x,
        z,
      ),
    nearH = (x, z, m) => HS.some((h) => Math.hypot(x - h.c[0], z - h.c[1]) < Math.max(...h.s) / 2 + m),
    SITE = [
      [83.8 - 7, -86.2],
      [73.4, -170.6],
    ];
  const station = (x, z, crown) =>
    segD(
      [
        [-204.6, 47],
        [-208.4, 70],
      ],
      x,
      z,
    ) <
      7 + crown || Math.hypot(x + 209.5, z - 41.2) < 5 + crown;
  const free = (x, z, r, crown = 0) =>
    !station(x, z, crown) &&
    !hard(x, z, r) &&
    !(inside(POND, x, z) || ringD(POND, x, z) < r + 0.6) &&
    trackD(x, z) > TR.r1 + 3 + r &&
    !inside(inset(PLAN.POOL, -3), x, z) &&
    !nearH(x, z, 1.5 + crown * 0.5) &&
    (!crown || !inB(x, z, crown * 0.75)) &&
    !SITE.some((q) => Math.hypot(q[0] - x, q[1] - z) < 3) &&
    !L.mounds.some((m) => inside(m.poly, x, z));
  // The owner wants to see the buildings: about four trees in five are left out, most of all those close to a facade. SHARE = what stays, [near a building, elsewhere].
  const SHARE = [0.08, 0.27],
    count = [0, 0],
    thin = (kind, x, z) => {
      const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453,
        r = v - Math.floor(v),
        q = w(148, 598),
        stay = (kind === 'rain' && Math.hypot(x - q[0], z - q[1]) < 9) || r < SHARE[inB(x, z, 16) ? 0 : 1];
      count[stay ? 1 : 0]++;
      ctx.treeCount = count;
      return !stay;
    };
  let dropped = 0;
  const tree = (kind, x, z, s = 1, o = {}) => {
    const k = veg.KINDS[kind],
      cr = k.cr * s;
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        r = i * 0.5,
        X = x + Math.cos(a) * r,
        Z = z + Math.sin(a) * r;
      if (o.bed ? !(inside(o.bed, X, Z) && ringD(o.bed, X, Z) > 0.5) : !(o.free ?? free)(X, Z, 0.9, cr)) continue;
      if (trees.some((t) => Math.hypot(t[0] - X, t[1] - Z) < (t[2] + cr) * (o.pack ?? 0.55))) continue;
      trees.push([X, Z, cr]);
      if (thin(kind, X, Z)) return null;
      veg.add(kind, X, o.y ?? 0, Z, s);
      ctx.disc(X, Z, k.tr * s + 0.05, 0, 3, false);
      return [X, Z];
    }
    dropped++;
    return null;
  };
  // where the site plan draws circles
  for (const [k, x, y, s] of [
    ['rain', 71, 556, 1.05],
    ['round', 80, 571, 1.2],
    ['round', 94, 577, 0.9],
    ['tier', 95, 542.5, 1.1],
    ['round', 121.7, 527.5, 1],
    ['tier', 117.7, 517, 1],
    ['round', 118.5, 566, 1.1],
    ['tier', 127, 573, 1],
    ['tier', 142.5, 559, 1],
    ['round', 148, 568, 1],
    ['rain', 148.7, 598, 0.85],
    ['round', 135, 594, 0.9],
    ['round', 162, 601, 1],
    ['rain', 159, 343, 1],
    ['round', 176, 347, 1.2],
    ['round', 138, 372, 1.2],
    ['round', 137, 423, 1.2],
    ['tier', 146, 403, 1],
    ['tier', 138, 412, 1],
    ['round', 555.3, 259.5, 1],
    ['tier', 563.5, 280, 1],
    ['round', 554.5, 304, 1],
    ['round', 575, 262, 0.8],
    ['rain', 722, 614, 1.1],
    ['round', 692, 600, 1.1],
    ['round', 700, 581, 1],
    ['tier', 706, 574, 1],
    ['round', 508, 270, 1],
    ['bamboo', 467, 262, 1],
    ['bamboo', 470, 257.5, 1.1],
    ['bamboo', 463, 268, 1],
    ['bamboo', 492, 258.6, 1],
    ['tier', 503, 268, 0.9],
    ['round', 492, 288, 0.8],
    ['rain', 525, 335, 1.1],
    ['rain', 566, 326, 1.2],
    ['round', 578, 336, 1.1],
    ['rain', 612, 372, 1.25],
    ['round', 600, 384, 1.1],
    ['rain', 575, 408, 1.1],
    ['round', 583, 428, 1.2],
    ['round', 640, 432, 1.2],
    ['rain', 628, 420, 1],
    ['rain', 480, 520, 1.1],
    ['round', 495, 530, 1.1],
    ['round', 560, 545, 1.2],
    ['rain', 600, 540, 1.2],
  ])
    tree(k, ...w(x, y), s);
  const fill = (poly, y, step, mix, m = 0.45) => {
    const B = poly.reduce(
      (q, [x, z]) => [Math.min(q[0], x), Math.max(q[1], x), Math.min(q[2], z), Math.max(q[3], z)],
      [1e9, -1e9, 1e9, -1e9],
    );
    let n = 0;
    for (let x = B[0]; x < B[1]; x += step)
      for (let z = B[2]; z < B[3]; z += step) {
        const X = x + R(-0.4, 0.4) * step + ((n++ % 2) * step) / 2,
          Z = z + R(-0.4, 0.4) * step;
        if (!inside(poly, X, Z) || ringD(poly, X, Z) < m || trees.some((t) => Math.hypot(t[0] - X, t[1] - Z) < 0.5)) continue;
        const g = Math.sin(X * 0.23 + Z * 0.11) * 0.5 + Math.sin(Z * 0.31 - X * 0.07) * 0.5 + 0.5 + R(-0.15, 0.15);
        veg.add(mix[clamp(Math.floor(g * mix.length), 0, mix.length - 1)], X, y, Z, R(0.75, 1.1));
      }
  };
  const LAWN = [
    ['rain', 470, 505, 1.25],
    ['round', 484, 548, 1.2],
    ['rain', 520, 575, 1.35],
    ['round', 535, 520, 1.1],
    ['round', 548, 527, 1.25],
    ['tier', 541, 512, 1.1],
    ['rain', 575, 520, 1.2],
    ['round', 588, 575, 1.2],
    ['round', 600, 566, 1.05],
    ['rain', 640, 555, 1.35],
    ['round', 655, 530, 1.15],
    ['tier', 664, 536, 1.1],
    ['round', 675, 575, 1.2],
    ['rain', 612, 512, 1.1],
    ['round', 455, 580, 1.2],
    ['tier', 463, 572, 1.1],
    ['round', 505, 598, 1.1],
    ['rain', 545, 590, 1.2],
    ['rain', 205, 285, 1.3],
    ['round', 222, 292, 1.2],
    ['round', 238, 262, 1.1],
    ['rain', 255, 305, 1.2],
    ['tier', 232, 300, 1.1],
    ['round', 190, 320, 1.2],
    ['rain', 160, 300, 1.3],
    ['round', 268, 240, 1.2],
    ['rain', 290, 205, 1.3],
    ['round', 345, 200, 1.2],
    ['round', 358, 212, 1.05],
    ['rain', 390, 190, 1.2],
    ['rain', 548, 385, 1.25],
    ['round', 530, 405, 1.15],
    ['tier', 538, 412, 1.1],
    ['round', 566, 440, 1.2],
    ['rain', 605, 450, 1.25],
    ['round', 512, 392, 1],
    ['round', 650, 455, 1.1],
    ['tier', 642, 448, 1.1],
    ['round', 560, 360, 1],
  ];
  LAWN.forEach(([k, x, y, s], i) => {
    if (!low || i % 2 === 0) tree(k, ...w(x, y), s, { pack: 0.42 });
  });
  {
    const q = L.podium;
    if (q) {
      const c = PLAN.centre(q.poly);
      for (const [k, a, d, s] of [
        ['round', -9, 2, 0.75],
        ['round', 3, -4, 0.85],
        ['round', 9, 5, 0.7],
        ['tier', -2, 7, 0.75],
        ['tier', 12, -4, 0.7],
      ])
        tree(k, c[0] + a, c[1] + d, s, { bed: q.poly, y: q.y, pack: 0.5 });
    }
    for (const [x, z, y, poly] of L.roofTrees ?? []) tree('tier', x, z, 0.62, { bed: poly, y, pack: 0.5 });
    for (const q of L.roofTrees ?? []) fill(q[3], q[2], low ? 2.2 : 1.12, ['shrub', 'fern', 'shrub', 'heliconia', 'flower'], 0.35);
  }
  // rows along the roads: rain trees on the main roads, mixed inside the campus
  for (const r of L.ROADS) {
    const main = r.w >= 9;
    for (const s of [-1, 1])
      along(
        off(r.p, s * (r.w / 2 + (main ? 6.2 : 3.4))),
        main ? 17 : 13,
        (x, z) => {
          if (x < -330 || x > 460 || z < -330 || z > 270) return;
          const j = rnd();
          if (main || j < 0.16) tree('rain', x, z, R(1, 1.45), { pack: 0.62 });
          else tree(j < 0.7 ? 'round' : j < 0.88 ? 'tier' : 'palm', x, z, R(0.9, 1.3));
        },
        4,
      );
  }
  // tall palms in two rows down the learning spine, in iron grates
  const pf = (x, z) => !station(x, z, 2) && !onWalk(x, z, 0.2) && !inB(x, z, 3.4) && !L.beds.some((q) => inside(q.out, x, z));
  for (const [p, n] of [
    [
      [
        [93, 442.5],
        [156, 451],
      ],
      8,
    ],
    [
      [
        [90, 470],
        [152, 478],
      ],
      7,
    ],
    [
      [
        [82, 498],
        [146, 489],
      ],
      7,
    ],
  ])
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1),
        q = tree('palm', ...w(p[0][0] + (p[1][0] - p[0][0]) * t, p[0][1] + (p[1][1] - p[0][1]) * t), R(0.95, 1.15), { free: pf });
      if (q)
        for (const [a, c] of [
          [0.55, 0],
          [-0.55, 0],
          [0, 0.55],
          [0, -0.55],
        ])
          b.box('#4c4a46', q[0] + a, 0, q[1] + c, a ? 0.35 : 1.45, 0.03, a ? 1.45 : 0.35);
    }
  // beds
  const mixes = {
    spine: ['fern', 'shrub', 'flower', 'shrub', 'heliconia'],
    court: ['fern', 'fern', 'heliconia', 'shrub', 'fern'],
    grove: ['shrub', 'fern', 'heliconia', 'shrub'],
    garden: ['shrub', 'fern', 'shrub', 'flower'],
    island: ['shrub', 'flower', 'shrub'],
  };
  const inBed = [
    ['tier', 312.5, 477, 1],
    ['tier', 326, 480, 1.1],
    ['tier', 340, 481, 1.05],
    ['tier', 354, 483, 1],
    ['tier', 190, 479, 1],
    ['tier', 204, 478, 1.1],
    ['tier', 220, 476, 1],
    ['tier', 207, 404, 1.1],
    ['tier', 217, 412, 1],
    ['tier', 229, 402, 1.15],
    ['tier', 243, 410, 1.05],
    ['palm', 236, 399, 0.95],
    ['palm', 211, 414, 0.9],
    ['round', 435, 356, 0.95],
    ['round', 430, 369, 0.95],
    ['round', 425, 383, 0.9],
    ['tier', 418, 396, 1],
    ['tier', 419, 356, 1],
    ['round', 470, 313, 0.9],
    ['tier', 462, 332, 1],
    ['round', 484, 248, 0.8],
    ['round', 503, 249, 0.9],
    ['bamboo', 493, 247, 1],
    ['bamboo', 512, 250, 1],
    ['round', 592, 489, 0.95],
    ['round', 606, 490, 0.95],
    ['round', 632, 493, 1.05],
    ['round', 651, 496, 0.9],
    ['palm', 405, 534, 0.8],
    ['palm', 405, 541, 0.85],
    ['palm', 405, 548, 0.8],
    ['palm', 405, 555, 0.85],
    ['palm', 405, 562, 0.8],
  ];
  for (const q of L.beds)
    for (const [k, x, y, s] of [...inBed, ['round', 466, 478.5, 0.85], ['round', 506, 480.5, 0.9], ['round', 550, 482, 0.85]]) {
      const p = w(x, y);
      if (inside(q.poly, ...p)) tree(k, ...p, s, { bed: q.poly, y: q.y, pack: 0.35 });
    }
  for (const q of L.beds) fill(q.poly, q.y, low ? 1.9 : 1.02, mixes[q.kind]);
  if (L.podium) fill(L.podium.poly, L.podium.y, low ? 2.6 : 1.5, ['shrub', 'hedge', 'shrub', 'fern', 'shrub'], 0.6);
  // hedges and loose planting
  const line = (p, step, f, o = 0) => along(off(p, o), step, f),
    hedge = (p) => {
      line(p, 1.15, (x, z, dx, dz) => {
        if (!free(x, z, 0.35)) return;
        veg.add('hedge', x, 0, z, 1, -Math.atan2(dz, dx));
        ctx.disc(x, z, 0.5, 0, 0.8, false);
      });
    };
  hedge(
    W([
      [182, 581],
      [200, 584],
      [350, 604],
    ]),
  );
  hedge(
    W([
      [286, 337],
      [330, 330.5],
      [420, 317],
    ]),
  );
  hedge(
    W([
      [441, 484],
      [560, 486],
    ]),
  );
  hedge(
    W([
      [172, 361],
      [280, 343],
    ]),
  );
  hedge(
    W([
      [655, 262],
      [640, 277],
    ]),
  );
  for (const s of [-1, 1])
    line(
      L.COV,
      1.5,
      (x, z) => {
        const X = x + R(-0.3, 0.3),
          Z = z + R(-0.3, 0.3);
        if (free(X, Z, 0.45) && Math.sin(x * 0.21 + s) > -0.25)
          veg.add(
            ['heliconia', 'shrub', 'fern', 'heliconia', 'flower'][Math.floor(Math.abs(Math.sin(x * 0.13 + s * 2)) * 4.99)],
            X,
            0,
            Z,
            R(0.8, 1.1),
          );
      },
      s * 3.3,
    );
  for (const h of HB) {
    const P = inset(h, -2.7);
    along([...P, P[0]], 1.9, (x, z) => {
      if (
        Math.sin(x * 0.17 + z * 0.13) > -0.1 &&
        !onRoad(x, z, 0.7) &&
        !onWalk(x, z, 0.6) &&
        !inB(x, z, 2.1) &&
        !dry.some((p) => inside(p, x, z) || ringD(p, x, z) < 1) &&
        !inside(POND, x, z) &&
        !SITE.some((q) => Math.hypot(q[0] - x, q[1] - z) < 2.5)
      )
        veg.add(rnd() < 0.6 ? 'shrub' : 'heliconia', x, 0, z, R(0.8, 1.1));
    });
  }
  for (const s of [3, 1]) {
    const h = HS[s],
      hw = h.s[0] / 2,
      hd = h.s[1] / 2;
    if (s === 3)
      for (const [x, z] of [
        [-hw, -hd],
        [hw, -hd],
        [hw + 0.3, 0],
        [hw + 0.2, 2],
        [0, -hd - 0.4],
        [-2, -hd - 0.4],
        [2, -hd - 0.4],
      ])
        veg.add(rnd() < 0.5 ? 'heliconia' : 'shrub', ...((p) => [p[0], 0, p[1]])(loc(h, x, z)), 1);
  }
  {
    const h = H2;
    for (const x of [-4.4, -3.2, -2, 2.4, 3.4, 4.5]) {
      const p = loc(h, x, -h.s[1] / 2 - 0.9);
      if (!onRoad(...p, 0.8)) veg.add('heliconia', p[0], 0, p[1], 1);
    }
  }
  // mounds: ferns and flowers at their feet; shoreline: reeds in the water, big leaves on land
  for (const m of L.mounds) {
    const P = inset(m.poly, -0.2);
    along([...P, P[0]], 1.7, (x, z) => {
      if (!hard(x, z, 0.4) && Math.sin(x * 0.3 + z * 0.2) > 0.2) veg.add(rnd() < 0.5 ? 'fern' : 'shrub', x, 0, z, 0.9);
    });
  }
  {
    const ring = [...POND, POND[0]],
      inn = (x, z, d) => {
        for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) {
          const X = x + Math.cos(a * 0.785) * d,
            Z = z + Math.sin(a * 0.785) * d;
          if (wet(X, Z, 0.7) && ringD(POND, X, Z) > d * 0.8) return [X, Z];
        }
        return null;
      };
    let i = 0;
    along(ring, 1.25, (x, z) => {
      i++;
      const k = Math.sin(x * 0.12 + z * 0.09) + R(-0.4, 0.4);
      if (k > -0.3) {
        const p = inn(x, z, 1.1);
        if (p) veg.add('reed', p[0], WATER - 0.1, p[1], R(0.8, 1.15));
      }
      if (i % 4 === 0 && k < 0.6) {
        const p = inn(x, z, R(2.4, 4.6));
        if (p) veg.add('lotus', p[0], WATER + 0.02, p[1], R(0.8, 1.2));
      }
      const o = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]
        .map(([a, c]) => [x + a * 0.9, z + c * 0.9])
        .find((p) => !inside(POND, ...p) && ringD(POND, ...p) > 0.6);
      if (
        o &&
        !hard(...o, -1.2) &&
        !inB(...o, 1.2) &&
        !dry.some((p) => ringD(p, ...o) < 1.3 || inside(p, ...o)) &&
        !SITE.some((q) => Math.hypot(q[0] - o[0], q[1] - o[1]) < 2.6)
      ) {
        if (k < 0.5) veg.add(['heliconia', 'fern', 'shrub', 'heliconia'][i % 4], o[0], 0, o[1], R(0.8, 1.2));
        if (i % 13 === 5)
          tree(i % 2 ? 'round' : 'bamboo', o[0], o[1], R(0.8, 1.05), {
            free: (X, Z) =>
              !inside(POND, X, Z) &&
              !inB(X, Z, 3) &&
              !dry.some((p) => ringD(p, X, Z) < 2 || inside(p, X, Z)) &&
              !onRoad(X, Z, 1) &&
              !onWalk(X, Z, 1) &&
              !SITE.some((q) => Math.hypot(q[0] - X, q[1] - Z) < 3),
          });
      }
    });
    for (const q of [
      [517, 118],
      [501, 108],
      [522, 70],
      [497, 88],
      [575, 122],
      [526, 172],
    ]) {
      const [x, z] = w(...q);
      if (!wet(x, z, 2)) continue;
      b.add(new T.CylinderGeometry(1.35, 1.5, 0.22, 9), '#2b2f30', x, WATER + 0.02, z, 0, 0, 0, [1.25, 1, 0.85]);
      for (let j = 0; j < 7; j++) veg.add(j % 3 ? 'heliconia' : 'reed', x + R(-1, 1), WATER + 0.1, z + R(-0.7, 0.7), R(0.6, 0.9));
    }
  }
  veg.build(ctx.scene);

  // ---------------------------------------------------------------- lamps, benches, bins, bicycles, signposts
  const near = [],
    GREY = '#565c5e',
    lampAt = (x, z, dx, dz, h = 4.2) => {
      const r = -Math.atan2(dz, dx),
        a = h > 5 ? 1.5 : 0.75;
      if (low) {
        b.cyl('#6a7072', x, 0, z, 0.13, 0.22, 0.12, 10);
        b.cyl(GREY, x, 0.2, z, 0.06, h, 0.045, 8);
        b.box(GREY, x + (dx * a) / 2, h + 0.12, z + (dz * a) / 2, a + 0.2, 0.07, 0.2, r);
      } else {
        b.cyl('#4d5457', x, 0, z, 0.045, h - 0.2, 0.03, -7);
        b.box('#4d5457', x + dx * a * 0.6, h + 0.11, z + dz * a * 0.6, a * 0.8, 0.035, 0.16, r, 0, 0, 0);
        near.push([FURN.KIND[h > 7 ? 'lampHigh' : h > 5 ? 'lampMid' : 'lampLow'], x, z, r]);
      }
      glow.box('#ffe6bd', x + dx * a * 0.7, h + 0.085, z + dz * a * 0.7, a * 0.5, 0.03, 0.15, r);
      ctx.disc(x, z, 0.13, 0, 3, false);
      ctx.lamp(x + dx * a * 0.7, h - 0.1, z + dz * a * 0.7, h > 5 ? 44 : 34, h > 5 ? 24 : 17, '#ffe2b8', 0);
    },
    L0 = [];
  const canLamp = (x, z) =>
      !kept(x, z) &&
      !station(x, z, -2) &&
      !inB(x, z, 1) &&
      !onRoad(x, z, 0.4) &&
      !onWalk(x, z, 0.1) &&
      !inside(POND, x, z) &&
      !L.beds.some((q) => inside(q.out, x, z)) &&
      !L0.some((q) => Math.hypot(q[0] - x, q[1] - z) < 11) &&
      !trees.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.9) &&
      !nearH(x, z, 0.5) &&
      !L.mounds.some((m) => inside(m.poly, x, z)),
    putLamp = (x, z, dx, dz, h) => {
      if (canLamp(x, z)) {
        L0.push([x, z]);
        lampAt(x, z, dx, dz, h);
      }
    };
  for (const q of L.WALKS)
    if (!q.roof) {
      let k = 0;
      along(
        q.p,
        17,
        (x, z, dx, dz) => {
          const s = k++ % 2 ? 1 : -1,
            o = q.w / 2 + 0.7;
          putLamp(x - dz * s * o, z + dx * s * o, dz * s, -dx * s);
        },
        6,
      );
    }
  for (const r of L.ROADS) {
    let k = 0;
    along(
      r.p,
      r.w > 10 ? 30 : 25,
      (x, z, dx, dz) => {
        if (x < -300 || x > 420 || z < -310 || z > 250) return;
        for (const s of r.w > 20 ? [-1, 1] : [k++ % 2 ? 1 : -1]) {
          const o = r.w / 2 + 0.9;
          putLamp(x - dz * s * o, z + dx * s * o, dz * s, -dx * s, r.w > 8 ? 8 : 6);
        }
      },
      10,
    );
  }
  const bench = (x, z, r, back = false) => {
    const c = Math.cos(r),
      s = Math.sin(r),
      at = (o, f) => [x + c * o + s * f, z - s * o + c * f];
    for (let i = 0; i < 5; i++) {
      const p = at(0, -0.2 + i * 0.1);
      b.box(i % 2 ? '#9a7450' : '#a67f58', p[0], 0.43, p[1], 1.88, 0.026, 0.07, r, 0, 0, 0);
    }
    for (const o of [-0.72, 0.72]) {
      const p = at(o, 0);
      b.box(back ? '#4a5154' : '#a9a69e', p[0], 0, p[1], back ? 0.03 : 0.11, 0.38, back ? 0.03 : 0.4, r, 0, 0, 0);
    }
    if (back)
      for (let i = 0; i < 4; i++) {
        const p = at(0, -0.262 - i * 0.03);
        b.box('#a67f58', p[0], 0.556 + i * 0.105, p[1], 1.88, 0.07, 0.018, r, -0.26 * 0, 0, 0);
      }
    near.push([FURN.KIND[back ? 'back' : 'bench'], x, z, r]);
    for (const o of [-0.46, 0.46]) {
      const p = at(o, 0.02);
      ctx.seat({ at: [p[0], 0, p[1]], h: r, height: 0.46, kind: 'bench', when: vacant(ctx, p[0], p[1]) });
    }
    ctx.rbox(x, z, 1.9, 0.5, r, 0, 0.462);
    return at;
  };
  const BENCH = {
    rain: null,
    spine: [w(326, 471), Math.PI],
    pondA: [loc(HS[1], -D1[0] / 2 + 0.9, 3.4), HS[1].r - Math.PI / 2],
    pondB: [loc(HS[0], 4, D0[1] / 2 - 0.8), HS[0].r],
    pav: [loc(H2, -5.6, 5.4), H2.r + 0.9],
    h3: [loc(HS[3], 3.3, HS[3].s[1] / 2 + 0.6), HS[3].r],
    host: [[127.2, -103.6], 0.79],
    plaza1: [w(112, 455), 0],
    plaza2: [w(136, 470.5), 0],
    cc: [w(436, 471), Math.PI],
  };
  {
    let best = null,
      bd = 1e9;
    for (const o of veg.list)
      if (o.kind === 'rain') {
        const d = Math.hypot(o.x - w(148, 598)[0], o.z - w(148, 598)[1]);
        if (d < bd) {
          bd = d;
          best = o;
        }
      }
    BENCH.rain = [[best.x + 0.3, best.z - 1.7], Math.PI];
    BENCH.tree = best;
  }
  for (const [k, v] of Object.entries(BENCH)) if (k !== 'tree') bench(v[0][0], v[0][1], v[1], k === 'pav' || k === 'rain' || k === 'host');
  for (const [x, y, r] of [
    [466, 474.2, 0.05],
    [472, 474.4, 0.05],
    [502, 476.2, 0.05],
    [510, 476.6, 0.05],
    [548, 479, 0.05],
    [600, 482.6, 0.05],
    [620, 484, 0.05],
    [195, 470.2, 3.14],
    [215, 469.8, 3.14],
    [335, 471.2, 3.14],
    [345, 471.4, 3.14],
  ]) {
    const p = w(x, y);
    bench(p[0], p[1], r + Math.PI, false);
  }
  // banners on slim posts along the way in and out, and round concrete seats
  for (const [x, y, c] of [
    [448, 453.6, 0],
    [476, 456.2, 1],
    [504, 458.6, 0],
    [533, 461, 1],
    [566, 464, 0],
    [600, 466.2, 1],
    [172, 466.4, 0],
    [150, 463.4, 1],
    [128, 460.6, 0],
  ]) {
    const [X, Z] = w(x, y),
      r = 0.1;
    if (onRoad(X, Z, 0.5) || inB(X, Z, 0.6)) continue;
    b.cyl('#6a7072', X, 0, Z, 0.09, 0.12, 0.09, 8);
    b.cyl('#4b5153', X, 0, Z, 0.045, 4.1, 0.04, 7);
    for (const y0 of [1.75, 3.95]) b.bar('#4b5153', V(X, y0, Z), V(X + 0.82, y0, Z - 0.08), 0.016, 4);
    const mx = X + 0.44,
      mz = Z - 0.044,
      col = c ? '#23262a' : '#b4232f',
      lt = c ? '#e7c02f' : '#f4efe8';
    b.box(col, mx, 1.8, mz, 0.7, 2.1, 0.02, r);
    for (const s of [-1, 1]) {
      const at = (o, y1, w1, h1) => b.box(lt, mx + o, y1, mz + s * 0.014 - o * 0.1, w1, h1, 0.004, r);
      at(-0.17, 3.2, 0.09, 0.5);
      at(-0.03, 3.2, 0.09, 0.5);
      at(0.12, 3.61, 0.16, 0.09);
      at(0.12, 3.41, 0.16, 0.08);
      at(0.12, 3.2, 0.16, 0.09);
      at(-0.05, 2.35, 0.36, 0.05);
      at(-0.09, 2.22, 0.28, 0.05);
      at(-0.05, 2.09, 0.36, 0.05);
    }
    ctx.disc(X, Z, 0.12, 0, 3, false);
  }
  for (const [x, y] of [
    [452, 458],
    [455.5, 460.5],
    [450.5, 461.5],
    [522, 465.5],
    [525.5, 467.6],
    [520.6, 469],
    [583, 471],
    [586, 473.4],
    [180, 466.8],
    [183, 468.6],
  ]) {
    const p = w(x, y);
    b.cyl('#bdb9ae', p[0], 0, p[1], 0.34, 0.43, 0.38, low ? 14 : -14);
    near.push([FURN.KIND.stool, p[0], p[1], 0]);
    ctx.seat({ at: [p[0], 0, p[1]], h: Math.atan2(-p[0], -p[1]), height: 0.45, kind: 'bench', name: 'Round seat' });
    ctx.disc(p[0], p[1], 0.42, 0, 0.46, false);
    ctx.floor(
      Array.from({ length: 8 }, (_, i) => [p[0] + Math.cos(i * 0.785) * 0.4, p[1] + Math.sin(i * 0.785) * 0.4]),
      0.45,
    );
  }
  // the timber pavilion that a freshmore studio left on the lawn: nine ribs, all different
  {
    const [px, pz, pr] = PAV2,
      c = Math.cos(pr),
      s = Math.sin(pr),
      at = (a, y, d) => V(px + c * a + s * d, y, pz - s * a + c * d);
    let last = null;
    for (let i = 0; i < 11; i++) {
      const d = (i - 5) * 0.72,
        t = i / 10,
        hh = 2.5 + Math.sin(t * 3.1) * 1.1,
        wd = 1.75 + Math.sin(t * 2.3 + 0.6) * 0.75,
        lean = Math.sin(t * 5) * 0.45,
        P = Array.from({ length: 9 }, (_, k) => {
          const a = (k / 8) * Math.PI,
            e = 0.72;
          return at(-Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e * wd + lean * Math.sin(a), Math.abs(Math.sin(a)) ** e * hh, d);
        });
      for (let k = 0; k < 8; k++) b.bar(k % 2 ? '#c69a63' : '#b98a54', P[k], P[k + 1], 0.05, 4);
      if (last) for (const k of [1, 2, 3, 4, 5, 6, 7]) b.bar('#d3ab74', last[k], P[k], 0.026, 4);
      for (const k of [0, 8]) ctx.disc(P[k].x, P[k].z, 0.12, 0, 2, false);
      last = P;
    }
    fquad(
      [at(-1.4, 0, -3.9), at(1.4, 0, -3.9), at(1.4, 0, 3.9), at(-1.4, 0, 3.9)].map((v) => [v.x, v.z]),
      [
        [0, 0],
        [2.8, 0],
        [2.8, 7.8],
        [0, 7.8],
      ],
      '#9a7d5c',
      3,
    );
    for (const e of [-1.6, 1.4]) {
      const p = at(-0.95, 0, e);
      bench(p.x, p.z, pr + Math.PI / 2);
    }
    const q = at(0.2, 0, 0.2),
      g = at(0.5, 0, 1.5);
    tame(ctx).spot({
      id: 'ribpav',
      at: [q.x, 0, q.z],
      r: 2.4,
      text: 'Sit inside the timber pavilion',
      min: 10,
      act: async (api) => {
        const a = await api.ask(
          'Timber pavilion',
          'Eleven ribs, a hundred and something screws. One joint moves when you lean on it. What do you do?',
          [
            ['Tighten it with your fingers', 1],
            ['Lean on it again', 2],
            ['Count the ribs', 3],
          ],
        );
        api.sfx(a === 1 ? 'snap' : a === 2 ? 'drop' : 'tick');
        api.pass(10);
        api.fx({ sanity: a === 2 ? 4 : 6 });
        api.toast(
          a === 1
            ? 'It holds. Until the next person who also studies architecture.'
            : a === 2
              ? 'It creaks. So do you, after studio. You both stay up.'
              : 'Eleven. The drawing on the plate says ten. Somebody was proud of the extra one.',
          5,
        );
      },
    });
    ctx.person({
      at: [g.x, 0, g.z],
      h: pr - 1.2,
      look: 73,
      pose: 'phone',
      name: 'Amelia, ASD',
      hours: [10, 19.5],
      lines: [
        'We built this in one week. It was supposed to stay for one week. That was last year.',
        'Rib seven is mine. The crooked one, yes.',
        "Best place on the lawn when it is hot. Don't tell the CSD people.",
      ],
      wave: 'Mind your head!',
    });
  }
  const bin = (x, z, r = 0) => {
    b.box('#3b4144', x, 0.02, z, 0.42, 0.62, 0.42, r, 0, 0, 0)
      .box('#8f6b49', x, 0.1, z, 0.438, 0.5, 0.36, r, 0, 0, 0)
      .box('#8f6b49', x, 0.1, z, 0.36, 0.5, 0.438, r, 0, 0, 0)
      .box('#2a2f31', x, 0.66, z, 0.34, 0.2, 0.34, r, 0, 0, 0)
      .box('#3b4144', x, 0.858, z, 0.4, 0.04, 0.4, r, 0, 0, 0);
    if (low) b.box('#22282b', x + Math.sin(r) * 0.18, 0.7, z + Math.cos(r) * 0.18, 0.28, 0.12, 0.01, r);
    near.push([FURN.KIND.bin, x, z, r]);
    ctx.rbox(x, z, 0.46, 0.46, r, 0, 0.7);
    ctx.rbox(x, z, 0.46, 0.46, r, 0.88, 0.95);
    L.bins.push([x, z, r]);
  };
  L.bins = [];
  const BINS = [
    w(318, 471.5),
    w(416, 503),
    [w(545, 262)[0] - 3.6, w(545, 262)[1] - 1.6],
    w(604, 288),
    loc(HS[1], -D1[0] / 2 + 0.7, D1[1] / 2 - 0.8),
    w(120, 468),
  ];
  for (const p of [w(484, 474.8), w(556, 479.4), w(238, 470)]) bin(...p);
  for (const p of BINS) bin(...p);
  const bike = (x, z, r, col) => {
    const c = Math.cos(r),
      s = Math.sin(r),
      at = (o, y, f = 0) => V(x + c * o + s * f, y, z - s * o + c * f);
    for (const o of [-0.52, 0.52]) {
      const p = at(o, 0.34);
      b.add(new T.TorusGeometry(0.31, 0.022, 4, 16), '#1f2222', p.x, p.y, p.z, r);
      b.bar('#b9bcbb', at(o, 0.34, -0.05), at(o, 0.34, 0.05), 0.03, 5);
      for (let i = 0; i < 3; i++) {
        const a = i * 1.05,
          u = Math.cos(a) * 0.3,
          v = Math.sin(a) * 0.3;
        b.bar('#9a9d9c', at(o - u, 0.34 - v), at(o + u, 0.34 + v), 0.004, 3);
      }
    }
    const B = (p, q, t = 0.018) => b.bar(col, at(...p), at(...q), t, 5);
    B([-0.52, 0.34], [-0.12, 0.32]);
    B([-0.52, 0.34], [-0.2, 0.78]);
    B([-0.12, 0.32], [-0.22, 0.88]);
    B([-0.12, 0.32], [0.34, 0.76]);
    B([-0.2, 0.78], [0.34, 0.8]);
    B([0.52, 0.34], [0.33, 0.95]);
    b.bar('#26292a', at(0.33, 0.96, -0.25), at(0.33, 0.96, 0.25), 0.014, 5);
    const q = at(-0.23, 0.9);
    b.box('#26292a', q.x, q.y, q.z, 0.24, 0.05, 0.13, r);
  };
  const rack = (x, z, r, n, m) => {
      const c = Math.cos(r),
        s = Math.sin(r),
        cols = ['#b5432f', '#2f6f8a', '#e0b13e', '#3d3f42', '#5d8a5a', '#c9c9c4'];
      for (let i = 0; i < n; i++) {
        const o = (i - (n - 1) / 2) * 0.75,
          X = x + c * o,
          Z = z - s * o,
          u = V(s * 0.38, 0, c * 0.38),
          p = V(X, 0, Z);
        b.bar('#8b9091', p.clone().sub(u), p.clone().sub(u).setY(0.8), 0.024, 6);
        b.bar('#8b9091', p.clone().add(u), p.clone().add(u).setY(0.8), 0.024, 6);
        b.bar('#8b9091', p.clone().sub(u).setY(0.8), p.clone().add(u).setY(0.8), 0.024, 6);
        if (i < m) bike(X + c * 0.17, Z - s * 0.17, r + Math.PI / 2 + ((i % 3) - 1) * 0.05, cols[(i * 5) % 6]);
      }
      ctx.rbox(x, z, n * 0.75, 1.7, r, 0, 1.05);
    },
    RACK = [w(424, 325.5), 0.1];
  rack(...RACK[0], RACK[1], 8, 5);
  rack(...w(446, 477.6), 0.05, 6, 5);
  rack(122.3, -99.9, 0.78, 7, 4);
  for (const q of L.bollards ?? []) near.push([FURN.KIND.bollard, q[0], q[1], 0]);
  FURN.near(ctx, near, painted({ roughness: 0.6 }, 0.35));
  // signs: one picture for all of them
  const TXT = [
      ['Building 1', '←  Library · LT1'],
      ['Building 2', 'Canteen · Studios  →'],
      ['Building 3', 'Campus Centre  →'],
      ['Building 5', '←  Fab Lab'],
      ['Blocks 51 to 59', 'Hostel  ↑'],
      ['Sports Centre', 'Pool · Track  →'],
      ['Upper Changi MRT', '←  Downtown Line'],
      ['Eco pond', 'Timber houses  →'],
      ['PLAQUE'],
      ['Please do not feed bread', 'Fish pellets in the box'],
      ['59', 'Hostel'],
      ['57', 'Hostel · Lounge'],
    ],
    ch = 128,
    sm = canvas(1024, 1024, (g) =>
      TXT.forEach(([a, c], i) => {
        const x = (i % 2) * 512,
          y = (i >> 1) * ch;
        g.fillStyle = i === 8 ? '#5d4a33' : i === 9 ? '#e9e4d4' : i > 9 ? '#c9602d' : '#2f3436';
        g.fillRect(x, y, 512, ch);
        if (i === 8) {
          g.fillStyle = '#e6d3a4';
          g.font = '700 25px Archivo, Arial';
          g.fillText('TIMBER HOUSE', x + 24, y + 34);
          g.font = '500 17px Archivo, Arial';
          [
            'Brought here in pieces and put together again.',
            'Fir columns, brick infill, clay tiles.',
            'The frame carries the roof. The walls carry nothing.',
          ].forEach((t, k) => g.fillText(t, x + 24, y + 62 + k * 22));
          return;
        }
        g.fillStyle = i === 9 ? '#2f3436' : '#fff';
        g.font = `800 ${i > 9 ? 78 : i === 9 ? 34 : 46}px Archivo, Arial`;
        g.fillText(a, x + 22, y + (i > 9 ? 84 : 58));
        g.font = '600 27px Archivo, Arial';
        g.fillStyle = i === 9 ? '#5c6163' : i > 9 ? '#fff' : '#b7d64a';
        g.fillText(c, x + (i > 9 ? 170 : 24), y + (i > 9 ? 76 : 102));
      }),
    ),
    SP = [],
    SU = [],
    SN = [];
  const plate = (i, x, y, z, wd, h, r) => {
    const c = Math.cos(r),
      s = Math.sin(r),
      u0 = (i % 2) / 2,
      v1 = 1 - (i >> 1) * 0.125,
      q = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, k]) => [x + (c * a * wd) / 2, y + (k * h) / 2, z - (s * a * wd) / 2, u0 + (a + 1) / 4, v1 - ((1 - k) / 2) * 0.125]);
    for (const j of [0, 1, 2, 0, 2, 3]) {
      SP.push(...q[j].slice(0, 3));
      SU.push(q[j][3], q[j][4]);
      SN.push(s, 0, c);
    }
  };
  const post = (x, z, r, ids) => {
    const c = Math.cos(r),
      s = Math.sin(r);
    b.box('#3a3f41', x, 0, z, 0.14, 2.75, 0.1, r);
    b.box('#b7d64a', x, 2.75, z, 0.14, 0.06, 0.1, r);
    ids.forEach((id, i) => {
      const y = 2.5 - i * 0.36;
      b.box('#2f3436', x + c * 0.62, y - 0.155, z - s * 0.62, 1.28, 0.31, 0.05, r);
      for (const k of [1, -1])
        plate(id, x + c * 0.62 + s * 0.028 * k, y, z - s * 0.62 + c * 0.028 * k, 1.26, 0.3, r + (k > 0 ? 0 : Math.PI));
    });
    ctx.disc(x, z, 0.16, 0, 2.7, false);
  };
  const POSTS = [
    [...w(384, 471), 0.3, [0, 1, 2, 4, 6]],
    [...w(414, 345), 0.2, [3, 1, 4, 7]],
    [...loc(H2, -7.4, 7.6), 0.4, [7, 4, 5]],
    [...w(602, 299), -0.7, [5, 4, 7]],
    [...w(150, 474), 0.1, [6, 0, 1]],
  ];
  for (const p of POSTS) if (!inB(p[0], p[1], 0.3)) post(...p);
  const PLQ = loc(HS[1], 2.3, h1.zf + 1.35);
  b.box('#77736a', PLQ[0], 0, PLQ[1], 0.12, 0.95, 0.1, HS[1].r);
  b.box('#4c3d2b', PLQ[0], 0.95, PLQ[1], 1.0, 0.52, 0.05, HS[1].r);
  plate(8, PLQ[0] + Math.sin(HS[1].r) * 0.03, 1.21, PLQ[1] + Math.cos(HS[1].r) * 0.03, 0.96, 0.48, HS[1].r);
  ctx.disc(...PLQ, 0.3, 0, 1.4, false);
  const FEED = loc(HS[1], -D1[0] / 2 + 0.45, -1.2);
  b.rbox('#e9e4d4', FEED[0], 1.36, FEED[1], 0.94, 0.28, 0.05, 0.01, HS[1].r + Math.PI / 2);
  plate(9, ...((p) => [p[0], 1.5, p[1]])(loc(HS[1], -D1[0] / 2 + 0.49, -1.2)), 0.9, 0.24, HS[1].r + Math.PI / 2);
  {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(SP, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(SN, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(SU, 2));
    const m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({ map: sm, emissiveMap: sm, emissive: '#fff', emissiveIntensity: 0.18, roughness: 0.6 }),
    );
    ctx.scene.add(m);
  }

  // ---------------------------------------------------------------- meshes
  {
    const g = new T.BufferGeometry(),
      n = new Float32Array(F.p.length);
    for (let i = 1; i < n.length; i += 3) n[i] = 1;
    g.setAttribute('position', new T.Float32BufferAttribute(F.p, 3));
    g.setAttribute('normal', new T.BufferAttribute(n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(F.c, 3));
    g.setAttribute('pat', new T.Float32BufferAttribute(F.u, 2));
    g.setAttribute('kind', new T.Float32BufferAttribute(F.k, 1));
    const m = new T.Mesh(g, L.flatMat);
    m.receiveShadow = true;
    m.renderOrder = 1.5;
    ctx.scene.add(m);
  }
  // big things and small things apart, so that the camera only pays for the side it looks at
  {
    const mat = painted({ roughness: 0.78 }, 0.8),
      split = (b) => {
        if (b.soup) b.reindex();
        const parts = new Map(),
          v = b.vb,
          ib = b.ib;
        for (let i = 0; i < b.in; i += 3) {
          const o = ib[i] * 12,
            x = v[o],
            z = v[o + 2],
            k = z < -190 && x > 58 ? 'pond0' : z < -118 ? 'pond' : z < -55 && x > 0 ? 'lawn' : x < -30 ? 'west' : 'rest';
          let q = parts.get(k);
          if (!q) {
            parts.set(k, (q = [new Build(), new Int32Array(b.vn).fill(-1)]));
            q[0].wasNamed = b.wasNamed;
          }
          const [n, map] = q;
          n.room(3, 3);
          for (let j = 0; j < 3; j++) {
            const a = ib[i + j];
            if (map[a] < 0) {
              map[a] = n.vn;
              n.vb.set(v.subarray(a * 12, a * 12 + 12), n.vn * 12);
              n.vn++;
            }
            n.ib[n.in++] = map[a];
          }
        }
        return new Map([...parts].map(([k, q]) => [k, q[0]]));
      };
    const big = split(b),
      det = split(fine);
    for (const q of big.values()) ctx.scene.add(q.mesh(mat));
    L.big = big;
    const nearM = [...det.values()].map((q) => {
        const m = q.mesh(mat, false);
        ctx.scene.add(m);
        return m;
      }),
      far = low ? 34 : 95;
    ctx.update((dt, t, P) => {
      for (const m of nearM) {
        const s = m.geometry.boundingSphere;
        m.visible = Math.hypot(P.x - s.center.x, P.y, P.z - s.center.z) < far;
      }
    });
    ctx.land.parts = [[...big], [...det]].map((a) => a.map(([k, q]) => [k, q.in / 3]));
  }
  const gl = glass.mesh(
    new T.MeshStandardMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.3,
      envMapIntensity: 1.4,
      depthWrite: false,
    }),
    false,
  );
  ctx.scene.add(gl);
  for (const [x, y, z, r] of L.tubes ?? []) glow.box('#fff1d8', x, y - 0.03, z, 1.2, 0.03, 0.09, r);
  const gm = new T.MeshBasicMaterial({ vertexColors: true });
  const gw = new T.Mesh(glow.geo(), gm);
  ctx.scene.add(gw);
  (ctx.onNight ??= []).push((n) => {
    gm.color.setScalar(0.45 + n * 1.5);
  });

  Object.assign(L, { wet, water: wm, WATER });
  const A = {
    T,
    PLAN,
    W: WATER,
    veg,
    loc,
    rect,
    HS,
    h0,
    h1,
    h3,
    pav,
    D0,
    D1,
    BENCH,
    BINS,
    RACK,
    POSTS,
    PLQ,
    FEED,
    wet,
    free,
    water: wm,
    w,
    segD,
    POND,
    dry,
    ringD,
    TREES: trees,
  };
  peopleAndSpots(ctx, A);
  const fg = new Map(),
    pave = L.ROADS.filter((r) => r.w > 12).map((r) => [r.p, r.w > 20 ? 20.6 : 12.4]),
    grassAt = (x, z) =>
      !hard(x, z, 1.15) &&
      !pave.some(([p, d]) => segD(p, x, z) < d) &&
      !kept(x, z, 1) &&
      !(inside(POND, x, z) || ringD(POND, x, z) < 1.3) &&
      trackD(x, z) > TR.r1 + 4 &&
      !inside(inset(PLAN.POOL, -5), x, z) &&
      !HS.some((h, i) => i > 1 && inside(rect(h, h.s[0] + 2.6, h.s[1] + 2.6), x, z)) &&
      !L.mounds.some((m) => inside(m.poly, x, z) || ringD(m.poly, x, z) < 1);
  ctx.update((dt, t, P) => {
    if (P.x < 900) veg.step(P.x, P.y, P.z, grassAt);
  });
  veg.step(0, 0, 0, grassAt);
  ctx.land.mine = [ctx.land.grass, ctx.land.flat, ...(ctx.land.solidMeshes ?? []), ...ctx.scene.children.slice(n0)];
  ctx.land.dropped = dropped;
  ctx.land.count = veg.list.length;
  ctx.land.veg = veg.list;
}
