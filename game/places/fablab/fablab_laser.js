// Laser cutter 5: lid, sheet, focus wheel, two dials, start, air against flames, parts to take out. Its score goes to S.best.laser. X = tools of fablab_work.js.
const PI = Math.PI;
const MATS = {
  mdf: ['MDF 3 mm', '#a9835a', 7, 3, '#241508'],
  ply: ['Plywood 3 mm', '#d8b98a', 6, 4, '#2a190b'],
  acrylic: ['Acrylic 3 mm', '#bfe6ee', 8, 2, '#6fa9b8'],
};
/** What comes out of the sheet, in metres from its middle: four floor plates and two cores. */
const PLATE = [
    [0, 0],
    [0.2, 0],
    [0.2, 0.09],
    [0.13, 0.09],
    [0.13, 0.15],
    [0, 0.15],
  ],
  PARTS = [
    [-0.285, -0.18, 1],
    [-0.07, -0.18, 1],
    [-0.285, 0.015, 1],
    [-0.07, 0.015, 1],
  ]
    .map(([x, z]) => PLATE.map(([a, b]) => [x + a, z + b]))
    .concat([
      [
        [0.155, -0.18],
        [0.27, -0.18],
        [0.27, -0.02],
        [0.155, -0.02],
      ],
      [
        [0.155, 0.01],
        [0.27, 0.01],
        [0.27, 0.165],
        [0.155, 0.165],
      ],
    ]);

export function laser(X) {
  const {
      L,
      ctx,
      T,
      U,
      W,
      r0,
      Y2,
      low,
      V,
      MAT,
      COL,
      pen: p,
      station,
      hinge,
      knob,
      button,
      ticks,
      chips,
      motor,
      power,
      guide,
      sound,
      toast,
      say,
      once,
      wheel,
      rnd,
      clamp,
      canvas,
      Build,
      HI,
      stopButton,
    } = X,
    q = station(U, L.LX(4), -18.05),
    SY = 0.7065;
  /** Lid of a machine with a tinted window; also used by machine 6. */
  const amber = new T.MeshStandardMaterial({
    color: '#e2a24a',
    transparent: true,
    opacity: 0.3,
    roughness: 0.06,
    depthWrite: false,
    side: T.DoubleSide,
  });
  X.laserLid = (s, on = {}) => {
    const g = new T.Group(),
      b = p();
    for (const a of [-1, 1]) b.rb('#c6cbcb', a * 0.6, -0.012, 0.465, 0.055, 0.034, 0.93, 0.008);
    b.rb('#c6cbcb', 0, -0.012, 0.022, 1.25, 0.034, 0.05, 0.008)
      .rb('#c6cbcb', 0, -0.012, 0.91, 1.25, 0.034, 0.055, 0.008)
      .bar('#2b2d2f', [-0.16, 0.012, 0.95], [0.16, 0.012, 0.95], 0.012, 16)
      .bar('#2b2d2f', [-0.16, 0.012, 0.95], [-0.16, 0.008, 0.93], 0.01, 12)
      .bar('#2b2d2f', [0.16, 0.012, 0.95], [0.16, 0.008, 0.93], 0.01, 12)
      .pic('beam', -0.5, 0.0228, 0.8, 0.07, 0.09, 0, -PI / 2);
    for (const a of [-0.4, 0.4]) b.rod('#8f9699', a, 0.0, 0, 0.016, 0.09, 'x', 16);
    g.add(b.mesh());
    const gl = new T.Mesh(new T.BoxGeometry(1.15, 0.005, 0.85), amber);
    gl.position.set(0, 0.004, 0.465);
    gl.renderOrder = 4;
    g.add(gl);
    s.add(g, -0.065, 0.99, -0.43);
    const lidS = s.solid(-0.065, 0.03, 1.25, 0.92, 0.985, 1.01);
    return hinge(g, { axis: '-x', max: 1.2, mass: 3, catch: 0.04, name: 'Lid', stuff: 'plastic', solid: lidS, on });
  };

  // ---- what stands still: console, display on a stalk, card on the wall
  const b = p();
  b.rb('#23272a', 0.65, 0.655, 0.507, 0.2, 0.3, 0.018, 0.006)
    .rb('#c6cbcb', 0.65, 0.97, -0.02, 0.17, 0.02, 0.84, 0.006)
    .bar('#6d7376', [0.65, 0.98, -0.2], [0.65, 1.1, -0.2], 0.011, 14)
    .rb('#17191b', 0.65, 1.08, -0.2, 0.33, 0.215, 0.022, 0.008, 0, -0.12);
  for (const [x, y, r] of [
    [0.605, 0.9, 0.03],
    [0.695, 0.9, 0.03],
  ])
    for (let i = 0; i <= 9; i++) {
      const a = -2.35 + (i / 9) * 4.7;
      b.box(
        i > 6 ? '#e2604a' : '#e9ecec',
        x + Math.sin(a) * r * 1.3,
        y + Math.cos(a) * r * 1.3 - 0.002,
        0.5165,
        0.003,
        0.0045,
        0.0006,
        0,
        0,
        0,
        0,
      );
    }
  b.rod('#8f9699', -0.59, 0.62, 0.515, 0.02, 0.05, 'z', 18);
  q.add(b.mesh());
  const txt = canvas(256, 64, (g) => {
      g.fillStyle = '#23272a';
      g.fillRect(0, 0, 256, 64);
      g.fillStyle = '#fff';
      g.font = '700 25px Archivo, Arial';
      g.textAlign = 'center';
      g.fillText('POWER', 72, 28);
      g.fillText('SPEED', 184, 28);
    }),
    tl = new T.Mesh(new T.PlaneGeometry(0.19, 0.0475), new T.MeshBasicMaterial({ map: txt }));
  q.add(tl, 0.65, 0.928, 0.5168);
  tl.scale.y = 0.6;
  tl.position.y = 0.94;
  const card = canvas(512, 330, (g) => {
      g.fillStyle = '#fdfdfb';
      g.fillRect(0, 0, 512, 330);
      g.fillStyle = '#c2352b';
      g.fillRect(0, 0, 512, 62);
      g.fillStyle = '#fff';
      g.font = '800 36px Archivo, Arial';
      g.fillText('Settings that work', 20, 44);
      g.fillStyle = '#22282b';
      g.font = '700 25px Archivo, Arial';
      g.fillText('POWER', 280, 98);
      g.fillText('SPEED', 398, 98);
      Object.values(MATS).forEach(([n, c, P, S], i) => {
        const y = 122 + i * 58;
        g.fillStyle = c;
        g.fillRect(20, y, 34, 34);
        g.fillStyle = '#22282b';
        g.font = '700 29px Archivo, Arial';
        g.fillText(n, 68, y + 27);
        g.font = '800 37px Archivo, Arial';
        g.fillText(P, 316, y + 30);
        g.fillText(S, 428, y + 30);
      });
      g.fillStyle = '#5a6468';
      g.font = '600 22px Archivo, Arial';
      g.fillText('Focus: turn the wheel till the dot is tiny.', 20, 312);
    }),
    cm = new T.Mesh(
      new T.PlaneGeometry(0.56, 0.36),
      new T.MeshStandardMaterial({ map: card, roughness: 0.8, emissive: '#fff', emissiveMap: card, emissiveIntensity: 0.25 }),
    );
  q.add(cm, 0.86, 1.62, -1.045);
  const dc = canvas(320, 200, () => 0),
    g = dc.image.getContext('2d'),
    scr = new T.Mesh(new T.PlaneGeometry(0.305, 0.19), new T.MeshBasicMaterial({ map: dc, toneMapped: false }));
  q.add(scr, 0.65, 1.1885, -0.1885, 0, -0.12);

  X.view(q, 0.05, 1.35, [0.06, 0.82, 0.12], { r: 0.75 });
  // ---- state
  let P = 5,
    Sp = 5,
    focus = 2,
    want = 5,
    sheet = null,
    mat = null,
    st = 'idle',
    d = 0,
    good = 0,
    n = 0,
    flame = 0,
    burnt = 0,
    nextF = 0,
    texture = null,
    tc = null,
    weak = 0,
    over = 0,
    was = null,
    resT = 0,
    score = 0,
    given = false,
    last = '';
  const err = () => Math.abs(focus - want),
    energy = () => {
      if (!mat) return 1;
      const M = MATS[mat];
      return P / Sp / (M[2] / M[3]) / (1 + (err() / 1.6) ** 2);
    },
    open = () => lid.value > 0.35;
  const show = () => {
    const M = mat && MATS[mat],
      s = [st, open(), mat, P, Sp, Math.round(focus * 10), Math.round(d * 100), flame > 0, power[Y2]].join();
    if (s === last) return;
    last = s;
    g.setTransform(dc.image.width / 320, 0, 0, dc.image.height / 200, 0, 0);
    g.fillStyle = flame > 0 ? '#5a1408' : '#0f1a24';
    g.fillRect(0, 0, 320, 200);
    g.fillStyle = '#9fb6c4';
    g.font = '600 24px Archivo, Arial';
    g.fillText(M ? M[0] : 'No sheet', 14, 32);
    g.fillStyle = '#fff';
    g.font = '800 40px Archivo, Arial';
    const t = !power[Y2]
      ? 'E-STOP'
      : flame > 0
        ? 'FIRE! AIR!'
        : st === 'cut'
          ? `Cutting ${Math.round(d * 100)}%`
          : st === 'pause'
            ? 'Paused'
            : st === 'done'
              ? 'Done'
              : open()
                ? 'Lid open'
                : !M
                  ? 'Empty bed'
                  : 'Ready';
    g.fillText(t, 14, 82);
    g.font = '700 27px Archivo, Arial';
    g.fillStyle = '#7fe0ff';
    g.fillText(`Power ${P}   Speed ${Sp}`, 14, 126);
    const e = err();
    g.fillStyle = !M ? '#5a7080' : e < 0.45 ? '#7fe0a8' : '#ffb27a';
    g.fillText(!M ? 'Focus --' : e < 0.45 ? 'Focus sharp' : `Focus soft ${focus < want ? '(more)' : '(less)'}`, 14, 160);
    g.fillStyle = '#23404f';
    g.fillRect(14, 176, 292, 12);
    g.fillStyle = flame > 0 ? '#ff7a40' : '#38c172';
    g.fillRect(14, 176, 292 * (flame > 0 ? clamp(flame, 0, 1) : d), 12);
    dc.needsUpdate = true;
  };

  // ---- the path of the beam: every outline, travel in between
  const seg = [];
  let len = 0,
    px = [-0.3, -0.2];
  for (const O of PARTS) {
    const c = [...O, O[0]];
    for (let i = 0; i < c.length; i++) {
      const l = Math.hypot(c[i][0] - px[0], c[i][1] - px[1]);
      seg.push({ a: px, b: c[i], l: i ? l : l * 0.35, on: i > 0 });
      len += seg.at(-1).l;
      px = c[i];
    }
  }
  const at = (k) => {
    let s = k * len;
    for (const e of seg) {
      if (s <= e.l) {
        const t = e.l ? s / e.l : 1;
        return [e.a[0] + (e.b[0] - e.a[0]) * t, e.a[1] + (e.b[1] - e.a[1]) * t, e.on];
      }
      s -= e.l;
    }
    return [...px, false];
  };
  const CW = low ? 400 : 768,
    CH = (CW * 2) / 3,
    U2 = (x) => ((x + 0.3) / 0.6) * CW,
    V2 = (z) => ((z + 0.2) / 0.4) * CH;
  const newTop = () => {
    const M = MATS[mat];
    texture?.dispose();
    tc = document.createElement('canvas');
    tc.width = CW;
    tc.height = CH;
    const c = tc.getContext('2d');
    c.fillStyle = M[1];
    c.fillRect(0, 0, CW, CH);
    if (mat === 'ply')
      for (let i = 0; i < 70; i++) {
        c.strokeStyle = `rgba(120,80,40,${rnd(0.04, 0.16)})`;
        c.lineWidth = rnd(1, 3);
        const y = rnd(0, CH),
          k = rnd(-9, 9);
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(CW * 0.3, y + k, CW * 0.6, y - k, CW, y + k * 0.5);
        c.stroke();
      }
    else if (mat === 'mdf')
      for (let i = 0; i < 2600; i++) {
        c.fillStyle = `rgba(${Math.random() < 0.5 ? '70,45,20' : '220,185,140'},.16)`;
        c.fillRect(rnd(0, CW), rnd(0, CH), 3, 1.5);
      }
    else {
      c.fillStyle = 'rgba(255,255,255,.35)';
      c.fillRect(0, 0, CW, CH);
      c.fillStyle = 'rgba(70,120,140,.5)';
      c.font = `600 ${CW * 0.024}px Arial`;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) c.fillText('PEEL LATER', CW * (0.04 + i * 0.25), CH * (0.12 + j * 0.25));
    }
    texture = new T.CanvasTexture(tc);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 8;
    const m = new T.Mesh(
      new T.PlaneGeometry(0.598, 0.398),
      new T.MeshStandardMaterial({ map: texture, roughness: mat === 'acrylic' ? 0.25 : 0.85 }),
    );
    m.rotation.x = -PI / 2;
    m.position.y = 0.0035;
    m.receiveShadow = true;
    m.name = 'top';
    sheet.node.children.filter((k) => k.name === 'top').forEach((k) => k.removeFromParent());
    sheet.node.add(m);
  };
  const mark = (a, c, e) => {
    const x = tc.getContext('2d');
    x.lineCap = 'round';
    const w = CW / 600;
    if (e > 1.5) {
      x.strokeStyle = 'rgba(40,20,8,.14)';
      x.lineWidth = (8 + Math.min(12, e * 3)) * w;
      x.beginPath();
      x.moveTo(U2(a[0]), V2(a[1]));
      x.lineTo(U2(c[0]), V2(c[1]));
      x.stroke();
    }
    x.strokeStyle = e < 0.72 ? 'rgba(80,50,20,.55)' : mat === 'acrylic' ? '#eafcff' : '#1a0f07';
    x.lineWidth = (e < 0.72 ? 0.9 : e > 1.5 ? 3.4 : 1.9) * w;
    x.beginPath();
    x.moveTo(U2(a[0]), V2(a[1]));
    x.lineTo(U2(c[0]), V2(c[1]));
    x.stroke();
    texture.needsUpdate = true;
  };

  // ---- moving parts
  const bar = p();
  bar
    .rb('#8f9699', 0, 0, 0, 0.05, 0.03, 0.84, 0.006)
    .box('#1b1d1f', 0.027, 0.01, 0, 0.004, 0.008, 0.8)
    .rb('#2b2d2f', 0, -0.012, 0.4, 0.075, 0.05, 0.05, 0.008)
    .rb('#2b2d2f', 0, -0.012, -0.4, 0.075, 0.05, 0.05, 0.008);
  const gan = q.add(bar.mesh(), 0.42, 0.87, 0),
    hd = p();
  hd.rb('#1f2123', -0.03, -0.06, 0, 0.055, 0.11, 0.07, 0.008)
    .cyl('#c9ced0', -0.03, -0.1, 0, 0.012, 0.05, 0.016, 18)
    .cyl('#d8b25a', -0.03, -0.125, 0, 0.003, 0.028, 0.01, 16)
    .tube(
      '#7fb4d8',
      [
        [-0.045, 0.0, 0.02],
        [-0.06, 0.07, 0.1],
        [-0.02, 0.05, 0.3],
      ],
      0.004,
    );
  const head = new T.Group();
  head.add(hd.mesh());
  gan.add(head);
  const beam = new T.Mesh(
    new T.CylinderGeometry(0.0011, 0.0022, 0.045, 8),
    new T.MeshBasicMaterial({ color: '#ffd9c0', toneMapped: false, transparent: true, opacity: 0.9 }),
  );
  q.g.add(beam);
  const spotT = canvas(64, 64, (k) => {
      const r = k.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.2, 'rgba(255,190,140,.9)');
      r.addColorStop(0.5, 'rgba(255,90,40,.35)');
      r.addColorStop(1, 'rgba(255,60,20,0)');
      k.fillStyle = r;
      k.fillRect(0, 0, 64, 64);
    }),
    glow = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ map: spotT, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }),
    );
  glow.rotation.x = -PI / 2;
  glow.renderOrder = 5;
  q.g.add(glow);
  const halo = new T.Mesh(glow.geometry, glow.material);
  halo.renderOrder = 5;
  q.g.add(halo);
  const fl = new T.Group();
  for (let i = 0; i < 3; i++) {
    const m = new T.Mesh(
      new T.ConeGeometry(0.028 - i * 0.007, 0.12 - i * 0.03, HI ? 18 : 6, 5, true),
      new T.MeshBasicMaterial({
        color: ['#ff5a1a', '#ff9a30', '#ffe28a'][i],
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        toneMapped: false,
      }),
    );
    m.position.y = 0.05 - i * 0.012;
    m.renderOrder = 6;
    fl.add(m);
  }
  fl.visible = false;
  q.g.add(fl);
  const mo = motor(U, q.w(0, 0.8, 0), {
    pitch: 2.8,
    loud: 0.3,
    down: 2,
    off: () => {
      if (st === 'cut') {
        st = 'pause';
      }
    },
  });

  // ---- handled parts
  const lid = X.laserLid(q, {
    open: () => {
      if (st === 'cut') {
        st = 'pause';
        mo.on = false;
        sound('clack', q.w(0, 1, 0), 0.8);
        toast('Lid open, beam off. The interlock has no humour. Close it and press start.');
      }
      if (st === 'done' && !given) harvest();
      next();
    },
    close: () => next(),
  });
  const bedS = q.slot(-0.1, SY, 0, {
    r: 0.36,
    yaw: q.yaw,
    accepts: (t) => t.kind === 'sheet' && open(),
    name: 'On the honeycomb',
    on: {
      put: (t) => {
        sheet = t;
        mat = t.o.mat ?? 'mdf';
        st = 'idle';
        d = 0;
        given = false;
        burnt = weak = over = good = n = 0;
        was = null;
        want = rnd(3, 8);
        if (Math.abs(focus - want) < 1.4) want = focus > 5.5 ? focus - 2.4 : focus + 2.4;
        newTop();
        toast(mat === 'acrylic' ? 'Film side up. Flat. Good.' : 'Flat on the honeycomb.');
        next();
      },
      take: () => {
        if (st === 'cut') st = 'pause';
        sheet = null;
        mat = null;
        st = 'idle';
        d = 0;
        next();
      },
    },
  });
  {
    const m = p();
    wheel(m, 0, 0, 0, 0.082);
    knob(q.add(m.mesh(), -0.59, 0.62, 0.55), {
      axis: 'z',
      min: 0,
      max: 10,
      value: 2,
      turn: 17,
      friction: 8,
      name: 'Focus wheel',
      on: {
        change: (v) => {
          const a = err() < 0.45;
          focus = v;
          if (mat && !a && err() < 0.45) {
            sound('click', q.w(-0.6, 0.6, 0.5), 1, 1.6);
            next();
          }
        },
      },
    });
  }
  const dial = (x, name, f) => {
    const m = p();
    m.rod('#c9ced0', 0, 0, 0.005, 0.03, 0.01, 'z', 32)
      .rod('#2b2d2f', 0, 0, 0.018, 0.023, 0.02, 'z', 30)
      .box('#ffffff', 0, 0.01, 0.0285, 0.004, 0.012, 0.001);
    knob(q.add(m.mesh(), x, 0.9, 0.516), {
      axis: 'z',
      min: 1,
      max: 10,
      steps: 9,
      value: 5,
      turn: 4.7,
      name,
      on: {
        change: (v) => {
          f(Math.round(v));
          next();
        },
      },
    });
  };
  dial(0.605, 'Power', (v) => (P = v));
  dial(0.695, 'Speed', (v) => (Sp = v));
  button(
    q.add(
      p()
        .rod('#2f9e58', 0, 0, 0.007, 0.024, 0.014, 'z', 30)
        .prism(
          '#eafff0',
          [
            [-0.006, -0.008],
            [0.009, 0],
            [-0.006, 0.008],
          ],
          0,
          0,
          0,
          0.0012,
        )
        .mesh(),
      0.605,
      0.825,
      0.516,
    ),
    { axis: '-z', travel: 0.007, name: 'Start', on: { press: () => start() } },
  );
  button(
    q.add(
      p().rb('#2f6db4', 0, -0.022, 0.006, 0.05, 0.044, 0.014, 0.006).pic('air', 0, 0, 0.0136, 0.046, 0.019).mesh(),
      0.605,
      0.745,
      0.516,
    ),
    {
      axis: '-z',
      travel: 0.006,
      name: 'Air',
      verb: 'blow',
      sound: 'clack',
      on: {
        press: () => {
          sound('whoosh', q.w(0, 0.8, 0), 1, 1.8);
          chips(q.w(fl.position.x, 0.75, fl.position.z), ['#ffffff', '#cfd6da'], 6, { s: 0.01, v: [0.6, 0.5, 0], life: 0.4 });
          if (flame > 0) {
            flame -= 0.45;
            if (flame <= 0) {
              flame = 0;
              X.A.sfx('ok');
              toast('Out. The mark stays small.');
            }
          }
        },
      },
    },
  );
  stopButton(q, 0.695, 0.79, 0.516, { bare: true });

  // ---- trolley with sheets beside the machine, waste bin, box for the parts
  {
    const s = station(U, L.LX(4) + 1.35, -17.95),
      c = p();
    for (const y of [0.3, 0.55, 0.8])
      c.rb('#d5d9d9', 0, y - 0.02, 0, 0.5, 0.02, 0.7, 0.006).rb('#5a4ba6', 0, y - 0.02, 0.35, 0.5, 0.035, 0.012, 0.004);
    for (const a of [-1, 1])
      for (const e of [-1, 1])
        c.bar('#8f9699', [a * 0.235, 0.07, e * 0.33], [a * 0.235, 0.86, e * 0.33], 0.011, 14).rod(
          '#1f2123',
          a * 0.235,
          0.036,
          e * 0.33,
          0.036,
          0.022,
          'x',
          24,
        );
    s.add(c.mesh());
    for (const y of [0.3, 0.55, 0.8]) s.solid(0, 0, 0.5, 0.7, y - 0.02, y);
    ['acrylic', 'ply', 'mdf'].forEach((k, j) => {
      for (let i = 0; i < 3; i++) {
        const I = { mdf: 0, ply: 1, acrylic: 2 }[k];
        s.thing(X.sheetMesh(I), (i - 1) * 0.006, [0.3, 0.55, 0.8][j] + i * 0.0045, 0.01 - i * 0.012, PI / 2 + (i - 1) * 0.015, {
          kind: 'sheet',
          name: MATS[k][0],
          mass: 0.7,
          stuff: 'wood',
          mat: k,
          on: { take: () => next() },
        });
      }
    });
    const f = station(U, L.LX(4) - 1.36, -17.75),
      w = p();
    w.lathe(
      '#2b2d2f',
      [
        [0.0, 0.01],
        [0.15, 0.01],
        [0.19, 0.5],
        [0.2, 0.5],
        [0.2, 0.515],
        [0.186, 0.515],
        [0.145, 0.02],
        [0, 0.02],
      ],
      0,
      0,
      0,
    ).pic('off', 0, 0.3, 0.19, 0.2, 0.06, 0, 0.08);
    f.add(w.mesh());
    f.solid(0, 0, 0.34, 0.34, 0, 0.5);
    f.slot(0, 0.46, 0, {
      r: 0.3,
      swallow: true,
      accepts: (t) => ['frame', 'sheet', 'plate'].includes(t.kind),
      name: 'Offcut bin',
      sound: 'wood',
      on: {
        put: (t) =>
          toast(t.kind === 'plate' ? 'That was a floor of your building. Fine.' : 'Offcut. Somebody will dig it out tomorrow and love it.'),
      },
    });
    const bx = station(U, 31.4, -14.2),
      t = p();
    t.rb('#2c49a8', -0.75, 0.862, 0, 0.42, 0.008, 0.32, 0.003);
    for (const [a, e, m, n] of [
      [-0.955, 0, 0.012, 0.32],
      [-0.545, 0, 0.012, 0.32],
      [-0.75, 0.155, 0.42, 0.012],
      [-0.75, -0.155, 0.42, 0.012],
    ])
      t.rb('#2c49a8', a, 0.862, e, m, 0.05, n, 0.004);
    bx.add(t.mesh());
    let k = 0;
    bx.slot(-0.75, 0.872, 0, {
      r: 0.24,
      max: 8,
      step: [0, 0.0045, 0],
      yaw: bx.yaw,
      accepts: 'plate',
      name: 'Your box',
      on: {
        put: () => {
          if (++k === 6) {
            X.A.sfx('perfect');
            if (once('box')) X.A.fx({ sanity: 4 });
            toast('All six, stacked. Ready for the glue.');
          }
        },
        take: () => k--,
      },
    });
  }

  // ---- start, run, take out
  function start() {
    const h = (X.S()?.min ?? 600) / 60;
    const no = (t, a) => {
      X.A.sfx('bad');
      toast(t);
      if (a) guide(a);
    };
    if (h < 8 || h >= 22) return no('Locked for the night. Back at 8 am.');
    if (!power[Y2]) return no('Somebody hit the emergency stop. The yellow box on the wall.', null);
    if (st === 'cut') {
      st = 'pause';
      mo.on = false;
      return toast('Paused.');
    }
    if (st === 'done') return no('It is done. Open the lid.', q.w(-0.065, 1.03, 0.52));
    if (open()) return no('Lid open, no beam.', q.w(-0.065, 1.03, 0.52));
    if (!mat) return no('An empty bed. It would cut a very nice nothing.', q.w(-0.065, 1.03, 0.52));
    if (st === 'idle') {
      if (!X.trained() && once('watch')) say('Farhan', 'No green card? Then I stand right here and breathe on you. Go.', 'talk', 3);
      X.A.fx({ cash: -2 });
      d = 0;
      nextF = 0.25 + Math.random() * 0.2;
    }
    st = 'cut';
    mo.on = true;
    resT = 0;
    guide(null, 0);
    toast(
      energy() < 0.7
        ? 'It runs. The line looks very pale.'
        : energy() > 1.5
          ? 'It runs. It smells like a campfire already.'
          : 'It runs. Watch it through the glass. Never leave it alone.',
    );
  }
  function harvest() {
    given = true;
    const e = weak > n * 0.45,
      dark = MATS[mat][4],
      c = MATS[mat][1],
      [ax, ay, az] = q.w(-0.1, SY, 0),
      M = mat,
      sf = { mdf: 'paper', ply: 'plywood', acrylic: 'glass' }[mat];
    if (e) {
      toast('Not cut through. It holds together out of pure stubbornness. Snap it, or start again.', 4.5);
      sheet.o.name = sheet.name = 'Half-cut sheet';
      grabbed = sheet;
      return;
    }
    const old = sheet;
    old.remove();
    sheet = null;
    st = 'done';
    const char = score < 0.6;
    const one = (geo, kind, name, x, z) => {
      const m = new Build().surface(sf);
      geo(m);
      const t = ctx.thing({
        mesh: m.mesh(MAT.main),
        at: [
          ax + Math.cos(q.yaw) * x + Math.sin(q.yaw) * z,
          ay + (kind === 'frame' ? -0.006 : -0.0025),
          az - Math.sin(q.yaw) * x + Math.cos(q.yaw) * z,
        ],
        r: q.yaw,
        kind,
        name,
        mass: kind === 'frame' ? 0.3 : 0.06,
        stuff: M === 'acrylic' ? 'plastic' : 'wood',
        on: { grab: () => reward(), take: () => reward() },
      });
      return t;
    };
    PARTS.forEach((O, i) => {
      let x0 = 1e9,
        x1 = -1e9,
        z0 = 1e9,
        z1 = -1e9;
      for (const [x, z] of O) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        z0 = Math.min(z0, z);
        z1 = Math.max(z1, z);
      }
      const mx = (x0 + x1) / 2,
        mz = (z0 + z1) / 2,
        k = 0.996;
      one(
        (m) => {
          const Q = O.map(([x, z]) => [(x - mx) * k, (z - mz) * k]);
          m.prism(char ? '#3a2412' : dark, Q, 0, 0, 0, 0.0028, { bevel: 0 }).prism(
            c,
            Q.map(([x, z]) => [x * 0.988, z * 0.988]),
            0,
            0.0001,
            0,
            0.0031,
            { bevel: 0 },
          );
          if (i < 4) {
            m.surface('paper')
              .box(dark, -0.03, 0.0032, -0.02, 0.06, 0.0002, 0.0012, 0, 0, 0, 0)
              .box(dark, -0.06, 0.0032, 0.0, 0.0012, 0.0002, 0.04, 0, 0, 0, 0);
            for (let s = 0; s < 6; s++) m.box(dark, 0.04 + s * 0.006, 0.0032, -0.05, 0.001, 0.0002, 0.022, 0, 0, 0, 0);
          }
        },
        'plate',
        i < 4 ? `Floor plate ${i + 1}` : `Core ${i - 3}`,
        -0 + mx,
        mz,
      );
    });
    const s = new T.Shape();
    s.moveTo(-0.3, -0.2);
    s.lineTo(0.3, -0.2);
    s.lineTo(0.3, 0.2);
    s.lineTo(-0.3, 0.2);
    for (const O of PARTS) {
      const h = new T.Path();
      O.forEach(([x, z], i) => (i ? h.lineTo(x, -z) : h.moveTo(x, -z)));
      h.closePath();
      s.holes.push(h);
    }
    const fg = new T.ExtrudeGeometry(s, { depth: 0.0031, bevelEnabled: false });
    fg.rotateX(-PI / 2);
    one((m) => m.add(fg, c), 'frame', 'The rest of the sheet', 0, 0);
    mat = null;
    toast('There they are. Take the plates out.', 3);
  }
  let grabbed = null,
    paid = true;
  const reward = () => {
    if (paid || !X.A) return;
    paid = true;
    const A = X.A,
      B = A.S.best,
      r = score;
    B.laser = Math.max(B.laser ?? 0, r);
    A.fx({ sanity: r > 0.6 ? 4 : -8 });
    A.pass(60);
    A.sfx(r > 0.9 ? 'perfect' : r > 0.6 ? 'good' : r > 0.3 ? 'ok' : 'bad');
    const t = `${Math.round(r * 100)} of 100. ${r > 0.9 ? 'So crisp it hurts.' : r > 0.6 ? 'Clean plates. They will help the model.' : r > 0.35 ? (weak > n * 0.45 ? 'It cuts if you snap it hard.' : 'It fits, if you like black edges.') : 'You smell like a campfire.'}`;
    A.save();
    if (A.task) A.task('laser', t);
    else {
      A.S.done.laser = 1;
      A.toast(t, 5);
      A.save();
    }
    X.burnt?.(r);
  };
  const finish = (bad) => {
    st = 'done';
    mo.on = false;
    flame = 0;
    const k = n ? good / n : 0,
      e = Math.abs(Math.log(Math.max(0.05, energy())));
    score = bad ? 0.1 : clamp(0.42 + 0.56 * k - e * 0.5 - burnt * 0.13 - Math.max(0, err() - 0.45) * 0.05, 0.05, 1);
    if (!bad && weak > n * 0.45) score = Math.min(score, 0.42);
    paid = false;
    given = false;
    X.A?.sfx(bad ? 'burn' : 'good');
    if (!bad) toast('Finished. Open the lid and take the parts out.');
    guide(q.w(-0.065, 1.03, 0.52), 30);
  };
  // ---- what comes next, for the marker and for the button near the machine
  const state = () => {
    const lidAt = q.w(-0.065, 1.03, 0.52);
    if (st === 'cut' || st === 'pause')
      return st === 'pause'
        ? [q.w(0.605, 0.83, 0.55), 'Close the lid and press the green button to go on.']
        : [null, 'It cuts. If a flame comes: blue button, air. Watch it.'];
    if (st === 'done' && (!given || !paid))
      return open() ? [q.w(-0.1, 0.72, 0), 'Take the plates out with your hands.'] : [lidAt, 'Done. Lift the lid.'];
    if (!mat) {
      const has = ctx.hands?.held?.kind === 'sheet';
      return !open()
        ? [lidAt, 'Lift the lid by its black handle.']
        : has
          ? [q.w(-0.1, 0.72, 0), 'Put the sheet on the honeycomb.']
          : [q.w(1.35, 0.82, 0.3), 'Take a sheet from the trolley on the right and lay it on the bed.'];
    }
    if (err() > 0.45) return [q.w(-0.59, 0.72, 0.56), 'Turn the focus wheel, low on the left, till the red dot is tiny.'];
    const M = MATS[mat];
    if (Math.abs(Math.log(P / Sp / (M[2] / M[3]))) > 0.2)
      return [q.w(0.65, 0.95, 0.53), `${M[0]}: power ${M[2]}, speed ${M[3]}. The card on the wall says so.`];
    if (open()) return [lidAt, 'Close the lid.'];
    return [q.w(0.605, 0.83, 0.55), 'Press the green button.'];
  };
  let helping = 0;
  const next = () => {
    show();
    if (helping <= 0) return;
    const [a, t] = state();
    guide(a, a ? 40 : 0);
    if (t !== helped) {
      helped = t;
      if (st !== 'cut' || true) toast(t, 3.6);
    }
  };
  let helped = '';
  /** The button near the machine: explains the next step; the old panel stays for whoever wants it. Returns null: the hands do the task. */
  X.laserHelp = async (api) => {
    X.A = api;
    const [a, t] = state();
    if (!helping) {
      const v = await api.ask('Laser cutter 5', 'Free, for once. Lid, sheet, focus wheel, two dials, lid, green button. All by hand.', [
        ['Show me step by step', 1],
        ['I know what I am doing', 2],
        ['Use the simple panel', 3],
      ]);
      if (v === 3) return 'panel';
      helping = v === 1 ? 1 : 0;
      if (v !== 1) {
        guide(a, 6);
        return null;
      }
    }
    helped = t;
    toast(t, 4.5);
    guide(a, 40);
    return null;
  };
  X.laserTest = {
    focus: () => {
      focus = want;
      next();
    },
    state: () => ({ st, d, flame, score, good, weak, over, n }),
  };
  X.level.danger = (K) => K === U && flame > 0;

  ticks.push((dt) => {
    const lit = st === 'cut' && mo.v > 0.6 && power[Y2];
    const [x, z, on] = at(d);
    const hx = -0.1 + (mat || st === 'cut' ? x : 0.45),
      hz = mat ? z : -0.3;
    const k = lit ? 1 : Math.min(1, dt * 4);
    gan.position.x += (hx + 0.03 - gan.position.x) * k;
    head.position.z += (hz - head.position.z) * k;
    const bx = gan.position.x - 0.03,
      bz = head.position.z,
      y = SY + 0.0045,
      cutOn = lit && on;
    beam.visible = cutOn;
    glow.visible = !!mat && power[Y2];
    halo.visible = cutOn;
    beam.position.set(bx, SY + 0.024, bz);
    glow.position.set(bx, y, bz);
    if (cutOn) {
      const s = 0.05 + Math.random() * 0.03;
      glow.scale.setScalar(s);
      halo.position.set(bx, y + 0.012, bz);
      halo.scale.setScalar(s * 2.4);
    } else {
      const e = mat ? err() : 1,
        s = 0.012 + Math.max(0, e - 0.2) * 0.017;
      glow.scale.setScalar(s);
    }
    if (lit) {
      const T0 = 22 - Sp * 1.35,
        e = energy();
      d = Math.min(1, d + dt / T0);
      const [a, c, o2] = at(d);
      if (on && o2 && was) {
        mark(was, [a, c], e);
        n++;
        if (e < 0.72) weak++;
        else if (e > 1.5) over++;
        else good++;
      }
      was = [a, c];
      if (Math.random() < dt * 16) {
        sound('spark', q.w(bx, 0.7, bz), on ? 0.55 : 0.15, e > 1.4 ? 0.5 : 1.1);
        if (on && e > 0.6)
          chips(q.w(bx, y, bz), ['#ffb060', '#ffe0a0', '#ff7a30'], e > 1.4 ? 4 : 2, {
            s: 0.004,
            v: [0, 0.5, 0],
            life: 0.35,
            spread: 0.7,
            floor: Y2 + 0.7,
          });
        if (e > 1.4) chips(q.w(bx, y + 0.02, bz), '#6a6460', 1, { g: -0.7, s: 0.03, life: 1.5, v: [0, 0.1, 0], spread: 0.2 });
      }
      if (d > nextF && !flame && d < 0.93 && on) {
        flame = 0.12;
        fl.position.set(bx, y, bz);
        nextF = d + (e > 1.4 ? 0.12 : 0.36) + Math.random() * 0.2;
        X.A?.sfx('burn');
        if (once('flame')) say('Farhan', 'Small flame! Blue button. Air. Now.', 'startled', 2.6);
        toast('A flame! Press the blue air button.', 2.4);
        guide(q.w(0.605, 0.79, 0.55), 6);
      }
      if (d >= 1 && !flame) finish(false);
    }
    if (flame > 0) {
      flame += dt * (st === 'cut' ? 0.17 : 0.04);
      burnt += dt * 0.09;
      if (Math.random() < dt * 8) {
        chips(q.w(fl.position.x, y + 0.1, fl.position.z), '#4a4540', 1, { g: -0.8, s: 0.04, life: 1.8, v: [0, 0.2, 0], spread: 0.3 });
      }
      if (tc && Math.random() < 0.3) {
        const c = tc.getContext('2d'),
          r = (0.012 + flame * 0.05) * CW,
          gx = U2(fl.position.x + 0.1),
          gz = V2(fl.position.z),
          G = c.createRadialGradient(gx, gz, 0, gx, gz, r);
        G.addColorStop(0, 'rgba(20,10,4,.12)');
        G.addColorStop(1, 'rgba(20,10,4,0)');
        c.fillStyle = G;
        c.fillRect(gx - r, gz - r, r * 2, r * 2);
        texture.needsUpdate = true;
      }
      if (flame > 1) {
        flame = 0;
        finish(true);
        weak = 0;
        toast('Pfff. The machine puts itself out in a cloud of white.', 4);
        chips(q.w(0, 0.9, 0), '#f4f6f6', low ? 20 : 50, { s: 0.03, g: 0.4, life: 2.4, v: [0, 0.6, 0], spread: 2 });
        setTimeout(
          () =>
            say('Farhan', 'It is on fire for ten seconds and nobody says anything. *sigh* Nobody is hurt. The sheet is.', 'facepalm', 4),
          900,
        );
      }
    }
    fl.visible = flame > 0;
    if (fl.visible) {
      const s = 0.35 + flame * 1.3;
      fl.scale.set(s * (0.9 + Math.random() * 0.2), s * (0.85 + Math.random() * 0.35), s);
      fl.rotation.y = Math.random() * 6;
    }
    show();
    if (grabbed?.held && !paid) {
      grabbed = null;
      reward();
    }
    if (helping && (resT += dt) > 0.5) {
      resT = 0;
      const [, t] = state();
      if (t !== helped) next();
    }
    if (helping && paid && given) helping = 0;
  });
  void W;
  void r0;
  void COL;
  void V;
}
