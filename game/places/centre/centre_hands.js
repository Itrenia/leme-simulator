// Campus Centre, everything else for the hands: flyers and the cork board, umbrellas, bean bags under the well, sofas, the campus model with real buttons,
// the drinks machine, lost and found, sticky notes, a vote counter, and on the roof a swing, a throwing game and a tap for the chillies.
import * as T from '../../engine/three.module.min.js';
import { Build, painted, blob } from '../../engine/kit.js';
import { gain, once, around, say, sheet, inspect, runner, type, clamp, pick, beanbag } from './centre_close.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  PI = Math.PI,
  game = () => globalThis.__leme;

export function centreHands(ctx, k) {
  const { G, RG, RY, CT, NP, FR, ISLE, MT, BEN, BOARD, FUN, sw, se, q2, mat, shiny, snd, glowM } = k,
    low = ctx.low,
    metal = painted({ roughness: 0.28, metalness: 0.75 }, 0.02),
    go = runner(ctx),
    api0 = () => game()?.api,
    put = (m, x, y, z, r = 0, g = G) => {
      m.position.set(x, y, z);
      m.rotation.y = r;
      g.add(m);
      return m;
    },
    F0 = 0.035;
  const taken = (x, y, z) => (h) =>
    !ctx.people.some(
      (p) =>
        (p.pose === 'sit' || p.pose === 'type' || p.pose === 'sleep') &&
        Math.abs(p.at[1] - y) < 1 &&
        Math.hypot(p.at[0] - x, p.at[2] - z) < 0.55 &&
        h >= p.hours[0] &&
        h < p.hours[1],
    );

  // ================================================================ flyers, the cork board, pins
  const FLY = [
      ['LUNCH CONCERT', 'Bring your own lunch', '#e6b04a', 'Wednesday, 12.30, at the piano. Printed on very nice paper.'],
      ['TIMBER JOINTS', 'A talk, 7 pm', '#4f9c93', 'Light refreshments. Somebody has circled "light refreshments".'],
      ['LOST', 'my motivation. Reward.', '#d9718c', 'Last seen in week 3 near the plotter. Answers to nothing.'],
      ['ROOM SURVEY', '40 questions, 1 voucher', '#7f9ed0', 'Win a voucher for the canteen. Odds not stated.'],
      ['KITES', 'for beginners', '#f0953f', 'Back is blank, so it is trace paper now.'],
      ['DSBJ', 'Bee hoon, level 3', '#a8c62a', "Don't say bo jio. Building 2, level 3 pantry. Until finished."],
    ],
    drawFly = (i) => (g, w, h) => {
      const [a, b, c, t] = FLY[i];
      g.fillStyle = c;
      g.fillRect(0, 0, w, h * 0.44);
      g.fillStyle = 'rgba(255,255,255,.35)';
      for (let n = 0; n < 6; n++) {
        g.beginPath();
        i % 2
          ? g.arc(w * (0.15 + n * 0.15), h * 0.24, w * 0.07 * (1 + (n % 3)), 0, 7)
          : g.rect(w * n * 0.17, h * (0.4 - n * 0.055), w * 0.12, h * 0.3);
        g.fill();
      }
      g.save();
      g.beginPath();
      g.rect(0, h * 0.44, w, h);
      g.fillStyle = '#fbfaf5';
      g.fill();
      g.restore();
      type(g, w * 0.08, h * 0.43, w * 0.84, [
        [a, w * 0.135, 850, '#1f2426', 1.05],
        [b, w * 0.078, 700, '#1f2426', 1.3],
        [t, w * 0.056, 500, '#5b6163', 1.45],
      ]);
    },
    look = async (api, t) => {
      t.mesh.visible = false;
      await inspect(ctx, api, { title: t.title, canvas: t.canvas, w: t.o.size[0], h: t.o.size[2] });
      t.mesh.visible = true;
      if (t.title === 'DSBJ' && gain(api, 'dsbj', { sanity: 4 })) api.toast('You send it to the studio chat. DSBJ.', 3);
    };
  {
    const n = low ? 3 : 6;
    for (let i = 0; i < n; i++) {
      const t = sheet(ctx, {
        at: [FR[0] - 0.12 + (i % 2) * 0.23, 0.735 + (i >> 1) * 0.3, FR[1] - 0.02],
        r: PI + (i % 2 ? 0.04 : -0.05),
        w: 0.148,
        h: 0.21,
        kind: 'flyer',
        name: 'flyer',
        draw: drawFly(i),
        useText: 'Read',
        back: 400,
        use: look,
        on: {
          grab: (q, api) => {
            if (once(api, 'flyer')) api.toast('Read it, fold it, or pin it on the cork board by the piano.', 3);
          },
        },
      });
      t.title = FLY[i][0];
    }
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1])
        k.hall.box(FLY[(i * 2 + (s > 0 ? 1 : 0)) % 6][2], FR[0] + s * 0.115, 0.725 + i * 0.3, FR[1] - 0.02, 0.146, 0.006, 0.208, PI);
  }
  // cork board on two legs, both hands welcome
  const CK = [2.6, 17.1, PI + 0.35];
  {
    const b = new Build();
    b.surface('timber')
      .box('#c69a5b', 0, 0.72, 0, 2.3, 1.32, 0.035)
      .surface('fabric')
      .box('#b98a55', 0, 0.78, 0.0185, 2.18, 1.2, 0.004, 0, 0, 0, 0)
      .surface('metal');
    for (const s of [-1, 1])
      b.cyl('#aeb4b2', s * 1.18, 0, 0, 0.018, 2.08, 0.018, 14).rbox('#aeb4b2', s * 1.18, 0, 0, 0.05, 0.03, 0.56, 0.012);
    b.surface().rbox('#23282a', 0, 2.04, 0, 1.5, 0.16, 0.04, 0.012).rbox('#c69a5b', 0, 0.7, 0.07, 0.7, 0.02, 0.12, 0.006);
    const rd = [0.31, 0.77, 0.12, 0.58, 0.93, 0.44, 0.05, 0.69];
    for (let i = 0; i < 8; i++)
      b.box(
        ['#f7e36b', '#f2a4bd', '#a8dcd0', '#fbfaf5'][i % 4],
        -0.95 + rd[i] * 0.25 + (i % 4) * 0.5,
        i < 4 ? 0.82 : 1.62,
        0.022 + i * 0.0004,
        0.13,
        0.13,
        0.0015,
        0,
        0,
        (rd[i] - 0.5) * 0.3,
        0,
      );
    k.hall.copy(b, CK[0], 0, CK[1], CK[2]);
    ctx.rbox(CK[0], CK[1], 2.4, 0.16, CK[2], 0, 2.1, false);
    k.label('PIN IT. EVERYBODY LOOKS.', ...((p) => [p[0], 2.12, p[1]])(q2(...CK, 0, 0.0225)), 1.4, 0.11, CK[2], '#23282a', '#f3f0e6');
    const pins = new T.InstancedMesh(
        new Build()
          .surface('plastic')
          .ball('#fff', 0, 0, 0.012, 0.0085, 12)
          .cyl('#fff', 0, 0, 0.004, 0.004, 0.008, 0.006, 8, 0, PI / 2)
          .geo(),
        mat,
        10,
      ),
      m4 = new T.Matrix4(),
      hide = m4.clone().makeScale(1e-5, 1e-5, 1e-5),
      C = new T.Color(),
      PC = ['#e4532d', '#2f78b4', '#f2c24b', '#4f9c93', '#c8305f'];
    for (let i = 0; i < 10; i++) {
      pins.setMatrixAt(i, hide);
      pins.setColorAt(i, C.set(PC[i % 5]));
    }
    pins.frustumCulled = false;
    G.add(pins);
    let n = 0;
    for (let i = 0; i < 10; i++) {
      const a = -0.86 + (i % 5) * 0.43,
        y = i < 5 ? 0.98 : 1.38,
        p = q2(...CK, a, 0.028);
      ctx.slot({
        at: [p[0], y, p[1]],
        yaw: CK[2],
        rot: [PI / 2, 0, 0],
        r: 0.21,
        accepts: (t) => ['flyer', 'paper', 'note', 'badge'].includes(t.kind),
        name: 'the board',
        sound: 'paper',
        on: {
          put: (t, api) => {
            const q = q2(...CK, a, 0.036),
              top = y + t.size[2] - 0.02;
            pins.setMatrixAt(i, m4.makeRotationY(CK[2]).setPosition(q[0], t.kind === 'badge' ? -9 : top, q[1]));
            pins.instanceMatrix.needsUpdate = true;
            snd('wood', [q[0], y, q[1]], 0.5, 1.8);
            if (++n === 1 && gain(api, 'pin', { sanity: 3 })) api.toast('Pinned. It is now official.', 2.4);
            else if (t.name === 'torn page') api.toast("The library's page. On a public board. Bold.", 3);
          },
          take: () => {
            pins.setMatrixAt(i, hide);
            pins.instanceMatrix.needsUpdate = true;
          },
        },
      });
    }
    // sticky notes to write on
    const NC = ['#f7e36b', '#f2a4bd', '#a8dcd0'];
    for (let i = 0; i < (low ? 2 : 3); i++) {
      const p = q2(...CK, -0.2 + i * 0.2, 0.08),
        t = sheet(ctx, {
          at: [p[0], 0.722, p[1]],
          r: CK[2],
          w: 0.12,
          h: 0.12,
          kind: 'note',
          name: 'sticky note',
          useText: 'Write',
          back: 500,
          draw: (g, w, h) => {
            g.fillStyle = NC[i];
            g.fillRect(0, 0, w, h);
          },
          use: async (api, q) => {
            const v = await api.ask('Sticky note', 'One line. The whole campus will read it.', [
              ['How long did this take?', 0],
              ['Love the section', 1],
              ['Free kopi at studio 3', 2],
              ['Do not feed the interns', 3],
              ['I was here', 4],
            ]);
            const words = ['How long did this take?', 'Love the section', 'FREE KOPI studio 3', 'Do not feed the interns', 'I was here'][
              v ?? 4
            ];
            q.title = words;
            q.redraw((g, w, h) => {
              g.fillStyle = NC[i];
              g.fillRect(0, 0, w, h);
              g.fillStyle = 'rgba(0,0,0,.06)';
              g.fillRect(0, 0, w, h * 0.16);
              type(g, w * 0.09, h * 0.2, w * 0.84, [[words, w * 0.17, 700, '#23282a', 1.18]], '"Segoe Print", "Comic Sans MS", cursive');
            });
            snd('pen', null, 0.8);
          },
        });
      t.title = 'a note';
    }
  }
  // on last year's boards there is room for a note too
  BOARD.forEach(([x, z, r], i) => {
    for (let j = 0; j < 2; j++) {
      const p = q2(x, z, r, -0.3 + j * 0.6, 0.04);
      ctx.slot({
        at: [p[0], 0.66, p[1]],
        yaw: r,
        rot: [PI / 2, 0, 0],
        r: 0.18,
        accepts: ['note', 'badge'],
        name: 'the panel',
        sound: 'paper',
        on: {
          put: (t, api) => {
            if (gain(api, 'panelnote' + i, { sanity: 2 })) api.toast('Your note joins the project. Someone in year 3 will smile.', 2.6);
          },
        },
      });
    }
  });

  // ---- the digital pillar: one real button for the next page
  {
    const p = q2(...NP, 0.36, 0.165),
      b = put(
        new Build()
          .surface('plastic')
          .rbox('#f0953f', 0, -0.035, 0, 0.11, 0.07, 0.022, 0.01)
          .prism(
            '#23282a',
            [
              [-0.014, -0.02],
              [0.02, 0],
              [-0.014, 0.02],
            ],
            -0.002,
            0,
            0.0115,
            0.002,
            { rx: PI / 2 },
          )
          .mesh(shiny),
        p[0],
        0.62,
        p[1],
        NP[2],
      );
    ctx.button({
      mesh: b,
      axis: '-z',
      travel: 0.008,
      name: 'next page',
      verb: 'next',
      on: {
        press: (h, api) => {
          const t = k.nextPage();
          if (t === 'DSBJ' && gain(api, 'dsbj', { sanity: 4 })) api.toast('Free bee hoon on level 3. You tell the studio chat. DSBJ.', 3.4);
        },
      },
    });
  }

  // ================================================================ umbrellas: one opens them indoors at one's own risk
  {
    const [x, z] = se(10.2, 1.15),
      b = new Build();
    b.surface('metal')
      .lathe(
        '#5b6163',
        [
          [0.17, 0],
          [0.18, 0.006],
          [0.165, 0.46],
          [0.172, 0.47],
          [0.158, 0.46],
          [0.172, 0.012],
          [0, 0.01],
        ],
        0,
        0,
        0,
      )
      .add(new T.TorusGeometry(0.168, 0.009, 10, 40), '#c9cdca', 0, 0.47, 0, 0, PI / 2);
    k.hall.copy(b, x, F0, z);
    ctx.disc(x, z, 0.19, 0, 0.02, false);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      ctx.box(
        x + Math.cos(a) * 0.17 - 0.015,
        x + Math.cos(a) * 0.17 + 0.015,
        z + Math.sin(a) * 0.17 - 0.015,
        z + Math.sin(a) * 0.17 + 0.015,
        0,
        0.5,
      );
    }
    const COL = [
      ['#23282a', '#23282a'],
      ['#2f78b4', '#9cc3e0'],
      ['#7fae3a', '#f4f1ea'],
      ['#23282a', '#2c3134'],
    ];
    const closed = (i) => {
        const q = new Build();
        q.surface('metal')
          .bar('#c9cdca', [0, 0.02, 0], [0, 0.82, 0], 0.005, 8)
          .surface('fabric')
          .sheet(
            COL[i][0],
            new T.Matrix4(),
            low ? 12 : 32,
            low ? 4 : 12,
            (u, v, o) => {
              const a = u * PI * 2,
                r = 0.012 + 0.02 * Math.sin(v * PI) ** 0.6 + 0.004 * Math.sin(a * 8 + v * 7) * Math.sin(v * PI);
              o.set(Math.sin(a) * r, 0.05 + v * 0.55, Math.cos(a) * r);
            },
            { loop: true },
          )
          .surface('timber')
          .tube(
            '#7a4a2c',
            [
              [0, 0.8, 0],
              [0, 0.88, 0],
              [0, 0.915, 0.03],
              [0, 0.9, 0.065],
              [0, 0.865, 0.072],
            ],
            0.0095,
            { seg: 10 },
          );
        return q;
      },
      opened = (i) => {
        const q = new Build();
        q.surface('metal').bar('#c9cdca', [0, -0.82, 0], [0, 0.03, 0], 0.005, 8);
        q.surface('fabric');
        const n = low ? 24 : 64;
        for (let s = 0; s < 8; s++)
          q.sheet(
            COL[i][s % 2],
            new T.Matrix4(),
            low ? 3 : 8,
            low ? 5 : 14,
            (u, v, o) => {
              const a = ((s + u) / 8) * PI * 2,
                e = 1 - 0.07 * Math.sin(u * PI) * v,
                r = v * 0.5 * e;
              o.set(Math.sin(a) * r, 0.02 - 0.23 * v * v - 0.012 * Math.sin(u * PI) * v, Math.cos(a) * r);
            },
            { both: true },
          );
        void n;
        q.surface('metal');
        for (let s = 0; s < 8; s++) {
          const a = (s / 8) * PI * 2;
          q.bar('#8f9693', [0, -0.18, 0], [Math.sin(a) * 0.27, -0.06, Math.cos(a) * 0.27], 0.0022, 4);
        }
        q.surface('timber').tube(
          '#7a4a2c',
          [
            [0, -0.8, 0],
            [0, -0.88, 0],
            [0, -0.915, 0.03],
            [0, -0.9, 0.065],
            [0, -0.865, 0.072],
          ],
          0.0095,
          { seg: 10 },
        );
        return q;
      };
    for (let i = 0; i < (low ? 2 : 4); i++) {
      const a = i * 1.6,
        m = closed(i).mesh(mat);
      let op = null,
        on = false;
      G.add(m);
      const base = m.geometry,
        t = ctx.thing({
          mesh: m,
          at: [x + Math.cos(a) * 0.085, F0 + 0.012, z + Math.sin(a) * 0.085],
          r: a,
          mass: 0.5,
          kind: 'umbrella',
          stuff: 'cloth',
          name: 'umbrella',
          size: [0.06, 0.92, 0.06],
          stays: true,
          hold: { at: [-0.25, 1.15, 0.22] },
          useText: 'Open',
          use: async (api, q) => {
            on = !on;
            op ??= opened(i).geo(true);
            q.mesh.geometry = on ? op : base;
            q.o.useText = on ? 'Close' : 'Open';
            q.o.hold = on ? { at: [-0.2, 2.02, 0.12] } : { at: [-0.25, 1.15, 0.22] };
            q.pose = null;
            snd('cloth', null, 1, on ? 0.7 : 1.2);
            snd('click', null, 0.7);
            if (on && ctx.ceilAt(api.P.x, api.P.z, api.P.y) < 1e6) {
              const f = around(api.P.x, api.P.y, api.P.z, 7)[0];
              say(f, pick(['Indoors?! You want bad luck, is it?', 'Is the roof leaking?', 'Eh, poke my eye.']), 'startled', 2.2);
            }
          },
        });
      void t;
    }
  }

  // ================================================================ bean bags under the well: lie back and look up the stair
  {
    const COL = ['#a8c62a', '#c8305f', '#efe9db'],
      at = [
        [0.0, 9.7],
        [1.5, 10.2],
        [0.6, 11.3],
      ];
    for (let i = 0; i < (low ? 2 : 3); i++) {
      const [x, z] = at[i],
        b = beanbag(new Build(), COL[i], low);
      const m = b.mesh(mat),
        g = new T.Group();
      g.add(m);
      {
        const sh = blob(0.62, 0.62);
        sh.position.y = 0.015;
        g.add(sh); /* soft patch on the floor, goes along when the bag is pushed */
      }
      G.add(g);
      let st = 0,
        y = 1,
        v = 0;
      const r = PI + (i - 1) * 0.5,
        bag = ctx.pushable({
          mesh: g,
          at: [x, F0, z],
          r,
          size: [0.9, 0.36, 0.9],
          mass: 9,
          wheels: false,
          stuff: 'cloth',
          name: 'bean bag',
        });
      ctx.seat({
        at: [x, F0, z],
        h: r,
        height: 0.2,
        kind: 'sofa',
        rides: bag,
        scoot: false,
        on: {
          sit: (h, api) => {
            st = 1;
            for (const w of [0, 130, 280, 430]) setTimeout(() => snd('foam', [x, 0.3, z], 0.8, 0.65), w);
            if (once(api, 'well')) {
              const hr = api.hour % 24;
              gain(api, 'well', { sanity: 4 });
              api.toast(
                hr > 10.5 && hr < 14.5
                  ? 'Look up. Sun straight down the well, the stair like a section drawing.'
                  : 'Look up. The stair goes round, the sky stands still.',
                3.6,
              );
              api.flag('ccLight', 1);
            }
          },
          up: () => {
            st = 0;
            snd('foam', [x, 0.3, z], 0.5, 0.6);
          },
        },
      });
      ctx.update((dt) => {
        const to = st ? 0.62 : 1;
        if (y === to && v === 0) return;
        v += ((to - y) * (st ? 90 : 14) - v * (st ? 13 : 5)) * dt;
        y += v * dt;
        if (Math.abs(to - y) < 0.002 && Math.abs(v) < 0.01) {
          y = to;
          v = 0;
        }
        m.scale.set(1 + (1 - y) * 0.4, y, 1 + (1 - y) * 0.4);
      });
    }
  }
  // sofas, timber steps at the white columns, benches, stools
  ISLE.forEach(([x, z, r]) => {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * PI * 2 + 0.3,
        px = x + Math.cos(a) * (r - 0.26),
        pz = z + Math.sin(a) * (r - 0.26);
      ctx.seat({ at: [px, F0, pz], h: Math.atan2(Math.cos(a), Math.sin(a)), height: 0.44, kind: 'sofa', when: taken(px, 0, pz) });
    }
  });
  FUN.forEach(([x, z, r0]) => {
    const a0 = z > 15 ? 2.6 : x < 0 ? -1.2 : -1.7;
    for (let i = 0; i < 4; i++) {
      const p = a0 + ((i + 0.5) / 4) * 2.5,
        d = r0 + 0.52;
      ctx.seat({
        at: [x + Math.cos(p) * d, F0, z + Math.sin(p) * d],
        h: Math.atan2(Math.cos(p), Math.sin(p)),
        height: 0.45,
        kind: 'bench',
      });
    }
  });
  BEN.forEach(([x, z, r], i) => {
    for (const s of [-1, 0, 1]) {
      const p = q2(x, z, r, s * 0.6, 0);
      ctx.seat({
        at: [p[0], RY, p[1]],
        h: i === 2 ? r + PI : i === 3 ? r : r + PI,
        height: 0.47,
        kind: 'bench',
        when: taken(p[0], RY, p[1]),
      });
    }
  });
  // a tally counter somebody left on the lime sofa's table: click it whenever someone crosses
  {
    const b = new Build();
    b.surface('metal')
      .rbox('#c9cdca', 0, 0, 0, 0.05, 0.045, 0.058, 0.014)
      .cyl('#8f9693', 0, 0.044, -0.012, 0.0085, 0.012, 0.0085, 16)
      .add(new T.TorusGeometry(0.014, 0.0025, 8, 22), '#8f9693', 0.036, 0.02, 0, 0, PI / 2);
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 48;
    const g = cv.getContext('2d'),
      tx = new T.CanvasTexture(cv);
    let n = 0;
    const draw = () => {
      g.fillStyle = '#14181a';
      g.fillRect(0, 0, 128, 48);
      g.fillStyle = '#f4f1ea';
      g.font = '700 38px "Courier New", monospace';
      g.textAlign = 'center';
      g.fillText(String(n).padStart(4, '0'), 64, 37);
      tx.needsUpdate = true;
    };
    draw();
    const m = b.mesh(metal),
      f = new T.Mesh(new T.PlaneGeometry(0.034, 0.013), new T.MeshBasicMaterial({ map: tx }));
    f.position.set(0, 0.024, 0.0295);
    m.add(f);
    G.add(m);
    ctx.thing({
      mesh: m,
      at: [-4.9, 0.465, -4.75],
      r: 0.5,
      mass: 0.1,
      kind: 'counter',
      stuff: 'metal',
      name: 'tally counter',
      size: [0.05, 0.056, 0.058],
      hold: { at: [-0.2, 1.36, 0.36] },
      useText: 'Click',
      use: async (api) => {
        n = (n + 1) % 10000;
        draw();
        snd('click', null, 0.9, 1.2);
        api.flag('ccCount', n);
        if (n === 20 && gain(api, 'count', { sanity: 6 }))
          api.toast('Twenty people. Most cut the corner by the stair. That is a desire line, write it down.', 4.5);
      },
    });
  }

  // ================================================================ the campus in card: five buttons that one presses, the building lights up
  [
    ['1', '#f3f0e6'],
    ['2', '#f3f0e6'],
    ['3', '#f0953f'],
    ['5', '#f3f0e6'],
    ['cc', '#a8c62a'],
  ].forEach(([n, c], i) => {
    const x = MT[0] - 0.44 + i * 0.22,
      z = MT[1] + 0.925,
      b = put(
        new Build()
          .surface('plastic')
          .cyl(c, 0, 0, 0, 0.032, 0.022, 0.029, 28, 0, PI / 2)
          .mesh(shiny),
        x,
        0.755,
        z,
      );
    k.label(n === 'cc' ? 'YOU' : n, x, 0.69, z - 0.0035, 0.08, 0.05, 0, '#f3f4f0', '#23282a');
    ctx.button({
      mesh: b,
      axis: '-z',
      travel: 0.01,
      sound: 'clack',
      name: n === 'cc' ? 'you are here' : `building ${n}`,
      verb: 'press',
      on: {
        press: (h, api) => {
          k.light(n);
          snd('glass', [x, 0.8, z], 0.4, 0.7 + i * 0.12);
          if (
            gain(api, 'model' + n, { sanity: 1 }) &&
            api.flag('gain') &&
            ['1', '2', '3', '5', 'cc'].every((q) => api.flag('gain')['model' + q])
          )
            api.toast('All five lit once. The guide on the tour nods at you.', 3);
          else if (n === '3' && once(api, 'model3')) api.toast('Button 3 is very worn. This is a map to bubble tea, really.', 3);
        },
      },
    });
  });

  // ================================================================ the drinks machine: coin, button, thud, can
  {
    const [x, z] = [-20.6, 6.35],
      CN = [
        ['Chrysanthemum tea', '#e6b04a', '#6b3d22'],
        ['Soya milk', '#f4f1ea', '#4f9c93'],
        ['Winter melon', '#4e7a35', '#f3f0e6'],
        ['Something blue', '#2f78b4', '#f2c24b'],
      ];
    let left = 0;
    CN.forEach(([name, a, b2], i) => {
      const u = i % 4,
        bt = put(
          new Build().surface('plastic').rbox(a, 0, 0, 0, 0.05, 0.034, 0.016, 0.006).mesh(shiny),
          x + 0.31,
          1.5 - i * 0.07,
          z + 0.378,
        );
      void u;
      ctx.button({
        mesh: bt,
        axis: '-z',
        travel: 0.006,
        name,
        verb: 'buy',
        on: {
          press: async (h, api) => {
            const S = game()?.S;
            if (S.cash < 1.8) {
              api.sfx('bad');
              api.toast('$1.80. The machine returns your last coin. Even it feels bad.', 3);
              return;
            }
            if (left) return;
            left = 1;
            api.fx({ cash: -1.8 });
            snd('click', [x, 1, z], 0.6);
            await go(0.5, () => {});
            snd('metal', [x, 0.4, z], 1, 0.7);
            snd('thud', [x, 0.3, z], 0.8);
            left = 0;
            const q = new Build();
            q.surface('metal')
              .lathe(
                '#d9dcda',
                [
                  [0.026, 0],
                  [0.03, 0.006],
                  [0.0325, 0.012],
                ],
                0,
                0,
                0,
              )
              .surface('plastic')
              .lathe(
                a,
                [
                  [0.0325, 0.012],
                  [0.0325, 0.104],
                ],
                0,
                0,
                0,
              )
              .lathe(
                b2,
                [
                  [0.0328, 0.035],
                  [0.0328, 0.07],
                ],
                0,
                0,
                0,
              )
              .surface('metal')
              .lathe(
                '#d9dcda',
                [
                  [0.0325, 0.104],
                  [0.027, 0.114],
                  [0.027, 0.118],
                  [0.024, 0.116],
                  [0, 0.115],
                ],
                0,
                0,
                0,
              )
              .box('#b9bfbc', 0.004, 0.116, 0, 0.016, 0.0014, 0.009);
            let sips = 4;
            const t = ctx.thing({
              mesh: q.mesh(mat),
              at: [x, 0.42, z + 0.52],
              shape: 'cyl',
              size: [0.065, 0.118, 0.065],
              mass: 0.34,
              kind: 'can',
              stuff: 'metal',
              name,
              stays: true,
              awake: true,
              useText: 'Open',
              use: async (ap, me) => {
                if (sips === 4) {
                  snd('spark', null, 0.8, 0.8);
                  snd('click', null, 0.8);
                  me.o.useText = 'Drink';
                  sips = 3;
                  return;
                }
                if (sips <= 0) {
                  snd('metal', null, 0.4, 1.4);
                  return;
                }
                sips--;
                snd('pour', null, 0.35, 1.2);
                ap.fx({ energy: 2 });
                if (sips === 0) {
                  me.name = 'empty can';
                  me.o.useText = 'Shake';
                  gain(ap, 'can', { sanity: 2 }, 2);
                }
              },
            });
            cans.push(t);
            if (cans.length > 4) cans.shift().remove();
          },
        },
      });
    });
    const cans = [];
    for (let i = 0; i < 3; i++) {
      const p = sw(14.7, 0.75),
        D1 = [0.733, 0.681],
        px = p[0] + D1[0] * (i * 0.5 - 0.2) * 0.98,
        pz = p[1] + D1[1] * (i * 0.5 - 0.2) * 0.98;
      ctx.slot({
        at: [px, 0.84, pz],
        r: 0.3,
        accepts: (t) =>
          ['can', 'boba', 'paper', 'flyer', 'note', 'cup', 'bottle'].includes(t.kind) && !t.lib && !t.spout && t.name !== 'watering can',
        swallow: true,
        name: ['paper', 'cans', 'the rest'][i],
        sound: i === 1 ? 'metal' : 'plastic',
        on: {
          put: (t, api) => {
            const right =
              (i === 0 && /paper|flyer|note/.test(t.kind)) || (i === 1 && t.kind === 'can') || (i === 2 && /boba|cup/.test(t.kind));
            if (right) gain(api, 'bin', { sanity: 1 }, 3);
            api.toast(right ? 'Right bin. A small, private victory.' : 'Wrong bin. The bin says nothing. You know.', 2.2);
          },
        },
      });
    }
  }

  // ================================================================ lost and found: things in an open crate
  {
    const p = (a, d) => q2(...CT, -2.4 + a, 0.1 + d),
      b = new Build();
    b.surface('timber');
    for (const s of [-1, 1]) {
      b.box('#c99a64', 0, 0, s * 0.15, 0.44, 0.17, 0.014).box('#c99a64', s * 0.213, 0, 0, 0.014, 0.17, 0.29);
    }
    b.box('#b98a58', 0, 0, 0, 0.42, 0.012, 0.29);
    const q0 = p(0, 0);
    k.hall.copy(b, q0[0], 1.07, q0[1], CT[2]);
    for (const [a, d, w, h] of [
      [0, 0.15, 0.44, 0.02],
      [0, -0.15, 0.44, 0.02],
      [0.213, 0, 0.02, 0.29],
      [-0.213, 0, 0.02, 0.29],
    ]) {
      const q = p(a, d);
      ctx.rbox(q[0], q[1], w, h, CT[2], 1.06, 1.24, false);
    }
    const T1 = (m, a, d, y, o) => {
      const q = p(a, d);
      G.add(m);
      return ctx.thing({ mesh: m, at: [q[0], y, q[1]], r: CT[2] + (o.r ?? 0), stays: true, ...o });
    };
    {
      const m = new Build().surface('plastic');
      for (let i = 0; i < 3; i++) m.box(['#f4f1ea', '#e4532d', '#2f78b4'][i], 0, 0.006, 0, 0.3, 0.011, 0.019, 0, i * 2.094);
      T1(m.mesh(mat), 0.0, 0.05, 1.085, {
        mass: 0.08,
        kind: 'ruler',
        name: 'scale ruler',
        size: [0.3, 0.022, 0.022],
        r: 0.2,
        on: {
          grab: (t, api) => {
            if (once(api, 'ruler')) {
              api.toast('Your initials are on the back. You lost it in week 2 and blamed everybody.', 4);
              if (!api.flag('ccRuler')) {
                api.flag('ccRuler', 'mine');
                api.fx({ sanity: 4 });
              }
            }
          },
        },
      });
    }
    {
      const m = new Build()
        .surface('fabric')
        .sheet(
          '#e9e6de',
          new T.Matrix4(),
          low ? 12 : 30,
          low ? 6 : 14,
          (u, v, o) => {
            const a = u * PI * 2,
              z = Math.cos(a),
              w = 0.045 - 0.008 * z,
              h = 0.05 + (z < -0.1 ? 0.045 : 0) * (1 - v) * 0;
            o.set(Math.sin(a) * w * (1 - 0.3 * v), v * (0.052 + 0.04 * Math.max(0, -z)), z * 0.13 * (1 - 0.12 * v));
            void h;
          },
          { loop: true, both: true },
        )
        .surface('plastic')
        .prism(
          '#c8472f',
          Array.from({ length: 20 }, (_, i) => {
            const a = (i / 20) * PI * 2;
            return [Math.sin(a) * (0.048 - 0.008 * Math.cos(a)), Math.cos(a) * 0.134];
          }),
          0,
          -0.012,
          0,
          0.016,
        )
        .surface('fabric')
        .rbox('#e9e6de', 0, 0.03, 0.03, 0.05, 0.03, 0.1, 0.012);
      T1(m.mesh(mat), -0.12, -0.03, 1.1, {
        mass: 0.3,
        kind: 'shoe',
        name: 'single shoe',
        size: [0.096, 0.1, 0.27],
        r: 1.2,
        on: {
          throw: (t, api) => {
            if (once(api, 'shoe')) api.toast('Somewhere on campus somebody is hopping.', 2.6);
          },
        },
      });
    }
    {
      const m = new Build()
        .surface('plastic')
        .tube(
          '#d9718c',
          Array.from({ length: 13 }, (_, i) => {
            const a = (PI * i) / 12;
            return [Math.cos(a) * 0.022, 0.006, -Math.sin(a) * 0.026];
          }),
          0.004,
          { seg: 8 },
        )
        .surface('metal')
        .tube(
          '#d9dcda',
          Array.from({ length: 9 }, (_, i) => {
            const a = (PI * i) / 8;
            return [Math.cos(a) * 0.024, 0.0065, -Math.sin(a) * 0.029];
          }),
          0.0009,
          { seg: 5 },
        );
      T1(m.mesh(mat), 0.13, -0.05, 1.085, {
        mass: 0.01,
        kind: 'retainer',
        stuff: 'plastic',
        name: "somebody's retainer",
        size: [0.056, 0.012, 0.03],
        on: {
          grab: (t, api) => {
            if (once(api, 'retainer')) {
              api.fx({ sanity: -1 });
              api.toast('You touched it. With your hand. The hand you eat with.', 3);
            }
          },
        },
      });
    }
  }

  // ================================================================ roof: the swing
  {
    const X = -15.6,
      Z = 10.4,
      R = 0.9,
      H = 2.35,
      B0 = RY + 0.24,
      b = new Build();
    b.surface('timber');
    for (const s of [-1, 1]) for (const q of [-1, 1]) b.bar('#b98d5f', [s * 1.25, 0, q * 0.8], [s * 1.02, H + 0.05, 0], 0.045, 14, 0.04);
    b.bar('#b98d5f', [-1.25, H, 0], [1.25, H, 0], 0.05, 18);
    for (const s of [-1, 1]) b.bar('#b98d5f', [s * 1.14, 0.9, -0.48], [s * 1.14, 0.9, 0.48], 0.028, 12);
    k.shell.copy(b, X, B0, Z, R);
    for (const s of [-1, 1])
      for (const q of [-1, 1]) {
        const p = q2(X, Z, R, s * 1.25, q * 0.8);
        ctx.disc(p[0], p[1], 0.06, B0, B0 + 1.4, false);
      }
    const g = put(new T.Group(), X, B0 + H, Z, R, RG),
      LEN = H - 0.52,
      sb = new Build();
    sb.surface('timber')
      .rbox('#c9a26a', 0, -LEN - 0.03, 0, 0.78, 0.035, 0.26, 0.012)
      .surface('fabric');
    for (const s of [-1, 1]) {
      sb.tube(
        '#e9e2cf',
        [
          [s * 0.34, 0, 0],
          [s * 0.345, -LEN * 0.5, 0],
          [s * 0.35, -LEN, 0],
        ],
        0.0095,
        { seg: 10 },
      )
        .ball('#e9e2cf', s * 0.35, -LEN - 0.045, 0, 0.022, 12)
        .add(new T.TorusGeometry(0.055, 0.011, 8, 22), '#e9e2cf', s * 0.34, 0, 0, PI / 2);
    }
    g.add(sb.mesh(mat));
    const S = { a: 0, w: 0, top: 0, t: 0, air: 0 };
    const seat = ctx.seat({
      at: [X, B0, Z],
      h: R,
      height: 0.52,
      kind: 'bench',
      name: 'swing',
      verb: 'swing',
      on: {
        sit: (h, api) => {
          S.w += 0.5;
          if (once(api, 'swinghow'))
            api.toast(ctx.ui?.touch ? 'Push off at the back of each swing.' : 'E pushes off. Best at the back of each swing.', 3.4);
        },
        up: (h, api) => {
          const deg = Math.abs(S.a) * 57;
          if (deg > 34) {
            api?.toast(
              pick([
                'You land. The knees file a report.',
                'A nine. The East judge says eight.',
                'Uncle Bala pretends he did not see that.',
              ]),
              2.6,
            );
            snd('thud', null, 0.8);
          }
        },
      },
    });
    const pushOff = (api) => {
      const back = -Math.sign(S.w || 1) * S.a,
        good = S.a < 0 ? S.w > -0.4 : S.w > 0.3;
      S.w += (good ? 0.75 : 0.22) * (S.w >= -0.05 ? 1 : 0.4);
      void back;
      snd('whoosh', null, 0.5, good ? 1.1 : 0.8);
      snd('scrape', null, 0.3);
      void api;
    };
    ctx.spot({
      id: 'cc-swing',
      at: [X, RY, Z],
      r: 1.6,
      text: 'Push off',
      when: () => ctx.hands?.seat === seat,
      act: async (api) => {
        pushOff(api);
      },
    });
    const plank = sb && g.children[0];
    ctx.button({
      mesh: plank,
      axis: '-z',
      travel: 0,
      sound: false,
      name: 'swing',
      verb: 'push',
      when: () => ctx.hands?.seat !== seat,
      on: {
        press: (h, api) => {
          const P = api.P,
            f = (X - P.x) * Math.sin(R) + (Z - P.z) * Math.cos(R);
          S.w += f > 0 ? 1.1 : -1.1;
          snd('whoosh', [X, B0 + 1, Z], 0.6);
        },
      },
    });
    const p0 = V();
    ctx.update((dt, t, P) => {
      if (Math.abs(P.x - X) + Math.abs(P.z - Z) > 60) return;
      const on = ctx.hands?.seat === seat;
      if (!on && Math.abs(S.a) < 0.004 && Math.abs(S.w) < 0.004) {
        if (S.a) {
          S.a = S.w = 0;
          g.rotation.set(0, R, 0, 'YXZ');
        }
        if (Math.hypot(P.x - X, P.z - Z) < 0.5 && P.v > 0.5 && Math.abs(P.y - B0) < 0.4) S.w = P.v * 0.4;
        return;
      }
      const n = 3,
        d = dt / n;
      for (let i = 0; i < n; i++) {
        S.w += ((-9.8 / LEN) * Math.sin(S.a) - S.w * (on ? 0.09 : 0.32)) * d;
        S.a += S.w * d;
      }
      S.a = clamp(S.a, -1.25, 1.25);
      g.rotation.set(-S.a, R, 0, 'YXZ');
      const y = -Math.cos(S.a) * LEN,
        f = Math.sin(S.a) * LEN;
      p0.set(X + Math.sin(R) * f, B0 + H + y - 0.49, Z + Math.cos(R) * f);
      if (seat.pos) {
        seat.pos.copy(p0);
        seat.c?.set(p0.x, p0.y + 0.5, p0.z);
      }
      if (S.w * S.pw < 0 && Math.abs(S.a) > 0.12) snd('creak', [X, B0 + H, Z], clamp(Math.abs(S.a) * 0.5, 0.05, 0.4), 0.8);
      S.pw = S.w;
      if (on) {
        S.top = Math.max(S.top, Math.abs(S.a));
        const api = api0();
        if (S.top > 0.85 && api && gain(api, 'swing', { sanity: 9 }))
          api.toast('Higher than the railing. For half a second you weigh nothing.', 3.4);
      }
    });
  }

  // ---- the throwing game: a board with a hole, four little bags
  {
    const X = -3.2,
      Z = 26.4,
      R = PI + 0.06,
      B0 = RY + 0.24,
      L = 1.1,
      W2 = 0.6,
      b = new Build(),
      tilt = 0.17,
      hole = [0, 0.32];
    const face = new T.Shape();
    face.moveTo(-W2 / 2, -L / 2);
    face.lineTo(W2 / 2, -L / 2);
    face.lineTo(W2 / 2, L / 2);
    face.lineTo(-W2 / 2, L / 2);
    face.closePath();
    const hp = new T.Path();
    hp.absarc(hole[0], hole[1], 0.085, 0, PI * 2, true);
    face.holes.push(hp);
    const bg = new T.ExtrudeGeometry(face, { depth: 0.022, bevelEnabled: false, curveSegments: low ? 14 : 40 });
    b.surface('timber')
      .add(bg, '#d9b27a', 0, 0.16, 0, 0, -PI / 2 + tilt)
      .surface('plastic');
    const on = (a, d, h = 0) => [
      a,
      0.16 + d * Math.sin(tilt) + (0.022 + h) * Math.cos(tilt),
      -d * Math.cos(tilt) + (0.022 + h) * Math.sin(tilt),
    ];
    for (const [r0, c] of [
      [0.115, '#c8305f'],
      [0.16, '#f4f1ea'],
      [0.205, '#c8305f'],
    ]) {
      const s = new T.RingGeometry(r0 - 0.028, r0, low ? 24 : 56);
      const p = on(hole[0], hole[1], 0.0008);
      b.add(s, c, ...p, 0, -PI / 2 + tilt);
    }
    b.surface('timber')
      .box('#b98d5f', -W2 / 2 + 0.015, 0, 0, 0.03, 0.12, L * 0.96)
      .box('#b98d5f', W2 / 2 - 0.015, 0, 0, 0.03, 0.12, L * 0.96)
      .box('#b98d5f', 0, 0, -L / 2 + 0.03, W2, 0.24, 0.03);
    k.shell.copy(b, X, B0, Z, R);
    for (let i = 0; i < 5; i++) {
      const d = -L / 2 + ((i + 0.5) * L) / 5,
        p = q2(X, Z, R, 0, -d);
      ctx.rbox(p[0], p[1], W2, L / 5, R, B0, B0 + 0.165 + d * Math.sin(tilt) + 0.022, false);
    }
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 128;
    const g = cv.getContext('2d'),
      tx = new T.CanvasTexture(cv);
    tx.colorSpace = T.SRGBColorSpace;
    let pts = 0,
      best = 0,
      thrown = 0;
    const draw = () => {
      g.fillStyle = '#1f3a2c';
      g.fillRect(0, 0, 256, 128);
      g.fillStyle = '#f4f1ea';
      g.textAlign = 'left';
      g.font = '800 26px Archivo, Arial';
      g.fillText('NOW', 20, 44);
      g.fillText('BEST', 146, 44);
      g.font = '850 62px Archivo, Arial';
      g.fillText(String(pts), 20, 106);
      g.fillText(String(best), 146, 106);
      tx.needsUpdate = true;
    };
    draw();
    const sp = q2(X, Z, R, 0.62, -0.4),
      sm = put(
        new Build()
          .surface('timber')
          .rbox('#b98d5f', 0, 0, 0, 0.05, 0.75, 0.05, 0.01)
          .rbox('#b98d5f', 0, 0.72, 0, 0.46, 0.25, 0.03, 0.008)
          .mesh(mat),
        sp[0],
        B0,
        sp[1],
        R,
        RG,
      ),
      sf = new T.Mesh(new T.PlaneGeometry(0.42, 0.21), new T.MeshStandardMaterial({ map: tx, roughness: 0.9 }));
    sf.position.set(0, 0.845, 0.0165);
    sm.add(sf);
    ctx.disc(sp[0], sp[1], 0.05, B0, B0 + 0.9, false);
    const home = q2(X, Z, R, 0, 4.7),
      bags = [0, 1, 2, 3].map((i) => {
        const m = new Build()
          .surface('fabric')
          .pillow(i % 2 ? '#2f78b4' : '#e4532d', 0, 0, 0, 0.13, 0.042, 0.13, { pinch: 0.04, wrinkle: 0.02 })
          .mesh(mat);
        RG.add(m);
        const t = ctx.thing({
          mesh: m,
          at: [home[0] - 0.24 + i * 0.16, B0, home[1]],
          r: i * 0.7,
          mass: 0.35,
          kind: 'bean bag',
          stuff: 'cloth',
          name: 'bean bag',
          size: [0.12, 0.04, 0.12],
          bounce: 0.02,
          grip: 1.1,
          stays: true,
          on: {
            throw: () => {
              t.air = true;
            },
            rest: (q, api) => land(q, api),
          },
        });
        return t;
      });
    function land(t, api) {
      if (!t.air) return;
      t.air = false;
      const dx = t.at.x - X,
        dz = t.at.z - Z,
        c = Math.cos(R),
        s = Math.sin(R),
        a = c * dx - s * dz,
        d = s * dx + c * dz,
        P = api?.P;
      if (P && Math.hypot(P.x - X, P.z - Z) < 2.6) {
        if (once(api, 'cornfoot')) api.toast('From further back. The line is where the bags were.', 2.8);
        return;
      }
      thrown++;
      let n = 0;
      if (Math.hypot(a - hole[0], -d - hole[1]) < 0.115) n = 3;
      else if (Math.abs(a) < W2 / 2 + 0.04 && Math.abs(d) < L / 2 + 0.05) n = 1;
      pts += n;
      if (n === 3) {
        snd('thud', t.at, 1, 0.7);
        snd('glass', t.at, 0.5);
        api?.toast(pick(['In the hole. Three.', 'Clean. Three points.', 'Nobody saw. Do it again.']), 1.8);
        setTimeout(() => t.goHome(), 500);
      } else if (n) snd('wood', t.at, 0.7);
      if (thrown >= 4) {
        thrown = 0;
        best = Math.max(best, pts);
        draw();
        if (pts >= 5 && api) gain(api, 'cornhole', { sanity: 6 });
        setTimeout(() => {
          pts = 0;
          draw();
          for (const b2 of bags) if (!b2.held) b2.goHome();
        }, 3200);
      } else draw();
    }
  }

  // ---- a tap by the chilli boxes, a second can, pots to water
  {
    const X = -6.2,
      Z = 20.75,
      b = new Build();
    b.surface('metal')
      .cyl('#8f9693', 0, 0, 0, 0.022, 0.72, 0.022, 16)
      .tube(
        '#8f9693',
        [
          [0, 0.7, 0],
          [0, 0.76, 0.02],
          [0, 0.76, 0.1],
          [0, 0.71, 0.13],
        ],
        0.014,
        { seg: 12 },
      )
      .surface('concrete')
      .rbox('#c9cdc6', 0, 0, 0.1, 0.36, 0.05, 0.4, 0.02);
    k.shell.copy(b, X, RY, Z, PI / 2 + 0.6);
    ctx.disc(X, Z, 0.05, RY, RY + 0.8, false);
    const r = PI / 2 + 0.6,
      out = q2(X, Z, r, 0, 0.13),
      h = put(
        new Build()
          .surface('metal')
          .rbox('#e4532d', 0, 0, 0, 0.085, 0.014, 0.02, 0.006)
          .cyl('#c9cdca', 0, -0.03, 0, 0.008, 0.035, 0.008, 12)
          .mesh(shiny),
        ...((p) => [p[0], RY + 0.8, p[1]])(q2(X, Z, r, 0, 0.05)),
        r,
        RG,
      ),
      tap = ctx.knob({ mesh: h, axis: 'y', turn: 1.6, name: 'tap' });
    ctx.pour({
      from: { at: [out[0], RY + 0.7, out[1]], flow: () => tap.value },
      into: ['wateringcan', 'pot', 'cup'],
      color: '#a9cdd8',
      rate: 0.32,
    });
    const cb = new Build();
    cb.lathe(
      '#e6b04a',
      [
        [0.075, 0],
        [0.082, 0.006],
        [0.074, 0.14],
        [0.064, 0.152],
        [0.056, 0.152],
        [0.066, 0.138],
        [0.074, 0.01],
        [0, 0.008],
      ],
      0,
      0,
      0,
    )
      .tube(
        '#e6b04a',
        [
          [0, 0.03, 0.07],
          [0, 0.085, 0.14],
          [0, 0.165, 0.2],
        ],
        (t) => 0.013 - t * 0.004,
        { seg: 10 },
      )
      .lathe(
        '#e6b04a',
        [
          [0.007, 0],
          [0.024, 0.018],
          [0.024, 0.021],
          [0, 0.023],
        ],
        0,
        0.16,
        0.197,
        { rx: 0.9 },
      )
      .tube(
        '#b98228',
        [
          [0, 0.14, 0.03],
          [0, 0.215, 0],
          [0, 0.185, -0.075],
          [0, 0.075, -0.078],
        ],
        0.0075,
        { seg: 8 },
      );
    RG.add(cb.mesh(shiny));
    const c2 = q2(X, Z, r, 0.35, 0.25),
      can = ctx.thing({
        mesh: RG.children.at(-1),
        at: [c2[0], RY, c2[1]],
        shape: 'cyl',
        size: [0.16, 0.2, 0.16],
        mass: 1,
        kind: 'wateringcan',
        stuff: 'metal',
        name: 'watering can',
        spout: [0, 0.175, 0.21],
        volume: 1.4,
        stays: true,
      });
    can.level = 0;
    for (let i = 0; i < (low ? 2 : 4); i++) {
      const m = new Build();
      m.lathe(
        '#b5683f',
        [
          [0.07, 0],
          [0.075, 0.005],
          [0.095, 0.15],
          [0.105, 0.15],
          [0.105, 0.175],
          [0.095, 0.175],
          [0.093, 0.155],
          [0, 0.155],
        ],
        0,
        0,
        0,
      ).cyl('#4a3526', 0, 0.15, 0, 0.09, 0.006, 0.09, 20);
      const l = new Build().surface('fabric');
      for (let j = 0; j < (low ? 7 : 16); j++) {
        const a = j * 2.4;
        l.sheet(
          ['#5d9a3c', '#7fae4a', '#4c8a4a'][j % 3],
          Build.at(0, 0.05 + j * 0.016, 0, a),
          low ? 3 : 7,
          low ? 2 : 4,
          (u, v, o) => {
            const s = Math.sin(u * PI) ** 0.7 * 0.03;
            o.set((v - 0.5) * s * 2, 0.045 * Math.sin(u * 2.1) + Math.abs(v - 0.5) * 0.02, 0.008 + u * 0.095);
          },
          { both: true },
        );
      }
      l.surface().tube(
        '#6f8f3a',
        [
          [0, 0, 0],
          [0.006, 0.12, 0.004],
          [0, 0.3, 0],
        ],
        0.0045,
        { seg: 7 },
      );
      for (let j = 0; j < 7; j++)
        l.lathe(
          '#d5271e',
          [
            [0.0005, -0.05],
            [0.007, -0.016],
            [0.0078, 0],
            [0, 0.004],
          ],
          Math.cos(j * 1.7) * 0.06,
          0.15 + j * 0.02,
          Math.sin(j * 1.7) * 0.06,
        );
      const pm = m.mesh(mat),
        lm = l.mesh(mat);
      lm.position.y = 0.155;
      lm.scale.setScalar(0.8);
      pm.add(lm);
      RG.add(pm);
      const t = ctx.thing({
        mesh: pm,
        at: [-5.9 + (i % 2) * 0.45, RY, 23.6 + (i >> 1) * 0.45],
        shape: 'cyl',
        size: [0.21, 0.42, 0.21],
        mass: 2.2,
        kind: 'pot',
        stuff: 'ceramic',
        name: 'chilli',
        fill: false,
        stays: true,
        volume: 0.9,
      });
      let now = 0.8;
      ctx.update((dt) => {
        const to = 0.8 + Math.min(0.8, t.level ?? 0) * 0.38;
        if (Math.abs(now - to) < 0.002) return;
        now += (to - now) * Math.min(1, dt * 1.5);
        lm.scale.setScalar(now);
      });
    }
  }
  void metal;
  void glowM;
}
