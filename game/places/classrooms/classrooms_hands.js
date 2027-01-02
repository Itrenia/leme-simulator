// What one takes hold of in LT1 and its foyer, the cohort classroom, the print room and the Pi Lab.
import * as T from '../../engine/three.module.min.js';
import { Build, painted, LOW, clamp } from '../../engine/kit.js';
import { P as PR, Lots, ringSolid, hollow } from '../studio/studio_props.js';
import { Pieces } from '../studio/studio_cut.js';
import { flyer, planeOpts } from '../studio/studio_fly.js';
import { hand } from './classrooms_kit.js';
const PI = Math.PI,
  INK = ['#1f4fa0', '#cf2f2a', '#1c7a4a', '#26282b'],
  pick = (a) => a[Math.floor(Math.random() * a.length)];
let API = null;
const day = (s) => s.week * 10 + s.day,
  once = (api, k) => {
    const d = day(api.S);
    if (api.flag(k) === d) return false;
    api.flag(k, d);
    return true;
  },
  joy = (api, k, fx, t) => {
    if (!once(api, k)) return false;
    api.fx(fx);
    if (t) api.toast(t, 4.8);
    return true;
  },
  note = (api, k, t) => {
    if (!api.flag(k)) {
      api.flag(k, 1);
      api.toast(t, 5);
    }
  },
  see =
    (f) =>
    (...a) => {
      const q = a.find((v) => v?.S && v?.toast);
      if (q) API = q;
      return f?.(...a);
    };
const metal = painted({ roughness: 0.3, metalness: 0.8 }, 0);
/** Small tools for one room: lay(build, u, y, v, r) in its frame, drop(...) for loose things, S() for sounds. */
function tools(e) {
  const { ctx, F, g, M } = e,
    lots = new Lots(ctx, g, M.paint),
    st = { P: null, S: null };
  ctx.update((dt, t, p, s) => {
    st.P = p;
    st.S = s;
  });
  let c = 0;
  ctx.update((dt, t, p) => {
    if ((c -= dt) < 0 && g.visible) {
      c = 0.2;
      lots.cull(p);
    }
  });
  const lay = (b, u, y, v, r = 0, m = M.paint) => {
      const o = b.isObject3D ? b : b.mesh(m);
      o.position.set(...F.p3(u, y, v));
      o.rotation.y = F.ry + r;
      g.add(o);
      return o;
    },
    drop = (key, b, u, y, v, r, o, q) =>
      lots.add(key, b, F.p3(u, y, v), F.ry + (r ?? 0), { ...o, on: { ...o.on, grab: see(o.on?.grab) } }, q);
  return {
    ...e,
    lots,
    st,
    lay,
    drop,
    S: (k, p, v = 1, q = 1) => ctx.hands?.sound?.(k, p, v, q),
    near: (p, d) => st.P && Math.abs(st.P.y - (p[1] ?? st.P.y)) < 4 && Math.hypot(st.P.x - p[0], st.P.z - (p[2] ?? p[1])) < d,
    box: (u, v, w, d, y0, y1, r = 0) => {
      const q = F.p(u, v);
      return ctx.rbox(q[0], q[1], w, d, F.ry + r, F.y + y0, F.y + y1);
    },
  };
}
/** Whiteboards one writes on: a surface over the frame, pens and an eraser on its tray. */
function boardsOf(e, list, { texts = {}, on = {} } = {}) {
  const { ctx, g, lots, BOARDS } = e,
    mat = new T.MeshStandardMaterial({ color: '#fbfcfa', roughness: 0.22, emissive: '#fff', emissiveIntensity: 0.05 });
  list.forEach((q, n) => {
    const m = new T.Mesh(new T.PlaneGeometry(q.w, q.h), mat);
    m.position.set(q.x, q.y, q.z);
    m.rotation.y = q.hd;
    g.add(m);
    let was = null;
    ctx.surface({
      mesh: m,
      w: q.w,
      h: q.h,
      tools: ['pen', 'eraser'],
      colors: INK,
      save: 'cl-' + (g.name || 'b') + n,
      reach: 3.2,
      draw: (k, w, h) => {
        k.save();
        k.scale(w / 508, h / 199);
        BOARDS[q.id in BOARDS ? q.id : 'wiped'](k, 508, 199);
        k.restore();
      },
      on: {
        change: (v, h, api) => {
          see()(api);
          was ??= v;
          const d = v - was;
          was = v;
          (on[q.id] ?? on.any)?.(d, h, api, q);
        },
      },
    });
    const c = Math.cos(q.hd),
      s = Math.sin(q.hd),
      k = Math.min(q.w * 0.25, 0.7);
    INK.slice(0, LOW ? 2 : 4).forEach((col, i) =>
      lots.add(
        'pen' + col,
        PR.marker(col),
        [q.tray[0] + c * (i * 0.17 - k), q.tray[1], q.tray[2] - s * (i * 0.17 - k)],
        q.hd + PI / 2 + 0.15 * (((i + n) % 3) - 1),
        { mass: 0.02, kind: 'marker', ink: col, stuff: 'plastic', name: 'marker', on: { grab: see() } },
      ),
    );
    lots.add('eras', PR.eraser(), [q.tray[0] + c * k, q.tray[1], q.tray[2] - s * k], q.hd + 0.1, {
      mass: 0.08,
      kind: 'eraser',
      stuff: 'plastic',
      name: 'board eraser',
      on: { grab: see() },
    });
  });
  void texts;
}
/** Chairs that roll and seat one. list: [x, y, z, heading the sitter looks]. taken: indexes that stay. */
function chairsOf(e, list, taken = new Set(), text = {}) {
  const { ctx, lots, M, chairG } = e,
    S = [];
  list.forEach(([x, y, z, h], i) => {
    const t = taken.has(i),
      q = lots.add(
        'chair',
        chairG,
        [x, y, z],
        h,
        { mass: 7, size: [0.46, 0.46, 0.46], wheels: false, stuff: 'plastic', name: 'chair', verb: 'push' },
        { type: t ? null : 'pushable', mat: M.paint },
      );
    if (t) ctx.rbox(x, z, 0.42, 0.42, h, y, y + 0.46);
    else S.push([q, x, y, z, h]);
  });
  lots.done();
  for (const [q, x, y, z, h] of S)
    ctx.seat({
      at: [x, y, z],
      h,
      height: 0.47,
      kind: 'chair',
      rides: q.h,
      on: {
        sit: (s, api) => {
          see()(api);
          joy(api, text.k ?? 'cl-sit', { energy: 3, sanity: 2 }, text.t);
        },
      },
    });
}
const switchPlate = (e, u, y, v, r, names, f) => {
  e.lay(new Build().surface('plastic').rbox('#f4f3ee', 0, 0, 0, 0.09 + names.length * 0.068, 0.1, 0.012, 0.005), u, y, v, r);
  const c = Math.cos(r),
    s = Math.sin(r);
  names.forEach((n, i) => {
    const x = (i - (names.length - 1) / 2) * 0.068,
      m = e.lay(
        new Build()
          .surface('plastic')
          .rbox('#ffffff', 0, 0, 0, 0.052, 0.07, 0.012, 0.004)
          .box('#c04a28', 0, 0.056, 0.0061, 0.012, 0.003, 0.0006, 0, 0, 0, 0),
        u + c * x + s * 0.008,
        y + 0.015,
        v - s * x + c * 0.008,
        r,
      );
    e.ctx.button({
      mesh: m,
      toggle: true,
      value: 1,
      travel: 0.005,
      axis: '-z',
      name: n,
      on: {
        change: (q, h, api) => {
          see()(api);
          f(i, q, api);
        },
      },
    });
  });
};

// ================================================================ LT1
export function lectureHands(e0) {
  const e = tools(e0),
    { ctx, F, g, seats, pans, taken, aisleAt, desk, top, hw, ctl, inClass, glowL, acq, lots, lay, drop, st: me, S, near, hx } = e,
    stage = e0.st,
    busy = new Set(taken);
  // ---- seats: the pan folds up by itself, comes down with you
  const d = new T.Object3D(),
    setPan = (i, k) => {
      const q = seats[i],
        h = q[3],
        s = Math.sin(h),
        c = Math.cos(h);
      d.position.set(q[0] - s * 0.16, q[1] + 0.44, q[2] - c * 0.16);
      d.rotation.set(-1.15 * k, h, 0, 'YXZ');
      d.updateMatrix();
      pans.setMatrixAt(i, d.matrix);
      pans.instanceMatrix.needsUpdate = true;
    };
  const fold = new Map();
  seats.forEach((q, i) => setPan(i, busy.has(q) ? 0 : 1));
  pans.instanceMatrix.setUsage(T.DynamicDrawUsage);
  let was = null;
  ctx.update((dt) => {
    if (!g.visible) return;
    const on = !!me.S && inClass(me.S);
    if (on !== was) {
      was = on;
      seats.forEach((q, i) => busy.has(q) && setPan(i, on ? 0 : 1));
    }
    for (const [i, f] of fold) {
      f.k += clamp(f.to - f.k, -dt * 4.5, dt * 4.5);
      setPan(i, f.k < 0 ? 0 : f.k);
      if (f.k === f.to) fold.delete(i);
    }
  });
  const npc = new Set();
  for (const p of ctx.people) if (p.seat) for (const q of seats) if (Math.hypot(p.at[0] - q[0], p.at[2] - q[2]) < 0.3) npc.add(q);
  const names = 'ABCDEFGHJKLMNPQRS';
  seats.forEach((q, i) => {
    if (npc.has(q) || (LOW && i % 2)) {
      if (npc.has(q)) setPan(i, 0);
      return;
    }
    ctx.seat({
      at: [q[0], q[1], q[2]],
      h: q[3],
      height: 0.47,
      kind: 'chair',
      name: `row ${names[q[4]]}`,
      when: () => !(busy.has(q) && me.S && inClass(me.S)),
      on: {
        sit: (h, api) => {
          see()(api);
          fold.set(i, { k: 1, to: 0 });
          S('cloth', h.pos, 0.5);
          const on = inClass(api.S),
            sock = q[6] % 3 === 1;
          if (once(api, 'lt-sit')) {
            if (sock) {
              api.fx({ energy: 4, sanity: 2 });
              api.toast('Beside the socket. Everybody knows about this seat. You charge a bit also.');
            } else if (q[4] < 3) {
              api.fx({ sanity: on ? 4 : 1 });
              api.toast(
                on
                  ? 'He looks at you when he says "as we all know". You nod.'
                  : 'Front row, empty hall. It feels like a very small TED talk.',
              );
            } else if (q[4] > 13) {
              api.fx({ energy: 5, sanity: -1 });
              api.toast('Last row, near the door. The door is a state of mind.');
            } else {
              api.fx({ sanity: 2 });
              api.toast('Row ' + names[q[4]] + ". Good view of other people's laptops.");
            }
          }
        },
        up: (h, api) => {
          see()(api);
          fold.set(i, { k: 0, to: 1 });
          setTimeout(() => S('clack', h.pos, 0.8, 0.7), 260);
          const P = me.P,
            a = q[5] === 0 ? -1 : q[5] === 2 ? 1 : q[6] < q[7] / 2 ? -1 : 1,
            w = aisleAt(q[4], a);
          if (P) {
            P.x = w[0];
            P.z = w[2];
            P.y = w[1];
          }
        },
      },
    });
  });
  // ---- lectern: mic, slides, light faders, screens
  const [du, dv] = desk,
    y = 1.131;
  lay(new Build().surface('plastic').rbox('#26292d', 0, 0, 0, 0.22, 0.018, 0.46, 0.007), du + 0.08, y - 0.002, dv + 0.2);
  const quah = (api, t) => {
    if (inClass(api.S)) {
      api.fx({ sanity: -1 });
      api.toast(t, 4.5);
      return true;
    }
    return false;
  };
  for (const [s, n] of [
    [-1, 'slide back'],
    [1, 'next slide'],
  ])
    ctx.button({
      mesh: lay(
        new Build().surface('plastic').rbox(s > 0 ? '#c4532d' : '#dfe3e4', 0, 0, 0, 0.034, 0.012, 0.05, 0.005),
        du + 0.13,
        y + 0.014,
        dv + 0.09 + s * 0.035,
      ),
      axis: '-y',
      travel: 0.005,
      name: n,
      on: {
        press: (h, api) => {
          see()(api);
          if (ctl.step(s))
            quah(
              api,
              pick([
                'Dr Quah: "I did not press that." He looks at the clicker, then at you.',
                'Dr Quah: "Interesting. That was actually the right slide."',
              ]),
            );
          else joy(api, 'lt-pres', { sanity: 3 }, 'Your hall, your slides. 460 seats hold their breath.');
        },
      },
    });
  ['stage lights', 'hall lights'].forEach((n, i) => {
    const m = lay(
      new Build()
        .surface('plastic')
        .rbox('#e9ebea', 0, 0, 0, 0.022, 0.016, 0.03, 0.005)
        .box('#c4532d', 0, 0.016, 0, 0.022, 0.0006, 0.003, 0, 0, 0, 0),
      du + 0.13,
      y + 0.014,
      dv + 0.21 + i * 0.05,
      PI,
    );
    lay(
      new Build().surface('plastic').box('#0f1113', 0, 0, 0, 0.13, 0.001, 0.006, 0, 0, 0, 0),
      du + 0.08,
      y + 0.0162,
      dv + 0.21 + i * 0.05,
    );
    ctx.slider({
      mesh: m,
      axis: 'x',
      min: 0,
      max: 0.1,
      value: 0,
      mass: 0.1,
      catch: 0,
      friction: 16,
      rides: false,
      stuff: 'plastic',
      name: n,
      on: {
        change: (v, h, api) => {
          see()(api);
          const k = 1 - v / 0.1;
          ctl.fade[i] = 0.04 + 0.96 * k;
          if (i) glowL.color.setScalar(0.12 + 0.88 * k);
          if (k < 0.1 && i && !h.said) {
            h.said = 1;
            setTimeout(() => (h.said = 0), 20000);
            if (!quah(api, 'Darkness. Dr Quah: "Good. Now you can finally see the slide." Somebody screams, a bit.'))
              joy(api, 'lt-dark', { sanity: 3 }, 'The hall goes dark. It becomes a cinema, or a church.');
          }
        },
      },
    });
  });
  let mic = 0;
  const led = lay(
    new T.Mesh(new T.SphereGeometry(0.004, 10, 8), new T.MeshBasicMaterial({ color: '#3a1512' })),
    du + 0.0,
    y + 0.018,
    dv + 0.38,
  );
  ctx.button({
    mesh: lay(new Build().surface('plastic').cyl('#c8402c', 0, 0, 0, 0.015, 0.012, 0.0135, 22), du + 0.05, y + 0.014, dv + 0.38),
    axis: '-y',
    travel: 0.005,
    toggle: true,
    name: 'microphone',
    on: {
      change: (v, h, api) => {
        see()(api);
        mic = v;
        led.material.color.set(v ? '#4de07a' : '#3a1512');
        if (v) {
          for (let i = 0; i < 5; i++) setTimeout(() => S('squeak', F.p3(3, 3, 0), 1, 1.6 + i * 0.12), i * 70);
          if (!quah(api, 'Feedback. 40 people wake up at once. Dr Quah: "Thank you, that is one way."'))
            api.toast('It is on. The guard outside says yes, it is on.');
        }
      },
    },
  });
  void mic;
  // laser pointer: the dot is where you look
  let cam = null,
    laser = 0,
    ptr = [0, 0],
    tease = 0;
  const dot = new T.Mesh(
      new T.CircleGeometry(0.022, 20),
      new T.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, opacity: 0.95, depthWrite: false }),
    ),
    halo = new T.Mesh(
      new T.CircleGeometry(0.06, 20),
      new T.MeshBasicMaterial({ color: '#ff5a3a', transparent: true, opacity: 0.25, blending: T.AdditiveBlending, depthWrite: false }),
    );
  dot.add(halo);
  dot.visible = false;
  dot.renderOrder = 5;
  g.add(dot);
  g.children[0].onBeforeRender = (r, s, c) => {
    if (c.isPerspectiveCamera) cam = c;
  };
  globalThis.addEventListener?.(
    'pointermove',
    (ev) => {
      if (ev.pointerType === 'mouse')
        ptr = document.pointerLockElement ? [0, 0] : [(ev.clientX / innerWidth) * 2 - 1, 1 - (ev.clientY / innerHeight) * 2];
      else ptr = [0, 0.12];
    },
    { passive: true },
  );
  const lp = drop(
    'laser',
    new Build()
      .surface('metal')
      .bar('#2b2e31', [0, 0.008, -0.06], [0, 0.008, 0.05], 0.008, 16)
      .bar('#c9ced2', [0, 0.008, 0.05], [0, 0.008, 0.062], 0.0062, 16)
      .box('#c8402c', 0, 0.0145, 0.02, 0.006, 0.003, 0.016),
    du - 0.16,
    y,
    dv + 0.3,
    0.6,
    {
      mass: 0.05,
      kind: 'laser',
      stuff: 'metal',
      name: 'laser pointer',
      useText: 'Laser',
      use: (api) => {
        see()(api);
        laser = laser ? 0 : 1;
        api.sfx('tick');
        if (laser) note(api, 'lt-laser', 'A red dot, very sure of itself. It points where you look.');
      },
      on: { grab: () => note(API, 'lt-lp', 'It has a button. Of course it has a button.'), drop: () => (laser = 0) },
    },
  );
  const O = new T.Vector3(),
    D = new T.Vector3(),
    n0 = new T.Vector3(F.e[0], 0, F.e[1]),
    sc = F.p3(1.44, 0, 0);
  ctx.update((dt) => {
    const h = lp.h,
      on = laser && h?.held && cam && g.visible;
    dot.visible = !!on;
    if (!on) return;
    O.setFromMatrixPosition(cam.matrixWorld);
    D.set(ptr[0], ptr[1], 0.5).unproject(cam).sub(O).normalize();
    const k = D.dot(n0),
      t = ((sc[0] - O.x) * n0.x + (sc[2] - O.z) * n0.z) / k;
    if (!(t > 0) || t > 60) {
      dot.visible = false;
      return;
    }
    O.addScaledVector(D, t);
    const [, v] = F.uv(O.x, O.z);
    if (Math.abs(v) > 9.4 || O.y < 0.2 || O.y > 4.4) {
      dot.visible = false;
      return;
    }
    dot.position.copy(O).addScaledVector(n0, 0.012);
    dot.rotation.y = F.h(0);
    dot.scale.setScalar(1 + Math.random() * 0.12 + t * 0.02);
    if (
      inClass(me.S) &&
      Math.hypot(O.x - stage[0], O.z - stage[2]) < 5 &&
      Math.abs(F.uv(stage[0], stage[2])[1] - v) < 0.4 &&
      O.y < 2.1 &&
      (tease += dt) > 1.2
    ) {
      tease = -25;
      API?.fx({ sanity: 2 });
      API?.toast('The dot sits on Dr Quah\'s forehead. "Yes, I am aware," he says, and goes on.');
    }
  });
  // ---- aircon with two keys
  let cold = 0;
  const [au, av] = F.uv(acq[0], acq[1]);
  for (const s of [-1, 1]) {
    const m = lay(
      new Build().surface('plastic').rbox(s > 0 ? '#c4532d' : '#2f6fb0', 0, 0, 0, 0.05, 0.03, 0.014, 0.005),
      au + s * 0.045,
      1.245,
      av + 0.028,
    );
    ctx.button({
      mesh: m,
      axis: '-z',
      travel: 0.006,
      name: s > 0 ? 'warmer' : 'colder',
      on: {
        press: (h, api) => {
          see()(api);
          const t = clamp(ctl.ac + s, 16, 26);
          ctl.ac = t;
          cold = 45;
          if (t === 24) joy(api, 'lt-ac', { sanity: 4 }, '24 degrees. Three people take off their hoodies and look at you with love.');
          if (t === 16) joy(api, 'lt-ac16', { sanity: -2 }, '16 degrees. The first hoodie goes up. Then all of them.');
        },
      },
    });
  }
  ctx.update((dt) => {
    if (cold > 0 && (cold -= dt) <= 0 && ctl.ac !== 19) {
      ctl.ac = 19;
      if (g.visible) API?.toast('Beep. The aircon is back at 19. It has its own plans.');
    }
  });
  // ---- paper planes from the top row to the stage
  {
    const u = 29.45;
    lay(
      new Build()
        .surface('timber')
        .rbox('#c7a072', 0, 0.82, 0, 0.34, 0.028, 1.5, 0.008)
        .surface('metal')
        .bar('#33363a', [0, 0, -0.6], [0, 0.82, -0.6], 0.014, 12)
        .bar('#33363a', [0, 0, 0.6], [0, 0.82, 0.6], 0.014, 12)
        .rbox('#33363a', 0, 0, -0.6, 0.3, 0.014, 0.06, 0.005)
        .rbox('#33363a', 0, 0, 0.6, 0.3, 0.014, 0.06, 0.005),
      u,
      top,
      0,
    );
    e.box(u, 0, 0.34, 1.5, top + 0.8, top + 0.848);
    const fly = flyer(ctx, {
      P0: () => me.P,
      land: (t, m) => {
        if (!API || m < 3) return;
        const [x] = F.uv(t.body.p.x, t.body.p.z),
          best = API.flag('ltPlane') ?? 0;
        if (m > best) API.flag('ltPlane', Math.round(m * 10) / 10);
        if (x < 6.6) {
          joy(API, 'lt-plane', { sanity: 7 });
          API.sfx('perfect');
          API.toast(
            `${m.toFixed(1)} m, it lands on the stage. ${inClass(me.S) ? 'Dr Quah unfolds it and reads your notes out loud.' : 'The empty hall applauds, in your head.'}`,
            5,
          );
        } else
          API.toast(
            `${m.toFixed(1)} m, row ${names[clamp(Math.round((x - 9.4) / 1.08), 0, 16)]}.${m > best && best ? ' New record.' : ''} The stage is further down.`,
          );
      },
    });
    for (let i = 0; i < 7; i++)
      drop('plane', PR.plane(), u, top + 0.858, -0.54 + i * 0.18, -PI / 2, {
        ...planeOpts,
        on: {
          grab: () => note(API, 'lt-pl', "Last week's handout, folded. The stage is 26 metres away. Hold to throw further."),
          throw: fly,
        },
      });
  }
  // ---- foyer: urns with taps, paper cups, curry puffs, water, umbrellas, poufs, notices
  const tu = 41.9,
    tv = 0.4;
  [
    ['#8a4a22', 'tea', -1.1],
    ['#33200f', 'coffee', -0.72],
  ].forEach(([col, n, b]) => {
    const m = lay(
        new Build()
          .surface('plastic')
          .rbox('#26292c', 0, 0, 0, 0.016, 0.05, 0.022, 0.005)
          .surface('metal')
          .cyl('#c9ced2', 0, -0.012, 0, 0.008, 0.014, 0.008, 12),
        tu - 0.05,
        0.86,
        tv + b,
      ),
      k = ctx.knob({ mesh: m, axis: 'z', turn: 1.2, name: `${n} tap`, on: { change: see() } });
    lay(
      new Build()
        .surface('metal')
        .cyl('#c9ced2', 0, 0, 0, 0.009, 0.07, 0.009, 12, 0, 0, PI / 2)
        .cyl('#c9ced2', -0.034, -0.02, 0, 0.007, 0.03, 0.008, 12),
      tu - 0.02,
      0.835,
      tv + b,
    );
    ctx.pour({
      from: { at: F.p3(tu - 0.054, 0.862, tv + b), flow: () => k.value },
      into: ['cup', 'bottle'],
      color: col,
      rate: 0.12,
      on: {
        level: (v, t, api) => {
          see()(api);
          t.taste = n;
        },
      },
    });
  });
  const sip = (api, t) => {
    see()(api);
    if (t.level < 0.06) return api.toast('Empty paper cup. It says "sustainable".');
    t.set(t.level - 0.4);
    api.sfx('pour');
    if (once(api, 'lt-tea')) api.fx({ energy: 5, sanity: 2 });
    api.toast(
      t.taste === 'coffee'
        ? 'Coffee from an urn. It has been warm since 2019.'
        : t.taste === 'tea'
          ? 'Tea from an urn. Tastes like a conference.'
          : 'Cold water, zero dollars. Best deal on campus.',
    );
  };
  for (let i = 0; i < 12; i++)
    drop('pcup', PR.papercup(), tu - 0.24 + (i % 3) * 0.1, 0.766, tv - 0.44 + Math.floor(i / 3) * 0.1, 0, {
      shape: 'cyl',
      size: [0.079, 0.092, 0.079],
      mass: 0.02,
      kind: 'cup',
      stuff: 'paper',
      name: 'paper cup',
      level: 0,
      volume: 0.18,
      useText: 'Drink',
      use: sip,
    });
  let puffs = 0;
  e.box(tu, tv + 0.45, 0.4, 0.5, 0.76, 0.785);
  for (let i = 0; i < 12; i++)
    drop('puff', PR.puff(), tu - 0.12 + (i % 3) * 0.12, 0.786, tv + 0.28 + Math.floor(i / 3) * 0.115, i, {
      shape: 'box',
      size: [0.1, 0.03, 0.07],
      mass: 0.06,
      kind: 'food',
      stuff: 'cloth',
      name: 'curry puff',
      useText: 'Eat',
      back: 9999,
      use: (api, t) => {
        see()(api);
        api.sfx('ok');
        const f = once(api, 'lt-puff');
        puffs++;
        api.fx(f ? { energy: 9, sanity: 3 } : { energy: 2, sanity: -puffs });
        api.toast(
          f
            ? 'Still warm. You nod at a professor. He is also taking two.'
            : ['', 'Number two. Hariz counts with his lips.', 'Number three. "One tray is missing," says Hariz, to nobody. To you.'][
                Math.min(2, puffs - 1)
              ] || 'Hariz looks away. It is out of his hands now.',
          4.5,
        );
        t.remove();
      },
    });
  {
    const wu = 38,
      wv = -hw(38) + 0.35,
      k = ctx.button({
        mesh: lay(new Build().surface('plastic').rbox('#2f6fb0', 0, 0, 0, 0.09, 0.02, 0.05, 0.007), wu, 1.06, wv + 0.215),
        axis: '-y',
        travel: 0.012,
        name: 'cold water',
        verb: 'hold',
        on: { press: (h) => (h.on = 1), release: (h) => (h.on = 0) },
      });
    lay(
      new Build()
        .surface('brushed')
        .rbox('#c9ced0', 0, 0, 0, 0.3, 0.012, 0.16, 0.004)
        .surface('metal')
        .tube(
          '#dde1e2',
          [
            [0, 0.29, -0.05],
            [0, 0.31, 0],
            [0, 0.27, 0.03],
          ],
          0.008,
          { seg: 10 },
        ),
      wu,
      0.86,
      wv + 0.27,
    );
    e.box(wu, wv + 0.27, 0.3, 0.16, 0.85, 0.874);
    ctx.pour({
      from: { at: F.p3(wu, 1.13, wv + 0.3), flow: () => (k.down ? 1 : 0) },
      into: ['bottle', 'cup'],
      color: '#cfe6ee',
      rate: 0.22,
    });
    drop('mybottle', PR.bottle('#d9674a'), wu + 0.12, 0.874, wv + 0.28, 0, {
      shape: 'cyl',
      mass: 0.25,
      kind: 'bottle',
      stuff: 'metal',
      name: 'forgotten bottle',
      level: 0,
      volume: 0.5,
      useText: 'Drink',
      use: (api, t) => {
        see()(api);
        if (t.level < 0.05) return api.toast('Empty. The tap is right here, hold the blue bar.');
        t.set(t.level - 0.3);
        api.sfx('pour');
        if (once(api, 'lt-water')) api.fx({ energy: 3, sanity: 1 });
        api.toast("Cold. Somebody else's bottle, but cold.");
      },
    });
  }
  if (hx.stand) ringSolid(ctx, hx.stand[0], hx.stand[1], 0.165, 0, 0.55);
  if (hx.stand)
    ['#2f4a6e', '#26282b', '#b8322c', '#4f7a3c'].forEach((c, k) =>
      lots.add('umb' + c, PR.umbrella(c), [hx.stand[0] + Math.cos(k * 1.6) * 0.07, 0.0915, hx.stand[1] + Math.sin(k * 1.6) * 0.07], k, {
        shape: 'cyl',
        size: [0.06, 0.76, 0.06],
        mass: 0.4,
        kind: 'umbrella',
        stuff: 'cloth',
        name: ['blue umbrella', 'black umbrella, one of forty', 'red umbrella', 'green umbrella'][k],
        stays: true,
        on: { grab: see((t, api) => note(api, 'lt-umb', "Everybody's umbrella is nobody's umbrella. That is the system.")) },
      }),
    );
  for (const [x, z, c, r] of hx.poufs ?? []) {
    const m = new Build()
      .surface('fabric')
      .lathe(
        c,
        [
          [0, 0.03],
          [r * 0.92, 0.03],
          [r * 0.99, 0.07],
          [r, 0.2],
          [r * 0.98, 0.34],
          [r * 0.9, 0.395],
          [r * 0.5, 0.41],
          [0, 0.4],
        ],
        0,
        0,
        0,
      )
      .surface('plastic')
      .tube(
        c,
        Array.from({ length: LOW ? 12 : 40 }, (_, i) => [
          Math.cos((i / (LOW ? 12 : 40)) * 2 * PI) * r * 0.955,
          0.365,
          Math.sin((i / (LOW ? 12 : 40)) * 2 * PI) * r * 0.955,
        ]),
        0.006,
        { closed: true },
      )
      .cyl('#26292c', 0, 0, 0, r * 0.7, 0.03, r * 0.7, 20)
      .mesh(e.M.paint);
    m.position.set(x, F.y, z);
    g.add(m);
    const q = ctx.pushable({
      mesh: m,
      at: [x, F.y, z],
      mass: 9,
      size: [r * 1.8, 0.4, r * 1.8],
      wheels: false,
      stuff: 'cloth',
      name: 'pouf',
      verb: 'push',
    });
    if (Math.hypot(x - F.p(39.75, 9.95)[0], z - F.p(39.75, 9.95)[1]) > 0.35)
      ctx.seat({
        at: [x, F.y, z],
        h: F.h(PI),
        height: 0.41,
        kind: 'sofa',
        rides: q,
        on: {
          sit: (s, api) => {
            see()(api);
            joy(api, 'lt-pouf', { energy: 2, sanity: 2 }, 'You sit low. Shoes pass. Everybody has good shoes except first-years.');
          },
        },
      });
  }
  for (const v of [-2.8, 2.8])
    for (const s of [-0.75, 0, 0.75]) {
      const q = F.p(39.5, v + s);
      ctx.seat({
        at: [q[0], F.y, q[1]],
        h: F.h(0),
        height: 0.47,
        kind: 'bench',
        on: {
          sit: (h, api) => {
            see()(api);
            joy(api, 'lt-bench', { energy: 2, sanity: 3 }, 'Thirty-one degrees and no slides. The foyer is the best part of the lecture.');
          },
        },
      });
    }
  // notices: pull them off, pin them back crooked
  {
    const u0 = 38,
      v0 = hw(38) - 0.19,
      N = [
        ['#f4e9c8', 'CRIT NIGHT', 'Thursday. Bring one model', 'and one friend.'],
        ['#fbfaf5', 'LOST', 'Steel ruler, 30 cm.', '"I know it was you."'],
        ['#dcebe0', 'FILM CLUB', 'Free popcorn.', 'The date was last month.'],
      ];
    N.forEach(([bg, a, b, c], i) => {
      const cv = document.createElement('canvas');
      cv.width = 210;
      cv.height = 297;
      const k = cv.getContext('2d');
      k.fillStyle = bg;
      k.fillRect(0, 0, 210, 297);
      hand(k, a, 14, 60, 30, i === 1 ? '#b8322c' : '#22357e', 800);
      hand(k, b, 14, 130, 16, '#26282b');
      hand(k, c, 14, 160, 16, '#26282b');
      for (let j = 0; j < 7; j++) {
        k.strokeStyle = '#aaa';
        k.strokeRect(j * 30, 247, 30, 50);
      }
      const t = new T.CanvasTexture(cv);
      t.colorSpace = T.SRGBColorSpace;
      const m = new T.Mesh(
        new T.BoxGeometry(0.21, 0.0016, 0.297),
        [0, 1, 2, 3, 4, 5].map((f) =>
          f === 2
            ? new T.MeshStandardMaterial({ map: t, roughness: 0.9 })
            : (hx.white ??= new T.MeshStandardMaterial({ color: '#f4f2ea', roughness: 0.9 })),
        ),
      );
      g.add(m);
      const yaw = F.h(-PI / 2),
        sl = ctx.slot({
          at: F.p3(u0 - 2.05 + i * 2.05, 1.05 + (i % 2) * 0.12, v0),
          r: 0.35,
          accepts: 'notice',
          yaw,
          rot: [PI / 2, 0, 0],
          name: 'free pin',
        });
      ctx.thing({
        mesh: m,
        at: F.p3(u0 - 2.05 + i * 2.05, 1.05, v0),
        mass: 0.02,
        size: [0.21, 0.008, 0.297],
        kind: 'notice',
        stuff: 'paper',
        drag: 1.2,
        name: a.toLowerCase(),
        slot: sl,
        on: {
          grab: see((q, api) => {
            if (i === 1) joy(api, 'lt-not', { sanity: 2 }, '"I know it was you." You check your bag. It was you.');
          }),
        },
      });
    });
  }
  lots.done();
}

// ================================================================ cohort classroom
export function cohortHands(e0) {
  const e = tools(e0),
    { ctx, F, g, y0, chairs, sat, bar, CL, ctl, glowC, lampsC, inClass, U1, U2, lots, lay, drop, st: me, S, near } = e,
    taken = new Set();
  chairs.forEach((c, i) => {
    if (
      sat.some((q) => Math.hypot(q[0] - c[0], q[2] - c[2]) < 0.05) ||
      ctx.people.some((p) => p.seat && Math.hypot(p.at[0] - c[0], p.at[2] - c[2]) < 0.25 && Math.abs(p.at[1] - c[1]) < 1)
    )
      taken.add(i);
  });
  chairsOf(e, chairs, taken, { k: 'co-chair', t: 'Mesh back, good lumbar. You are a chair person now.' });
  for (const [x, z, h] of bar) {
    const q = lots.add(
      'hstool',
      new Build()
        .surface('plastic')
        .lathe(
          '#b4cc2f',
          [
            [0, 0.655],
            [0.15, 0.655],
            [0.172, 0.664],
            [0.178, 0.68],
            [0.168, 0.7],
            [0.12, 0.694],
            [0, 0.686],
          ],
          0,
          0,
          0,
        )
        .surface('metal')
        .cyl('#8f9597', 0, 0.014, 0, 0.022, 0.64, 0.022, 14)
        .lathe(
          '#8f9597',
          [
            [0, 0],
            [0.19, 0],
            [0.195, 0.006],
            [0.18, 0.016],
            [0.03, 0.03],
            [0, 0.03],
          ],
          0,
          0,
          0,
        )
        .add(new T.TorusGeometry(0.13, 0.007, 8, 36), '#8f9597', 0, 0.26, 0, 0, PI / 2)
        .bar('#8f9597', [-0.13, 0.26, 0], [0.13, 0.26, 0], 0.006, 8),
      [x, y0, z],
      h,
      { mass: 6, size: [0.36, 0.69, 0.36], wheels: false, stuff: 'metal', name: 'bar stool', verb: 'push' },
      { type: 'pushable' },
    );
    (e.high ??= []).push([q, x, z, h]);
  }
  boardsOf(e, e0.boards, {
    on: {
      lunch: (d, h, api) => {
        if (d < -0.05) {
          if (once(api, 'co-wipe')) {
            api.fx({ sanity: -2 });
            setTimeout(() => {
              const k = h.g;
              k.save();
              k.globalCompositeOperation = 'source-over';
              k.scale(h.canvas.width / 508, h.canvas.height / 199);
              hand(k, 'WHO WIPED LUNCH ???', 90, 110, 26, '#b8322c');
              k.restore();
              h.tex.needsUpdate = true;
              api.toast('You turn away for a second. Somebody has already written on it.');
            }, 3500);
          }
        } else if (d > 0.0005)
          joy(api, 'co-lunch', { sanity: 3 }, 'Vote counted. "Anything" is still winning. Democracy tastes like chilli.');
      },
      maths: (d, h, api) => {
        if (d < -0.05) joy(api, 'co-math', { sanity: -3 }, 'Five pairs of eyes. That was problem 7. It was right, too.');
        else if (d > 0.0005)
          joy(api, 'co-math', { sanity: 3 }, 'You add a line under the eigenvalues. Zi Ning nods. Term 1 you would be proud.');
      },
      plan: (d, h, api) => {
        if (d < -0.03) joy(api, 'co-plan', { sanity: -4 }, 'It said DO NOT ERASE. In red. Underlined. Somewhere a phone starts to ring.');
      },
      any: (d, h, api) => {
        if (d > 0.0005) joy(api, 'co-draw', { sanity: 4 }, 'Ink on a wall, allowed. Strongest drawing you did this week.');
        else if (d < -0.1) joy(api, 'co-clean', { sanity: 1 }, 'Clean. Well, blue-ish. The dry marker was not dry marker.');
      },
    },
  });
  // ---- lockers with doors
  {
    let nl = 0;
    const L = [0, 1, 2, 3],
      shell = new Build(),
      door = new Build()
        .surface('metal')
        .rbox('#ffffff', 0.3, 0, 0, 0.598, 0.442, 0.016, 0.004)
        .surface('plastic')
        .rbox('#33363a', 0.52, 0.2, 0.009, 0.03, 0.06, 0.012, 0.004);
    for (let i = 0; i < 5; i++) door.box('#5c6264', 0.24, 0.34 + i * 0.016, 0.0082, 0.22, 0.005, 0.0012, 0, 0, 0, 0);
    const cu = (v) => 0.55 + v * 0.127;
    for (let k = 3; k < 7; k++) {
      const v = 1 + k * 0.62;
      for (const j of L) {
        const y = 0.06 + j * 0.46;
        const p = F.p(cu(v), v),
          a = (w, h, d, x, yy, z, c = '#c3c7c4') => {
            const q = F.p(cu(v) + x, v + z);
            shell.surface('metal').box(c, q[0], y0 + yy, q[1], w, h, d, F.ry);
          };
        void p;
        a(0.5, 0.012, 0.62, 0, y - 0.012, 0);
        a(0.012, 0.46, 0.62, -0.244, y - 0.01, 0, '#9aa09d');
        a(0.5, 0.46, 0.012, 0, y - 0.01, -0.305);
        if (k === 6) a(0.5, 0.46, 0.012, 0, y - 0.01, 0.305);
        e.box(cu(v), v, 0.5, 0.62, y - 0.03, y);
        const nn = 1 + k * 4 + j;
        lots.add(
          'cldoor',
          door,
          F.p3(cu(v) + 0.258, y, v + 0.302),
          F.h(0),
          {
            axis: '-y',
            max: 2.0,
            mass: 1.8,
            stuff: 'metal',
            name: `locker ${nn}`,
            on: {
              open: (h, api) => {
                see()(api);
                if (k === 5 && j === 2)
                  joy(api, 'co-23', { sanity: 5 }, 'Locker 23. Shoes from Term 1. Terence closes his eyes. "So it was 23."');
                else if ((k + j) % 3 === 0 && !h.told) {
                  h.told = 1;
                  note(
                    api,
                    'co-l' + nn,
                    [
                      'Four calculators. A small business.',
                      'A note: "if found, please also find my charger".',
                      'A pillow, a kettle, a timetable. Somebody lives here.',
                      'Eleven free tote bags inside a free tote bag.',
                      'Empty, and very clean. Suspicious.',
                    ][nl++ % 5],
                  );
                }
              },
            },
          },
          { type: 'hinge', tint: (k * 3 + j) % 7 === 0 ? '#b4cc2f' : (k + j) % 5 === 0 ? '#8d9294' : '#e3e5e2' },
        );
      }
    }
    {
      const q = F.p(cu(3.79), 3.79);
      shell.surface('metal').box('#c3c7c4', q[0], y0 + 1.9, q[1], 0.52, 0.014, 2.5, F.ry - 0.127);
    }
    g.add(shell.mesh(e.M.paint));
    const at = (k, j) => {
        const v = 1 + k * 0.62;
        return [cu(v), 0.063 + j * 0.46, v];
      },
      put = (k, j, key, b, o, r = PI / 2) => drop(key, b, ...at(k, j), r, o);
    put(5, 2, 'shoesT', PR.shoes('#2f6fb0'), {
      mass: 0.6,
      kind: 'shoes',
      stuff: 'cloth',
      name: 'shoes from Term 1',
      on: { grab: () => note(API, 'co-shoes', 'They have become a biology project.') },
    });
    put(
      4,
      2,
      'orange',
      new Build()
        .surface('plastic')
        .ball('#e8862a', 0, 0.034, 0, [0.036, 0.034, 0.036])
        .surface('timber')
        .cyl('#5f7a3a', 0, 0.066, 0, 0.004, 0.006, 0.003, 8),
      { shape: 'ball', mass: 0.12, bounce: 0.45, kind: 'ball', stuff: 'rubber', name: 'mandarin' },
    );
    put(3, 2, 'bagc', PR.bag('#31507a'), { mass: 1.5, kind: 'bag', stuff: 'cloth', name: 'backpack' });
    put(6, 1, 'parc', PR.parcel(0.24, 0.16, 0.18), { mass: 0.9, kind: 'box', stuff: 'paper', name: 'textbooks, unopened' });
    put(3, 1, 'jump', PR.jumper('#4f7a3c'), { mass: 0.5, kind: 'cloth', stuff: 'cloth', name: 'cohort hoodie' });
    put(6, 2, 'can', PR.can330('#e6d9a8'), { shape: 'cyl', mass: 0.33, kind: 'can330', stuff: 'metal', name: 'warm barley drink' });
  }
  // ---- teacher's desk: a cable, a timer, slides
  const tu = 30.2,
    tv = 9.75,
    ty = 0.931;
  e.box(tu, tv, 0.8, 1.4, 0.9, ty);
  const plug = new Build()
    .surface('plastic')
    .rbox('#1b1d20', 0, 0, 0, 0.024, 0.014, 0.05, 0.004)
    .surface('metal')
    .box('#c9ced2', 0, 0.003, 0.032, 0.016, 0.006, 0.014)
    .surface('rubber')
    .tube(
      '#1b1d20',
      [
        [0, 0.007, -0.025],
        [0.01, 0.007, -0.08],
        [-0.03, 0.007, -0.13],
        [0.02, 0.007, -0.16],
      ],
      0.004,
    );
  const mine = PR.laptop('#3a3d42');
  lay(mine, tu + 0.12, ty, tv + 0.36, F.h(0) - F.ry + PI);
  lay(new Build().surface('plastic').box('#0b0c0e', 0, 0, 0, 0.02, 0.007, 0.004), tu + 0.12 + 0.02, ty + 0.004, tv + 0.36 - 0.172);
  ctl.draw = (k, w, h) => {
    const q = k.createLinearGradient(0, 0, w, h);
    q.addColorStop(0, '#e9562f');
    q.addColorStop(1, '#5b2f63');
    k.fillStyle = q;
    k.fillRect(0, 0, w, h);
    for (let i = 0; i < 31; i++) {
      k.fillStyle = 'rgba(255,255,255,.85)';
      k.fillRect(30 + (i % 4) * 92, 30 + Math.floor(i / 4) * 66, 34, 42);
      k.fillStyle = '#fff';
      k.font = '600 13px Archivo, Arial';
      k.fillText(['final', 'final_2', 'FINAL', 'use this', 'render 9', 'untitled'][i % 6], 24 + (i % 4) * 92, 88 + Math.floor(i / 4) * 66);
    }
    k.fillStyle = '#fff';
    k.font = '800 46px Archivo, Arial';
    k.fillText('Your desktop. All of it.', 440, 300);
    k.font = '600 24px Archivo, Arial';
    k.fillText('1,204 unread. Fifty people can count.', 442, 340);
  };
  const port = ctx.slot({
    at: F.p3(tu + 0.19, ty + 0.001, tv + 0.16),
    r: 0.1,
    accepts: 'plug',
    yaw: F.h(PI / 2),
    name: 'HDMI',
    on: {
      put: (t, api) => {
        see()(api);
        api.sfx('click');
        ctl.nosig = 2.4;
        ctl.own = 0;
        setTimeout(() => {
          if (port.things.length) {
            ctl.own = 1;
            const c = inClass(api.S);
            if (once(api, 'co-hdmi')) api.fx({ sanity: c ? -3 : 2 });
            api.toast(
              c
                ? 'Both screens: your desktop. "final_FINAL_2" gets a laugh from the back row.'
                : 'No signal. No signal. Then all your unfinished work, 3.5 metres wide.',
              5,
            );
          }
        }, 2500);
      },
      take: (t, api) => {
        ctl.own = 0;
        ctl.nosig = 1.2;
        see()(api);
      },
    },
  });
  lots.add('plug', plug, F.p3(tu - 0.12, ty, tv + 0.1), F.h(PI / 2) + 0.5, {
    mass: 0.06,
    size: [0.03, 0.014, 0.08],
    kind: 'plug',
    stuff: 'plastic',
    name: 'HDMI cable',
    on: { grab: see() },
  });
  let left = 0;
  const tm = lay(
      new Build()
        .surface('plastic')
        .lathe(
          '#c8402c',
          [
            [0, 0],
            [0.034, 0],
            [0.038, 0.004],
            [0.04, 0.02],
            [0.034, 0.034],
          ],
          0,
          0,
          0,
        )
        .surface('paper')
        .lathe(
          '#f3efe4',
          [
            [0.0405, 0.012],
            [0.0408, 0.013],
            [0.0408, 0.019],
            [0.0405, 0.02],
          ],
          0,
          0,
          0,
        ),
      tu - 0.24,
      ty,
      tv - 0.1,
    ),
    tk = ctx.knob({
      mesh: lay(
        new Build()
          .surface('plastic')
          .lathe(
            '#c8402c',
            [
              [0.034, 0],
              [0.036, 0.004],
              [0.026, 0.024],
              [0.01, 0.03],
              [0, 0.031],
            ],
            0,
            0,
            0,
          )
          .box('#ffffff', 0, 0.026, 0.012, 0.004, 0.003, 0.014, 0, 0, 0, 0),
        tu - 0.24,
        ty + 0.035,
        tv - 0.1,
      ),
      axis: 'y',
      min: 0,
      max: 60,
      turn: 5.6,
      name: 'kitchen timer',
      verb: 'wind up',
      on: {
        rest: (v, h, api) => {
          see()(api);
          if (v > 2 && left <= 0) left = v / 3;
        },
      },
    });
  void tm;
  ctx.update((dt) => {
    if (left <= 0) return;
    left -= dt;
    tk.set(Math.max(0, left * 3), true);
    if (Math.random() < dt * 5) S('click', F.p3(tu, 1, tv), 0.3, 1.5);
    if (left <= 0) {
      for (let i = 0; i < 9; i++) setTimeout(() => S('metal', F.p3(tu, 1, tv), 0.9, 1.8), i * 70);
      if (API && near([...F.p(tu, tv)], 14)) {
        const c = inClass(me.S);
        API.toast(
          c
            ? 'RRRING. Fifty people put their pens down. Ms Zaleha looks at the timer, then at her watch, then at you.'
            : 'Time is up. For whom, nobody knows.',
        );
        if (c) joy(API, 'co-timer', { sanity: 3 });
      }
    }
  });
  for (const s of [0, 1])
    ctx.button({
      mesh: lay(
        new Build().surface('plastic').rbox(s ? '#c4532d' : '#dfe3e4', 0, 0, 0, 0.04, 0.012, 0.04, 0.005),
        tu - 0.22,
        ty,
        tv - 0.3 + s * 0.055,
      ),
      axis: '-y',
      travel: 0.005,
      name: ['the question', 'the clock'][s],
      on: {
        press: (h, api) => {
          see()(api);
          ctl.man = s;
          ctl.manT = 60;
          ctl.own = 0;
          if (inClass(api.S)) api.toast('Ms Zaleha: "Eh. Who is driving?"');
        },
      },
    });
  switchPlate(e, U1 + 0.095, 1.15, 4.75, F.h(0) - F.ry, ['room lights', 'screens'], (i, v, api) => {
    if (i) {
      ctl.on = v;
      if (!v) api.toast('Two white rectangles. Peace.');
      return;
    }
    glowC.color.setScalar(v ? 1 : 0.12);
    lampsC.forEach((l) => (l.power = v ? 22 : 1.2));
    if (!v && inClass(api.S)) {
      api.fx({ sanity: -1 });
      api.toast('"Woah." "Fire drill?" "Romantic." Ms Zaleha: "On. Now. Thank you."');
    }
  });
  // ---- dominoes: the toy of this room. A bell that sets them up again
  {
    const [cu2, cv] = CL[2] ?? CL[0],
      n = LOW ? 11 : 26,
      D = [],
      b = new Build().surface('plastic').rbox('#f6f3ea', 0, 0, 0, 0.03, 0.058, 0.009, 0.002);
    b.surface('plastic').box('#26282b', 0, 0.0285, 0.0046, 0.022, 0.001, 0.0004, 0, 0, 0, 0);
    for (const [x, y] of [
      [-0.007, 0.043],
      [0.007, 0.043],
      [0, 0.014],
    ])
      b.cyl('#26282b', x, y - 0.0002, 0.0046, 0.0026, 0.0004, 0.0026, 8, 0, PI / 2);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1),
        a = LOW ? 0 : Math.atan2(0.2 * PI * Math.cos(t * PI * 2) * 0.62, 0.78),
        v = cv - 1.0 + t * (LOW ? 0.32 : 0.78),
        u = cu2 + 0.36 + (LOW ? 0 : 0.062 * Math.sin(t * PI * 2));
      D.push(
        drop('domino', b, u, 0.7425, v, a, {
          mass: 0.022,
          size: [0.03, 0.058, 0.009],
          kind: 'domino',
          stuff: 'plastic',
          name: 'domino',
          grip: 0.45,
          stays: false,
          back: 120,
          on: { rest: () => fall() },
        }),
      );
    }
    ctx.update(() => {
      if (!g.visible) return;
      const A = ctx.hands?.awake;
      if (!A?.size) return;
      D.forEach((q, i) => {
        if (!q.h || !A.has(q.h) || q.h.held || q.h.body.ax[1].y > 0.985 || q.h.body.ax[1].y < 0.25) return;
        for (const j of [i - 1, i + 1]) {
          const o = D[j]?.h;
          if (o?.body && !A.has(o) && !o.held && o.body.ax[1].y > 0.95 && o.body.p.distanceTo(q.h.body.p) < 0.07) o.wake();
        }
      });
    });
    let said = 0;
    const fall = () => {
      const k = D.filter((q) => q.h?.body && q.h.body.ax[1].y < 0.7).length;
      if (k >= n * 0.85 && performance.now() - said > 5000) {
        said = performance.now();
        if (API) {
          joy(API, 'co-domino', { sanity: 6 });
          API.sfx('perfect');
          API.toast(
            `${k} of ${n}. ${k === n ? 'All of them. Insyirah films it.' : 'One stayed up. There is always one.'} Ring the bell to set them up again.`,
            5,
          );
        }
      }
    };
    ctx.button({
      mesh: lay(
        new Build()
          .surface('metal')
          .lathe(
            '#d9b64a',
            [
              [0.036, 0],
              [0.038, 0.004],
              [0.036, 0.018],
              [0.024, 0.034],
              [0.008, 0.04],
              [0, 0.04],
            ],
            0,
            0.008,
            0,
          )
          .cyl('#26282b', 0, 0, 0, 0.042, 0.009, 0.04, 24)
          .cyl('#d9b64a', 0, 0.047, 0, 0.004, 0.01, 0.004, 12)
          .ball('#d9b64a', 0, 0.059, 0, 0.0065),
        cu2 + 0.62,
        0.742,
        cv - 1.15,
        0,
        metal,
      ),
      axis: '-y',
      travel: 0.004,
      sound: 'glass',
      pitch: 1.7,
      name: 'bell',
      verb: 'ring',
      on: {
        press: (h, api) => {
          see()(api);
          said = performance.now();
          D.forEach((q, i) => setTimeout(() => q.h && !q.h.held && q.h.goHome(), i * 24));
        },
      },
    });
  }
  drop('bottleW', PR.bottle('#e0664a'), CL[1][0] + 0.35, 0.742, CL[1][1] + 0.3, 0, {
    shape: 'cyl',
    mass: 0.5,
    kind: 'bottle',
    stuff: 'metal',
    name: 'water bottle',
  });
  lots.done();
  for (const [q, x, z, h] of e.high ?? []) ctx.seat({ at: [x, y0, z], h, height: 0.7, kind: 'chair', rides: q.h, scoot: false });
}

// ================================================================ print room and Pi Lab
export function level5Hands(e0) {
  const e = tools(e0),
    {
      ctx,
      F,
      g,
      y0,
      A,
      chairs,
      boards,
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
      lightTop,
      lots,
      lay,
      drop,
      st: me,
      S,
      near,
      M,
    } = e,
    taken = new Set();
  chairs.forEach((c, i) => {
    if (ctx.people.some((p) => p.seat && Math.hypot(p.at[0] - c[0], p.at[2] - c[2]) < 0.25 && Math.abs(p.at[1] - c[1]) < 1)) taken.add(i);
  });
  chairsOf(e, chairs, taken, { k: 'pi-chair', t: 'A chair that does not squeak. You had forgotten that this exists.' });
  boardsOf(e, boards, {
    on: {
      any: (d, h, api) => {
        if (d > 0.0005) joy(api, 'pi-draw', { sanity: 4 }, 'You add a stair to option 14b. It was missing a stair the whole time.');
      },
    },
  });
  // ---- plotter: load the roll, press green, catch the sheet
  const sheetMat = new T.MeshStandardMaterial({ map: A.t, roughness: 0.85 }),
    white = (hx.white ??= new T.MeshStandardMaterial({ color: '#f4f2ea', roughness: 0.9 })),
    R = A.r.panel,
    sheetG = (() => {
      const q = new T.BoxGeometry(0.75, 0.002, 1.06),
        u = q.attributes.uv;
      for (let i = 0; i < u.count; i++) {
        const top = i >= 8 && i < 12;
        u.setXY(i, (R.x + (top ? u.getX(i) * R.w : 3)) / 1024, 1 - (R.y + (top ? (1 - u.getY(i)) * R.h : 3)) / 1024);
      }
      q.translate(0, 0.001, 0);
      return q;
    })(),
    pile = [];
  let catching = null;
  const newSheet = (i, mine) => {
    const m = new T.Mesh(sheetG, sheetMat);
    g.add(m);
    const at = F.p3(PU[i] - 0.1, 0.42, 1.55),
      t = ctx.thing({
        mesh: m,
        at,
        r: F.h(PI / 2),
        mass: 0.12,
        size: [0.75, 0.008, 1.06],
        kind: 'sheet',
        stuff: 'paper',
        drag: 0.9,
        name: mine ? 'your panel, still warm' : 'job ' + (6 + pile.length),
        stays: true,
        back: 9999,
        on: {
          grab: see((q, api) => {
            if (catching?.t === q) {
              const ok = q.body.p.y > y0 + 0.16;
              catching = null;
              if (ok) {
                api.sfx('perfect');
                joy(api, 'pr-catch', { sanity: 7 });
                api.S.best.panels = Math.min(1, api.S.best.panels + (api.S.best.panels > 0 && once(api, 'pr-panel') ? 0.05 : 0));
                api.toast('Caught, before the floor had it. Not one crease. Lucius claps twice.', 4.5);
              }
            }
          }),
          rest: (q, api) => {
            if (catching?.t === q) {
              catching = null;
              api = api ?? API;
              if (q.body.p.y < y0 + 0.12 && api) {
                api.sfx('bad');
                joy(api, 'pr-floor', { sanity: -3 });
                api.toast('It slid out of the basket onto the floor. One shoe print. It is called texture now.');
              }
            }
          },
        },
      });
    setTimeout(
      () => {
        if (t.held || t.gone || t.slot || !t.throw) return;
        t.throw([(Math.random() - 0.5) * 0.2, 0.1, 0]);
        const v = F.p(0, 1),
          o = F.p(0, 0);
        if (t.body) {
          t.body.v.x = (v[0] - o[0]) * 0.8;
          t.body.v.z = (v[1] - o[1]) * 0.8;
        }
      },
      mine ? 3400 : 60,
    );
    pile.push(t);
    if (pile.length > (LOW ? 4 : 8)) {
      const o = pile.shift();
      if (!o.held && !o.slot) o.remove();
      else pile.push(o);
    }
    return t;
  };
  mach.done = (i) => {
    const mine = mach.mine[i];
    mach.mine[i] = 0;
    if (g.visible) S('rip', F.p3(PU[i], 1, 1.3), 0.9);
    const t = newSheet(i, mine);
    if (mine) {
      catching = { t };
      API?.toast('NOW. Take it out of the basket before it slides off.', 3);
    }
    mach.run[i] = -0.35;
  };
  PU.forEach((u, i) => {
    ctx.button({
      mesh: lay(new Build().surface('plastic').rbox('#3f9a5b', 0, 0, 0, 0.05, 0.014, 0.034, 0.005), u + 0.62, 1.262, 1.2),
      axis: '-y',
      travel: 0.006,
      name: 'print',
      on: {
        press: (h, api) => {
          see()(api);
          if (mach.mine[i]) return api.toast('It is printing yours. Pressing again does not make it faster. You press again.');
          if (!rolls[i].things.length) return api.toast('No paper. The rolls are on the long table and in the rack.');
          if (i && (api.flag('cyanShake') ?? -1) !== day(api.S)) {
            api.sfx('bad');
            return api.toast('"Cyan low." Pull the blue cartridge out, shake it, push it back.');
          }
          if (api.S.cash < 2) return api.toast('$2 a test plot. You have less than a test plot.');
          api.fx({ cash: -2 });
          api.sfx('plot');
          mach.mine[i] = 1;
          mach.run[i] = 0.02;
          api.toast('Test plot, $2. About seven seconds. Stand in front of the basket and be ready to grab.', 4.5);
        },
      },
    });
  });
  const rolls = PU.map((u, i) =>
      ctx.slot({
        at: F.p3(u, 0.66, 0.62),
        r: 0.45,
        accepts: 'proll',
        yaw: F.ry,
        name: 'paper roll',
        on: {
          put: (t, api) => {
            see()(api);
            api.sfx('clack');
            joy(api, 'pr-load', { sanity: 3 }, 'New roll in. The plotter swallows the first ten centimetres to check if it is real.');
          },
          take: () => {
            if (mach.mine[i]) {
              mach.mine[i] = 0;
            }
            mach.hold[i] = 6;
          },
        },
      }),
    ),
    rollB = PR.roll(1.4, '#f4f2ea', 0.06);
  PU.forEach((u, i) =>
    lots.add('proll', rollB, F.p3(u, 0.66, 0.62), F.ry, {
      mass: 4,
      size: [1.4, 0.12, 0.12],
      kind: 'proll',
      stuff: 'paper',
      name: 'plotter roll',
      slot: rolls[i],
      stays: true,
      on: { grab: see() },
    }),
  );
  // cartridges of plotter 2: the blue one has to be shaken
  ['#1587b8', '#d43a86', '#e8c12a', '#1c1c1c'].forEach((c, k) => {
    const m = lay(
      new Build()
        .surface('plastic')
        .rbox(c, 0, 0, 0.012, 0.036, 0.13, 0.03, 0.005)
        .box('#e9ebea', 0, 0.03, 0.0275, 0.022, 0.04, 0.001, 0, 0, 0, 0)
        .box(c, 0, 0.01, -0.08, 0.03, 0.1, 0.16),
      PU[1] - 0.82 + k * 0.05,
      0.9,
      1.268,
    );
    let lv = 0,
      sh = 0;
    ctx.slider({
      mesh: m,
      axis: 'z',
      max: 0.14,
      mass: 0.3,
      catch: 0.004,
      stuff: 'plastic',
      name: ['cyan', 'magenta', 'yellow', 'black'][k],
      on: {
        change: (v, h, api) => {
          see()(api);
          if (k) return;
          const dv = v - lv;
          if (Math.sign(dv) !== Math.sign(h.dir ?? 0) && Math.abs(dv) > 0.0005) {
            h.dir = Math.sign(dv);
            if (h.grip) sh++;
          }
          lv = v;
          if (sh > 7) {
            sh = 0;
            if (once(api, 'cyanShake')) {
              api.sfx('good');
              api.fx({ sanity: 3 });
              api.toast('Shake, shake. 2%. That is one swimming pool, if it is small. It prints again today.', 4.5);
            }
          }
        },
      },
    });
  });
  // ---- A3 printers: nine trays that open, one sheet that is stuck
  const tray = new Build()
    .surface('plastic')
    .rbox('#cfd2cf', 0, 0, 0.352, 0.655, 0.225, 0.02, 0.006)
    .rbox('#4a5054', 0, 0.165, 0.363, 0.24, 0.028, 0.014, 0.005)
    .box('#b9bdbb', 0, 0.02, 0, 0.6, 0.008, 0.6)
    .box('#b9bdbb', -0.3, 0.02, 0, 0.008, 0.09, 0.6)
    .box('#b9bdbb', 0.3, 0.02, 0, 0.008, 0.09, 0.6)
    .surface('paper')
    .box('#fdfdf8', 0, 0.028, 0.03, 0.42, 0.045, 0.297);
  const jamT = (k) => k === 2;
  JU.forEach((u, i) => {
    for (let k = 0; k < 3; k++)
      lots.add(
        'ptray',
        tray,
        F.p3(u, 0.07 + k * 0.24, 0.95),
        F.ry,
        {
          axis: 'z',
          max: 0.4,
          mass: 4,
          stuff: 'plastic',
          name: `tray ${3 - k}`,
          on: {
            open: (h, api) => {
              see()(api);
              if (i === 1 && jam.on && !jamT(k))
                api.toast(k ? 'Nothing here, only one very old staple. Printer still angry.' : 'Tray 3. Paper size B4. Nobody knows why.');
              else if (i === 1 && jam.on) api.toast("There. The corner of somebody's site plan. Pull it out, slowly.");
            },
          },
        },
        { type: 'slider' },
      );
  });
  {
    let v0 = 0,
      t0 = 0,
      torn = 0,
      clk = 0;
    ctx.update((dt) => (clk += dt));
    const m = lay(
        new Build()
          .surface('paper')
          .sheet(
            '#fdfdf8',
            Build.at(0, 0, 0),
            8,
            14,
            (u, v, o) => o.set((u - 0.5) * 0.28, 0.02 * Math.sin(v * 9 + u * 3) * (1 - v) + 0.004, (v - 0.8) * 0.32),
            { both: true },
          ),
        JU[1] - 0.05,
        0.86,
        1.36,
      ),
      q = ctx.slider({
        mesh: m,
        axis: 'z',
        max: 0.34,
        mass: 0.5,
        catch: 0,
        friction: 12,
        rides: false,
        stuff: 'paper',
        name: 'stuck page',
        verb: 'pull',
        when: () => jam.on,
        on: {
          grab: (h) => {
            v0 = h.value;
            t0 = clk;
            torn = 0;
          },
          change: (v, h, api) => {
            see()(api);
            if (!h.grip || !jam.on) return;
            const n = clk,
              sp = (v - v0) / Math.max(0.008, n - t0);
            v0 = v;
            t0 = n;
            if (Math.random() < 0.3) S('rip', h.c, 0.25, 1.4);
            if (sp > 0.95) torn = 1;
            if (v > 0.31) {
              jam.on = false;
              h.grip = false;
              m.visible = false;
              api.flag('jamDay', day(api.S));
              api.pass(3, false);
              api.sfx(torn ? 'bad' : 'good');
              api.fx({ sanity: torn ? 2 : 7 });
              api.toast(
                torn
                  ? 'Rrrip. Half came out. The other half is now part of the printer. It works though.'
                  : 'Whole page, not torn. The printer wakes up and prints 11 pages for somebody else.',
                5,
              );
              setTimeout(() => q.set(0, true), 400);
            }
          },
        },
      });
    mach.jam = () => {
      m.visible = true;
      q.set(0, true);
    };
    ctx.updates.push(() => {
      if (m.visible !== jam.on) m.visible = jam.on;
    });
  }
  // ---- guillotine: put paper under, the edge is where the blade falls
  const pieces = new Pieces(ctx, M.paint, LOW ? 12 : 22),
    gu = GU + 0.09,
    gy = 0.912;
  {
    const b = new Build()
      .surface('metal')
      .rbox('#c4322a', 0, 0, 0.47, 0.03, 0.055, 0.98, 0.01)
      .box('#dfe4e7', 0.014, -0.034, 0.44, 0.003, 0.05, 0.86)
      .surface('rubber')
      .rbox('#17191b', 0, -0.006, 1.02, 0.046, 0.066, 0.16, 0.02)
      .surface('metal')
      .cyl('#8e9498', -0.03, 0.028 - 0.03, 0, 0.026, 0.06, 0.026, 18, 0, 0, PI / 2);
    let vmax = 0,
      last = 0;
    const m = lay(b, gu + 0.02, gy + 0.05, GV - 0.44);
    lay(
      new Build()
        .surface('brushed')
        .rbox('#c9ccca', 0, 0, 0, 1.0, 0.012, 0.86, 0.004)
        .surface('metal')
        .box('#8e9498', -0.49, 0, 0, 0.02, 0.018, 0.88),
      GU + 0.62,
      0.909,
      GV,
    );
    {
      const q = F.p(GU + 0.62, GV);
      ctx.rbox(q[0], q[1], 1.0, 0.86, F.ry, y0 + 0.9, y0 + 0.921);
    }
    const fr = {
      get x() {
        return F.p(gu, GV)[0];
      },
      get z() {
        return F.p(gu, GV)[1];
      },
      r: F.ry,
    };
    ctx.hinge({
      mesh: m,
      axis: '-x',
      min: 0,
      max: 1.05,
      value: 0.85,
      mass: 3,
      catch: 0.03,
      stuff: 'metal',
      push: false,
      name: 'guillotine',
      verb: 'pull down',
      on: {
        change: (v, h, api) => {
          see()(api);
          vmax = Math.max(vmax * 0.9, last - v);
          last = v;
          if (v < 0.06 && !h.shut2) {
            h.shut2 = 1;
            let n = 0;
            for (const t of [...pieces.all]) {
              if (!t.ready || t.held) continue;
              const c = t.body.p;
              if (Math.abs(c.y - y0 - gy) > 0.08) continue;
              if (pieces.cut(t, fr, 0, 0, 0, 0.004)) n++;
            }
            S('metal', h.c, 1, 1.3);
            if (n) {
              api.sfx('snap');
              const has = api.S.best.panels > 0;
              if (joy(api, 'pr-cut', { sanity: 4 })) {
                if (has) api.S.best.panels = Math.min(1, api.S.best.panels + 0.03);
                api.toast(has ? 'One clean line. The panel looks 10% more expensive.' : 'Clean cut. The scrap is now a very neat scrap.');
              }
            } else note(api, 'pr-air', 'You cut air. Lay a sheet across the steel edge first, then pull the arm.');
          }
          if (v > 0.25) h.shut2 = 0;
        },
      },
    });
    const stack = () => {
      for (let i = 0; i < 4; i++) {
        const q = F.p(GU + 0.5 + (i % 2) * 0.27, GV - 0.2 + (i > 1 ? 0.2 : 0));
        pieces.add(
          i % 2 ? 'white' : 'paper',
          [
            [-0.24, -0.16],
            [0.24, -0.16],
            [0.24, 0.16],
            [-0.24, 0.16],
          ],
          i % 2 ? 0.003 : 0.0015,
          q[0],
          y0 + 0.925 + i * 0.005,
          q[1],
          F.ry + (i - 1.5) * 0.06,
          { name: i % 2 ? 'foam board' : 'misprint' },
        );
      }
    };
    stack();
    let d0 = '';
    ctx.updates.push((dt, t, p, s) => {
      if (s && d0 !== day(s)) {
        if (d0) stack();
        d0 = day(s);
      }
    });
  }
  // ---- light table: a switch, trace paper you really draw on
  {
    const cv = glowM.material.map.image,
      pl = new T.Mesh(
        new T.BoxGeometry(1.2, 0.0012, 0.8),
        new T.MeshStandardMaterial({ color: '#f6efd6', transparent: true, opacity: 0.42, roughness: 0.6, depthWrite: false }),
      );
    lay(pl, LU, 0.918, LV);
    ctx.surface({
      mesh: pl,
      face: 'y',
      w: 1.2,
      h: 0.8,
      tools: ['pen', 'eraser', 'tape'],
      colors: ['#26282b', '#cf2f2a', '#2467a8'],
      width: { pen: 0.004 },
      save: 'pr-trace',
      on: {
        change: (v, h, api) => {
          see()(api);
          if (glowM.visible) {
            if (joy(api, 'pr-light', { sanity: 6, energy: -1 })) {
              api.S.best.site = Math.min(1, api.S.best.site + 0.02);
              api.toast('The old plan shines through. You keep the courtyard. The rest was noise.');
            }
          } else note(api, 'pr-dark', 'Hard to see what you trace. The switch is on the front edge.');
        },
      },
    });
    void cv;
    ctx.button({
      mesh: lay(new Build().surface('plastic').rbox('#c4532d', 0, 0, 0, 0.06, 0.028, 0.014, 0.005), LU + 0.6, 0.862, LV + 0.552),
      toggle: true,
      axis: '-z',
      travel: 0.006,
      name: 'light table',
      verb: 'switch',
      on: {
        change: (v, h, api) => {
          see()(api);
          glowM.visible = !!v;
          ltLamp.power = v ? 14 : 0.01;
          if (v) S('roll', h.c, 0.3, 2);
        },
      },
    });
    void lightTop;
    drop('penL', PR.pen('#26282b'), LU - 0.68, 0.891, LV + 0.44, 0.5, { mass: 0.012, kind: 'pen', ink: '#26282b', name: 'fineliner' });
  }
  // ---- forgotten prints: five rolls, one is yours
  const texts = [
    'A bus interchange by "Group 4". Good for wrapping models.',
    'Forty identical windows. Somebody loved them all.',
    'It IS yours. From week 2. The staircase goes nowhere, but the trees are good.',
    'A3 drawing in the middle of an A1 sheet. So much air.',
    'A family photo, one metre wide. You roll it up very carefully and put it back.',
  ];
  for (let k = 0; k < 5; k++)
    drop('fr', PR.roll(0.74, '#fbfaf4', 0.045), AU - 0.75 + k * 0.17, 0.891, AV, PI / 2 + (k - 2) * 0.05, {
      mass: 0.15,
      size: [0.74, 0.09, 0.09],
      kind: 'roll',
      stuff: 'paper',
      name: 'a roll, no name',
      useText: 'Unroll',
      use: (api) => {
        see()(api);
        api.sfx('rip');
        if (once(api, 'claimed')) api.fx({ sanity: k === 2 ? 6 : 2 });
        api.toast(texts[k], 5);
      },
      on: { grab: see() },
    });
  // ---- queue list one can write on, wall of shame with free pins, bin
  {
    const m = new T.Mesh(new T.PlaneGeometry(0.54, 0.763), new T.MeshStandardMaterial({ color: '#fdfcf6', roughness: 0.9 })),
      Q = A.r.queue;
    m.position.set(qq[0] + inP[0] * 0.121, y0 + 1.63, qq[1] + inP[1] * 0.121);
    m.rotation.y = hP;
    g.add(m);
    ctx.surface({
      mesh: m,
      w: 0.54,
      h: 0.763,
      tools: ['pen'],
      colors: ['#1d3fa0', '#c4322a'],
      width: { pen: 0.004 },
      save: 'pr-queue',
      draw: (k, w, h) => k.drawImage(A.c, Q.x, Q.y, Q.w, Q.h, 0, 0, w, h),
      on: {
        change: (v, h, api) => {
          see()(api);
          joy(api, 'queued', { sanity: 2 }, 'You are on the list, number ten. Lucius is numbers one to nine, spiritually.');
        },
      },
    });
  }
  for (const s of [17.9, 18.75]) {
    const o = sP.at(s);
    ctx.slot({
      at: [o[0] + inP[0] * 0.15, y0 + 1.1, o[1] + inP[1] * 0.15],
      r: 0.6,
      accepts: 'sheet',
      yaw: hP,
      rot: [PI / 2, 0, 0],
      name: 'free pin, wall of shame',
      on: {
        put: (t, api) => {
          see()(api);
          api.sfx('click');
          if (joy(api, 'shamed', { sanity: 6 })) api.toast('You pin it up yourself. Two people clap. It hurts less than the crit.');
        },
      },
    });
  }
  if (hx.bin) {
    let thrown = null;
    const bs = ctx.slot({
      at: [hx.bin[0], y0 + 0.42, hx.bin[1]],
      r: 0.3,
      accepts: (t) => ['ball', 'piece', 'sheet', 'scrap'].includes(t.kind),
      swallow: true,
      ring: false,
      sound: 'paper',
      name: 'bin',
      on: {
        put: (t, api) => {
          see()(api);
          if (t.kind === 'piece') pieces.all.delete(t);
          const d = thrown?.t === t ? Math.hypot(thrown.x - hx.bin[0], thrown.z - hx.bin[1]) : 0;
          if (d > 1.5) {
            api.sfx('good');
            api.toast(`${d.toFixed(1)} m into the blue bin.`);
            joy(api, 'pr-bin', { sanity: 3 });
          } else if (t.kind === 'sheet') api.toast('Two dollars, straight into the bin.');
        },
      },
    });
    hollow(ctx, bs, hx.bin[0], hx.bin[1], 0.235, y0, 0.61);
    for (let i = 0; i < 5; i++)
      drop('pball', PR.ball('#f7f5ee', 4 + (i % 2)), GU - 1.05 + i * 0.09, 0.912, GV + 0.55 - (i % 2) * 0.09, i, {
        shape: 'ball',
        mass: 0.03,
        bounce: 0.3,
        kind: 'ball',
        stuff: 'paper',
        name: 'misprint',
        keep: true,
        roll: 2.5,
        drag: 0.12,
        on: { throw: (t) => (thrown = { t, x: me.P?.x ?? 0, z: me.P?.z ?? 0 }) },
      });
  }
  {
    const q = F.p(AU + 0.9, AV + 0.2);
    void q;
    drop(
      'stap',
      new Build()
        .surface('metal')
        .rbox('#c4322a', 0, 0, 0, 0.045, 0.02, 0.15, 0.006)
        .rbox('#26282b', 0, 0.022, -0.005, 0.038, 0.026, 0.15, 0.008, 0, 0.08),
      37.0,
      0.761,
      1.1,
      0.4,
      {
        mass: 0.4,
        kind: 'stapler',
        stuff: 'metal',
        name: 'stapler',
        useText: 'Clack',
        use: (api) => {
          S('clack', null, 1);
          if (Math.random() < 0.2) api.toast('A tiny metal thing bounces away. It will find a foot.');
        },
      },
    );
  }
  // ---- Pi Lab: beanbags, switches, and a robot car with two levers
  BAG.forEach(([x, z], i) => {
    if (i === 2) return;
    const h = [2.2, 2.9, 1.5, 3.7][i];
    ctx.seat({
      at: [x, y0, z],
      h,
      height: 0.34,
      kind: 'sofa',
      name: 'beanbag',
      on: {
        sit: (s, api) => {
          see()(api);
          S('cloth', s.pos, 1, 0.6);
          if (once(api, 'pi-bag')) {
            api.pass(20, false);
            api.fx({ energy: 9, sanity: 3 });
            api.toast(
              pick([
                '20 minutes. You leave a perfect mould of yourself.',
                'You closed your eyes. Somebody put a hoodie on you. You do not know whose.',
              ]),
            );
          }
        },
      },
    });
  });
  switchPlate(e, 23.45, 1.15, 3.1, F.h(PI) - F.ry, ['Pi Lab lights', 'print room lights'], (i, v, api) => {
    for (const [l, k] of lamps5) if (!!k === !!i) l.power = v ? 20 : 1;
    glowA.color.setScalar(v ? 1 : 0.45);
    if (!v)
      api.toast(i ? 'From the print room, in the dark: "Job seven!"' : "Dexter does not notice. Dexter's face is lit by 4,000 windows.");
  });
  {
    const cu = 11.6,
      cv = 4.75,
      b = new Build()
        .surface('plastic')
        .rbox('#b4cc2f', 0, 0.03, 0, 0.13, 0.028, 0.2, 0.01)
        .box('#1c6b45', 0, 0.058, -0.01, 0.085, 0.003, 0.1, 0, 0, 0, 0)
        .surface('metal')
        .box('#c9ced2', -0.02, 0.061, 0.02, 0.018, 0.008, 0.018)
        .box('#1b1d20', 0.018, 0.061, -0.02, 0.024, 0.004, 0.024)
        .surface('plastic')
        .cyl('#e9ebea', -0.028, 0.058, 0.082, 0.012, 0.018, 0.012, 14)
        .cyl('#e9ebea', 0.028, 0.058, 0.082, 0.012, 0.018, 0.012, 14)
        .tube(
          '#c8402c',
          [
            [-0.02, 0.068, 0.02],
            [-0.01, 0.09, -0.03],
            [0.03, 0.075, -0.06],
          ],
          0.0016,
        )
        .tube(
          '#2f6fb0',
          [
            [0.0, 0.066, 0.02],
            [0.02, 0.095, 0.0],
            [0.035, 0.07, -0.05],
          ],
          0.0016,
        );
    b.surface('rubber');
    for (const x of [-0.075, 0.075])
      for (const z of [-0.062, 0.062])
        b.cyl('#17191b', x, 0.03 - 0.0125, z, 0.03, 0.025, 0.03, 20, 0, 0, PI / 2).cyl(
          '#e8c12a',
          x + Math.sign(x) * 0.0135,
          0.03 - 0.001,
          z,
          0.013,
          0.002,
          0.013,
          14,
          0,
          0,
          PI / 2,
        );
    const m = b.mesh(M.paint);
    g.add(m);
    let gas = 0,
      steer = 0,
      lapT = 0,
      crash = 0,
      dist = 0;
    const car = ctx.thing({
      mesh: m,
      at: F.p3(cu, 0.003, cv),
      r: F.ry + PI / 2,
      mass: 0.6,
      size: [0.18, 0.066, 0.2],
      kind: 'car',
      stuff: 'plastic',
      name: 'robot car',
      grip: 0.02,
      stays: true,
      on: {
        grab: see((t, api) => note(api, 'pi-car', "Somebody's Term 5 project. It works. The controller on the table is on.")),
        hit: (v, t, api) => {
          if (v > 1.4 && gas && api && performance.now() - crash > 4000) {
            crash = performance.now();
            api.toast(
              pick([
                'Crash. It reverses with dignity, if you let it.',
                'Beep. "Obstacle," says a very small voice.',
                'It hits a shoe. The shoe says sorry.',
              ]),
            );
          }
        },
      },
    });
    const px = 12.0 - 1.1,
      pv = 2.8 + 0.45,
      py = 0.758;
    lay(
      new Build()
        .surface('plastic')
        .rbox('#26292d', 0, 0, 0, 0.26, 0.024, 0.15, 0.01)
        .box('#0f1113', -0.06, 0.0242, 0, 0.007, 0.0006, 0.11, 0, 0, 0, 0)
        .surface('metal')
        .cyl('#c9ced2', 0.115, 0.02, -0.06, 0.003, 0.12, 0.002, 10)
        .surface('plastic')
        .ball('#c8402c', 0.115, 0.142, -0.06, 0.005),
      px,
      py,
      pv,
    );
    ctx.slider({
      mesh: lay(new Build().surface('plastic').rbox('#c4532d', 0, 0, 0, 0.03, 0.03, 0.022, 0.007), px - 0.06, py + 0.022, pv),
      axis: '-z',
      min: -0.045,
      max: 0.045,
      value: 0,
      mass: 0.1,
      catch: 0.006,
      friction: 18,
      rides: false,
      stuff: 'plastic',
      name: 'speed',
      verb: 'push',
      on: {
        change: (v, h, api) => {
          see()(api);
          gas = v / 0.045;
          if (gas) joy(api, 'pi-drive', { sanity: 5 }, 'It drives! Speed on the left, wheel on the right. Both stay where you leave them.');
        },
      },
    });
    ctx.knob({
      mesh: lay(
        new Build()
          .surface('plastic')
          .lathe(
            '#dfe3e4',
            [
              [0.022, 0],
              [0.032, 0.004],
              [0.032, 0.014],
              [0.022, 0.018],
              [0.02, 0.01],
            ],
            0,
            0,
            0,
          )
          .cyl('#dfe3e4', 0, 0, 0, 0.021, 0.008, 0.021, 20)
          .box('#c4532d', 0, 0.015, -0.027, 0.006, 0.004, 0.01),
        px + 0.055,
        py + 0.024,
        pv,
      ),
      axis: 'y',
      min: -1,
      max: 1,
      turn: 3.2,
      value: 0,
      name: 'wheel',
      verb: 'steer',
      on: {
        change: (v, h, api) => {
          see()(api);
          steer = Math.abs(v) < 0.08 ? 0 : v;
        },
      },
    });
    ctx.update((dt) => {
      if (!g.visible || !car.body || car.held || !gas) return;
      const B = car.body,
        up = B.ax[1].y;
      if (up < 0.6 || B.p.y > y0 + 0.4) {
        if (!car.stuck && up < 0.6) {
          car.stuck = 1;
          API?.toast('On its back, wheels spinning. Pick it up.');
        }
        return;
      }
      car.stuck = 0;
      car.wake();
      const f = B.ax[2],
        v = gas * 2.3,
        k = Math.min(1, dt * 14);
      B.v.x += (f.x * v - B.v.x) * k;
      B.v.z += (f.z * v - B.v.z) * k;
      B.w.y += (-steer * 2.9 * Math.sign(gas) * Math.min(1, Math.abs(gas) * 1.6) - B.w.y) * k;
      dist += Math.abs(v) * dt;
      if ((lapT -= dt) < 0) {
        lapT = 0.11;
        S('roll', B.p, 0.28 * Math.abs(gas) + 0.1, 2.2 + Math.abs(gas));
      }
      if (dist > 60) {
        dist = -1e9;
        joy(
          API ?? { flag: () => 0, S: me.S ?? { week: 0, day: 0 }, fx() {}, toast() {} },
          'pi-60',
          { sanity: 4 },
          '60 metres. Dexter lifts his feet without looking.',
        );
      }
    });
  }
  for (let i = 0; i < (LOW ? 4 : 8); i++)
    drop(
      'cone',
      new Build()
        .surface('rubber')
        .lathe(
          '#e8702a',
          [
            [0.034, 0],
            [0.036, 0.003],
            [0.03, 0.006],
            [0.02, 0.008],
            [0.006, 0.07],
            [0, 0.071],
          ],
          0,
          0,
          0,
        )
        .lathe(
          '#f7f4ea',
          [
            [0.0165, 0.026],
            [0.0168, 0.0262],
            [0.0122, 0.044],
            [0.0119, 0.044],
          ],
          0,
          0,
          0,
        ),
      13.6 + i * 1.05,
      0.003,
      4.75 + (i % 2 ? 0.34 : -0.34),
      0,
      { shape: 'cyl', size: [0.07, 0.071, 0.07], mass: 0.03, kind: 'cone', stuff: 'plastic', name: 'tiny traffic cone' },
    );
  lots.done();
}
