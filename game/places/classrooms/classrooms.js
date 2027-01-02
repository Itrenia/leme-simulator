// Classrooms: lecture theatre LT1 (building 1, level 1), cohort classroom (level 3), print room and Pi Lab (level 5).
import { painted, canvas, Build, detail } from '../../engine/kit.js';
import { indoor } from '../../engine/indoor.js';
import { P as PR, Lots } from '../studio/studio_props.js';
import { lectureHands, cohortHands, level5Hands } from './classrooms_hands.js';
import { makeBodies, CLIP, lay as bend } from '../dress/dress_crowd_body.js';
import { person as realOne } from '../../body/people_old.js';
import {
  Fast,
  Frame,
  wall,
  Shade,
  Movers,
  instances,
  signs,
  Atlas,
  Pics,
  BOARDS,
  ADD,
  SLIDES,
  IDLE,
  COHORT_SLIDES,
  NOSIG,
  AC,
  rn,
  hand,
} from './classrooms_kit.js';
export const part = { kind: 'place', order: 120, title: 'the lecture theatre', weight: 2 };

export default async function (ctx, { T, PLAN }) {
  const dk = detail.k;
  detail.k = 0.8;
  try {
    await build(ctx, { T, PLAN });
  } finally {
    detail.k = dk;
  }
}
async function build(ctx, { T, PLAN }) {
  const PI = Math.PI,
    R = PLAN.ROOM,
    A = signs(),
    pick = (a) => a[Math.floor(Math.random() * a.length)];
  const M = {
    paint: indoor(painted({ roughness: 0.86, envMapIntensity: 0.6 }, 0.3)),
    glow: new T.MeshBasicMaterial({ vertexColors: true }),
    pics: new T.MeshStandardMaterial({ map: A.t, emissiveMap: A.t, emissive: '#fff', emissiveIntensity: 0.16, roughness: 0.75 }),
    lit: new T.MeshBasicMaterial({ map: A.t }),
    glass: new T.MeshStandardMaterial({
      color: '#cfe0e0',
      transparent: true,
      opacity: 0.15,
      roughness: 0.08,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    fig: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
  };
  // on instanced figures only pure white takes the tint, so one draw call holds shirt, skin and laptop
  M.fig.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <color_vertex>',
      '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nif(color.g<.99) vColor.rgb=color.rgb;\n#endif',
    );
  };
  await ctx.breath?.();
  M.fig.customProgramCacheKey = () => 'classroom-fig';
  M.paint.emissive.set('#c9b597');
  (ctx.onNight ??= []).push((n) => {
    M.paint.emissiveIntensity = 0.05 * n;
  }); // the few real lamps do not reach the far end at night
  // things that move: tweens run on the game clock
  const tw = [];
  const move = (s, f) =>
      new Promise((res) => {
        const o = { t: 0, s, f, res };
        tw.push(o);
        setTimeout(
          () => {
            if (tw.includes(o)) {
              tw.splice(tw.indexOf(o), 1);
              f(1);
              res();
            }
          },
          s * 1000 + 600,
        );
      }),
    ease = (k) => k * k * (3 - 2 * k),
    wait = (s) => move(s, () => {});
  ctx.update((dt) => {
    for (const o of [...tw]) {
      o.t += dt;
      const k = Math.min(1, o.t / o.s);
      o.f(ease(k));
      if (k >= 1) {
        tw.splice(tw.indexOf(o), 1);
        o.res();
      }
    }
  });
  let API = null,
    now = null;
  const act = (f) => async (api) => {
      API = api;
      await f(api, api.S);
    },
    free = (S) => S.day === 2 || S.day === 4,
    inClass = (S, a = 8, b = 18) => {
      const h = S.min / 60;
      return h >= a && h < (free(S) ? 13 : b);
    };
  const classFolk = [],
    who = (o, cls) => {
      ctx.person(o);
      const q = ctx.people[ctx.people.length - 1];
      if (cls) classFolk.push([q, [...q.hours]]);
      return q;
    };
  await ctx.breath?.();
  const room = (name, x, y, z, near = 45) => {
    const g = new T.Group();
    g.name = name;
    ctx.room(g, x, y, z, near);
    return g;
  };

  // ---- shared furniture. All of it faces +z
  const chairG = new Build().copy(PR.chair(), 0, 0, 0, PI);
  // theatre seats: a bent ply shell with a cushion; the pan folds up when nobody sits on it
  const seatG = (() => {
    const b = new Fast(),
      L = ctx.low;
    b.surface('fabric').rbox('#ffffff', 0, 0.47, -0.19, 0.49, 0.46, 0.07, 0.0119, 0, -0.1);
    b.surface('plywood')
      .sheet(
        '#c7a072',
        Build.at(0, 0.36, -0.2),
        L ? 2 : 6,
        L ? 2 : 5,
        (u, v, o) => {
          const x = (u - 0.5) * 0.53;
          o.set(x, v * 0.63, -0.03 - v * 0.062 - 0.03 * (1 - 4 * (u - 0.5) ** 2));
        },
        { both: true },
      )
      .surface('metal')
      .rbox('#3a3a3c', 0.275, 0.04, -0.05, 0.04, 0.58, 0.26, 0.0119)
      .surface('timber')
      .box('#a87c4c', 0.275, 0.62, -0.02, 0.05, 0.022, 0.32);
    return b.geo();
  })();
  const panG = new Build().surface('fabric').rbox('#ffffff', 0, -0.045, 0.2, 0.47, 0.085, 0.4, 0.0119).geo();
  await ctx.breath?.();
  // the audience: people of people_old.js, drawn the way the campus crowd is (dress_crowd_body.js). Both rooms are ONE draw call, bent on the graphics card.
  // The few who sit next to you are swapped for the real person of the same look in the same pose, so faces and hands are whole from close by.
  const lapG = (() => {
    const h = new Fast();
    h.bx('#8d9296', 0, 0.755, 0.5, 0.32, 0.018, 0.22);
    h.quad('#3c4147', [-0.16, 0.77, 0.61], [0.16, 0.77, 0.61], [0.16, 0.97, 0.68], [-0.16, 0.97, 0.68], [0, 0, 1]);
    h.quad('#cfe3ee', [-0.15, 0.785, 0.608], [0.15, 0.785, 0.608], [0.15, 0.96, 0.672], [-0.15, 0.96, 0.672], [0, 0, -1]);
    return h.geo();
  })();
  const LOOKS = [3, 8, 16, 18, 21, 7, 31, 10, 51, 39, 44, 67]
      .slice(0, ctx.low ? 6 : 12)
      .map((n) => (ctx.low ? { like: n, bag: null, lanyard: false, print: null } : { like: n, bag: null })),
    AUD = [],
    REAL = [],
    NR = ctx.low ? 0 : 6,
    near = [],
    hz = (i, k) => {
      const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
      return s - Math.floor(s);
    };
  let bodies = null;
  const crowd = (g, list) => {
    if (!bodies) {
      bodies = makeBodies({ max: 96, looks: LOOKS.length, near: true });
      if (ctx.low) {
        bodies.most = 6;
        bodies.step = [7, 13];
      }
      /* phones: no real ones, but the six nearest get the whole far body, the melted one is for the other end of the room */ for (const n of LOOKS) {
        bodies.add(n);
        if (NR) {
          const p = realOne(n);
          p.sit = true;
          p.pose = 'sit';
          p.lookAt = 0;
          p.step(0.05);
          p.g.visible = false;
          p.g.userData.live = true;
          p.g.traverse((o) => {
            o.castShadow = false;
          });
          ctx.scene.add(p.g);
          REAL.push({ p, e: null });
        }
      }
      bodies.mesh.castShadow = false;
      bodies.mesh.name = 'audience';
      bodies.mesh.visible = false;
      ctx.scene.add(bodies.mesh);
      const put = (q, e) => {
        if (q.e) {
          bodies.shown[q.e.i] = q.e.r.on ? 1 : 0;
          q.e.real = null;
        }
        q.e = e;
        q.p.g.visible = !!e;
        if (e) {
          e.real = q;
          bodies.shown[e.i] = 0;
          q.p.g.position.set(e.x, e.y + 0.03, e.z);
          q.p.g.rotation.y = e.h;
        }
      };
      ctx.update((dt, t, P0) => {
        let any = false;
        near.length = 0;
        for (const r of AUD) {
          const on = r.g.visible && r.flag.visible;
          if (on !== r.on) {
            r.on = on;
            for (const e of r.m) {
              bodies.shown[e.i] = on ? 1 : 0;
              if (!on && e.real) put(e.real, null);
            }
          }
          if (!on) continue;
          any = true;
          for (const e of r.m) {
            e.ct += dt;
            const c = e.c;
            let u = (e.ct / c.secs) % 2;
            if (u > 1) u = 2 - u;
            u *= c.n - 1;
            const a = Math.min(c.n - 2, Math.floor(u));
            e.fa = c.at + a;
            e.fm = u - a;
            bodies.pose(e.i, e.fa, e.fa + 1, e.fm);
            if (NR && P0) {
              e.d = Math.hypot(e.x - P0.x, e.z - P0.z, e.y + 0.33 - P0.y);
              if (e.d < (e.real ? 6.5 : 5.5)) near.push(e);
            }
          }
        }
        if (NR) {
          near.sort((a, b) => a.d - b.d);
          let n = 0;
          for (const q of REAL) q.to = null;
          for (const e of near) {
            const q = REAL[e.look];
            if (n < NR && !q.to) {
              q.to = e;
              n++;
            }
          }
          for (const q of REAL) if (q.e !== q.to) put(q, q.to); /* one real person a look: the nearest of each */
          for (const q of REAL)
            if (q.e) {
              const e = q.e;
              bend(bodies.looks[e.look], q.p.bones, e.fa, e.fa + 1, e.fm, 1, 1);
              q.p.bones.lids.rotation.x = (t * 0.21 + e.i * 0.137) % 1 < 0.028 ? 0.98 : 0;
            }
        }
        bodies.mesh.visible = any;
        if (any) bodies.sent();
      });
    }
    const k0 = AUD.length * 31 + 7,
      flag = { visible: true },
      m = list.map((q, j) => {
        const n = k0 + j,
          u = hz(n, 1),
          c = CLIP[u < 0.62 ? 'sit' : u < 0.84 ? 'sitphone' : 'sittalk'],
          look = (j * 5 + k0) % LOOKS.length,
          i = bodies.slot(look),
          y = q[1] + 0.45 - 0.78,
          h = q[3] + (hz(n, 2) - 0.5) * 0.3;
        bodies.put(i, q[0], y, q[2], h);
        return {
          i,
          c,
          look,
          x: q[0],
          y,
          z: q[2],
          h,
          ct: hz(n, 3) * c.secs * 2,
          lap: c === CLIP.sit && hz(n, 4) < 0.85,
          real: null,
          r: null,
        };
      });
    const r = { g, flag, m, on: null };
    for (const e of m) e.r = r;
    AUD.push(r);
    bodies.sent();
    const laps = instances(
      lapG,
      M.fig,
      list.filter((q, j) => m[j].lap),
    );
    g.add(laps);
    return [laps, flag];
  };
  const laptop = (F, B, S, u, v, y, a, id) => {
    const h = F.h(a),
      q = F.p(u, v),
      s = Math.sin(h),
      c = Math.cos(h);
    B.copy(PR.laptop(pick(['#b9bcc0', '#3a3d42', '#8d9196'])), q[0], F.y + y, q[1], h);
    S.add(id, q[0] - s * 0.1475, F.y + y + 0.1268, q[1] - c * 0.1475, 0.322, 0.2, h, 0.32);
  };
  const monitor = (F, B, S, u, v, y, a, id) => {
    const h = F.h(a),
      q = F.p(u, v),
      s = Math.sin(h),
      c = Math.cos(h);
    B.copy(PR.monitor(0.56), q[0], F.y + y, q[1], h);
    S.add(id, q[0] + s * 0.0145, F.y + y + 0.298, q[1] + c * 0.0145, 0.538, 0.314, h);
    const k = F.p(u + Math.cos(a) * 0.27, v + Math.sin(a) * 0.27);
    B.copy(PR.keyboard(), k[0], F.y + y, k[1], h).copy(PR.mouse(), k[0] + c * 0.28, F.y + y, k[1] - s * 0.28, h);
  };
  const exitSign = (S, x, y, z, h) => S.add('exit', x, y, z, 0.42, 0.17, h);
  const boardFrame = (B, list, id, x, y, z, w, h, hd) => {
    const s = Math.sin(hd),
      c = Math.cos(hd);
    B.surface('metal')
      .rbox('#c3c7c8', x, y - h / 2 - 0.03, z, w + 0.06, h + 0.06, 0.03, 0.009, hd)
      .rbox('#aeb3b5', x + s * 0.05, y - h / 2 - 0.05, z + c * 0.05, w * 0.6, 0.014, 0.1, 0.005, hd)
      .surface();
    const tx = x + s * 0.06,
      tz = z + c * 0.06;
    ctx.rbox(tx, tz, w * 0.6, 0.1, hd, y - h / 2 - 0.06, y - h / 2 - 0.036);
    list.push({ id, x: x + s * 0.0165, y, z: z + c * 0.0165, w, h, hd, tray: [tx, y - h / 2 - 0.036, tz] });
  }; // the writing is a surface of its own: classrooms_hands.js

  const hx = [],
    env = { hx, ctx, T, PLAN, M, PI, who, inFree: free, chairG, BOARDS, wait, move }; // hands of every room, built last
  // ================================================================ lecture theatre
  const lt = (() => {
    const poly = PLAN.inset(R.lecture.poly, 0.15),
      F = new Frame(-134.75, 58.3, 44.35, -6.4, 0.07),
      c = PLAN.centre(R.lecture.poly),
      g = room('lecture', c[0], 0, c[1], 46),
      B = new Fast(),
      S = new Fast(),
      G = new Fast(),
      P = new Pics(A),
      L = new Pics(A),
      D = new Shade(),
      Mv = new Movers(14);
    const hw = (u) => 9.5 + u * 0.0405,
      N = 17,
      r0 = 34,
      dr = 1.08,
      up = 0.12,
      at = (r, f) => [-24 + r * Math.cos(f), r * Math.sin(f)],
      aisle = 0.135,
      fmax = (r, pad = 0) => {
        let u = r - 24;
        for (let k = 0; k < 3; k++) u = -24 + r * Math.cos(Math.asin((hw(u) - pad) / r));
        return Math.asin((hw(u) - pad) / r);
      },
      w2 = (q) => F.p(q[0], q[1]),
      CEIL = 4.42,
      WOOD = ['#b98a58', '#a97a4a', '#c79a68', '#b08152'],
      DARK = '#33302e';
    // shell: walls and a planted roof (it stands in the west courtyard). Always there, also when the room is not drawn
    const [nw, ne, se, sw] = poly;
    wall(ctx, S, nw, ne, 0, 4.6, 0.3, '#8f9492', [[5.4, 7.8, 2.4]]);
    wall(ctx, S, sw, se, 0, 4.6, 0.3, '#8f9492');
    wall(ctx, S, nw, sw, 0, 4.6, 0.3, '#8f9492');
    S.flat('#7f8b77', PLAN.inset(poly, -0.15), 4.93);
    S.flat(DARK, poly, 4.6, -1);
    PLAN.B1.courts[0].length &&
      [
        [-122, 53],
        [-115, 60],
        [-108, 51],
        [-100, 57],
        [-97, 48.5],
        [-117, 50],
      ].forEach(([x, z], i) => {
        S.bx('#d9dbd6', x, 4.9, z, 5.2, 0.42, 2.6, 0.14);
        for (let k = 0; k < 9; k++)
          S.add(
            new T.IcosahedronGeometry(0.55 + rn() * 0.5, 1),
            ['#5e7d45', '#6f9150', '#4c6b3a'][(k + i) % 3],
            x - 2.1 + (k % 5) * 1.05,
            5.45,
            z - 0.6 + (k % 2) * 1.1,
          );
      });
    const lim = '#b4cc2f',
      shell = S.mesh(painted({ roughness: 0.9 }, 0.8));
    ctx.scene.add(shell);
    ctx.floor(poly, 0.07, { ceil: CEIL, name: 'LT1' });
    B.flat('#4b4a4c', [F.p(0.5, -hw(0)), F.p(29.9, -hw(29.9)), F.p(29.9, hw(29.9)), F.p(0.5, hw(0))], 0.07);
    B.flat('#8f8c86', [F.p(29.9, -hw(29.9)), ne, se, F.p(29.9, hw(29.9))], 0.074);
    B.flat('#3b3836', [F.p(0.5, -hw(0)), F.p(29.9, -hw(29.9)), F.p(29.9, hw(29.9)), F.p(0.5, hw(0))], CEIL + 0.06, -1);
    B.flat('#b9b7b0', [F.p(30.1, -hw(30)), ne, se, F.p(30.1, hw(30))], CEIL + 0.05, -1);
    // raked floor
    const seats = [],
      sockets = [],
      glowL = new T.MeshBasicMaterial({ vertexColors: true }),
      slabs = [];
    for (let i = 0; i < N; i++) {
      const r = r0 + dr * i,
        q = r + dr,
        y = up * i,
        fa = fmax(r),
        fb = fmax(q),
        n = 10,
        a = [],
        b = [];
      for (let k = 0; k <= n; k++) {
        a.push(at(r, -fa + (2 * fa * k) / n));
        b.push(at(q, -fb + (2 * fb * k) / n));
      }
      const p3 = (e, h) => F.p3(e[0], h, e[1]);
      if (i)
        for (let k = 0; k < n; k++) {
          B.quad('#525053', p3(a[k], y), p3(a[k + 1], y), p3(b[k + 1], y), p3(b[k], y), [0, 1, 0]);
          B.quad('#2f2e30', p3(a[k], y - up), p3(a[k + 1], y - up), p3(a[k + 1], y), p3(a[k], y), [-F.e[0], 0, -F.e[1]]);
        }
      if (i) ctx.floor([...a.map(w2), ...b.reverse().map(w2)], F.y + y, { ceil: CEIL }); // seats in three blocks, a long desk in front of each
      const blocks = [
        [-fmax(r + 0.6, 0.42), -aisle - 0.84 / r],
        [-aisle + 0.84 / r, aisle - 0.84 / r],
        [aisle + 0.84 / r, fmax(r + 0.6, 0.42)],
      ];
      blocks.forEach(([f0, f1], bi) => {
        const m = Math.max(2, Math.round(((f1 - f0) * r) / 1.9)),
          rd = r + 0.17;
        for (let k = 0; k < m; k++) {
          const fa2 = f0 + ((f1 - f0) * k) / m,
            fb2 = f0 + ((f1 - f0) * (k + 1)) / m,
            mid = at(rd, (fa2 + fb2) / 2),
            len = (fb2 - fa2) * rd + 0.01,
            rot = -(fa2 + fb2) / 2 + PI / 2;
          F.bx(B, k % 2 ? '#cfae80' : '#c9a777', mid[0], y + 0.71, mid[1], len, 0.03, 0.36, rot);
          const fr = at(rd - 0.15, (fa2 + fb2) / 2);
          F.bx(B, WOOD[(k + i) % 4], fr[0], y + 0.02, fr[1], len, 0.69, 0.025, rot, 0.55);
        }
        for (const f of [f0, f1]) {
          const e = at(rd + 0.02, f);
          F.bx(B, '#3a3a3c', e[0], y, e[1], 0.04, 0.73, 0.36, -f + PI / 2, 0.6);
        }
        const cnt = Math.floor(((f1 - f0) * (r + 0.72)) / 0.6),
          st = (f1 - f0) / cnt;
        for (let k = 0; k < cnt; k++) {
          const f = f0 + st * (k + 0.5),
            s = at(r + 0.74, f),
            w = F.p(s[0], s[1]);
          seats.push([w[0], F.y + y, w[1], F.h(PI + f), i, bi, k, cnt]);
          if (k % 3 === 1) {
            const o = at(rd + 0.12, f + st / 2),
              z = F.p(o[0], o[1]);
            sockets.push([z[0], z[1], i]);
            P.add('sock', z[0], F.y + y + 0.743, z[1], 0.09, 0.09, F.h(f), PI / 2);
          }
        }
        const ring = (r1, r2) => {
          const e = [];
          for (let j = 0; j <= 4; j++) e.push(at(r1, f0 + ((f1 - f0) * j) / 4));
          for (let j = 4; j >= 0; j--) e.push(at(r2, f0 + ((f1 - f0) * j) / 4));
          return e.map(w2);
        };
        for (let j = 0; j < 4; j++) {
          const g0 = f0 + ((f1 - f0) * j) / 4,
            g1 = f0 + ((f1 - f0) * (j + 1)) / 4,
            q4 = (r1, r2) => [at(r1, g0), at(r1, g1), at(r2, g1), at(r2, g0)].map(w2);
          ctx.solid(q4(r + 0.0, r + 0.35), F.y + y + 0.7, F.y + y + 0.742, false);
        }
        ctx.solid(ring(r + 0.84, r + 0.98), F.y + y, F.y + y + 0.92, false);
      });
      for (const s of [-1, 1]) {
        const e = at(r + 0.02, s * aisle);
        F.bx(G, i % 1 ? '#fff' : '#ffd9a0', e[0], y - 0.035, e[1], 1.5, 0.02, 0.012, -s * aisle + PI / 2);
      }
    }
    const top = up * N,
      rb = r0 + dr * N,
      fb = fmax(rb),
      back = [];
    for (let k = 0; k <= 10; k++) back.push(at(rb, -fb + (2 * fb * k) / 10));
    const bp = [...back, [29.95, hw(30)], [29.95, -hw(30)]];
    for (let k = 0; k < 10; k++) {
      const a = back[k],
        b = back[k + 1];
      B.quad(
        '#525053',
        F.p3(a[0], top, a[1]),
        F.p3(b[0], top, b[1]),
        F.p3(29.95, top, b[1] * 1.01),
        F.p3(29.95, top, a[1] * 1.01),
        [0, 1, 0],
      );
      B.quad('#2f2e30', F.p3(a[0], top - up, a[1]), F.p3(b[0], top - up, b[1]), F.p3(b[0], top, b[1]), F.p3(a[0], top, a[1]), [
        -F.e[0],
        0,
        -F.e[1],
      ]);
    }
    ctx.floor(bp.map(w2), F.y + top, { ceil: CEIL });
    for (const s of [-1, 1]) {
      const a = at(r0, s * aisle),
        b = at(rb, s * aisle),
        p = F.p3(a[0], 0, a[1]),
        q = F.p3(b[0], top, b[1]);
      ctx.ramp(p, q, 1.62);
    }
    const seatC = (i) => (seats[i][4] % 5 === 4 ? '#8fa335' : ['#474d57', '#424852', '#4d535d'][i % 3]),
      pans = instances(panG, M.fig, seats, seatC);
    g.add(instances(seatG, M.fig, seats, seatC), pans);
    // side walls: wood slats over the seats, smooth splayed panels by the stage
    for (const s of [-1, 1]) {
      for (let u = 8.6; u < 29.7; u += 0.17) {
        const i = Math.max(0, (u - 9) / dr),
          y = Math.min(top, i * up) + 0.08;
        F.bx(B, WOOD[Math.floor(rn() * 4)], u, y, s * (hw(u) - 0.05), 0.105, 4.1 - y, 0.07, 0, 0.72, 1);
      }
      F.bx(B, '#2a2220', 19, 0.03, s * (hw(19) + 0.02), 21.6, 4.3, 0.05, -s * 0.0405, 1);
      for (let k = 0; k < 4; k++) {
        const u = 2.3 + k * 1.55;
        if (s < 0 && k > 1) continue;
        F.bx(B, WOOD[k % 4], u, 0.1, s * (hw(u) - 0.34), 1.5, 4, 0.06, s * 0.3, 0.8);
      }
    }
    // the wall with the two screens
    F.bx(B, '#2a2220', 4.8, 0.03, hw(4.8) + 0.02, 7.8, 4.35, 0.05, -0.0405, 1);
    F.bx(B, '#2a2220', 3.1, 0.03, -hw(3.1) - 0.02, 4, 4.35, 0.05, 0.0405, 1);
    F.bx(B, '#8d8478', 1.2, 0, 0, 0.2, 4.45, 19.4, 0, 0.8);
    F.solid(ctx, 0.9, 0, 0.9, 19.6, 0, 4.4, true);
    F.bx(B, '#1d1e20', 1.33, 0, 0, 0.05, 0.95, 13.4);
    for (let k = -5; k <= 5; k++) F.bx(B, WOOD[(k + 8) % 4], 1.36, 0.95, k * 1.3, 0.05, 0.1, 1.26);
    F.bx(B, '#8d6a45', 4, 0, 0, 5, 0.16, 13.6, 0, 0.7);
    ctx.floor([F.p(1.5, -6.8), F.p(6.5, -6.8), F.p(6.5, 6.8), F.p(1.5, 6.8)], F.y + 0.16, { ceil: CEIL });
    const scT = canvas(1024, 576, SLIDES[0]),
      sc = new Pics(null);
    for (const s of [-1, 1]) {
      const q = F.p(1.42, s * 3.3);
      sc.add('', q[0], 2.66, q[1], 5.5, 3.09, F.h(0));
      F.bx(B, '#17181a', 1.36, 1.06, s * 3.3, 0.06, 3.2, 5.64);
      F.bx(B, '#eeeeea', 1.45, 4.2, s * 3.3, 0.16, 0.14, 5.8);
    }
    const scM = new T.MeshBasicMaterial({ map: scT });
    g.add(sc.mesh(scM));
    // lectern, board, clock
    const desk = [4.6, 5.2];
    F.bx(B, '#e6e6e2', desk[0], 0.16, desk[1], 0.7, 0.92, 1.5, 0, 0.7);
    F.bx(B, WOOD[0], desk[0], 1.08, desk[1], 0.8, 0.05, 1.6);
    F.solid(ctx, desk[0], desk[1], 0.8, 1.6, 0, 1.13);
    monitor(F, B, L, desk[0], desk[1] - 0.35, 1.13, 0, 'slides');
    B.surface('metal')
      .tube(
        '#26282b',
        [
          [0.18, 1.13, 0.62],
          [0.18, 1.3, 0.62],
          [0.12, 1.42, 0.6],
          [0.0, 1.47, 0.58],
        ].map(([a, b, c]) => F.p3(desk[0] + a, b, desk[1] + c)),
        0.0055,
        { seg: 8 },
      )
      .surface('rubber')
      .ball('#111214', ...F.p3(desk[0] - 0.02, 1.47, desk[1] + 0.576), [0.024, 0.024, 0.024])
      .surface();
    D.add(...F.p3(desk[0], 0.17, desk[1]), 0.8, 1.6, F.ry);
    {
      const q = F.p(29.78, 0);
      P.add('clock', q[0], 3.92, q[1], 0.62, 0.62, F.h(PI));
    } // one clock for the lecturer to ignore
    const cq = F.p(1.48, 7.6);
    P.add('clock', cq[0], 3.3, cq[1], 0.7, 0.7, F.h(0));
    const hands = new T.BufferGeometry();
    hands.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(36), 3));
    const handM = new T.Mesh(hands, new T.MeshBasicMaterial({ color: '#17191b', side: T.DoubleSide }));
    handM.frustumCulled = false;
    g.add(handM);
    const setHands = (min) => {
      const h = F.h(0),
        rx = Math.cos(h),
        rz = -Math.sin(h),
        p = hands.attributes.position;
      [
        [((min / 60) % 12) / 12, 0.17, 0.02],
        [(min % 60) / 60, 0.27, 0.013],
      ].forEach(([k, l, w], j) => {
        const a = k * 2 * PI,
          dx = Math.sin(a),
          dy = Math.cos(a),
          pt = (s, e) => [dx * e + dy * w * s, dy * e - dx * w * s],
          C = [pt(-1, -0.05), pt(1, -0.05), pt(1, l), pt(-1, l)];
        [0, 1, 2, 0, 2, 3].forEach((q, i) =>
          p.setXYZ(j * 6 + i, cq[0] + rx * C[q][0] + Math.sin(h) * 0.012, 3.3 + C[q][1], cq[1] + rz * C[q][0] + Math.cos(h) * 0.012),
        );
      });
      p.needsUpdate = true;
    };
    // ceiling: pale rafts with lines of light between them, air vents with paper ribbons
    const rib = new Fast();
    for (let k = 0; k < 7; k++) {
      const u = 5.6 + k * 3.55,
        hwu = hw(u) - 0.9;
      F.bx(B, k % 2 ? '#a68a68' : '#b29571', u, 4.24, 0, 2.9, 0.09, hwu * 2);
      F.bx(G, '#fff3dd', u + 1.76, 4.27, 0, 0.16, 0.04, hwu * 2 - 0.6);
      for (const s of [-1, 1]) {
        F.bx(B, '#4a4b4c', u, 4.225, s * 4.6, 0.3, 0.03, 2.4);
        for (let j = 0; j < 4; j++)
          for (let e = 0; e < 5; e++) {
            const v = s * 4.6 - 0.9 + j * 0.6;
            F.bx(rib, j % 2 ? '#f2f5f4' : '#cfe26a', u, 4.13 - e * 0.09, v, 0.003, 0.092, 0.03);
          }
      }
    }
    const ribM = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
      wind = { value: 1 };
    ribM.onBeforeCompile = (s) => {
      s.uniforms.uTime = ctx.U.time;
      s.uniforms.wind = wind;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime,wind;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nfloat q=max(0.,4.22-position.y);transformed.x+=q*wind*(.75+.35*sin(uTime*9.+position.z*7.+q*9.));transformed.y+=q*q*wind*.75;',
        );
    };
    g.add(rib.mesh(ribM, false));
    for (const s of [-1, 1]) {
      F.bx(B, '#e9eaea', 12.5, 3.86, s * 3.3, 0.5, 0.18, 0.42);
      F.bx(B, '#8e9294', 12.5, 4.04, s * 3.3, 0.05, 0.3, 0.05);
      F.bx(G, '#dff0ff', 12.24, 3.92, s * 3.3, 0.02, 0.07, 0.07);
    }
    // the wall to the foyer with two doors at the top of the aisles
    const dv = 7.33,
      z0 = hw(30) - 0.05,
      _ = wall(ctx, B, F.p(30, -z0), F.p(30, z0), F.y, 4.4, 0.24, '#a9a69e', [
        [z0 - dv - 1.15, z0 - dv + 1.15, 4.18],
        [z0 + dv - 1.15, z0 + dv + 1.15, 4.18],
      ]);
    for (let k = 0; k < 12; k++) {
      const v = -5.5 + k;
      F.bx(B, k % 4 === 1 ? '#9fb23c' : ['#7e8387', '#6f7478'][k % 2], 29.84, top + 0.25, v, 0.06, 1.35, 0.96);
    }
    for (const s of [-1, 1]) {
      const v = s * dv;
      F.bx(B, '#a9a69e', 30, 0, v, 0.24, top, 2.32);
      ctx.floor([F.p(29.5, v - 1.15), F.p(30.75, v - 1.15), F.p(30.75, v + 1.15), F.p(29.5, v + 1.15)], F.y + top, { ceil: CEIL });
      for (let i = 0; i < 13; i++)
        F.bx(B, i % 2 ? '#8a8882' : '#97958e', 30.36 + i * 0.4 + (i ? 0.2 : 0), 0, v, i ? 0.4 : 0.8, top * (1 - i / 13), 2.3, 0, 0.9);
      ctx.ramp(F.p3(30.72, top, v), F.p3(35.9, 0, v), 2.3);
      for (const e of [-1, 1]) {
        F.bx(B, '#33363a', 33.2, 0, v + e * 1.2, 0.02, 0.02, 0.02);
        const a = F.p3(30.3, top + 0.92, v + e * 1.17),
          b = F.p3(35.9, 0.92, v + e * 1.17);
        B.bar('#c9cbcb', new T.Vector3(...a), new T.Vector3(...b), 0.026, 8);
        for (let k = 0; k < 5; k++) F.bx(B, '#8e9294', 30.5 + k * 1.33, top * (1 - k / 4), v + e * 1.17, 0.03, 0.92, 0.03);
        const q = [F.p(30.1, v + e * 1.2), F.p(36, v + e * 1.2)];
        ctx.wall(...q[0], ...q[1], 0.08, 0, 3.2, false);
        F.bx(B, '#8a5f38', 29.2, top, v + e * 1.62, 0.9, 2.08, 0.05, e * 0.12);
      }
      const q = F.p(29.86, v);
      exitSign(L, q[0], top + 2.24, q[1], F.h(PI));
    }
    // foyer: big letters, notice board, benches, glass front
    const lt1 = (u, y, v, h, d) => F.bx(B, lim, 30.18, y, v, 0.1, h, d);
    lt1(0, 1.4, 2.3, 2.3, 0.42);
    lt1(0, 1.4, 1.75, 0.42, 1.5);
    lt1(0, 1.4, -0.15, 2.3, 0.42);
    lt1(0, 3.28, -0.15, 0.42, 1.6);
    lt1(0, 1.4, -2, 2.3, 0.42);
    lt1(0, 3.2, -1.72, 0.32, 0.5);
    for (const v of [-2.8, 2.8]) {
      F.bx(B, WOOD[1], 39.5, 0.4, v, 0.5, 0.06, 2.6);
      for (const e of [-1, 1]) F.bx(B, '#2f3336', 39.5, 0, v + e, 0.4, 0.4, 0.06);
      F.solid(ctx, 39.5, v, 0.5, 2.6, 0, 0.46);
      D.add(...F.p3(39.5, 0.012, v), 0.5, 2.6, F.ry);
    }
    for (let k = 0; k < 24; k++) F.bx(B, WOOD[Math.floor(rn() * 4)], 30.17, 0, -5.9 + k * 0.513, 0.07, 0.86, 0.47, 0, 0.75);
    {
      const u = 33.4;
      F.bx(B, '#d8d8d2', u, 0, 0, 1.1, 0.9, 1.6, 0, 0.7);
      F.bx(B, '#c9b48c', u, 0.9, 0, 1, 0.03, 1.5);
      for (let k = 0; k < 5; k++)
        F.bx(
          B,
          k % 2 ? '#a9c3c6' : '#f1ede3',
          u + 0.03 * k,
          0.93 + k * 0.09,
          0.05 - k * 0.04,
          0.62 - k * 0.07,
          0.085,
          0.95 - k * 0.12,
          k * 0.06,
        );
      for (const [a, b] of [
        [0.38, 0.6],
        [-0.36, -0.58],
        [0.4, -0.55],
      ])
        F.bx(B, '#d8bf95', u + a, 0.93, b, 0.16, 0.14 + a * 0.2, 0.2);
      F.solid(ctx, u, 0, 1.15, 1.65, 0, 1.4);
      D.add(...F.p3(u, 0.012, 0), 1.1, 1.6, F.ry);
    }
    for (const v of [-4.9, 4.9]) {
      const q = F.p(31.1, v);
      B.cyl('#e6e6e0', q[0], F.y, q[1], 0.27, 0.55, 0.36, 16);
      B.cyl('#4a3a2a', q[0], F.y + 0.53, q[1], 0.33, 0.03, 0.33, 14);
      for (let k = 0; k < 15; k++) {
        const a = k * 2.4,
          l = 0.7 + (k % 4) * 0.22;
        const o = new T.Vector3(q[0], F.y + 0.5, q[1]),
          m = new T.Vector3(q[0] + Math.cos(a) * l * 0.3, F.y + 0.5 + l, q[1] + Math.sin(a) * l * 0.3),
          e = new T.Vector3(q[0] + Math.cos(a) * l * 0.75, F.y + 0.45 + l * 0.95, q[1] + Math.sin(a) * l * 0.75);
        B.bar('#4f7a3c', o, m, 0.05, 4, 0.045);
        B.bar('#6b9a48', m, e, 0.045, 4, 0.004);
      }
      ctx.disc(q[0], q[1], 0.4, 0, 1.2);
      D.add(q[0], F.y + 0.012, q[1], 0.6, 0.6);
    }
    for (const v of [-6, 6]) F.bx(B, lim, 38.6, 0.003, v, 7.5, 0.004, 0.14);
    const nb = 38;
    F.bx(B, '#7b5b3c', nb, 0.95, hw(nb) - 0.12, 4.6, 1.5, 0.06, -0.0405);
    ['p0', 'p1', 'p3', 'p2'].forEach((id, i) => {
      const u = nb - 1.7 + i * 1.12,
        q = F.p(u, hw(u) - 0.17);
      P.add(id, q[0], 1.75, q[1], id === 'p3' ? 1.2 : 0.78, id === 'p3' ? 0.85 : 1.1, F.h(-PI / 2), 0, (rn() - 0.5) * 0.06);
    });
    F.bx(B, '#e8e9e7', nb, 0, -hw(nb) + 0.35, 0.42, 1.1, 0.4, 0, 0.7);
    F.bx(B, '#3d7f9c', nb, 1.1, -hw(nb) + 0.35, 0.36, 0.06, 0.34);
    F.solid(ctx, nb, -hw(nb) + 0.35, 0.5, 0.5, 0, 1.2);
    const E = Math.hypot(se[0] - ne[0], se[1] - ne[1]),
      GL = new Fast(),
      doors = [
        [4.6, 7.4, 2.5],
        [15.8, 18.6, 2.5],
      ],
      ew = wall(ctx, new Fast(), ne, se, 0.03, 4.4, 0.12, '#fff', doors);
    for (let s = 0; s <= E; s += 1.4) {
      const q = ew.at(s);
      if (doors.some((d) => s > d[0] + 0.1 && s < d[1] - 0.1)) continue;
      B.bx('#2b2f32', q[0], 0.03, q[1], 0.06, 4.4, 0.12, ew.ry);
    }
    B.bx('#2b2f32', ...[ew.at(E / 2)].map((q) => [q[0], 2.5, q[1]])[0], E, 0.08, 0.12, ew.ry);
    let s0 = 0;
    for (const [a, b] of [...doors, [E, E]]) {
      const q = ew.at((s0 + a) / 2);
      GL.bx('#fff', q[0], 0.07, q[1], a - s0, 2.5, 0.02, ew.ry);
      s0 = b;
    }
    {
      const q = ew.at(E / 2);
      GL.bx('#fff', q[0], 2.6, q[1], E, 1.8, 0.02, ew.ry);
    }
    g.add(GL.mesh(M.glass, false));
    for (const s of [-1, 1]) {
      F.bx(B, '#8b8780', 38, 0, s * (hw(38) + 0.03), 16, 4.4, 0.04, -s * 0.0405, 0.8, 1);
      for (let u = 31; u < 42.6; u += 0.42) F.bx(B, WOOD[Math.floor(rn() * 4)], u, 2.55, s * (hw(u) - 0.02), 0.2, 1.8, 0.06, 0, 1, 1);
    }
    for (let k = 0; k < 4; k++) for (const v of [-7, 0, 7]) F.bx(G, '#fffaf0', 32.6 + k * 3, CEIL + 0.02, v, 0.18, 0.03, 3.4);
    // the foyer in use: timber fins under the ceiling, last term's drawings, a tea break, a place to sit and wait
    for (let k = 0; k < 15; k++) F.bx(B, WOOD[(k * 3) % 4], 31.3 + k * 0.78, CEIL - 0.36, 0, 0.05, 0.28, 2 * hw(31) - 0.5, 0, 0.85);
    for (const v of [-6.5, 0, 6.5]) F.bx(B, '#6f7478', 36.8, CEIL - 0.08, v, 11.2, 0.05, 0.05);
    for (const [u, v, set] of [
      [36.6, -2.9, ['panel', 's0', 's5', 'p0']],
      [36.6, 2.9, ['s3', 'panel', 'p1', 's4']],
    ]) {
      F.bx(B, '#e9e7df', u, 0.55, v, 2.6, 1.55, 0.05);
      for (const e of [-1, 1]) {
        F.bx(B, '#33363a', u + e * 1.33, 0, v, 0.05, 2.14, 0.07);
        F.bx(B, '#33363a', u + e * 1.33, 0, v, 0.07, 0.04, 0.6);
      }
      F.bx(B, '#33363a', u, 2.1, v, 2.7, 0.04, 0.07);
      for (const f of [-1, 1])
        set.forEach((id, i) => {
          const x = u + f * [-0.86, -0.22, 0.32, 0.92][i],
            q = F.p(x, v + f * 0.032);
          P.add(
            set[f > 0 ? i : 3 - i],
            q[0],
            F.y + (i % 2 ? 1.38 : 1.32),
            q[1],
            set[f > 0 ? i : 3 - i] === 'panel' ? 0.68 : 0.42,
            set[f > 0 ? i : 3 - i] === 'panel' ? 0.96 : 0.6,
            F.h(f > 0 ? PI / 2 : -PI / 2),
            0,
            (((i * 5) % 3) - 1) * 0.015,
          );
        });
      F.solid(ctx, u, v, 2.7, 0.2, 0, 2.1);
      D.add(...F.p3(u, 0.012, v), 2.6, 0.5, F.ry);
    }
    {
      const u = 41.9,
        v = 0.4;
      F.bx(B, '#f4f2ea', u, 0, v, 0.72, 0.74, 2.7, 0, 0.8);
      F.bx(B, '#fffdf6', u, 0.74, v, 0.8, 0.025, 2.8);
      F.solid(ctx, u, v, 0.8, 2.8, 0, 0.766);
      D.add(...F.p3(u, 0.012, v), 0.8, 2.7, F.ry);
      const cup = (a, b, y, c = '#fbfaf5') => {
        const q = F.p(u + a, v + b);
        B.cyl(c, q[0], F.y + 0.765 + y, q[1], 0.03, 0.075, 0.04, 8);
      };
      for (const b of [-1.1, -0.72]) {
        const q = F.p(u + 0.12, v + b);
        B.surface('brushed')
          .lathe(
            '#c6cbcc',
            [
              [0, 0.05],
              [0.12, 0.05],
              [0.126, 0.056],
              [0.126, 0.37],
              [0.12, 0.378],
              [0, 0.38],
            ],
            q[0],
            F.y + 0.765,
            q[1],
          )
          .lathe(
            '#c6cbcc',
            [
              [0.128, 0.36],
              [0.132, 0.366],
              [0.12, 0.4],
              [0.05, 0.43],
              [0, 0.434],
            ],
            q[0],
            F.y + 0.765,
            q[1],
          )
          .surface('plastic')
          .ball('#26292c', q[0], F.y + 1.205, q[1], 0.017);
        for (let k = 0; k < 3; k++)
          B.cyl('#26292c', q[0] + Math.cos(k * 2.1) * 0.09, F.y + 0.765, q[1] + Math.sin(k * 2.1) * 0.09, 0.012, 0.055, 0.01, 8);
        B.surface();
        ctx.disc(q[0], q[1], 0.13, F.y + 0.8, F.y + 1.16);
      }
      void cup;
      F.bx(B, '#8a5f38', u, 0.765, v + 0.45, 0.4, 0.02, 0.5);
      F.bx(B, '#e9dcc3', u, 0.765, v + 0.95, 0.34, 0.06, 0.26, 0.2);
      F.bx(B, '#fbfaf5', u - 0.32, 0.765, v + 1.2, 0.02, 0.2, 0.28, 0, 1);
      for (let k = 0; k < 4; k++) F.bx(B, '#fff', u + 0.05, 0.765 + k * 0.012, v + 1.2, 0.16, 0.011, 0.16, k * 0.2);
    }
    {
      const u = 39.6,
        v = 9.1;
      B.cyl('#5a7a6a', ...F.p3(u, 0.006, v), 1.55, 0.012, 1.55, 28);
      hx.poufs = [
        [-0.75, -0.5, '#b4cc2f', 0.42],
        [0.7, -0.65, '#e8e4d8', 0.36],
        [0.15, 0.85, '#474d57', 0.42],
      ].map(([a, b, c, q]) => [...F.p(u + a, v + b), c, q]);
      const p = F.p(u, v);
      B.cyl('#c7a072', p[0], F.y + 0.44, p[1], 0.27, 0.03, 0.27, 18);
      B.cyl('#33363a', p[0], F.y + 0.02, p[1], 0.025, 0.42, 0.025, 6);
      ctx.disc(p[0], p[1], 0.25, 0, 0.5);
      F.bx(B, '#2b4d8c', u + 0.05, 0.47, v, 0.2, 0.025, 0.28, 0.4);
    }
    {
      const u = 34.9,
        v = -4.5;
      F.bx(B, '#26282b', u, 0, v, 0.5, 0.03, 0.7);
      F.bx(B, '#26282b', u, 0.03, v, 0.07, 1.95, 0.86);
      const q = F.p(u + 0.045, v);
      P.add('p3', q[0], F.y + 1.42, q[1], 0.8, 0.565, F.h(0));
      P.add('p1', q[0], F.y + 0.72, q[1], 0.5, 0.7, F.h(0));
      F.solid(ctx, u, v, 0.5, 0.9, 0, 2);
      D.add(...F.p3(u, 0.012, v), 0.5, 0.8, F.ry);
    }
    for (const v of [-5.2, 6.1]) F.bx(B, '#3a3c3e', 41.7, 0.004, v, 1.5, 0.008, 2.6);
    {
      const q = F.p(42.2, -8.6);
      B.cyl('#8f9597', q[0], F.y, q[1], 0.17, 0.55, 0.17, 12);
      B.cyl('#26292c', q[0], F.y + 0.55, q[1], 0.17, 0.02, 0.14, 12);
      ctx.disc(q[0], q[1], 0.16, 0, 0.09);
      hx.stand = q;
    }
    // by the front door: air conditioning and the way out
    const acq = F.p(8.05, -hw(8) + 0.17);
    B.bx('#d3d5d4', acq[0], 1.2, acq[1], 0.36, 0.3, 0.05, F.h(PI / 2));
    P.add('ac', acq[0] + Math.sin(F.h(PI / 2)) * 0.03, 1.35, acq[1] + Math.cos(F.h(PI / 2)) * 0.03, 0.33, 0.235, F.h(PI / 2));
    {
      const q = F.p(6.3, -hw(6) + 0.2);
      exitSign(L, q[0], 2.62, q[1], F.h(PI / 2));
      F.bx(B, '#8a5f38', 5.0, 0, -hw(5) + 0.75, 1.15, 2.35, 0.05, 1.35);
      F.bx(B, '#8a5f38', 7.6, 0, -hw(7.6) + 0.75, 1.15, 2.35, 0.05, 1.79);
    }
    // the audience in class hours, and lamps
    const taken = seats.filter((q, i) => {
        const [, , , , row, bi, k, cnt] = q;
        const p = row > 11 ? 0.15 : row < 2 ? 0.05 : 0.11;
        return rn() < p && !(bi === 1 && k < 3 && row > 2 && row < 7) && !(row === 15 && k < 6) && !(row < 2 && bi === 1);
      }),
      people = crowd(g, taken);
    const lamps = [
      [5.5, -4, 30],
      [5.5, 4, 30],
      [13, -5, 26],
      [13, 5, 26],
      [20, -5, 26],
      [20, 5, 26],
      [27, 0, 26],
      [36, -5, 24],
      [36, 5, 24],
    ].map(([u, v, p]) => {
      const q = F.p(u, v);
      ctx.lamp(q[0], 3.9, q[1], p, 17, u > 30 ? '#fff2de' : '#ffdfb2');
      return [ctx.lamps[ctx.lamps.length - 1], p];
    });
    g.add(B.mesh(M.paint, false), G.mesh(glowL, false), P.mesh(M.pics), L.mesh(M.lit), D.mesh(), Mv.m);
    // ---- what happens here
    const ctl = {
      man: 0,
      k: 0,
      fade: [1, 1],
      step: (d) => {
        if (now && inClass(now)) {
          slide = (slide + d + 6) % 6;
          slideT = 0;
          return true;
        }
        ctl.k = (ctl.k + d + 7) % 7;
        ctl.man = 90;
        return false;
      },
      get ac() {
        return acT;
      },
      set ac(v) {
        setAC(v);
      },
    };
    let slide = 0,
      slideT = 0,
      shown = '',
      acT = 19,
      acEnd = 0,
      minute = -1;
    const paint = (id, f) => {
        if (shown === id) return;
        shown = id;
        const k = scT.image.getContext('2d');
        k.save();
        f(k, 1024, 576);
        k.restore();
        scT.needsUpdate = true;
      },
      setAC = (t) => {
        acT = t;
        A.draw('ac', (k, w, h) => AC(k, w, h, t));
      };
    ctx.update((dt, t, P0, S0) => {
      now = S0;
      if (acEnd && t > acEnd) {
        acEnd = 0;
        setAC(19);
      }
      wind.value += ((acT < 21 ? 1 : 0.12) - wind.value) * Math.min(1, dt * 1.2);
      if (!g.visible) return;
      const on = inClass(S0),
        h = S0.min / 60;
      for (const m of people) m.visible = on;
      if (on) {
        slideT += dt;
        if (slideT > 22) {
          slideT = 0;
          slide = (slide + 1) % 6;
        }
        const k = h > (free(S0) ? 12.4 : 17.2) ? 6 : slide;
        paint('s' + k, SLIDES[k]);
      } else if (ctl.man > 0) {
        ctl.man -= dt;
        paint('s' + ctl.k, SLIDES[ctl.k]);
      } else paint('idle', (k, a, b) => IDLE(k, a, b));
      lamps.forEach(([l, p], i) => {
        l.power = p * (on ? 0.8 : h > 22 || h < 7 ? 0.45 : 1) * (i < 2 ? ctl.fade[0] : i < 7 ? ctl.fade[1] : 1);
      });
      const m = Math.floor(S0.min);
      if (m !== minute) {
        minute = m;
        setHands(m);
      }
    });
    const inRow = (row, bi, f) => {
        const l = seats.filter((q) => q[4] === row && q[5] === bi);
        return l[f < 0 ? l.length + f : f];
      },
      aisleAt = (row, s) => {
        const r = r0 + dr * row + 0.55,
          q = at(r, s * aisle);
        return [...F.p3(q[0], ((r - r0) / dr) * up, q[1])];
      };
    {
      const q = aisleAt(4, -1);
      ctx.place('lecture', q[0], q[1], q[2], F.h(PI));
    }
    {
      const q = F.p3(39.75, 0, 9.95),
        w = F.p3(39.6, 0, 9.1);
      who({
        at: q,
        h: Math.atan2(w[0] - q[0], w[2] - q[2]),
        look: { like: 20, sex: 'f', hair: 'bob' },
        seat: 0.42,
        pose: 'sit',
        name: 'Siew Ling, early for once',
        hours: [8.5, 17],
        lines: [
          'I came forty minutes early. The door is open but it feels illegal.',
          'LT1 is freezing. Outside here is the correct temperature.',
          'You doing Theory also? Did you read? Same.',
        ],
      });
      const p = F.p3(40.7, 0, 1.3);
      who({
        at: p,
        h: F.h(0),
        look: 21,
        pose: 'talk',
        name: 'Hariz, guarding the curry puffs',
        hours: [9, 17],
        lines: [
          'They told me to stand here. They did not say I cannot eat.',
          'Two trays came. One tray is "missing". Do not look at me.',
          'If anybody asks, you are a visiting lecturer.',
        ],
      });
    }
    const st = F.p3(5.6, 0.16, 0.2);
    who(
      {
        at: st,
        h: F.h(0),
        look: 'prof',
        pose: 'talk',
        name: 'Dr Quah',
        hours: [8, 18],
        lines: [
          'One more slide. Then really, one more slide.',
          'This detail is not in the exam. It is in life.',
          'We have five minutes left, so let us start the main part.',
          'The column is not decoration. Okay, sometimes it is decoration.',
          'If you photograph the slide, please also look at the slide.',
          'I see we are over time. I will speak faster.',
        ],
        talk: async (api) => {
          const a = await api.ask('Dr Quah', 'Yes? Quickly, I still have forty slides and nine minutes.', [
            ['Will this be in the exam?', 'exam'],
            ['Which building should I visit?', 'visit'],
            ['Class ended already, prof', 'time'],
          ]);
          if (a === 'exam') {
            api.fx({ sanity: -2 });
            await api.talk('Dr Quah', 'Everything is in the exam. Next slide.');
          }
          if (a === 'visit') {
            api.fx({ sanity: 6 });
            await api.talk('Dr Quah', 'The one you walk past every day. Stand under it when it rains. Tell me where the water goes.');
          }
          if (a === 'time') {
            const late = !inClass(api.S) || api.hour % 1 > 0.8;
            api.fx({ sanity: late ? 5 : -1 });
            await api.talk(
              'Dr Quah',
              late ? 'Ah. Then this is the last slide. The next one is also the last slide.' : 'That clock is fast. I am sure of it.',
            );
          }
        },
      },
      true,
    );
    const sit = (s, o, cls = true) => who({ at: [s[0], s[1], s[2]], h: s[3], seat: 0.45, pose: 'sit', ...o }, cls);
    sit(inRow(0, 1, 3), {
      look: 14,
      name: 'Meenakshi',
      hours: [8, 18],
      lines: [
        'Prof, sorry, one question. It has three parts.',
        'But is a ramp a stair, philosophically?',
        'I sit in front so I cannot see people sighing.',
        'He said "good question". That is number six.',
        'Can you go back two slides?',
      ],
    });
    sit(inRow(15, 1, 2), {
      look: 6,
      name: 'Kok Leong',
      pose: 'sleep',
      hours: [8.5, 18],
      lines: [
        'Zzz.',
        'Mm. I am listening with my eyes closed.',
        'Wake me when he says "in conclusion". The second time.',
        'I slept at five. Glue was not dry.',
        'Did he take attendance?',
      ],
    });
    sit(inRow(5, 1, 1), {
      look: 10,
      pose: 'type',
      name: 'Xin Rui',
      hours: [8, 18],
      lines: [
        'I type everything. Even his coughing.',
        'My notes are 60 pages. The course is 6 weeks.',
        'Cold right? I bring blanket.',
        'If you missed week 3, I have it. Colour coded.',
      ],
      talk: async (api) => {
        if (api.flag('sharedNotes')) {
          api.fx({ sanity: 2 });
          await api.talk(
            'Xin Rui',
            pick([
              'Your week 4 notes have a cat drawing. I kept it.',
              'I merged our notes. We are now 71 pages.',
              'Sit here lah, socket still free.',
            ]),
          );
          return;
        }
        const a = await api.ask('Xin Rui', 'I missed Tuesday, laser slot. Can share your notes or not?', [
          ['Sure, take', 'yes'],
          ['Swap for your week 3', 'swap'],
          ['What notes?', 'no'],
        ]);
        if (a === 'no') {
          api.fx({ sanity: -1 });
          await api.talk('Xin Rui', 'Honest. Okay we both suffer.');
          return;
        }
        api.flag('sharedNotes', 1);
        api.sfx('good');
        api.S.best.notes = Math.min(1, api.S.best.notes + (a === 'swap' ? 0.08 : 0.03));
        api.fx({ sanity: a === 'yes' ? 7 : 5 });
        await api.talk(
          'Xin Rui',
          a === 'yes'
            ? 'Wah, thank you. I will fix your spelling of "Corinthian" for free.'
            : 'Fair trade. Week 3 is the one with the dome. Your notes just got better.',
        );
      },
    });
    sit(inRow(12, 2, 1), {
      look: 23,
      name: 'Boon Keat',
      hours: [9, 18],
      lines: [
        'I am here for the aircon.',
        'Lecture is recorded what. I came for the vibes.',
        'Queue for chicken rice now is eleven people. I am tracking.',
        'He said "briefly". Forty minutes ago.',
      ],
    });
    hx.push(() =>
      lectureHands({
        ...env,
        F,
        g,
        seats,
        pans,
        taken,
        people,
        aisleAt,
        desk,
        top,
        hw,
        ctl,
        inClass: (S1) => inClass(S1),
        paint,
        SLIDES,
        A,
        glowL,
        acq,
        seat: inRow,
        st,
        CEIL,
      }),
    );
  })();
  await ctx.breath?.();

  // ================================================================ cohort classroom
  (() => {
    const poly = PLAN.inset(R.cohort.poly, 0.12),
      y0 = R.cohort.y + 0.03,
      F = new Frame(-68.6, 74.1, 32.8, 4.2, y0),
      c = PLAN.centre(R.cohort.poly),
      g = room('cohort', c[0], y0, c[1]),
      B = new Fast(),
      G = new Fast(),
      P = new Pics(A),
      L = new Pics(A),
      K = [],
      D = new Shade(),
      GL = new Fast(),
      glowC = new T.MeshBasicMaterial({ vertexColors: true }),
      Mv = new Movers(10),
      WALL = '#aeada5',
      H = 3.95;
    const [nw, ne, se, sw] = poly,
      U1 = 9.4,
      U2 = 32.6;
    ctx.floor(poly, y0, { ceil: y0 + H - 0.05, name: 'Cohort classroom' });
    B.flat('#63676a', poly, y0);
    B.flat('#4c4f51', poly, y0 + H, -1);
    for (let k = 1; k < 9; k++) F.bx(B, '#73777a', 2 + k * 3.6, 0.001, 5.4, 0.012, 0.003, 10.6);
    // walls: glass to the corridor (door near the screens), white boards on the south side
    const nd = [
        [4.6, 7, 2.4],
        [28.4, 30.8, 2.4],
      ],
      nW = wall(ctx, new Fast(), nw, ne, y0, H, 0.12, '#fff', nd),
      inn = Math.atan2(nW.e[1] * -1, nW.e[0]);
    const fr = '#26292c',
      mull = (s, y, h) => {
        const q = nW.at(s);
        B.bx(fr, q[0], y0 + y, q[1], 0.06, h, 0.1, nW.ry);
      };
    for (let s = 0; s < nW.L; s += 1.2) if (!nd.some((d) => s > d[0] && s < d[1])) mull(s, 0, H);
    for (const d of nd) {
      mull(d[0], 0, H);
      mull(d[1], 0, H);
    }
    for (const y of [0, 2.4, H - 0.12]) {
      let s = 0;
      for (const [a, b] of [...nd, [nW.L, nW.L]]) {
        const e = y === 0 ? a : b;
        const q = nW.at((s + e) / 2);
        if (e - s > 0.1) B.bx(fr, q[0], y0 + y, q[1], e - s, 0.09, 0.1, nW.ry);
        s = b;
      }
    }
    {
      let s = 0;
      for (const [a, b] of [...nd, [nW.L, nW.L]]) {
        const q = nW.at((s + a) / 2);
        GL.bx('#fff', q[0], y0, q[1], a - s, 2.4, 0.02, nW.ry);
        s = b;
      }
      const q = nW.at(nW.L / 2);
      GL.bx('#fff', q[0], y0 + 2.5, q[1], nW.L, 1.4, 0.02, nW.ry);
    }
    for (const d of nd) {
      const q = nW.at(d[1] + 0.05),
        h = nW.ry - 1.2;
      B.bx(fr, q[0] - 0.2, y0, q[1] + 0.55, 1.1, 2.36, 0.05, h);
      const e = nW.at((d[0] + d[1]) / 2);
      exitSign(L, e[0], y0 + 2.62, e[1] + 0.09, inn);
      const o = nW.at(d[0] - 0.6);
      P.add('door3', o[0], y0 + 1.65, o[1] + 0.03, 0.5, 0.235, inn);
    }
    const sW = wall(ctx, B, sw, se, y0, H, 0.16, WALL),
      sh = sW.ry + PI,
      sn = [Math.sin(sh), Math.cos(sh)];
    wall(ctx, B, nw, sw, y0, H, 0.16, WALL);
    wall(ctx, B, ne, se, y0, H, 0.16, WALL);
    const vS = (u) => 11.3 - u * 0.0175;
    wall(ctx, B, F.p(U2, 0.1), F.p(U2, vS(U2)), y0, H, 0.2, '#a3a39c');
    wall(ctx, B, F.p(U1, 0.1), F.p(U1, vS(U1)), y0, H, 0.16, WALL, [[2.2, 4.4, 2.4]]);
    const onS = (id, s, w = 3.35) => {
      const q = sW.at(s);
      boardFrame(B, K, id, q[0] + sn[0] * 0.1, y0 + 1.6, q[1] + sn[1] * 0.1, w, w / 2.555, sh);
      return q;
    };
    ['integral', 'lunch', 'maths', 'section', 'physics', 'plan'].forEach((id, i) => onS(id, 12.2 + i * 3.6));
    const lunchAt = sW.at(15.8),
      mathsAt = sW.at(19.4); // behind the last row
    {
      const h = F.h(0),
        q = F.p(U1 + 0.11, 7.4);
      boardFrame(B, K, 'mine', q[0], y0 + 1.6, q[1], 3.35, 1.31, h);
    }
    {
      const q = F.p(U1 - 0.1, 7.5);
      boardFrame(B, K, 'week', q[0], y0 + 1.6, q[1], 3.35, 1.31, F.h(PI));
    }
    for (const [id, v, w, hh] of [
      ['p0', 0.62, 0.5, 0.71],
      ['p2', 1.3, 0.5, 0.71],
      ['p1', 5.05, 0.5, 0.71],
    ]) {
      const q = F.p(U1 - 0.1, v);
      P.add(id, q[0], y0 + 1.62, q[1], w, hh, F.h(PI));
    }
    F.bx(B, '#c7a072', U1 - 0.13, 0.42, 5.1, 0.06, 0.07, 1.1);
    {
      const c2 = ['#33506e', '#26282b', '#c4532d'];
      c2.forEach((c, i) => {
        F.bx(B, c, U1 - 0.3, 0.02, 4.72 + i * 0.4, 0.2, 0.42, 0.32, 0.1 * (i - 1), 0.8);
        F.bx(B, '#15181a', U1 - 0.42, 0.08, 4.72 + i * 0.4, 0.06, 0.2, 0.22, 0.1 * (i - 1));
      });
      F.solid(ctx, U1 - 0.3, 5.1, 0.35, 1.2, 0, 0.5);
    }
    {
      const q = F.p(8.7, 10.4);
      B.cyl('#e6e6e0', q[0], y0, q[1], 0.24, 0.5, 0.31, 16);
      B.cyl('#4a3a2a', q[0], y0 + 0.48, q[1], 0.29, 0.03, 0.29, 12);
      for (let k = 0; k < 13; k++) {
        const a = k * 2.4,
          l = 0.6 + (k % 4) * 0.2,
          o = new T.Vector3(q[0], y0 + 0.46, q[1]),
          m = new T.Vector3(q[0] + Math.cos(a) * l * 0.3, y0 + 0.46 + l, q[1] + Math.sin(a) * l * 0.3),
          e = new T.Vector3(q[0] + Math.cos(a) * l * 0.7, y0 + 0.42 + l * 0.95, q[1] + Math.sin(a) * l * 0.7);
        B.bar('#4f7a3c', o, m, 0.045, 4, 0.04);
        B.bar('#6b9a48', m, e, 0.04, 4, 0.004);
      }
      ctx.disc(q[0], q[1], 0.32, y0, y0 + 1.1);
    }
    // the rolling board by the door, two screens, the teacher's desk
    {
      const h = F.h(PI),
        q = F.p(31.6, 1.85);
      boardFrame(B, K, 'model', q[0], y0 + 1.42, q[1], 2.1, 0.95, h);
      for (const s of [-1, 1]) {
        F.bx(B, '#9ca1a4', 31.65, 0.08, 1.85 + s * 1.07, 0.04, 1.9, 0.04);
        F.bx(B, '#5e6366', 31.65, 0.04, 1.85 + s * 1.07, 0.6, 0.05, 0.06);
      }
      F.solid(ctx, 31.65, 1.85, 0.05, 2.2, 0, 1.9);
    }
    const scT = canvas(1024, 576, COHORT_SLIDES[0]),
      sc = new Pics(null);
    for (const v of [4.95, 8.75]) {
      const q = F.p(U2 - 0.17, v);
      sc.add('', q[0], y0 + 2.12, q[1], 3.5, 1.97, F.h(PI));
      F.bx(B, '#1a1b1d', U2 - 0.13, 1.08, v, 0.04, 2.14, 3.62);
      F.bx(B, '#e2e3e0', U2 - 0.2, 3.22, v, 0.14, 0.13, 3.7);
    }
    g.add(sc.mesh(new T.MeshBasicMaterial({ map: scT })));
    F.bx(B, '#e6e7e4', U2 - 0.12, 0.86, 6.85, 0.12, 0.05, 7.5);
    F.bx(B, '#e8e9e6', 30.2, 0, 9.75, 0.75, 0.9, 1.35, 0, 0.7);
    F.bx(B, '#4d5357', 30.2, 0.9, 9.75, 0.8, 0.03, 1.4);
    F.solid(ctx, 30.2, 9.75, 0.8, 1.4, 0, 1);
    monitor(F, B, L, 30.25, 10.05, 0.93, 0, 'slides');
    F.bx(B, '#d9dbda', 30.2, 0.93, 9.35, 0.22, 0.04, 0.3);
    F.bx(B, '#d9dbda', 30.32, 0.95, 9.35, 0.03, 0.42, 0.03);
    F.bx(B, '#d9dbda', 30.2, 1.35, 9.35, 0.3, 0.05, 0.1);
    D.add(...F.p3(30.2, 0.008, 9.75), 0.8, 1.4, F.ry);
    // ceiling: services left open, white beams, hanging lights, projectors
    for (const v of [2.7, 5.4, 8.1]) F.bx(B, '#e4e4de', (U1 + U2) / 2, 3.02, v, U2 - U1 - 0.2, 0.17, 0.11);
    for (let k = 0; k < 6; k++) {
      F.bx(B, '#dcdcd6', 11.4 + k * 3.9, 3.19, 5.4, 0.12, 0.2, 10.5);
      for (const v of [2.7, 8.1]) F.bx(B, '#a5a9aa', 11.4 + k * 3.9, 3.39, v, 0.03, 0.56, 0.03);
    }
    for (const [v, r, k] of [
      [1.3, 0.26, '#9da2a4'],
      [6.7, 0.2, '#b7bbbc'],
      [9.6, 0.09, '#b0452f'],
      [4.3, 0.05, '#d8d8d2'],
    ]) {
      const a = F.p3(0.4, 3.62, v),
        b = F.p3(U2 - 0.2, 3.62, v);
      B.bar(k, new T.Vector3(...a), new T.Vector3(...b), r, 10);
    }
    for (let k = 0; k < 4; k++)
      for (const v of [3.9, 9.0]) {
        F.bx(B, '#dfe1df', 13 + k * 4.6, 3.5, v, 1.1, 0.26, 0.9);
        F.bx(B, '#5e6366', 13 + k * 4.6, 3.49, v, 0.8, 0.02, 0.6);
      }
    for (let k = 0; k < 5; k++)
      for (const v of [2.0, 5.4, 8.8]) {
        F.bx(B, '#f1f1ed', 12.6 + k * 4.2, 2.93, v, 1.6, 0.07, 0.24);
        F.bx(G, '#ffffff', 12.6 + k * 4.2, 2.915, v, 1.5, 0.015, 0.16);
      }
    for (const v of [4.95, 8.75]) {
      F.bx(B, '#eceded', 27.6, 2.68, v, 0.46, 0.17, 0.38);
      F.bx(B, '#8e9294', 27.6, 2.85, v, 0.05, 0.2, 0.05);
      F.bx(G, '#dff0ff', 27.84, 2.73, v, 0.02, 0.07, 0.07);
    }
    for (const v of [3, 7.6]) (F.bx(G, '#fff6e4', 5.4, 3.2, v, 3.2, 0.03, 0.14), F.bx(B, '#2b2e31', 5.4, 3.23, v, 3.3, 0.07, 0.2));
    // tables in clusters, chairs, things people leave on tables
    const chairs = [],
      sat = [],
      CL = [];
    const chair = (u, v, a) => {
      const q = F.p(u, v);
      chairs.push([q[0], y0, q[1], F.h(a)]);
      D.add(q[0], y0 + 0.007, q[1], 0.34, 0.34, 0, 0.3, 0.16);
      return chairs.length - 1;
    };
    for (let k = 0; k < 4; k++)
      for (const v of [2.85, 8.0]) {
        const u = 13 + k * 4.35;
        CL.push([u, v]);
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            const tu = u + a * 0.38,
              tv = v + b * 0.86;
            F.bx(B, '#d3d2cc', tu, 0.71, tv, 0.74, 0.032, 1.69);
            F.bx(B, '#aeb2b3', tu, 0.665, tv, 0.62, 0.045, 1.55);
            for (const e of [-1, 1]) {
              F.bx(B, '#8f9597', tu, 0.03, tv + e * 0.74, 0.05, 0.64, 0.05);
              F.bx(B, '#8f9597', tu, 0.02, tv + e * 0.74, 0.6, 0.035, 0.05);
              for (const o of [-0.27, 0.27]) {
                const q = F.p(tu + o, tv + e * 0.74);
                B.cyl('#1d1f21', q[0], y0, q[1], 0.02, 0.022, 0.018, 10);
              }
            }
          }
        D.add(...F.p3(u, 0.006, v), 1.5, 3.4, F.ry, 0.34, 0.3);
        {
          const q = F.p(u, v);
          ctx.rbox(q[0], q[1], 1.5, 3.4, F.ry, y0 + 0.71, y0 + 0.742);
        }
        for (let j = 0; j < 4; j++) {
          const cu = u - 1.08 + (rn() - 0.5) * 0.12,
            cv = v - 1.27 + j * 0.85,
            a = (rn() - 0.5) * 0.3,
            taken = rn() < 0.5 && !(k === 1 && v > 5);
          chair(cu, cv, a);
          if (taken) sat.push([...F.p3(cu, 0, cv), F.h(a)]);
          else if (rn() < 0.4) laptop(F, B, L, u - 0.45, cv, 0.745, PI, pick(['cad', 'code', 'slides']));
        }
        for (let j = 0; j < 3; j++) {
          const cv = v - 0.9 + j * 0.9;
          chair(u + 1.08, cv, PI + (rn() - 0.5) * 0.5);
          if (rn() < 0.6) {
            const q = F.p(u + 0.35, cv + 0.2);
            B.copy(PR.bottle(['#d8dcdd', '#e0664a', '#7aa7a0', '#33363a'][j % 4]), q[0], y0 + 0.742, q[1]);
          }
          if (rn() < 0.6) F.bx(B, ['#fbfaf4', '#f1efe2'][j % 2], u + 0.3, 0.744, cv - 0.15, 0.21, 0.006, 0.297, rn());
        }
      }
    // break-out corner: high table, lockers
    F.bx(B, '#c7a072', 5.2, 1.0, 7.4, 0.9, 0.05, 2.8);
    for (const v of [6.3, 8.5]) F.bx(B, '#2f3336', 5.2, 0, v, 0.6, 1, 0.07);
    {
      const q = F.p(5.2, 7.4);
      ctx.rbox(q[0], q[1], 0.9, 2.8, F.ry, y0 + 1, y0 + 1.05);
    }
    const bar = [];
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const q = F.p(5.2 + s * 0.78, 6.5 + k * 0.9);
        bar.push([q[0], q[1], F.h(s > 0 ? PI : 0)]);
      }
    D.add(...F.p3(5.2, 0.006, 7.4), 1, 2.8, F.ry);
    const real = (k) => k > 2 && k < 7;
    for (let k = 0; k < 11; k++)
      for (let j = 0; j < 4; j++) {
        const v = 1 + k * 0.62;
        if (real(k)) continue;
        F.bx(
          B,
          (k * 3 + j) % 7 === 0 ? '#b4cc2f' : (k + j) % 5 === 0 ? '#8d9294' : '#e3e5e2',
          0.55 + v * 0.127,
          0.06 + j * 0.46,
          v,
          0.5,
          0.445,
          0.605,
          0,
          1,
        );
        F.bx(B, '#33363a', 0.81 + v * 0.127, 0.3 + j * 0.46, v + 0.2, 0.015, 0.06, 0.03);
      }
    for (const [k0, k1] of [
      [0, 3],
      [7, 11],
    ]) {
      const v = 1 + ((k0 + k1 - 1) / 2) * 0.62;
      F.solid(ctx, 0.55 + v * 0.127, v, 0.5, (k1 - k0) * 0.625, 0, 1.9, true, -0.127);
    }
    const people = crowd(g, sat),
      lampsC = [];
    g.add(B.mesh(M.paint, true), G.mesh(glowC, false), P.mesh(M.pics), L.mesh(M.lit), D.mesh(), GL.mesh(M.glass, false), Mv.m);
    for (const [u, v] of [
      [12, 3],
      [12, 8],
      [18, 5.4],
      [24, 3],
      [24, 8],
      [30, 5.5],
      [5, 5.5],
    ]) {
      const q = F.p(u, v);
      ctx.lamp(q[0], y0 + 2.75, q[1], 22, 13, '#ffedd2');
      lampsC.push(ctx.lamps[ctx.lamps.length - 1]);
    }
    const ctl = { nosig: 0, own: 0, man: -1, manT: 0, on: 1 };
    let shown = '';
    const show = (id, f) => {
      if (id === shown) return;
      shown = id;
      const k = scT.image.getContext('2d');
      k.save();
      f(k, 1024, 576);
      k.restore();
      scT.needsUpdate = true;
    };
    ctx.update((dt, t, P0, S0) => {
      if (!g.visible) return;
      const on = inClass(S0, 9, 17);
      for (const m of people) m.visible = on;
      if (!ctl.on)
        show('off', (k, w, h) => {
          k.fillStyle = '#e9eae6';
          k.fillRect(0, 0, w, h);
        });
      else if (ctl.nosig > 0) {
        ctl.nosig -= dt;
        show('nosig', NOSIG);
      } else if (ctl.own) show('own' + ctl.own, (k, w, h) => ctl.draw(k, w, h));
      else if (ctl.manT > 0) {
        ctl.manT -= dt;
        show('c' + ctl.man, COHORT_SLIDES[ctl.man]);
      } else if (on) {
        const k = Math.floor(Math.abs(t) / 30) % 2;
        show('c' + k, COHORT_SLIDES[k]);
      } else show('idle', (k, w, h) => IDLE(k, w, h, 'Cohort 5', 'Free now. Push the chairs in, please.'));
    });
    // people round the second cluster on the south side doing the maths set
    const [tu, tv] = CL[3],
      S4 = (j, side) => F.p3(tu + side * 1.08, 0, side < 0 ? tv - 1.27 + j * 0.85 : tv - 0.9 + j * 0.9);
    const FR = [9, 17];
    who(
      {
        at: S4(0, -1),
        h: F.h(0.1),
        seat: 0.45,
        pose: 'type',
        look: 5,
        name: 'Ignatius',
        hours: FR,
        lines: [
          'Eigenvalue is just the matrix telling you its feelings.',
          'We got 5 and 2. Team B got 3 and "error".',
          'Freshmore means you do year one maths with year two eye bags.',
          'Who took the green marker?',
        ],
      },
      true,
    );
    who(
      {
        at: S4(2, -1),
        h: F.h(-0.1),
        seat: 0.45,
        pose: 'sit',
        look: 12,
        name: 'Insyirah',
        hours: FR,
        lines: [
          'Eh you architecture right? Got sleep or not?',
          'I will pick a pillar in Term 3. Now I only pick lunch.',
          'I explain, Zi Ning writes, Ignatius says "nice". Good system.',
          'The room is one cohort, fifty people, same faces every day. Quite nice actually.',
        ],
        talk: async (api) => {
          const a = await api.ask('Insyirah', 'Senior! Should I choose architecture? Be honest.', [
            ['Yes, do it', 'y'],
            ['See my eye bags first', 'e'],
            ['Come to a crit and look', 'c'],
          ]);
          api.fx({ sanity: a === 'c' ? 7 : 4 });
          await api.talk(
            'Insyirah',
            a === 'y'
              ? 'You said yes very fast. Now I am worried.'
              : a === 'e'
                ? 'Wah. Those are load bearing.'
                : 'Friday right? I bring snacks. For you, not for me.',
          );
        },
      },
      true,
    );
    who(
      {
        at: S4(1, 1),
        h: F.h(PI),
        seat: 0.45,
        pose: 'sit',
        look: 21,
        name: 'Zi Ning',
        hours: FR,
        lines: [
          'Wait, plus C. We forgot plus C.',
          'My handwriting is on four walls already.',
          'If I stop writing the whole group stops thinking.',
          'Do we show working? We always show working.',
        ],
      },
      true,
    );
    who(
      {
        at: F.p3(26.2, 0, 5.4),
        h: F.h(PI),
        look: 'staff',
        pose: 'talk',
        name: 'Ms Zaleha',
        hours: FR,
        lines: [
          'Twelve more minutes. Ask the wall, then ask your friend, then ask me.',
          'Good. Now explain it to the person who is on the phone.',
          'Do not wipe the board yet, the next class likes it.',
          'Who drew a cat on the exam question?',
        ],
      },
      true,
    );
    who({
      at: F.p3(6.15, 0, 5.4),
      h: F.h(-PI / 2),
      look: 8,
      pose: 'phone',
      name: 'Terence',
      hours: [9, 21],
      lines: [
        'Locker 23 or 32? I forgot which one is me.',
        'I put my shoes inside in Term 1. Now I am scared to open.',
        'You know the lift is faster if you do not look at it.',
        'DSBJ said curry puff. I ran. No curry puff.',
      ],
    });
    hx.push(() => cohortHands({ ...env, F, g, y0, H, chairs, sat, boards: K, bar, CL, ctl, glowC, lampsC, inClass, U1, U2, B }));
  })();
  await ctx.breath?.();

  // ================================================================ print room and Pi Lab, building 1 level 5
  (() => {
    const y0 = R.print.y + 0.03,
      pp = PLAN.inset(R.print.poly, 0.12),
      pi = PLAN.inset(R.pilab.poly, 0.12),
      F = new Frame(-69.8, 27.3, 48.6, 8.8, y0),
      g = room('level5', -45, y0, 36, 52),
      B = new Fast(),
      G = new Fast(),
      P = new Pics(A),
      L = new Pics(A),
      K = [],
      D = new Shade(),
      Mv = new Movers(24),
      H = 3.6,
      WALL = '#b7b7b0',
      V3 = (a) => new T.Vector3(...a);
    ctx.floor(pp, y0, { ceil: y0 + H - 0.1, name: 'Print room' });
    ctx.floor(pi, y0, { ceil: y0 + H + 0.25, name: 'Pi Lab' });
    ctx.floor(
      [
        [-46.6, 36.9],
        [-45, 36.9],
        [-45, 39.3],
        [-46.6, 39.3],
      ],
      y0,
      { ceil: y0 + H - 0.1 },
    );
    B.flat('#6d7173', pp, y0);
    B.flat('#86725a', pi, y0);
    B.bx('#5c6062', -45.8, y0 - 0.02, 38.1, 0.7, 0.025, 2.2);
    B.flat('#bdbdb7', pp, y0 + H, -1);
    B.flat('#494c4e', pi, y0 + H + 0.32, -1);
    {
      const n = 24;
      for (let k = 0; k < n; k++) {
        const z = 28.3 + k * 0.55,
          x0 = -69.6,
          x1 = Math.min(-46.2, -46.2);
        const zN = (x) => 27.5 + (x + 69.8) * 0.1814;
        if (z < zN(x1)) {
          const xe = -69.8 + (z - 27.6) / 0.1814;
          B.bx('#75624b', (x0 + xe) / 2, y0 + 0.0005, z, xe - x0, 0.002, 0.012);
        } else B.bx('#75624b', (x0 + x1) / 2, y0 + 0.0005, z, x1 - x0, 0.002, 0.012);
      }
    }
    // north side: low sill and thin frames, the view is building 2
    for (const p of [pp, pi]) {
      const a = p[0],
        b = p[1],
        q = wall(ctx, new Fast(), a, b, y0, H + 0.3, 0.12, '#fff'),
        m = q.at(q.L / 2);
      B.bx('#bfc0ba', m[0], y0, m[1], q.L, 0.42, 0.24, q.ry, 0.8);
      B.bx('#a9aba7', m[0], y0 + 3.05, m[1], q.L, 0.9, 0.2, q.ry);
      for (let s = 0; s <= q.L; s += 2.02) {
        const o = q.at(s);
        B.bx('#5f6568', o[0], y0 + 0.42, o[1], 0.05, 2.65, 0.09, q.ry);
      }
    }
    const [, pne, pse, psw] = pp,
      [piNW, , piSE, piSW] = pi;
    const sP = wall(ctx, B, psw, pse, y0, H, 0.18, WALL, [[2.0, 4.4, 2.35]]),
      sI = wall(ctx, B, piSW, piSE, y0, H + 0.4, 0.18, WALL, [[16.4, 18.8, 2.35]]);
    wall(ctx, B, pne, pse, y0, H, 0.18, WALL);
    wall(ctx, B, piNW, piSW, y0, H + 0.4, 0.18, WALL);
    wall(ctx, B, [-45.8, 31.6], [-45.8, 41.2], y0, H + 0.4, 0.28, '#b4cc2f', [[5.4, 7.6, 2.35]]);
    const inP = [Math.sin(sP.ry + PI), Math.cos(sP.ry + PI)],
      hP = sP.ry + PI;
    for (const [w, d, s] of [
      [sP, 'door', 4.95],
      [sI, 'door2', 19.35],
    ]) {
      const q = w.at(s),
        o = [Math.sin(w.ry), Math.cos(w.ry)];
      P.add(d, q[0] + o[0] * 0.1, y0 + 1.65, q[1] + o[1] * 0.1, 0.62, 0.29, w.ry);
      const e = w.at(s - 1.75);
      exitSign(L, e[0] - o[0] * 0.1, y0 + 2.55, e[1] - o[1] * 0.1, w.ry + PI);
      for (const k of [-1, 1]) {
        const f = w.at(s - 1.75 + k * 1.22);
        B.bx('#54595c', f[0], y0, f[1], 0.07, 2.35, 0.22, w.ry);
      }
      const l = w.at(s - 0.6);
      B.bx('#8a9498', l[0] - o[0] * 0.62, y0, l[1] - o[1] * 0.62, 1.1, 2.3, 0.045, w.ry + 1.45);
    }
    for (let k = 0; k < 6; k++)
      for (const v of [1.7, 4.6]) {
        F.bx(G, '#ffffff', 28 + k * 3.6, H - 0.02, v, 1.15, 0.015, 0.55);
        F.bx(B, '#d2d3ce', 28 + k * 3.6, H - 0.012, v, 1.25, 0.012, 0.65);
      }
    for (let k = 0; k < 11; k++) F.bx(B, '#dadad4', 26 + k * 2.2, H - 0.008, 4, 0.02, 0.008, 9);

    // ---- plotters
    const sheetG = new T.BufferGeometry(),
      SH = 4 * 6;
    sheetG.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(SH * 3), 3));
    sheetG.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(SH * 3), 3));
    sheetG.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(SH * 2), 2));
    const sheetM = new T.Mesh(sheetG, new T.MeshStandardMaterial({ map: A.t, side: T.DoubleSide, roughness: 0.8 }));
    sheetM.frustumCulled = false;
    g.add(sheetM);
    const PU = [29.6, 32.5],
      hS = F.h(PI / 2);
    const pushQuad = (i, a, b, c, d, u0, v0, u1, v1) => {
      const p = sheetG.attributes.position,
        n = sheetG.attributes.normal,
        u = sheetG.attributes.uv;
      [
        [a, u0, v0],
        [b, u1, v0],
        [c, u1, v1],
        [a, u0, v0],
        [c, u1, v1],
        [d, u0, v1],
      ].forEach(([q, s, t], k) => {
        p.setXYZ(i * 6 + k, ...q);
        n.setXYZ(i * 6 + k, Math.sin(hS), 0.2, Math.cos(hS));
        u.setXY(i * 6 + k, s, t);
      });
    };
    PU.forEach((u, i) => {
      const v = 0.95,
        C = '#3a3e42',
        C2 = '#c6c8c4';
      for (const s of [-1, 1]) {
        F.bx(B, C, u + s * 0.78, 0.08, v, 0.09, 0.78, 0.12);
        F.bx(B, C, u + s * 0.78, 0.04, v, 0.1, 0.06, 0.78);
        for (const e of [-1, 1]) F.bx(B, '#1c1e20', u + s * 0.78, 0, v + e * 0.33, 0.05, 0.06, 0.07);
      }
      F.bx(B, C2, u, 0.84, v, 1.84, 0.3, 0.62, 0, 0.85);
      F.bx(B, C, u, 1.14, v - 0.04, 1.8, 0.05, 0.5);
      F.bx(B, '#15181a', u - 0.1, 1.0, v + 0.312, 1.35, 0.11, 0.012);
      F.bx(B, i ? '#1f7f9c' : '#c4532d', u, 0.835, v + 0.314, 1.84, 0.02, 0.01);
      F.bx(B, C2, u + 0.72, 1.16, v + 0.08, 0.32, 0.1, 0.34);
      const q = F.p(u + 0.72, v + 0.1);
      L.add('slides', q[0], y0 + 1.264, q[1], 0.24, 0.14, hS, PI / 2.6);
      for (let k = 0; k < 4; k++)
        F.bx(B, ['#1587b8', '#d43a86', '#e8c12a', '#1c1c1c'][k], u - 0.82 + k * 0.05, 0.9, v + 0.313, 0.035, 0.13, 0.012);
      const a = V3(F.p3(u - 0.7, 0.78, v - 0.22)),
        b = V3(F.p3(u + 0.7, 0.78, v - 0.22));
      B.bar('#f4f2ea', a, b, 0.075, 12);
      for (let k = 0; k < 6; k++) {
        const t = k / 5,
          vv = v + 0.3 + Math.sin(t * PI) * 0.34 - 0.1 + t * 0.12,
          yy = 0.62 - Math.sin(t * PI * 0.8) * 0.42;
        F.bx(B, '#2c3033', u, yy, vv, 1.46, 0.012, 0.17, 0, 1);
      }
      D.add(...F.p3(u, 0.006, v + 0.1), 1.8, 0.95, F.ry);
      F.solid(ctx, u, v + 0.02, 1.9, 0.66, 0.8, 1.19);
      F.solid(ctx, u, v, 1.7, 0.2, 0, 0.6);
    });
    const heads = PU.map((u) => Mv.add('#6fd0e6', ...F.p3(u, 1.055, 1.255), 0.12, 0.09, 0.03, F.ry)),
      runs = [0.2, 0.65],
      uv = A.uv('panel'),
      HT = 1.06;
    const setSheet = (i, k) => {
      const u = PU[i],
        v = 1.3,
        w = 0.375,
        len = Math.max(0.001, k * HT),
        L1 = Math.min(len, 0.5),
        y = 0.98,
        a = F.p3(u - w - 0.1, y, v),
        b = F.p3(u + w - 0.1, y, v),
        c1 = F.p3(u - w - 0.1, y - L1, v + 0.1 * L1 * 2),
        d1 = F.p3(u + w - 0.1, y - L1, v + 0.1 * L1 * 2),
        L2 = len - L1,
        c2 = F.p3(u - w - 0.1, y - L1 - L2 * 0.72, v + 0.1 - L2 * 0.45),
        d2 = F.p3(u + w - 0.1, y - L1 - L2 * 0.72, v + 0.1 - L2 * 0.45),
        dv = uv[3] - uv[1],
        v0 = uv[1],
        vm = v0 + ((len - L1) / HT) * dv,
        vt = v0 + (len / HT) * dv;
      pushQuad(i * 2, c1, d1, b, a, uv[0], vm, uv[2], vt);
      pushQuad(i * 2 + 1, c2, d2, d1, c1, uv[0], v0, uv[2], vm);
      sheetG.attributes.position.needsUpdate = sheetG.attributes.uv.needsUpdate = sheetG.attributes.normal.needsUpdate = true;
    };
    {
      const q = F.p(PU[1] - 0.45, 1.33);
      P.add('cyan', q[0], y0 + 1.06, q[1], 0.19, 0.18, hS, 0, 0.09);
    }
    // ---- A3 printers, computers for sending files
    const JU = [40.6, 42.3, 44],
      tray = [];
    JU.forEach((u, i) => {
      const v = 0.95,
        c1 = '#cfd0cc',
        c2 = '#4a5054';
      F.bx(B, c2, u, 0, v, 0.62, 0.05, 0.6);
      for (const e of [-0.352, 0.352]) F.bx(B, c1, u + e, 0.04, v, 0.03, 0.8, 0.7);
      F.bx(B, c1, u, 0.04, v - 0.34, 0.7, 0.8, 0.02);
      F.bx(B, c1, u, 0.04, v, 0.7, 0.02, 0.7);
      F.bx(B, c2, u - 0.05, 0.84, v - 0.05, 0.6, 0.14, 0.55);
      F.bx(B, '#fdfdf8', u - 0.05, 0.98, v + 0.02, 0.42, 0.012 + i * 0.01, 0.3);
      F.bx(B, c1, u, 1.14, v - 0.04, 0.74, 0.16, 0.6);
      F.bx(B, c1, u + 0.31, 0.84, v - 0.05, 0.1, 0.32, 0.55);
      F.bx(B, c2, u, 1.3, v - 0.04, 0.68, 0.03, 0.55);
      F.bx(G, i === 1 ? '#ff6a4a' : '#8fe0a0', u + 0.2, 1.245, v + 0.264, 0.2, 0.012, 0.01);
      const q = F.p(u + 0.16, v + 0.3);
      L.add(i === 1 ? 'slides' : 'cad', q[0], y0 + 1.31, q[1], 0.24, 0.13, hS, PI / 3);
      F.bx(B, c2, u + 0.16, 1.2, v + 0.27, 0.28, 0.09, 0.05);
      F.solid(ctx, u, v - 0.04, 0.74, 0.6, 0.82, 0.86);
      F.solid(ctx, u, v - 0.04, 0.74, 0.6, 1.14, 1.33);
      D.add(...F.p3(u, 0.006, v), 0.74, 0.72, F.ry);
      tray.push([u, v]);
    });
    const led = Mv.add('#e0452f', ...F.p3(JU[1] + 0.36, 1.36, 0.9), 0.05, 0.05, 0.05, F.ry),
      jam = { on: true };
    F.bx(B, '#ecece8', 36.8, 0.72, 0.92, 2.9, 0.04, 0.8);
    for (const s of [-1.35, 0, 1.35]) F.bx(B, '#7f8588', 36.8 + s, 0, 0.92, 0.05, 0.72, 0.7);
    {
      const q = F.p(36.8, 0.92);
      ctx.rbox(q[0], q[1], 2.9, 0.8, F.ry, y0 + 0.72, y0 + 0.761);
    }
    D.add(...F.p3(36.8, 0.006, 0.92), 2.9, 0.8, F.ry);
    monitor(F, B, L, 36, 0.8, 0.76, PI / 2, 'cad');
    monitor(F, B, L, 37.6, 0.8, 0.76, PI / 2, 'rhino');
    // ---- cutting table with the guillotine, light table, paper store, table of forgotten prints
    const tb = (u, v, w, d, col, k = 0.86) => {
      F.bx(B, col, u, k, v, w, 0.05, d);
      F.bx(B, '#b9bcba', u, 0.24, v, w - 0.2, 0.03, d - 0.2);
      for (const a of [-1, 1])
        for (const b of [-1, 1]) F.bx(B, '#5d6366', u + a * (w / 2 - 0.08), 0, v + b * (d / 2 - 0.08), 0.06, k, 0.06);
      {
        const q = F.p(u, v);
        ctx.rbox(q[0], q[1], w, d, F.ry, y0 + k + 0.01, y0 + k + 0.05);
        ctx.rbox(q[0], q[1], w - 0.2, d - 0.2, F.ry, y0 + 0.23, y0 + 0.27);
      }
      D.add(...F.p3(u, 0.006, v), w, d, F.ry);
    };
    const GU = 33.4,
      GV = 5.1;
    tb(GU, GV, 2.7, 1.4, '#e4e3dd');
    F.bx(B, '#2f7a5b', GU - 0.62, 0.912, GV + 0.05, 1.1, 0.006, 1.1);
    for (let k = 0; k < 9; k++) F.bx(B, '#8fc0a6', GU - 1.1 + k * 0.12, 0.918, GV + 0.05, 0.004, 0.001, 1.06);
    F.bx(B, '#c9ccca', GU + 0.62, 0.91, GV, 1.05, 0.03, 0.8);
    F.bx(B, '#8e9498', GU + 0.09, 0.91, GV, 0.03, 0.045, 0.86);
    for (let k = 0; k < 8; k++) F.bx(B, '#6f8f9a', GU + 0.2 + k * 0.12, 0.941, GV, 0.004, 0.001, 0.76);
    {
      const q = F.p(GU - 0.55, GV - 0.45);
      P.add('rules', q[0], y0 + 0.922, q[1], 0.36, 0.26, F.h(PI / 2), PI / 2);
    }
    B.cyl('#33363a', ...F.p3(GU - 1.2, 0.91, GV - 0.55), 0.045, 0.1);
    F.bx(B, '#c9ccca', GU - 0.5, 0.92, GV + 0.35, 0.62, 0.006, 0.04, 0.2);
    F.bx(B, '#e0c02a', GU - 0.2, 0.92, GV + 0.1, 0.14, 0.018, 0.025, 0.7);
    const LU = 38.6,
      LV = 4.8;
    tb(LU, LV, 1.7, 1.1, '#3f4447', 0.84);
    const lightTop = Mv.add('#8f9998', ...F.p3(LU, 0.9, LV), 1.5, 0.02, 0.92, F.ry),
      glowTop = new Pics(null);
    {
      const q = F.p(LU, LV);
      glowTop.add('', q[0], y0 + 0.913, q[1], 1.46, 0.88, F.h(PI / 2), PI / 2);
    }
    const traceT = canvas(512, 308, (k, w, h) => {
        k.fillStyle = '#fffdf0';
        k.fillRect(0, 0, w, h);
        k.fillStyle = 'rgba(244,232,190,.75)';
        k.fillRect(60, 30, 330, 240);
        k.strokeStyle = '#6b5d3a';
        k.lineWidth = 3;
        k.strokeRect(100, 70, 240, 150);
        k.beginPath();
        k.moveTo(180, 70);
        k.lineTo(180, 160);
        k.lineTo(250, 160);
        k.moveTo(250, 220);
        k.lineTo(250, 190);
        k.stroke();
        k.strokeStyle = '#c4532d';
        k.beginPath();
        k.ellipse(220, 120, 60, 34, 0.3, 0, 7);
        k.stroke();
        hand(k, 'court here?', 110, 256, 20, '#c4532d');
      }),
      glowM = glowTop.mesh(new T.MeshBasicMaterial({ map: traceT }));
    glowM.visible = false;
    g.add(glowM);
    const ltLampAt = F.p(LU, LV);
    ctx.lamp(ltLampAt[0], y0 + 1.3, ltLampAt[1], 0.01, 6, '#fff6d8');
    const ltLamp = ctx.lamps[ctx.lamps.length - 1];
    let lightOn = 0;
    const AU = 43.6,
      AV = 4.15;
    tb(AU, AV, 2.4, 0.95, '#cdae82', 0.84);
    F.bx(B, '#fbfaf4', AU + 0.65, 0.89, AV, 0.6, 0.02, 0.42, 0.2);
    {
      const q = F.p(AU + 0.65, AV);
      P.add('panel', q[0], y0 + 0.915, q[1], 0.42, 0.59, F.h(PI / 2) + 0.9, PI / 2);
      P.add('s5', ...[F.p(AU + 0.3, AV - 0.1)].flatMap((e) => [e[0], y0 + 0.9, e[1]]), 0.3, 0.42, F.h(PI / 2) - 0.3, PI / 2);
    }
    {
      const u = 48.75;
      for (let j = 0; j < 4; j++) F.bx(B, '#b9bcba', u, 0.18 + j * 0.62, 3.1, 0.6, 0.04, 4.4);
      for (const v of [0.95, 3.1, 5.25]) F.bx(B, '#6b7174', u, 0, v, 0.6, 2.3, 0.05);
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 16; k++) {
          const v = 1.12 + k * 0.265 + (k > 7 ? 0.05 : 0),
            r = 0.06 + rn() * 0.045,
            a = V3(F.p3(u - 0.32, 0.23 + r + j * 0.62, v)),
            b = V3(F.p3(u + 0.25, 0.23 + r + j * 0.62, v));
          if (rn() < 0.12) continue;
          B.bar(['#f7f5ee', '#e9dfc4', '#f7f5ee', '#cfd8dc', '#c9a777'][Math.floor(rn() * 5)], a, b, r, 9);
          const e = new T.CircleGeometry(r, 9);
          B.add(e, '#efece2', a.x, a.y, a.z, F.h(PI));
          B.add(new T.CircleGeometry(r * 0.42, 8), '#5a4a36', a.x - 0.004, a.y, a.z, F.h(PI));
        }
      F.solid(ctx, u, 3.1, 0.65, 4.5, 0, 2.3, true);
      D.add(...F.p3(u, 0.006, 3.1), 0.6, 4.4, F.ry);
    }
    // ---- wall of shame, queue list, bins
    {
      const q = sP.at(14.2);
      B.bx('#a9834f', q[0] + inP[0] * 0.11, y0 + 0.8, q[1] + inP[1] * 0.11, 9.8, 1.75, 0.04, hP);
      B.bx('#6e5230', q[0] + inP[0] * 0.115, y0 + 2.55, q[1] + inP[1] * 0.115, 9.9, 0.05, 0.05, hP);
      ['s1', 's0', 's2', 's3', 's4', 's5', 's6', 's7', 's1', 's2', 's5', 's3', 's7'].forEach((id, k) => {
        const s = 9.75 + k * 0.74 + (rn() - 0.5) * 0.08,
          o = sP.at(s),
          y = 1.68 + (k % 2 ? -0.16 : 0.12) + (rn() - 0.5) * 0.1,
          w = id === 's6' ? 0.36 : 0.66;
        P.add(
          id,
          o[0] + inP[0] * (0.135 + (k % 3) * 0.003),
          y0 + y,
          o[1] + inP[1] * (0.135 + (k % 3) * 0.003),
          w,
          w * (id === 's6' ? 2.79 : 1.413),
          hP,
          0,
          (rn() - 0.5) * 0.12,
        );
        B.bx(['#c4322a', '#e0c02a', '#1f7f9c'][k % 3], o[0] + inP[0] * 0.15, y0 + y + w * 0.66, o[1] + inP[1] * 0.15, 0.03, 0.03, 0.02, hP);
      });
    }
    const ttl = canvas(1024, 96, (k, w, h) => {
        k.fillStyle = WALL;
        k.fillRect(0, 0, w, h);
        hand(k, 'WALL OF SHAME', 60, 70, 66, '#c4322a', 800);
        hand(k, '(we have all been here)', 650, 66, 28, '#33363a');
      }),
      tp = new Pics(null);
    {
      const q = sP.at(14.2);
      tp.add('', q[0] + inP[0] * 0.1, y0 + 2.88, q[1] + inP[1] * 0.1, 5.2, 0.49, hP);
    }
    g.add(tp.mesh(new T.MeshStandardMaterial({ map: ttl, roughness: 0.9 })));
    const qq = sP.at(6.7);
    B.bx('#54402a', qq[0] + inP[0] * 0.1, y0 + 1.2, qq[1] + inP[1] * 0.1, 0.62, 0.86, 0.03, hP);
    B.bar(
      '#1d3fa0',
      V3([qq[0] + inP[0] * 0.13 - 0.25, y0 + 1.24, qq[1] + inP[1] * 0.13]),
      V3([qq[0] + inP[0] * 0.13 - 0.12, y0 + 1.23, qq[1] + inP[1] * 0.13]),
      0.008,
      5,
    );
    {
      const b = F.p(31.05, 1.0);
      B.surface('plastic')
        .lathe(
          '#3a6f8a',
          [
            [0, 0],
            [0.19, 0],
            [0.2, 0.01],
            [0.24, 0.6],
            [0.248, 0.606],
            [0.25, 0.62],
            [0.236, 0.62],
            [0.19, 0.02],
            [0, 0.016],
          ],
          b[0],
          y0,
          b[1],
        )
        .surface();
      for (let k = 0; k < 6; k++)
        B.copy(PR.ball('#f7f5ee', 2 + k), b[0] + (rn() - 0.5) * 0.24, y0 + 0.5 + rn() * 0.04, b[1] + (rn() - 0.5) * 0.24, rn() * 3, 1.7);
      hx.bin = b;
    }

    // ---- Pi Lab: long shared tables, screens, beanbags, boards
    const chairs = [],
      chair = (u, v, a) => {
        const q = F.p(u, v);
        chairs.push([q[0], y0, q[1], F.h(a)]);
        D.add(q[0], y0 + 0.007, q[1], 0.34, 0.34, 0, 0.3, 0.16);
        return chairs.length - 1;
      },
      TB = [
        [7.4, 2.8],
        [16.4, 2.8],
        [8.6, 6.7],
        [17.2, 6.7],
      ],
      IDS = ['rhino', 'cad', 'code', 'rhino', 'slides', 'cad'];
    TB.forEach(([u, v], i) => {
      F.bx(B, '#c2a478', u, 0.71, v, 7, 0.045, 1.4);
      F.bx(B, '#c3a377', u, 0.7, v, 6.9, 0.01, 0.02);
      for (const s of [-3.2, 0, 3.2]) {
        F.bx(B, '#33373a', u + s, 0, v, 0.07, 0.71, 1.1, 0, 0.7);
      }
      F.bx(B, '#33373a', u, 0.755, v, 6.4, 0.05, 0.06);
      D.add(...F.p3(u, 0.006, v), 7, 1.4, F.ry, 0.36, 0.3);
      {
        const q = F.p(u, v);
        ctx.rbox(q[0], q[1], 7, 1.4, F.ry, y0 + 0.71, y0 + 0.757);
        for (const s of [-3.2, 0, 3.2]) F.solid(ctx, u + s, v, 0.08, 1.1, 0, 0.71);
      }
      for (let k = 0; k < 6; k++) {
        const cu = u - 2.75 + k * 1.1;
        for (const s of [-1, 1]) {
          chair(cu, v + s * 0.98, s > 0 ? -PI / 2 + (rn() - 0.5) * 0.4 : PI / 2 + (rn() - 0.5) * 0.4);
          if ((k + i + (s > 0 ? 1 : 0)) % 3 === 0) monitor(F, B, L, cu, v + s * 0.22, 0.755, (s * PI) / 2, IDS[(k + i * 2) % 6]);
          else if (rn() < 0.45) laptop(F, B, L, cu, v + s * 0.42, 0.757, (s * PI) / 2, IDS[(k * 3 + i) % 6]);
          else {
            const q = F.p(cu + 0.2, v + s * 0.4);
            if (rn() < 0.7)
              B.copy(
                k % 2 ? PR.mug(['#e8dfd0', '#c4532d', '#7aa7a0'][k % 3]) : PR.bottle(['#e8dfd0', '#c4532d', '#7aa7a0'][k % 3]),
                q[0],
                y0 + 0.757,
                q[1],
                k,
              );
            if (rn() < 0.6) F.bx(B, '#fbfaf4', cu - 0.1, 0.757, v + s * 0.42, 0.3, 0.004, 0.21, rn() - 0.5);
          }
        }
      }
      for (let k = 0; k < 2; k++) {
        const q = u - 1.75 + k * 3.5;
        F.bx(B, '#26292c', q, 2.55, v, 3.2, 0.07, 0.09);
        F.bx(G, '#fff4e0', q, 2.535, v, 3.1, 0.016, 0.07);
        for (const s of [-1.4, 1.4]) F.bx(B, '#6a6f72', q + s, 2.62, v, 0.008, 1.3, 0.008);
      }
    });
    for (const [v, r, c] of [
      [1.4, 0.24, '#8e9396'],
      [4.8, 0.17, '#a6aaac'],
      [8.6, 0.05, '#b0452f'],
    ])
      B.bar(c, V3(F.p3(1.5, H + 0.02, v)), V3(F.p3(v > 8 ? 22.6 : 23.6, H + 0.02, v)), r, 10); // paper model in the middle of a table, somebody's
    {
      const [u, v] = TB[2];
      for (let k = 0; k < 4; k++) {
        F.bx(
          B,
          k % 2 ? '#e9e4d6' : '#f6f3ea',
          u + 1.6 + k * 0.02,
          0.78 + k * 0.075,
          v - 0.05,
          0.4 - k * 0.05,
          0.07,
          0.3 - k * 0.03,
          0.2 + k * 0.1,
        );
      }
      F.bx(B, '#2f7a5b', u + 1.6, 0.758, v - 0.05, 0.62, 0.008, 0.45, 0.2);
    }
    const BAG = [
      [-66.4, 36.6, '#d9674a'],
      [-64.9, 38.4, '#b4cc2f'],
      [-67.3, 39.0, '#3f6f86'],
      [-62.6, 39.2, '#e0b85a'],
    ];
    const bagB = (c) => {
      const L = ctx.low,
        b = new Build();
      b.surface('fabric').sheet(
        c,
        Build.at(0, 0, 0),
        L ? 14 : 48,
        L ? 9 : 30,
        (u, v, o) => {
          const a = u * 2 * PI,
            t = v * PI,
            z = Math.sin(t) * Math.sin(a),
            x = Math.sin(t) * Math.cos(a),
            y = -Math.cos(t),
            fold = 1 + 0.018 * Math.sin(a * 6 + v * 9) * Math.sin(t) + 0.012 * Math.sin(a * 11 - v * 5);
          o.set(x * 0.52 * fold, 0.31 + (y < 0 ? y * 0.31 : y * (0.3 - z * 0.36)), z * 0.52 * fold);
        },
        { loop: true },
      );
      b.surface('plastic');
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3;
        b.tube(
          c,
          Array.from({ length: L ? 5 : 12 }, (_, j) => {
            const t = 0.35 + (j / (L ? 4 : 11)) * 2.4,
              z = Math.sin(t) * Math.sin(a),
              x = Math.sin(t) * Math.cos(a),
              y = -Math.cos(t);
            return [x * 0.527, 0.31 + (y < 0 ? y * 0.31 : y * (0.3 - z * 0.36)), z * 0.527];
          }),
          0.004,
          { seg: 4 },
        );
      }
      return b;
    };
    B.bx('#6d7f80', -65.1, y0, 38.2, 6.4, 0.014, 4.4);
    BAG.forEach(([x, z, c], i) => {
      B.copy(bagB(c), x, y0 + 0.012, z, [2.2, 2.9, 1.5, 3.7][i]);
      ctx.disc(x, z, 0.4, y0, y0 + 0.31);
      D.add(x, y0 + 0.02, z, 0.7, 0.7, 0, 0.45, 0.25);
    });
    {
      const hd = PI / 2,
        x = -69.55;
      ['section', 'model', 'physics'].forEach((id, i) => {
        const z = 29.75 + i * 3.55;
        boardFrame(B, K, id, x, y0 + 1.6, z, 3.35, 1.31, hd);
      });
      boardFrame(B, K, 'plan', -45.98, y0 + 1.6, 34.6, 3.35, 1.31, -PI / 2);
      const q = sI.at(10.5);
      boardFrame(B, K, 'week', q[0], y0 + 1.6, q[1] - 0.12, 3.35, 1.31, PI);
      B.bx('#26292c', -58, y0, 40.75, 1.1, 0.9, 0.5);
      B.bx('#e9e9e4', -58, y0 + 0.9, 40.75, 1.2, 0.04, 0.6);
      ctx.box(-58.6, -57.4, 40.4, 41.1, y0, y0 + 1);
      B.cyl('#c4532d', -58.3, y0 + 0.94, 40.72, 0.11, 0.24, 0.1, 14);
      B.bx('#d9dbd8', -57.75, y0 + 0.94, 40.75, 0.3, 0.3, 0.26);
    }
    const glowA = new T.MeshBasicMaterial({ vertexColors: true }),
      lamps5 = [];
    g.add(B.mesh(M.paint, true), G.mesh(glowA, false), P.mesh(M.pics), L.mesh(M.lit), D.mesh(), Mv.m);
    for (const [u, v, k] of [
      [29.5, 3.2, 1],
      [35.5, 3.5, 1],
      [41.5, 3.2, 1],
      [46.5, 3.4, 1],
      [6, 3.6, 0],
      [12.5, 5, 0],
      [19, 4, 0],
      [7, 9.6, 0],
    ]) {
      const q = F.p(u, v);
      ctx.lamp(q[0], y0 + 2.7, q[1], 20, 12, k ? '#fff2dc' : '#ffe6bf');
      lamps5.push([ctx.lamps[ctx.lamps.length - 1], k]);
    }

    // ---- life of the machines
    const mach = { hold: [0, 0], mine: [0, 0], done: null, jam: null, run: runs };
    let t1 = 0,
      beep = 0,
      lastPanels = null;
    const week = (S0) => S0.week * 10 + S0.day;
    ctx.update((dt, t, P0, S0) => {
      if (lastPanels !== null && S0.best.panels > lastPanels + 1e-6 && S0.flags?.lineweights === S0.week) {
        S0.best.panels = Math.min(1, S0.best.panels + 0.06);
        S0.flags.lineweights = 0;
      }
      lastPanels = S0.best.panels;
      if (!g.visible) return;
      if ((t1 -= dt) < 0) {
        t1 = 0.05;
        runs.forEach((r, i) => {
          if (mach.hold[i] > 0) return void (mach.hold[i] -= 0.05);
          const nx = r + 0.05 / (mach.mine[i] ? 5.2 : i ? 26 : 19);
          if (r < 1.02 && nx >= 1.02) mach.done?.(i);
          runs[i] = nx % 1.25;
          setSheet(i, runs[i] < 1.02 ? Math.min(1, runs[i]) : 0);
          const run = runs[i] < 1;
          heads[i].set({
            on: true,
            ...(([x, y, z]) => ({ x, y, z }))(F.p3(PU[i] - 0.12 + (run ? Math.sin(t * (i ? 3.1 : 4.2)) * 0.52 : 0.5), 1.055, 1.265)),
          });
        });
        led.set({ on: jam.on && t % 1 < 0.55 });
        if (!jam.on && S0.flags?.jamDay !== week(S0)) {
          jam.on = true;
          mach.jam?.();
        }
      }
      if (API && (beep -= dt) < 0) {
        beep = 1.1;
        if (Math.abs(P0.y - y0) < 1.5 && runs[0] < 1 && Math.hypot(P0.x - F.p(31, 2)[0], P0.z - F.p(31, 2)[1]) < 5) API.sfx('plot');
      }
    });
    {
      const q = F.p3(PU[0], 0, 2.35);
      ctx.place('print', q[0], q[1], q[2], F.h(-PI / 2));
    }
    // ---- what happens here
    ctx.spot({
      id: 'pr-weights',
      at: F.p3(36, 0, 2.1),
      r: 1.5,
      text: 'Check your line weights',
      act: act(async (api, S1) => {
        if (api.flag('lineweights') === S1.week) {
          api.toast('Already fixed. Cut lines thick, furniture thin. Go and print.');
          return;
        }
        const a = await api.ask('Print PC', 'Everything in your file is 0.25. Walls, chairs, trees, the dog. Change before you print?', [
          ['Cut walls 0.5, furniture 0.1', 'good'],
          ['Everything 0.5, bold', 'bold'],
          ['Leave it, prof has good eyes', null],
        ]);
        if (!a) {
          api.fx({ sanity: 1 });
          return;
        }
        api.sfx('tick');
        await wait(0.4);
        api.sfx('tick');
        api.pass(10, false);
        if (a === 'good') {
          api.flag('lineweights', S1.week);
          api.fx({ sanity: 5 });
          api.toast('Now one can see which part is wall. Your next plot will come out better.');
        } else {
          api.fx({ sanity: -2 });
          api.sfx('bad');
          api.toast('Preview: one black rectangle. There is a place on the wall for that. Undo.');
        }
      }),
    });
    const pcq = F.p3(TB[3][0] + 4.3, 0, TB[3][1] + 0.4);
    ctx.spot({
      id: 'pi-work',
      at: pcq,
      r: 1.7,
      text: 'Work at the shared table',
      act: act(async (api) => {
        const a = await api.ask('Pi Lab', 'A free screen, a chair that does not squeak. What now?', [
          ['Clean up the plan, 40 min', 'plan'],
          ['Render one view, 60 min', 'render'],
          ['Rename layers, 10 min', 'layers'],
        ]);
        await api.fade(() => {
          api.pass(a === 'plan' ? 40 : a === 'render' ? 60 : 10);
          api.fx({ sanity: a === 'layers' ? 6 : 3, energy: -3 });
        });
        api.sfx('ok');
        if (a === 'plan') api.S.best.notes = Math.min(1, api.S.best.notes + 0.04);
        api.toast(
          a === 'plan'
            ? 'All doors open the right way now. You have better answers for the jury.'
            : a === 'render'
              ? 'It rendered with the roof layer off. Very well ventilated.'
              : '"Layer 47 copy copy" is now "walls". You feel clean.',
        );
      }),
    });
    // ---- people
    who({
      at: F.p3(PU[0] + 1.42, 0, 2.5),
      h: F.h(-PI / 2 - 0.4),
      look: 3,
      pose: 'stand',
      name: 'Lucius',
      hours: [9, 27],
      lines: [
        'Fourteen jobs only. Two are tests.',
        'It is not a queue if it is only me, right?',
        'Job 6 has a typo. So job 7 is job 6 again.',
        'I told my group I would print "a few things".',
        'Do not lean on the plotter. It can feel fear.',
        'If the cyan finishes at job 12 I will become a farmer.',
      ],
      talk: async (api) => {
        if (api.flag('marcus') === api.S.day + api.S.week * 10) {
          api.fx({ sanity: 2 });
          await api.talk(
            'Lucius',
            pick(['Your slot is after job 7. I marked it with a heart. By mistake.', 'Job 9 now. I can see the sea.']),
          );
          return;
        }
        const a = await api.ask('Lucius', 'Hi. Before you ask: yes, all fourteen are mine. You also printing?', [
          ['Can I slot in one A1?', 'one'],
          ['I buy you kopi, let me go first', 'kopi'],
          ['I help you roll, then we both go home', 'roll'],
          ['No, just looking', null],
        ]);
        if (!a) {
          await api.talk('Lucius', 'Looking is free. Ink is not.');
          return;
        }
        api.flag('marcus', api.S.day + api.S.week * 10);
        if (a === 'kopi' && api.S.cash < 1.5) {
          api.sfx('bad');
          await api.talk('Lucius', 'You have less than a kopi in your account. I will let you in out of pity.');
          return;
        }
        if (a === 'kopi') api.fx({ cash: -1.5, sanity: 4 });
        if (a === 'one') api.fx({ sanity: 4 });
        if (a === 'roll') {
          api.pass(15);
          api.fx({ sanity: 10 });
        }
        api.sfx('good');
        await api.talk(
          'Lucius',
          a === 'one'
            ? 'One only ah. If it is one PDF with nine pages I will know.'
            : a === 'kopi'
              ? 'Kopi siew dai. Pleasure doing business.'
              : 'Serious? You are the first person who touched my paper with love.',
        );
      },
    });
    who({
      at: [qq[0] + inP[0] * 1.5 + 1.5, y0, qq[1] + inP[1] * 1.5 + 0.2],
      h: F.h(-PI / 2),
      look: 16,
      pose: 'phone',
      name: 'Yu Fei',
      hours: [10, 26],
      lines: [
        'My crit is in twenty minutes. I am very calm. Look at my hands.',
        'One page only. One.',
        'Why is it always the PDF.',
        'I exported it on the escalator.',
        'If I run, level 5 to studio is ninety seconds. I timed it.',
      ],
      talk: async (api) => {
        const f = api.flag('shuting');
        if (f) {
          api.fx({ sanity: 3 });
          await api.talk(
            'Yu Fei',
            f === 'yes'
              ? pick(['Jury liked it! They asked who printed it. I said a friend.', 'I owe you one. I wrote it on my hand.'])
              : 'It is okay, I printed at A3 and stood closer.',
          );
          return;
        }
        const a = await api.ask('Yu Fei', 'Sorry sorry, I have one page and twenty minutes. Can I cut in front of you?', [
          ['Go, go, go', 'yes'],
          ['One page, I am watching', 'watch'],
          ['Sorry, I also dying', 'no'],
        ]);
        api.flag('shuting', a === 'no' ? 'no' : 'yes');
        if (a === 'no') {
          api.fx({ sanity: -2 });
          await api.talk('Yu Fei', 'Fair. We die in order.');
        } else {
          api.pass(8, false);
          api.fx({ sanity: a === 'yes' ? 9 : 6 });
          api.sfx('good');
          await api.talk(
            'Yu Fei',
            a === 'yes' ? 'You are a structural element of this school.' : 'One page. See? One. Okay it was two, but small.',
          );
        }
      },
    });
    who({
      at: F.p3(45.35, 0, 2.05),
      h: F.h(-PI / 2 - 0.7),
      look: 'staff',
      pose: 'type',
      name: 'Azri from IT',
      hours: [9, 19],
      lines: [
        'Did you turn it off? No, properly off.',
        'The printer is not offline. It is shy.',
        'Cyan is coming Thursday.',
        'Eighty per cent of my job is paper size. A3 is not A4 twice. Okay, it is.',
        'Please do not send the 900 MB file again. You know who you are.',
        'Wah, somebody cleared tray 1 by themselves? Marry that person.',
      ],
      talk: async (api) => {
        const a = await api.ask('Azri from IT', 'Yes, I can help. No, I cannot recover the file you did not save.', [
          ['Why is the printer offline?', 'off'],
          ['Any cyan?', 'cyan'],
          ['You okay or not?', 'ok'],
        ]);
        if (a === 'ok') {
          api.fx({ sanity: 9 });
          await api.talk(
            'Azri from IT',
            'First person to ask since August. I am okay. Here, take: flatten your PDF, print as image. Works every time.',
          );
        } else {
          api.fx({ sanity: 3 });
          await api.talk(
            'Azri from IT',
            a === 'cyan'
              ? 'Thursday. I also do not know which one.'
              : 'You sent it to the printer in the other building. Somebody at building 3 now has your floor plan. They like it.',
          );
        }
      },
    });
    const SE = (t, k, s) => F.p3(TB[t][0] - 2.75 + k * 1.1, 0, TB[t][1] + s * 0.98);
    who({
      at: SE(1, 1, 1),
      h: F.h(-PI / 2),
      seat: 0.45,
      pose: 'type',
      look: 9,
      name: 'Dexter',
      hours: [12, 31],
      lines: [
        'What day is it? No, do not tell me.',
        'Pi Lab never closes. So technically I never stay late.',
        'My script sorts 4,000 windows. I need eleven windows.',
        'The aircon changes sound at 3 am. Then you know.',
      ],
    });
    who({
      at: SE(2, 2, -1),
      h: F.h(PI / 2),
      seat: 0.45,
      pose: 'sit',
      look: 15,
      name: 'Syafiqah',
      hours: [10, 23],
      lines: [
        'We booked a room, but this table has the good socket.',
        'Group meeting: four people, five opinions, one laptop charger.',
        'I colour the plan, he removes the colour. We are a team.',
        'Sit lah, the wobbly end is free.',
      ],
    });
    who({
      at: SE(2, 3, 1),
      h: F.h(-PI / 2),
      seat: 0.45,
      pose: 'sit',
      look: 20,
      name: 'Elango',
      hours: [10, 23],
      lines: [
        'I removed the colour. It looks more serious now.',
        'If we call it "porous" we do not need to finish the wall.',
        'I will do the slides. I only open them, but I will do them.',
        'Who ate my curry puff? It was labelled.',
      ],
    });
    who({
      at: [-67.3, y0, 38.75],
      h: 1.4,
      seat: 0.38,
      pose: 'sleep',
      look: 2,
      name: 'Jun Hong',
      hours: [0, 11],
      lines: [
        'Mmf. Five minutes.',
        'I am not sleeping. I am rendering.',
        'Is it Friday? Please say no.',
        'Hostel is ten minutes away. That is ten minutes too far.',
      ],
    });
    // sheet starts half printed, so it never looks dead
    setSheet(0, 0.3);
    setSheet(1, 0.7);
    hx.push(() =>
      level5Hands({
        ...env,
        F,
        g,
        y0,
        A,
        chairs,
        boards: K,
        TB,
        BAG,
        PU,
        JU,
        GU,
        GV,
        LU,
        LV,
        AU,
        AV,
        traceT,
        glowM,
        ltLamp,
        glowA,
        lamps5,
        sP,
        inP,
        hP,
        qq,
        mach,
        jam,
        hx,
        week,
        lightTop,
      }),
    );
  })();
  await ctx.breath?.();
  for (const f of hx) {
    await f();
    await ctx.breath?.();
  }

  // no classes on Wednesday and Friday afternoons: the class people go home at 1 pm
  let day = -1;
  ctx.update((dt, t, P0, S0) => {
    if (S0.day === day) return;
    day = S0.day;
    for (const [o, h] of classFolk) o.hours = free(S0) ? [h[0], Math.min(13, h[1])] : [...h];
  });
}
