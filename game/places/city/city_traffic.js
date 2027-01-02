// Cars, buses, lorries, motorcycles (all on the left) and the aeroplanes.
import { Build, V, clamp } from '../../engine/kit.js';
import { busModel, bodyDetail } from './city_cars.js';
export function vehicles(ctx, { scene, T, R, rnd, line, main, ave, som, signals, stops, cab }) {
  const G = '#15181a',
    GL = '#27333a';
  const side = (pts, w, z = 0) => {
    const s = new T.Shape(pts.map(([a, b]) => new T.Vector2(a, b)));
    return new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2 + z).rotateY(-Math.PI / 2);
  }; // x of the outline = forward (+z)
  const wheels = (b, r, zs, w, t = 0.2) => {
      for (const z of zs) for (const x of [-w, w]) b.add(new T.CylinderGeometry(r, r, t, 9).rotateZ(Math.PI / 2), G, x, r, z);
    },
    shade = (b, w, l) => b.add(new T.PlaneGeometry(w, l), '#1c1e20', 0, 0.1, 0, 0, -Math.PI / 2);
  // cars: rounded lower body with arches, a greenhouse that narrows to the roof, pillars, lamps, mirrors, plates
  const inward = (g, y0, y1, k, zc = 0, kz = 0) => {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = clamp((p.getY(i) - y0) / (y1 - y0), 0, 1);
        p.setX(i, p.getX(i) * (1 - k * t));
        p.setZ(i, zc + (p.getZ(i) - zc) * (1 - kz * t));
      }
      g.computeVertexNormals();
      const n = g.attributes.normal,
        at = new Map(),
        key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 500)).join();
      for (let i = 0; i < p.count; i++) {
        const k = key(i);
        (at.get(k) ?? at.set(k, []).get(k)).push([n.getX(i), n.getY(i), n.getZ(i)]);
      }
      for (let i = 0; i < p.count; i++) {
        const a = [n.getX(i), n.getY(i), n.getZ(i)],
          s = [0, 0, 0];
        for (const q of at.get(key(i))) if (a[0] * q[0] + a[1] * q[1] + a[2] * q[2] > 0.62) for (let j = 0; j < 3; j++) s[j] += q[j];
        const l = Math.hypot(...s) || 1;
        n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l);
      }
      return g;
    },
    soft = (pts, w, b) =>
      new T.ExtrudeGeometry(new T.Shape(pts.map(([a, c]) => new T.Vector2(a, c))), {
        depth: w - b * 2,
        bevelEnabled: true,
        bevelThickness: b,
        bevelSize: b * 0.75,
        bevelOffset: -b * 0.75,
        bevelSegments: 1,
      })
        .translate(0, 0, -w / 2 + b)
        .rotateY(-Math.PI / 2);
  let fineOn = false;
  const makeCar = ({ L, W, H, belt, hood, body, glass, roof, pil, ax, r }) => {
    const b = new Build(),
      hw = W / 2,
      F = L / 2;
    shade(b, W - 0.1, L - 0.1);
    b.add(inward(soft(body, W, 0.13), belt - 0.18, belt + 0.02, 0.07), '#fff');
    b.add(inward(soft(glass, W - 0.2, 0.05), belt - 0.04, H, 0.17), GL);
    b.add(inward(soft(roof, W - 0.36, 0.07), H - 0.1, H, 0.05), '#fff');
    const inn = (y) => (hw - 0.1) * (1 - 0.17 * clamp((y - belt + 0.04) / (H - belt + 0.04), 0, 1)) + 0.006;
    for (const x of [-1, 1]) {
      for (const [z0, z1, w] of pil) b.bar('#fff', V(x * inn(belt - 0.03), belt - 0.03, z0), V(x * inn(H - 0.06), H - 0.06, z1), w, 4); // wheels: dark arch, tyre, rim, spokes
      for (const z of ax) {
        const dk = (rr, n) => new T.CircleGeometry(rr, n).rotateY(x * 1.5708);
        b.add(dk(r + 0.075, 12), '#0f1112', x * (hw + 0.012), r + 0.03, z);
        b.add(new T.CylinderGeometry(r, r, 0.2, 12).rotateZ(1.5708), '#191b1d', x * (hw - 0.07), r, z);
        b.add(dk(r * 0.68, 10), '#5d6366', x * (hw + 0.034), r, z);
        for (let k = 0; k < 5; k++)
          b.add(
            new T.PlaneGeometry(r * 0.62, 0.07).rotateZ(x * k * 1.257).rotateY(x * 1.5708),
            '#cfd3d4',
            x * (hw + 0.042),
            r + Math.sin(k * 1.257) * r * 0.32,
            z - Math.cos(k * 1.257) * r * 0.32,
          );
      }
      b.box('#fff', x * (hw + 0.06), belt + 0.02, hood - 0.18, 0.2, 0.13, 0.1);
      b.box('#1b1e20', x * (hw + 0.004), belt - 0.44, (ax[0] + ax[1]) / 2 - 0.02, 0.012, 0.42, 0.012);
      b.box('#1b1e20', x * (hw + 0.002), 0.27, (ax[0] + ax[1]) / 2, 0.03, 0.08, ax[1] - ax[0] - r * 2.4);
      for (const z of [0.36, -0.72]) b.box('#e3e5e4', x * (hw + 0.012), belt - 0.16, z, 0.02, 0.03, 0.17);
      b.box('#f4f1e2', x * (hw - 0.3), belt - 0.31, F - 0.1, 0.38, 0.12, 0.12, x * 0.32);
      b.box('#9c1f18', x * (hw - 0.22), belt - 0.22, -F + 0.05, 0.3, 0.15, 0.1, -x * 0.2);
    }
    if (fineOn) bodyDetail(T, b, { L, W, H, belt, hood, ax, r, hw, F, inn, GL });
    b.box('#16191b', 0, belt - 0.4, F - 0.045, W * 0.42, 0.1, 0.06)
      .box('#16191b', 0, 0.29, F - 0.07, W * 0.66, 0.13, 0.1)
      .box('#101214', 0, 0.46, F - 0.02, 0.5, 0.11, 0.04)
      .box('#101214', 0, 0.55, -F + 0.02, 0.5, 0.11, 0.04)
      .box('#23272a', 0, 0.28, -F + 0.05, W * 0.72, 0.14, 0.08);
    return b;
  };
  const CAR = {
      L: 4.4,
      W: 1.78,
      H: 1.46,
      belt: 0.93,
      hood: 0.98,
      r: 0.32,
      ax: [-1.3, 1.34],
      body: [
        [-2.18, 0.36],
        [-2.08, 0.24],
        [2.06, 0.24],
        [2.19, 0.38],
        [2.17, 0.62],
        [2.02, 0.76],
        [1.1, 0.93],
        [0.2, 0.95],
        [-1.72, 0.97],
        [-2.1, 0.93],
        [-2.18, 0.78],
      ],
      glass: [
        [1.12, 0.88],
        [0.34, 1.4],
        [-0.2, 1.45],
        [-0.95, 1.42],
        [-1.74, 0.93],
      ],
      roof: [
        [0.38, 1.37],
        [0.1, 1.46],
        [-0.4, 1.485],
        [-0.95, 1.45],
        [-1.06, 1.37],
      ],
      pil: [
        [1.06, 0.36, 0.035],
        [-0.3, -0.3, 0.045],
        [-1.62, -0.98, 0.06],
      ],
    },
    car = makeCar(CAR);
  const SUV = {
      L: 4.55,
      W: 1.84,
      H: 1.68,
      belt: 1.05,
      hood: 1.02,
      r: 0.35,
      ax: [-1.35, 1.38],
      body: [
        [-2.25, 0.42],
        [-2.16, 0.29],
        [2.12, 0.29],
        [2.26, 0.44],
        [2.24, 0.78],
        [2.08, 0.92],
        [1.15, 1.05],
        [0.2, 1.07],
        [-2.1, 1.09],
        [-2.24, 0.98],
      ],
      glass: [
        [1.16, 1.0],
        [0.5, 1.58],
        [0, 1.64],
        [-1.6, 1.62],
        [-2.02, 1.05],
      ],
      roof: [
        [0.54, 1.56],
        [0.2, 1.66],
        [-0.6, 1.7],
        [-1.72, 1.67],
        [-1.8, 1.57],
      ],
      pil: [
        [1.1, 0.52, 0.035],
        [-0.22, -0.22, 0.045],
        [-1.2, -1.2, 0.045],
        [-1.98, -1.68, 0.06],
      ],
    },
    suv = makeCar(SUV),
    small = (k) => k === 'car' || k === 'suv' || k === 'taxi';
  const bus = (deck) => {
    const b = new Build(),
      h = deck ? 4.35 : 3.05;
    shade(b, 2.4, 11.8);
    b.add(
      new T.ExtrudeGeometry(
        new T.Shape(
          [
            [-1.25, 0.32],
            [1.25, 0.32],
            [1.25, h - 0.22],
            [1.03, h],
            [-1.03, h],
            [-1.25, h - 0.22],
          ].map(([x, y]) => new T.Vector2(x, y)),
        ),
        { depth: 11.7, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelOffset: -0.1, bevelSegments: 1 },
      ).translate(0, 0, -5.85),
      '#fff',
    );
    for (const x of [-1, 1]) {
      b.box('#20262a', x * 1.42, h > 4 ? 2.2 : 2.0, 5.7, 0.18, 0.42, 0.12);
      for (let z = -4.6; z < 5; z += 1.55) b.box('#11171a', x * 1.276, 1.15, z, 0.012, 1.15, 0.07);
      for (const z of [-3.3, 3.5]) b.add(new T.CylinderGeometry(0.24, 0.24, 0.02, 8).rotateZ(1.5708), '#aeb3b4', x * 1.29, 0.48, z);
      b.box('#9c1f18', x * 1.0, 0.8, -5.97, 0.22, 0.34, 0.05).box('#f4f1e2', x * 0.92, 0.6, 5.97, 0.4, 0.2, 0.05);
    }
    b.box(GL, 0, 1.4, -5.96, 2.0, 0.9, 0.04);
    b.box(GL, 0, 1.15, 0.1, 2.54, 1.15, 11.2).box('#fff', 0, 1.15, -3.2, 2.56, 1.15, 0.5);
    if (deck) b.box(GL, 0, 2.85, 0, 2.54, 0.95, 11.6);
    b.box(GL, 0, 0.95, 5.93, 2.3, 1.45, 0.08).box('#101314', 0, 2.42, 5.94, 2.3, 0.36, 0.1).box('#ffb43c', 0.1, 2.49, 5.98, 1.5, 0.2, 0.05);
    if (deck) b.box(GL, 0, 2.95, 5.93, 2.3, 0.95, 0.08);
    b.box('#e9ebe8', 0, h, -0.4, 2.2, 0.16, 7);
    b.box('#e8ebe6', 0, 0.32, 0, 2.55, 0.22, 11.95);
    wheels(b, 0.48, [-3.3, 3.5], 1.14, 0.28);
    for (const z of [3.9 + 0.8, 0.2]) b.box('#46545a', 1.26, 0.45, z, 0.05, 2, 1.1).box('#46545a', 1.26, 0.45, z, 0.05, 2, 1.1);
    return b;
  };
  const lorry = new Build();
  shade(lorry, 2, 5.9);
  lorry
    .box('#8d9190', 0, 0.55, -0.9, 1.95, 0.16, 4.3)
    .box('#fff', 0, 0.45, 2.1, 1.85, 0.95, 1.6)
    .box(GL, 0, 1.38, 2.1, 1.75, 0.55, 1.45)
    .box('#fff', 0, 1.92, 2.05, 1.8, 0.1, 1.5)
    .box('#d9d9d2', 0, 0.71, -0.95, 2.05, 0.5, 4.3);
  lorry.add(
    side(
      [
        [-3.05, 1.2],
        [1.15, 1.2],
        [1.15, 2.35],
        [0.95, 2.5],
        [-2.85, 2.5],
        [-3.05, 2.35],
      ],
      2.04,
    ),
    '#47705c',
  );
  wheels(lorry, 0.4, [-2.1, 2.05], 0.86, 0.26);
  lorry.box('#f4f1e2', -0.7, 0.6, 2.9, 0.26, 0.18, 0.06).box('#f4f1e2', 0.7, 0.6, 2.9, 0.26, 0.18, 0.06);
  const moto = new Build();
  shade(moto, 0.5, 1.9);
  moto
    .add(new T.CylinderGeometry(0.29, 0.29, 0.11, 10).rotateZ(Math.PI / 2), G, 0, 0.29, -0.62)
    .add(new T.CylinderGeometry(0.29, 0.29, 0.09, 10).rotateZ(Math.PI / 2), G, 0, 0.29, 0.66)
    .box('#fff', 0, 0.45, 0.05, 0.26, 0.32, 0.95)
    .box('#1d1f21', 0, 0.76, -0.25, 0.28, 0.08, 0.75)
    .box('#fff', 0, 0.82, -0.8, 0.44, 0.38, 0.42)
    .box('#1d1f21', 0, 0.98, 0.42, 0.66, 0.04, 0.05)
    .box('#39424e', 0, 0.8, -0.1, 0.4, 0.62, 0.26, 0, 0.18)
    .box('#39424e', -0.16, 0.45, 0.12, 0.14, 0.4, 0.42)
    .box('#39424e', 0.16, 0.45, 0.12, 0.14, 0.4, 0.42)
    .box('#39424e', -0.24, 1.08, 0.16, 0.1, 0.1, 0.5)
    .box('#39424e', 0.24, 1.08, 0.16, 0.1, 0.1, 0.5)
    .add(new T.SphereGeometry(0.16, 9, 7), '#fff', 0, 1.58, 0.02)
    .box('#141618', 0, 1.52, 0.13, 0.24, 0.11, 0.08);
  const KIND = {
    car: {
      geo: car,
      len: 4.4,
      cols: ['#d9dbd9', '#d9dbd9', '#26292c', '#8c9194', '#5b6266', '#33506e', '#9c2f28', '#ece9e0', '#3f7fae', '#d8b23a'],
    },
    suv: { geo: suv, len: 4.55, cols: ['#e6e7e4', '#2a2d30', '#77808a', '#b9bcb9', '#5d2f35', '#2f4a5c'] },
    bus: { geo: bus(false), len: 12, cols: ['#69b045', '#69b045', '#d8dbd6'] },
    deck: { geo: bus(true), len: 12, cols: ['#69b045', '#69b045', '#a33a30'] },
    lorry: { geo: lorry, len: 6.2, cols: ['#f2f2ec', '#cfe0ea', '#f0e2b2'] },
    taxi: {
      geo: (() => {
        const b = new Build();
        b.copy(car);
        b.rbox('#f4f1e2', 0, 1.49, -0.25, 0.62, 0.17, 0.2, 0.04)
          .rbox('#1b5e6b', 0, 1.53, -0.147, 0.5, 0.09, 0.006, 0.002)
          .rbox('#1b5e6b', 0, 1.53, -0.353, 0.5, 0.09, 0.006, 0.002);
        for (const x of [-1, 1]) b.box('#f4f1e2', x * 0.885, 0.52, 0.02, 0.012, 0.13, 1.7);
        return b;
      })(),
      len: 4.4,
      cols: ['#2fa7a0'],
    },
    moto: { geo: moto, len: 2, cols: ['#c8372d', '#2b2d30', '#2f6f8c', '#dcdcd6'] },
  };
  // ---- lanes: a table of points every 3 m
  const lane = (ln, rev, o, v, mix, n, stopAt = [], shrink = false) => {
    const l = rev ? line([...ln.pts].reverse()) : ln,
      N = Math.floor(l.len / 3),
      tab = Array.from({ length: N + 1 }, (_, i) => l.at(i * 3, o));
    return {
      len: N * 3,
      tab,
      v,
      mix,
      n,
      shrink,
      lines: signals.filter((s) => s.ln === ln).map((sig) => ({ sig, s: (rev ? ln.len - sig.s : sig.s) - 5.6 })),
      stops: stopAt.map((s) => (rev ? ln.len - s.s : s.s) + 5),
      cars: [],
    };
  };
  const stopsOf = (ln, sd) => stops.filter((s) => s.ln === ln && s.side === sd),
    low = ctx.low ? 0.65 : 1;
  const lanes = [
    lane(main, false, 10.1, 11, 'BcmcDclc', 10, stopsOf(main, 1)),
    lane(main, false, 6.4, 14, 'ccmcclc', 12),
    lane(main, false, 2.8, 16, 'cccmc', 9),
    lane(main, true, 10.1, 11, 'cDcmcBlc', 10, stopsOf(main, -1)),
    lane(main, true, 6.4, 14, 'cmcclcc', 12),
    lane(main, true, 2.8, 16, 'ccmc', 9),
    lane(ave, false, 5.6, 11, 'lcBcmc', 6, stopsOf(ave, 1)),
    lane(ave, false, 2, 13, 'cclcm', 5),
    lane(ave, true, 5.6, 11, 'clBcmc', 6, stopsOf(ave, -1)),
    lane(ave, true, 2, 13, 'ccmcl', 5),
    lane(som, false, 2.3, 8, 'cmc', 3, [], true),
    lane(som, true, 2.3, 8, 'ccl', 3, [], true),
  ];
  if (cab) {
    const l = lane(cab.ln, false, 0, 6.2, 'x', 1, [], true);
    l.one = true;
    l.stops = [cab.s];
    lanes.push(l);
  }
  const NAME = { c: 'car', B: 'bus', D: 'deck', l: 'lorry', m: 'moto', x: 'taxi' },
    all = [];
  for (const l of lanes) {
    const n = l.one ? 1 : Math.max(2, Math.round(l.n * low));
    for (let i = 0; i < n; i++) {
      const k0 = NAME[l.mix[i % l.mix.length]],
        k = k0 === 'car' && (i * 7 + l.mix.length) % 5 < 2 ? 'suv' : k0,
        c = {
          l,
          k,
          len: KIND[k].len,
          s: ((i + 0.15 + rnd() * 0.6) / n) * l.len,
          v: l.v,
          top: l.v * R(0.88, 1.12),
          wait: 0,
          done: -1,
          col: KIND[k].cols[Math.floor(rnd() * KIND[k].cols.length)],
          x: 0,
          z: 0,
          h: 0,
        };
      l.cars.push(c);
      all.push(c);
    }
  }
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.08, envMapIntensity: 0.9 }),
    meshes = {};
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <color_vertex>',
      '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nif(min(color.r,min(color.g,color.b))<.99)vColor.rgb=color.rgb;\n#endif',
    );
  };
  mat.customProgramCacheKey = () => 'city-cars';
  // close by: the same car with everything on it, a handful of each kind
  const FINE = {};
  if (!ctx.low) {
    fineOn = true;
    const sign = KIND.taxi.geo;
    const cf = makeCar(CAR),
      G2 = {
        car: cf,
        suv: makeCar(SUV),
        taxi: (() => {
          const b = new Build();
          b.copy(cf);
          b.rbox('#f4f1e2', 0, 1.49, -0.25, 0.62, 0.17, 0.2, 0.04)
            .rbox('#1b5e6b', 0, 1.53, -0.147, 0.5, 0.09, 0.006, 0.002)
            .rbox('#1b5e6b', 0, 1.53, -0.353, 0.5, 0.09, 0.006, 0.002);
          return b;
        })(),
        bus: busModel(T, false, { G, GL, shade, wheels }),
        deck: busModel(T, true, { G, GL, shade, wheels }),
      };
    void sign;
    fineOn = false;
    for (const k in G2)
      if (all.some((c) => c.k === k)) {
        const m = new T.InstancedMesh(G2[k].geo(), mat, k === 'car' ? 6 : 3);
        m.count = 0;
        m.frustumCulled = false;
        m.receiveShadow = m.castShadow = true;
        m.userData.live = true;
        for (let i = 0; i < m.instanceMatrix.count; i++) m.setColorAt(i, new T.Color('#fff'));
        scene.add(m);
        FINE[k] = m;
      }
  }
  const fc = new T.Color(),
    FAR0 = new T.Matrix4().makeScale(0, 0, 0);
  for (const k in KIND) {
    const mine = all.filter((c) => c.k === k);
    mine.forEach((c, i) => (c.i = i));
    if (!mine.length) continue;
    const m = new T.InstancedMesh(KIND[k].geo.geo(), mat, mine.length);
    mine.forEach((c, i) => m.setColorAt(i, new T.Color(c.col)));
    m.frustumCulled = false;
    m.receiveShadow = true;
    scene.add(m);
    meshes[k] = m;
  }
  const lg = new Build();
  for (const x of [-0.62, 0.62]) lg.box('#fff3cf', x, 0.55, 0.5, 0.34, 0.2, 0.012).box('#ff2a1a', x, 0.62, -0.5, 0.3, 0.18, 0.012);
  const lm = new T.InstancedMesh(lg.geo(), new T.MeshBasicMaterial({ vertexColors: true }), all.length);
  lm.frustumCulled = false;
  lm.visible = false;
  scene.add(lm);
  // pools of light on the road in front of everybody, at night
  const pool = new T.InstancedMesh(
    new T.PlaneGeometry(3.4, 9).rotateX(-Math.PI / 2).translate(0, 0.16, 5),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 u;void main(){float a=(1.-smoothstep(0.,.5,abs(u.x-.5)))*pow(u.y,.7)*smoothstep(1.,.85,u.y);gl_FragColor=vec4(vec3(1.,.9,.65)*a*.32,1.);}',
    }),
    all.length,
  );
  pool.frustumCulled = false;
  pool.visible = false;
  pool.renderOrder = 2;
  scene.add(pool);
  const m4 = new T.Matrix4(),
    q = new T.Quaternion(),
    up = V(0, 1, 0),
    pos = V(0, 0, 0),
    sc = V(1, 1, 1);
  let night = 0;
  function place(c) {
    const l = c.l,
      f = clamp(c.s / 3, 0, l.tab.length - 1.001),
      i = Math.floor(f),
      k = f - i,
      a = l.tab[i],
      b = l.tab[i + 1];
    c.x = a.x + (b.x - a.x) * k;
    c.z = a.z + (b.z - a.z) * k;
    let dh = b.h - a.h;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    c.h = a.h + dh * k;
    const e = l.shrink ? clamp(Math.min(c.s, l.len - c.s) / 7, 0.01, 1) : 1;
    q.setFromAxisAngle(up, c.h);
    m4.compose(pos.set(c.x, 0.03, c.z), q, sc.set(e, e, e));
    const f2 = FINE[c.k];
    if (f2 && eye && e === 1 && f2.count < f2.instanceMatrix.count && Math.abs(c.x - eye.x) + Math.abs(c.z - eye.z) < 34) {
      f2.setMatrixAt(f2.count, m4);
      f2.setColorAt(f2.count, fc.set(c.col));
      f2.count++;
      meshes[c.k].setMatrixAt(c.i, FAR0);
    } else meshes[c.k].setMatrixAt(c.i, m4);
    return e;
  }
  let eye = null;
  const flush = () => {
    let n = 0;
    for (const k in FINE) FINE[k].count = 0;
    for (const c of all) {
      const e = place(c);
      if (night > 0.3) {
        const w = c.k === 'moto' ? 0.2 : small(c.k) ? 1 : 1.3;
        m4.compose(pos.set(c.x, small(c.k) || c.k === 'moto' ? 0.05 : 0.15, c.z), q, sc.set(w * e, e, (c.len + 0.12) * e));
        lm.setMatrixAt(n, m4);
        m4.compose(pos.set(c.x + (Math.sin(c.h) * c.len) / 2, 0, c.z + (Math.cos(c.h) * c.len) / 2), q, sc.set(e, 1, e));
        pool.setMatrixAt(n, m4);
        n++;
      }
    }
    for (const k in meshes) meshes[k].instanceMatrix.needsUpdate = true;
    for (const k in FINE)
      if (FINE[k].count) {
        FINE[k].instanceMatrix.needsUpdate = true;
        FINE[k].instanceColor.needsUpdate = true;
      }
    lm.instanceMatrix.needsUpdate = pool.instanceMatrix.needsUpdate = true;
  };
  const hoot = (c, q, hard) => {
    const k = c.k === 'bus' || c.k === 'deck' || c.k === 'lorry' ? 0.6 : c.k === 'moto' ? 1.5 : 1,
      A = globalThis.__leme;
    ctx.hands?.sound?.('horn', [c.x, 1, c.z], 1, k);
    const ac = ctx.horn?.(c, k, hard);
    void ac;
    if (q.me && A?.api && now2 - said > 14) {
      said = now2;
      A.api.toast(
        hard
          ? 'Brakes. The driver looks at you the way your tutor looks at your plan.'
          : ['One polite hoot. Singapore polite.', 'The driver waits. The hand on the horn does not.', 'Eh! There is a crossing for this.'][
              Math.floor(Math.random() * 3)
            ],
        2.4,
      );
    }
  };
  let near2 = [],
    now2 = 0,
    said = -99,
    nt = 0;
  /** Everybody who could stand on a road near the player; cars also stand for them. */
  const whoIs = (dt, P) => {
    now2 += dt;
    if (!P) return void (near2 = []);
    if ((nt -= dt) > 0) {
      if (near2[0]) {
        near2[0].x = P.x;
        near2[0].z = P.z;
        near2[0].y = P.y;
      }
      return;
    }
    nt = 0.25;
    near2 = [{ x: P.x, z: P.z, y: P.y, me: true }];
    for (const o of ctx.people) {
      const f = o.body;
      if (f?.p && !f.p.sit) near2.push(f);
    }
  };
  function drive(dt, P) {
    whoIs(dt, P);
    for (const l of lanes) {
      l.cars.sort((a, b) => a.s - b.s);
      const n = l.cars.length;
      for (let i = 0; i < n; i++) {
        const c = l.cars[i],
          nx = l.cars[(i + 1) % n];
        let gap = (i + 1 < n ? nx.s : nx.s + l.len) - c.s - (c.len + nx.len) / 2 - 2;
        const nose = c.s + c.len / 2;
        for (const x of l.lines) {
          const d = x.s - nose;
          if (d > -1.5 && x.sig.state !== 'go' && !(x.sig.state === 'amber' && d < c.v * 0.9)) gap = Math.min(gap, d);
        }
        if (P && Math.abs(P.x - c.x) + Math.abs(P.z - c.z) < 44) {
          const fx = Math.sin(c.h),
            fz = Math.cos(c.h);
          for (const q of near2) {
            const dx = q.x - c.x,
              dz = q.z - c.z,
              ah = dx * fx + dz * fz - c.len / 2,
              si = Math.abs(dx * fz - dz * fx);
            if ((q.y ?? 0) < 1.6 && ah > -c.len && ah < 26 && si < (c.k === 'moto' ? 1.15 : 1.75) + Math.min(0.5, ah * 0.02)) {
              if (ah > -0.5) gap = Math.min(gap, ah - 2.2);
              else if (si < 1.3) gap = 0;
              if (ah < 7 && c.v < 2.2) {
                c.anger = (c.anger ?? 0) + dt;
                if (c.anger > (c.hoots ? 3.5 : 1.1)) {
                  c.anger = 0;
                  c.hoots = (c.hoots ?? 0) + 1;
                  hoot(c, q);
                }
              } else if (c.v > 7 && ah < 9 && ah > 0 && !(c.hot > 0)) {
                c.hot = 3;
                hoot(c, q, true);
              }
            }
          }
          c.hot = (c.hot ?? 0) - dt;
          if (gap > 6) c.hoots = c.anger = 0;
        }
        if (c.k === 'bus' || c.k === 'deck' || c.k === 'taxi')
          for (const s of l.stops) {
            const d = s - nose;
            if (d > -0.5 && c.done !== s) {
              gap = Math.min(gap, d);
              if (d < 1.2 && c.v < 0.4) {
                c.wait += dt;
                c.stand = c.wait;
                if (c.wait > (c.k === 'taxi' ? 24 : 10) && !(c.hold > 0)) {
                  c.done = s;
                  c.wait = c.stand = 0;
                }
              } else c.stand = 0;
            }
          }
        const want = gap < 0.3 ? 0 : Math.min(c.top, Math.sqrt(2 * 3.2 * gap));
        c.hold = (c.hold ?? 0) - dt;
        c.v += clamp(want - c.v, (gap < (c.v * c.v) / 17 ? -26 : -9) * dt, 2.4 * dt);
        c.v = Math.max(0, c.v);
        c.s += c.v * dt;
        if (c.s >= l.len) {
          c.s -= l.len;
          c.done = -1;
        }
      }
    }
  }
  for (let i = 0; i < 90; i++) drive(0.1);
  flush();
  // ---- aeroplanes: in over the business park, down towards the runway in the north-east
  const pb = new Build(),
    wh = '#e9ecec';
  pb.add(new T.CylinderGeometry(1.95, 1.95, 25, 14).rotateX(Math.PI / 2), wh)
    .add(new T.SphereGeometry(1.95, 14, 8), wh, 0, 0, 12.5, 0, 0, 0, [1, 1, 2])
    .add(new T.CylinderGeometry(1.95, 0.35, 9, 14).rotateX(Math.PI / 2), wh, 0, 0.7, -16.6, 0, -0.12)
    .box('#2b3a44', 0, 0.45, 15, 1.7, 0.5, 0.9);
  const wing = (x0, z0, c0, x1, z1, c1, y, dy, th) => {
    for (const k of [-1, 1]) {
      const g = new T.BufferGeometry(),
        A = [x0 * k, y, z0],
        B = [x1 * k, y + dy, z1],
        a2 = [x0 * k, y, z0 - c0],
        b2 = [x1 * k, y + dy, z1 - c1],
        d = (p, e) => [p[0], p[1] + e, p[2]],
        T1 = k > 0 ? [A, B, b2, A, b2, a2] : [A, b2, B, A, a2, b2];
      const P = [...T1.map((p) => d(p, th)), ...[...T1].reverse().map((p) => d(p, -th))].flat();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.computeVertexNormals();
      pb.add(g, '#c3c9cb');
    }
  };
  wing(1.6, 5.5, 7.5, 17, -5.5, 1.9, -0.9, 1.7, 0.14);
  wing(0.8, -16, 4, 6.4, -19.2, 1.6, 1.1, 0.5, 0.1);
  pb.add(
    side(
      [
        [-15, 1.6],
        [-19, 8.2],
        [-21.2, 8.2],
        [-20, 1.2],
      ],
      0.35,
    ),
    '#2f6f8c',
  );
  for (const x of [-5.6, 5.6])
    pb.add(new T.CylinderGeometry(1.15, 0.95, 4, 12).rotateX(Math.PI / 2), '#8f989c', x, -2.05, 3.4).box(
      '#c3c9cb',
      x,
      -1.4,
      2.2,
      0.3,
      0.8,
      2.6,
    );
  for (const [x, z] of [
    [-2.6, -1],
    [2.6, -1],
    [0, 11.5],
  ])
    pb.box('#5b6266', x, -3.6, z, 0.25, 2.2, 0.25).add(new T.CylinderGeometry(0.55, 0.55, 0.6, 8).rotateZ(Math.PI / 2), G, x, -3.7, z);
  for (let z = -10; z < 12; z += 1) for (const x of [-1.93, 1.93]) pb.box('#33424c', x, 0.35, z, 0.06, 0.4, 0.4);
  const pm = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: T.DoubleSide }),
    plane = new T.Mesh(pb.geo(), pm),
    nb = new Build()
      .box('#fff8e0', -2.1, -1, 6, 0.7, 0.7, 0.4)
      .box('#fff8e0', 2.1, -1, 6, 0.7, 0.7, 0.4)
      .box('#ff3020', 17, 0.8, -6, 0.5, 0.4, 0.8)
      .box('#25ff70', -17, 0.8, -6, 0.5, 0.4, 0.8)
      .box('#ffffff', 0, 1.2, -21, 0.5, 0.5, 0.5),
    beac = new T.Mesh(nb.geo(), new T.MeshBasicMaterial({ vertexColors: true, fog: false }));
  plane.add(beac);
  plane.frustumCulled = beac.frustumCulled = false;
  plane.visible = false;
  scene.add(plane);
  const from = V(-420, 178, 560),
    to = V(520, 34, -720),
    dir = to.clone().sub(from),
    hd = Math.atan2(dir.x, dir.z),
    long = dir.length();
  let pt = -14,
    count = 0;
  plane.rotation.order = 'YXZ';
  plane.rotation.set(0.035, hd, 0);
  plane.scale.setScalar(1.15);
  const fly = (dt, t) => {
    pt += dt;
    if (pt < 0) {
      plane.visible = false;
      return;
    }
    const s = (pt * 62) / long;
    if (s > 1) {
      pt = -R(26, 48);
      count++;
      return;
    }
    plane.visible = true;
    plane.position.copy(from).addScaledVector(dir, s);
    plane.position.y += Math.sin(t * 0.7) * 0.6;
    plane.rotation.z = Math.sin(t * 0.5) * 0.02;
    beac.scale.setScalar(1 + night * 0.9 + (Math.sin(t * 9) > 0.92 ? 0.5 : 0));
    beac.visible = true;
  };
  return {
    parked(list) {
      for (const [k, mine] of [
        ['car', list.filter((_, i) => i % 5 > 1)],
        ['suv', list.filter((_, i) => i % 5 < 2)],
      ]) {
        const m = new T.InstancedMesh(KIND[k].geo.geo(), mat, mine.length);
        mine.forEach(([x, z, h], i) => {
          m.setMatrixAt(i, m4.compose(pos.set(x, 0.04, z), q.setFromAxisAngle(up, h), sc.set(1, 1, 1)));
          m.setColorAt(i, new T.Color(KIND[k].cols[(i * 3 + 1) % KIND[k].cols.length]));
        });
        m.receiveShadow = true;
        m.name = 'city parked';
        scene.add(m);
      }
    },
    night(n) {
      night = n;
      lm.visible = pool.visible = n > 0.3;
      if (lm.visible) flush();
    },
    step(dt, t, P) {
      eye = P;
      for (const k in meshes) meshes[k].visible = P.x < 900;
      drive(dt, P);
      flush();
      fly(dt, t);
      for (const c of all)
        if (Math.abs(P.x - c.x) + Math.abs(P.z - c.z) < 9 && P.y < (c.k === 'bus' || c.k === 'deck' ? 3 : 1.3)) {
          /* a car is a solid thing: one leans on it, it never leans on anybody */ const fx = Math.sin(c.h),
            fz = Math.cos(c.h),
            dx = P.x - c.x,
            dz = P.z - c.z,
            a = dx * fx + dz * fz,
            s2 = dx * fz - dz * fx,
            A = c.len / 2 + 0.3,
            W2 = (small(c.k) ? 0.93 : c.k === 'moto' ? 0.4 : c.k === 'lorry' ? 1.05 : 1.32) + 0.3;
          if (Math.abs(a) < A && Math.abs(s2) < W2) {
            c.v = Math.min(c.v, 0.4);
            if (W2 - Math.abs(s2) < A - Math.abs(a)) {
              const k = (Math.sign(s2) || 1) * (W2 - Math.abs(s2));
              P.x += fz * k;
              P.z -= fx * k;
            } else {
              const k = (Math.sign(a) || 1) * (A - Math.abs(a));
              P.x += fx * k;
              P.z += fz * k;
            }
          }
        }
    },
    /** Brings the next aeroplane at once. */
    call() {
      if (pt < 0) pt = 2;
      return count;
    },
    plane,
    all,
    /** Puts the next bus of this stop a little up the road, unless one is close already. */
    bus(stop) {
      const l = lanes.find(
        (q) =>
          q.stops.length &&
          stops.filter((s) => s.ln === stop.ln && s.side === stop.side).includes(stop) &&
          q.stops.some((s) => {
            const p = q.tab[Math.round(s / 3)];
            return p && Math.hypot(p.x - stop.x, p.z - stop.z) < 16;
          }),
      );
      if (!l) return false;
      const s = l.stops.reduce((a, b) => {
          const d = (v) => {
            const p = l.tab[Math.round(v / 3)];
            return Math.hypot(p.x - stop.x, p.z - stop.z);
          };
          return d(a) < d(b) ? a : b;
        }),
        b =
          l.cars.find((c) => (c.k === 'bus' || c.k === 'deck') && s - c.s < 110 && s - c.s > -8) ??
          l.cars.find((c) => c.k === 'bus' || c.k === 'deck');
      if (!b) return false;
      if (s - b.s > 110 || s - b.s < -8) {
        let at = s - 75;
        for (let k = 0; k < 12 && l.cars.some((c) => c !== b && Math.abs(c.s - at) < 14); k++) at -= 6;
        b.s = Math.max(1, at);
        b.v = 8;
      }
      b.done = -1;
      b.wait = 0;
      return true;
    },
  };
}
