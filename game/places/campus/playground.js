// ?need=playground&play  One of every handled thing on a 12 x 12 m platform. Copy from here: each thing is as short as it gets. The words are in docs/HANDS.md
export default async function (ctx, { T }) {
  const { Build, painted, canvas } = await import('../../engine/kit.js'),
    PI = Math.PI,
    N = ctx.low ? 14 : 40,
    mat = painted({}, 0.25),
    shiny = painted({ roughness: 0.3 }, 0),
    metal = painted({ roughness: 0.28, metalness: 0.85 }, 0),
    V2 = (a) => a.map((p) => new T.Vector2(p[0], p[1]));
  const { RoundedBox } = {
    RoundedBox: (w, h, d, r = 0.01) => {
      const s = new T.Shape(),
        x = w / 2 - r,
        y = d / 2 - r;
      s.absarc(x, y, r, 0, PI / 2);
      s.absarc(-x, y, r, PI / 2, PI);
      s.absarc(-x, -y, r, PI, 1.5 * PI);
      s.absarc(x, -y, r, 1.5 * PI, 2 * PI);
      const g = new T.ExtrudeGeometry(s, {
        depth: h - r,
        bevelEnabled: true,
        bevelSize: r / 2,
        bevelThickness: r / 2,
        bevelSegments: 2,
        curveSegments: ctx.low ? 3 : 6,
      });
      g.rotateX(-PI / 2);
      g.translate(0, r / 2, 0);
      return g;
    },
  };
  const one = (geo, color, m = mat) => new Build().add(geo, color).mesh(m),
    block = (color, w, h, d, m) => one(RoundedBox(w, h, d, Math.min(w, h, d) * 0.12), color, m),
    lathe = (color, pts, m = shiny) => one(new T.LatheGeometry(V2(pts), N), color, m);
  const room = new T.Group();
  ctx.room(room, 0, 0, 0, 60);

  // ---- what does not move: floor, back wall, counter, solids
  const b = new Build();
  b.box('#c9b48e', 0, -0.06, 0, 12, 0.06, 12).box('#e9e4d6', 0, 0, -5.9, 12, 3, 0.2).box('#6f8f7c', 0, 0.02, -5.77, 12, 0.1, 0.04);
  for (let i = -5; i < 6; i++) b.box('#b09a74', i, 0.001, 0, 0.012, 0.001, 12);
  b.box('#f1ece0', -0.4, 0, -2.6, 3.6, 0.86, 0.7).box('#54483a', -0.4, 0.86, -2.6, 3.7, 0.04, 0.78); // counter
  b.box('#8b9aa0', 1.05, 0.901, -2.6, 0.44, 0.004, 0.4)
    .cyl('#5c666a', 1.05, 0.9, -2.82, 0.018, 0.34)
    .bar('#5c666a', new T.Vector3(1.05, 1.24, -2.82), new T.Vector3(1.05, 1.24, -2.6), 0.016, 12)
    .cyl('#5c666a', 1.05, 1.2, -2.6, 0.014, 0.05);
  b.box('#e9e4d6', 3.1, 0, -1, 0.8, 2.5, 0.12).box('#e9e4d6', 5.2, 0, -1, 1.4, 2.5, 0.12).box('#e9e4d6', 4, 2.1, -1, 1, 0.4, 0.12); // wall with a doorway from x 3.5 to 4.5
  b.box('#b98a58', -4.6, 0, -2.6, 1, 0.03, 0.56)
    .box('#b98a58', -4.6, 0.67, -2.6, 1, 0.03, 0.56)
    .box('#a87a4a', -5.085, 0, -2.6, 0.03, 0.7, 0.56)
    .box('#a87a4a', -4.115, 0, -2.6, 0.03, 0.7, 0.56)
    .box('#a87a4a', -4.6, 0, -2.87, 1, 0.7, 0.02)
    .box('#b98a58', -4.6, 0.34, -2.6, 0.94, 0.02, 0.54); // cabinet
  b.cyl('#3a4246', 3.6, 0, 3.6, 0.17, 0.02, 0.17, N);
  const st = b.mesh(mat);
  room.add(st);
  ctx.floor(
    [
      [-6, -6],
      [6, -6],
      [6, 6],
      [-6, 6],
    ],
    0.0,
  );
  ctx.wall(-6, -5.9, 6, -5.9, 0.2);
  ctx.box(-2.25, 1.45, -2.99, -2.21, 0, 0.9);
  ctx.wall(2.7, -1, 3.5, -1, 0.12, 0, 2.5);
  ctx.wall(4.5, -1, 5.9, -1, 0.12, 0, 2.5);
  ctx.box(-5.1, -4.1, -2.88, -2.32, 0, 0.7);
  ctx.lamp(0, 2.8, 0, 26, 12, '#ffe7c4', 0.4);
  ctx.place('wake', 0, 0, 0.6, PI);
  ctx.place('sleep', 5.5, 0, 5.5, PI);

  // ---- cups, saucers, kettle: thing, slot, pour
  const cup = () => {
    const g = new Build()
      .add(
        new T.LatheGeometry(
          V2([
            [0, 0],
            [0.026, 0],
            [0.03, 0.006],
            [0.04, 0.05],
            [0.043, 0.082],
            [0.0405, 0.082],
            [0.037, 0.05],
            [0.027, 0.01],
            [0, 0.009],
          ]),
          N,
        ),
        '#f6f3ea',
      )
      .add(new T.TorusGeometry(0.02, 0.0045, 10, ctx.low ? 10 : 22, PI * 1.15), '#3f7f5f', 0.041, 0.042, 0, 0, 0, -PI / 2 - 0.25);
    return g.mesh(shiny);
  };
  const saucer = new T.InstancedMesh(
    new T.LatheGeometry(
      V2([
        [0, 0],
        [0.03, 0],
        [0.066, 0.012],
        [0.068, 0.014],
        [0.03, 0.005],
        [0, 0.004],
      ]),
      N,
    ),
    new T.MeshStandardMaterial({ color: '#dfeee4', roughness: 0.3, side: T.DoubleSide }),
    3,
  );
  room.add(saucer);
  const m4 = new T.Matrix4();
  [-0.9, -0.65, -0.4].forEach((x, i) => {
    saucer.setMatrixAt(i, m4.makeTranslation(x, 0.901, -2.45));
    const s = ctx.slot({ at: [x, 0.906, -2.45], r: 0.12, accepts: 'cup', name: 'saucer' });
    ctx.thing({
      mesh: cup(),
      at: [x, 0.906, -2.45],
      shape: 'cyl',
      size: [0.08, 0.082, 0.08],
      mass: 0.25,
      kind: 'cup',
      name: 'cup',
      slot: i ? s : null,
      useText: 'Drink',
      use: async (api, t) => {
        if (t.level < 0.05) return api.toast('Empty. Like your sketchbook.');
        t.set(t.level - 0.35);
        api.sfx('pour');
        api.fx({ energy: 2 });
      },
    });
  });
  const kettle = new Build()
    .add(
      new T.LatheGeometry(
        V2([
          [0, 0],
          [0.085, 0],
          [0.092, 0.01],
          [0.088, 0.09],
          [0.06, 0.15],
          [0.05, 0.158],
          [0, 0.166],
        ]),
        N,
      ),
      '#c0473a',
    )
    .add(new T.SphereGeometry(0.013, 18, 12), '#22282b', 0, 0.176, 0)
    .add(new T.TorusGeometry(0.075, 0.009, 10, 26, PI), '#22282b', 0, 0.14, 0, 0)
    .bar('#c0473a', new T.Vector3(0, 0.07, 0.075), new T.Vector3(0, 0.15, 0.16), 0.02, 18, 0.011)
    .mesh(shiny);
  ctx.thing({
    mesh: kettle,
    at: [0.05, 0.9, -2.5],
    r: PI / 2,
    shape: 'cyl',
    size: [0.18, 0.2, 0.18],
    mass: 1.2,
    kind: 'kettle',
    name: 'kettle',
    spout: [0, 0.15, 0.165],
  });
  ctx.pour({ from: 'kettle', into: 'cup', color: '#6b3d22', on: { level: (v, t) => (t.last = v), spill: (n, t, api) => api?.sfx('bad') } });

  // ---- a tap that fills whatever stands under it: knob and pour from a place
  const tap = ctx.knob({
    mesh: (() => {
      const m = new Build().cyl('#d8dcdc', 0, 0, 0, 0.022, 0.025, 0.02, N).box('#d8dcdc', 0, 0.018, 0.03, 0.014, 0.01, 0.06).mesh(metal);
      m.position.set(1.05, 1.24, -2.82);
      return m;
    })(),
    axis: 'y',
    turn: 1.6,
    reach: 3,
  });
  ctx.pour({ from: { at: [1.05, 1.2, -2.6], flow: () => tap.value }, into: ['cup', 'kettle'], color: '#cfe6ee' });
  // ---- a tray: what stands on it comes along
  ctx.thing({
    mesh: new Build()
      .add(RoundedBox(0.42, 0.012, 0.3, 0.012), '#c9742f')
      .box('#b5642a', 0, 0.01, 0.146, 0.4, 0.014, 0.008)
      .box('#b5642a', 0, 0.01, -0.146, 0.4, 0.014, 0.008)
      .box('#b5642a', 0.206, 0.01, 0, 0.008, 0.014, 0.3)
      .box('#b5642a', -0.206, 0.01, 0, 0.008, 0.014, 0.3)
      .mesh(mat),
    at: [-1.6, 0.9, -2.55],
    size: [0.42, 0.014, 0.3],
    mass: 0.5,
    kind: 'tray',
    name: 'tray',
    stuff: 'plastic',
  });
  for (const [x, z] of [
    [-1.7, -2.6],
    [-1.5, -2.5],
  ])
    ctx.thing({
      mesh: cup(),
      at: [x, 0.915, z],
      shape: 'cyl',
      size: [0.08, 0.082, 0.08],
      mass: 0.25,
      kind: 'cup',
      level: 0.6,
      liquid: '#a4532a',
    });

  // ---- a door with a solid, a light switch beside it
  const door = new Build()
    .box('#4d7d66', 0.5, 0.01, 0, 0.97, 2.07, 0.045)
    .box('#41705a', 0.5, 0.2, 0, 0.7, 0.7, 0.052)
    .box('#41705a', 0.5, 1.1, 0, 0.7, 0.8, 0.052)
    .cyl('#c8ccca', 0.9, 1.0, 0.05, 0.012, 0.12, 0.012, 14)
    .cyl('#c8ccca', 0.9, 1.0, -0.05, 0.012, 0.12, 0.012, 14)
    .mesh(mat);
  door.position.set(3.5, 0, -1);
  ctx.hinge({
    mesh: door,
    axis: 'y',
    min: -1.9,
    max: 1.9,
    mass: 22,
    solid: ctx.box(3.5, 4.5, -1.03, -0.97, 0, 2.1, true),
    save: 'pg-door',
  });
  const bulb = new T.Mesh(
    new T.SphereGeometry(0.09, N, N / 2),
    new T.MeshStandardMaterial({ color: '#fff6e0', emissive: '#ffdf9a', emissiveIntensity: 0 }),
  );
  bulb.position.set(3.1, 2.1, -0.85);
  room.add(bulb);
  const rocker = block('#ffffff', 0.05, 0.08, 0.012, shiny);
  rocker.position.set(3.2, 1.2, -0.935);
  ctx.button({ mesh: rocker, toggle: true, travel: 0.006, on: { change: (v) => (bulb.material.emissiveIntensity = v ? 2.2 : 0) } });
  for (let i = 0; i < 8; i++) {
    const k = block('#fbfaf4', 0.034, 0.016, 0.16, shiny);
    k.position.set(2.75 + i * 0.037, 0.93, -1.0 + 0.2);
    room.add(k);
    ctx.button({ mesh: k, axis: '-y', travel: 0.009, sound: 'glass', pitch: 0.5 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][i] / 12) });
  }
  const shelf = new Build().box('#3a4246', 2.88, 0.9, -0.8, 0.34, 0.03, 0.2).mesh(mat);
  room.add(shelf);
  ctx.box(2.71, 3.05, -0.94, -0.7, 0.88, 0.92);

  // ---- two drawers with something inside
  for (const [y, name] of [
    [0.03, 'low'],
    [0.36, 'top'],
  ]) {
    const d = new Build()
      .box('#d3a56f', 0, 0, 0.27, 0.93, 0.29, 0.02)
      .box('#8a6440', 0, 0.01, 0, 0.88, 0.012, 0.52)
      .box('#8a6440', -0.44, 0.01, 0, 0.012, 0.2, 0.52)
      .box('#8a6440', 0.44, 0.01, 0, 0.012, 0.2, 0.52)
      .box('#8a6440', 0, 0.01, -0.255, 0.88, 0.2, 0.012)
      .box('#2f3437', 0, 0.2, 0.29, 0.16, 0.014, 0.03)
      .mesh(mat);
    d.position.set(-4.6, y, -2.6);
    ctx.slider({ mesh: d, axis: 'z', max: 0.42, mass: 5, name });
    if (y > 0.1)
      for (const x of [-0.2, 0.1])
        ctx.thing({
          mesh: block(x < 0 ? '#e4b04a' : '#4a7fb0', 0.09, 0.05, 0.05),
          at: [-4.6 + x, y + 0.024, -2.6],
          mass: 0.2,
          kind: 'eraser',
        });
  }

  // ---- a whiteboard on wheels would be ctx.pushable; this one hangs
  const wb = new Build()
    .box('#fdfdfb', 0, -0.6, 0, 2.4, 1.2, 0.03)
    .box('#aeb4b4', 0, -0.63, 0.02, 2.44, 0.03, 0.06)
    .box('#aeb4b4', 0, 0.6, 0, 2.44, 0.03, 0.05)
    .mesh(shiny);
  wb.position.set(-0.4, 1.55, -5.76);
  room.add(wb);
  ctx.surface({
    mesh: wb,
    w: 2.36,
    h: 1.16,
    tools: ['pen', 'eraser', 'tape'],
    colors: ['#22282b', '#c0392b', '#2467a8', '#2f8a57'],
    save: 'pg-board',
    reach: 3.2,
    draw: (g, w, h) => {
      g.fillStyle = '#2467a8';
      g.font = `700 ${h * 0.09}px Archivo, Arial`;
      g.fillText('Try everything. Break nothing. Or do.', w * 0.05, h * 0.14);
    },
  });
  const dusty = new T.Mesh(new T.PlaneGeometry(1.2, 1), new T.MeshStandardMaterial({ color: '#a9c6cf', roughness: 0.1 }));
  dusty.position.set(3.4, 1.5, -5.78);
  room.add(dusty);
  ctx.surface({ mesh: dusty, tools: ['eraser'], fill: 'rgba(190,170,130,.8)', verb: 'wipe', width: 0.12 });

  // ---- a trolley, a chair on castors one can sit on, a bench, a cushion on the floor
  const cart = new Build();
  for (const y of [0.18, 0.78]) cart.add(RoundedBox(0.5, 0.03, 0.8, 0.02), '#d8dcdc', 0, y, 0);
  for (const x of [-0.23, 0.23])
    for (const z of [-0.37, 0.37])
      cart
        .cyl('#8b9aa0', x, 0.08, z, 0.013, 0.74, 0.013, 14)
        .add(new T.CylinderGeometry(0.04, 0.04, 0.025, N), '#22282b', x, 0.04, z, 0, 0, PI / 2);
  cart.bar('#c04a28', new T.Vector3(-0.23, 0.98, 0.42), new T.Vector3(0.23, 0.98, 0.42), 0.014, 14);
  for (const x of [-0.23, 0.23]) cart.bar('#8b9aa0', new T.Vector3(x, 0.8, 0.37), new T.Vector3(x, 0.98, 0.42), 0.012, 12);
  ctx.pushable({ mesh: cart.mesh(metal), at: [-2.6, 0, 0.4], r: 0.4, size: [0.5, 0.81, 0.82], mass: 22 });
  ctx.thing({ mesh: block('#c79f6b', 0.24, 0.2, 0.3), at: [-2.6, 0.81, 0.4], r: 0.5, mass: 1.5, kind: 'box', name: 'box' });
  const ch = new Build()
    .add(RoundedBox(0.46, 0.06, 0.44, 0.03), '#22282b', 0, 0.43, 0)
    .add(RoundedBox(0.42, 0.05, 0.42, 0.025), '#2c3438', 0, 0.6, -0.24, 0, PI / 2 - 0.12)
    .cyl('#5c666a', 0, 0.1, 0, 0.022, 0.34, 0.03, 18);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566;
    ch.bar('#5c666a', new T.Vector3(0, 0.12, 0), new T.Vector3(Math.sin(a) * 0.26, 0.07, Math.cos(a) * 0.26), 0.014, 10).add(
      new T.SphereGeometry(0.028, 16, 12),
      '#1b1f21',
      Math.sin(a) * 0.27,
      0.028,
      Math.cos(a) * 0.27,
    );
  }
  const chair = ctx.pushable({ mesh: ch.mesh(mat), at: [1.6, 0, 1.2], r: -0.6, size: [0.5, 0.5, 0.5], mass: 9, stuff: 'plastic' });
  ctx.seat({ at: [1.6, 0, 1.2], h: -0.6, height: 0.5, kind: 'chair', rides: chair });
  const bench = block('#b98a58', 1.6, 0.44, 0.42);
  bench.position.set(-4.2, 0, 3.4);
  room.add(bench);
  ctx.box(-5, -3.4, 3.19, 3.61, 0, 0.44);
  for (const x of [-4.6, -3.8]) ctx.seat({ at: [x, 0, 3.4], h: PI, height: 0.45, kind: 'bench' });
  ctx.seat({ at: [-1.6, 0, 4.4], h: PI, kind: 'floor' });
  const mat2 = new Build().cyl('#7f4b8c', -1.6, 0, 4.4, 0.3, 0.012, 0.3, N).mesh(mat);
  room.add(mat2);

  // ---- a ball, a goal, books to topple, a bin
  const ballT = canvas(512, 256, (g, w, h) => {
    g.fillStyle = '#f7f6f0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#23292c';
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++) {
        g.beginPath();
        for (let k = 0; k < 5; k++)
          g.lineTo(((i + (j % 2) / 2 + 0.25) * w) / 6 + Math.cos(k * 1.257) * 20, ((j + 0.5) * h) / 3 + Math.sin(k * 1.257) * 17);
        g.fill();
      }
  });
  const ball = new T.Mesh(new T.SphereGeometry(0.11, N, N / 2), new T.MeshStandardMaterial({ map: ballT, roughness: 0.55 }));
  ball.castShadow = true;
  ctx.thing({ mesh: ball, at: [0.7, 0.11, -0.6], shape: 'ball', mass: 0.43, bounce: 0.68, kind: 'football', name: 'football' });
  const g = new Build(),
    v = (x, y, z) => new T.Vector3(x, y, z);
  g.bar('#ffffff', v(5.7, 0, 1.4), v(5.7, 1.2, 1.4), 0.03, 14)
    .bar('#ffffff', v(5.7, 0, 3.4), v(5.7, 1.2, 3.4), 0.03, 14)
    .bar('#ffffff', v(5.7, 1.2, 1.4), v(5.7, 1.2, 3.4), 0.03, 14);
  room.add(g.mesh(mat));
  ctx.wall(5.98, 1.3, 5.98, 3.5, 0.06, 0, 1.2, false);
  ['#a33a2e', '#2d5d7b', '#d9a441', '#476b4c', '#e8e0cf', '#5a3f6e', '#c97b4a'].forEach((c, i) =>
    ctx.thing({
      mesh: new Build().box(c, 0, 0, 0, 0.19, 0.034, 0.26).box('#f4efe2', 0.004, 0.004, 0, 0.186, 0.026, 0.252).mesh(mat),
      at: [-0.15 + Math.sin(i * 2) * 0.01, i * 0.0345, 2.6],
      r: Math.sin(i * 5) * 0.2,
      mass: 0.7,
      kind: 'book',
      name: 'book',
    }),
  );
  for (let i = 0; i < 6; i++)
    ctx.thing({
      mesh: block(['#e9a13b', '#5aa07c', '#d9563b'][i % 3], 0.3, 0.3, 0.3),
      at: [2.4 + [0, 0.32, 0.64, 0.16, 0.48, 0.32][i], [0, 0, 0, 0.301, 0.301, 0.602][i], 3.2],
      mass: 0.5,
      kind: 'foam',
      name: 'foam block',
    });
  room.add(
    lathe(
      '#3a4246',
      [
        [0, 0.01],
        [0.13, 0.01],
        [0.17, 0.42],
        [0.18, 0.42],
        [0.14, 0],
        [0, 0],
      ],
      mat,
    )
      .translateX(-3)
      .translateZ(-4.9),
  );
  ctx.slot({
    at: [-3, 0.2, -4.9],
    r: 0.3,
    accepts: () => true,
    name: 'bin',
    swallow: true,
    sound: 'plastic',
    on: { put: (t, api) => api.toast(`${t.name || 'It'} goes in the bin.`) },
  });
  ctx.disc(-3, -4.9, 0.17, 0, 0.42);
}
