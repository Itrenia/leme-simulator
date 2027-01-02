// Things outside that one can play with: drinks machine, water cooler, bins and litter, frisbee, skipping stones, fish food, turtles, leaves, sprinklers.
import * as T from '../../engine/three.module.min.js';
import { Build, painted, canvas, V, clamp } from '../../engine/kit.js';
import { aim, pill, run, face, act, say, joy, tame, pick, rand, spray, wrap, reach, ARM, figs } from '../sports/sports_kit.js';
const skin = () => (SK ??= painted({ roughness: 0.5 }, 0.12));
let SK = null;

// ================================================================ drinks
export const DRINKS = [
    ['Winter melon', '#8a5a2c', '#f3d9a0', 1.4],
    ['Isotonic', '#2f6fb0', '#ffffff', 1.6],
    ['Grass jelly', '#26352b', '#9bd06a', 1.4],
    ['Chrysanthemum', '#e8c23a', '#ffffff', 1.4],
    ['Soya bean', '#f1ead6', '#5d8f3a', 1.5],
    ['Kopi, cold', '#4a2c1c', '#f0c97a', 1.8],
  ],
  cans = [];
const canGeo = (c, e) => {
  const b = new Build(),
    n = 0.033;
  b.lathe(
    '#cfd4d6',
    [
      [0, 0.003],
      [0.024, 0.003],
      [0.027, 0],
      [n, 0.008],
    ],
    0,
    0,
    0,
  );
  b.lathe(
    c,
    [
      [n, 0.008],
      [n, 0.104],
    ],
    0,
    0,
    0,
  );
  b.lathe(
    e,
    [
      [n + 0.0004, 0.034],
      [n + 0.0004, 0.066],
    ],
    0,
    0,
    0,
  );
  b.lathe(
    '#cfd4d6',
    [
      [n, 0.104],
      [0.027, 0.113],
      [0.0275, 0.116],
      [0.025, 0.114],
      [0, 0.112],
    ],
    0,
    0,
    0,
  );
  b.box('#b9bfc1', 0, 0.1135, 0.007, 0.012, 0.0015, 0.022, 0, 0, 0, 0);
  return b.geo();
};
/** A full can at a place in the world. */
export function can(ctx, i, at, o = {}) {
  const [name, c, e] = DRINKS[i],
    m = new T.Mesh(canGeo(c, e), skin());
  m.castShadow = !ctx.low;
  ctx.scene.add(m);
  let left = 0,
    open = false;
  const t = ctx.thing({
    mesh: m,
    at,
    shape: 'cyl',
    mass: 0.35,
    kind: 'can',
    stuff: 'metal',
    name,
    stays: true,
    useText: 'Open',
    use: async (api, h) => {
      if (!open) {
        open = true;
        left = 3;
        h.o.useText = 'Drink';
        ctx.hands.sound('click', h.at, 1, 1.2);
        setTimeout(() => ctx.hands.sound('splash', h.at, 0.2, 2), 70);
        if (shaken > 5) {
          spray(ctx, [h.at.x, h.at.y + 0.1, h.at.z], 40, { up: 3.4, out: 1.3 });
          left = 1;
          api.toast('It was shaken. You wear most of it.', 3);
          api.fx({ sanity: -1 });
        }
        return;
      }
      if (!left) {
        api.toast('Empty. A bin would like it.', 2);
        return;
      }
      left--;
      const a = h.o.hold.at,
        r = h.o.hold.rot;
      for (let k = 0; k <= 14; k++) {
        const u = Math.sin((k / 14) * Math.PI);
        a[0] = -0.24 + u * 0.2;
        a[1] = 1.24 + u * 0.32;
        a[2] = 0.36 - u * 0.14;
        r[0] = -u * 1.1;
        await new Promise((q) => setTimeout(q, 34));
      }
      ctx.hands.sound('pour', h.at, 0.2, 1.5);
      api.fx({ energy: 3, sanity: left ? 0 : 2 });
      if (!left) {
        h.o.useText = 'Shake it';
        h.name = h.o.name = 'Empty can';
        h.mass = h.body.mass = 0.03;
        h.kind = 'litter';
      }
    },
    hold: { at: [-0.24, 1.24, 0.36], rot: [0, 0, 0] },
    on: {
      hit: (v) => {
        if (!open) shaken += v > 2 ? 2 : 0;
      },
    },
    ...o,
  });
  let shaken = 0;
  cans.push(t);
  while (cans.length > (ctx.low ? 8 : 16)) {
    const k = cans.findIndex((q) => !q.held && !q.slot);
    if (k < 0) break;
    cans.splice(k, 1)[0].remove();
  }
  return t;
}
/** at = foot of the wall it stands against, h = the way it looks. Press a key, the coil turns, the can drops into the tray. */
export function vending(ctx, { at, h, id }) {
  const g = new T.Group(),
    b = new Build(),
    s = Math.sin(h),
    c = Math.cos(h),
    W = (x, y, z) => [at[0] + c * x + s * z, at[1] + y, at[2] - s * x + c * z],
    low = ctx.low;
  g.position.set(...W(0, 0, 0.42));
  g.rotation.y = h;
  g.name = 'vending';
  ctx.scene.add(g);
  b.rbox('#c8402c', 0, 0.06, -0.1, 1.02, 1.8, 0.62, 0.035)
    .box('#26292d', 0, 0, -0.1, 0.94, 0.07, 0.54)
    .rbox('#23262a', -0.12, 0.62, 0.2, 0.7, 1.16, 0.05, 0.015)
    .rbox('#d9dcdc', 0.38, 0.62, 0.21, 0.2, 1.16, 0.05, 0.015);
  for (const y of [0.92, 1.24, 1.56]) b.box('#8b9195', -0.12, y - 0.022, 0.09, 0.64, 0.015, 0.2);
  b.rbox('#23262a', -0.12, 0.27, 0.235, 0.62, 0.02, 0.17, 0.008).rbox('#23262a', -0.12, 0.27, 0.318, 0.62, 0.075, 0.014, 0.006);
  for (const x of [-0.425, 0.185]) b.rbox('#23262a', x, 0.27, 0.235, 0.014, 0.16, 0.17, 0.005);
  b.box('#0f1112', -0.12, 0.29, 0.213, 0.6, 0.2, 0.01);
  b.rbox('#1b1e21', 0.38, 1.6, 0.24, 0.15, 0.1, 0.012, 0.005)
    .box('#101214', 0.38, 0.86, 0.238, 0.008, 0.05, 0.006)
    .cyl('#8b9195', 0.42, 0.88, 0.24, 0.012, 0.006, 0.012, 14);
  g.add(b.mesh(painted({ roughness: 0.35, metalness: 0.1 }, 0.15)));
  const sign = canvas(512, 128, (q) => {
      q.fillStyle = '#f4efe2';
      q.fillRect(0, 0, 512, 128);
      q.fillStyle = '#c8402c';
      q.font = '900 62px Archivo, Arial';
      q.textAlign = 'center';
      q.fillText('Ice cold, mostly', 256, 84);
    }),
    sm = new T.Mesh(new T.PlaneGeometry(0.98, 0.2), new T.MeshBasicMaterial({ map: sign }));
  sm.position.set(0, 1.76 - 0.02, 0.2125);
  sm.position.y = 1.745;
  g.add(sm);
  const back = new T.Mesh(new T.PlaneGeometry(0.62, 1.06), new T.MeshBasicMaterial({ color: '#dfeef2' }));
  back.position.set(-0.12, 1.19, -0.02);
  g.add(back);
  const G = DRINKS.map((d) => canGeo(d[1], d[2])),
    inst = G.map((q) => {
      const m = new T.InstancedMesh(q, skin(), 6);
      m.userData.live = true;
      g.add(m);
      return m;
    }),
    M = new T.Matrix4(),
    slotAt = (i) => [-0.33 + (i % 3) * 0.21, 0.92 + (2 - Math.floor(i / 3)) * 0.32];
  const row = (i, push = 0) => {
    const [x, y] = slotAt(i);
    for (let k = 0; k < 6; k++) {
      M.setPosition(
        x + (k % 2 ? 0.045 : -0.045),
        y - 0.007 + (k === 5 && push > 0.9 ? -99 : 0),
        0.15 - Math.floor(k / 2) * 0.075 + (k > 3 ? push * 0.05 : 0),
      );
      inst[i].setMatrixAt(k, M);
    }
    inst[i].instanceMatrix.needsUpdate = true;
  };
  DRINKS.forEach((_, i) => {
    row(i);
    inst[i].computeBoundingSphere();
  });
  const glass = new T.Mesh(
    new T.PlaneGeometry(0.66, 1.1),
    new T.MeshStandardMaterial({ color: '#cfe4ea', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2 }),
  );
  glass.position.set(-0.12, 1.2, 0.228);
  g.add(glass);
  {
    const p = W(0, 0, 0.32);
    ctx.rbox(p[0], p[2], 1.04, 0.62, h, at[1], at[1] + 1.88);
    const t = W(-0.12, 0, 0.655);
    ctx.rbox(t[0], t[2], 0.62, 0.17, h, at[1] + 0.05, at[1] + 0.29);
    const l = W(-0.12, 0, 0.74);
    ctx.rbox(l[0], l[2], 0.62, 0.014, h, at[1] + 0.29, at[1] + 0.345);
    const n = W(0, 1.2, 1);
    ctx.lamp(n[0], at[1] + 1.4, n[2], 9, 5, '#dff2ff', 0.1);
  }
  let busy = false;
  DRINKS.forEach(([name, col, , price], i) => {
    const kb = new Build();
    kb.rbox(col, 0, -0.024, 0, 0.12, 0.048, 0.018, 0.007).box('#ffffff', 0, -0.006, 0.0095, 0.07, 0.012, 0.0015);
    const m = kb.mesh(skin(), false);
    m.position.set(0.38, 1.5 - i * 0.085, 0.243);
    g.add(m);
    ctx.button({
      mesh: m,
      axis: '-z',
      travel: 0.007,
      sound: 'click',
      name: `${name}, $${price.toFixed(2)}`,
      verb: 'press',
      on: {
        press: async (_h, api) => {
          if (busy) return;
          if (api.S.cash < price) {
            api.sfx('bad');
            api.toast(`$${price.toFixed(2)}. You have $${api.S.cash.toFixed(2)}.`, 2.2);
            return;
          }
          busy = true;
          api.fx({ cash: -price });
          ctx.hands.sound('metal', W(0.4, 0.9, 0.7), 0.35, 2.2);
          ctx.hands.sound('roll', W(0, 1, 0.5), 0.4, 1.4);
          for (let k = 0; k <= 16; k++) {
            row(i, k / 16);
            await new Promise((r) => setTimeout(r, 34));
          }
          const drops = (api.flag('vend') ?? 0) + 1;
          api.flag('vend', drops);
          if (drops % 9 === 4) {
            ctx.hands.sound('creak', W(0, 1, 0.5), 0.5);
            api.toast('It hangs on the edge. Hit the glass.', 3);
            stuck = i;
            busy = false;
            return;
          }
          fall(i);
          setTimeout(() => row(i), 900);
          busy = false;
        },
      },
    });
  });
  let stuck = null;
  const fall = (i) => {
    const t = can(ctx, i, W(-0.12 + rand(-0.1, 0.1), 0.4, 0.665), { r: rand(0, 6) });
    t.wake?.();
    setTimeout(() => t.throw?.([c * rand(-0.2, 0.2), -0.6, -s * rand(-0.2, 0.2)]), 30);
    ctx.hands.sound('thud', W(0, 0.4, 0.7), 0.6);
    ctx.hands.sound('metal', W(0, 0.4, 0.7), 0.5);
  };
  ctx.button({
    mesh: glass,
    travel: 0,
    sound: 'glass',
    name: 'The glass',
    verb: 'hit',
    on: {
      press: (_h, api) => {
        ctx.hands.sound('thud', W(0, 1, 0.6), 0.8);
        g.position.x += 0.006;
        setTimeout(() => (g.position.x -= 0.006), 60);
        if (stuck !== null) {
          const i = stuck;
          stuck = null;
          fall(i);
          row(i);
          if (Math.random() < 0.5) {
            fall((i + 1) % 6);
            api.toast('Two. You look left and right.', 2.6);
          }
        }
      },
    },
  });
  void low;
  void id;
  return g;
}

// ================================================================ water cooler with a bottle filler
export function cooler(ctx, { at, h }) {
  const s = Math.sin(h),
    c = Math.cos(h),
    W = (x, y, z) => [at[0] + c * x + s * z, at[1] + y, at[2] - s * x + c * z],
    g = new T.Group(),
    b = new Build();
  g.position.set(at[0], at[1], at[2]);
  g.rotation.y = h;
  ctx.scene.add(g);
  const ST = '#b9c0c3';
  b.rbox(ST, 0, 0.0, 0.17, 0.46, 0.86, 0.34, 0.03)
    .rbox(ST, 0, 0.86, 0.19, 0.5, 0.05, 0.4, 0.02)
    .rbox('#7d868a', 0, 0.895, 0.2, 0.4, 0.018, 0.3, 0.008)
    .rbox(ST, 0, 0.9, 0.055, 0.46, 0.62, 0.11, 0.03)
    .rbox('#3b4246', 0, 1.0, 0.12, 0.28, 0.36, 0.02, 0.01)
    .cyl('#e9eeef', 0, 1.36, 0.15, 0.016, 0.035, 0.02, 16);
  b.tube('#dfe4e6', [V(-0.14, 0.9, 0.16), V(-0.14, 0.97, 0.17), V(-0.125, 0.985, 0.2)], 0.008);
  for (let i = 0; i < 5; i++) b.box('#5b6468', -0.1 + i * 0.05, 0.913, 0.2, 0.006, 0.002, 0.2);
  g.add(b.mesh(painted({ metalness: 0.55, roughness: 0.3 }, 0.1)));
  {
    const p = W(0, 0, 0.18);
    ctx.rbox(p[0], p[2], 0.5, 0.38, h, at[1], at[1] + 0.914);
    const q = W(0, 0, 0.055);
    ctx.rbox(q[0], q[2], 0.46, 0.11, h, at[1] + 0.9, at[1] + 1.52);
  }
  const kb = new Build();
  kb.cyl('#2f8fb0', 0, 0, 0, 0.026, 0.016, 0.024, 24);
  const m = kb.mesh(skin(), false);
  m.rotation.x = Math.PI / 2;
  m.position.set(0.18, 1.2, 0.112);
  g.add(m);
  let on = false,
    n = 0;
  ctx.button({
    mesh: m,
    axis: '-y',
    travel: 0.008,
    name: 'Cold water',
    verb: 'hold',
    sound: 'click',
    on: { press: () => (on = true), release: () => (on = false) },
  });
  const bb = new Build(),
    prof = [
      [0, 0],
      [0.034, 0],
      [0.037, 0.006],
      [0.037, 0.15],
      [0.03, 0.175],
      [0.019, 0.19],
      [0.019, 0.2],
    ];
  bb.lathe('#8fc7d6', prof, 0, 0, 0).cyl('#2b3a3f', 0, 0.2, 0, 0.021, 0.03, 0.021, 24);
  const bm = bb.mesh(new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.7, roughness: 0.15 }));
  ctx.scene.add(bm);
  const bottle = ctx.thing({
    mesh: bm,
    at: W(0.16, 0.92, 0.27),
    shape: 'cyl',
    mass: 0.4,
    kind: 'waterbottle',
    stuff: 'plastic',
    name: 'Lost water bottle',
    level: 0.1,
    liquid: '#bfe3ee',
    volume: 0.6,
    useText: 'Drink',
    hold: { at: [-0.24, 1.22, 0.36], rot: [0, 0, 0] },
    use: async (api, t) => {
      if (t.level < 0.12) {
        api.toast('Empty. The cooler is free.', 2);
        return;
      }
      const a = t.o.hold.at,
        r = t.o.hold.rot;
      for (let k = 0; k <= 16; k++) {
        const u = Math.sin((k / 16) * Math.PI);
        a[1] = 1.22 + u * 0.32;
        a[2] = 0.36 - u * 0.14;
        r[0] = -u * 0.6;
        await new Promise((q) => setTimeout(q, 34));
      }
      t.set(Math.max(0, t.level - 0.34));
      joy(api, 'water', { energy: 3 });
    },
  });
  ctx.slot({ at: W(0, 0.914, 0.19), r: 0.17, accepts: 'waterbottle', name: 'under the tap' });
  ctx.pour({ from: { at: W(0, 1.35, 0.15), flow: () => (on ? 1 : 0) }, into: ['waterbottle', 'cup'], color: '#cfe6ee', on: {} });
  let st = 0;
  ctx.update((dt, _t, P) => {
    if (!on) return;
    st -= dt;
    if (st < 0) {
      st = 0.06;
      if (Math.hypot(P.x - at[0], P.z - at[2]) < 8) spray(ctx, W(0, 0.93, 0.19), 2, { up: 0.5, out: 0.3, size: 0.4 });
      if (++n % 60 === 0) ctx.hands.sound('pour', W(0, 1, 0.2), 0.4);
    }
  });
  void bottle;
  void wrap;
  return g;
}

// ================================================================ litter and bins
export function rubbish(ctx, { bins, spots }) {
  const { low } = ctx,
    geo = [
      () => {
        const b = new Build();
        b.lathe(
          '#f1eee6',
          [
            [0, 0.002],
            [0.034, 0.002],
            [0.036, 0],
            [0.046, 0.12],
            [0.044, 0.12],
            [0.034, 0.008],
            [0, 0.006],
          ],
          0,
          0,
          0,
        )
          .lathe(
            '#c9602d',
            [
              [0.0385, 0.03],
              [0.0435, 0.085],
            ],
            0,
            0,
            0,
          )
          .tube('#2f6f8a', [V(0.01, 0.02, 0), V(0.03, 0.19, 0)], 0.0045);
        return b;
      },
      () => {
        const b = new Build();
        b.pillow('#e0b13e', 0, 0, 0, 0.14, 0.035, 0.18, { wrinkle: 1 });
        return b;
      },
      () => {
        const b = new Build();
        b.box('#efe9da', 0, 0, 0, 0.17, 0.05, 0.13).box('#efe9da', 0, 0.05, -0.055, 0.17, 0.012, 0.13, 0, -0.5);
        return b;
      },
    ].map((f) => f()),
    name = ['Bubble tea cup', 'Chip packet', 'Lunch box'],
    L = [];
  let done = 0;
  const lay = (t, i) => {
    const p = spots[(i * 5 + done) % spots.length];
    t.set([p[0] + rand(-0.4, 0.4), (p[1] ?? 0) + 0.12, p[2] + rand(-0.4, 0.4)]);
  };
  for (let i = 0; i < (low ? 5 : 8); i++) {
    const m = geo[i % 3].mesh(skin());
    ctx.scene.add(m);
    const p = spots[i % spots.length];
    const t = ctx.thing({
      mesh: m,
      at: [p[0], (p[1] ?? 0) + 0.02, p[2]],
      r: i * 1.3,
      shape: i % 3 ? 'box' : 'cyl',
      mass: 0.03,
      kind: 'litter',
      stuff: 'paper',
      name: name[i % 3],
      keep: true,
      stays: true,
    });
    t.i = i;
    L.push(t);
  }
  const take = (t, api, d) => {
    done++;
    const n = (api.flag('litter') ?? 0) + (t.kind === 'litter' ? 1 : 0);
    ctx.hands.sound('thud', t.at, 0.35);
    if (t.kind !== 'litter') {
      api.toast(`${t.name} is in the bin now. Was that the plan?`, 2.4);
      return;
    }
    api.flag('litter', n);
    joy(api, 'litter', { sanity: 4 });
    if (d > 2.2) api.toast(`From ${d.toFixed(1)} metres. Nobody saw. They never do.`, 2.8);
    else if (n === 1) api.toast('Straight into the bin. It was seven steps away the whole time.', 3);
    else if (n === 4) api.toast('Four. The cleaning auntie nods at you from far away. Worth more than a grade.', 3.4);
    const k = L.indexOf(t);
    if (k >= 0) setTimeout(() => lay(t, k), 20000);
  };
  for (const b of bins)
    ctx.slot({
      at: [b[0] + Math.sin(b[2] ?? 0) * 0.1, 0.72, b[1] + Math.cos(b[2] ?? 0) * 0.1],
      r: 0.36,
      name: 'the bin',
      swallow: true,
      accepts: (t) => t.mass < 0.7 && !/ball|stone|frisbee|phone|key/.test(t.kind ?? ''),
      on: {
        put: (t, api) => {
          const P = ctx.hands.ear();
          take(t, api, Math.hypot(P.x - b[0], P.z - b[1]));
        },
      },
    });
  return L;
}

// ================================================================ frisbee
export function frisbee(ctx, { from, to, look = {} }) {
  const { person } = tame(ctx),
    b = new Build();
  b.lathe(
    '#e4552d',
    [
      [0, 0.022],
      [0.09, 0.021],
      [0.125, 0.016],
      [0.136, 0.006],
      [0.137, 0],
      [0.131, 0.001],
      [0.128, 0.008],
      [0.118, 0.014],
      [0, 0.017],
    ],
    0,
    0,
    0,
  ).lathe(
    '#f6efe0',
    [
      [0.05, 0.0228],
      [0.062, 0.0226],
    ],
    0,
    0,
    0,
  );
  const m = b.mesh(skin());
  ctx.scene.add(m);
  const t = ctx.thing({
      mesh: m,
      at: [from[0], 0.02, from[1]],
      shape: 'cyl',
      mass: 0.175,
      kind: 'frisbee',
      stuff: 'plastic',
      name: 'Frisbee',
      hold: { at: [-0.3, 1.12, 0.36], rot: [0, 0, 0.12] },
      back: 90,
      drag: 0.006,
    }),
    S = { n: 0, by: null, t: 9, on: 0, spin: 0 },
    P = () => ctx.hands?.ear?.(),
    bar = pill();
  const solve = (k, y) => {
      const v = 5 + k * 11,
        e = 0.1 + k * 0.1;
      return V(Math.sin(y) * Math.cos(e) * v, Math.sin(e) * v, Math.cos(y) * Math.cos(e) * v);
    },
    fly = (v, by) => {
      t.throw(v);
      t.body.w.set(0, 14, 0);
      S.by = by;
      S.t = 0;
      S.on = 40;
      ctx.hands.sound('whoosh', t.at, 0.6, 1.1);
    };
  let armT = 0;
  aim(ctx, {
    ready: () => ctx.hands?.held === t,
    from: () => {
      const p = P();
      return V(p.x + Math.sin(p.h) * 0.4, p.y + 1.25, p.z + Math.cos(p.h) * 0.4);
    },
    solve,
    g: 2.9,
    show: 0.7,
    hint: 'Pull back and let go.',
    fire: (v) => {
      const p = P();
      ctx.hands.throwHeld(0.3);
      t.body.p.set(p.x + Math.sin(p.h) * 0.45, p.y + 1.25, p.z + Math.cos(p.h) * 0.45);
      fly(v, 'you');
      armT = 0.4;
    },
  });
  figs(ctx).push((l, dt) => {
    if (armT <= 0) return;
    armT -= dt;
    const p = P(),
      u = 1 - armT / 0.4,
      a = p.h + 0.9 - u * 2.2;
    reach(l.g, ARM[0], V(p.x + Math.sin(a) * 0.62, p.y + 1.22, p.z + Math.cos(a) * 0.62), Math.sin(u * Math.PI));
  });
  const o = person({
    at: [to[0], 0, to[1]],
    h: Math.atan2(from[0] - to[0], from[1] - to[1]),
    look: { like: 83, sex: 'm', top: 'tee', topC: '#8fb07a', bottom: 'shorts', bag: null, hands: 'hang', ...look },
    name: 'Yusuf, DAI',
    hours: [15, 19.8],
    lines: [
      'Throw it flat. Like a floor plate.',
      'I have been waiting for somebody with arms.',
      'Wind from the pond side. Aim a bit left.',
    ],
  });
  let hold = 0;
  o.steer = (f, dt, p) => {
    if (hold > 0) {
      hold -= dt;
      face(f, p.x, p.z, dt, 9);
      const s = Math.sin(f.h),
        c = Math.cos(f.h);
      t.set([f.x + s * 0.4 - c * 0.25, 1.12, f.z + c * 0.4 + s * 0.25]);
      if (hold <= 0) {
        const D = Math.hypot(p.x - f.x, p.z - f.z),
          v = clamp(5.4 + D / 4.7, 6, 14),
          a = Math.atan2(p.x - f.x, p.z - f.z) + rand(-0.05, 0.05),
          e = 0.16;
        act(f, 'highfive', 0.5);
        fly(V(Math.sin(a) * Math.cos(e) * v, Math.sin(e) * v, Math.cos(a) * Math.cos(e) * v), 'him');
      }
      return 0;
    }
    const b2 = t.body,
      far = Math.hypot(b2.p.x - f.x, b2.p.z - f.z);
    if (S.on > 0 && !t.held && S.by !== 'him' && far < 45) {
      const lead = b2.v.length() > 2 ? clamp(far / 9, 0, 1.2) : 0,
        x = b2.p.x + b2.v.x * lead,
        z = b2.p.z + b2.v.z * lead,
        v = run(ctx, f, x, z, 5.4, dt, 0.3);
      if (far < 0.95 && b2.p.y < 2.3) {
        const air = b2.p.y > 0.35;
        hold = 0.8;
        ctx.hands.sound('foam', b2.p, 0.6);
        if (air) {
          S.n++;
          if (S.n > 2 && S.n % 3 === 0) say(ctx, f, pick(['Beautiful.', 'Again!', 'You did this before.']), 'laugh', 0.8);
        } else S.n = 0;
      }
      return v || 0.01;
    }
    const v = run(ctx, f, to[0], to[1], 2, dt, 0.5);
    if (!v) face(f, p.x, p.z, dt, 3);
    return v;
  };
  ctx.update((dt, _t, p) => {
    S.t += dt;
    S.on -= dt;
    const b2 = t.body,
      sp = Math.hypot(b2.v.x, b2.v.z);
    if (!t.held && hold <= 0 && sp > 2 && b2.awake && b2.p.y > 0.12) {
      b2.v.y += Math.min(9.2, sp * sp * 0.085 + 4.2) * dt;
      const d = 1 - 0.16 * dt;
      b2.v.x *= d;
      b2.v.z *= d;
      const a = 0.07 * dt * (S.t > 0.7 ? 1.6 : -0.4),
        c = Math.cos(a),
        s = Math.sin(a),
        vx = b2.v.x;
      b2.v.x = vx * c - b2.v.z * s;
      b2.v.z = vx * s + b2.v.z * c;
      S.spin += dt * 16;
      b2.q.setFromAxisAngle(V(0, 1, 0), S.spin);
      b2.w.set(0, 14, 0);
    }
    if (
      S.by === 'him' &&
      !ctx.hands.held &&
      !ctx.game &&
      Math.hypot(b2.p.x - p.x, b2.p.z - p.z) < 1.25 &&
      b2.p.y > p.y + 0.3 &&
      b2.p.y < p.y + 2.4 &&
      S.t > 0.25
    ) {
      ctx.hands.take(t);
      ctx.hands.sound('foam', b2.p, 0.7);
      S.n++;
      S.by = null;
      S.on = 40;
      const api = globalThis.__leme?.api;
      if (api && (S.n === 4 || S.n === 12)) joy(api, 'frisbee', { sanity: 9, energy: -2 });
      if (api && S.n > (api.flag('frisbee') ?? 0)) api.flag('frisbee', S.n);
    }
    if (S.by && b2.p.y < 0.1 && sp < 1) {
      if (S.n > 3) globalThis.__leme?.api.toast(`${S.n} catches in a row.`, 2.2);
      S.n = 0;
      if (S.by === 'him') S.by = null;
    }
    const near = Math.hypot(p.x - to[0], p.z - to[1]) < 50;
    if (S.on > 0 && near && S.n > 0) bar.set(`${S.n} ${S.n === 1 ? 'catch' : 'catches'}`, 'hand');
    else bar.off();
  });
  return t;
}

// ================================================================ stones over water
export function stones(ctx, { at, wet, W, ripple }) {
  const { low } = ctx,
    geo = (k) => {
      const g = new T.IcosahedronGeometry(0.045, low ? 1 : 3),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          n = 1 + 0.12 * Math.sin(x * 60 + k * 3) + 0.08 * Math.sin(z * 80 + k);
        p.setXYZ(i, x * n * 1.15, y * 0.34, z * n * 0.9);
      }
      g.computeVertexNormals();
      return g;
    },
    col = ['#8b8f8e', '#6d7271', '#a49c8e'],
    P = () => ctx.hands?.ear?.();
  const box = new Build();
  box
    .rbox('#7a5f45', at[0], at[1], at[2], 0.62, 0.16, 0.44, 0.012, at[3])
    .rbox('#4b3a2a', at[0], at[1] + 0.12, at[2], 0.55, 0.045, 0.37, 0.005, at[3]);
  ctx.scene.add(box.mesh(skin()));
  ctx.rbox(at[0], at[2], 0.62, 0.44, at[3], 0, at[1] + 0.155);
  const L = [];
  for (let i = 0; i < 9; i++) {
    const m = new T.Mesh(geo(i), new T.MeshStandardMaterial({ color: col[i % 3], roughness: 0.6 }));
    ctx.scene.add(m);
    const a = i * 2.4,
      r = 0.03 + i * 0.016,
      c = Math.cos(at[3]),
      s = Math.sin(at[3]),
      x = Math.cos(a) * r * 1.4,
      z = Math.sin(a) * r;
    L.push(
      ctx.thing({
        mesh: m,
        at: [at[0] + c * x + s * z, at[1] + 0.17 + (i > 5 ? 0.03 : 0), at[2] - s * x + c * z],
        shape: 'cyl',
        size: [0.1, 0.03, 0.09],
        mass: 0.09,
        kind: 'stone',
        stuff: 'ceramic',
        name: 'Flat stone',
        back: 25,
      }),
    );
  }
  const sm = new T.Mesh(geo(2), new T.MeshStandardMaterial({ color: '#8b8f8e', roughness: 0.6 }));
  sm.visible = false;
  sm.userData.live = true;
  ctx.scene.add(sm);
  const rings = Array.from({ length: 10 }, () => {
    const m = new T.Mesh(
      new T.RingGeometry(0.88, 1, 40).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: '#dfeae6', transparent: true, opacity: 0, depthWrite: false }),
    );
    m.visible = false;
    m.userData.live = true;
    ctx.scene.add(m);
    return { m, t: 9 };
  });
  let F = null,
    ri = 0,
    armT = 0;
  const ring = (x, z, k) => {
    const r = rings[ri++ % 10];
    r.t = 0;
    r.k = k;
    r.m.position.set(x, W + 0.012, z);
  };
  const held = () => {
      const h = ctx.hands?.held;
      return h && h.kind === 'stone' ? h : null;
    },
    solve = (k, y) => {
      const v = 5 + k * 10.5,
        e = 0.05 - k * 0.03;
      return V(Math.sin(y) * Math.cos(e) * v, Math.sin(e) * v, Math.cos(y) * Math.cos(e) * v);
    };
  aim(ctx, {
    ready: () => !!held(),
    from: () => {
      const p = P();
      return V(p.x + Math.sin(p.h) * 0.4, p.y + 1.18, p.z + Math.cos(p.h) * 0.4);
    },
    solve,
    show: 0.95,
    ground: () => W,
    hint: 'Pull back and let go. Flat and fast.',
    fire: (v) => {
      const t = held(),
        p = P();
      ctx.hands.throwHeld(0.2);
      t.goHome();
      F = { p: V(p.x + Math.sin(p.h) * 0.4, p.y + 1.18, p.z + Math.cos(p.h) * 0.4), v, n: 0, t: 0, d0: V(p.x, 0, p.z) };
      sm.visible = true;
      armT = 0.35;
      ctx.hands.sound('whoosh', F.p, 0.7, 1.3);
    },
  });
  figs(ctx).push((l, dt) => {
    if (armT <= 0) return;
    armT -= dt;
    const p = P(),
      u = 1 - armT / 0.35,
      a = p.h - 1.9 + u * 2.2;
    reach(l.g, ARM[0], V(p.x + Math.sin(a) * 0.6, p.y + 0.95, p.z + Math.cos(a) * 0.6), Math.sin(u * Math.PI));
  });
  const end = (text) => {
    const n = F.n;
    F = null;
    sm.visible = false;
    const api = globalThis.__leme?.api;
    if (!api) return;
    const b = api.flag('skips') ?? 0;
    if (n > b) api.flag('skips', n);
    if (n > 3) joy(api, 'stones', { sanity: 6 });
    api.toast(
      text ??
        (n === 0
          ? 'Plop. A very short career.'
          : n > b && b
            ? `${n} skips. Your best.`
            : n > 6
              ? `${n} skips. The heron moves over.`
              : `${n} ${n === 1 ? 'skip' : 'skips'}.`),
      2.2,
    );
  };
  ctx.update((dt) => {
    for (const r of rings) {
      if (r.t > 1.6) {
        r.m.visible = false;
        continue;
      }
      r.t += dt;
      r.m.visible = true;
      r.m.scale.setScalar(0.08 + r.t * 0.75 * r.k);
      r.m.material.opacity = 0.55 * Math.max(0, 1 - r.t / 1.5);
    }
    if (!F) return;
    F.t += dt;
    for (let i = 0; i < 4 && F; i++) {
      const d = dt / 4;
      F.v.y -= 9.8 * d;
      F.p.addScaledVector(F.v, d);
      const vh = Math.hypot(F.v.x, F.v.z);
      if (F.p.y <= W + 0.01) {
        if (!wet(F.p.x, F.p.z)) {
          ctx.hands.sound('ceramic', F.p, 0.6);
          end('Clack. That was land.');
          break;
        }
        ripple(F.p.x, F.p.z, 0.9);
        ring(F.p.x, F.p.z, 1);
        spray(ctx, [F.p.x, W + 0.02, F.p.z], 7, { up: 1.4, out: 0.5, dir: [F.v.x * 0.12, F.v.z * 0.12], ground: W });
        if (vh > 3.2 && -F.v.y / vh < 0.55 && F.n < 16) {
          F.n++;
          F.p.y = W + 0.02;
          F.v.y = Math.min(2.1, -F.v.y * 0.6 + 0.35) * rand(0.85, 1.1);
          F.v.x *= rand(0.78, 0.88);
          F.v.z *= rand(0.78, 0.88);
          ctx.hands.sound('splash', F.p, 0.3, 1.9 - F.n * 0.05);
        } else {
          ctx.hands.sound('splash', F.p, 0.6, 0.7);
          end();
          break;
        }
      } else if (
        F.p.y < 1.2 &&
        F.t > 0.12 &&
        ctx
          .solidsAt(F.p.x, F.p.z)
          .some(
            (s) =>
              F.p.y > s.y0 &&
              F.p.y < s.y1 &&
              F.p.x > s.b[0] - 0.02 &&
              F.p.x < s.b[1] + 0.02 &&
              F.p.z > s.b[2] - 0.02 &&
              F.p.z < s.b[3] + 0.02 &&
              F.p.y < 0.4,
          )
      ) {
        ctx.hands.sound('wood', F.p, 0.6);
        end('Into the timber. The timber wins.');
        break;
      }
      if (F.t > 7) {
        end();
        break;
      }
    }
    if (F) {
      sm.position.copy(F.p);
      sm.rotation.y += dt * 25;
    }
  });
  return L;
}
