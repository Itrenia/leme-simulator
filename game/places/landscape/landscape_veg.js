// All plants of the campus in one BatchedMesh: one leaf atlas, one material, one draw call (plus one for the shadow). Every kind has a full and a cheap shape.
import { rnd, R, V, U, canvas, clamp } from '../../engine/kit.js';
import { TREES } from './landscape_tree.js';
export function createVeg(ctx, T) {
  const { low } = ctx,
    uGust = { value: 1 };
  // ---- atlas, 4 x 2 cells: 0 broad leaves, 1 bamboo, 2 long blade, 3 palm frond, 4 small leaves, 5 fern, 6 reeds, 7 solid
  const map = canvas(1024, 512, (g) => {
    const cell = (i, f) => {
      g.save();
      g.translate((i % 4) * 256, i > 3 ? 256 : 0);
      g.beginPath();
      g.rect(3, 3, 250, 250);
      g.clip();
      f();
      g.restore();
    };
    const leaf = (x, y, a, l, w, c) => {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(-l, 0);
        g.quadraticCurveTo(0, -w * 1.6, l, 0);
        g.quadraticCurveTo(0, w * 1.6, -l, 0);
        g.fill();
        g.strokeStyle = 'rgba(255,255,220,.16)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(-l, 0);
        g.lineTo(l, 0);
        g.stroke();
        g.restore();
      },
      green = (a, b, c = 42) => `hsl(${R(74, 100)},${R(c - 12, c + 8)}%,${R(a, b)}%)`;
    cell(0, () => {
      g.strokeStyle = '#5c4d38';
      g.lineWidth = 3;
      for (let i = 0; i < 7; i++) {
        g.beginPath();
        g.moveTo(128, 128);
        g.lineTo(128 + Math.cos(i * 0.9) * 90, 128 + Math.sin(i * 0.9) * 90);
        g.stroke();
      }
      for (let i = 0; i < 120; i++) {
        const a = rnd() * 6.28,
          r = Math.sqrt(rnd()) * 100;
        leaf(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, a + R(-0.9, 0.9), R(12, 19), R(4, 7), green(36, 72));
      }
    });
    cell(1, () => {
      for (let i = 0; i < 74; i++) {
        const x = R(24, 232),
          y = R(16, 190);
        leaf(x, y + 20, 1.57 + R(-0.55, 0.55), R(24, 40), R(3, 4.6), green(40, 74, 48));
      }
    });
    cell(2, () => {
      g.fillStyle = '#7f9f4a';
      g.beginPath();
      g.moveTo(128, 254);
      g.bezierCurveTo(20, 210, 40, 60, 128, 4);
      g.bezierCurveTo(216, 60, 236, 210, 128, 254);
      g.fill();
      g.strokeStyle = 'rgba(40,70,20,.35)';
      g.lineWidth = 2.5;
      for (let y = 20; y < 250; y += 9)
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(128, y);
          g.lineTo(128 + s * 100, y - 26);
          g.stroke();
        }
      g.strokeStyle = '#c9d88a';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(128, 254);
      g.lineTo(128, 6);
      g.stroke();
    });
    cell(3, () => {
      for (let y = 6; y < 250; y += 6.5) {
        const t = y / 250,
          l = 118 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.8)) ** 0.7;
        for (const s of [-1, 1]) {
          g.fillStyle = green(40, 62, 40);
          g.beginPath();
          g.moveTo(128, y);
          g.lineTo(128 + s * l, y - 30 + (1 - t) * -4);
          g.lineTo(128, y + 6);
          g.fill();
        }
      }
      g.strokeStyle = '#a9ab62';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(128, 254);
      g.lineTo(128, 4);
      g.stroke();
    });
    cell(4, () => {
      for (let i = 0; i < 330; i++) {
        const a = rnd() * 6.28,
          r = Math.sqrt(rnd()) * 112;
        leaf(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rnd() * 6.3, R(6, 11), R(2.6, 4.6), green(34, 72, 40));
      }
    });
    cell(5, () => {
      for (let y = 10; y < 250; y += 9) {
        const l = 100 * Math.sin(Math.PI * (0.1 + (0.85 * y) / 250));
        for (const s of [-1, 1]) {
          g.fillStyle = green(42, 64, 46);
          g.beginPath();
          g.ellipse(128 + (s * l) / 2, y - l * 0.1, l / 2, 4.6, s * -0.22, 0, 6.3);
          g.fill();
        }
      }
      g.fillStyle = '#6c7a3a';
      g.fillRect(126, 4, 4, 250);
    });
    cell(6, () => {
      for (let i = 0; i < 46; i++) {
        const x = R(40, 216),
          h = R(110, 245),
          k = R(-34, 34);
        g.strokeStyle = green(38, 66, 38);
        g.lineWidth = R(3, 6);
        g.beginPath();
        g.moveTo(x, 254);
        g.quadraticCurveTo(x, 254 - h * 0.6, x + k, 254 - h);
        g.stroke();
      }
    });
    cell(7, () => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `rgba(0,0,0,${rnd() * 0.12})`;
        g.fillRect(rnd() * 256, rnd() * 256, 3, R(6, 26));
      }
      for (let i = 0; i < 90; i++) {
        let x = rnd() * 256,
          y = rnd() * 256;
        g.strokeStyle = `rgba(20,12,6,${0.12 + rnd() * 0.2})`;
        g.lineWidth = R(1, 2.6);
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 5; k++) g.lineTo((x += R(-5, 5)), (y += R(8, 20)));
        g.stroke();
      }
    });
  });
  const mat = new T.MeshStandardMaterial({
    map,
    alphaTest: 0.4,
    side: T.DoubleSide,
    roughness: 0.78,
    vertexColors: true,
    envMapIntensity: 0.55,
  });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: U.time, uGust, uDayV: U.day });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uGust;').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
#ifdef USE_BATCHING
float wq=batchingMatrix[3].x*.31+batchingMatrix[3].z*.47+position.x*.8+position.z*.7;
#else
float wq=position.x;
#endif
float wl=(uv.x>.75&&uv.y<.5)?0.:min(1.,position.y*.9);transformed+=vec3(sin(uTime*1.3+wq),sin(uTime*1.9+wq*1.4)*.35,cos(uTime*1.05+wq))*.055*wl*uGust;`,
    );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uDayV;')
      .replace(
        '#include <map_fragment>',
        `vec4 tx=texture2D(map,vMapUv); tx.rgb/=max(tx.a,.02); vec2 lq=vMapUv*vec2(1024.,512.); float lod=max(0.,.5*log2(max(dot(dFdx(lq),dFdx(lq)),dot(dFdy(lq),dFdy(lq))))); tx.a*=1.+lod*.28; diffuseColor*=tx;`,
      )
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.,.55)*.16*uDayV;',
      );
  };
  mat.customProgramCacheKey = () => 'leme-veg';

  // ---- shapes
  const uvOf = (c, u, v) => [((c % 4) + 0.012 + u * 0.976) / 4, (c > 3 ? 0 : 0.5) + (0.012 + v * 0.976) / 2],
    C = new T.Color();
  class G {
    constructor() {
      this.p = [];
      this.n = [];
      this.u = [];
      this.c = [];
      this.i = [];
    }
    v(p, n, u, c) {
      this.p.push(p.x, p.y, p.z);
      this.n.push(n.x, n.y, n.z);
      this.u.push(...u);
      this.c.push(c.r, c.g, c.b);
      return this.p.length / 3 - 1;
    }
    card(at, a, b, cell, col, n) {
      C.set(col);
      const k = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([s, t]) => this.v(at.clone().addScaledVector(a, s).addScaledVector(b, t), n, uvOf(cell, s / 2 + 0.5, t / 2 + 0.5), C));
      this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
    }
    /** A leaf along points, its width going sideways; bright on top. */
    strip(pts, side, wd, cell, col, taper = 1) {
      C.set(col);
      let q = null;
      pts.forEach((p, i) => {
        const t = i / (pts.length - 1),
          h = wd * (taper + (1 - taper) * (1 - t)),
          n = V(p.x * 0.3, 1.2, p.z * 0.3).normalize(),
          a = this.v(p.clone().addScaledVector(side, -h), n, uvOf(cell, 0, t), C),
          b = this.v(p.clone().addScaledVector(side, h), n, uvOf(cell, 1, t), C);
        if (q) this.i.push(q[0], q[1], b, q[0], b, a);
        q = [a, b];
      });
    }
    tube(a, b, r, r2, seg, col) {
      C.set(col);
      const d = b.clone().sub(a).normalize(),
        s = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0),
        x = s.cross(d).normalize(),
        y = d.clone().cross(x),
        k = this.p.length / 3;
      for (let i = 0; i <= seg; i++) {
        const t = (i / seg) * 6.2832,
          n = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y, Math.sin(t));
        this.v(a.clone().addScaledVector(n, r), n, uvOf(7, i / seg, 0), C);
        this.v(b.clone().addScaledVector(n, r2), n, uvOf(7, i / seg, 1), C);
        if (i) {
          const j = k + i * 2;
          this.i.push(j - 2, j, j - 1, j - 1, j, j + 1);
        }
      }
    }
    disc(p, r, seg, col, tilt = 0) {
      C.set(col);
      const n = V(tilt, 1, tilt * 0.6).normalize(),
        k = this.v(p.clone().setY(p.y - r * 0.12), n, uvOf(7, 0.5, 0.5), C);
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * 6.2832;
        this.v(
          V(p.x + Math.cos(a) * r, p.y - Math.cos(a) * r * tilt, p.z + Math.sin(a) * r),
          n,
          uvOf(7, 0.5 + Math.cos(a) * 0.4, 0.5 + Math.sin(a) * 0.4),
          C,
        );
        if (i) this.i.push(k, k + i + 1, k + i);
      }
    }
    crown(blobs, n, size, cell, tint, flat = 0) {
      if (thin < 1) {
        n = Math.max(1, Math.round(n * thin));
        size *= 1.5;
      }
      const mid = blobs.reduce((s, q) => s.add(q.p), V(0, 0, 0)).divideScalar(blobs.length),
        base = new T.Color(tint);
      for (const q of blobs)
        for (let i = 0; i < n; i++) {
          const d = V(R(-1, 1), R(-0.7, 1), R(-1, 1)).normalize(),
            at = q.p.clone().add(
              d
                .clone()
                .multiply(V(q.r, q.r * q.f, q.r))
                .multiplyScalar(R(0.6, 1)),
            ),
            nr = at
              .clone()
              .sub(mid)
              .setY((at.y - mid.y) * 2 + 1.2)
              .normalize(),
            a = V(R(-1, 1), R(-0.5, 0.5) * (1 - flat), R(-1, 1)).normalize(),
            b = d
              .clone()
              .lerp(V(0, 1, 0), 0.5)
              .cross(a)
              .normalize();
          if (flat) b.y *= 1 - flat;
          b.normalize();
          const s = size * R(0.75, 1.25),
            k = R(0.78, 1.14) * (0.55 + 0.52 * clamp((d.y + 0.7) / 1.7, 0, 1));
          this.card(at, a.multiplyScalar(s), cell === 1 ? V(0, s, 0) : b.multiplyScalar(s), cell, base.clone().multiplyScalar(k), nr);
        }
    }
    geo() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
      g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      g.setIndex(this.i);
      return g;
    }
  }
  let thin = 1;
  const pair = (f) => [f(true), f(false)],
    trio = (f) => {
      const a = pair(f);
      thin = 0.36;
      a.push(f(false));
      thin = 1;
      return a;
    },
    q = low ? 0.72 : 1;
  // each: [full, cheap], cr = crown radius, near = where the cheap one takes over, max = where it disappears
  const KINDS = {
    rain: {
      cr: 7.5,
      near: 32,
      max: 900,
      tr: 0.45,
      g: trio((hi) => {
        if (hi && !low) {
          const g = new G();
          TREES.rain(g, uvOf);
          return g;
        }
        const g = new G(),
          bl = [],
          bark = '#6b5b4b';
        g.tube(V(0, -0.1, 0), V(0.2, 3.2, 0), 0.46, 0.33, hi ? 9 : 5, bark);
        for (let i = 0; i < 8; i++) {
          const a = i * 0.785 + R(-0.2, 0.2),
            r = R(4.2, 6.2),
            m = V(Math.cos(a) * r * 0.42, R(4.9, 5.7), Math.sin(a) * r * 0.42),
            e = V(Math.cos(a) * r, R(6.9, 7.9), Math.sin(a) * r);
          if (hi) {
            g.tube(V(0.2, 3.1, 0), m, 0.22, 0.13, 6, bark);
            g.tube(m, e, 0.13, 0.04, 5, bark);
          } else if (i % 2) g.tube(V(0.2, 3, 0), e, 0.2, 0.06, 3, bark);
          bl.push({ p: e, r: 2.6, f: 0.36 });
        }
        bl.push({ p: V(0, 8.5, 0), r: 3.4, f: 0.34 });
        g.crown(bl, hi ? Math.round(68 * q) : 11, hi ? 0.7 : 1.8, 0, '#a4b866');
        return g;
      }),
    },
    round: {
      cr: 3.6,
      near: 28,
      max: 700,
      tr: 0.26,
      g: trio((hi) => {
        if (hi && !low) {
          const g = new G();
          TREES.round(g, uvOf);
          return g;
        }
        const g = new G(),
          bl = [],
          bark = '#7b6a58';
        g.tube(V(0, -0.1, 0), V(-0.1, 3.4, 0.1), 0.26, 0.18, hi ? 8 : 4, bark);
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05,
            e = V(Math.cos(a) * 1.9, R(4.6, 7.6), Math.sin(a) * 1.9);
          if (hi) g.tube(V(-0.1, 3.2, 0.1), e, 0.11, 0.04, 5, bark);
          else if (i % 2) g.tube(V(-0.1, 3.1, 0.1), e, 0.14, 0.05, 3, bark);
          bl.push({ p: e, r: 1.75, f: 0.85 });
        }
        bl.push({ p: V(0, 8, 0), r: 1.8, f: 0.8 });
        g.crown(bl, hi ? Math.round(62 * q) : 10, hi ? 0.58 : 1.35, 0, '#93ad58');
        return g;
      }),
    },
    tier: {
      cr: 2.6,
      near: 38,
      max: 420,
      tr: 0.13,
      g: trio((hi) => {
        if (hi && !low) {
          const g = new G();
          TREES.tier(g, uvOf);
          return g;
        }
        const g = new G(),
          bl = [],
          bark = '#8a7a69';
        g.tube(V(0, -0.1, 0), V(0.05, 7.4, 0), 0.13, 0.035, hi ? 7 : 3, bark);
        const tiers = [
          [2.5, 2.3],
          [3.7, 2.2],
          [4.8, 1.8],
          [5.9, 1.35],
          [6.9, 0.8],
        ];
        for (const [y, r] of tiers)
          for (let i = 0; i < 5; i++) {
            const a = i * 1.257 + y,
              e = V(Math.cos(a) * r, y + 0.3, Math.sin(a) * r);
            if (hi) g.tube(V(0, y - 0.15, 0), e, 0.035, 0.012, 3, bark);
            bl.push({ p: e.clone().multiply(V(0.72, 1, 0.72)), r: r * 0.42, f: 0.16 });
          }
        g.crown(bl, hi ? Math.round(13 * q) : 3, hi ? 0.42 : 0.8, 4, '#a3bd62', 0.7);
        return g;
      }),
    },
    palm: {
      cr: 3,
      near: 70,
      max: 700,
      tr: 0.17,
      g: pair((hi) => {
        const g = new G();
        let a = V(0, -0.1, 0);
        const n = hi ? 5 : 2;
        for (let i = 1; i <= n; i++) {
          const t = i / n,
            b = V(Math.sin(t * 1.4) * 0.35, t * 8.2, 0);
          g.tube(a, b, 0.2 - 0.06 * (t - 1 / n), 0.2 - 0.06 * t, hi ? 8 : 4, i % 2 ? '#a79d8c' : '#9b9180');
          a = b;
        }
        g.tube(a, a.clone().add(V(0, 1.1, 0)), 0.15, 0.07, hi ? 7 : 4, '#8aa35c');
        const top = a.clone().add(V(0, 1, 0)),
          N = hi ? 15 : 8;
        for (let i = 0; i < N; i++) {
          const t = i * 2.4,
            up = R(0.3, 1.5),
            d = V(Math.cos(t), 0, Math.sin(t)),
            s = V(-d.z, 0, d.x),
            l = R(2.5, 3.2),
            pt = (k) =>
              top
                .clone()
                .addScaledVector(d, l * k)
                .add(V(0, up * k * 1.6 - k * k * (2.3 + (i % 3) * 0.5), 0));
          g.strip((hi ? [0.03, 0.3, 0.55, 0.8, 1] : [0.03, 0.5, 1]).map(pt), s, 0.62, 3, i % 4 ? '#86a052' : '#6f8842');
        }
        return g;
      }),
    },
    bamboo: {
      cr: 1.8,
      near: 36,
      max: 350,
      tr: 0.7,
      g: pair((hi) => {
        const g = new G(),
          bl = [],
          N = hi ? 15 : 6;
        for (let i = 0; i < N; i++) {
          const a = i * 2.4,
            r = 0.12 + Math.sqrt(i / N) * 0.65,
            h = R(4.6, 7),
            f = V(Math.cos(a) * r, 0, Math.sin(a) * r),
            m = f
              .clone()
              .multiplyScalar(1.6)
              .setY(h * 0.6),
            e = f.clone().multiplyScalar(3.1).setY(h);
          g.tube(f, m, 0.035, 0.03, hi ? 5 : 3, i % 3 ? '#8f9c4c' : '#b3a857');
          g.tube(m, e, 0.03, 0.01, 3, '#93a04f');
          bl.push({ p: e.clone().add(V(0, -0.4, 0)), r: 0.75, f: 0.9 }, { p: m.clone().lerp(e, 0.35), r: 0.6, f: 1 });
        }
        g.crown(bl, hi ? Math.round(9 * q) : 5, hi ? 0.5 : 0.8, 1, '#b1c268');
        return g;
      }),
    },
    shrub: {
      cr: 0.8,
      near: 19,
      max: 130,
      g: pair((hi) => {
        const g = new G();
        g.crown(
          [
            { p: V(0, 0.36, 0), r: 0.6, f: 0.7 },
            { p: V(0.32, 0.26, 0.25), r: 0.42, f: 0.75 },
            ...(hi ? [{ p: V(-0.3, 0.24, 0.18), r: 0.42, f: 0.75 }] : []),
          ],
          hi ? Math.round(22 * q) : 4,
          hi ? 0.2 : 0.55,
          4,
          '#9ab45c',
        );
        return g;
      }),
    },
    flower: {
      cr: 0.8,
      near: 19,
      max: 130,
      g: pair((hi) => {
        const g = new G();
        g.crown([{ p: V(0, 0.4, 0), r: 0.66, f: 0.75 }], hi ? Math.round(52 * q) : 6, hi ? 0.2 : 0.52, 4, '#93a95a');
        for (let i = 0; i < (hi ? 16 : 5); i++) {
          const a = i * 2.4,
            r = Math.sqrt(i / 16) * 0.62;
          g.disc(
            V(Math.cos(a) * r, 0.78 + R(-0.06, 0.12) - r * 0.35, Math.sin(a) * r),
            hi ? 0.06 : 0.1,
            5,
            i % 3 ? '#e0568c' : '#f0a4c0',
            0.3,
          );
        }
        return g;
      }),
    },
    heliconia: {
      cr: 0.9,
      near: 22,
      max: 140,
      g: pair((hi) => {
        const g = new G(),
          N = hi ? 13 : 6;
        for (let i = 0; i < N; i++) {
          const a = i * 2.4,
            d = V(Math.cos(a), 0, Math.sin(a)),
            s = V(-d.z, 0, d.x),
            h = R(1, 1.9),
            o = d.clone().multiplyScalar(0.12 + (i / N) * 0.25),
            k = R(0.35, 0.75);
          if (hi)
            g.tube(
              o,
              o
                .clone()
                .addScaledVector(d, 0.1)
                .setY(h * 0.5),
              0.018,
              0.012,
              3,
              '#8a9a4d',
            );
          g.strip(
            (hi ? [0, 0.5, 1] : [0, 1]).map((t) =>
              o
                .clone()
                .addScaledVector(d, 0.1 + k * t * (0.6 + t * 0.5))
                .setY(h * 0.45 + h * 0.62 * Math.sin(Math.min(1, t * 0.95) * 1.7)),
            ),
            s,
            0.17,
            2,
            i % 3 ? '#a9c06a' : '#8ba552',
          );
        }
        if (hi)
          for (let i = 0; i < 3; i++) {
            const a = i * 2.1 + 0.5;
            let p = V(Math.cos(a) * 0.3, 1.05 + i * 0.16, Math.sin(a) * 0.3);
            g.tube(V(p.x * 0.6, 0, p.z * 0.6), p, 0.012, 0.012, 3, '#7e8f43');
            for (let j = 0; j < 4; j++) {
              const e = p.clone().add(V((j % 2 ? 1 : -1) * 0.12, 0.05, 0.03));
              g.tube(p, e, 0.032, 0.004, 4, j % 2 ? '#e2542c' : '#f08a2e');
              p = p.clone().add(V(0, -0.085, 0.012));
            }
          }
        return g;
      }),
    },
    fern: {
      cr: 0.7,
      near: 19,
      max: 90,
      g: pair((hi) => {
        const g = new G(),
          N = hi ? 11 : 5;
        for (let i = 0; i < N; i++) {
          const a = i * 2.4,
            d = V(Math.cos(a), 0, Math.sin(a)),
            s = V(-d.z, 0, d.x),
            l = R(0.5, 0.85),
            h = R(0.45, 0.8);
          g.strip(
            (hi ? [0, 0.4, 0.75, 1] : [0, 0.5, 1]).map((t) =>
              d
                .clone()
                .multiplyScalar(l * t)
                .setY(h * Math.sin(t * 2.3)),
            ),
            s,
            0.17,
            5,
            i % 2 ? '#a5c268' : '#86a552',
          );
        }
        return g;
      }),
    },
    hedge: {
      cr: 0.9,
      near: 20,
      max: 170,
      g: pair((hi) => {
        const g = new G(),
          bl = [];
        for (let i = -1; i <= 1; i++) bl.push({ p: V(i * 0.42, 0.46, 0), r: 0.42, f: 1 });
        g.crown(bl, hi ? Math.round(24 * q) : 4, hi ? 0.18 : 0.42, 4, '#86a04e');
        return g;
      }),
    },
    reed: {
      cr: 0.8,
      near: 34,
      max: 200,
      g: pair((hi) => {
        const g = new G(),
          N = hi ? 9 : 4;
        for (let i = 0; i < N; i++) {
          const a = i * 2.4,
            r = 0.08 + 0.4 * Math.sqrt(i / N),
            h = R(0.6, 0.95);
          g.card(
            V(Math.cos(a) * r, h, Math.sin(a) * r),
            V(Math.cos(a + 1.3) * 0.36, 0, Math.sin(a + 1.3) * 0.36),
            V(Math.cos(a) * 0.08, h, Math.sin(a) * 0.08),
            6,
            i % 2 ? '#a9b468' : '#8fa352',
            V(Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4).normalize(),
          );
        }
        if (hi)
          for (let i = 0; i < 3; i++) {
            const p = V(R(-0.3, 0.3), 0, R(-0.3, 0.3)),
              t = p.clone().setY(R(1.5, 1.9));
            g.tube(p, t, 0.01, 0.008, 3, '#97a05a');
            g.tube(t.clone().add(V(0, -0.2, 0)), t, 0.03, 0.03, 5, '#6d4428');
          }
        return g;
      }),
    },
    lotus: {
      cr: 1.3,
      near: 36,
      max: 170,
      g: pair((hi) => {
        const g = new G(),
          N = hi ? 11 : 6;
        for (let i = 0; i < N; i++) {
          const a = i * 2.4,
            r = 1.15 * Math.sqrt((i + 0.3) / N),
            y = i % 3 ? R(0.02, 0.05) : R(0.25, 0.6),
            p = V(Math.cos(a) * r, y, Math.sin(a) * r);
          g.disc(p, R(0.24, 0.4), hi ? 9 : 6, i % 2 ? '#6f9a55' : '#86a95c', i % 3 ? 0.02 : 0.18);
          if (hi && y > 0.1) g.tube(V(p.x, -0.1, p.z), p, 0.012, 0.012, 3, '#7c9350');
        }
        for (let i = 0; i < (hi ? 2 : 1); i++) {
          const p = V(R(-0.7, 0.7), R(0.5, 0.75), R(-0.7, 0.7));
          g.tube(V(p.x, -0.1, p.z), p, 0.012, 0.012, 3, '#7c9350');
          for (let j = 0; j < (hi ? 8 : 3); j++) {
            const t = j * 0.785,
              k = j % 2 ? 0.13 : 0.09;
            g.tube(p, p.clone().add(V(Math.cos(t) * k, 0.17 - k * 0.5, Math.sin(t) * k)), 0.045, 0.006, 3, j % 2 ? '#f3bfd0' : '#e88fb0');
          }
        }
        return g;
      }),
    },
    grass: {
      cr: 1.6,
      near: 99,
      max: 30,
      g: (() => {
        const g = new G(),
          base = new T.Color();
        for (let i = 0; i < (low ? 40 : 110); i++) {
          const x = R(-1.05, 1.05),
            z = R(-1.05, 1.05),
            a = rnd() * 6.3,
            h = R(0.03, 0.1),
            w = 0.012,
            n = V(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3).normalize();
          base.setHSL(R(0.19, 0.24), R(0.34, 0.46), R(0.1, 0.19));
          const k = g.v(V(x - Math.cos(a) * w, -0.02, z - Math.sin(a) * w), n, uvOf(7, 0.5, 0.5), base);
          g.v(V(x + Math.cos(a) * w, -0.02, z + Math.sin(a) * w), n, uvOf(7, 0.5, 0.5), base);
          g.v(V(x + R(-0.06, 0.06), h, z + R(-0.06, 0.06)), n, uvOf(7, 0.5, 0.5), base);
          g.i.push(k, k + 1, k + 2);
        }
        return [g, g];
      })(),
    },
  };

  // ---- the batch
  const list = [],
    M = new T.Matrix4(),
    Q = new T.Quaternion(),
    E = new T.Euler(),
    tint = new T.Color();
  let bm = null,
    b2 = null,
    bmOf = () => bm,
    lastX = 1e9,
    lastZ = 1e9,
    lastY = 1e9;
  const N = low ? 9 : 19,
    STEP = 2,
    cells = new Map(),
    slots = [];
  return {
    KINDS,
    mat,
    uGust,
    list,
    add(kind, x, y, z, s = 1, ry = rnd() * 6.283, sy = s * R(0.9, 1.12)) {
      list.push({ kind, x, y, z, s, ry, sy, c: R(0.86, 1.1), h: R(-0.05, 0.05) });
    },
    build(scene) {
      let vc = 0,
        ic = 0;
      for (const k of Object.values(KINDS)) {
        k.geo = k.g.map((g) => g.geo());
        for (const g of new Set(k.geo)) {
          vc += g.attributes.position.count;
          ic += g.index.count;
        }
      }
      const mk = (sh) => {
        const q = new T.BatchedMesh(list.length + N * N, vc, ic, mat);
        q.sortObjects = false;
        q.castShadow = sh;
        q.receiveShadow = true;
        q.frustumCulled = false;
        q.userData.live = true;
        /* gfx.js must not sort its index: all kinds share one */ scene.add(q);
        return q;
      };
      bm = mk(true);
      b2 = bm;
      if (low) b2 = mk(false); // on phones the small plants throw no shadow
      bmOf = (k) => (k.tr ? bm : b2);
      for (const k of Object.values(KINDS)) {
        const m = new Map();
        k.id = k.geo.map((g) => {
          if (!m.has(g)) m.set(g, bmOf(k).addGeometry(g));
          return m.get(g);
        });
      }
      for (const o of list) {
        const k = KINDS[o.kind];
        o.k = k;
        o.bm = bmOf(k);
        o.id = o.bm.addInstance(k.id[1]);
        o.lod = 1;
        o.on = true;
        M.compose(V(o.x, o.y, o.z), Q.setFromEuler(E.set(0, o.ry, 0)), V(o.s, o.sy, o.s));
        o.bm.setMatrixAt(o.id, M);
        o.bm.setColorAt(o.id, tint.setRGB(o.c * (1 + o.h), o.c, o.c * (1 - o.h)));
      }
      for (let i = 0; i < N * N; i++) {
        const id = b2.addInstance(KINDS.grass.id[0]);
        b2.setMatrixAt(id, M.makeScale(0, 0, 0));
        b2.setColorAt(id, tint.set('#ffffff'));
        b2.setVisibleAt(id, false);
        slots.push({ id, key: '' });
      }
      return bm;
    },
    step(x, y, z, isGrass) {
      if (Math.hypot(x - lastX, z - lastZ, y - lastY) < 1.2) return;
      lastX = x;
      lastZ = z;
      lastY = y;
      const f = low ? 0.45 : 1;
      for (const o of list) {
        const d = Math.hypot(o.x - x, o.z - z, y),
          on = d < o.k.max * f,
          l = d < o.k.near * f ? 0 : d > (low ? 75 : 130) && o.k.id[2] !== undefined ? 2 : 1;
        if (on !== o.on) o.bm.setVisibleAt(o.id, (o.on = on));
        if (on && l !== o.lod) o.bm.setGeometryIdAt(o.id, o.k.id[(o.lod = l)]);
      }
      const ci = Math.round(x / STEP),
        cj = Math.round(z / STEP),
        h = N >> 1;
      for (let i = ci - h; i <= ci + h; i++)
        for (let j = cj - h; j <= cj + h; j++) {
          const s = slots[(((i % N) + N) % N) * N + (((j % N) + N) % N)],
            key = i + ',' + j;
          if (s.key === key) continue;
          s.key = key;
          let g = cells.get(key);
          if (g === undefined) cells.set(key, (g = isGrass(i * STEP, j * STEP)));
          b2.setVisibleAt(s.id, g && y < 8);
          if (g) {
            M.compose(
              V(i * STEP, 0, j * STEP),
              Q.setFromEuler(E.set(0, ((i * 7 + j * 3) % 4) * 1.5708, 0)),
              V(1, 0.7 + ((((i * 13 + j * 7) % 5) + 5) % 5) * 0.16, 1),
            );
            b2.setMatrixAt(s.id, M);
          }
        }
    },
  };
}
