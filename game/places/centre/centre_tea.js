// Pearl Deposit: bubble tea made with one's own hands. Lever, sugar, ice, shaker, pearls, sealing machine, straw. And a queue that has opinions.
import * as T from '../../engine/three.module.min.js';
import { Build, painted } from '../../engine/kit.js';
import { closeup, gain, once, around, say, clamp, pick } from './centre_close.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  PI = Math.PI,
  game = () => globalThis.__leme,
  sm = (t) => t * t * (3 - 2 * t);
const TEAS = [
    ['House milk tea', '#c79a6b', '#7a4a2c'],
    ['Roasted oolong', '#b5763c', '#5f3a1c'],
    ['Jasmine green', '#c9cf8a', '#6f8f3f'],
    ['Taro, very purple', '#b9a0cf', '#7a5aa0'],
  ],
  LEVEL = ['none', 'a little', 'half', 'most', 'full'];

export function tea(ctx, { G, BB, snd, mat, shiny, glassy }) {
  // the counter runs along z; a = to the right of the customer, d = towards the customer
  const [CX, CZ] = BB,
    low = ctx.low,
    TOP = 1.06,
    at = (a, d = 0) => [CX - d, CZ + a],
    N = low ? 16 : 44,
    metal = painted({ roughness: 0.28, metalness: 0.75 }, 0.02),
    put = (m, a, y, d = 0) => {
      const [x, z] = at(a, d);
      m.position.set(x, y, z);
      m.rotation.y = -PI / 2;
      G.add(m);
      return m;
    };
  const clear = new T.MeshStandardMaterial({
    color: '#f4f8f6',
    transparent: true,
    opacity: 0.28,
    roughness: 0.08,
    depthWrite: false,
    side: T.DoubleSide,
  });
  // ---- station: board, four urns with levers, two sliders, shaker, cup, pearls, sealer, straws. A = where each of them stands
  const A = { tea: 0.32, slide: 0.92, shake: 1.3, cup: 1.62, seal: 2.02 },
    HY = 0.27;
  const st = new Build();
  st.rbox('#e9ebe8', 1.13, 0, -0.02, 2.24, 0.018, 0.62, 0.006);
  TEAS.forEach(([, , c], i) => {
    const a = A.tea - 0.27 + i * 0.18;
    st.surface('brushed')
      .lathe(
        '#d9dcda',
        [
          [0.055, 0],
          [0.07, 0.01],
          [0.07, 0.24],
          [0.066, 0.25],
          [0.04, 0.268],
          [0, 0.272],
        ],
        a,
        0.13,
        -0.16,
      )
      .surface('plastic')
      .cyl('#23282a', a, 0.4, -0.16, 0.014, 0.02, 0.018, 16)
      .lathe(
        c,
        [
          [0.0708, 0.09],
          [0.0712, 0.15],
          [0.0708, 0.21],
        ],
        a,
        0.13,
        -0.16,
      )
      .surface('brushed')
      .box('#c9cdca', a, 0.018, -0.16, 0.05, 0.115, 0.05)
      .bar('#c9cdca', [a, 0.175, -0.09], [a, 0.175, -0.045], 0.011, 12)
      .bar('#c9cdca', [a, 0.178, -0.045], [a, 0.145, -0.045], 0.009, 12)
      .surface();
  });
  st.rbox('#2b3134', A.slide, 0.018, -0.05, 0.27, 0.045, 0.34, 0.01, 0, 0.16);
  for (const s of [-1, 1]) {
    st.box('#0f1214', A.slide + s * 0.06, 0.066, -0.05, 0.014, 0.012, 0.25, 0, 0.16);
    for (let i = 0; i < 5; i++)
      st.box(
        '#aeb4b2',
        A.slide + s * 0.06 + 0.024,
        0.0705 + (i - 2) * 0.008,
        -0.05 - 0.1 + (4 - i) * 0.05 - 0,
        0.014,
        0.003,
        0.003,
        0,
        0.16,
      );
  }
  st.surface('brushed')
    .lathe(
      '#d9dcda',
      [
        [0.05, 0],
        [0.085, 0.01],
        [0.105, 0.055],
        [0.11, 0.058],
        [0.103, 0.055],
        [0.083, 0.014],
        [0, 0.012],
      ],
      A.cup,
      0.018,
      -0.17,
    )
    .surface();
  const rd = (() => {
    let q = 5;
    return () => (q = (q * 16807) % 2147483647) / 2147483647;
  })();
  for (let i = 0; i < (low ? 26 : 90); i++) {
    const r = Math.sqrt(rd()) * 0.082,
      t = rd() * 6.3;
    st.ball('#1f1712', A.cup + Math.cos(t) * r, 0.05 + (0.085 - r) * 0.12 + rd() * 0.008, -0.17 + Math.sin(t) * r, 0.0062, 6);
  }
  st.rbox('#f4f1ea', A.seal, 0.018, -0.14, 0.24, 0.05, 0.3, 0.012)
    .rbox('#e4532d', A.seal, 0.06, -0.24, 0.22, 0.31, 0.09, 0.02)
    .rbox('#f4f1ea', A.seal, 0.33, -0.14, 0.2, 0.07, 0.26, 0.02)
    .surface('metal')
    .cyl('#c9cdca', A.seal, 0.068, -0.08, 0.052, 0.012, 0.052, 24)
    .add(new T.TorusGeometry(0.042, 0.006, 10, 26), '#8f9693', A.seal, 0.081, -0.08, 0, PI / 2)
    .surface('plastic')
    .cyl('#d5dbe0', A.seal, 0.365, -0.225, 0.032, 0.16, 0.032, 20, 0, 0, PI / 2)
    .surface();
  st.lathe(
    '#f0c46d',
    [
      [0.032, 0],
      [0.036, 0.004],
      [0.042, 0.12],
      [0.039, 0.12],
      [0.033, 0.008],
    ],
    A.seal + 0.19,
    0.018,
    0.02,
  );
  ['#e4532d', '#4f9c93', '#e6b04a', '#d9718c', '#33506e', '#e4532d', '#4f9c93'].forEach((c, i) => {
    if (i > (low ? 3 : 6)) return;
    const t = i * 0.9;
    st.tube(
      c,
      [
        [A.seal + 0.19 + Math.cos(t) * 0.012, 0.03, 0.02 + Math.sin(t) * 0.012],
        [A.seal + 0.19 + Math.cos(t) * 0.032, 0.235, 0.02 + Math.sin(t) * 0.032],
      ],
      0.0055,
      { seg: 8 },
    );
  });
  put(st.mesh(mat), 0, TOP, 0);
  const L = (a, y, d) => {
    const [x, z] = at(a, d);
    return V(x, TOP + y, z);
  }; // place on the counter -> world
  const parts = [];
  const part = (b, m, a, y, d) => {
    const o = put(b.mesh(m), a, TOP + y, d);
    o.home = o.position.clone();
    parts.push(o);
    return o;
  };
  const levers = TEAS.map(([, , c], i) => {
      const b = new Build();
      b.surface('plastic').bar('#23282a', [0, 0, 0], [0, 0.055, 0.004], 0.0055, 10).ball(c, 0, 0.063, 0.004, 0.0125, 14);
      return part(b, shiny, A.tea - 0.27 + i * 0.18, 0.186, -0.06);
    }),
    knobs = [-1, 1].map((s) =>
      part(
        new Build()
          .surface('plastic')
          .rbox(s < 0 ? '#f4f1ea' : '#8fc6d8', 0, 0, 0, 0.044, 0.024, 0.026, 0.008)
          .box('#e0782c', 0, 0.0235, 0, 0.03, 0.0012, 0.003),
        shiny,
        A.slide + s * 0.06,
        0.072,
        -0.05,
      ),
    );
  const knobAt = (i, v) => {
    const o = knobs[i],
      d = -0.05 + 0.1 - v * 0.2,
      p = L(A.slide + (i ? 0.06 : -0.06), 0.073 + (-0.05 - d) * -0.0 + (0.05 - v * 0.1) * -0.161 * -1 * 0 + (v - 0.5) * 0.0322, d);
    o.position.copy(p);
    o.rotation.set(0.16, -PI / 2, 0, 'YXZ');
  };
  const shaker = part(
    new Build().surface('metal').lathe(
      '#dfe2e0',
      [
        [0.034, 0],
        [0.038, 0.004],
        [0.046, 0.115],
        [0.0475, 0.118],
        [0.0475, 0.128],
        [0.04, 0.142],
        [0.031, 0.158],
        [0.0225, 0.165],
        [0.0225, 0.185],
        [0.02, 0.19],
        [0, 0.191],
      ],
      0,
      0,
      0,
    ),
    metal,
    A.shake,
    0.018,
    -0.03,
  );
  const cupOut = [
      [0.029, 0],
      [0.032, 0.003],
      [0.0445, 0.128],
      [0.0462, 0.13],
      [0.0445, 0.1315],
    ],
    cupM = part(
      new Build().surface('glass').lathe('#ffffff', [...cupOut, [0.043, 0.128], [0.031, 0.005], [0, 0.005]], 0, 0, 0),
      clear,
      A.cup,
      0.019,
      0.05,
    );
  cupM.renderOrder = 4;
  const liquid = (c) => {
      const g = new T.CylinderGeometry(1, 0.999, 1, N, 1),
        p = g.attributes.position,
        m = new T.Mesh(g, new T.MeshStandardMaterial({ color: c, roughness: 0.25 })),
        top = Array.from({ length: p.count }, (_, i) => p.getY(i) > 0),
        x = Float32Array.from(p.array);
      m.fill = (f) => {
        m.visible = f > 0.02;
        f = clamp(f, 0.02, 1);
        for (let i = 0; i < p.count; i++) {
          const r = top[i] ? 0.0305 + 0.0112 * f : 0.0305;
          p.setXYZ(i, x[i * 3] * r, top[i] ? f * 0.118 : 0, x[i * 3 + 2] * r);
        }
        p.needsUpdate = true;
      };
      m.fill(0);
      g.boundingSphere = new T.Sphere(V(0, 0.06, 0), 0.08);
      m.position.y = 0.0055;
      return m;
    },
    drink = liquid('#c79a6b');
  cupM.add(drink);
  const pearls = new T.InstancedMesh(
    new T.SphereGeometry(0.0056, low ? 8 : 14, low ? 6 : 10),
    new T.MeshStandardMaterial({ color: '#1c1410', roughness: 0.18 }),
    54,
  );
  pearls.count = 0;
  pearls.frustumCulled = false;
  cupM.add(pearls);
  {
    const m = new T.Matrix4();
    for (let i = 0; i < 54; i++) {
      const ring = i % 18,
        a = ring * 0.88 + i,
        r = ring < 11 ? 0.0245 : 0.0115;
      m.makeTranslation(Math.cos(a) * r, 0.0115 + Math.floor(i / 18) * 0.0105 + (i % 3) * 0.0012, Math.sin(a) * r);
      pearls.setMatrixAt(i, m);
    }
  }
  const cubes = new T.InstancedMesh(
    new T.BoxGeometry(0.0165, 0.0165, 0.0165),
    new T.MeshStandardMaterial({ color: '#f2fbff', transparent: true, opacity: 0.55, roughness: 0.05 }),
    8,
  );
  cubes.count = 0;
  cubes.frustumCulled = false;
  cupM.add(cubes);
  const film = new T.Mesh(
    new T.CylinderGeometry(0.0462, 0.0462, 0.0012, N),
    new T.MeshStandardMaterial({ color: '#f0c46d', roughness: 0.2, transparent: true, opacity: 0.86 }),
  );
  film.position.y = 0.132;
  film.visible = false;
  cupM.add(film);
  const straw = part(
    new Build().surface('plastic').tube(
      '#e4532d',
      [
        [0, 0, 0],
        [0, 0.21, 0],
      ],
      0.0058,
      { seg: 10 },
    ),
    shiny,
    A.seal + 0.19,
    0.03,
    0.02,
  );
  straw.visible = false;
  const ladle = part(
      new Build()
        .surface('metal')
        .lathe(
          '#cfd3d1',
          [
            [0.0, 0.0],
            [0.02, 0.004],
            [0.027, 0.018],
            [0.025, 0.018],
            [0.019, 0.007],
            [0, 0.004],
          ],
          0,
          0,
          0,
        )
        .bar('#cfd3d1', [0.02, 0.016, -0.018], [0.062, 0.13, -0.06], 0.0036, 8),
      metal,
      A.cup + 0.02,
      0.06,
      -0.16,
    ),
    scoop = new T.InstancedMesh(new T.SphereGeometry(0.0056, 8, 6), pearls.material, 9);
  {
    const m = new T.Matrix4();
    for (let i = 0; i < 9; i++)
      scoop.setMatrixAt(
        i,
        m.makeTranslation(Math.cos(i * 0.9) * 0.012 * (i > 0), 0.017 + (i ? 0 : 0.003), Math.sin(i * 0.9) * 0.012 * (i > 0)),
      );
  }
  scoop.visible = false;
  ladle.add(scoop);
  const arm = part(
      new Build()
        .surface('metal')
        .bar('#c9cdca', [0, 0, 0], [0, 0.02, 0.17], 0.008, 12)
        .surface('plastic')
        .rbox('#23282a', 0, 0.008, 0.15, 0.03, 0.028, 0.075, 0.011),
      shiny,
      A.seal + 0.115,
      0.36,
      -0.15,
    ),
    press = part(
      new Build().surface('metal').cyl('#b9bfbc', 0, 0, 0, 0.049, 0.02, 0.049, 24).cyl('#c9cdca', 0, 0.02, 0, 0.014, 0.1, 0.014, 14),
      metal,
      A.seal,
      0.26,
      -0.08,
    ),
    lampS = new T.Mesh(new T.SphereGeometry(0.007, 14, 10), new T.MeshBasicMaterial({ color: '#4a2016' }));
  const lp = L(A.seal - 0.07, 0.365, -0.008);
  lampS.position.copy(lp);
  G.add(lampS);
  const flow = new T.Mesh(
    new T.CylinderGeometry(1, 0.8, 1, 10, 1, true),
    new T.MeshStandardMaterial({ roughness: 0.1, transparent: true, opacity: 0.9 }),
  );
  flow.visible = false;
  G.add(flow);
  const stream = (a, b, r, c) => {
    flow.visible = true;
    flow.position.set(a.x, (a.y + b) / 2, a.z);
    flow.scale.set(r, Math.max(0.005, a.y - b), r);
    flow.material.color.set(c);
  };
  const reset = () => {
    for (const o of parts) {
      o.position.copy(o.home);
      o.rotation.set(0, -PI / 2, 0, 'YXZ');
    }
    knobAt(0, 0.5);
    knobAt(1, 0.5);
    cupM.visible = true;
    drink.fill(0);
    pearls.count = cubes.count = 0;
    film.visible = false;
    straw.visible = false;
    scoop.visible = false;
    flow.visible = false;
    lampS.material.color.set('#4a2016');
  };
  reset();

  /** The whole thing, close. want = { tea, sugar, ice } or null for one's own taste. Gives back 0 to 1, or null. */
  async function make(api, want, who) {
    reset();
    const S = {
        step: 0,
        t: 0,
        fill: 0,
        tea: -1,
        spill: 0,
        sugar: 0.5,
        ice: 0.5,
        shakes: 0,
        pearls: 0,
        pour: 0,
        tilt: 0,
        seal: 0,
        melt: 0,
        sealed: false,
        straw: 0,
        open: 0,
        mistakes: 0,
      },
      need = 0.8,
      order = want ? `${TEAS[want.tea][0]}, sugar ${LEVEL[want.sugar]}, ice ${LEVEL[want.ice]}` : 'Your own taste';
    let drag = null,
      k0 = null,
      cool = 0;
    const how = [
        'Hold the lever down. Let go at the line.',
        'Two sliders: white is sugar, blue is ice.',
        'Take the shaker and shake it. Thirty times, says Irfan.',
        'Two ladles of pearls: drag them into the cup.',
        'Now tip the shaker over the cup.',
        'Pull the arm down until the lamp turns green. Then let go.',
        'One quick stab. Slow ones bounce.',
      ],
      view = [
        [A.tea, 0.2, 0.7],
        [A.slide, 0.08, 0.42],
        [A.shake, 0.19, 0.6],
        [A.cup, 0.13, 0.46],
        [A.cup - 0.05, 0.19, 0.52],
        [A.seal, 0.23, 0.76],
        [A.seal, 0.2, 0.52],
      ];
    const next = (n = S.step + 1) => {
      S.step = n;
      S.t = 0;
      drag = null;
      k0.f.how(who && n < 2 ? `${who}: ${order}. ${how[n]}` : (how[n] ?? ''));
      k0.f.progress(n / 7, order);
      snd('click', null, 0.4, 1.3);
      if (n === 2) {
        bt.hidden = true;
        shaker.position.copy(shaker.home);
      }
      if (n === 5) {
        cupM.position.copy(L(A.seal, 0.082, -0.08));
      }
      if (n === 6) {
        cupM.position.copy(L(A.seal, 0.02, 0.1));
        straw.visible = true;
        straw.position.copy(L(A.seal, 0.2, 0.1));
      }
    };
    let bt;
    const toA = (p, k, h, d = 0) => {
        const q = k.plane(p.x, p.y, V(CX - d, 0, 0), V(-1, 0, 0));
        return q ? [q.z - CZ, q.y - TOP] : null;
      },
      flat = (p, k, y) => {
        const q = k.plane(p.x, p.y, V(0, TOP + y, 0), V(0, 1, 0));
        return q ? [q.z - CZ, CX - q.x] : null;
      };
    const level = () => {
      drink.fill(S.fillC ?? 0);
      drink.material.color.set(S.tea < 0 ? '#c79a6b' : TEAS[S.tea][1]);
    };
    const v = await closeup(ctx, api, {
      title: 'Pearl Deposit',
      how: how[0],
      eye: [CX - 1.1, TOP + 0.75, CZ + A.tea],
      at: [CX, TOP + 0.1, CZ + A.tea],
      fov: 40,
      tall: { fov: 54 },
      foot: (k) => {
        bt = k.ui.button('That is right', {
          kind: 'main',
          on: () => {
            if (S.step === 1) next();
          },
        });
        bt.hidden = true;
        return [bt];
      },
      begin(k) {
        k0 = k;
        k.f.how(who ? `${who}: ${order}. ${how[0]}` : how[0]);
        k.f.progress(0, order);
        k.va = [...view[0]];
      },
      down(p, k) {
        if (cool > 0) return;
        const hit = (o, r = 60) => {
            const [x, y] = k.screen(o);
            return Math.hypot(p.x - x, p.y - y) < r;
          },
          up = V(0, 0.05, 0);
        if (S.step === 0) {
          let b = -1,
            bd = 90;
          levers.forEach((l, i) => {
            const [x, y] = k.screen(l.position.clone().add(up)),
              d = Math.hypot(p.x - x, p.y - y);
            if (d < bd) {
              bd = d;
              b = i;
            }
          });
          if (b >= 0) {
            if (S.tea >= 0 && S.tea !== b) {
              S.mistakes++;
              k.f.how('Two teas in one shaker. Bold.');
            }
            S.tea = b;
            S.open = b + 1;
            drag = 'lever';
            snd('clack', null, 0.6, 1.2);
            shaker.position.copy(L(A.tea - 0.27 + b * 0.18, 0.018 - 0.0, -0.045));
          }
        } else if (S.step === 1) {
          const q = flat(p, k, 0.08);
          if (q) drag = q[0] < A.slide ? 'sugar' : 'ice';
          this.move(p, k);
        } else if (S.step === 2 && hit(shaker.position.clone().add(V(0, 0.09, 0)), 120)) {
          drag = 'shake';
          p.last = p.y;
          p.dir = 0;
          snd('metal', null, 0.4);
        } else if (S.step === 3 && hit(ladle.position.clone().add(V(0, 0.03, 0)), 110)) {
          drag = 'ladle';
          scoop.visible = true;
          snd('foam', null, 0.4, 0.7);
        } else if (S.step === 4) {
          drag = 'pour';
          p.tx = p.x;
        } else if (S.step === 5) {
          drag = 'arm';
        } else if (S.step === 6) {
          drag = 'straw';
          p.sy = p.y;
        }
      },
      move(p, k) {
        if (S.step === 1 && drag) {
          const q = flat(p, k, 0.08);
          if (!q) return;
          const i = drag === 'ice' ? 1 : 0,
            v2 = clamp((0.05 - q[1]) / 0.2, 0, 1),
            n = Math.round(v2 * 4),
            key = i ? 'ice' : 'sugar';
          if (n !== Math.round(S[key] * 4)) snd('click', null, 0.6, 1.1);
          S[key] = v2;
          knobAt(i, v2);
          return;
        }
        if (drag === 'shake') {
          const dy = p.y - p.last;
          if (Math.abs(dy) > 14) {
            const d = Math.sign(dy);
            if (p.dir && d !== p.dir) {
              S.shakes++;
              snd(S.ice > 0.1 ? 'glass' : 'pour', null, 0.35 + Math.min(0.4, Math.abs(p.vy) / 3000), 0.7 + Math.random() * 0.3);
            }
            p.dir = d;
            p.last = p.y;
          }
          const q = toA(p, k, 0, -0.03);
          if (q) {
            shaker.position.copy(L(clamp(q[0], A.shake - 0.2, A.shake + 0.2), clamp(q[1] - 0.08, 0.018, 0.36), -0.03));
            shaker.rotation.set(0, -PI / 2, clamp(-p.vx / 2500, -0.6, 0.6), 'YXZ');
          }
        }
        if (drag === 'ladle') {
          const q = toA(p, k, 0, S.lz ?? -0.06);
          if (q) {
            const y = clamp(q[1], 0.05, 0.3),
              a = clamp(q[0], A.cup - 0.25, A.cup + 0.25);
            ladle.position.copy(L(a, y, -0.17 + clamp((y - 0.06) / 0.12, 0, 1) * 0.22));
          }
        }
        if (drag === 'pour') {
          S.tiltTo = clamp((p.tx - p.x) / 170 + (p.y - p.y0) / 260, 0, 1);
        }
        if (drag === 'arm') S.armTo = clamp((p.y - p.y0) / Math.min(260, innerHeight * 0.32), 0, 1);
        if (drag === 'straw' && !S.done) {
          const q = toA(p, k, 0, 0.1);
          if (q) {
            const y = clamp(q[1] - 0.1, 0.03, 0.3),
              sp = p.vy / innerHeight;
            if (y < 0.152 && !S.pierced) {
              if (sp > 0.95) {
                S.pierced = true;
                S.pw = sp;
                snd('kick', null, 0.9, 1.6);
                snd('pour', null, 0.6, 1.4);
                if (sp > 6.5) {
                  S.mistakes++;
                  snd('splash', null, 0.7);
                  k.f.how('It went in. Also over your sleeve.');
                }
              } else {
                if (cool <= 0) {
                  cool = 0.35;
                  S.bounce = (S.bounce ?? 0) + 1;
                  snd('squeak', null, 0.4, 1.4);
                  k.f.how(pick(['Boing. Faster.', 'The film wins. Commit.', 'Be brave.']));
                }
                straw.position.copy(L(A.seal, 0.154, 0.1));
                straw.rotation.set(0, -PI / 2, 0.12 * Math.sin(S.t * 30), 'YXZ');
                return;
              }
            }
            straw.position.copy(L(A.seal, S.pierced ? Math.max(0.032, Math.min(y, 0.15)) : y, 0.1));
          }
        }
      },
      up(p, k) {
        if (S.step === 0 && drag === 'lever') {
          S.open = 0;
          flow.visible = false;
          if (S.fill > 0.25) {
            if (Math.abs(S.fill - need) > 0.12) S.mistakes++;
            k.f.how(
              S.fill > 0.98 ? 'Full to the rim. The rim is wet.' : Math.abs(S.fill - need) < 0.05 ? 'Exactly the line.' : 'Good enough.',
            );
            cool = 0.7;
            setTimeout(() => {
              bt.hidden = false;
              next();
            }, 650);
          }
        }
        if (S.step === 2 && drag === 'shake') {
          shaker.rotation.set(0, -PI / 2, 0, 'YXZ');
          if (S.shakes >= 12) {
            shaker.position.copy(L(A.shake, 0.018, -0.03));
            next();
          }
        }
        if (drag === 'ladle') {
          const c = cupM.position,
            l = ladle.position;
          if (Math.hypot(c.x - l.x, c.z - l.z) < 0.075 && l.y > c.y + 0.03) {
            S.pearls++;
            pearls.count = Math.min(54, S.pearls * 18);
            scoop.visible = false;
            for (let i = 0; i < 5; i++) setTimeout(() => snd('rubber', null, 0.16, 1.8 + Math.random() * 0.8), i * 55);
            if (S.pearls >= 2) setTimeout(() => S.step === 3 && next(), 500);
          } else {
            if (scoop.visible && Math.hypot(l.x - ladle.home.x, l.z - ladle.home.z) > 0.06) {
              S.mistakes += 0.5;
              for (let i = 0; i < 6; i++) setTimeout(() => snd('rubber', null, 0.14, 2.2), i * 90);
              k.f.how('They roll away. They always roll away.');
            }
            scoop.visible = false;
          }
          ladle.position.copy(ladle.home);
        }
        if (drag === 'pour') S.tiltTo = 0;
        if (drag === 'arm') S.armTo = 0;
        drag = null;
      },
      tick(dt, k) {
        S.t += dt;
        cool -= dt;
        const w = view[S.step] ?? view[6],
          e = 1 - Math.exp(-6 * dt);
        for (let i = 0; i < 3; i++) k.va[i] += (w[i] - k.va[i]) * e;
        const as = innerWidth / innerHeight,
          f = k.tall ? Math.max(1, 0.72 / as) * 0.92 : 1,
          [a, y, d] = k.va;
        k.eyeNow = [CX - d * 1.05 * f - 0.05, TOP + y + d * 0.72 * f, CZ + a];
        k.atNow = [CX, TOP + y, CZ + a];
        levers.forEach((l, i) => {
          const to = S.open === i + 1 ? 0.9 : 0;
          l.rot = (l.rot ?? 0) + (to - (l.rot ?? 0)) * (1 - Math.exp(-18 * dt));
          l.rotation.set(l.rot, -PI / 2, 0, 'YXZ');
        });
        if (S.step === 0 && S.open) {
          S.fill = Math.min(1.1, S.fill + dt * 0.34);
          const p = L(A.tea - 0.27 + (S.open - 1) * 0.18, 0.145, -0.045);
          stream(p, TOP + 0.02 + S.fill * 0.1, 0.0042, TEAS[S.open - 1][1]);
          if (Math.random() < dt * 13) snd('pour', null, 0.45, 0.7 + S.fill * 0.8);
          if (S.fill >= 1.08) S.mistakes += dt;
          gaugeLine(S.fill);
        }
        if (S.step === 2) k.f.progress((2 + Math.min(1, S.shakes / 12)) / 7, S.shakes ? `${S.shakes} shakes` : order);
        if (S.step === 4) {
          S.tilt += ((S.tiltTo ?? 0) - S.tilt) * (1 - Math.exp(-7 * dt));
          const c = cupM.position,
            an = S.tilt * 2.0;
          shaker.position.set(c.x, c.y + 0.2 - S.tilt * 0.02 + 0.03, c.z - 0.168);
          shaker.rotation.set(0, -PI / 2, -an, 'YXZ');
          const rate = clamp((an - 1.05) / 0.7, 0, 1);
          if (rate > 0.02 && S.pour < 1.06) {
            S.pour = Math.min(1.06, S.pour + dt * rate * 0.62);
            S.fillC = Math.min(1, S.pour);
            level();
            const n = Math.round(S.ice * 7);
            if (cubes.count < n && S.pour > 0.3) {
              const m = new T.Matrix4();
              cubes.count = n;
              for (let i = 0; i < n; i++)
                cubes.setMatrixAt(
                  i,
                  m.compose(
                    V(Math.cos(i * 2.4) * 0.021, 0.1 + (i % 3) * 0.009, Math.sin(i * 2.4) * 0.021),
                    new T.Quaternion().setFromEuler(new T.Euler(i, i * 2, i * 3)),
                    V(1, 1, 1),
                  ),
                );
              cubes.instanceMatrix.needsUpdate = true;
              for (let i = 0; i < 3; i++) setTimeout(() => snd('glass', null, 0.35, 1.2 + Math.random() * 0.4), i * 90);
            }
            stream(V(c.x, c.y + 0.175, c.z - 0.012), c.y + 0.01 + S.fillC * 0.115, 0.005 + rate * 0.003, TEAS[Math.max(0, S.tea)][1]);
            if (Math.random() < dt * 13) snd('pour', null, 0.5, 0.7 + S.pour * 0.9);
          } else flow.visible = false;
          if (S.pour >= 0.96 && S.tilt < 0.25) {
            flow.visible = false;
            if (S.pour > 1.04) S.mistakes += 0.4;
            shaker.position.copy(shaker.home);
            shaker.rotation.set(0, -PI / 2, 0, 'YXZ');
            next();
          } else if (S.pour >= 1.05 && !S.over) {
            S.over = true;
            k.f.how('Stop, stop. Up again.');
            snd('splash', null, 0.5);
          }
        }
        if (S.step === 5) {
          const to = S.armTo ?? 0;
          S.seal += (to - S.seal) * (1 - Math.exp(-9 * dt));
          arm.rotation.set(S.seal * 0.75, -PI / 2, 0, 'YXZ');
          press.position.y = press.home.y - S.seal * 0.045;
          if (S.seal > 0.9) {
            if (!S.touch) {
              S.touch = 1;
              snd('clack', null, 0.9, 0.6);
            }
            S.melt += dt;
            if (Math.random() < dt * 10) snd('spark', null, 0.12, 0.5);
            lampS.material.color.set(S.melt > 2.1 ? '#ff3a20' : S.melt > 0.9 ? '#46d36a' : '#ffb020');
            if (S.melt > 0.9 && !S.ding) {
              S.ding = 1;
              snd('glass', null, 0.6);
              film.visible = true;
            }
          } else if (S.touch && S.seal < 0.35) {
            if (S.melt > 0.9) {
              if (S.melt > 2.1) {
                S.mistakes++;
                k.f.how('A bit melted. Extra texture.');
                film.material.color.set('#c9853a');
              } else film.material.color.set('#f0c46d');
              snd('foam', null, 0.5, 1.6);
              next();
            } else {
              S.touch = 0;
              k.f.how('Not sealed yet. Longer, until it is green.');
            }
          }
        }
        if (S.step === 6 && S.pierced && !S.done && straw.position.y < TOP + 0.075) {
          S.done = true;
          const m = want
              ? (S.tea === want.tea ? 0 : 1.4) +
                Math.abs(Math.round(S.sugar * 4) - want.sugar) * 0.5 +
                Math.abs(Math.round(S.ice * 4) - want.ice) * 0.5
              : 0,
            sc = clamp(1 - (S.mistakes + m) * 0.17 - Math.min(0.1, (S.bounce ?? 0) * 0.03), 0.05, 1);
          S.score = sc;
          setTimeout(
            () => k.result(sc, ['It is a drink, legally', 'Drinkable. Interesting', 'Irfan nods', 'Perfect. Auntie wants to hire you']),
            450,
          );
        }
      },
      end() {
        flow.visible = false;
      },
    });
    const out = v === null || v === undefined ? null : { score: v, tea: Math.max(0, S.tea), sugar: S.sugar, ice: S.ice };
    reset();
    return out;
    function gaugeLine(q) {
      k0.f.progress((q > 1 ? 1 : q) / 7, q < need - 0.1 ? 'Filling' : q < need + 0.1 ? 'The line!' : 'Too much');
    }
  }

  // ---- the cup one walks away with
  function handOut(api, r) {
    const P = api.P,
      g = new Build();
    g.surface('glass').lathe('#ffffff', [...cupOut, [0.043, 0.128], [0.031, 0.005], [0, 0.005]], 0, 0, 0);
    const m = g.mesh(clear);
    m.renderOrder = 4;
    m.castShadow = true;
    const d = liquid(TEAS[r.tea][1]);
    m.add(d);
    const p = new T.InstancedMesh(pearls.geometry, pearls.material, 36);
    const m4 = new T.Matrix4();
    for (let i = 0; i < 36; i++) {
      pearls.getMatrixAt(i, m4);
      p.setMatrixAt(i, m4);
    }
    p.frustumCulled = false;
    m.add(p);
    const f = new T.Mesh(film.geometry, film.material.clone());
    f.position.y = 0.132;
    m.add(f);
    const s = new T.Mesh(straw.geometry, straw.material);
    s.position.set(0.008, 0.025, 0);
    s.rotation.z = -0.1;
    m.add(s);
    let left = 1;
    const lv = () => d.fill(left);
    lv();
    const t = ctx.thing({
      mesh: m,
      at: [P.x + Math.sin(P.h) * 0.4, P.y + 1.12, P.z + Math.cos(P.h) * 0.4],
      shape: 'cyl',
      size: [0.09, 0.133, 0.09],
      mass: 0.45,
      kind: 'boba',
      stuff: 'plastic',
      name: TEAS[r.tea][0],
      stays: true,
      useText: 'Drink',
      use: async (a, q) => {
        if (left < 0.03) {
          snd('rubber', null, 0.4, 2);
          a.toast(
            pick(['Only ice now. You suck air, loudly.', 'One pearl is stuck. It has won.', 'Empty. There is a bin by the west door.']),
          );
          return;
        }
        left -= 0.26;
        if (left < 0.04) left = 0;
        lv();
        p.count = Math.round(36 * Math.max(0.06, left));
        for (let i = 0; i < 4; i++) setTimeout(() => snd('pour', null, 0.35, 1.5 + i * 0.15), i * 110);
        a.fx({ energy: 2 });
        if (left === 0) {
          gain(a, 'boba', { sanity: 6 }, 2);
          a.toast('SLLLRP. The last pearls. Life is briefly good.', 2.6);
        }
      },
      on: {
        hit: (sp, q, a) => {
          if (sp > 3.4 && left > 0.1) {
            left = 0;
            lv();
            p.count = 5;
            f.visible = false;
            ctx.hands?.puddle?.(q.at.x, q.at.y - 0.06, q.at.z, 0.3, TEAS[r.tea][1]);
            snd('splash', q.at, 1);
            a?.fx({ sanity: -4 });
            a?.toast('It explodes on the terrazzo. Pearls in all directions.', 3);
            say(around(q.at.x, 0, q.at.z, 8)[0], 'Nooo. What a waste.', 'startled', 2);
          }
        },
      },
    });
    setTimeout(() => ctx.hands?.take?.(t), 160);
    cups.push(t);
    if (cups.length > 5) cups.shift().remove();
    return t;
  }
  const cups = [];

  // ---- the queue. It moves when somebody is served, it notices when somebody does not join it
  const LINE = [
      [6.55, -3.1],
      [6.45, -4.05],
      [6.5, -5.0],
      [6.4, -5.95],
      [6.5, -6.9],
      [5.6, -7.35],
      [4.6, -7.15],
      [3.6, -7.2],
    ],
    Q = { list: [], serve: 9, cut: 0, me: -1, meT: 0, told: 0 };
  const queue = (o) => {
    Q.list.push(o);
    o.steer = (f, dt, P) => {
      let i = Q.list.indexOf(o);
      if (Q.me >= 0 && i >= Q.me) i++;
      const to = o.leave ? o.leave[0] : LINE[Math.min(i, LINE.length - 1)],
        dx = to[0] - f.x,
        dz = to[1] - f.z,
        d = Math.hypot(dx, dz),
        turn = (h, k) => (f.h += Math.atan2(Math.sin(h - f.h), Math.cos(h - f.h)) * Math.min(1, dt * k));
      if (f.stop > 0 && !o.leave) {
        turn(Math.atan2(P.x - f.x, P.z - f.z), 4);
        return 0;
      }
      if (d < 0.1) {
        if (o.leave) {
          o.leave.shift();
          if (!o.leave.length) {
            o.leave = null;
            Q.list.splice(Q.list.indexOf(o), 1);
            Q.list.push(o);
          }
        } else {
          const n = LINE[Math.max(0, Math.min(i, LINE.length - 1) - 1)];
          turn(i === 0 ? PI / 2 : Math.atan2(n[0] - f.x, n[1] - f.z), 3);
        }
        return 0;
      }
      if (Math.hypot(P.x - f.x - (dx / d) * 0.5, P.z - f.z - (dz / d) * 0.5) < 0.5) return 0;
      const v = Math.min(1.25, d * 2 + 0.2),
        s = Math.min(d, v * dt);
      f.x += (dx / d) * s;
      f.z += (dz / d) * s;
      turn(Math.atan2(dx, dz), 7);
      return v;
    };
    return o;
  };
  const here = () => Q.list.filter((o) => o.body?.p && !o.leave),
    front = () => LINE[0],
    ANGRY = [
      ['Eh, there is a queue, you know.', 'talk'],
      ['Hello? Queue? It starts over there.', 'angry'],
      ['WAH. This one. Cut queue in front of everybody.', 'angry'],
      ['I am posting this in the group chat.', 'angry'],
    ];
  ctx.update((dt, t, P) => {
    const d = Math.hypot(P.x - 6, P.z + 5);
    if (d > 26) return;
    const L2 = here();
    if ((Q.serve -= dt) < 0) {
      Q.serve = 13 + Math.random() * 9;
      const o = L2[0];
      if (o && !(Q.me === 0)) {
        say(o.body, pick(['Thank you, auntie!', 'Finally.', 'Less ice, right? Right?', 'Okay, okay, byebye.']), 'talk', 1.6);
        snd('glass', [8, 1.2, -3], 0.4);
        o.leave = [
          [5.2, -2.4],
          [4.6, -5.6],
          [2.6, -6.6],
          [2.8, -7.6],
        ];
        Q.list.splice(Q.list.indexOf(o), 1);
        Q.list.push(o);
      } else if (Q.me === 0) Q.serve = 4;
    }
    // standing behind the last one for a moment means: I queue
    if (Q.me < 0) {
      const e = LINE[Math.min(L2.length, LINE.length - 1)];
      if (L2.length && P.v < 0.4 && Math.hypot(P.x - e[0], P.z - e[1]) < 0.75) {
        if ((Q.meT += dt) > 0.7) {
          Q.me = L2.length;
          Q.meT = 0;
          const a = game()?.api;
          if (!Q.told++) a?.toast(`You are number ${Q.me + 1} in the queue.`, 2.6);
          Q.serve = Math.min(Q.serve, 5);
        }
      } else Q.meT = 0;
    } else {
      const o = LINE[Math.min(Q.me, LINE.length - 1)],
        n = L2.length;
      if (n < Q.me) {
        Q.me = n;
        if (Q.me === 0) {
          game()?.api.toast('Your turn. Auntie looks at you.', 3);
          snd('glass', null, 0.6);
        }
      }
      if (Math.hypot(P.x - o[0], P.z - o[1]) > 1.9) {
        Q.me = -1;
      }
    }
  });

  // ---- what E does at the counter. ctx.does.boba is asked by main.js
  const talk = async (api) => {
    const h = api.hour % 24,
      line = here().length,
      S = game()?.S ?? api.S,
      member = Q.me === 0 || line === 0;
    if (!member) {
      const n = Q.cut++,
        [t2, pose] = ANGRY[Math.min(n, 3)],
        f = here()[Math.min(n, line - 1)]?.body;
      f && say(f, t2, pose, 2.6);
      snd('thud', null, 0.3);
      if (n >= 2) gain(api, 'cutqueue', { sanity: -4 });
      if (n < 3) {
        api.toast(line > 2 ? 'The queue starts behind the last one. Stand there.' : 'Wait behind them for a moment.', 3);
        return null;
      }
      api.toast('Auntie Fong points past you with the ladle. "Queue, ah."', 3.4);
      return null;
    }
    Q.cut = 0;
    void h;
    const v = await api.ask(
      'Auntie Fong',
      pick([
        'Yes, dear? Today self-service corner is open. Same price, more fun.',
        'You again. You want to make it yourself? Do not flood the counter.',
        'Next! You make or I make?',
      ]),
      [
        ['Let me make it, $5', 'own', { sub: 'lever, shaker, sealing machine' }],
        ['You make it, please, $5', 'auntie'],
        ['I can help with an order', 'help', { sub: 'tips for good ones' }],
        ['Just looking', null],
      ],
    );
    if (!v) return null;
    if (v !== 'help' && S.cash < 5) {
      api.sfx('bad');
      api.toast('Card declined. Balsa wood took everything. Help with an order, she pays.', 4);
      return null;
    }
    const leave = () => {
      Q.me = -1;
      Q.serve = 4;
    };
    if (v === 'auntie') {
      api.fx({ cash: -5, energy: 3 });
      gain(api, 'bobaauntie', { sanity: 6 });
      api.pass(6, false);
      for (let i = 0; i < 9; i++) setTimeout(() => snd('glass', [8.5, 1.3, -3.6], 0.3, 0.9 + Math.random() * 0.3), i * 130);
      leave();
      handOut(api, { tea: Math.floor(Math.random() * 3), sugar: 0.5, ice: 0.5 });
      return { text: 'Thirty shakes, one clunk, one stab. She has done this before.' };
    }
    if (v === 'own') {
      const r = await make(api, null, null);
      if (!r) return null;
      api.fx({ cash: -5, energy: 3 });
      gain(api, 'bobaown', { sanity: 6 + Math.round(r.score * 6) });
      api.pass(8, false);
      leave();
      handOut(api, r);
      return { text: r.score > 0.8 ? 'You made this. It even stands up.' : 'It is yours. Nobody else would take it.' };
    }
    const who = here()[1]?.name?.split(',')[0] ?? pick(['Ling', 'Darius', 'Farhana', 'Jun']),
      want = { tea: Math.floor(Math.random() * 4), sugar: Math.floor(Math.random() * 5), ice: Math.floor(Math.random() * 5) },
      r = await make(api, want, who);
    if (!r) return null;
    const n = gain(api, 'bobahelp', {}, 3);
    api.pass(8, false);
    if (r.score > 0.6) {
      if (n) {
        api.fx({ cash: r.score > 0.85 ? 3 : 2, sanity: 3 });
        api.toast(`${who} takes a sip and gives a thumbs up. Auntie slides you $${r.score > 0.85 ? 3 : 2}.`, 4);
      } else api.toast('Good one. Auntie: "Enough, go and study."', 3.6);
    } else api.toast(`${who} looks at the cup for a long time. "It is okay. I like surprises."`, 4);
    return null;
  };
  (ctx.does ??= {}).boba = talk;
  return { queue, make, handOut, Q, LINE, talk };
}
export { sm, once };
