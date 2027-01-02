// The club street in the hall, 9.30 am to 7 pm: build a kite and fly it, pot plants, a robot arm with levers, a badge press,
// calligraphy with water, and juggling. Everything on the tables belongs to the hands.
import * as T from '../../engine/three.module.min.js';
import { Build, painted } from '../../engine/kit.js';
import { closeup, gain, once, today, around, say, clamp, pick } from './centre_close.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  PI = Math.PI,
  game = () => globalThis.__leme;
export const CLUBS = [
  [5.4, 9.7, 0, 'KITE CLUB', '#33506e', '#e6b04a'],
  [7.7, 9.7, 0, 'ROOFTOP GROWERS', '#4e7a35', '#f3f0e6'],
  [10, 9.7, 0, 'ROBOTICS', '#2c3134', '#f0953f'],
  [4.5, 13.5, PI, 'BADGE CLUB', '#c8305f', '#fff3e0'],
  [6.8, 13.5, PI, 'INK & WATER', '#efe9db', '#23282a'],
  [9.1, 13.5, PI, 'CIRCUS CLUB', '#d97b35', '#fff3e0'],
];

export function clubs(ctx, { G, stall, banner, snd, mat, shiny, RY }) {
  const low = ctx.low,
    metal = painted({ roughness: 0.3, metalness: 0.7 }, 0.02),
    F = CLUBS.map(([x, z, r]) => ({
      r,
      at: (a, d) => [x + Math.cos(r) * a + Math.sin(r) * d, z - Math.sin(r) * a + Math.cos(r) * d],
      v: (a, y, d) => {
        const q = [x + Math.cos(r) * a + Math.sin(r) * d, z - Math.sin(r) * a + Math.cos(r) * d];
        return V(q[0], y, q[1]);
      },
    })),
    TOP = 0.762,
    api0 = () => game()?.api,
    solids = [],
    own = [];
  const open = (h) => h % 24 >= 9.5 && h % 24 < 19,
    put = (m, f, a, y, d, r = 0) => {
      const q = f.at(a, d);
      m.position.set(q[0], y, q[1]);
      m.rotation.y = f.r + r;
      G.add(m);
      return m;
    },
    thing = (o) => {
      const t = ctx.thing({ when: open, back: 240, ...o });
      own.push(t);
      return t;
    };
  // ---- tables under cloth, frames, banners
  CLUBS.forEach(([x, z, r, name, c, fg], i) => {
    const b = new Build();
    b.cloth(c, 0, 0.75, 0, 1.78, 0.72, { drop: 0.7, folds: 9, amp: 0.016 });
    b.surface('plastic').rbox('#f2efe6', 0, 0.745, 0, 1.79, 0.016, 0.73, 0.006).surface();
    for (const s of [-1, 1]) {
      b.surface('metal')
        .cyl('#c9cdca', s * 0.98, 0, -0.52, 0.017, 2.4, 0.017, 12)
        .lathe(
          '#c9cdca',
          [
            [0.17, 0],
            [0.17, 0.008],
            [0.03, 0.022],
            [0.02, 0.05],
          ],
          s * 0.98,
          0,
          -0.52,
        )
        .surface();
    }
    b.surface('metal')
      .bar('#c9cdca', [-0.98, 2.4, -0.52], [0.98, 2.4, -0.52], 0.014, 12)
      .bar('#c9cdca', [-0.98, 1.78, -0.52], [0.98, 1.78, -0.52], 0.01, 12)
      .surface();
    b.curtain(c, 0, 2.39, -0.52, 1.92, 0.6, { folds: 2, amp: 0.006 });
    b.surface('plastic')
      .rbox('#33383b', 0.62, 0.42, -1.02, 0.42, 0.035, 0.42, 0.014)
      .rbox('#33383b', 0.62, 0.5, -1.21, 0.42, 0.34, 0.03, 0.012);
    for (const s of [-1, 1])
      for (const q of [-1, 1]) b.bar('#aeb4b2', [0.62 + s * 0.18, 0.42, -1.02 + q * 0.17], [0.62 + s * 0.2, 0, -1.02 + q * 0.2], 0.009, 8);
    b.surface();
    stall.copy(b, x, 0, z, r);
    solids.push(ctx.rbox(x, z, 1.8, 0.74, r, 0, TOP, false));
    banner(name, F[i], c, fg);
  });

  // ================================================================ KITE: two spars, a sail, a tail on the board, then up to the roof
  {
    const f = F[0],
      jig = new Build();
    jig.rbox('#c9a26a', 0, 0, 0, 0.72, 0.012, 0.6, 0.005);
    for (const [a, b2] of [
      [
        [0, -0.27],
        [0, 0.27],
      ],
      [
        [-0.24, -0.07],
        [0.24, -0.07],
      ],
      [
        [0, -0.27],
        [0.24, -0.07],
      ],
      [
        [0.24, -0.07],
        [0, 0.27],
      ],
      [
        [0, 0.27],
        [-0.24, -0.07],
      ],
      [
        [-0.24, -0.07],
        [0, -0.27],
      ],
    ])
      jig.bar('#7a5a34', [a[0], 0.0125, a[1]], [b2[0], 0.0125, b2[1]], 0.0016, 4);
    put(jig.mesh(mat), f, 0.38, TOP, 0.02);
    const COL = [
        ['#e4532d', '#f2c24b'],
        ['#2f78b4', '#f4f1ea'],
        ['#7fae3a', '#c8305f'],
      ],
      sail = (c1, c2, k = 1) => {
        const b = new Build();
        b.surface('fabric');
        const P = [
            [0, 0.27],
            [0.24, 0.07],
            [0, -0.27],
            [-0.24, 0.07],
          ].map((p) => [p[0] * k, p[1] * k]),
          q = (a, b2, c, col) => {
            const n = low ? 4 : 12;
            b.sheet(
              col,
              new T.Matrix4(),
              n,
              n,
              (u, v, o) => {
                const x = a[0] + (b2[0] - a[0]) * u + (c[0] - a[0]) * v * (1 - u),
                  z = a[1] + (b2[1] - a[1]) * u + (c[1] - a[1]) * v * (1 - u);
                o.set(x, 0.0025 + 0.02 * k * Math.max(0, 1 - Math.hypot(x, z) / (0.25 * k)) * 0.5, -z);
              },
              { both: true },
            );
          };
        q([0, 0.07 * k], P[0], P[1], c1);
        q([0, 0.07 * k], P[1], P[2], c2);
        q([0, 0.07 * k], P[2], P[3], c1);
        q([0, 0.07 * k], P[3], P[0], c2);
        return b;
      };
    const kiteB = (i, k = 1) => {
      const b = sail(...COL[i], k);
      b.surface('timber')
        .bar('#c69a5b', [0, 0.003, -0.275 * k], [0, 0.003, 0.275 * k], 0.0045 * k, 8)
        .bar('#c69a5b', [-0.245 * k, 0.014 * k, -0.07 * k], [0.245 * k, 0.014 * k, -0.07 * k], 0.004 * k, 8);
      b.surface().tube(
        '#f4f1ea',
        [
          [0, 0, -0.07 * k],
          [0, -0.07 * k, 0],
          [0, 0, 0.1 * k],
        ],
        0.0009,
        { seg: 3 },
      );
      return b;
    };
    const slot = (kind, a, d, r, max = 1) => {
        const q = f.at(0.38 + a, 0.02 + d);
        return ctx.slot({
          at: [q[0], TOP + 0.014, q[1]],
          r: 0.2,
          yaw: f.r + r,
          accepts: kind,
          max,
          name: 'the board',
          when: open,
          on: { put: () => check(), take: () => {} },
        });
      },
      S = {
        v: slot('spar long', 0, 0, 0),
        h: slot('spar short', 0, -0.07, PI / 2),
        s: slot('sail', 0, 0, 0),
        t: slot('tail', 0.0, 0.2, 0),
      };
    const spar = (l, kind, a, d) => {
      const q = f.at(a, d);
      return thing({
        mesh:
          G.add(
            new Build()
              .surface('timber')
              .bar('#c69a5b', [0, 0.0045, -l / 2], [0, 0.0045, l / 2], 0.0045, 10)
              .mesh(mat),
          ) && G.children.at(-1),
        at: [q[0], TOP, q[1]],
        r: f.r + 0.1,
        mass: 0.05,
        kind,
        stuff: 'wood',
        name: kind,
        size: [0.012, 0.01, l],
      });
    };
    spar(0.55, 'spar long', -0.2, 0.0);
    spar(0.49, 'spar short', -0.14, 0.02);
    const sails = COL.map((c, i) => {
      const m = sail(c[0], c[1]).mesh(mat);
      G.add(m);
      const q = f.at(-0.62, 0.02);
      const t = thing({
        mesh: m,
        at: [q[0], TOP + i * 0.014, q[1]],
        r: f.r,
        mass: 0.05,
        kind: 'sail',
        stuff: 'cloth',
        name: ['orange sail', 'blue sail', 'green sail'][i],
        size: [0.46, 0.012, 0.52],
      });
      t.sail = i;
      return t;
    });
    {
      const m = new Build().surface('fabric');
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9;
        m.prism(
          COL[i % 3][i % 2],
          [
            [-0.035, 0],
            [0, 0.012],
            [0.035, 0],
            [0, -0.012],
          ],
          Math.cos(a) * 0.03,
          0.001 + i * 0.0035,
          Math.sin(a) * 0.03,
          0.002,
          { ry: a },
        );
      }
      G.add(m.mesh(mat));
      const q = f.at(-0.32, 0.22);
      thing({
        mesh: G.children.at(-1),
        at: [q[0], TOP, q[1]],
        mass: 0.03,
        kind: 'tail',
        stuff: 'cloth',
        name: 'tail',
        size: [0.12, 0.03, 0.12],
      });
    }
    let made = null;
    function check() {
      snd('click', null, 0.5, 1.4);
      if (!S.v.thing || !S.h.thing || !S.s.thing || !S.t.thing) return;
      const i = S.s.thing.sail;
      setTimeout(() => {
        for (const s of [S.v, S.h, S.s, S.t]) {
          const t = s.thing;
          t?.goHome?.();
        }
        if (made) {
          land();
          made.remove();
        }
        const q = f.at(0.38, 0.02),
          m = kiteB(i, 1.35).mesh(mat);
        m.castShadow = true;
        made = ctx.thing({
          mesh: m,
          at: [q[0], TOP + 0.02, q[1]],
          r: f.r,
          mass: 0.14,
          kind: 'kite',
          stuff: 'cloth',
          name: 'kite',
          drag: 1.4,
          stays: true,
          size: [0.66, 0.03, 0.74],
          hold: { at: [-0.3, 1.12, 0.34], rot: [-0.9, 0.2, 0.2] },
          useText: 'Let it fly',
          use: async (api) => (FL.on ? land(true) : launch(api)),
          on: { grab: () => {}, drop: () => land() },
        });
        made.sail = i;
        const a = api0();
        snd('cloth', null, 0.8);
        a?.sfx('good');
        if (a) {
          gain(a, 'kitebuild', { sanity: 5 });
          a.toast(
            ctx.ui?.touch
              ? 'A kite. Take it to the roof garden and tap "Let it fly".'
              : 'A kite. Take it to the roof garden, then X lets it fly.',
            4.5,
          );
        }
      }, 260);
    }
    // ---- flight: a light thing on a string in a wind that comes and goes
    const FL = { on: false, p: V(), v: V(), L: 3, pull: 0, t: 0, high: 0, down: 0 };
    let km = null,
      line = null,
      tail = null;
    const TN = low ? 7 : 12,
      tn = Array.from({ length: TN }, () => V()),
      tv = V(),
      M4 = new T.Matrix4(),
      q4 = new T.Quaternion(),
      one = V(1, 1, 1),
      W = V(),
      A = V(),
      lift = V(),
      hand = V(),
      x1 = V(),
      y1 = V(),
      z1 = V();
    function launch(api) {
      const P = api.P;
      if (ctx.ceilAt(P.x, P.z, P.y) < 1e6) {
        api.toast('Kites need sky. The roof garden is up the white stair.', 3);
        return;
      }
      FL.on = true;
      FL.t = 0;
      FL.L = 3.2;
      FL.high = 0;
      FL.down = 0;
      km = kiteB(made.sail, 1.35).mesh(mat);
      km.frustumCulled = false;
      ctx.scene.add(km);
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(18 * 3), 3));
      line = new T.Line(g, new T.LineBasicMaterial({ color: '#f7f5ee', transparent: true, opacity: 0.8 }));
      line.frustumCulled = false;
      ctx.scene.add(line);
      tail = new T.InstancedMesh(
        new T.OctahedronGeometry(0.055, 0).scale(1, 0.35, 0.08),
        new T.MeshStandardMaterial({ color: '#fff', side: T.DoubleSide }),
        TN,
      );
      for (let i = 0; i < TN; i++) tail.setColorAt(i, new T.Color(COL[made.sail][i % 2]));
      tail.frustumCulled = false;
      ctx.scene.add(tail);
      FL.p.set(P.x + Math.sin(P.h) * 1.4, P.y + 2.4, P.z + Math.cos(P.h) * 1.4);
      FL.v.set(0, 2.6, 0);
      for (const n of tn) n.copy(FL.p);
      made.mesh.visible = false;
      snd('whoosh', null, 0.9);
      api.toast(
        ctx.ui?.touch
          ? 'Run against the wind to climb. It follows your eyes.'
          : 'Run against the wind to climb. It follows your eyes. X reels it in.',
        4.5,
      );
    }
    function land(back) {
      if (!FL.on) return;
      FL.on = false;
      for (const m of [km, line, tail]) {
        m?.removeFromParent();
        m?.geometry.dispose();
      }
      km = line = tail = null;
      if (made?.mesh) made.mesh.visible = true;
      if (back) snd('roll', null, 0.6, 1.6);
    }
    ctx.update((dt, t, P) => {
      if (!FL.on || !made?.held) {
        if (FL.on) land();
        return;
      }
      const api = api0();
      FL.t += dt;
      made.mesh.visible = false;
      hand.set(P.x + Math.sin(P.h) * 0.3, P.y + 1.35, P.z + Math.cos(P.h) * 0.3);
      if (ctx.ceilAt(P.x, P.z, P.y) < 1e6) {
        land(true);
        api?.toast('You reel it in before the door. Wise.', 2.6);
        return;
      }
      const gust = 0.55 * Math.sin(t * 0.37) + 0.4 * Math.sin(t * 0.91 + 1) + 0.25 * Math.sin(t * 2.3),
        wd = 0.5 + 0.35 * Math.sin(t * 0.07),
        h = FL.p.y - P.y,
        s = (4.1 + gust * 1.25) * clamp(0.78 + h * 0.03, 0.78, 1.55);
      W.set(Math.sin(wd) * s, 0.12 * gust, Math.cos(wd) * s);
      A.subVectors(W, FL.v);
      const a = A.length(),
        n = A.clone().divideScalar(a || 1);
      lift.set(0, 1, 0).addScaledVector(n, -n.y).normalize();
      const m = 0.12,
        C = Math.cos(game()?.yaw ?? P.h),
        Sy = Math.sin(game()?.yaw ?? P.h),
        rx = FL.p.x - hand.x,
        rz = FL.p.z - hand.z,
        side = clamp((rx * -C + rz * Sy) / (Math.hypot(rx, rz) + 0.5), -1, 1);
      FL.v.addScaledVector(lift, ((0.125 * a * a) / m) * dt).addScaledVector(n, ((0.05 * a * a) / m) * dt);
      FL.v.y -= 9.8 * dt;
      FL.v.x += C * side * 7 * dt;
      FL.v.z -= Sy * side * 7 * dt;
      FL.v.multiplyScalar(Math.exp(-0.5 * dt));
      if (FL.v.length() > 13) FL.v.setLength(13);
      FL.p.addScaledVector(FL.v, dt);
      tv.subVectors(FL.p, hand);
      const d = tv.length();
      FL.pull = Math.max(0, d - FL.L);
      if (d > FL.L) {
        tv.divideScalar(d);
        FL.p.copy(hand).addScaledVector(tv, FL.L);
        const out = FL.v.dot(tv);
        if (out > 0) FL.v.addScaledVector(tv, -out);
        if (out > 0.4 && FL.L < 36) FL.L += Math.min(out, 3) * dt * 1.1;
      }
      const g = ctx.heightAt(FL.p.x, FL.p.z, Math.max(P.y, FL.p.y)) + 0.12;
      if (FL.p.y < g) {
        FL.p.y = g;
        if (FL.v.y < -2.4) snd('foam', FL.p, 0.8);
        FL.v.multiplyScalar(0.3);
        FL.v.y = Math.max(0, FL.v.y);
        FL.down += dt;
        FL.L = Math.max(2.6, FL.L - dt * 2);
        if (FL.down > 3.2) {
          land();
          api?.toast(
            pick(['Down. Kites are mostly walking and picking up.', 'It fell asleep in the grass.', 'No wind. Run a bit, facing it.']),
          );
          return;
        }
        if (P.v > 2 && d < FL.L + 1) FL.v.y += 5 * dt * P.v;
      } else FL.down = 0;
      // turned to the wind, tail behind, string with a belly
      z1.copy(n).multiplyScalar(-0.35).addScaledVector(tv.subVectors(hand, FL.p).normalize(), 0.65).normalize();
      y1.copy(lift).addScaledVector(z1, -lift.dot(z1)).normalize();
      x1.crossVectors(y1, z1);
      M4.makeBasis(x1, z1.clone().negate(), y1.clone().negate());
      q4.setFromRotationMatrix(M4);
      km.quaternion.slerp(q4, Math.min(1, dt * 7));
      km.position.copy(FL.p);
      let o = FL.p.clone().addScaledVector(y1, -0.36);
      for (let i = 0; i < TN; i++) {
        const q = tn[i];
        q.addScaledVector(W, dt * 0.55);
        q.y -= dt * 1.5;
        q.x += Math.sin(t * 7 + i) * dt * 0.35;
        tv.subVectors(q, o);
        const l = tv.length() || 1;
        q.copy(o).addScaledVector(tv, 0.17 / l);
        M4.compose(q, q4.setFromUnitVectors(V(0, 1, 0), tv.divideScalar(l)), one);
        tail.setMatrixAt(i, M4);
        o = q;
      }
      tail.instanceMatrix.needsUpdate = true;
      const lp = line.geometry.attributes.position,
        sag = clamp((FL.L - d) * 0.3 + 0.02 * d, 0, 4);
      for (let i = 0; i < 18; i++) {
        const u = i / 17;
        lp.setXYZ(
          i,
          hand.x + (FL.p.x - hand.x) * u,
          hand.y + (FL.p.y - hand.y) * u - Math.sin(PI * u) * sag,
          hand.z + (FL.p.z - hand.z) * u,
        );
      }
      lp.needsUpdate = true;
      if (Math.random() < dt * 0.9) snd('cloth', FL.p, 0.5, 0.8);
      if (h > 14) {
        FL.high += dt;
        if (FL.high > 6 && api && gain(api, 'kitefly', { sanity: 10 })) {
          api.toast(`${Math.round(h)} metres. For a moment there is no deadline up there.`, 4);
          say(around(P.x, P.y, P.z, 14)[0], 'Wah, so high! Mind the planes.', 'wave', 2.4);
        }
      }
    });
  }

  // ================================================================ GROWERS: pots that perk up, a can that pours
  {
    const f = F[1],
      pot = (i) => {
        const b = new Build(),
          k = 0.9 + (i % 3) * 0.1;
        b.lathe(
          '#b5683f',
          [
            [0.036, 0],
            [0.04, 0.004],
            [0.052, 0.08],
            [0.058, 0.08],
            [0.058, 0.096],
            [0.052, 0.096],
            [0.05, 0.082],
            [0, 0.082],
          ],
          0,
          0,
          0,
        ).cyl('#4a3526', 0, 0.078, 0, 0.049, 0.006, 0.049, 18);
        const p = new Build();
        p.surface('fabric');
        const n = low ? 6 : 11,
          kind = i % 3;
        for (let j = 0; j < n; j++) {
          const a = j * 2.4,
            y = 0.02 + j * 0.011,
            l = kind === 1 ? 0.05 : 0.062,
            w = kind === 1 ? 0.034 : 0.022;
          p.sheet(
            ['#5d9a3c', '#86b84c', '#4c8a4a'][(i + (j % 2)) % 3],
            Build.at(0, y, 0, a),
            low ? 3 : 7,
            low ? 2 : 4,
            (u, v, o) => {
              const s = Math.sin(u * PI) ** 0.7 * w;
              o.set((v - 0.5) * s * 2, 0.035 * Math.sin(u * 2.1) - Math.abs(v - 0.5) * -0.014, 0.006 + u * l);
            },
            { both: true },
          );
        }
        p.surface().tube(
          '#6f8f3a',
          [
            [0, 0, 0],
            [0.004, 0.06, 0.002],
            [0, 0.02 + n * 0.0115, 0],
          ],
          0.0028,
          { seg: 6 },
        );
        if (kind === 2)
          for (let j = 0; j < 4; j++)
            p.lathe(
              '#d5271e',
              [
                [0.0005, -0.036],
                [0.0055, -0.012],
                [0.006, 0],
                [0, 0.003],
              ],
              Math.cos(j * 1.7) * 0.035,
              0.09 + j * 0.008,
              Math.sin(j * 1.7) * 0.035,
            );
        const m = b.mesh(mat),
          leaf = p.mesh(mat);
        leaf.position.y = 0.083;
        leaf.scale.setScalar(k * 0.8);
        m.add(leaf);
        m.leaf = leaf;
        m.k = k;
        return m;
      };
    const pots = Array.from({ length: low ? 3 : 5 }, (_, i) => {
      const m = G.add(pot(i)) && G.children.at(-1),
        q = f.at(-0.55 + i * 0.2, i % 2 ? -0.08 : 0.1),
        t = thing({
          mesh: m,
          at: [q[0], TOP, q[1]],
          shape: 'cyl',
          size: [0.116, 0.19, 0.116],
          mass: 0.7,
          kind: 'pot',
          stuff: 'ceramic',
          name: ['basil', 'kangkong', 'chilli', 'mint', 'okra'][i],
          fill: false,
          stays: true,
          volume: 0.5,
          on: {
            hit: (s, q2, a) => {
              if (s > 4 && !q2.broke) {
                q2.broke = 1;
                snd('ceramic', q2.at, 1, 0.7);
                a?.fx({ sanity: -2 });
                a?.toast('Soil everywhere. The basil forgives you. Wen Jie will not.', 3);
              }
            },
          },
        });
      t.to = 0.8;
      t.now = 0.8;
      return t;
    });
    const can = (() => {
      const b = new Build();
      b.lathe(
        '#3f8f8c',
        [
          [0.07, 0],
          [0.076, 0.006],
          [0.068, 0.13],
          [0.06, 0.142],
          [0.052, 0.142],
          [0.06, 0.128],
          [0.068, 0.01],
          [0, 0.008],
        ],
        0,
        0,
        0,
      )
        .tube(
          '#3f8f8c',
          [
            [0, 0.03, 0.065],
            [0, 0.08, 0.13],
            [0, 0.155, 0.19],
          ],
          (t) => 0.012 - t * 0.004,
          { seg: 10 },
        )
        .lathe(
          '#3f8f8c',
          [
            [0.007, 0],
            [0.022, 0.018],
            [0.022, 0.021],
            [0, 0.023],
          ],
          0,
          0.15,
          0.187,
          { rx: 0.9 },
        )
        .tube(
          '#2b6f6c',
          [
            [0, 0.13, 0.03],
            [0, 0.2, 0.0],
            [0, 0.17, -0.07],
            [0, 0.07, -0.072],
          ],
          0.007,
          { seg: 8 },
        );
      G.add(b.mesh(shiny));
      const q = f.at(0.62, 0.05);
      return thing({
        mesh: G.children.at(-1),
        at: [q[0], TOP, q[1]],
        r: f.r - 0.6,
        shape: 'cyl',
        size: [0.15, 0.19, 0.15],
        mass: 0.9,
        kind: 'wateringcan',
        stuff: 'metal',
        name: 'watering can',
        spout: [0, 0.165, 0.2],
        volume: 1.2,
        stays: true,
      });
    })();
    can.level = 1;
    ctx.pour({
      from: 'wateringcan',
      into: 'pot',
      color: '#a9cdd8',
      rate: 0.2,
      on: {
        level: (v, t, api) => {
          if (t.leaf0 === undefined) t.leaf0 = 1;
          t.to = 0.8 + Math.min(v, 0.8) * 0.42;
          if (v > 0.45 && !t.wet) {
            t.wet = 1;
            const n = api ? gain(api, 'water', { sanity: 2 }, 3) : 0;
            if (n === 1) api.toast('It stands up a little straighter. You also.', 2.6);
            if (api) api.flag('ccWater', (api.flag('ccWater') ?? 0) + 1);
          }
        },
        spill: (n, t, api) => {
          if (once(api, 'overwater')) api.toast('Too much. Kangkong does not mind. Basil minds.', 2.6);
        },
      },
    });
    ctx.update((dt, t, P) => {
      if (Math.abs(P.x - f.at(0, 0)[0]) > 40) return;
      for (const p of pots) {
        if (p.now === p.to || !p.ready) continue;
        p.now += (p.to - p.now) * Math.min(1, dt * 1.6);
        if (Math.abs(p.now - p.to) < 0.002) p.now = p.to;
        const l = p.mesh.leaf;
        if (l) {
          l.scale.setScalar(p.mesh.k * p.now);
          l.rotation.z = Math.sin(p.now * 60) * 0.02;
        }
      }
    });
    G.pots = pots;
    G.can = can;
  }

  // ================================================================ ROBOTICS: three levers, one button, four cubes, one tray
  {
    const f = F[2],
      b = new Build(),
      BA = 0.3,
      BD = -0.1;
    b.surface('plastic')
      .cyl('#f0953f', BA, 0, BD, 0.075, 0.035, 0.07, 28)
      .rbox('#23282a', -0.58, 0, 0.17, 0.5, 0.05, 0.26, 0.014)
      .rbox('#33393c', -0.58, 0.048, 0.17, 0.47, 0.006, 0.23, 0.002)
      .rbox('#2f78b4', 0.72, 0, 0.12, 0.2, 0.01, 0.2, 0.004);
    for (const [x, z, w, d] of [
      [0, 0.1, 0.2, 0.01],
      [0, -0.1, 0.2, 0.01],
      [0.1, 0, 0.01, 0.2],
      [-0.1, 0, 0.01, 0.2],
    ])
      b.box('#2467a0', 0.72 + x, 0, 0.12 + z, w, 0.035, d);
    for (let i = 0; i < 3; i++) b.box('#0f1214', -0.73 + i * 0.11, 0.0535, 0.17, 0.014, 0.003, 0.13);
    b.surface();
    put(b.mesh(mat), f, 0, TOP, 0);
    ['TURN', 'REACH', 'UP'].forEach((t, i) => {
      const q = f.at(-0.73 + i * 0.11, 0.27);
      void t;
      void q;
    });
    const bit = (fn, m = mat) => {
        const q = new Build().surface('plastic');
        fn(q);
        return q.mesh(m);
      },
      base = bit((q) => q.cyl('#23282a', 0, 0, 0, 0.055, 0.05, 0.05, 28).rbox('#f0953f', 0, 0.035, 0, 0.07, 0.085, 0.062, 0.014)),
      up = bit((q) =>
        q
          .rbox('#f0953f', 0, -0.02, 0, 0.036, 0.29, 0.04, 0.014)
          .cyl('#23282a', -0.026, 0, 0, 0.024, 0.052, 0.024, 22, 0, 0, PI / 2)
          .rbox('#23282a', 0.021, 0.05, 0, 0.004, 0.16, 0.018, 0.0018),
      ),
      fore = bit((q) =>
        q.rbox('#e9ebe8', 0, -0.018, 0, 0.03, 0.265, 0.032, 0.012).cyl('#23282a', -0.023, 0, 0, 0.02, 0.046, 0.02, 22, 0, 0, PI / 2),
      ),
      wrist = bit(
        (q) => q.cyl('#23282a', 0, -0.03, 0, 0.018, 0.04, 0.02, 20).rbox('#c9cdca', 0, -0.045, 0, 0.075, 0.018, 0.024, 0.005),
        metal,
      ),
      fin = [-1, 1].map((s) =>
        bit(
          (q) =>
            q.rbox('#c9cdca', 0, -0.055, 0, 0.007, 0.06, 0.02, 0.003).rbox('#f0953f', -s * 0.0045, -0.055, 0, 0.003, 0.024, 0.018, 0.001),
          metal,
        ),
      );
    put(base, f, BA, TOP + 0.035, BD);
    up.position.y = 0.09;
    base.add(up);
    fore.position.y = 0.25;
    up.add(fore);
    wrist.position.y = 0.235;
    fore.add(wrist);
    wrist.add(...fin);
    [up, fore, wrist].forEach((m) => (m.castShadow = !low));
    const lev = [0, 1, 2].map((i) => {
        const m = bit(
          (q) => q.bar('#c9cdca', [0, 0, 0], [0, 0.085, 0], 0.005, 10).ball(['#e4532d', '#f2c24b', '#7fae3a'][i], 0, 0.093, 0, 0.0165, 16),
          shiny,
        );
        put(m, f, -0.73 + i * 0.11, TOP + 0.05, 0.17);
        return ctx.hinge({
          mesh: m,
          axis: i === 0 ? '-z' : 'x',
          min: -0.6,
          max: 0.6,
          value: 0,
          catch: 0.001,
          mass: 0.4,
          friction: 7,
          stuff: 'plastic',
          sound: 'click',
          name: ['turn', 'reach', 'lift'][i],
          verb: ['turn', 'reach', 'lift'][i],
          when: open,
        });
      }),
      grip = ctx.button({
        mesh: put(
          bit((q) => q.cyl('#e4532d', 0, 0, 0, 0.021, 0.018, 0.019, 24), shiny),
          f,
          -0.4,
          TOP + 0.052,
          0.17,
        ),
        axis: '-y',
        travel: 0.008,
        toggle: true,
        name: 'gripper',
        verb: 'grip',
        when: open,
        on: {
          change: (v) => {
            snd('scrape', null, 0.4, 1.6);
            if (v) grab();
            else drop();
          },
        },
      });
    const cubes = [0, 1, 2, 3].map((i) => {
      const m = new Build()
        .surface('plastic')
        .rbox(['#e4532d', '#f2c24b', '#4f9c93', '#c8305f'][i], 0, 0, 0, 0.036, 0.036, 0.036, 0.004)
        .mesh(mat);
      G.add(m);
      const a = -0.35 + i * 0.7,
        q = f.at(BA + Math.sin(a) * 0.3 - 0.02, BD + Math.cos(a) * 0.3);
      return thing({
        mesh: m,
        at: [q[0], TOP, q[1]],
        r: a,
        mass: 0.04,
        kind: 'cube',
        stuff: 'plastic',
        name: 'cube',
        on: { rest: (t, api) => count(t, api) },
      });
    });
    let has = null;
    const st = { y: 0, r: 0.27, h: 0.2, g: 1 },
      tip = V(),
      q0 = new T.Quaternion();
    const inTray = (t) => {
      const p = V(...[f.at(0.72, 0.12)].flatMap(([a, c]) => [a, 0, c]));
      return Math.hypot(t.at.x - p.x, t.at.z - p.z) < 0.13 && t.at.y > TOP;
    };
    function grab() {
      let b2 = null,
        bd = 0.042;
      for (const c of cubes) {
        if (c.held || !c.ready) continue;
        const d = Math.hypot(c.at.x - tip.x, (c.at.y - tip.y) * 0.8, c.at.z - tip.z);
        if (d < bd) {
          bd = d;
          b2 = c;
        }
      }
      has = b2;
      if (b2) snd('plastic', b2.at, 0.6);
    }
    function drop() {
      if (!has) return;
      const c = has;
      has = null;
      c.wake();
    }
    let done = 0;
    function count(t, api) {
      if (!inTray(t)) return;
      const n = cubes.filter(inTray).length;
      if (n > done) {
        done = n;
        snd('glass', t.at, 0.4, 0.8 + n * 0.12);
        if (n === 4 && api) {
          gain(api, 'robot', { sanity: 7 });
          api.toast('Four of four. A machine that costs $80 does what a hand does for free. Slower. Beautiful.', 4.5);
          setTimeout(() => {
            done = 0;
            for (const c of cubes) c.goHome();
          }, 6000);
        }
      } else done = n;
    }
    ctx.update((dt, t, P) => {
      const c0 = f.at(0, 0);
      if (Math.abs(P.x - c0[0]) > 12 || Math.abs(P.z - c0[1]) > 12) return;
      const to = [lev[0].value * 2.1, 0.27 - lev[1].value * 0.27, 0.19 + lev[2].value * -0.3],
        mv = (k, v, s) => {
          const d = clamp(v - st[k], -s * dt, s * dt);
          st[k] += d;
          return Math.abs(d) / dt / s;
        };
      const go = mv('y', to[0], 1.5) + mv('r', clamp(to[1], 0.12, 0.44), 0.26) + mv('h', clamp(to[2], 0.022, 0.37), 0.26);
      st.g += ((grip.value ? (has ? 0.62 : 0.1) : 1) - st.g) * Math.min(1, dt * 9);
      if (go > 0.3 && Math.random() < dt * 16) snd('scrape', base.position, 0.14, 1.2 + go * 0.3);
      const L1 = 0.25,
        L2 = 0.235,
        x = st.r,
        y = st.h + 0.075 - 0.125,
        d = clamp(Math.hypot(x, y), 0.05, L1 + L2 - 0.004),
        a = Math.atan2(y, x),
        A1 = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)),
        B1 = Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)),
        s1 = PI / 2 - (a + A1),
        s2 = PI - B1;
      base.rotation.y = f.r + st.y;
      up.rotation.x = s1;
      fore.rotation.x = s2;
      wrist.rotation.x = PI - s1 - s2;
      fin.forEach((m, i) => {
        m.position.x = (i ? 1 : -1) * (0.012 + st.g * 0.02);
      });
      wrist.updateWorldMatrix(true, false);
      wrist.localToWorld(tip.set(0, 0.075, 0));
      if (has) {
        if (has.held) has = null;
        else {
          has.set([tip.x, tip.y - 0.018, tip.z]);
          has.body.q.copy(q0.setFromAxisAngle(V(0, 1, 0), base.rotation.y));
        }
      }
    });
  }

  // ================================================================ BADGES: draw it big, pull the lever, pin it on somebody
  {
    const f = F[3],
      b = new Build();
    b.surface('plastic')
      .rbox('#c9a26a', -0.42, 0.0, -0.12, 0.6, 0.02, 0.1, 0.006)
      .surface('metal')
      .rbox('#3a4246', 0.5, 0, 0.0, 0.26, 0.028, 0.34, 0.01)
      .rbox('#4a5358', 0.5, 0.02, -0.11, 0.1, 0.32, 0.08, 0.018)
      .rbox('#4a5358', 0.5, 0.29, -0.03, 0.09, 0.06, 0.22, 0.018)
      .cyl('#c9cdca', 0.5, 0.026, 0.05, 0.056, 0.026, 0.056, 28)
      .surface('plastic')
      .lathe(
        '#f4f1ea',
        [
          [0.06, 0],
          [0.07, 0.004],
          [0.08, 0.05],
          [0.076, 0.05],
          [0.066, 0.008],
          [0, 0.006],
        ],
        0.16,
        0,
        0.16,
      );
    for (let i = 0; i < (low ? 4 : 11); i++)
      b.lathe(
        ['#e4532d', '#4f9c93', '#f2c24b', '#33506e'][i % 4],
        [
          [0.022, 0],
          [0.025, 0.003],
          [0.02, 0.007],
          [0, 0.0085],
        ],
        0.16 + Math.cos(i * 2.4) * 0.034,
        0.012 + i * 0.0045,
        0.16 + Math.sin(i * 2.4) * 0.034,
        { rx: 0.25 * Math.sin(i) },
      );
    put(b.mesh(mat), f, 0, TOP, 0);
    const board = new Build()
      .surface('plastic')
      .rbox('#fdfcf8', 0, -0.27, -0.008, 0.54, 0.54, 0.014, 0.004)
      .surface('timber')
      .box('#a8773f', 0, -0.285, 0.004, 0.56, 0.018, 0.04)
      .mesh(mat);
    put(board, f, -0.42, TOP + 0.29, -0.1);
    board.rotation.order = 'YXZ';
    board.rotation.x = -0.3;
    const paper = ctx.surface({
      mesh: board,
      w: 0.52,
      h: 0.52,
      face: 'z',
      tools: ['pen', 'eraser'],
      width: { pen: 0.014, eraser: 0.06 },
      colors: ['#22282b', '#e4532d', '#2f78b4', '#7fae3a', '#f2c24b'],
      when: open,
      name: 'badge paper',
      reach: 3.2,
      draw: (g, w, h) => {
        g.strokeStyle = 'rgba(200,48,95,.55)';
        g.lineWidth = w * 0.006;
        g.setLineDash?.([w * 0.03, w * 0.02]);
        g.beginPath();
        g.arc(w / 2, h / 2, w * 0.44, 0, 7);
        g.stroke();
        g.setLineDash?.([]);
      },
    });
    const punch = put(
        new Build()
          .surface('metal')
          .cyl('#c9cdca', 0, 0, 0, 0.052, 0.022, 0.05, 28)
          .cyl('#aeb4b2', 0, 0.02, 0, 0.016, 0.12, 0.016, 16)
          .mesh(metal),
        f,
        0.5,
        TOP + 0.15,
        0.05,
      ),
      arm = put(
        new Build()
          .surface('metal')
          .bar('#c9cdca', [0, 0, 0], [0, 0.23, 0.09], 0.0115, 14)
          .surface('plastic')
          .ball('#c8305f', 0, 0.245, 0.096, 0.027, 20)
          .surface('metal')
          .cyl('#4a5358', -0.045, 0, 0, 0.026, 0.09, 0.026, 20, 0, 0, PI / 2)
          .mesh(shiny),
        f,
        0.5,
        TOP + 0.335,
        0.01,
      ),
      pool = [];
    let armed = true,
      n = 0;
    ctx.hinge({
      mesh: arm,
      axis: 'x',
      min: 0,
      max: 1.15,
      value: 0,
      mass: 9,
      closer: 1.5,
      stuff: 'metal',
      sound: 'metal',
      name: 'press',
      verb: 'pull',
      when: open,
      on: {
        change: (v, h, api) => {
          punch.position.y = TOP + 0.15 - 0.092 * clamp(v / 1.05, 0, 1);
          if (v > 1.02 && armed) {
            armed = false;
            stamp(api);
          }
          if (v < 0.4) armed = true;
        },
      },
    });
    function stamp(api) {
      snd('metal', punch.position, 1, 0.6);
      snd('clack', punch.position, 0.9, 0.5);
      paper.show?.();
      const cv = document.createElement('canvas'),
        S = low ? 96 : 192;
      cv.width = cv.height = S;
      const g = cv.getContext('2d');
      g.fillStyle = '#fdfcf8';
      g.fillRect(0, 0, S, S);
      if (paper.canvas)
        g.drawImage(
          paper.canvas,
          paper.canvas.width * 0.06,
          paper.canvas.height * 0.06,
          paper.canvas.width * 0.88,
          paper.canvas.height * 0.88,
          0,
          0,
          S,
          S,
        );
      const tx = new T.CanvasTexture(cv);
      tx.colorSpace = T.SRGBColorSpace;
      tx.anisotropy = 4;
      const geo = new T.CircleGeometry(0.0415, low ? 20 : 48).rotateX(-PI / 2),
        p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, 0.012 - 5 * (p.getX(i) ** 2 + p.getZ(i) ** 2) * 0.55);
      geo.computeVertexNormals();
      const m = new Build()
          .surface('metal')
          .lathe(
            '#d9dcda',
            [
              [0.036, 0],
              [0.043, 0.0015],
              [0.0445, 0.004],
              [0.0415, 0.0072],
              [0.03, 0.006],
            ],
            0,
            0,
            0,
          )
          .mesh(metal),
        face = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tx, roughness: 0.18, envMapIntensity: 1.2 }));
      face.position.y = -0.0025;
      m.add(face);
      const q = f.at(0.5, 0.27);
      const t = ctx.thing({
        mesh: m,
        at: [q[0], TOP + 0.05, q[1]],
        r: f.r,
        shape: 'cyl',
        size: [0.088, 0.012, 0.088],
        mass: 0.03,
        kind: 'badge',
        stuff: 'metal',
        name: 'badge',
        stays: true,
        awake: true,
        hold: { at: [-0.18, 1.32, 0.38], rot: [0.9, 0, 0] },
        useText: 'Give it',
        use: async (a, me) => {
          const w = around(a.P.x, a.P.y, a.P.z, 2.4)[0];
          if (!w) return a.toast('Nobody close enough to pin it on.');
          say(
            w,
            pick([
              'For me? I will wear it at crit.',
              'Is this... a cat? I love it.',
              'Limited edition. Thank you, sia.',
              'Now I must also give you something. A curry puff?',
            ]),
            'laugh',
            2.6,
          );
          snd('click', me.at, 0.7, 1.5);
          gain(a, 'badgegift', { sanity: 4 }, 3);
          me.remove();
        },
      });
      pool.push(t);
      if (pool.length > (low ? 3 : 6)) pool.shift().remove();
      n++;
      if (api) {
        if (gain(api, 'badge', { sanity: 5 }))
          api.toast('CRUNCH. One badge, still warm. Give it to somebody or pin it on the notice board.', 4);
        else if (n === 5) api.toast('Badge number five. This is how movements start.', 3);
      }
    }
  }

  // ================================================================ INK & WATER: a brush on magic cloth. It dries, and nobody will ever know
  {
    const f = F[4],
      w = 1.0,
      h = 0.56,
      cv = document.createElement('canvas');
    cv.width = low ? 512 : 1024;
    cv.height = Math.round((cv.width * h) / w);
    const g = cv.getContext('2d'),
      tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    const k = cv.width / w,
      dabs = [];
    const base = () => {
      g.globalAlpha = 1;
      g.fillStyle = '#b9b6ab';
      g.fillRect(0, 0, cv.width, cv.height);
      g.strokeStyle = 'rgba(160,60,40,.22)';
      g.lineWidth = 2;
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 1; j++) {
          const s = h * 0.86 * k,
            x = cv.width * 0.06 + i * (s + cv.width * 0.05),
            y = cv.height * 0.07;
          g.strokeRect(x, y, s, s);
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + s, y + s);
          g.moveTo(x + s, y);
          g.lineTo(x, y + s);
          g.moveTo(x + s / 2, y);
          g.lineTo(x + s / 2, y + s);
          g.moveTo(x, y + s / 2);
          g.lineTo(x + s, y + s / 2);
          g.stroke();
        }
    };
    base();
    const m = new T.Mesh(
      new T.BoxGeometry(w, 0.004, h),
      [0, 1, 2, 3, 4, 5].map((i) => new T.MeshStandardMaterial(i === 2 ? { map: tex, roughness: 0.95 } : { color: '#8d8a80' })),
    );
    m.receiveShadow = true;
    put(m, f, -0.16, TOP + 0.002, 0.03);
    const b = new Build();
    b.surface('plastic')
      .lathe(
        '#33506e',
        [
          [0.03, 0],
          [0.036, 0.004],
          [0.058, 0.045],
          [0.055, 0.046],
          [0.034, 0.01],
          [0, 0.008],
        ],
        0.55,
        0,
        0.16,
      )
      .cyl('#cfe6ee', 0.55, 0.03, 0.16, 0.046, 0.003, 0.046, 24)
      .rbox('#23282a', 0.52, 0, -0.17, 0.11, 0.02, 0.16, 0.006)
      .surface('timber');
    for (const [i, c] of ['#6d3a1c', '#23282a'].entries())
      b.bar(c, [0.68 + i * 0.05, 0.012, -0.12], [0.64 + i * 0.05, 0.012, 0.14], 0.007, 10).lathe(
        '#efe6d0',
        [
          [0.0005, -0.034],
          [0.006, -0.018],
          [0.0075, 0],
        ],
        0.68 + i * 0.05,
        0.012,
        -0.12,
        { rx: PI / 2 },
      );
    put(b.mesh(shiny), f, 0, TOP, 0);
    let prev = null,
      dirty = 0,
      said = 0;
    const dab = (x, y, r) => {
      dabs.push([x, y, r, 0]);
      if (dabs.length > 1100) dabs.splice(0, 60);
    };
    ctx.surface({
      mesh: m,
      w,
      h,
      face: 'y',
      tools: ['brush'],
      color: 'rgba(0,0,0,0)',
      width: 0.001,
      verb: 'write',
      name: 'water cloth',
      reach: 3,
      when: open,
      on: {
        grab: () => {
          prev = ctx.hands?.grab?.last;
          if (prev) {
            prev = [prev[0], prev[1], performance.now(), 0.014];
            dab(prev[0], prev[1], 0.012);
            snd('pour', null, 0.2, 1.6);
            dirty = 1;
          }
        },
        stroke: (p) => {
          if (!prev) {
            prev = [p[0], p[1], performance.now(), 0.014];
            return;
          }
          const now = performance.now(),
            d = Math.hypot(p[0] - prev[0], p[1] - prev[1]),
            v = d / Math.max(0.006, (now - prev[2]) / 1000),
            r1 = clamp(0.0235 - v * 0.0155, 0.0035, 0.0235),
            r = prev[3] + (r1 - prev[3]) * 0.3,
            n = Math.max(1, Math.ceil(d / 0.0035));
          for (let i = 1; i <= n; i++)
            dab(prev[0] + ((p[0] - prev[0]) * i) / n, prev[1] + ((p[1] - prev[1]) * i) / n, prev[3] + ((r - prev[3]) * i) / n);
          prev = [p[0], p[1], now, r];
          dirty = 1;
          if (Math.random() < 0.05) snd('rub', null, 0.2, 1.5);
        },
        release: () => {
          prev = null;
        },
        change: (v, s) => s.clear?.(),
      },
    });
    let acc = 0;
    ctx.update((dt) => {
      if (!dabs.length && !dirty) return;
      for (const d of dabs) d[3] += dt;
      if ((acc += dt) < (prev ? 0.03 : 0.12)) return;
      acc = 0;
      while (dabs.length && dabs[0][3] > 26) dabs.shift();
      base();
      g.fillStyle = '#22262a';
      for (const [x, y, r, t] of dabs) {
        g.globalAlpha = clamp((26 - t) / 14, 0, 1) * 0.6;
        g.beginPath();
        g.arc((x + w / 2) * k, (h / 2 - y) * k, r * k, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
      tex.needsUpdate = true;
      dirty = dabs.length ? 1 : 0;
      if (!dabs.length && !said) {
        said = 1;
        const a = api0();
        if (a && gain(a, 'ink', { sanity: 5 })) a.toast('Dry again. Whatever you wrote, only you know.', 3.5);
      }
      if (dabs.length) said = 0;
    });
  }

  // ================================================================ CIRCUS: three balls, two hands, one rhythm
  const juggle = (() => {
    const f = F[5],
      BC = ['#e4532d', '#f2c24b', '#4f9c93', '#c8305f', '#33506e'],
      ball = (c) => {
        const b = new Build().surface('fabric').ball(c, 0, 0, 0, 0.036, 22);
        if (!low) b.add(new T.TorusGeometry(0.0358, 0.0016, 6, 40), '#f4f1ea', 0, 0, 0, 0.4, 1.2);
        return b;
      },
      b = new Build();
    b.surface('plastic').lathe(
      '#f4f1ea',
      [
        [0.07, 0],
        [0.08, 0.005],
        [0.1, 0.07],
        [0.096, 0.07],
        [0.076, 0.01],
        [0, 0.008],
      ],
      -0.5,
      0,
      0.05,
    );
    for (let i = 0; i < 3; i++) {
      const x = 0.12 + i * 0.13;
      b.lathe(
        BC[i],
        [
          [0.012, 0],
          [0.014, 0.01],
          [0.011, 0.14],
          [0.026, 0.24],
          [0.031, 0.33],
          [0.02, 0.385],
          [0, 0.392],
        ],
        x,
        0.032,
        -0.2,
        { rx: PI / 2 },
      );
    }
    for (const [x, c] of [
      [0.58, '#2f78b4'],
      [0.58, '#2f78b4'],
    ].slice(0, 1))
      b.lathe(
        c,
        [
          [0.055, 0],
          [0.058, 0.004],
          [0.02, 0.05],
          [0.012, 0.055],
          [0.012, 0.062],
          [0.02, 0.067],
          [0.058, 0.113],
          [0.055, 0.117],
        ],
        x,
        0.0,
        0.05,
      );
    put(b.mesh(mat), f, 0, TOP, 0);
    let run = null;
    for (let i = 0; i < 3; i++) {
      const m = ball(BC[i]).mesh(mat),
        q = f.at(-0.5 + Math.cos(i * 2.1) * 0.04, 0.05 + Math.sin(i * 2.1) * 0.04);
      G.add(m);
      thing({
        mesh: m,
        at: [q[0], TOP + 0.012 + 0.036 * 0, q[1]],
        shape: 'ball',
        size: [0.072, 0.072, 0.072],
        mass: 0.12,
        bounce: 0.35,
        kind: 'juggling ball',
        stuff: 'foam',
        name: 'ball',
        useText: 'Juggle',
        use: (api) => run(api),
      });
    }
    const balls = BC.map((c) => {
        const m = ball(c).mesh(mat);
        m.visible = false;
        m.scale.setScalar(1.25);
        ctx.scene.add(m);
        return m;
      }),
      ring = [0, 1].map(() => {
        const m = new T.Mesh(
          new T.TorusGeometry(0.075, 0.0045, 10, low ? 24 : 56),
          new T.MeshBasicMaterial({ color: '#f4f1ea', transparent: true, opacity: 0.9 }),
        );
        m.visible = false;
        ctx.scene.add(m);
        return m;
      }),
      glow = [0, 0];
    run = async (api) => {
      const P = api.P,
        h0 = P.h,
        s = Math.sin(h0),
        c = Math.cos(h0),
        Y = P.y + 1.02,
        w = (x, y, z) => V(P.x - c * x + s * z, y, P.z + s * x + c * z),
        hand = (i) => w(i ? 0.21 : -0.21, Y, 0.62),
        Q = [],
        st = { n: 0, miss: 0, T: 1.75, t: 0, best: 0, next: 0, side: 0, balls: 3, over: false };
      const add2 = (i, at, side) => Q.push({ i, t0: at, from: side, live: true, got: false });
      for (let i = 0; i < 3; i++) add2(i, i * 0.58, i % 2);
      const lands = (q) => q.t0 + st.T,
        tap = (side) => {
          if (st.over) return;
          const L = Q.filter((q) => q.live && 1 - q.from === side).sort((a, b) => lands(a) - lands(b))[0];
          glow[side] = 1;
          if (!L || Math.abs(lands(L) - st.t) > 0.24) {
            snd('cloth', null, 0.2, 1.5);
            return;
          }
          st.n++;
          L.got = true;
          snd('foam', null, 0.6, 1.1 + side * 0.15);
          if (st.n % 8 === 0) st.T = Math.max(1.05, st.T * 0.95);
          L.from = side;
          L.t0 = st.t;
          L.got = false;
          if (st.n === 18 && st.balls < 4) {
            st.balls = 4;
            add2(3, st.t + 0.3, 1 - side);
          }
          if (st.n === 40 && st.balls < 5) {
            st.balls = 5;
            add2(4, st.t + 0.3, side);
          }
        };
      const v = await closeup(ctx, api, {
        title: 'Juggling',
        how: ctx.ui?.touch
          ? 'Left thumb, right thumb. Tap when a ball falls into the ring.'
          : 'Left and right arrow, or click left and right, when a ball falls into the ring.',
        eye: w(0, P.y + 1.42, -0.12).toArray(),
        at: w(0, Y + 0.26, 1).toArray(),
        fov: 58,
        tall: { fov: 64, eye: w(0, P.y + 1.44, -0.28).toArray() },
        begin(k) {
          ring.forEach((m, i) => {
            m.visible = true;
            m.position.copy(hand(i));
          });
          k.f.progress(0, '0 catches');
        },
        down(p) {
          tap(p.x < innerWidth / 2 ? 0 : 1);
        },
        key(code, dn) {
          const i = { ArrowLeft: 0, KeyA: 0, ArrowRight: 1, KeyD: 1 }[code];
          if (i === undefined) return false;
          if (dn) tap(i);
          return true;
        },
        tick(dt, k) {
          if (st.over) return;
          st.t += dt;
          ring.forEach((m, i) => {
            m.quaternion.copy(k.cam.quaternion);
            glow[i] = Math.max(0, glow[i] - dt * 4);
            m.scale.setScalar(1 + glow[i] * 0.25);
            m.material.color.set(glow[i] > 0.4 ? '#f0953f' : '#f4f1ea');
          });
          balls.forEach((m) => (m.visible = false));
          for (const q of Q) {
            const m = balls[q.i],
              u = (st.t - q.t0) / st.T;
            if (u < 0) continue;
            m.visible = true;
            if (q.live) {
              const a = hand(q.from),
                b2 = hand(1 - q.from),
                g = 0.62;
              m.position.lerpVectors(a, b2, u);
              m.position.y += 4 * g * u * (1 - u);
              m.rotation.x += dt * 5;
              if (st.t > lands(q) + 0.24) {
                q.live = false;
                q.v = (-4 * g) / st.T;
                q.y = m.position.y;
                st.miss++;
                snd('foam', null, 0.8, 0.6);
                navigator.vibrate?.(30);
              }
            } else {
              q.v -= 9.8 * dt;
              m.position.y += q.v * dt;
              if (m.position.y < P.y - 0.2) {
                q.live = true;
                q.from = q.from;
                q.t0 = Math.max(st.t + 0.5, ...Q.filter((o) => o !== q && o.live).map((o) => o.t0 + st.T / st.balls));
              }
            }
          }
          k.f.progress(Math.min(1, st.n / 50), `${st.n} catches${st.miss ? `, ${3 - st.miss} lives` : ''}`);
          if (st.miss >= 3) {
            st.over = true;
            setTimeout(
              () =>
                k.result(clamp(st.n / 45, 0, 1), [
                  'The floor caught most of them',
                  'You have potential, says the floor',
                  'People stopped to look',
                  'The circus called',
                ]),
              500,
            );
          }
        },
        end() {
          for (const m of [...balls, ...ring]) m.visible = false;
        },
      });
      if (v !== null && st.n > 8) {
        const b2 = api.flag('juggle') ?? 0;
        if (st.n > b2) api.flag('juggle', st.n);
        if (gain(api, 'juggle', { sanity: 6 })) api.toast(`${st.n} catches${st.n > b2 && b2 ? `, your best was ${b2}` : ''}.`, 3);
      }
      return v;
    };
    return run;
  })();

  // ---- opening hours
  let was = null;
  const show = (on) => {
    if (was === on) return;
    was = on;
    G.visible = on;
    if (!on) for (const t of own) if (t.ready && t.solo) t.goHome?.();
    solids.forEach((q) => {
      q.y1 = on ? TOP : -9;
    });
  };
  void RY;
  void today;
  return { F, show, open, solids, juggle };
}
