// Fab Lab, level 2: laser cutter (the task), bed vacuum, 3D printer, drill press and vice, hot wire, vacuum former, electronics, robot arena, seats. X = tools of fablab_work.js.
import { laser } from './fablab_laser.js';
import { cutter } from './fablab_cut.js';
const PI = Math.PI;

export async function level2(X) {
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
    view,
    hinge,
    slider,
    knob,
    button,
    on,
    ticks,
    chips,
    motor,
    power,
    ready,
    hook,
    guide,
    sound,
    toast,
    say,
    F,
    once,
    wheel,
    pick,
    rnd,
    clamp,
    canvas,
    Build,
    HI,
    stopButton,
  } = X;
  const m4 = new T.Matrix4(),
    c4 = new T.Color();
  /** A hose from a fixed point of the station to a thing; it snaps back when one walks too far. */
  X.hose = (q, a, t, color, r, max, back = 0.05) => {
    const top = V(...q.w(...a)),
      m = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ color, roughness: 0.55 }));
    m.frustumCulled = false;
    m.userData.live = true;
    q.g.add(m);
    let k0 = 1e9;
    ticks.push(() => {
      const e = t.at;
      if (!e || !q.here) return;
      const k = e.x + e.y * 3 + e.z * 7;
      if (Math.abs(k - k0) > 0.004) {
        k0 = k;
        const s = q.g.worldToLocal(top.clone()),
          z = q.g.worldToLocal(V(e.x, e.y + back, e.z)),
          d = s.distanceTo(z),
          sag = Math.max(0.04, 0.5 - d * 0.16),
          low3 = (v) => {
            v.y = Math.max(0.05, v.y - sag);
            return v;
          };
        m.geometry.dispose();
        m.geometry = new T.TubeGeometry(
          new T.CatmullRomCurve3([s, low3(s.clone().lerp(z, 0.3)), low3(s.clone().lerp(z, 0.7)), z]),
          HI ? 30 : 10,
          r,
          HI ? 12 : 5,
        );
      }
      if (t.held && Math.hypot(e.x - top.x, e.z - top.z) > max) {
        t.goHome();
        toast('That is as far as the hose goes.');
      }
    });
  };

  await ctx.breath?.();
  laser(X);
  await ctx.breath?.();
  stopButton(station(U, 36.48, -15.4, -PI / 2), 0, 1.4, 0);

  // ================================================================ machine 6: the bed that wants to be vacuumed
  {
    const q = station(U, L.LX(5), -18.05),
      lid = (view(q, 0, 1.35, [-0.05, 0.8, 0.05]), X.laserLid(q)),
      N = low ? 26 : 64,
      bits = new T.InstancedMesh(new Build().box('#ffffff', 0, -0.5, 0, 1, 1, 1, 0, 0, 0, 0).geo(true), MAT.main, N),
      B = [];
    for (let i = 0; i < N; i++) {
      B.push({
        x: -0.1 + rnd(-0.54, 0.54),
        z: rnd(-0.38, 0.38),
        y: 0.709,
        s: rnd(0.012, 0.03),
        w: rnd(0.012, 0.026),
        r: rnd(0, 6),
        on: true,
      });
      bits.setColorAt(i, c4.set(pick(['#c9a26b', '#a9835a', '#bfe0e6', '#e9e5da', '#2b2622'])));
    }
    const draw = () => {
      B.forEach((b, i) => {
        m4.makeRotationY(b.r)
          .setPosition(b.x, b.y, b.z)
          .scale(V(b.on ? b.s : 1e-5, b.on ? 0.0035 : 1e-5, b.on ? b.w : 1e-5));
        bits.setMatrixAt(i, m4);
      });
      bits.instanceMatrix.needsUpdate = true;
    };
    draw();
    bits.frustumCulled = false;
    q.g.add(bits);
    const v = station(U, 35.55, -16.35, -0.5),
      b = p();
    b.lathe(
      '#c2352b',
      [
        [0.0, 0.07],
        [0.17, 0.07],
        [0.18, 0.1],
        [0.18, 0.36],
        [0.172, 0.37],
      ],
      0,
      0,
      0,
    )
      .lathe(
        '#2b2d2f',
        [
          [0.18, 0.36],
          [0.186, 0.38],
          [0.18, 0.42],
          [0.13, 0.5],
          [0.06, 0.53],
          [0, 0.53],
        ],
        0,
        0,
        0,
      )
      .tube(
        '#2b2d2f',
        [
          [-0.1, 0.49, 0],
          [-0.08, 0.58, 0],
          [0.08, 0.58, 0],
          [0.1, 0.49, 0],
        ],
        0.012,
      )
      .rod('#2b2d2f', 0, 0.26, 0.18, 0.035, 0.05, 'z', 20)
      .rb('#e8b22a', 0, 0.41, 0.155, 0.08, 0.03, 0.03, 0.008, 0, -0.6);
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + 0.78;
      b.rb('#2b2d2f', Math.cos(a) * 0.16, 0.04, Math.sin(a) * 0.16, 0.07, 0.04, 0.05, 0.01).ball(
        '#1b1d1f',
        Math.cos(a) * 0.17,
        0.028,
        Math.sin(a) * 0.17,
        0.028,
      );
    }
    v.add(b.mesh());
    v.solid(0, 0, 0.36, 0.36, 0, 0.5);
    const mo = motor(U, v.w(0, 0.4, 0), { pitch: 3.6, loud: 0.6, off: () => sw.set(0) }),
      sw = button(v.add(p().rb('#2f9e58', 0, 0, 0, 0.05, 0.02, 0.03, 0.006).mesh(), 0.1, 0.475, 0.06, 0, 0.5), {
        axis: '-y',
        toggle: true,
        name: 'Vacuum',
        on: {
          change: (k) => {
            if (k && !power[Y2]) {
              toast('No power up here.');
              return sw.set(0);
            }
            mo.on = !!k;
          },
        },
      });
    const n = p();
    n.bar('#c9ced0', [0, 0.03, -0.02], [0, 0.16, -0.3], 0.014, 14)
      .rb('#2b2d2f', 0, 0, 0, 0.2, 0.035, 0.06, 0.012)
      .box('#d9d2bd', 0, -0.006, 0.02, 0.18, 0.008, 0.006)
      .box('#d9d2bd', 0, -0.006, -0.02, 0.18, 0.008, 0.006)
      .rb('#2b2d2f', 0, 0.14, -0.31, 0.04, 0.05, 0.12, 0.015, 0, 0.45);
    const nz = v.thing(n.mesh(), -0.02, 0.02, 0.36, PI, {
      kind: 'nozzle',
      name: 'Nozzle',
      mass: 0.5,
      stuff: 'plastic',
      stays: true,
      hold: { at: [-0.1, 0, 0.5] },
      on: {
        grab: () => {
          if (!mo.on) toast('Green button on the vacuum first.');
          else if (lid.value < 0.7) toast('Lift the lid of machine 6.');
        },
      },
    });
    X.hose(v, [0, 0.27, 0.2], nz, '#26292b', 0.019, 3.2, 0.1);
    let done = 0,
      t = 0;
    ticks.push((dt) => {
      if (mo.v < 0.5 || !nz.held || lid.value < 0.6) return;
      const a = q.g.worldToLocal(V().copy(nz.at));
      if (Math.abs(a.x + 0.1) > 0.75 || Math.abs(a.z) > 0.65 || a.y > 1.35) return;
      let k = 0;
      for (const b of B) {
        if (!b.on) continue;
        const dx = a.x - b.x,
          dz = a.z - b.z,
          r = Math.hypot(dx, dz);
        if (r > (low ? 0.24 : 0.19)) continue;
        b.x += dx * dt * 9;
        b.z += dz * dt * 9;
        b.y += dt * 0.5;
        b.r += dt * 12;
        k++;
        if (r < 0.05 || b.y > 0.85) {
          b.on = false;
          done++;
          if ((t -= 1) < 0) {
            t = 1;
            sound('click', nz.at, 0.7, 1.5);
          }
        }
      }
      if (k) draw();
      if (done >= N * 0.9 && X.A) {
        done = -999;
        for (const b of B) b.on = false;
        draw();
        X.A.sfx('good');
        X.A.pass(8, false);
        if (once('vac')) {
          X.A.fx({ sanity: 6 });
          toast("Clean honeycomb: 200 tiny squares, one earring, somebody's whole facade.", 4.5);
        } else toast('Already clean. You just like the noise.');
        setTimeout(() => {
          done = 0;
        }, 100);
      }
    });
    X.dirty = () => {
      for (const b of B) {
        b.on = true;
        b.y = 0.709;
        b.x = -0.1 + rnd(-0.54, 0.54);
        b.z = rnd(-0.38, 0.38);
      }
      draw();
      done = 0;
    };
  }

  await ctx.breath?.();
  // ================================================================ 3D printer 2: filament, level, print, scrape
  const spoolGeo = (c) => {
    const b = new Build().surface('plastic'),
      o = { rz: PI / 2, seg: 22 };
    b.lathe(
      c,
      [
        [0.05, -0.024],
        [0.082, -0.024],
        [0.084, -0.012],
        [0.082, 0],
        [0.084, 0.012],
        [0.082, 0.024],
        [0.05, 0.024],
      ],
      0,
      0.094,
      0,
      o,
    );
    for (const s of [-1, 1])
      b.lathe(
        '#d5dcdf',
        [
          [0.028, s * 0.026 - 0.002],
          [0.094, s * 0.026 - 0.002],
          [0.094, s * 0.026 + 0.002],
          [0.028, s * 0.026 + 0.002],
          [0.028, s * 0.026 - 0.002],
        ],
        0,
        0.094,
        0,
        o,
      );
    b.lathe(
      '#d5dcdf',
      [
        [0.028, -0.026],
        [0.028, 0.026],
      ],
      0,
      0.094,
      0,
      { ...o, inside: true },
    );
    return b.mesh(MAT.main);
  };
  const spool = (q, a, y, b, ry, c, n, o = {}) =>
    q.thing(spoolGeo(c), a, y, b, ry, {
      kind: 'spool',
      name: n,
      mass: 0.9,
      stuff: 'plastic',
      tint: c,
      size: [0.056, 0.188, 0.188],
      roll: 0.02,
      ...o,
    });
  {
    const [hx, hy, hz] = L.hero,
      q = station(U, hx, hz);
    {
      const a = q.w(0, 0, 0.9);
      ctx.placeName?.('print3d', '3D printer you can use');
      ctx.place('print3d', a[0], Y2, a[2], 0);
    }
    const y0 = hy,
      NL = low ? 18 : 34,
      HH = 0.115;
    q.solid(0, 0, 0.4, 0.36, y0, y0 + 0.08);
    q.add(L.printerBare());
    view(q, 0, 1.2, [0, y0 + 0.1, 0.05], { eye: 1.5 });
    const seg = low ? 8 : 24,
      circle = (x, z, rx, rz) =>
        Array.from({ length: seg }, (_, i) => [x + Math.cos((i / seg) * 2 * PI) * rx, z + Math.sin((i / seg) * 2 * PI) * rz]),
      CAT = [
        [0, 0.03, -0.012, 0.031, 0.034, 0.04],
        [0, 0.048, 0.018, 0.024, 0.038, 0.02],
        [0, 0.09, 0.026, 0.024, 0.02, 0.021],
        [0.014, 0.108, 0.024, 0.007, 0.011, 0.005],
        [-0.014, 0.108, 0.024, 0.007, 0.011, 0.005],
        [0.014, 0.004, 0.036, 0.009, 0.007, 0.012],
        [-0.014, 0.004, 0.036, 0.009, 0.007, 0.012],
        [0.02, 0.012, -0.05, 0.009, 0.012, 0.014],
        [0.036, 0.03, -0.055, 0.007, 0.02, 0.008],
        [0.04, 0.056, -0.048, 0.006, 0.018, 0.007],
      ];
    const MODELS = [
      [
        'Stair core',
        (b, y, h, t, c) => {
          for (const [x, z, w, d] of [
            [-0.045, 0, 0.007, 0.08],
            [0.045, 0, 0.007, 0.08],
            [0, -0.0365, 0.097, 0.007],
            [-0.03, 0.0365, 0.03, 0.007],
            [0.012, 0, 0.005, 0.045],
          ])
            b.box(c, x, y, z, w, h, d, 0, 0, 0, 0);
          const k = (t * 26) % 26,
            s = Math.floor(k) % 13;
          b.box(c, s < 7 ? -0.026 : 0.03, y, -0.028 + (s % 7) * 0.0085, 0.032, h, 0.012, 0, 0, 0, 0);
        },
      ],
      [
        'Twisted tower',
        (b, y, h, t, c) =>
          b.prism(
            c,
            Array.from({ length: seg * 2 }, (_, i) => {
              const a = (i / (seg * 2)) * 2 * PI,
                r = (0.034 + 0.006 * Math.cos(a * 5)) * (1 - 0.35 * t),
                k = a + t * 2.2;
              return [Math.cos(k) * r, Math.sin(k) * r];
            }),
            0,
            y,
            0,
            h,
            { bevel: 0.0006 },
          ),
      ],
      [
        'Cat',
        (b, y, h, t, c) => {
          for (const [x, cy, z, rx, ry, rz] of CAT) {
            const u = (y + h / 2 - cy) / ry;
            if (Math.abs(u) < 1) {
              const k = Math.sqrt(1 - u * u);
              b.prism(c, circle(x, z, rx * k, rz * k), 0, y, 0, h, { bevel: 0.0005 });
            }
          }
        },
      ],
    ];
    const make = (i, c) => {
      const b = new Build().surface('plastic'),
        cuts = [0];
      const h = HH / NL;
      for (let k = 0; k < NL; k++) {
        const s = new T.Color(c);
        if (k % 2) s.multiplyScalar(0.93);
        MODELS[i][1](b, k * h, h, k / NL, '#' + s.getHexString());
        cuts.push(b.in);
      }
      const m = b.mesh(MAT.main);
      m.userData.cuts = cuts;
      return m;
    };
    const bed = new T.Group();
    q.add(bed, 0, y0, 0);
    {
      const b = p();
      b.rb('#4a4f52', 0, 0.1, 0.01, 0.25, 0.008, 0.25, 0.003)
        .rb('#33507e', 0, 0.108, 0.01, 0.236, 0.004, 0.236, 0.0015)
        .box('#dfe4e6', 0, 0.112, 0.118, 0.05, 0.0006, 0.012);
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          b.lathe(
            '#e8b22a',
            [
              [0.004, 0.084],
              [0.013, 0.085],
              [0.013, 0.095],
              [0.004, 0.096],
            ],
            x * 0.105,
            0,
            0.01 + z * 0.105,
          ).cyl('#c9ced0', x * 0.105, 0.09, 0.01 + z * 0.105, 0.003, 0.012);
      bed.add(b.mesh());
    }
    const gan = new T.Group();
    q.add(gan, 0, y0, 0);
    {
      const b = p();
      b.bar('#c9ced0', [-0.17, 0.0, -0.03], [0.17, 0.0, -0.03], 0.004, 10)
        .bar('#c9ced0', [-0.17, 0.045, -0.03], [0.17, 0.045, -0.03], 0.004, 10)
        .box('#1b1d1f', 0, 0.02, -0.03, 0.33, 0.006, 0.0015);
      for (const a of [-1, 1]) b.rb('#e0762c', a * 0.165, -0.012, -0.03, 0.036, 0.07, 0.034, 0.005);
      gan.add(b.mesh());
    }
    const head = new T.Group();
    gan.add(head);
    {
      const b = p();
      b.rb('#23272a', 0, -0.012, 0, 0.052, 0.062, 0.05, 0.006)
        .rod('#3a4042', 0, 0.02, 0.028, 0.021, 0.008, 'z', 26)
        .rod('#8f9699', 0, 0.02, 0.0325, 0.007, 0.004, 'z', 12)
        .rb('#e0762c', 0, 0.05, -0.004, 0.046, 0.026, 0.04, 0.005)
        .lathe(
          '#d8a24a',
          [
            [0.0012, -0.036],
            [0.006, -0.029],
            [0.006, -0.022],
            [0.009, -0.022],
            [0.009, -0.012],
            [0, -0.012],
          ],
          0,
          0,
          0,
        );
      head.add(b.mesh());
    }
    const pasta = L.pastaGeo(),
      noodle = new T.Mesh(pasta, new T.MeshStandardMaterial({ color: '#f4f4ee', roughness: 0.5 }));
    noodle.visible = false;
    bed.add(noodle);
    noodle.position.set(0, 0.113, 0.01);
    const nMax = pasta.index.count;
    // state
    let model = 0,
      color = '#f0f0ec',
      loaded = null,
      gap = 0.7,
      st = 'empty',
      prog = 0,
      fail = 1,
      obj = null,
      pry = 0,
      lay = -1;
    const scr = canvas(320, 100, () => 0),
      g = scr.image.getContext('2d'),
      show = () => {
        g.setTransform(scr.image.width / 320, 0, 0, scr.image.height / 100, 0, 0);
        g.fillStyle = '#1d2f8a';
        g.fillRect(0, 0, 320, 100);
        g.fillStyle = '#fff';
        g.font = '800 30px Archivo, Arial';
        g.textBaseline = 'middle';
        g.fillText(MODELS[model][0], 12, 26);
        g.font = '600 22px Archivo, Arial';
        g.fillStyle = '#cfe0ff';
        const e = Math.abs(gap - 0.42);
        g.fillText(
          st === 'print'
            ? `Layer ${Math.max(1, Math.round(prog * NL))} of ${NL}`
            : st === 'done'
              ? 'Done. Scrape it off'
              : st === 'noodles'
                ? 'Printing. (Is it?)'
                : !loaded
                  ? 'No filament'
                  : `Nozzle gap ${(gap * 0.24).toFixed(2)} mm`,
          12,
          58,
        );
        if (st === 'empty' && loaded) {
          g.fillStyle = e < 0.1 ? '#7fe0a8' : '#ffb27a';
          g.fillText(
            e < 0.1 ? 'Level. Press the green button' : gap > 0.42 ? 'Too far: it prints in the air' : 'Too close: it scratches',
            12,
            84,
          );
        } else if (st === 'print') {
          g.strokeStyle = '#fff';
          g.strokeRect(12, 76, 290, 12);
          g.fillRect(12, 76, 290 * prog, 12);
        }
        scr.needsUpdate = true;
      };
    const sm = new T.Mesh(new T.PlaneGeometry(0.34, 0.106), new T.MeshBasicMaterial({ map: scr, toneMapped: false }));
    q.add(sm, 0.02, y0 - 0.075, 0.325);
    q.add(
      p()
        .rb('#17191b', 0.02, y0 - 0.133, 0.312, 0.36, 0.118, 0.018, 0.005)
        .mesh(),
    );
    const setObj = (m) => {
      if (obj) {
        pull.remove();
        bed.remove(obj);
      }
      obj = m;
      if (!m) return;
      bed.add(m);
      m.position.set(0, 0.112, 0.01);
      pull = button(m, {
        travel: 0,
        axis: '-y',
        sound: false,
        name: '',
        verb: () => (ctx.hands.held?.kind === 'scraper' ? 'scrape' : 'pull'),
        when: () => st === 'done',
        on: {
          press: () => {
            if (ctx.hands.held?.kind === 'scraper') return scrape(0.36);
            sound('creak', q.w(0, y0 + 0.15, 0), 0.6, 1.6);
            toast('Stuck to the bed like a thesis topic. Scraper, on the left.');
            guide(q.w(-0.27, y0 + 0.06, 0.1));
          },
        },
      });
    };
    let pull = { remove() {} };
    const reveal = (n) => {
      if (!obj) return;
      const c = obj.userData.cuts;
      obj.geometry.setDrawRange(0, c[clamp(Math.round(n), 0, NL)]);
    };
    const scrape = (k) => {
      if (st !== 'done' || !obj) return;
      pry += k;
      sound('scrape', q.w(0, y0 + 0.13, 0), 0.9, 1.4);
      chips(q.w(0, y0 + 0.115, 0.03), color, 2, { s: 0.003, v: [0, 0.5, 0.2], floor: y0 - 0.2 });
      if (pry < 1) return;
      const kind = MODELS[model0][0],
        m = make(model0, color);
      setObj(null);
      st = 'empty';
      pry = 0;
      show();
      sound('clack', q.w(0, y0 + 0.13, 0), 1, 1.3);
      const t = q.thing(m, 0, y0 + 0.13, 0.03, 0, { kind: 'print', name: kind, mass: 0.12, stuff: 'plastic', shape: 'box' });
      setTimeout(() => t.throw?.([0, 1.6, 0.35]), 60);
      if (X.A) {
        X.A.sfx('good');
        if (once('printok')) {
          X.A.fx({ sanity: 8 });
          const B = X.A.S.best;
          if (model0 === 0 && B.model > 0) {
            B.model = Math.min(1, B.model + 0.03);
            X.A.save();
          }
          toast(
            model0 === 0
              ? 'Pop. A stair core, and all the steps are there. You look around for someone to tell.'
              : 'Pop. You made a thing out of nothing and a file.',
            4.5,
          );
        }
      }
    };
    let model0 = 0;
    // things to do, from left to right
    const ctl = (m, x, o) => o.call(null, q.add(m, x, y0 + 0.048, 0.188));
    ctl(p().rod('#e8b22a', 0, 0, 0.008, 0.024, 0.016, 'z', -24).box('#7a5a10', 0, 0.012, 0.0165, 0.003, 0.012, 0.001).mesh(), -0.15, (m) =>
      knob(m, {
        axis: 'z',
        turn: 9,
        value: 0.7,
        friction: 9,
        name: 'Bed level',
        on: {
          change: (v) => {
            gap = v;
            bed.position.y = y0 - v * 0.006 + 0.0025;
            if (v < 0.25 && Math.random() < 0.2) sound('squeak', q.w(0, y0 + 0.1, 0), 0.5, 1.8);
            show();
          },
        },
      }),
    );
    ctl(p().rod('#c9ced0', 0, 0, 0.008, 0.019, 0.016, 'z', 26).box('#22282b', 0, 0.009, 0.0165, 0.003, 0.01, 0.001).mesh(), 0.14, (m) =>
      knob(m, {
        axis: 'z',
        min: 0,
        max: 2,
        steps: 2,
        turn: 3,
        name: 'File',
        on: {
          change: (v) => {
            if (st === 'print') return;
            model = v;
            show();
          },
        },
      }),
    );
    ctl(p().rod('#2f9e58', 0, 0, 0.007, 0.017, 0.014, 'z', 24).mesh(), 0.185, (m) =>
      button(m, {
        axis: '-z',
        name: 'Print',
        verb: () => (st === 'print' || st === 'noodles' ? 'stop' : 'print'),
        on: {
          press: () => {
            if (st === 'print' || st === 'noodles') {
              st = noodle.visible ? 'mess' : 'done';
              fail = 1;
              show();
              toast('Stopped. It keeps the shape of the moment you gave up.');
              return;
            }
            if (!power[Y2]) return toast('No power up here.');
            if (st === 'done') return toast('The last print is still on the bed.');
            if (st === 'mess') return toast('First the noodles. Pull them off.');
            if (!loaded) {
              X.A.sfx('bad');
              toast('No filament. Take a roll and hang it on the right side.');
              return guide(q.w(0.255, y0 + 0.34, -0.1));
            }
            const e = Math.abs(gap - 0.42);
            fail = gap > 0.55 ? 0.3 + Math.random() * 0.2 : e > 0.13 ? 0.6 : Math.random() < 0.08 ? 0.7 : 9;
            model0 = model;
            color = loaded.o.tint;
            setObj(make(model, color));
            reveal(0);
            pry = 0;
            st = 'print';
            prog = 0;
            lay = -1;
            show();
            toast(
              pick(['It starts. Do not breathe on it.', 'Heating. Then five hours, or twenty seconds.', 'Do not say it is going well.']),
            );
          },
        },
      }),
    );
    const sl = q.slot(0.255, y0 + 0.146, -0.1, {
      r: 0.16,
      accepts: 'spool',
      yaw: q.yaw,
      name: 'Spool holder',
      on: {
        put: (t) => {
          loaded = t;
          sound('click', q.w(0.25, y0 + 0.2, -0.1), 0.8);
          if (st === 'empty') toast('Filament in. Now turn the yellow wheel till it says level.');
          show();
        },
        take: () => {
          loaded = null;
          if (st === 'print') fail = Math.min(fail, prog + 0.05);
          show();
        },
      },
    });
    const s0 = spool(q, 0.255, y0 + 0.146, -0.1, 0, '#f0f0ec', 'White filament', { slot: sl });
    loaded = s0;
    spool(q, -0.18, 0.18, 0.02, 0.4, '#e8762c', 'Orange filament');
    spool(q, 0.1, 0.18, 0.0, 0, '#5a4ba6', 'Purple filament');
    const sc = p();
    sc.rb('#c2352b', 0, 0, 0.09, 0.026, 0.018, 0.12, 0.007)
      .bar('#c9ced0', [0, 0.009, 0.03], [0, 0.009, 0], 0.005, 8)
      .prism(
        '#d3d8da',
        [
          [-0.016, 0.0],
          [0.016, 0.0],
          [0.036, -0.07],
          [-0.036, -0.07],
        ],
        0,
        0.007,
        0,
        0.0018,
        { bevel: 0.0004 },
      );
    const scp = q.thing(sc.mesh(), -0.285, y0 + 0.03, 0.12, 0, {
        kind: 'scraper',
        name: 'Scraper',
        mass: 0.12,
        stuff: 'metal',
        stays: true,
        useText: 'Scrape',
        use: () => {
          if (!q.here) return toast('Scraping the air. It does not mind.');
          if (st !== 'done') return toast('Nothing on the bed to scrape.');
          scrape(0.36);
        },
      }),
      was = V();
    q.solid(-0.285, 0.1, 0.12, 0.26, y0, y0 + 0.03);
    let nt = null;
    const strands = () => {
      nt = button(noodle, {
        travel: 0,
        axis: '-y',
        sound: false,
        name: '',
        verb: 'pull off',
        when: () => st === 'noodles' || st === 'mess',
        on: {
          press: () => {
            st = 'empty';
            fail = 1;
            noodle.visible = false;
            setObj(null);
            nt.remove();
            q.g.updateMatrixWorld(true);
            const m = new T.Mesh(pasta.clone(), noodle.material);
            m.geometry.setDrawRange(0, nMax);
            q.thing(m, 0, y0 + 0.16, 0.12, 0, {
              kind: 'pasta',
              name: 'Cloud study',
              mass: 0.05,
              stuff: 'plastic',
              shape: 'ball',
              bounce: 0.3,
              awake: true,
            });
            show();
            if (once('pasta')) {
              X.A.fx({ sanity: 6 });
              toast('Five hours of noodles. You name it "Porosity" and it is honestly good.', 4.5);
            } else toast('More noodles. The bed level, perhaps?');
            bed.add(noodle);
            noodle.position.set(0, 0.113, 0.01);
          },
        },
      });
    };
    ticks.push((dt) => {
      const live = (st === 'print' || st === 'noodles') && power[Y2];
      if (live) {
        if (st === 'print') {
          prog += dt / (low ? 17 : 22);
          if (prog >= 1) {
            prog = 1;
            st = 'done';
            reveal(NL);
            X.A?.sfx('good');
            toast('Finished. Take the scraper, left of the printer.');
            guide(q.w(-0.27, y0 + 0.06, 0.1));
            show();
          } else if (prog > fail) {
            st = 'noodles';
            noodle.visible = true;
            pasta.setDrawRange(0, 0);
            lay = 0;
            strands();
            X.A?.sfx('bad');
            show();
          }
        } else {
          lay = Math.min(1, lay + dt / 9);
          pasta.setDrawRange(0, Math.floor((nMax * lay) / 3) * 3);
        }
        const n = Math.floor(prog * NL);
        if (st === 'print' && n !== lay) {
          lay = n;
          reveal(n);
          show();
        }
        const t = X.clock * 5;
        head.position.x = Math.sin(t * 1.3) * 0.035;
        bed.position.z = Math.sin(t * 0.83) * 0.03;
        if (q.here && Math.random() < dt * 9) sound('roll', q.w(0, y0 + 0.2, 0), 0.25, 3 + Math.sin(t) * 1.4);
      } else {
        head.position.x += (0.12 - head.position.x) * Math.min(1, dt * 2);
        bed.position.z += (0.02 - bed.position.z) * Math.min(1, dt * 2);
      }
      const gy = 0.152 + Math.max(0.01, prog * HH) + (live ? 0 : 0.05);
      gan.position.y += (y0 + Math.min(0.4, gy) - gan.position.y) * Math.min(1, dt * 3);
      if (st === 'done' && scp.held === 'drag') {
        const a = scp.at,
          b = q.w(0, y0 + 0.13, 0),
          d = Math.hypot(a.x - b[0], a.z - b[2]);
        if (d < 0.24 && Math.abs(a.y - b[1]) < 0.22) {
          const k = was.distanceTo(a);
          if (k < 0.2 && k > 0.002) scrape(k * 1.6);
        }
        was.copy(a);
      }
    });
    X.newPrint = (r) => {
      prog = 1;
      if (r === 'pasta') {
        st = 'mess';
        noodle.visible = true;
        pasta.setDrawRange(0, nMax);
        setObj(null);
        strands();
      } else {
        model0 = 0;
        color = '#f0f0ec';
        setObj(make(0, color));
        reveal(NL);
        st = 'done';
      }
      show();
    };
    show();
  }

  // ================================================================ filament dryer: the warmest thing in the building
  {
    const q = station(U, 37.4, -14, PI / 2),
      glow = new T.Mesh(new T.PlaneGeometry(0.44, 0.15), new T.MeshBasicMaterial({ color: '#ff9a3c', toneMapped: false }));
    q.add(glow, -0.3, 1.0, 0.2115);
    const dr = p();
    dr.glass(0, 0.0, 0, 0.5, 0.2, 0.008)
      .box('#c9ced0', 0, 0.0, 0.004, 0.5, 0.012, 0.012)
      .box('#c9ced0', 0, 0.19, 0.004, 0.5, 0.012, 0.012)
      .rb('#2b2d2f', 0, 0.17, 0.02, 0.2, 0.018, 0.02, 0.006);
    hinge(q.add(dr.mesh(), -0.3, 0.9, 0.22), {
      axis: 'x',
      max: 1.5,
      mass: 0.6,
      name: 'Dryer',
      stuff: 'plastic',
      on: {
        open: () => {
          if (once('warm')) {
            X.A.fx({ sanity: 6, energy: 3 });
            X.A.pass(5, false);
            X.A.sfx('purr');
            toast('The aircon is set to 21, the dryer to 45. You stand here like a cat.', 4.5);
          }
        },
      },
    });
    const kn = p();
    kn.rod('#e6e8e8', 0, 0, 0.008, 0.024, 0.016, 'z', 26).box('#c2352b', 0, 0.012, 0.0165, 0.004, 0.012, 0.001);
    knob(q.add(kn.mesh(), -0.08, 1.15, 0.212), {
      axis: 'z',
      value: 0.45,
      turn: 4.4,
      name: 'Heat',
      on: { change: (v) => glow.material.color.setHSL(0.08 - v * 0.05, 1, 0.12 + v * 0.55) },
    });
    glow.material.color.setHSL(0.06, 1, 0.37);
    [
      ['#e8762c', 'Orange'],
      ['#3f8f5b', 'Green'],
      ['#2f6db4', 'Blue'],
      ['#c2352b', 'Red'],
    ].forEach(([c, n], i) => spool(q, 0.22 + (i % 2) * 0.2, 0.862, -0.16 + (i >> 1) * 0.24, 0.2 * i, c, n + ' filament'));
  }

  await ctx.breath?.();
  // ================================================================ station 6: drill press and vice
  {
    const q = station(U, 26.9, -6.3, PI / 2),
      dx = -0.7,
      cx = dx,
      cz = 0,
      TOP = 1.23,
      vw = view(q, -0.62, 1.05, [-0.62, 1.32, 0], { r: 0.5, eye: 1.58 }),
      vw2 = view(q, 0.5, 1.05, [0.45, 1.0, 0.1], { r: 0.5 }),
      qg = new T.Group();
    q.add(qg, cx, 0, cz);
    q.solid(dx, 0.0, 0.3, 0.28, 1.2, TOP);
    q.solid(dx, -0.17, 0.2, 0.2, 0.89, 1.85);
    const b = p();
    b.cyl('#d3d8da', 0, 1.4, 0, 0.027, 0.12, 0.027, 20);
    qg.add(b.mesh());
    const rot = new T.Group();
    qg.add(rot);
    {
      const c = p();
      c.lathe(
        '#4b5154',
        [
          [0.012, 1.325],
          [0.024, 1.345],
          [0.028, 1.36],
          [0.028, 1.4],
          [0.02, 1.41],
          [0, 1.41],
        ],
        0,
        0,
        0,
      )
        .tube(
          '#c9ced0',
          Array.from({ length: HI ? 30 : 8 }, (_, i) => {
            const t = i / (HI ? 29 : 7);
            return [Math.cos(t * 16) * 0.0016, 1.285 + t * 0.05, Math.sin(t * 16) * 0.0016];
          }),
          0.0032,
          { seg: 8 },
        )
        .bar('#c9ced0', [0, 1.287, 0], [0, 1.279, 0], 0.0045, 10, 0.0005);
      for (let i = 0; i < 3; i++) c.cyl('#1b1d1f', Math.cos(i * 2.094) * 0.028, 1.37, Math.sin(i * 2.094) * 0.028, 0.005, 0.014);
      rot.add(c.mesh());
    }
    const mo = motor(U, q.w(cx, 1.4, cz), { pitch: 2, speed: 34, work: 'scrape', workPitch: 2.4, off: () => sw.set(0) }),
      sw = button(q.add(p().rb('#2f9e58', 0, 0, 0, 0.028, 0.044, 0.014, 0.004).mesh(), dx - 0.062, 1.543, 0.107), {
        axis: '-z',
        toggle: true,
        name: 'Power',
        on: {
          change: (v) => {
            if (!v) {
              mo.on = false;
              return;
            }
            if (!power[Y2]) {
              toast('No power up here.');
              return sw.set(0);
            }
            if (!ready('Farhan')) return sw.set(0);
            mo.on = true;
            if (once('drillhint')) toast('Block under the bit, clamp down, then pull the lever.');
          },
        },
      });
    button(q.add(p().rb(COL.red, 0, 0, 0, 0.028, 0.044, 0.018, 0.005).mesh(), dx - 0.026, 1.543, 0.109), {
      axis: '-z',
      name: 'Off',
      on: { press: () => sw.set(0) },
    });
    const lv = p();
    lv.rod('#8f9699', 0, 0, 0, 0.032, 0.05, 'x', 24);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.4,
        e = [0.05, Math.cos(a) * 0.17, Math.sin(a) * 0.17];
      lv.bar('#d3d8da', [0.018, 0, 0], e, 0.0075, 12).ball('#1b1d1f', ...e, 0.019);
    }
    let depth = 0;
    const lever = knob(q.add(lv.mesh(), dx + 0.125, 1.585, -0.04), {
      axis: 'x',
      turn: 2.4,
      friction: 3,
      closer: 1.6,
      mass: 1,
      name: 'Lever',
      verb: 'pull down',
      on: {
        change: (v) => {
          depth = v * 0.085;
        },
      },
    });
    // toe clamp on the drill table
    const cl = p();
    cl.rb('#c2352b', 0, 0, -0.03, 0.022, 0.014, 0.12, 0.004)
      .cyl('#c9ced0', 0, -0.03, -0.075, 0.005, 0.07)
      .rb('#2b2d2f', 0, 0.036, -0.075, 0.05, 0.014, 0.014, 0.004);
    const cm = q.add(cl.mesh(), dx + 0.09, TOP + 0.075, 0.03);
    let grip = 0;
    const clamp1 = button(cm, {
      toggle: true,
      axis: '-y',
      travel: 0.0,
      name: 'Clamp',
      verb: () => (clamp1.value ? 'loosen' : 'clamp'),
      sound: 'clack',
      on: {},
    });
    const shapeOf = (w, d, holes) => {
      const s = new T.Shape();
      s.moveTo(-w / 2, -d / 2);
      s.lineTo(w / 2, -d / 2);
      s.lineTo(w / 2, d / 2);
      s.lineTo(-w / 2, d / 2);
      for (const [x, z] of holes) {
        const h = new T.Path();
        h.absarc(x, -z, 0.006, 0, 2 * PI, true);
        s.holes.push(h);
      }
      const g = new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: HI ? 14 : 6 });
      g.rotateX(-PI / 2);
      return new Build().surface('timber').add(g, '#c99f63').geo(true);
    };
    const plank = (a, y, z, ry) => {
      const holes = [],
        m = new T.Mesh(shapeOf(0.17, 0.1, holes), MAT.main);
      m.castShadow = HI;
      const t = q.thing(m, a, y, z, ry, { kind: 'wood', name: 'Block', mass: 0.3, stuff: 'wood' });
      t.holes = holes;
      return t;
    };
    const planks = [plank(dx, TOP + 0.001, 0.01, 0.1), plank(-0.35, 0.891, 0.3, 0.5), plank(-0.3, 0.922, 0.28, 0.2)];
    let hole = null,
      spin = 0,
      n = 0;
    const under = () => {
      let r = null;
      const [wx, , wz] = q.w(cx, 0, cz);
      ctx.hands?.near?.(wx, wz, 0.4, (t) => {
        if (t.type !== 'thing' || t.held || t.gone || !t.body) return;
        const B = t.body,
          top = B.p.y + B.up;
        if (Math.abs(B.p.y - B.up - (Y2 + TOP)) > 0.03) return;
        const l = B.local(V(wx, B.p.y, wz), V());
        if (Math.abs(l.x) < B.h.x && Math.abs(l.z) < B.h.z && (!r || top > r.top)) r = { t, top: top - Y2, l };
      });
      return r;
    };
    ticks.push((dt) => {
      rot.rotation.y = -mo.a;
      const on1 = clamp1.value ? 1 : 0;
      grip += (on1 - grip) * Math.min(1, dt * 14);
      const u = q.here ? under() : null;
      cm.position.y = TOP + 0.075 - grip * (0.075 - (u ? clamp(u.top - TOP, 0, 0.07) : 0));
      let y = 1.279 - depth;
      if (u && y < u.top && !hole) {
        if (mo.v < 0.4) {
          y = u.top;
        } else {
          sound('scrape', q.w(cx, u.top, cz), 0.8, 2.2);
          if (!on1 || /foam|cup|goggles/.test(u.t.kind)) {
            spin += dt;
            u.t.wake();
            u.t.body.w.y = -22;
            if (spin > 0.35) {
              spin = 0;
              mo.stop();
              X.A?.sfx('bad');
              u.t.throw([rnd(-1, 1), 1.4, rnd(-1, 1)]);
              say('Farhan', 'Round and round it goes. *sigh* The clamp. It is red so that you see it.', 'facepalm', 3.4);
            }
          } else hole = { t: u.t, x: u.l.x, z: u.l.z, top: u.top, th: u.t.body.up * 2 };
        }
      }
      if (hole && (y > hole.top + 0.004 || hole.t.held)) {
        if (hole.deep) {
          const t = hole.t;
          if (t.holes) {
            if (hole.deep > 0.8 && !t.holes.some(([a, b]) => Math.hypot(a - hole.x, b - hole.z) < 0.013) && t.holes.length < 24) {
              t.holes.push([hole.x, hole.z]);
              t.node.geometry = shapeOf(0.17, 0.1, t.holes);
              n++;
              if (n === 1 && once('hole')) {
                X.A?.fx({ sanity: 3 });
                toast('Straight through. You look at the bench through it.');
              }
              if (t.holes.length === 9) toast('Nine holes. It is a facade now.');
            }
          } else {
            const m = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.001, 18), new T.MeshBasicMaterial({ color: '#1c120a' }));
            m.position.set(
              hole.x,
              t.node.worldToLocal(
                V(0, Y2 + hole.top, 0)
                  .setX(t.at.x)
                  .setZ(t.at.z),
              ).y + 0.0004,
              hole.z,
            );
            t.node.add(m);
          }
        }
        hole = null;
      }
      if (hole) {
        mo.load = 0.8;
        const d = clamp((hole.top - y) / hole.th, 0, 1.2);
        if (d > (hole.deep ?? 0)) {
          hole.deep = d;
          chips(q.w(cx, hole.top + 0.006, cz), ['#e2c896', '#c99f63'], 2, { s: 0.005, l: 2, v: [0, 0.5, 0], floor: Y2 + 0.9 });
        }
      }
      if (!hole && !u) spin = 0;
      qg.position.y = y - 1.279;
    });
    void planks;
    void lever;
    void vw;
    void vw2;
    // vice
    const vx = 0.5,
      vz = 0.05,
      jaw = new T.Group();
    q.add(jaw, vx, 0, vz);
    {
      const c = '#34468f',
        j = p();
      j.rb(c, 0, 0.99, 0.03, 0.155, 0.075, 0.045, 0.012)
        .box('#a9afb2', 0, 1.03, 0.0055, 0.15, 0.038, 0.005)
        .rb(c, 0, 0.955, 0.08, 0.075, 0.05, 0.14, 0.012)
        .rod('#d3d8da', 0, 0.98, 0.17, 0.013, 0.1, 'z', 16)
        .rod('#c9ced0', 0, 0.965, -0.05, 0.012, 0.16, 'z', 14);
      jaw.add(j.mesh());
    }
    const hd = p();
    hd.rod('#d3d8da', 0, 0, 0, 0.018, 0.03, 'z', 18)
      .rod('#d3d8da', 0, 0, 0, 0.0075, 0.24, 'x', 12)
      .ball('#d3d8da', -0.12, 0, 0, 0.013)
      .ball('#d3d8da', 0.12, 0, 0, 0.013);
    const hm = jaw.add(hd.mesh()) && jaw.children.at(-1);
    hm.position.set(0, 0.98, 0.215);
    let held = null,
      G0 = 0.12,
      squeal = 0;
    const gapOf = (v) => 0.004 + (1 - v) * G0,
      hold = q.slot(vx, 1.0, vz + 0.05, {
        r: 0.13,
        yaw: q.yaw,
        accepts: (t) => t.body && t.body.h.z * 2 < 0.115 && t.body.h.x * 2 < 0.4 && t.kind !== 'sheet',
        name: 'Between the jaws',
        on: {
          put: (t) => {
            held = t;
            t.home0 = t.node.scale.z;
            toast('Now turn the handle.', 2);
          },
          take: () => {
            held = null;
          },
        },
      });
    const vh = knob(hm, {
      axis: 'z',
      turn: 19,
      value: 0.1,
      friction: 9,
      name: 'Handle',
      on: {
        change: (v) => {
          let g = gapOf(v);
          const [, , zw] = [0, 0, 0];
          void zw;
          if (held && !held.gone) {
            const w = held.body.h.z * 2;
            held.o.off = g < w + 0.004;
            if (g < w) {
              if (/papercup|foam|print|pasta|papers|shell|cup/.test(held.kind)) {
                const k = clamp(g / w, 0.12, 1);
                held.node.scale.z *= k;
                held.body.h.z *= k;
                held.off.z *= k;
                if (squeal++ % 6 === 0) sound('creak', q.w(vx, 1, vz), 0.7, 1.5);
                if (g < 0.03 && !held.flat) {
                  held.flat = true;
                  toast(`${held.name || 'It'} is a section drawing now.`);
                }
              } else {
                g = w;
                vh.set(1 - (w - 0.0041) / G0, true);
                if (squeal++ > 25) {
                  squeal = 0;
                  sound('creak', q.w(vx, 1, vz), 0.9);
                  toast('Tight. It is not going anywhere. Neither is the vice.');
                }
              }
            }
            const inv = V(...q.w(vx, 1, vz + 0.006 + g / 2));
            held.body.p.x = inv.x;
            held.body.p.z = inv.z;
            held.node.position.copy(held.off).applyQuaternion(held.body.q).negate().add(held.body.p);
            held.node.updateMatrixWorld(true);
          }
          jaw.position.z = vz + g;
        },
      },
    });
    jaw.position.z = vz + gapOf(0.1);
    hook(q, 0.96, 0.905, -0.34);
  }

  await ctx.breath?.();
  // ================================================================ hot wire: foam that is really cut
  cutter(X, station(U, 35.1, -7.6, PI));

  // ================================================================ vacuum former: anything small becomes a mould
  {
    const q = station(U, 40.5, -7.6, PI);
    view(q, 0.05, 1.05, [0.08, 1.0, 0.05], { r: 0.8 });
    const x0 = -0.15,
      FY = 1.14,
      w = 0.34,
      d = 0.26,
      NX = low ? 22 : 46,
      NZ = low ? 17 : 36;
    const b = p();
    for (const [a, c, m, n] of [
      [0, 0.17, 0.46, 0.04],
      [0, -0.17, 0.46, 0.04],
      [-0.21, 0, 0.04, 0.3],
      [0.21, 0, 0.04, 0.3],
    ])
      b.rb('#e4e7e4', x0 + a, 0.87, c, m, FY - 0.88, n, 0.008);
    b.rb('#3a4042', x0, 0.86, 0, 0.5, 0.03, 0.42, 0.01)
      .pic('vac', x0, 1.06, 0.1905, 0.2, 0.07)
      .box('#51489a', x0, 0.93, 0.1905, 0.4, 0.05, 0.002);
    for (const a of [-0.255, 0.255]) b.rod('#c9ced0', x0 + a, FY + 0.05, -0.12, 0.009, 0.62, 'z', 14);
    b.rb('#e4e7e4', 0.22, 0.86, 0, 0.18, 0.2, 0.3, 0.02).tube(
      '#26292b',
      [
        [0.22, 0.92, -0.15],
        [0.24, 0.9, -0.28],
        [0.1, 0.9, -0.3],
        [0, 0.92, -0.19],
      ],
      0.016,
    );
    q.add(b.mesh());
    q.solid(x0, 0.17, 0.46, 0.04, 0.86, FY - 0.02);
    q.solid(x0, -0.17, 0.46, 0.04, 0.86, FY - 0.02);
    q.solid(x0 - 0.21, 0, 0.04, 0.34, 0.86, FY - 0.02);
    q.solid(x0 + 0.21, 0, 0.04, 0.34, 0.86, FY - 0.02);
    q.solid(0.22, 0, 0.18, 0.3, 0.86, 1.06);
    q.solid(x0, 0, 0.4, 0.3, 0.86, 0.94);
    const pl = p();
    pl.rb('#6d7376', 0, 0, 0, w - 0.005, 0.014, d - 0.005, 0.004);
    if (HI)
      for (let i = 0; i < 11; i++)
        for (let k = 0; k < 8; k++) pl.cyl('#1b1d1f', -0.15 + i * 0.03, 0.0138, -0.105 + k * 0.03, 0.0018, 0.0006, 0.0018, 6);
    const plate = q.add(pl.mesh(), x0, 0.945, 0);
    let up = 0,
      heat = 0,
      formed = 0,
      ruined = false,
      target = null,
      wait = 0,
      mould = null,
      off = false;
    const cols = ['#f4f6f6', '#ffd24a', '#ff8a5c', '#7fd0c4', '#c6b6f0'];
    let ci = 0;
    const geo = new T.PlaneGeometry(w, d, NX - 1, NZ - 1);
    geo.rotateX(-PI / 2);
    const pa = geo.attributes.position,
      mat = new T.MeshPhysicalMaterial({
        color: cols[0],
        roughness: 0.16,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.86,
        clearcoat: HI ? 0.6 : 0,
      }),
      sheet = new T.Mesh(geo, mat);
    const frame = new T.Group();
    q.add(frame, x0, FY, -0.17);
    {
      const f = p();
      for (const [a, c, m, n] of [
        [0, 0.02, 0.42, 0.03],
        [0, 0.32, 0.42, 0.03],
        [-0.195, 0.17, 0.03, 0.33],
        [0.195, 0.17, 0.03, 0.33],
      ])
        f.rb('#2f6db4', a, 0.002, c, m, 0.016, n, 0.004);
      f.rb('#e8b22a', 0, 0.004, 0.355, 0.12, 0.02, 0.03, 0.008);
      frame.add(f.mesh());
    }
    frame.add(sheet);
    sheet.position.set(0, 0, 0.17);
    const Yv = new Float32Array(NX * NZ);
    const flat = () => {
        Yv.fill(0);
        formed = 0;
        heat = 0;
        ruined = false;
        target = null;
        off = false;
        sheet.visible = true;
        mat.color.set(cols[ci++ % cols.length]);
        draw();
      },
      draw = () => {
        const sag = formed ? 0 : clamp(heat - 0.35, 0, 1.4) * 0.05;
        for (let i = 0; i < NX * NZ; i++) {
          const u = ((i % NX) / (NX - 1)) * 2 - 1,
            v = (Math.floor(i / NX) / (NZ - 1)) * 2 - 1;
          pa.setY(i, Yv[i] * formed - sag * (1 - u * u) * (1 - v * v));
        }
        pa.needsUpdate = true;
        geo.computeVertexNormals();
      };
    const fr = hinge(frame, {
      axis: '-x',
      max: 1.5,
      mass: 1.6,
      name: 'Frame',
      stuff: 'metal',
      on: {
        open: () => {
          if (formed && !off) toast('Lift the shell out.');
        },
        close: () => {
          if (!sheet.visible) {
            flat();
            toast('A fresh sheet, clamped.');
          }
        },
      },
    });
    const ht = p();
    ht.rb('#d9dcd9', 0, 0, 0, 0.56, 0.07, 0.34, 0.015)
      .box('#1b1d1f', 0, -0.002, 0, 0.44, 0.004, 0.27, 0, 0, 0, 0)
      .rb('#2b2d2f', 0, 0.02, 0.185, 0.2, 0.02, 0.03, 0.008);
    for (const a of [-1, 1]) ht.rb('#3a4042', a * 0.255, -0.012, 0.0, 0.04, 0.02, 0.3, 0.004);
    const coil = new T.Mesh(new T.PlaneGeometry(0.42, 0.25), new T.MeshBasicMaterial({ color: '#ff5a20', toneMapped: false }));
    coil.rotation.x = PI / 2;
    coil.position.y = -0.0045;
    const hg = new T.Group();
    hg.add(ht.mesh(), coil);
    q.add(hg, x0, FY + 0.075, -0.4);
    const heater = slider(hg, { axis: 'z', max: 0.4, mass: 4, name: 'Heater', stuff: 'metal', on: {} });
    const lv = p();
    lv.bar('#c9ced0', [0, 0, 0], [0, 0.02, 0.2], 0.009, 14)
      .rb('#c2352b', 0, -0.005, 0.19, 0.03, 0.03, 0.1, 0.012, 0, -0.1)
      .rod('#6d7376', 0, 0, 0, 0.022, 0.03, 'x', 20);
    const lever = hinge(q.add(lv.mesh(), 0.34, 0.98, 0), {
      axis: '-x',
      min: -0.4,
      max: 0.7,
      value: -0.4,
      mass: 2,
      catch: 0.02,
      name: 'Platen lever',
      stuff: 'metal',
      on: {
        change: (v) => {
          up = clamp((v + 0.4) / 1.1, 0, 1);
        },
      },
    });
    void lever;
    const slot = q.slot(x0, 0.96, 0, {
      r: 0.2,
      yaw: q.yaw,
      accepts: (t) => !formed && fr.value > 0.5 && t.body && Math.max(t.body.h.x, t.body.h.z) < 0.17 && t.body.h.y < 0.09,
      name: 'On the platen',
      on: {
        put: (t) => {
          mould = t;
          toast(pick(['That one? Bold. Close the frame.', 'Interesting mould. Close the frame, heater forward.']));
        },
        take: () => {
          mould = null;
        },
      },
    });
    const drape = () => {
      const y = new Float32Array(NX * NZ),
        rc = new T.Raycaster(),
        top = q.w(0, FY + 0.3, 0)[1],
        base = q.w(0, FY, 0)[1];
      q.g.updateMatrixWorld(true);
      const v = V(),
        dn = V(0, -1, 0);
      if (mould?.node) mould.node.updateMatrixWorld(true);
      for (let i = 0; i < NX * NZ; i++) {
        v.set(pa.getX(i), 0, pa.getZ(i));
        sheet.localToWorld(v);
        let h = -0.012;
        if (mould?.node) {
          rc.set(V(v.x, top, v.z), dn);
          const k = rc.intersectObject(mould.node, true).find((o) => !o.object.userData.hull && o.object.visible);
          if (k) h = Math.max(h, k.point.y - base + 0.0015);
        }
        y[i] = h;
      }
      const sx = (w / (NX - 1)) * 3.6,
        sz = (d / (NZ - 1)) * 3.6;
      for (let r = 0; r < 2; r++) {
        for (let j = 0; j < NZ; j++)
          for (let i = 0; i < NX; i++) {
            const k = j * NX + i;
            if (i) y[k] = Math.max(y[k], y[k - 1] - sx);
            if (j) y[k] = Math.max(y[k], y[k - NX] - sz);
          }
        for (let j = NZ - 1; j >= 0; j--)
          for (let i = NX - 1; i >= 0; i--) {
            const k = j * NX + i;
            if (i < NX - 1) y[k] = Math.max(y[k], y[k + 1] - sx);
            if (j < NZ - 1) y[k] = Math.max(y[k], y[k + NX] - sz);
          }
      }
      for (let i = 0; i < NX * NZ; i++) {
        const u = Math.min(i % NX, NX - 1 - (i % NX)),
          v2 = Math.min(Math.floor(i / NX), NZ - 1 - Math.floor(i / NX));
        if (!u || !v2) y[i] = 0;
      }
      return y;
    };
    button(q.add(p().rod('#2f6db4', 0, 0, 0.008, 0.026, 0.016, 'z', 26).mesh(), 0.19, 0.98, 0.15), {
      axis: '-z',
      name: 'Vacuum',
      on: {
        press: () => {
          if (!power[Y2]) return toast('No power up here.');
          sound('whoosh', q.w(0.2, 1, 0), 1, 0.6);
          if (formed || !sheet.visible) return;
          if (fr.value > 0.05) return toast('The frame is open. It sucks air. A lot of it.');
          if (heat < 0.75) {
            X.A.sfx('bad');
            toast('Too cold. The sheet stays as flat as your first render.');
            return;
          }
          if (up < 0.8) return toast('First pull the lever up: the mould has to meet the sheet.');
          if (heater.value > 0.08) return toast('Push the heater back first, or it all ends as soup.');
          Yv.set(drape());
          formed = 0.01;
          sound('squeak', q.w(x0, 1.1, 0), 0.8, 0.8);
        },
      },
    });
    // three moulds to begin with
    const md = (f, n, a, z) => {
      const m = new Build().surface('timber');
      f(m);
      q.thing(m.mesh(MAT.main), a, 0.862, z, 0.2, { kind: 'mould', name: n, mass: 0.3, stuff: 'wood' });
    };
    md(
      (m) =>
        m
          .box('#c99f63', 0, 0, 0, 0.09, 0.045, 0.07)
          .prism(
            '#b98550',
            [
              [-0.045, -0.035],
              [0.045, -0.035],
              [0.045, 0.035],
              [-0.045, 0.035],
            ],
            0,
            0.045,
            0,
            0.004,
          )
          .add(new T.CylinderGeometry(0.0001, 0.055, 0.035, 4), '#a5683a', 0, 0.066, 0, PI / 4),
      'Little house',
      0.62,
      0.2,
    );
    md(
      (m) => {
        for (let i = 0; i < 4; i++)
          m.prism(
            i % 2 ? '#c99f63' : '#d8b98a',
            Array.from({ length: 26 }, (_, k) => {
              const a = (k / 26) * 2 * PI,
                r = (0.06 - i * 0.013) * (1 + 0.16 * Math.sin(a * 2 + 1) + 0.1 * Math.cos(a * 3 + i));
              return [Math.cos(a) * r, Math.sin(a) * r * 0.75];
            }),
            0,
            i * 0.014,
            0,
            0.014,
            { bevel: 0.001 },
          );
      },
      'Site model',
      0.84,
      0.2,
    );
    md(
      (m) =>
        m.lathe(
          '#d8b98a',
          [
            [0.05, 0],
            [0.05, 0.01],
            ...Array.from({ length: 9 }, (_, i) => [0.045 * Math.cos(((i / 8) * PI) / 2), 0.012 + 0.045 * Math.sin(((i / 8) * PI) / 2)]),
          ],
          0,
          0,
          0,
          { seg: 24 },
        ),
      'Dome',
      0.72,
      -0.04,
    );
    ticks.push((dt) => {
      if (!q.here) return;
      const over = heater.value > 0.3 && power[Y2] && fr.value < 0.1;
      coil.material.color.setRGB(power[Y2] ? 1.6 : 0.1, 0.35, 0.08);
      const h0 = heat;
      if (!formed && sheet.visible) {
        heat = clamp(heat + dt * (over ? 0.24 : -0.05), 0, 1.6);
        if (h0 < 0.75 && heat >= 0.75) {
          X.A?.sfx('ok');
          toast('It sags like a wet shirt. Now: heater back, lever up, vacuum.');
        }
        if (heat > 1.45 && !ruined) {
          ruined = true;
          sheet.visible = false;
          X.A?.sfx('burn');
          toast('A hole, then two, then no sheet. Open and close the frame for a new one.');
          chips(q.w(x0, FY - 0.03, 0), '#' + mat.color.getHexString(), 14, { s: 0.012, floor: 0.95 + Y2 });
        }
      }
      if (h0 !== heat || (formed && formed < 1)) {
        if (formed && formed < 1) {
          formed = Math.min(1, formed + dt * 2.6);
          if (formed >= 1) {
            wait = 1;
            X.A?.sfx('good');
            toast('Phwoomp. Open the frame and take it out.');
          }
        }
        draw();
      }
      plate.position.y = 0.945 + up * 0.175;
      if (mould && !mould.gone && mould.slot === slot) {
        const y = q.w(0, 0.96 + up * 0.175, 0)[1] + mould.body.up;
        mould.body.p.y = y;
        mould.node.position.copy(mould.off).applyQuaternion(mould.body.q).negate().add(mould.body.p);
      }
    });
    // the finished shell sits in the frame: a button takes it, a real copy stays in the hand
    button(sheet, {
      axis: '-y',
      travel: 0,
      sound: false,
      name: '',
      verb: 'take out',
      when: () => formed >= 1 && fr.value > 0.5,
      on: {
        press: () => {
          if (off) return;
          off = true;
          void wait;
          const g = geo.clone(),
            m = new T.Mesh(g, mat.clone());
          g.translate(0, 0.012, 0);
          sheet.visible = false;
          q.thing(m, 0.6, 0.862, -0.25, 0, { kind: 'shell', name: 'Formed shell', mass: 0.05, stuff: 'plastic' });
          sound('plastic', q.w(x0, 1.1, 0), 0.9);
          if (once('former')) {
            X.A.fx({ sanity: 8 });
            X.A.pass(10, false);
            toast('Crisp corners, one shell. It is on the table. You could do this with anything. Anything.', 4.5);
          } else toast('One more shell, on the table.');
          formed = 0;
        },
      },
    });
    draw();
  }

  await ctx.breath?.();
  // ================================================================ electronics: oscilloscope and soldering
  {
    const q = station(U, 52.8, -6.2);
    view(q, 0, 1.45, [0, 0.98, 0.4]);
    const s = p();
    s.rb('#d9d6c8', 0, 0.875, 0.42, 0.42, 0.24, 0.16, 0.014)
      .rb('#2b2d2f', -0.075, 0.905, 0.503, 0.23, 0.18, 0.006, 0.006)
      .tube(
        '#2b2d2f',
        [
          [-0.17, 1.115, 0.42],
          [-0.15, 1.16, 0.42],
          [0.15, 1.16, 0.42],
          [0.17, 1.115, 0.42],
        ],
        0.009,
      );
    for (const a of [-0.17, 0.17]) s.rb('#1b1d1f', a, 0.862, 0.44, 0.03, 0.014, 0.09, 0.004);
    for (const a of [0.085, 0.165]) s.rod('#c9ced0', a, 0.915, 0.51, 0.011, 0.02, 'z', 14);
    s.tube(
      '#1b1d1f',
      [
        [0.085, 0.915, 0.52],
        [0.1, 0.9, 0.6],
        [-0.1, 0.868, 0.62],
        [-0.3, 0.87, 0.5],
      ],
      0.0035,
    );
    q.add(s.mesh());
    q.solid(0, 0.42, 0.42, 0.16, 0.86, 1.115);
    const cv = canvas(256, 192, () => 0),
      g = cv.image.getContext('2d'),
      scr = new T.Mesh(new T.PlaneGeometry(0.21, 0.16), new T.MeshBasicMaterial({ map: cv, toneMapped: false }));
    q.add(scr, -0.075, 0.995, 0.507);
    const k = [0.5, 0.45, 0];
    let ph = 0,
      tt = 0,
      fun = 0;
    const WV = [
        (x) => Math.sin(x),
        (x) => (Math.sin(x) > 0 ? 0.9 : -0.9),
        (x) => 1 - 2 * ((((x / 6.2832) % 1) + 1) % 1),
        (x) => Math.sin(x) * Math.sin(x * 0.13) + 0.2 * Math.sin(x * 7),
        (x) => {
          const t = (((x / 6.2832) % 1) + 1) % 1;
          return t < 0.08 ? 0.2 : t < 0.12 ? -0.3 : t < 0.16 ? 1.3 : t < 0.2 ? -0.5 : t > 0.4 && t < 0.52 ? 0.25 : 0;
        },
      ],
      N = ['SINE', 'SQUARE', 'SAW', 'MUSIC?', 'YOU'];
    const draw = () => {
      g.setTransform(cv.image.width / 256, 0, 0, cv.image.height / 192, 0, 0);
      g.fillStyle = '#06120d';
      g.fillRect(0, 0, 256, 192);
      g.strokeStyle = '#1b4030';
      g.lineWidth = 1;
      g.beginPath();
      for (let i = 1; i < 8; i++) {
        g.moveTo(i * 32, 0);
        g.lineTo(i * 32, 192);
        g.moveTo(0, i * 24);
        g.lineTo(256, i * 24);
      }
      g.stroke();
      const f = WV[k[2]];
      for (const [c, w] of [
        ['rgba(120,255,170,.25)', 7],
        ['#b8ffd2', 2.4],
      ]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        for (let x = 0; x <= 256; x += 2) g.lineTo(x, 100 - f(x * (0.02 + k[0] * 0.16) + ph) * (6 + k[1] * 70));
        g.stroke();
      }
      g.fillStyle = '#ffe14d';
      g.font = '700 17px Archivo, Arial';
      g.fillText(N[k[2]], 8, 20);
      cv.needsUpdate = true;
    };
    draw();
    ticks.push((dt) => {
      if (!q.here) return;
      ph += dt * 5;
      if ((tt -= dt) < 0) {
        tt = low ? 0.12 : 0.05;
        draw();
      }
    });
    [
      ['Time', 0.9, 0],
      ['Volts', 0.9, 1],
      ['Signal', 0, 2],
    ].forEach(([n], i) => {
      const b = p();
      b.rod('#2b2d2f', 0, 0, 0.011, 0.019, 0.022, 'z', 24).box('#f4f4ef', 0, 0.012, 0.0225, 0.003, 0.012, 0.001);
      knob(q.add(b.mesh(), 0.125, 1.075 - i * 0.055, 0.5), {
        axis: 'z',
        ...(i === 2 ? { min: 0, max: 4, steps: 4, turn: 3.4 } : { value: k[i], turn: 4.4 }),
        name: n,
        on: {
          change: (v) => {
            k[i] = v;
            fun++;
            if (i === 2) sound('squeak', q.w(0, 1, 0.4), 0.25, 0.6 + v * 0.3);
            if (i === 2 && v === 4) toast('You touch the probe. It finds a heartbeat and 50 hertz of building.');
            if (fun > 60 && once('scope')) {
              X.A.fx({ sanity: 4 });
              toast('You nod slowly, like someone who knows.');
            }
          },
        },
      });
    });
  }
  {
    const q = station(U, 49.4, -6.2);
    view(q, 0.1, 1.4, [0.18, 0.88, 0.42]);
    const b = p();
    b.rb('#1f7a4a', 0, 0.865, 0.45, 0.17, 0.01, 0.12, 0.003)
      .rb('#2b2d2f', 0.33, 0.865, 0.42, 0.14, 0.1, 0.16, 0.01)
      .pic('lcd', 0.33, 0.93, 0.501, 0.1, 0.05)
      .lathe(
        '#c9ced0',
        [
          [0.018, 0.0],
          [0.03, 0.09],
          [0.026, 0.1],
          [0.0, 0.1],
        ],
        0.5,
        0.865,
        0.42,
      )
      .rb('#2b2d2f', 0.5, 0.86, 0.42, 0.09, 0.012, 0.09, 0.004)
      .rb('#d8b25a', 0.52, 0.872, 0.52, 0.06, 0.02, 0.05, 0.008);
    if (HI)
      for (let i = 0; i < 22; i++)
        b.box('#d8b25a', -0.07 + (i % 11) * 0.014, 0.875, 0.41 + (i > 10 ? 0.075 : 0), 0.008, 0.0006, 0.003, 0, 0, 0, 0);
    for (const a of [-0.02, 0.02]) b.cyl('#d8c37a', a, 0.875, 0.45, 0.008, 0.0015, 0.008, 18);
    q.add(b.mesh());
    q.solid(0, 0.45, 0.17, 0.12, 0.86, 0.875);
    q.solid(0.33, 0.42, 0.14, 0.16, 0.86, 0.965);
    let flip = false,
      dots = [0, 0],
      lit = false;
    const led = new T.Group();
    {
      const m = p();
      m.bar('#c9ced0', [-0.02, 0.0, 0], [-0.004, 0.02, 0], 0.0016, 6)
        .bar('#c9ced0', [0.02, 0.0, 0], [0.004, 0.02, 0], 0.0016, 6)
        .box('#c9ced0', 0.012, 0.0, 0.002, 0.002, 0.012, 0.002);
      led.add(m.mesh());
    }
    const bulb = new T.Mesh(
      new T.CapsuleGeometry(0.011, 0.012, HI ? 8 : 3, HI ? 24 : 8),
      new T.MeshStandardMaterial({
        color: '#c9463a',
        emissive: '#ff5a3a',
        emissiveIntensity: 0,
        transparent: true,
        opacity: 0.92,
        roughness: 0.2,
      }),
    );
    bulb.position.y = 0.036;
    led.add(bulb);
    q.add(led, 0, 0.876, 0.45);
    button(led, {
      axis: '-y',
      travel: 0.002,
      name: 'LED',
      verb: 'turn round',
      on: {
        press: () => {
          if (dots[0] + dots[1] > 0.4) return toast('Already soldered. It has made its choice.');
          flip = !flip;
          led.rotation.y = flip ? PI : 0;
          toast(flip ? 'Long leg to plus.' : 'Long leg to minus.', 2);
        },
      },
    });
    const blob = [-0.02, 0.02].map((a) => {
      const m = new T.Mesh(
        new T.SphereGeometry(1, HI ? 18 : 6, HI ? 10 : 4),
        new T.MeshStandardMaterial({ color: '#e3e6e8', metalness: 0.9, roughness: 0.15 }),
      );
      m.scale.setScalar(1e-4);
      q.add(m, a, 0.876, 0.45);
      return m;
    });
    const ir = p();
    ir.rod('#2f6db4', 0, 0.012, 0.09, 0.012, 0.12, 'z', 18)
      .rod('#2b2d2f', 0, 0.012, 0.028, 0.015, 0.012, 'z', 18)
      .bar('#c9ced0', [0, 0.012, 0.022], [0, 0.012, -0.05], 0.005, 12)
      .bar('#e8b48a', [0, 0.012, -0.05], [0, 0.012, -0.075], 0.0035, 10, 0.0008);
    const st = q.slot(0.5, 0.9, 0.44, { r: 0.13, accepts: 'iron', yaw: q.yaw, rot: [1.0, 0, 0], name: 'Iron stand' }),
      iron = q.thing(ir.mesh(), 0.5, 0.9, 0.44, 0, {
        kind: 'iron',
        name: 'Soldering iron',
        mass: 0.15,
        stuff: 'plastic',
        slot: st,
        stays: true,
        verb: 'take by the blue end',
        useText: 'Touch the pad',
        use: () => {
          if (q.here) heat(dots[0] < 1 ? 0 : 1, 0.55);
        },
      });
    X.hose(q, [0.33, 0.9, 0.35], iron, '#1b1d1f', 0.0045, 2.2, 0);
    const heat = (i, k) => {
      if (dots[i] >= 1) return;
      dots[i] = Math.min(1, dots[i] + k);
      blob[i].scale.set(0.009 * dots[i], 0.006 * dots[i], 0.009 * dots[i]);
      sound('spark', q.w(0, 0.9, 0.45), 0.7, 0.7);
      chips(q.w(i ? 0.02 : -0.02, 0.9, 0.45), ['#dfe3e4', '#c9ced0'], 3, { g: -0.6, v: [0, 0.12, 0], s: 0.016, life: 1.6, spread: 0.12 });
      if (dots[0] >= 1 && dots[1] >= 1 && !lit) {
        if (flip) {
          lit = true;
          bulb.material.emissiveIntensity = 3;
          X.A?.sfx('good');
          if (once('solder')) {
            X.A?.fx({ sanity: 7 });
            X.A?.pass(10, false);
            toast('It lights up. Your building has a sunset now.', 4);
          }
        } else {
          X.A?.sfx('bad');
          toast('Nothing. A diode has opinions about direction. New one in a moment.');
        }
        setTimeout(
          () => {
            dots = [0, 0];
            blob.forEach((m) => m.scale.setScalar(1e-4));
            if (!lit) return;
            lit = false;
            bulb.material.emissiveIntensity = 0;
          },
          lit ? 14000 : 2500,
        );
      }
    };
    ticks.push((dt) => {
      if (iron.held !== 'drag') return;
      const a = q.g.worldToLocal(V(0, 0.012, -0.075).applyMatrix4(iron.node.matrixWorld));
      [-0.02, 0.02].forEach((x, i) => {
        if (Math.hypot(a.x - x, a.z - 0.45) < 0.032 && a.y < 1.05) heat(i, dt * 1.6);
      });
    });
  }

  // ================================================================ robot arena: drive Biscuit
  {
    const q = station(U, 35.4, -26.6),
      R = { x: 0.9, z: 1.3, h: 2, v: 0, w: 0, auto: 1, t: 0 },
      rb = new T.Group();
    {
      const m = p();
      m.rb('#5a4ba6', 0, 0.075, 0, 0.24, 0.07, 0.32, 0.018)
        .rb('#3a3078', 0, 0.14, -0.03, 0.18, 0.03, 0.2, 0.01)
        .rb('#1f7a4a', 0, 0.17, -0.06, 0.11, 0.006, 0.1, 0.002)
        .cyl('#2b2d2f', 0, 0.17, 0.05, 0.036, 0.035, 0.036, 24)
        .cyl('#e8c34a', 0, 0.205, 0.05, 0.03, 0.03, 0.026, 24)
        .box('#17191a', 0.0305, 0.212, 0.05, 0.002, 0.014, 0.02);
      for (const a of [-1, 1]) {
        for (const b of [-0.1, 0.1]) {
          m.rod('#1f2123', a * 0.145, 0.055, b, 0.054, 0.04, 'x', 28).rod('#e8c34a', a * 0.166, 0.055, b, 0.026, 0.003, 'x', 20);
          if (HI)
            for (let i = 0; i < 14; i++) {
              const t = i * 0.449;
              m.box('#33373a', a * 0.145, 0.055 + Math.sin(t) * 0.054 - 0.003, b + Math.cos(t) * 0.054, 0.04, 0.006, 0.006, 0, -t);
            }
        }
        m.ball('#f4f4ef', a * 0.05, 0.112, 0.16, 0.02).ball('#17191a', a * 0.05, 0.112, 0.175, 0.01);
      }
      m.tube(
        '#c2352b',
        [
          [0.03, 0.176, -0.08],
          [0.06, 0.21, 0],
          [0.02, 0.19, 0.04],
        ],
        0.003,
      )
        .tube(
          '#2b2d2f',
          [
            [-0.07, 0.17, -0.1],
            [-0.075, 0.3, -0.12],
          ],
          0.002,
        )
        .ball('#c2352b', -0.075, 0.302, -0.12, 0.006);
      rb.add(m.mesh());
    }
    q.add(rb, 0.9, 0.04, 1.3);
    q.solid(0, 0, 3.8, 3.8, 0, 0.042);
    const c = station(U, 35.4, -24.2),
      s = p();
    s.cyl('#3a4042', 0, 0, 0, 0.2, 0.025, 0.2, 32)
      .cyl('#8f9699', 0, 0.025, 0, 0.025, 0.86, 0.025, 20)
      .rb('#5a4ba6', 0, 0.86, 0, 0.42, 0.05, 0.34, 0.02, 0, 0.35)
      .tube(
        '#c2352b',
        [
          [0.1, 0.86, -0.1],
          [0.14, 0.5, -0.16],
          [0.1, 0.03, -0.25],
          [0.2, 0.02, -0.5],
        ],
        0.006,
      );
    c.add(s.mesh());
    c.solid(0, 0, 0.36, 0.3, 0, 0.88);
    const key = { f: 0, b: 0, l: 0, r: 0 };
    [
      ['f', 0, -0.075, 0],
      ['b', 0, 0.075, PI],
      ['l', -0.1, 0, PI / 2],
      ['r', 0.1, 0, -PI / 2],
    ].forEach(([k, x, z, a]) => {
      const m = p();
      m.rb('#f4f4ef', 0, 0, 0, 0.075, 0.018, 0.062, 0.008).prism(
        '#22282b',
        [
          [0, -0.018],
          [0.018, 0.012],
          [-0.018, 0.012],
        ].map(([u, v]) => [u * Math.cos(a) + v * Math.sin(a), -u * Math.sin(a) + v * Math.cos(a)]),
        0,
        0.0182,
        0,
        0.0012,
        { bevel: 0.0003 },
      );
      const g = new T.Group();
      g.add(m.mesh());
      c.add(g, x, 0.912 - z * 0.365, z * 0.94, 0, 0.35);
      button(g, {
        axis: '-y',
        travel: 0.007,
        name: { f: 'Forward', b: 'Back', l: 'Left', r: 'Right' }[k],
        sound: 'click',
        on: {
          press: () => {
            key[k] = 1;
            R.auto = -14;
            if (once('drive')) toast('Biscuit is yours. Hold the keys. Get to the green square.');
          },
          release: () => {
            key[k] = 0;
          },
        },
      });
    });
    const goal = q.add(p().slab('#38c172', 0, 0, 0, 0.36, 0.003, 0.36, 0.03).mesh(), -1.45, 0.043, -0.2),
      cones = [
        [1.3, -1.3],
        [-1.4, 1.3],
        [-0.2, -0.3],
      ].map(([a, z]) =>
        q.thing(
          new Build()
            .surface('plastic')
            .rbox('#22282b', 0, 0, 0, 0.17, 0.012, 0.17, 0.005)
            .lathe(
              '#e8762c',
              [
                [0.062, 0.012],
                [0.02, 0.2],
                [0.014, 0.205],
                [0, 0.205],
              ],
              0,
              0,
              0,
              { seg: 20 },
            )
            .lathe(
              '#f4f4ef',
              [
                [0.0462, 0.09],
                [0.034, 0.142],
              ],
              0,
              0,
              0,
              { seg: 20 },
            )
            .mesh(MAT.main),
          a,
          0.043,
          z,
          0,
          { shape: 'cyl', kind: 'cone', name: 'Cone', mass: 0.15, stuff: 'plastic' },
        ),
      ),
      walls = [
        [-0.9, 0.5, 1.2, 0.05],
        [0.6, -0.7, 0.05, 1.4],
        [0.9, 0.9, 0.9, 0.05],
      ];
    let score = 0;
    ticks.push((dt) => {
      if (Math.hypot(X.P.x - q.X, X.P.z - q.Z) > 16) return;
      R.auto += dt;
      let go = key.f - key.b,
        tn = key.l - key.r;
      if (R.auto > 0) {
        R.t -= dt;
        go = R.t > 0 ? -0.6 : 0.7;
        tn = R.t > 0 ? R.s : Math.sin(X.clock * 0.7) * 0.4;
      }
      R.v += (go * 0.95 - R.v) * Math.min(1, dt * 5);
      R.w += (tn * 2.6 - R.w) * Math.min(1, dt * 7);
      R.h += R.w * dt;
      let x = R.x + Math.sin(R.h) * R.v * dt,
        z = R.z + Math.cos(R.h) * R.v * dt,
        hit = false;
      const lim = 1.67;
      if (Math.abs(x) > lim || Math.abs(z) > lim) {
        x = clamp(x, -lim, lim);
        z = clamp(z, -lim, lim);
        hit = true;
      }
      for (const [a, b, w, d] of walls) {
        const px = clamp(x, a - w / 2, a + w / 2),
          pz = clamp(z, b - d / 2, b + d / 2),
          r = Math.hypot(x - px, z - pz);
        if (r < 0.18) {
          const k = 0.18 / (r || 1e-3);
          x = px + (x - px) * k;
          z = pz + (z - pz) * k;
          hit = true;
        }
      }
      if (hit && Math.abs(R.v) > 0.3) {
        sound('plastic', q.w(x, 0.1, z), 0.7);
        R.v *= -0.4;
        if (R.auto > 0) {
          R.t = 0.7;
          R.s = Math.random() < 0.5 ? 1 : -1;
        }
      }
      R.x = x;
      R.z = z;
      rb.position.set(x, 0.04 + Math.abs(Math.sin(X.clock * 30)) * 0.0015 * Math.abs(R.v), z);
      rb.rotation.y = R.h;
      const [wx, wy, wz] = q.w(x, 0.1, z);
      for (const k of cones) {
        if (!k.at || k.held) continue;
        const dx = k.at.x - wx,
          dz = k.at.z - wz,
          r = Math.hypot(dx, dz);
        if (r < 0.24 && Math.abs(k.at.y - wy) < 0.25) {
          const s2 = 0.5 + Math.abs(R.v) * 1.6;
          k.throw([(dx / r) * s2, 0.35, (dz / r) * s2]);
          sound('plastic', k.at, 0.6, 1.4);
          if (R.auto < 0 && once('cone')) toast('That was a cone. "Biscuit, no!"');
        }
      }
      if (Math.abs(R.v) > 0.2 && Math.random() < dt * 9) sound('roll', [wx, wy, wz], 0.35, 2.6 + Math.abs(R.w));
      if (R.auto < 0 && Math.hypot(x - goal.position.x, z - goal.position.z) < 0.2) {
        score++;
        X.A?.sfx('good');
        if (once('goal')) X.A?.fx({ sanity: 6 });
        toast(score === 1 ? 'Goal! The robotics people pretend not to be jealous.' : `Goal number ${score}.`);
        const o = [
          [-1.45, -0.2],
          [1.35, -0.3],
          [1.4, 1.5],
          [-0.3, 1.4],
          [-1.4, -1.45],
          [0.2, -1.45],
        ];
        const n = o[score % o.length];
        goal.position.set(n[0], 0.043, n[1]);
      }
    });
  }

  await ctx.breath?.();
  // ================================================================ places to sit, a board to draw on
  {
    const seat = (x, z, r, h, kind, d = 0) => {
      const [X1, Z1] = W(x + Math.sin(r) * d, z + Math.cos(r) * d);
      ctx.seat({
        at: [X1, Y2, Z1],
        h: r0 + r,
        height: h,
        kind,
        on: on({
          sit: () => {
            if (kind === 'sofa' && once('sofa')) {
              X.A.fx({ energy: 6, sanity: 5 });
              X.A.pass(10, false);
              toast('The sofa has learned your shape. Ten minutes, in millimetres.');
            }
          },
        }),
      });
    };
    seat(2.05, -3.1, PI, 0.47, 'sofa', 0.05);
    seat(6.9, -5.85, -PI / 2, 0.47, 'sofa', 0.05);
    seat(6.9, -4.95, -PI / 2, 0.47, 'sofa', 0.05);
    for (const [x, z] of [
      [1.4, -7.9],
      [3.4, -8.6],
      [5.4, -8],
    ])
      seat(x, z, 0, 0.3, 'sofa');
    const q = station(U, U.wb.x, U.wb.z, U.wb.r, low ? 10 : 20),
      m = new T.Mesh(new T.PlaneGeometry(2.3, 1.15), new T.MeshBasicMaterial({ visible: false }));
    q.add(m, 0, 1.42, 0.004);
    ctx.surface({
      mesh: m,
      w: 2.28,
      h: 1.13,
      tools: ['pen', 'eraser'],
      colors: ['#1f3f9a', '#c2352b', '#17845a', '#22282b'],
      save: 'fab-board',
      name: 'Whiteboard',
      on: on({
        change: () => {
          if (once('board')) {
            X.A.fx({ sanity: 4 });
            toast('The robotics people will give it a name by tomorrow.');
          }
        },
      }),
    });
    // chairs roll, and one can sit on them
    for (const [K, im, list] of [
      [X.G, L.chairG, L.chairsG],
      [U, L.chairU, L.chairsU],
    ])
      list.forEach((c, i) => {
        const [x, z] = W(c[0], c[1]);
        if (
          ctx.people.some(
            (o) => (o.pose === 'type' || o.pose === 'sit') && Math.hypot(o.at[0] - x, o.at[2] - z) < 0.6 && Math.abs(o.at[1] - K.y) < 1,
          )
        ) {
          ctx.disc(x, z, 0.2, K.y, K.y + 0.7);
          return;
        }
        const r = ctx.pushable({ mesh: im, index: i, r: 0.25, size: [0.48, 0.62, 0.48], mass: 8, stuff: 'plastic', name: 'Chair' });
        ctx.seat({ at: [x, K.y, z], h: r0 + c[2], height: 0.61, kind: 'chair', rides: r });
      });
  }

  X.newDay = (S) => {
    const D = L.day(S);
    X.dirty();
    if (S.flags.fab_print?.d !== D) S.flags.fab_print = { d: D, r: Math.random() < 0.35 ? 'pasta' : 'ok' };
    X.newPrint(S.flags.fab_print.r);
  };
}
