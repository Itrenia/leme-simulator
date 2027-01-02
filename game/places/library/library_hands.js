// What the hands do in the library: books out of the shelves and back, returns machine, kiosk, scanner, date stamp, sliding doors and dimmers of the
// discussion rooms, whiteboard, word magnets, bean bags, swivel chairs, kick stool, plug and socket, turntables, the red thing, the rope. And: how loud one is.
import * as T from '../../engine/three.module.min.js';
import { Build, painted } from '../../engine/kit.js';
import { TITLES, SUBJECT, MONO, OVERDUE, HIDDEN, printPage } from './library_books.js';
import { read } from './library_reader.js';
import { chess } from './library_chess.js';
import {
  gain,
  once,
  today,
  around,
  say,
  sheet,
  cable,
  inspect,
  runner,
  type,
  seeded,
  clamp,
  pick,
  closeup,
  farCull,
  beanbag,
} from '../centre/centre_close.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  PI = Math.PI,
  game = () => globalThis.__leme;

export function LIBRARY_HANDS(ctx, k) {
  const {
      G,
      B,
      C,
      D,
      K,
      W,
      WW,
      FT,
      T1,
      RA,
      EX,
      EZ,
      F0,
      RN,
      poly,
      chairs,
      setChair,
      easyM,
      studs,
      warm,
      inside,
      MODELS,
      model,
      magF,
      folk,
      own,
    } = k,
    low = ctx.low,
    fine = !low,
    go = runner(ctx),
    mat = warm(painted({ roughness: 0.6 }, 0.12)),
    shiny = warm(painted({ roughness: 0.3 }, 0)),
    metal = painted({ roughness: 0.3, metalness: 0.7 }, 0.05);
  const snd = (n, at, l = 0.6, p = 1) => ctx.hands?.sound?.(n, at, l, p),
    add = (m, x, y, z, r = 0) => {
      m.position.set(x, y, z);
      m.rotation.y = r;
      G.add(m);
      return m;
    },
    on = (f, u, v) => f.at(u, v),
    glow = (c) => new T.MeshBasicMaterial({ color: c }),
    api0 = () => game()?.api,
    inLib = (P) => P.y < 4 && poly.some((p) => inside(p, P.x, P.z));
  const PREC = { rain: 'one big gutter', salt: 'the 40 cm gap', ramp: 'the nine minute ramp' };

  // ================================================================ how loud one is. A lamp with an ear hangs over the desk
  const N = { v: 0, strikes: 0, cool: 0, calm: 0, air: false, warned: 0 },
    loud = (a) => {
      if (inLib(api0()?.P ?? { x: 0, y: 99, z: 0 })) N.v = Math.min(1.5, N.v + a * (shutIn() ? 0.12 : 1));
    };
  const EAR = [EX - 2.2, 2.35, EZ - 0.55];
  {
    const b = new Build();
    b.rbox('#f4f2ec', 0, 0, 0, 0.3, 0.86, 0.12, 0.045)
      .rbox('#23282a', 0, 0.05, 0.045, 0.22, 0.76, 0.05, 0.04)
      .bar('#33383b', [0, 0.85, 0], [0, 1.85, 0], 0.012, 8);
    b.tube(
      '#23282a',
      [
        [0.17, 0.62, 0],
        [0.235, 0.7, 0],
        [0.25, 0.58, 0],
        [0.2, 0.5, 0],
        [0.215, 0.38, 0],
        [0.17, 0.3, 0],
      ],
      0.014,
      { seg: 8 },
    );
    const m = b.mesh(mat);
    add(m, ...EAR, -2.3);
    m.castShadow = false;
  }
  const bulbs = new T.InstancedMesh(new T.SphereGeometry(0.066, fine ? 26 : 12, fine ? 16 : 8), new T.MeshBasicMaterial(), 3),
    bc = new T.Color();
  {
    const m = new T.Matrix4(),
      s = Math.sin(-2.3),
      c = Math.cos(-2.3);
    for (let i = 0; i < 3; i++) bulbs.setMatrixAt(i, m.makeTranslation(EAR[0] + s * 0.075, EAR[1] + 0.17 + i * 0.235, EAR[2] + c * 0.075));
    bulbs.instanceMatrix.needsUpdate = true;
    G.add(bulbs);
  }
  const BULB = [
    ['#46d36a', '#123a1c'],
    ['#ffc23d', '#4a3508'],
    ['#ff4a36', '#4a120c'],
  ];
  let lit = -1;
  const shine = (i) => {
    if (lit === i) return;
    lit = i;
    for (let j = 0; j < 3; j++) bulbs.setColorAt(j, bc.set(BULB[j][j === i ? 0 : 1]));
    bulbs.instanceColor.needsUpdate = true;
  };
  shine(0);
  const SHH = ['Shh.', 'Shhh!', 'Library, please.', 'Shhhhh.', 'Eh. Quiet leh.'],
    OUT = [k.out[0], 0, k.out[1], k.out[2]];
  async function shush(api, P) {
    N.cool = 5.5;
    N.strikes++;
    N.calm = 0;
    const h = api.hour % 24,
      L = around(P.x, 0, P.z, 12, (f) => f.o.name && f.o.name !== 'Jun Kai' && f.o.pose !== 'sleep'),
      who = L[0];
    snd('whoosh', who ? [who.x, 1.3, who.z] : null, 0.9, 2.6);
    if (N.strikes < 3 || h < 8 || h > 19) {
      say(who, SHH[N.strikes % SHH.length], who?.p.sit ? 'angry' : 'talk', 1.8);
      if (!who) api.toast('The room itself shushes you.', 2.5);
      return;
    }
    const m = around(EX, 0, EZ, 6, (f) => /Rohani/.test(f.o.name ?? ''))[0];
    if (N.strikes < 5) {
      say(m, N.strikes === 3 ? 'You, in the front. Softer.' : 'One more time and you take a walk, dear.', 'angry', 2.4);
      if (!m) say(who, 'She is looking at you.', 'talk', 2);
      return;
    }
    N.strikes = 0;
    N.v = 0;
    api.sfx('bad');
    await api.fade(() => {
      api.pass(10, false);
      ctx.hands?.stand?.();
      ctx.warp?.({ x: OUT[0], y: OUT[1], z: OUT[2], h: OUT[3] });
    });
    api.fx({ sanity: -3 });
    api.toast('You are outside. "Come back when you are a mouse." Ten minutes gone.', 5);
  }

  // ================================================================ the discussion rooms: a glass leaf that slides, a dimmer, one table lamp
  const pods = [0, 1, 2].map((i) => {
    const u0 = -4.7 + i * 4.6,
      b = new Build(),
      w = 1.66;
    for (const s of [-1, 1]) b.box('#33383b', s * (w / 2 - 0.025), 0.03, 0, 0.05, 2.9, 0.045);
    b.box('#33383b', 0, 0.03, 0, w, 0.09, 0.045)
      .box('#33383b', 0, 2.86, 0, w, 0.07, 0.045)
      .box('#ffffff', 0, 1.25, 0, w - 0.1, 0.14, 0.012)
      .cyl('#c9ced0', -w / 2 + 0.14, 0.82, 0.045, 0.014, 0.6, 0.014, 12)
      .cyl('#c9ced0', -w / 2 + 0.14, 0.82, -0.045, 0.014, 0.6, 0.014, 12);
    for (const y of [0.9, 1.34]) for (const s of [-1, 1]) b.bar('#c9ced0', [-w / 2 + 0.14, y, 0], [-w / 2 + 0.14, y, s * 0.045], 0.008, 8);
    for (const x of [-0.6, 0.6]) b.cyl('#8b9296', x, 2.94, 0, 0.035, 0.03, 0.035, 16, 0, PI / 2);
    const m = b.mesh(metal),
      g = new T.Mesh(new T.BoxGeometry(w - 0.08, 2.75, 0.012), k.glassM);
    g.position.y = 1.48;
    m.add(g);
    const [x, z] = on(D, u0 + 0.92, 3.72);
    add(m, x, F0, z, D.r);
    const solid = ctx.rbox(x, z, w, 0.09, D.r, 0, 2.9, false),
      door = ctx.slider({
        mesh: m,
        axis: 'x',
        min: 0,
        max: 1.58,
        value: 1.58,
        mass: 14,
        solid,
        stuff: 'metal',
        sound: 'metal',
        name: `door of room ${i + 1}`,
        verb: 'slide',
        on: {
          change: (v) => {
            if (i === 1) N.door = v;
          },
        },
      });
    // the long lamp and its dial by the door
    const lm = glow('#fff2da'),
      bar = new T.Mesh(new T.BoxGeometry(2, 0.05, 0.1), lm),
      [lx, lz] = on(D, u0 + 2.3, 1.2);
    add(bar, lx, 3.07, lz, D.r);
    ctx.lamp(lx, 2.85, lz, 15, 8, '#ffe3bb', 0.8);
    const lamp = ctx.lamps.at(-1),
      dial = new Build()
        .cyl('#f6f4ee', 0, 0, 0, 0.045, 0.012, 0.045, 28, 0, PI / 2)
        .cyl('#33383b', 0, -0.002, 0.012, 0.026, 0.03, 0.022, 24, 0, PI / 2)
        .box('#e0782c', 0, 0.014, 0.029, 0.005, 0.02, 0.006)
        .mesh(shiny),
      [dx, dz] = on(D, u0 + 0.08, 2.6);
    add(dial, dx, 1.2, dz, D.r + PI / 2);
    const dim = ctx.knob({
      mesh: dial,
      axis: 'z',
      min: 0,
      max: 1,
      value: 0.85,
      turn: 4.4,
      name: 'light',
      on: {
        change: (v) => {
          lm.color.set('#fff2da').multiplyScalar(0.12 + v * 1.05);
          lamp.power = 1 + 26 * v;
        },
      },
    });
    return { u0, door, dim, lamp };
  });
  const podOf = (P) => {
      const dx = P.x - D.at(0, 0)[0],
        dz = P.z - D.at(0, 0)[1],
        c = Math.cos(D.r),
        s = Math.sin(D.r),
        u = c * dx - s * dz,
        v = s * dx + c * dz;
      return v > -0.9 && v < 3.7 ? (pods.find((p) => u > p.u0 && u < p.u0 + 4.6) ?? null) : null;
    },
    shutIn = () => {
      const P = api0()?.P;
      if (!P) return false;
      const p = podOf(P);
      return !!p && p.door.value < 0.16;
    };

  // the whiteboard of room 1
  {
    const [x, z] = on(D, -2.1, -0.815),
      b = new Build()
        .box('#fbfcfb', 0, -0.64, -0.012, 3.06, 1.28, 0.02, 0, 0, 0, 0.004)
        .box('#b9bfc0', 0, -0.68, 0.03, 3.1, 0.03, 0.09)
        .box('#b9bfc0', 0, 0.63, 0, 3.1, 0.03, 0.03);
    ['#22282b', '#c0392b', '#2467a8'].forEach((c, i) => b.bar(c, [0.7 + i * 0.17, -0.64, 0.05], [0.83 + i * 0.17, -0.64, 0.05], 0.009, 10));
    const m = add(b.mesh(shiny), x, 1.63, z, D.r);
    ctx.surface({
      mesh: m,
      w: 3,
      h: 1.22,
      face: 'z',
      tools: ['pen', 'eraser'],
      colors: ['#22282b', '#c0392b', '#2467a8', '#2f8a57'],
      save: 'lib-board',
      name: 'whiteboard',
      reach: 3.4,
      draw: (g, w, h) => {
        g.fillStyle = '#8b9094';
        g.font = `600 ${h * 0.055}px Archivo, Arial`;
        g.fillText('Wipe after use. Yes, you.', w * 0.03, h * 0.94);
        g.globalAlpha = 0.13;
        g.strokeStyle = '#2c5fa8';
        g.lineWidth = h * 0.02;
        g.strokeRect(w * 0.12, h * 0.25, w * 0.24, h * 0.36);
        g.beginPath();
        g.moveTo(w * 0.5, h * 0.3);
        g.lineTo(w * 0.66, h * 0.62);
        g.lineTo(w * 0.86, h * 0.24);
        g.stroke();
        g.globalAlpha = 1;
      },
      on: {
        change: (v, h, api) => {
          if (v > 0.04 && gain(api, 'libboard', { sanity: 4 })) api.toast('Bigger than A1, it finally makes sense.');
        },
      },
    });
  }

  // ================================================================ books
  const libs = new Map(),
    said = {};
  let last = null;
  const wrongs = () => api0()?.flag('libWrong') ?? 0;
  const bookName = (v) => TITLES[v][0],
    R = (t, api) => open(api, t);
  /** X or the button: open what is in the hand. */
  async function open(api, t) {
    const v = t.lib.v,
      m = t.mesh,
      mono = Object.entries(MONO).find((q) => q[1] === v)?.[0],
      buttons = mono ? [['Close it'], ['Use this as my precedent', 'mono', 'main']] : [['Close it', null, 'main']];
    m.visible = false;
    let turned = 0;
    const r = await read(ctx, api, {
      v,
      open: t.lib.page ?? 1,
      buttons,
      turned: (s) => {
        turned++;
        t.lib.page = s;
      },
    });
    m.visible = true;
    if (r === 'mono') choose(api, mono);
    else if (turned > 3 && gain(api, 'libread', { sanity: 3 }, 2))
      api.toast(
        pick([
          'You learn one thing you will not use this week.',
          'Four pages, no phone. New record.',
          'You read the captions. Nobody reads the captions.',
        ]),
      );
    if (turned) api.pass(2 + turned, false);
  }
  function choose(api, m) {
    const had = api.flag('precedent');
    api.flag('precedent', m);
    if (!had) api.S.best.site = Math.min(1, (api.S.best.site ?? 0) + 0.25);
    gain(api, 'libmono', { sanity: 5 });
    api.sfx('good');
    api.toast(had && had !== m ? `New precedent: ${PREC[m]}. Nobody saw anything.` : `You will quote ${PREC[m]} at the crit.`, 4.5);
  }
  const HOLD = { at: [-0.2, 1.16, 0.36], rot: [-0.9, 0, 0.12], yaw: PI },
    bookThing = (o, lib) => {
      const t = ctx.thing({
        mass: 0.6,
        kind: 'book',
        stuff: 'paper',
        lay: [0, 0, PI / 2],
        useText: 'Open',
        keep: true,
        name: bookName(lib.v),
        hold: HOLD,
        ...o,
        use: (api, q) => R(q, api),
        on: {
          grab: (q, a) => {
            o.on?.grab?.(q, a);
            note(q, a);
          },
          take: (q, a) => o.on?.take?.(q, a),
          hit: (s, q) => {
            q.lib && loud(s > 2.5 ? 0.75 : s > 1.2 ? 0.4 : 0.12);
          },
          put: (s, q, a) => o.on?.put?.(s, q, a),
          rest: (q) => o.on?.rest?.(q),
        },
      });
      t.lib = lib;
      return t;
    };
  const note = (t, api) => {
    last = t;
    if (!t.lib) return;
    if (!said.book && api) {
      said.book = 1;
      api.toast(
        ctx.ui?.touch ? 'Tap Open to read it. Put it back where the label fits.' : 'X opens it. Put it back where the label fits.',
        4,
      );
    }
  };
  /** Everything on one shelf becomes something one can take, once somebody stands there. */
  function rouse(st) {
    st.on = true;
    for (const i of st.ids) {
      const q = B.list[i];
      bookThing(
        {
          mesh: B.inst,
          index: i,
          at: undefined,
          on: {
            grab: (t) => {
              B.own(t.mesh, q.v, q.c);
              gap(st, q, t);
            },
          },
        },
        { v: q.v, i, st },
      );
    }
    if (st.free !== undefined) gapAt(st, st.free);
  }
  const slots = [];
  function onPut(st) {
    return (t, api) => {
      const s = TITLES[t.lib?.v ?? 0],
        good = s[2] === st.sub;
      if (t.lib?.st === st && t.lib.home) {
        queueMicrotask(() => {
          if (t.slot) t.goHome();
        });
        return;
      }
      if (!good) {
        const n = wrongs() + 1;
        api.flag('libWrong', n);
        snd('squeak', [st.x, st.y, st.z], 0.3);
        const f = around(st.x, 0, st.z, 9, (q) => /Faris|Rohani|Su Ann/.test(q.o.name ?? ''))[0];
        f
          ? say(
              f,
              pick([
                `That one is ${s[2]}. This shelf is ${st.sub}.`,
                'Eh, wrong shelf. The colour on the label, see?',
                'You put maths with the poems. Actually, leave it.',
              ]),
              'talk',
              2.4,
            )
          : api.toast(`${s[2]} label, ${st.sub} shelf. Somebody will search for it until exam week.`, 3.6);
        return;
      }
      if (t.lib?.job) shelved(t, api);
      else if (t.lib?.lost) found(t, api);
    };
  }
  const gapAt = (st, u) => {
      const c = Math.cos(st.h),
        n = Math.sin(st.h);
      return slot(st, [st.x + c * u - n * 0.105, st.y, st.z - n * u - c * 0.105]);
    },
    slot = (st, at) => {
      const old = slots.find((s) => !s.gone && Math.hypot(s.at0[0] - at[0], s.at0[1] - at[1], s.at0[2] - at[2]) < 0.05);
      if (old) return old;
      const s = ctx.slot({
        at,
        r: 0.13,
        rot: [0, st.h, 0],
        accepts: (t) => t.kind === 'book',
        name: `${st.sub} shelf`,
        sound: 'wood',
        on: { put: onPut(st) },
      });
      s.at0 = at;
      slots.push(s);
      if (slots.length > 60) {
        const o = slots.findIndex((q) => !q.full);
        if (o >= 0) slots.splice(o, 1)[0].remove();
      }
      return s;
    };
  const gap = (st, q, t) => {
    t.lib.home = true;
    slot(st, [q.x, st.y, q.z]);
  };
  // three monographs stand face out in the green boxes, one lies where nobody looks, one is overdue
  const face = (v, at, r, lib = {}, o = {}) => bookThing({ mesh: B.single(v, undefined, o.s), at, r, ...o }, { v, ...lib });
  k.show.slice(0, 3).forEach((p, i) => face(16 + i, [p.x, p.y, p.z], p.h - PI / 2 + 0.25, { mono: 1 }, { s: [1.1, 1.08, 1.1] }));
  {
    const a = 5.05,
      x = RA[0] + Math.cos(a) * 5.0,
      z = RA[1] + Math.sin(a) * 5.0;
    k.topAt = [x, z];
    const t = face(
      HIDDEN,
      [x, 2.19, z],
      1.1,
      { lost: 1 },
      {
        reach: 1.32,
        lay: [0, 0, PI / 2],
        on: {
          grab: (q, api) => {
            if (once(api, 'libvol1')) api.toast('Volume 1. It was never on loan. Somebody hid it up here.', 4.5);
          },
        },
      },
    );
    void t;
  }
  function found(t, api) {
    if (api.flag('libVol')) return;
    api.flag('libVol', 1);
    api.fx({ sanity: 9 });
    api.sfx('perfect');
    api.toast('Volume 1 is back beside Volume 2. Eleven people on the waiting list breathe out.', 5);
  }
  const REC = T.MathUtils.degToRad(90);
  {
    const [x, z] = on(W, -3.35, 0.72),
      b = new Build()
        .box('#e4e1da', 0, 0, 0, 0.42, 0.9, 0.42)
        .box('#c99a64', 0, 0.9, 0, 0.46, 0.03, 0.46)
        .box('#f7e36b', 0.12, 0.931, 0.14, 0.1, 0.002, 0.1, 0.3);
    add(b.mesh(mat), x, F0, z, W.r);
    ctx.rbox(x, z, 0.46, 0.46, W.r, 0, F0 + 0.93);
    k.over = face(
      OVERDUE,
      [x - 0.02, F0 + 0.96, z],
      W.r + 0.3,
      { overdue: 1 },
      {
        keep: false,
        on: {
          grab: (t, api) => {
            if (!said.over) {
              said.over = 1;
              api.toast('"Concrete, Slowly". Yours. Nineteen days overdue. It has been holding up your monitor.', 5);
            }
          },
        },
      },
    );
  }
  void REC;

  {
    const [f, y0] = k.newAt;
    for (const [i, v] of [
      [0, 4],
      [1, 10],
      [2, 13],
      [3, 2],
    ].slice(0, low ? 2 : 4)) {
      const u = -1.9 + i * 1.25,
        [x, z] = f.at(u, 0.235);
      face(v, [x, y0 + 0.87, z], f.r - PI / 2 + 0.12, { fresh: 1 });
    }
  }

  // ---- the trolley: five books that want to go home
  const cart = (() => {
    const b = new Build(),
      [x, z] = C(770, 415);
    for (const y of [0.22, 0.66]) {
      b.rbox('#6b767b', 0, y, 0, 0.9, 0.024, 0.44, 0.01);
      for (const s of [-1, 1]) b.box('#5b6367', 0, y + 0.02, s * 0.215, 0.9, 0.05, 0.01);
    }
    for (const s of [-1, 1])
      for (const q of [-1, 1]) {
        b.cyl('#aeb6b8', s * 0.43, 0.09, q * 0.2, 0.013, 0.92, 0.013, 12);
        b.add(new T.CylinderGeometry(0.045, 0.045, 0.028, 20), '#22282b', s * 0.43, 0.045, q * 0.2, 0, 0, PI / 2);
      }
    for (const s of [-1, 1])
      b.tube(
        '#aeb6b8',
        [
          [s * 0.43, 0.98, -0.2],
          [s * 0.45, 1.03, -0.12],
          [s * 0.45, 1.03, 0.12],
          [s * 0.43, 0.98, 0.2],
        ],
        0.013,
        { seg: 10 },
      );
    for (let i = 0; i < 11; i++) {
      const v = (i * 5) % 16;
      b.box(TITLES[v][3][0], -0.38 + i * 0.045, 0.245, -0.02, 0.036, 0.22 + (i % 3) * 0.02, 0.17);
      b.box('#f3f0e4', -0.38 + i * 0.045, 0.262, 0.066, 0.03, 0.03, 0.002);
    }
    return ctx.pushable({ mesh: b.mesh(mat), at: [x, F0, z], r: 0.3, size: [0.92, 0.69, 0.46], mass: 24, name: 'trolley' });
  })();
  {
    const [x, z] = C(770, 415),
      c = Math.cos(0.3),
      s = Math.sin(0.3);
    [12, 8, 4, 14, 1].forEach((v, i) => {
      const u = -0.32 + i * 0.05;
      bookThing(
        { mesh: B.single(v, undefined, [0.95 + (i % 2) * 0.2, 0.95, 0.95]), at: [x + c * u, F0 + 0.685, z - s * u], r: 0.3 },
        { v, job: 1 },
      );
    });
    void cart;
  }
  function shelved(t, api) {
    t.lib.job = 0;
    const d = api.flag('libJob')?.day === today(api) ? api.flag('libJob') : { day: today(api), n: 0 };
    d.n++;
    api.flag('libJob', d);
    snd('click', null, 0.7, 1.2);
    if (d.n < 5) {
      api.toast(
        `${d.n} of 5 shelved. ${['The label glows with pride.', 'Halfway, almost.', 'You are faster than Faris.', 'One more.'][d.n - 1]}`,
        2.6,
      );
      return;
    }
    const debt = api.flag('libBack') && !api.flag('libFine');
    if (debt) {
      api.flag('libFine', 1);
      k.screen('kiosk', 'SETTLED', 'thank you for shelving');
    }
    api.fx({ sanity: 5, cash: debt ? 0 : 4 });
    api.pass(15, false);
    api.sfx('good');
    api.toast(debt ? 'All five home. The kiosk forgives you.' : 'All five home. Faris slides you $4 from the student budget.', 4.5);
    setTimeout(() => {
      for (const q of ctx.hands?.things?.('book') ?? [])
        if (q.lib && q.lib.job === 0) {
          q.lib.job = 1;
        }
    }, 600000);
  }

  // ---- kick stool: rolls until somebody stands on it
  {
    const b = new Build();
    b.lathe(
      '#3f8f8c',
      [
        [0.2, 0.02],
        [0.215, 0.03],
        [0.205, 0.17],
        [0.19, 0.19],
        [0.175, 0.2],
        [0.168, 0.36],
        [0.155, 0.385],
        [0, 0.39],
      ],
      0,
      0,
      0,
    )
      .lathe(
        '#23282a',
        [
          [0.152, 0.387],
          [0.148, 0.394],
          [0, 0.395],
        ],
        0,
        0,
        0,
      )
      .lathe(
        '#23282a',
        [
          [0.206, 0.172],
          [0.2, 0.192],
          [0.178, 0.194],
        ],
        0,
        0,
        0,
      );
    const a = 4.35,
      x = RA[0] + Math.cos(a) * 3.95,
      z = RA[1] + Math.sin(a) * 3.95,
      st = ctx.pushable({ mesh: b.mesh(mat), at: [x, F0, z], size: [0.4, 0.395, 0.4], mass: 6, name: 'kick stool', stuff: 'plastic' });
    const ring = (px, pz) => Array.from({ length: 8 }, (_, i) => [px + Math.cos(i * 0.785) * 0.26, pz + Math.sin(i * 0.785) * 0.26]);
    ctx.floor(ring(x, z), F0 + 0.395, { name: 'stool' });
    const f = ctx.floors.at(-1);
    let sx = x,
      sz = z;
    ctx.update((dt, t, P) => {
      const p = st.at;
      if (!p) return;
      if (P.y > F0 + 0.3 && Math.hypot(P.x - p.x, P.z - p.z) < 0.34) {
        st.mass = 400;
        if (!st.stood) {
          st.stood = 1;
          snd('thud', [p.x, 0.4, p.z], 0.4, 1.3);
        }
      } else if (st.stood) {
        st.stood = 0;
        st.mass = 6;
      }
      if (Math.hypot(p.x - sx, p.z - sz) > 0.01) {
        sx = p.x;
        sz = p.z;
        f.poly = ring(sx, sz);
        f.b = [sx - 0.27, sx + 0.27, sz - 0.27, sz + 0.27];
      }
    });
  }

  // ================================================================ returns: the belt eats anything with a spine
  {
    const [x, z] = on(W, -2.2, 0.98),
      [ix, iz] = on(W, -2.2, 0.35),
      show = B.single(0);
    show.visible = false;
    G.add(show);
    ctx.slot({
      at: [x, 1.035, z],
      r: 0.34,
      accepts: (t) => t.kind === 'book' || t.kind === 'magazine',
      swallow: true,
      name: 'returns',
      sound: 'plastic',
      on: {
        put: async (t, api) => {
          const v = t.lib?.v;
          show.geometry = t.mesh.geometry;
          show.material = t.mesh.material;
          show.scale.copy(t.mesh.scale);
          show.visible = true;
          show.rotation.set(0, W.r, PI / 2);
          snd('roll', [x, 1, z], 0.9, 1.4);
          k.screen('ret', 'THANK YOU', t.lib?.overdue ? 'hmm. 19 days.' : bookName(v ?? 0));
          for (const w of [0, 220, 440, 660]) setTimeout(() => snd('roll', [x, 1, z], 0.7, 1.4), w);
          await go(1.2, (q) => show.position.set(x + (ix - x) * q, 1.05 + 0.02 * q, z + (iz - z) * q));
          show.visible = false;
          snd('thud', [ix, 1, iz], 0.6);
          loud(0.1);
          if (t.lib) t.lib.borrowed = false;
          if (t.lib?.overdue) {
            api.flag('libBack', 1);
            api.pass(3, false);
            k.screen('ret', 'SEE KIOSK', 'it wants to talk');
            k.screen('kiosk', 'FINE: $1.90', 'press the orange button');
            api.toast('The belt eats it. The kiosk beside it lights up.', 4);
          } else if (t.kind === 'magazine') k.screen('ret', 'MAGAZINES', 'do not get returned');
          setTimeout(() => k.screen('ret', 'FEED BOOK', 'spine first'), 5000);
        },
        take() {},
      },
    });
  }

  // ================================================================ self check: lay the book on the plate, or pay
  for (const [n, u] of [0.1, 1.3].entries()) {
    const [x, z] = on(W, u, 0.42),
      plate = new Build().rbox('#0f1416', 0, 0, 0, 0.36, 0.012, 0.3, 0.005).box('#46d36a', 0, 0.011, 0.12, 0.2, 0.002, 0.006).mesh(shiny);
    add(plate, x, 1.12, z, W.r);
    const beep = (g) => {
      snd('glass', [x, 1.2, z], 0.5, g ? 1 : 0.5);
      if (!g) setTimeout(() => snd('glass', [x, 1.2, z], 0.5, 0.42), 130);
    };
    ctx.slot({
      at: [x, 1.133, z],
      r: 0.24,
      accepts: 'book',
      name: 'the plate',
      sound: 'plastic',
      on: {
        put: (t, api) => {
          if (!t.lib) return;
          if (t.lib.overdue) {
            beep(0);
            k.screen('kiosk', 'OVERDUE', 'machine on the left');
            return;
          }
          if (!api.flag('libBack')) {
            beep(0);
            k.screen('kiosk', '1 OVERDUE', 'you know which');
            return;
          }
          if (!api.flag('libFine')) {
            beep(0);
            k.screen('kiosk', 'FINE: $1.90', 'orange button');
            return;
          }
          if (t.lib.borrowed) {
            beep(1);
            k.screen('kiosk', 'STILL YOURS', 'due in 14 days');
            return;
          }
          t.lib.borrowed = true;
          beep(1);
          k.screen('kiosk', 'BORROWED', bookName(t.lib.v));
          if (gain(api, 'libborrow', { sanity: 3 })) api.toast('Due in 14 days. You both know how this ends.');
        },
        take: (t) => k.screen('kiosk', 'Hello.', 'lay the book down'),
      },
    });
    if (n === 0) {
      const [bx, bz] = on(W, u + 0.19, 0.66),
        bt = new Build().rbox('#e0782c', 0, -0.022, 0, 0.09, 0.044, 0.02, 0.009).mesh(shiny);
      add(bt, bx, 1.0, bz, W.r);
      ctx.button({
        mesh: bt,
        axis: '-z',
        travel: 0.008,
        name: 'pay',
        verb: 'pay',
        on: {
          press: (h, api) => {
            if (!api.flag('libBack')) {
              beep(0);
              k.screen('kiosk', '1 OVERDUE', 'feed it to the left');
              return;
            }
            if (api.flag('libFine')) {
              beep(1);
              k.screen('kiosk', 'ALL CLEAR', 'borrow away');
              return;
            }
            if ((game()?.S.cash ?? 0) < 1.9) {
              beep(0);
              k.screen('kiosk', 'DECLINED', 'shelving is accepted');
              api.toast('The trolley by the ring: five books on their shelves clears the fine.', 4);
              return;
            }
            api.fx({ cash: -1.9 });
            api.flag('libFine', 1);
            beep(1);
            k.screen('kiosk', 'PAID', 'no hard feelings');
            api.toast('$1.90. The kiosk plays a happy sound. You feel judged anyway.');
          },
        },
      });
    }
  }

  // ================================================================ scanner: what lies on the glass comes out on paper. Copies of copies get worse
  {
    const gen = [];
    const S1 = W,
      bed = [3.7, 0.4],
      [bx, bz] = on(S1, ...bed),
      lid = new Build()
        .rbox('#e9e7e1', 0, 0, 0.29, 0.86, 0.035, 0.58, 0.014)
        .box('#ffffff', 0, -0.003, 0.29, 0.8, 0.004, 0.52)
        .rbox('#b9bfc0', 0, 0.012, 0.585, 0.2, 0.014, 0.02, 0.006)
        .mesh(shiny),
      [hx, hz] = on(S1, bed[0], 0.1);
    add(lid, hx, 1.13, hz, W.r);
    const flap = ctx.hinge({
      mesh: lid,
      axis: '-x',
      min: 0,
      max: 1.35,
      value: 1.3,
      mass: 1.6,
      name: 'lid',
      stuff: 'plastic',
      sound: 'plastic',
    });
    const light = new T.Mesh(new T.BoxGeometry(0.05, 0.006, 0.5), glow('#d8ffe6'));
    light.visible = false;
    add(light, bx, 1.114, bz, W.r);
    const plate = ctx.slot({ at: [bx, 1.118, bz], r: 0.36, accepts: (t) => Math.max(...t.size) < 0.7, name: 'the glass', sound: 'glass' });
    const btn = new Build().cyl('#46d36a', 0, 0, 0, 0.028, 0.018, 0.025, 28, 0, PI / 2).mesh(shiny),
      [gx, gz] = on(S1, 3.36, 0.7);
    add(btn, gx, 1.035, gz, W.r);
    const rim = new Build().rbox('#23282a', 0, -0.045, 0, 0.2, 0.09, 0.02, 0.008).mesh(shiny);
    add(rim, gx, 1.035, gz - 0, W.r);
    const tray = on(S1, 4.75, 0.52),
      pages = [];
    let n = 0,
      busy = false;
    for (let i = 0; i < (low ? 2 : 4); i++) {
      const t = sheet(ctx, {
        at: [tray[0], -3 - i * 0.1, tray[1]],
        r: W.r + 0.05,
        kind: 'paper',
        name: 'scan',
        useText: 'Look',
        back: 1e9,
        use: async (api, q) => {
          q.mesh.visible = false;
          const v = await inspect(ctx, api, {
            title: q.title ?? 'A scan',
            canvas: q.canvas,
            how: q.note,
            buttons: [
              ['Put it on my panel', 'panel'],
              ['Fold it away', null, 'main'],
            ],
          });
          q.mesh.visible = true;
          if (v === 'panel') {
            api.S.best.panels = Math.max(
              api.S.best.panels ?? 0,
              Math.min(0.35, (api.S.best.panels ?? 0) + (once(api, 'libpanel') ? 0.1 : 0)),
            );
            api.sfx('note');
            api.toast('It will look intentional on the panel.');
          }
        },
      });
      pages.push(t);
    }
    const paint = (g, w, h, t, open) => {
      const sub = Math.min(6, t?.gen ?? 0),
        q = seeded('scan' + n);
      g.fillStyle = '#fbfbf8';
      g.fillRect(0, 0, w, h);
      if (open) {
        g.fillStyle = '#15181a';
        g.fillRect(0, 0, w, h);
      }
      if (!t) {
        if (open) {
          const P = api0()?.P,
            me = P && Math.hypot(P.x - bx, P.z - bz) < 1.1;
          g.fillStyle = '#5b6063';
          g.fillRect(0, 0, w, h);
          if (me) {
            g.fillStyle = '#c9b29a';
            g.beginPath();
            g.ellipse(w * 0.5, h * 0.52, w * 0.33, h * 0.31, 0.1, 0, 7);
            g.fill();
            g.fillStyle = '#1c1d20';
            g.beginPath();
            g.ellipse(w * 0.5, h * 0.27, w * 0.36, h * 0.14, 0.1, PI, 0);
            g.fill();
            for (const s of [-1, 1]) {
              g.beginPath();
              g.ellipse(w * (0.5 + s * 0.14), h * 0.48, w * 0.05, h * 0.012, 0, 0, 7);
              g.fill();
            }
            g.fillStyle = '#a88f78';
            g.beginPath();
            g.ellipse(w * 0.52, h * 0.58, w * 0.1, h * 0.06, 0, 0, 7);
            g.fill();
            g.strokeStyle = '#6b4a40';
            g.lineWidth = w * 0.02;
            g.beginPath();
            g.moveTo(w * 0.36, h * 0.7);
            g.quadraticCurveTo(w * 0.52, h * 0.74, w * 0.66, h * 0.68);
            g.stroke();
          } else
            for (const p of [0.3, 0.7]) {
              g.fillStyle = '#f4f2e6';
              g.beginPath();
              g.arc(w * p, h * 0.4, w * 0.06, 0, 7);
              g.fill();
            }
        }
      } else if (t.canvas) g.drawImage(t.canvas, 0, 0, w, h);
      else if (t.lib) {
        g.save();
        g.translate(w * 0.08, h * 0.06);
        g.rotate(0.03);
        printPage(g, w * 0.86, h * 0.86, 2 * (t.lib.page ?? 1) + 1, {
          title: TITLES[t.lib.v][0],
          author: TITLES[t.lib.v][1],
          sub: TITLES[t.lib.v][2],
          lines: TITLES[t.lib.v][5],
        });
        g.restore();
      } else {
        g.fillStyle = '#0c0e0f';
        g.beginPath();
        const s = Math.min(0.42, Math.max(t.size[0], t.size[2]) * 2.2) * w;
        t.body.shape === 'box' ? g.rect(w / 2 - s, h / 2 - s * 0.7, s * 2, s * 1.4) : g.arc(w / 2, h / 2, s, 0, 7);
        g.fill();
        type(g, w * 0.08, h * 0.86, w, [[`1 : 1, ${t.name || t.kind}`, w * 0.045, 600, open ? '#fff' : '#23282a']]);
      }
      if (sub) {
        g.globalCompositeOperation = 'multiply';
        for (let i = 0; i < sub * 260; i++) {
          g.fillStyle = `rgba(20,20,20,${0.1 + q() * 0.3})`;
          g.fillRect(q() * w, q() * h, 1 + q() * 2, 1 + q() * 2);
        }
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = `rgba(255,255,255,${sub * 0.07})`;
        g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(30,30,30,.5)';
        g.fillRect(w * q(), 0, 1.5, h);
      }
    };
    const scan = async (api) => {
      if (busy) return;
      busy = true;
      const t = plate.thing,
        open = flap.value > 0.35;
      k.screen('scan', 'SCANNING', open ? 'lid is open, up to you' : t ? 'please hold still' : 'nothing. very good.');
      snd('scrape', [bx, 1.1, bz], 0.3, 1.8);
      light.visible = true;
      let beat = 0;
      await go(1.9, (q, r) => {
        const p = on(S1, bed[0] - 0.36 + 0.72 * r, bed[1]);
        light.position.set(p[0], 1.114, p[1]);
        if (r > beat) {
          beat += 0.09;
          snd('click', [bx, 1.1, bz], 0.25, 0.6);
        }
      });
      light.visible = false;
      const s = pages[n++ % pages.length];
      if (s.held) {
        busy = false;
        k.screen('scan', 'PAPER OUT', 'put one back');
        return;
      }
      s.gen = (t?.gen ?? 0) + (t ? 1 : 0);
      s.title = !t
        ? open
          ? 'face.pdf'
          : 'blank.pdf'
        : t.lib
          ? bookName(t.lib.v)
          : t.canvas
            ? `copy of ${t.title ?? 'a paper'}`
            : t.name || 'a thing';
      s.note = s.gen > 3 ? 'A copy of a copy of a copy. It has become a mood.' : '';
      s.redraw((g, w, h) => paint(g, w, h, t, open));
      s.slot?.set?.(null);
      s.set([tray[0], F0 + 0.96 + (n % 4) * 0.008, tray[1]]);
      snd('paper', [tray[0], 1, tray[1]], 0.8);
      k.screen('scan', 'DONE', s.title);
      if (!t && open && gain(api, 'libface', { sanity: 5 })) api.toast('face.pdf. Texture: tired.');
      else if (t) gain(api, 'libscan', { sanity: 2 });
      api.pass(2, false);
      busy = false;
    };
    ctx.button({
      mesh: btn,
      axis: '-z',
      travel: 0.009,
      name: 'copy',
      verb: 'copy',
      on: {
        press: (h, api) => {
          scan(api);
        },
      },
    });
    void gen;
  }

  // ================================================================ date stamp on the desk: ink it, drop it, the date is on the paper
  {
    const a = 3.12,
      r = 1.95,
      x = EX + Math.cos(a) * r,
      z = EZ + Math.sin(a) * r,
      h = Math.atan2(Math.cos(a), Math.sin(a)),
      s = Math.sin(h),
      c = Math.cos(h),
      at = (u, v) => [x + c * u + s * v, z - s * u + c * v],
      cv = document.createElement('canvas');
    cv.width = low ? 256 : 512;
    cv.height = low ? 160 : 320;
    const g = cv.getContext('2d'),
      tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    const PW = 0.4,
      PH = 0.25,
      k2 = cv.width / PW;
    const clean = () => {
      g.fillStyle = '#f8f2df';
      g.fillRect(0, 0, cv.width, cv.height);
      g.strokeStyle = '#cdbf98';
      g.lineWidth = 1;
      for (let i = 1; i < 6; i++) {
        g.beginPath();
        g.moveTo(8, (cv.height * i) / 6);
        g.lineTo(cv.width - 8, (cv.height * i) / 6);
        g.stroke();
      }
      type(g, cv.width * 0.03, 0, cv.width, [['DATE DUE', cv.height * 0.09, 800, '#8a3a2c']]);
      tex.needsUpdate = true;
    };
    clean();
    const pad = at(0.29, 0.02),
      paper = new T.Mesh(new T.PlaneGeometry(PW, PH).rotateX(-PI / 2), new T.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
    add(paper, ...[at(-0.03, 0.02)].flatMap(([p, q]) => [p, 1.1025, q]), h);
    paper.receiveShadow = true;
    const pb = new Build()
      .rbox('#2b3134', 0, 0, 0, 0.13, 0.014, 0.09, 0.005)
      .rbox('#7a1f1a', 0, 0.011, 0, 0.11, 0.006, 0.07, 0.003)
      .mesh(mat);
    add(pb, pad[0], 1.1, pad[1], h);
    const st = new Build()
      .rbox('#23282a', 0, 0, 0, 0.055, 0.022, 0.034, 0.004)
      .rbox('#b9824a', 0, 0.02, 0, 0.05, 0.014, 0.03, 0.005)
      .lathe(
        '#a8703a',
        [
          [0.012, 0],
          [0.01, 0.02],
          [0.014, 0.045],
          [0.02, 0.06],
          [0.018, 0.076],
          [0, 0.08],
        ],
        0,
        0.034,
        0,
      )
      .mesh(shiny);
    let ink = 0.35,
      fresh = true,
      count = 0;
    const local = (p) => {
        const dx = p.x - x,
          dz = p.z - z;
        return [c * dx - s * dz, s * dx + c * dz];
      },
      mark = (t, api) => {
        const [u, v] = local(t.at),
          y = t.at.y - t.size[1] / 2;
        if (y > 1.16 || y < 1.05 || !fresh) return;
        if (Math.abs(u - 0.29) < 0.075 && Math.abs(v - 0.02) < 0.055) {
          fresh = false;
          ink = 1;
          snd('cloth', t.at, 0.6, 1.4);
          return;
        }
        const px = u + 0.03,
          py = v - 0.02;
        if (Math.abs(px) > PW / 2 + 0.02 || Math.abs(py) > PH / 2 + 0.02) return;
        fresh = false;
        snd('thud', t.at, 0.7, 1.5);
        loud(0.12);
        count++;
        const e = Math.atan2(t.body.ax[2].x, t.body.ax[2].z) - h,
          S = game()?.S ?? {};
        g.save();
        g.translate((px + PW / 2) * k2, (py + PH / 2) * k2);
        g.rotate(-e);
        g.globalAlpha = 0.18 + ink * 0.75;
        g.fillStyle = g.strokeStyle = '#a3261c';
        g.lineWidth = k2 * 0.0016;
        g.strokeRect(-0.036 * k2, -0.011 * k2, 0.072 * k2, 0.022 * k2);
        g.font = `800 ${0.0125 * k2}px Archivo, Arial`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(`${['MON', 'TUE', 'WED', 'THU', 'FRI'][S.day ?? 0]} WK ${(S.week ?? 1) + 2}`, 0, 0.001 * k2);
        g.restore();
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
        ink = Math.max(0.04, ink * 0.72);
        tex.needsUpdate = true;
        if (count === 6 && api) {
          gain(api, 'libstamp', { sanity: 4 });
          say(
            around(EX, 0, EZ, 4, (f) => /Rohani/.test(f.o.name ?? ''))[0],
            'Enjoying yourself? I also, every day, thirty years.',
            'laugh',
            2.6,
          );
        }
        if (count > 40) {
          count = 0;
          setTimeout(clean, 1500);
        }
      };
    const home = at(0.29, -0.16);
    ctx.thing({
      mesh: st,
      at: [home[0], 1.1, home[1]],
      r: h,
      mass: 0.35,
      kind: 'stamp',
      stuff: 'wood',
      name: 'date stamp',
      size: [0.055, 0.114, 0.034],
      useText: 'Stamp',
      use: (api, t) => {
        const p = {
          at: V(
            ...[at(-0.03 + (Math.random() - 0.5) * 0.28, 0.02 + (Math.random() - 0.5) * 0.14)].flatMap(([a1, b1]) => [a1, 1.1 + 0.057, b1]),
          ),
          size: t.size,
          body: t.body,
        };
        if (Math.hypot(t.at.x - x, t.at.z - z) > 1.5) return api.toast('Nothing here to stamp. Your hand, maybe.');
        fresh = true;
        if (ink < 0.1) {
          ink = 1;
          snd('cloth', null, 0.5, 1.4);
          return;
        }
        mark(p, api);
      },
      on: {
        grab: () => {
          fresh = true;
        },
        hit: (v, t, api) => mark(t, api),
        rest: (t, api) => mark(t, api),
        drop: (t, api) => setTimeout(() => mark(t, api), 60),
      },
    });
  }

  // ================================================================ word magnets: slide them about, what stands in the middle row is the poem
  {
    const WORDS = [
        'the',
        'void',
        'wants',
        'a',
        'handrail',
        'my',
        'concrete',
        'dreams',
        'of',
        'rain',
        'please',
        'light',
        'section',
        'is',
        'not',
        'sleeping',
        'kopi',
        'and',
        'silence',
        'column',
        'forgets',
        'north',
        'softly',
        'crit',
      ],
      w = 5.1,
      h = 1.9,
      cv = document.createElement('canvas');
    cv.width = low ? 640 : 1280;
    cv.height = Math.round((cv.width * h) / w);
    const g = cv.getContext('2d'),
      q = cv.width / w,
      tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    const rd = seeded('magnets'),
      H = 0.15,
      tiles = WORDS.map((t, i) => ({
        t,
        w: 0.075 + t.length * 0.062,
        x: -2.1 + (i % 6) * 0.84 + rd() * 0.12,
        y: 0.72 - Math.floor(i / 6) * 0.2 - (i > 11 ? 0.62 : 0),
        r: (rd() - 0.5) * 0.16,
      }));
    ['the', 'crit', 'is', 'not', 'rain'].reduce((x, t) => {
      const m = tiles.find((n) => n.t === t);
      m.x = x + m.w / 2;
      m.y = 0;
      m.r = (rd() - 0.5) * 0.05;
      return x + m.w + 0.05;
    }, -0.95);
    const draw = () => {
      g.fillStyle = '#3f494f';
      g.fillRect(0, 0, cv.width, cv.height);
      g.strokeStyle = 'rgba(255,255,255,.12)';
      g.lineWidth = 2;
      g.setLineDash?.([10, 10]);
      for (const y of [0.14, -0.14]) {
        g.beginPath();
        g.moveTo(cv.width * 0.06, (h / 2 - y) * q);
        g.lineTo(cv.width * 0.94, (h / 2 - y) * q);
        g.stroke();
      }
      g.setLineDash?.([]);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const t of tiles) {
        g.save();
        g.translate((t.x + w / 2) * q, (h / 2 - t.y) * q);
        g.rotate(-t.r);
        g.fillStyle = 'rgba(0,0,0,.32)';
        g.fillRect((-t.w / 2 + 0.008) * q, (-H / 2 + 0.01) * q, t.w * q, H * q);
        g.fillStyle = t === held ? '#fff6d8' : '#f7f5ee';
        g.fillRect((-t.w / 2) * q, (-H / 2) * q, t.w * q, H * q);
        g.fillStyle = '#1b1d1f';
        g.font = `800 ${H * 0.66 * q}px Archivo, Arial`;
        g.fillText(t.t, 0, 0.006 * q);
        g.restore();
      }
      tex.needsUpdate = true;
    };
    let held = null,
      off = [0, 0];
    draw();
    const [x, z] = on(WW, 0.4, 0.128),
      m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: '#fff', emissiveMap: tex, emissiveIntensity: 0.16 }),
      );
    m.receiveShadow = true;
    add(m, x, 1.725, z, WW.r);
    const row = () =>
      tiles
        .filter((t) => Math.abs(t.y) < 0.15)
        .sort((a, b) => a.x - b.x)
        .map((t) => t.t)
        .join(' ');
    let poem = row(),
      ready = false;
    ctx.surface({
      mesh: m,
      w,
      h,
      face: 'z',
      tools: ['move'],
      color: 'rgba(0,0,0,0)',
      width: 0.002,
      verb: 'move',
      name: 'word wall',
      reach: 3.6,
      on: {
        grab: () => {
          const p = ctx.hands?.grab?.last;
          if (!p) return;
          let b = null,
            bd = 0.12;
          for (const t of tiles) {
            const d = Math.max(Math.abs(p[0] - t.x) - t.w / 2, Math.abs(p[1] - t.y) - H / 2);
            if (d < bd) {
              bd = d;
              b = t;
            }
          }
          held = b;
          if (b) {
            off = [b.x - p[0], b.y - p[1]];
            tiles.splice(tiles.indexOf(b), 1);
            tiles.push(b);
            snd('click', [x, 1.7, z], 0.4, 0.7);
            draw();
          }
        },
        stroke: (p) => {
          if (!held) return;
          const nx = clamp(p[0] + off[0], -w / 2 + held.w / 2, w / 2 - held.w / 2),
            ny = clamp(p[1] + off[1], -h / 2 + H / 2, h / 2 - H / 2);
          held.r += clamp((nx - held.x) * -0.5, -0.03, 0.03) - held.r * 0.04;
          held.x = nx;
          held.y = Math.abs(ny) < 0.09 ? ny * 0.4 : ny;
          draw();
        },
        change: (v, s, api) => {
          if (!held) return;
          snd('clack', [x, 1.7, z], 0.7, 1.5);
          held = null;
          draw();
          s.clear?.();
          const p = row();
          api?.flag(
            'libWords',
            tiles.map((t) => [t.t, +t.x.toFixed(2), +t.y.toFixed(2), +t.r.toFixed(2)]),
          );
          if (p !== poem && p.split(' ').length > 2) {
            poem = p;
            api?.flag('poem', p);
            if (gain(api, 'libpoem', { sanity: 5 })) api.toast(`"${p}". Publish it.`, 4);
          }
        },
      },
    });
    ctx.update(() => {
      if (ready || !api0()) return;
      ready = true;
      const s = api0().flag('libWords');
      if (!Array.isArray(s)) return;
      for (const [t, a, b, r] of s) {
        const n = tiles.find((q2) => q2.t === t && !q2.set);
        if (n) Object.assign(n, { x: a, y: b, r, set: 1 });
      }
      poem = row();
      draw();
    });
  }

  // ================================================================ plug and socket on the long table
  {
    const us = [-2.875, -0.575, 1.725, 4.025],
      names = ['the one beside my flask', 'the one with tape on it', 'the third one', 'the last one, by the pillar'],
      y = 0.818,
      [lx, lz] = on(T1, 0.75, 0.3),
      lap = new Build()
        .rbox('#9a9fa3', 0, 0, 0, 0.32, 0.016, 0.22, 0.006)
        .box('#2a2f32', 0, 0.0155, -0.03, 0.27, 0.002, 0.11)
        .box('#7f8589', 0, 0.0155, 0.065, 0.1, 0.002, 0.065)
        .rbox('#9a9fa3', 0, 0.01, -0.118, 0.32, 0.215, 0.012, 0.005, 0, -0.22)
        .mesh(metal),
      lid = new T.Mesh(new T.PlaneGeometry(0.295, 0.185), glow('#0d1113'));
    lid.position.set(0, 0.12, -0.133);
    lid.rotation.x = -0.22;
    lap.add(lid);
    add(lap, lx, 0.755, lz, T1.r);
    const led = new T.Mesh(new T.SphereGeometry(0.004, 10, 8), glow('#ff5a3c'));
    led.position.set(0.162, 0.008, 0.06);
    lap.add(led);
    const wire = cable(G, { slack: 0.05, low }),
      pm = new Build()
        .rbox('#f4f2ec', 0, 0.012, 0, 0.045, 0.04, 0.032, 0.008)
        .cyl('#f4f2ec', 0, 0.05, 0, 0.007, 0.02, 0.005, 12)
        .box('#c8a24a', 0, 0, -0.009, 0.007, 0.014, 0.003)
        .box('#c8a24a', -0.012, 0, 0.008, 0.003, 0.014, 0.006)
        .box('#c8a24a', 0.012, 0, 0.008, 0.003, 0.014, 0.006)
        .mesh(shiny);
    const A = on(T1, 0.92, 0.36),
      S = us.map((u, i) => {
        const [x, z] = on(T1, u, 0);
        return ctx.slot({
          at: [x, y, z],
          yaw: T1.r,
          r: 0.11,
          accepts: 'plug',
          name: 'socket',
          sound: 'clack',
          on: {
            put: (t, api) => {
              const good = ((game()?.S.day ?? 0) * 3 + (game()?.S.week ?? 1)) % 4 === i;
              lid.material.color.set(good ? '#bcd6e6' : '#0d1113');
              led.material.color.set(good ? '#46d36a' : '#ff5a3c');
              if (!good) {
                snd('spark', [x, y, z], 0.7);
                tries++;
                api.toast(pick(['Dead.', 'Loose. It falls half out.', 'A small spark. Not that one.']), 1.8);
                return;
              }
              snd('glass', [x, y, z], 0.5, 0.8);
              if (gain(api, 'libsocket', { sanity: 7, energy: 3 }))
                api.toast(tries ? `Charging. Only took ${tries + 1} tries.` : 'First try. Buy a lottery ticket.', 3.5);
              tries = 0;
            },
            take: () => {
              lid.material.color.set('#0d1113');
              led.material.color.set('#ff5a3c');
            },
          },
        });
      });
    let tries = 0;
    void S;
    k.sockets = names;
    const a0 = V(A[0], 0.763, A[1]),
      p1 = on(T1, 0.45, 0.42),
      plug = ctx.thing({
        mesh: pm,
        at: [p1[0], 0.757, p1[1]],
        mass: 0.12,
        kind: 'plug',
        stuff: 'plastic',
        name: 'plug',
        stays: true,
        on: {
          drop: (t) => {
            if (t.at.distanceTo(a0) > 5.4) t.goHome();
          },
        },
      }),
      e = V();
    ctx.update((dt, t, P) => {
      if (!plug.ready || Math.abs(P.x - A[0]) > 14 || Math.abs(P.z - A[1]) > 14) return;
      e.copy(plug.at);
      e.y += 0.03;
      if (e.distanceTo(a0) > 6) {
        plug.goHome?.();
        return;
      }
      wire.set(a0, e, e.y > 0.72 ? 0.757 : 0.01);
    });
  }

  // ================================================================ table lamps one can switch
  {
    const heads = k.lamps,
      offM = glow('#4a4438'),
      onM = glow('#ffe3ae');
    heads.forEach(([x, z, r], i) => {
      const b = new Build().rbox('#26292c', 0, 0, 0, 0.62, 0.04, 0.14, 0.012).mesh(mat),
        s = new T.Mesh(new T.BoxGeometry(0.58, 0.006, 0.1), i % 2 ? onM : offM);
      s.position.y = -0.002;
      b.add(s);
      add(b, x, 1.16, z, r);
      ctx.button({
        mesh: b,
        axis: '-y',
        travel: 0.004,
        toggle: true,
        value: i % 2,
        name: 'lamp',
        on: {
          change: (v) => {
            s.material = v ? onM : offM;
          },
        },
      });
    });
  }

  // ================================================================ seats: swivel chairs, stools, bean bags
  const seats = [],
    taken = (x, z) => (h) =>
      !ctx.people.some(
        (p) =>
          (p.pose === 'sit' || p.pose === 'type' || p.pose === 'sleep') &&
          Math.hypot(p.at[0] - x, p.at[2] - z) < 0.5 &&
          h >= p.hours[0] &&
          h < p.hours[1],
      );
  chairs.forEach((c, i) => {
    const s = ctx.seat({
      at: [c.x - Math.sin(c.h) * 0.04, F0, c.z - Math.cos(c.h) * 0.04],
      h: c.h,
      height: 0.5,
      kind: 'sofa',
      name: 'swivel chair',
      when: taken(c.x, c.z),
      on: {
        sit: () => {
          s.since = 0;
          k.seat = s;
        },
        up: () => {
          k.seat = null;
        },
      },
    });
    s.chair = i;
    s.spin = 0;
    seats.push(s);
  });
  studs.forEach(([x, z, h]) => ctx.seat({ at: [x, F0, z], h, height: 0.46, kind: 'chair', when: taken(x, z) }));
  {
    const COL = ['#e0782c', '#2f6f78', '#c7d94a', '#e9e6de'],
      at = k.bags,
      n = low ? 3 : 4;
    for (let i = 0; i < n; i++) {
      const [x, z] = at[i],
        b = beanbag(new Build(), COL[i], low, 0.94);
      const m = b.mesh(mat),
        g = new T.Group();
      g.add(m);
      const bag = ctx.pushable({
          mesh: g,
          at: [x, F0, z],
          r: i * 1.7,
          size: [0.84, 0.34, 0.84],
          mass: 9,
          wheels: false,
          stuff: 'cloth',
          name: 'bean bag',
        }),
        s = ctx.seat({
          at: [x, F0, z],
          h: i * 1.7,
          height: 0.2,
          kind: 'sofa',
          rides: bag,
          scoot: false,
          on: {
            sit: () => {
              st = 1;
              snd('cloth', [x, 0.3, z], 1, 0.6);
              for (const w of [120, 260, 420]) setTimeout(() => snd('foam', [x, 0.3, z], 0.7, 0.7), w);
            },
            up: () => {
              st = 0;
              snd('foam', [x, 0.3, z], 0.5, 0.6);
            },
          },
        });
      s.bag = true;
      let st = 0,
        y = 1,
        v = 0;
      ctx.update((dt) => {
        const to = st ? 0.62 : 1;
        if (y === to && v === 0) return;
        v += ((to - y) * (st ? 90 : 14) - v * (st ? 13 : 5)) * dt;
        y += v * dt;
        if (Math.abs(to - y) < 0.002 && Math.abs(v) < 0.01) {
          y = to;
          v = 0;
        }
        m.scale.set(1 + (1 - y) * 0.42, y, 1 + (1 - y) * 0.42);
      });
      seats.push(s);
    }
  }
  // while one sits in a swivel chair it follows the eyes; after a while the chair makes an offer
  ctx.spot({ id: 'lib-nap', at: [0, 0, 0], r: 0, text: 'Close your eyes, 20 minutes', when: () => false });
  const nap = ctx.spots.at(-1);
  nap.act = async (api) => {
    const n = gain(api, 'libnap', { energy: 10, sanity: 3 }, 2);
    api.sfx('cloth');
    await api.fade(() => api.pass(20, false));
    api.toast(
      n === 1
        ? '20 minutes. You wake up before the drool. Professional.'
        : n === 2
          ? 'Again. The seam of the chair is now printed on your face.'
          : 'You close your eyes but the deadline is in there also.',
      4,
    );
  };

  // ================================================================ models on turntables, a tiny person, the red thing, the rope
  MODELS.slice(0, low ? 2 : 6).forEach(([x, z], i) => {
    const m = add(model[i].mesh(mat), x, 1.0, z, RN + i * 0.2);
    ctx.knob({
      mesh: m,
      axis: 'y',
      min: 0,
      max: 1,
      turn: PI * 4,
      value: 0.5,
      name: 'model',
      verb: 'turn',
      on: {
        grab: (h, api) => {
          if (gain(api, 'libmodel' + i, { sanity: 1 })) {
            const d = gain(api, 'libmodels', {}, 6);
            if (d === 4) {
              api.S.best.notes = Math.max(api.S.best.notes ?? 0, Math.min(0.4, (api.S.best.notes ?? 0) + 0.08));
              api.toast('Slot joints. No glue. You take notes with your eyes.');
            }
          }
        },
      },
    });
  });
  {
    const b = new Build(),
      c = '#e4532d';
    b.ball(c, 0, 0.079, 0, 0.0085, 12)
      .lathe(
        c,
        [
          [0.004, 0],
          [0.0095, 0.045],
          [0.0105, 0.066],
          [0.004, 0.071],
        ],
        0,
        0,
        0,
      )
      .cyl('#23282a', 0, 0, 0, 0.011, 0.003, 0.011, 20);
    const [x, z] = MODELS[1];
    ctx.thing({
      mesh: b.mesh(mat),
      at: [x + 0.31, 1.03, z + 0.3],
      mass: 0.02,
      kind: 'figure',
      stuff: 'plastic',
      name: 'tiny person',
      size: [0.024, 0.088, 0.024],
      stays: true,
      save: 'lib-person',
      on: {
        drop: (t, api) => {
          if (once(api, 'libperson'))
            api.toast(
              pick(['The tiny person likes it here. Your best renovation yet.', 'Scale 1:20. Mood 1:1.', 'Now somebody lives in it.']),
            );
        },
      },
    });
  }
  {
    const [x, z] = k.red,
      b = new Build(),
      red = '#a82420',
      q = (w, h, d, px, y, pz, r = 0, t = 0) => b.rbox(red, px, y - h / 2, pz, w, h, d, 0.045, r, 0, t);
    q(0.62, 0.3, 0.3, 0, 0.5, 0, 0.6);
    q(0.16, 0.42, 0.16, -0.24, 0.24, 0.05);
    q(0.16, 0.42, 0.16, 0.2, 0.24, -0.2);
    q(0.16, 0.4, 0.16, -0.12, 0.24, 0.2);
    q(0.16, 0.4, 0.16, 0.26, 0.24, 0);
    q(0.3, 0.32, 0.28, -0.36, 0.78, 0.24, 0.6, 0.2);
    q(0.09, 0.22, 0.08, -0.44, 1.0, 0.24, 0.6);
    q(0.09, 0.22, 0.08, -0.3, 1.0, 0.14, 0.6);
    q(0.1, 0.34, 0.1, 0.36, 0.74, -0.2, 0, -0.5);
    let pats = 0;
    ctx.hinge({
      mesh: add(b.mesh(shiny), x, F0, z),
      pivot: [x, F0, z],
      axis: [0.8, 0, 0.6],
      min: -0.3,
      max: 0.3,
      mass: 5,
      catch: 0.004,
      closer: 2.6,
      stuff: 'wood',
      sound: 'wood',
      verb: 'pat',
      name: 'red thing',
      on: {
        grab: (h, api) => {
          snd('squeak', [x, 0.7, z], 0.5, 0.7);
          if (++pats === 1) gain(api, 'libred', { sanity: 3 });
          if (pats === 5) api.toast('A sign says do not pat it. It has four legs and no complaints.');
        },
        close: () => snd('wood', [x, 0, z], 0.4),
      },
    });
  }
  {
    const f = k.stairF,
      [ax, az] = f.at(-0.75, -0.35),
      b = new Build();
    b.tube(
      '#a3282b',
      Array.from({ length: 9 }, (_, i) => [i * 0.1875, 0.86 - Math.sin((i / 8) * PI) * 0.09, 0]),
      0.016,
      { seg: 10 },
    )
      .cyl('#c9a24a', 0, 0.845, 0, 0.024, 0.035, 0.024, 16)
      .cyl('#c9a24a', 1.5, 0.845, 0, 0.024, 0.035, 0.024, 16);
    const m = add(b.mesh(shiny), ax, F0, az, f.r);
    let n = 0;
    ctx.hinge({
      mesh: m,
      axis: 'y',
      min: -1.7,
      max: 0,
      mass: 1.2,
      stuff: 'cloth',
      sound: 'metal',
      name: 'rope',
      verb: 'unhook',
      on: {
        open: (h, api) => {
          snd('click', [ax, 0.9, az], 0.8);
          n++;
          const r = around(EX, 0, EZ, 7, (q) => /Rohani/.test(q.o.name ?? ''))[0];
          r
            ? say(r, n > 2 ? 'I can hear that hook from here, you know.' : 'Upstairs is closed for silence, dear.', 'talk', 2.4)
            : n === 1 && api.toast('Level 2 is dark. Somewhere up there a page turns.');
        },
        close: () => snd('click', [ax, 0.9, az], 0.8, 1.3),
      },
    });
  }

  // ================================================================ magazines
  {
    const M = [
        ['Section', ['Forty pages of beautiful sections. Zero toilets.', 'The cut goes through the owner.']],
        ['Plinth', ['A house in a forest. It is always a house in a forest.', 'The client asked for steps. He got a landscape.']],
        ['Night', ['Everything looks better after seven.', 'The lights are on. Nobody lives there yet.']],
        ['Brick', ['One million of them, and he remembers each.', 'Mortar: the relationship.']],
        ['Damp', ['A whole issue on tropical mould. Surprisingly moving.', 'Interview with a dehumidifier.']],
        ['Grey', ['Six greys. The editor recommends the fourth.', 'This page is not blank. It is RAL 7035.']],
      ],
      C1 = ['#e4532d', '#f2efe8', '#1f2b38', '#e7b93c', '#6aa38f', '#c9c5bb'];
    const cover = (i) => {
      const cv = document.createElement('canvas');
      cv.width = low ? 128 : 256;
      cv.height = low ? 164 : 328;
      const g = cv.getContext('2d'),
        w = cv.width,
        h = cv.height,
        q = seeded(M[i][0]),
        dark = i === 0 || i === 2 || i === 4;
      g.fillStyle = C1[i];
      g.fillRect(0, 0, w, h);
      g.fillStyle = g.strokeStyle = dark ? '#f4f1ea' : '#1b1d1f';
      g.textBaseline = 'top';
      g.font = `850 ${w * 0.23}px Archivo, Arial`;
      g.fillText(M[i][0], w * 0.06, h * 0.03);
      g.lineWidth = w * 0.012;
      for (let n = 0; n < 8; n++) {
        g.beginPath();
        (i % 3 === 0
          ? g.rect(w * (0.1 + n * 0.1), h * (0.85 - q() * 0.4), w * 0.07, h * 0.6)
          : i % 3 === 1
            ? g.arc(w / 2, h * 0.62, w * (0.05 + n * 0.05), 0, 4 + q() * 2)
            : g.moveTo(w * 0.08, h * (0.4 + n * 0.065)),
          i % 3 === 2 && g.lineTo(w * 0.92, h * (0.36 + n * 0.065 + q() * 0.05)));
        g.stroke();
      }
      const t = new T.CanvasTexture(cv);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    for (let i = 0; i < (low ? 3 : 6); i++) {
      const f = magF[i % 2],
        u = -1.3 + (i >> 1) * 1.2 + (i % 2) * 0.2,
        y = 1.055,
        [x, z] = f.at(u, 0.24),
        geo = new T.BoxGeometry(0.22, 0.006, 0.285, 1, 1, fine ? 14 : 4),
        p = geo.attributes.position;
      for (let n = 0; n < p.count; n++) p.setY(n, p.getY(n) + 0.003 + 0.012 * (p.getZ(n) / 0.2) ** 2 * (p.getZ(n) < 0 ? 1 : 0.2));
      geo.computeVertexNormals();
      const side = new T.MeshStandardMaterial({ color: '#efece2', roughness: 0.8 }),
        m = new T.Mesh(geo, [side, side, new T.MeshStandardMaterial({ map: cover(i), roughness: 0.34 }), side, side, side]);
      m.castShadow = true;
      const s = ctx.slot({
        at: [x, y, z],
        rot: [PI / 2 - 0.215, 0, 0],
        yaw: f.r,
        r: 0.2,
        accepts: 'magazine',
        name: 'rack',
        sound: 'paper',
      });
      const mg = ctx.thing({
        mesh: m,
        at: [x, y, z],
        r: f.r,
        mass: 0.15,
        kind: 'magazine',
        stuff: 'paper',
        name: M[i][0],
        drag: 0.5,
        slot: s,
        hold: { at: [-0.18, 1.2, 0.38], rot: [0.9, 0, 0] },
        useText: 'Open',
        use: async (api, t) => {
          t.mesh.visible = false;
          let torn = false;
          const v = await read(ctx, api, {
            title: M[i][0],
            author: 'Issue 41, free to look',
            sub: 'MAG',
            lines: M[i][1],
            ink: C1[i],
            w: 0.21,
            h: 0.285,
            thick: 0.006,
            buttons: [
              ['Tear this page out', 'tear'],
              ['Close it', null, 'main'],
            ],
          });
          t.mesh.visible = true;
          if (v === 'tear') {
            torn = true;
            snd('rip', null, 1);
            snd('rip', null, 0.8, 0.8);
            loud(0.95);
            N.cool = 0;
            gain(api, 'libtear', { sanity: -3 });
            api.flag('tore', 1);
            page(M[i], i);
            api.toast('RRRRIP. Eleven heads turn.', 3);
          } else if (gain(api, 'libmag', { sanity: 3 })) api.toast('Photo number 11,402 in the folder "refs".');
          void torn;
        },
        on: { hit: (sp) => loud(sp > 1.5 ? 0.25 : 0.06) },
      });
      void mg;
    }
    const torn = sheet(ctx, {
        at: [0, -4, 0],
        kind: 'paper',
        name: 'torn page',
        back: 1e9,
        useText: 'Look',
        use: async (api, q) => {
          q.mesh.visible = false;
          await inspect(ctx, api, { title: 'The torn page', canvas: q.canvas });
          q.mesh.visible = true;
        },
      }),
      page = (m, i) => {
        torn.title = 'a torn page';
        torn.redraw((g, w, h) => printPage(g, w, h, 4 + (i % 3) * 2, { title: m[0], sub: 'MAG', author: '', lines: m[1] }));
        const P = api0().P;
        torn.set([P.x + Math.sin(P.h) * 0.5, P.y + 1.1, P.z + Math.cos(P.h) * 0.5]);
      };
  }

  // ================================================================ chess with somebody one never meets
  chess(ctx, { G, at: k.chessAt, F0, mat, shiny, warm, snd, seatH: k.chessH, loud });

  // ================================================================ every frame
  farCull(ctx, [G]);
  let seen = 0,
    wasIn = false,
    gateT = 0,
    hum = 0;
  const hot = new Map();
  ctx.update((dt, t, P, S) => {
    const api = api0();
    if (!api) return;
    const d = Math.hypot(P.x + 42, P.z - 59);
    if (d > 60) return;
    const inside2 = inLib(P),
      H = ctx.hands,
      held = H?.held;
    if (!k.over.gone && api.flag('libBack') && k.over.ready) k.over.remove();
    // shelves wake up one at a time, nearest first; places for a book in the hand
    if (inside2 && (seen -= dt) < 0) {
      seen = low ? 0.22 : 0.12;
      let b = null,
        bd = low ? 1.5 : 2.1;
      for (const s of B.strips) {
        if (s.on) continue;
        const q = Math.hypot(s.x - P.x, s.z - P.z);
        if (q < bd && s.y > 0.3 - (q < 1.4 ? 1 : 0)) {
          const f = (P.x - s.x) * Math.sin(s.h) + (P.z - s.z) * Math.cos(s.h);
          if (f > -0.05) {
            bd = q;
            b = s;
          }
        }
      }
      if (b) rouse(b);
    }
    // out of the door with a book that is not borrowed
    if (wasIn && !inside2 && P.y < 4 && held?.lib && !held.lib.borrowed && !held.lib.overdue) {
      gateT = 2.4;
      api.toast('BEEP. The gate knows. Self check is by the lifts.', 3.4);
      gain(api, 'libgate', { sanity: -3 });
      const f = around(P.x, 0, P.z, 12)[0];
      say(f, 'Is that you beeping?', 'talk', 2);
      held.lib.stolen = true;
    }
    if (gateT > 0) {
      if (Math.floor(gateT * 5) !== Math.floor((gateT - dt) * 5)) snd('glass', [P.x, 1.4, P.z], 0.8, 0.62);
      gateT -= dt;
    }
    if (held?.lib?.stolen) {
      if (inside2) held.lib.stolen = false;
      else if (
        !poly.some((p) => inside(p, P.x + 9, P.z) || inside(p, P.x - 9, P.z) || inside(p, P.x, P.z + 9) || inside(p, P.x, P.z - 9))
      ) {
        held.lib.stolen = false;
        const q = held;
        H.putDown?.();
        setTimeout(() => q.goHome(), 700);
        api.toast('Uncle catches up with you. "This one stays with us." He is not even out of breath.', 4.5);
      }
    }
    wasIn = inside2;
    // swivel chairs turn with the eyes
    const st = H?.seat;
    if (st && st.chair !== undefined) {
      const c = chairs[st.chair],
        y = game().yaw,
        e = Math.atan2(Math.sin(y - st.h), Math.cos(y - st.h)),
        w = clamp(e * 2.2, -3.4, 3.4);
      st.spin += (w - st.spin) * Math.min(1, dt * 5);
      if (Math.abs(st.spin) > 0.01) {
        st.h += st.spin * dt;
        c.h = st.h;
        setChair(st.chair);
        if (Math.abs(st.spin) > 1.2 && Math.random() < dt * 3) snd('squeak', [c.x, 0.4, c.z], 0.12, 0.6);
      }
    }
    const sits = st && (st.chair !== undefined || st.bag);
    if (sits) {
      nap.at = [P.x, P.y, P.z];
      nap.r = 1.5;
      nap.when = () => (st.t > 1.6 ? true : false);
    } else if (nap.r) {
      nap.r = 0;
      nap.when = () => false;
      nap.at = [0, -50, 0];
    }
    if (!inside2) {
      N.v = 0;
      shine(0);
      return;
    }
    // how loud it is just now
    const me = game()?.leme;
    let v = 0;
    if (P.v > 4.7) v += 0.62;
    if (me?.pose === 'dance') v += 0.75;
    if (P.air) N.air = true;
    else if (N.air) {
      N.air = false;
      loud(0.38);
    }
    for (const h of H?.awake ?? [])
      if (h.lastHit !== hot.get(h) && !h.lib && h.lastHit !== undefined) {
        hot.set(h, h.lastHit);
        loud(clamp(0.12 + h.mass * 0.12, 0.1, 0.6));
      }
    if (v) N.v = Math.min(1.5, N.v + v * dt * (shutIn() ? 0.05 : 1));
    else N.v = Math.max(0, N.v - dt * 0.34);
    N.cool -= dt;
    const h = (S.min / 60) % 24,
      group = h >= 11 && h < 21.5,
      talk = group && (N.door ?? 1.58) > 0.3,
      level = Math.max(N.v, talk ? 0.45 : 0);
    shine(level > 0.8 ? 2 : level > 0.36 ? 1 : 0);
    if (talk && (hum -= dt) < 0) {
      hum = 0.4 + Math.random() * 0.9;
      const [x, z] = D.at(2.4, 1.4);
      snd('rub', [x, 1.2, z], 0.35, 0.35 + Math.random() * 0.25);
    }
    if (group && !talk && N.quiet !== today(api)) {
      N.quiet = today(api);
      if (gain(api, 'libdoor', { sanity: 4 })) api.toast('You slide their door shut. The whole library breathes out.', 3.6);
    }
    if (N.v < 0.1) {
      N.calm += dt;
      if (N.calm > 60 && N.strikes) {
        N.strikes = 0;
      }
    }
    if (N.v > 0.8 && N.cool <= 0 && game()?.mode === 'walk') shush(api, P).catch((e) => console.warn(e));
  });

  // ---- the task "Find a precedent": the three monographs on the big folio table
  (ctx.does ??= {}).book = async (api) => {
    const had = api.flag('precedent'),
      m = await api.ask('The folio table', 'Three monographs, all heavier than your laptop. Open one, turn some pages, then decide.', [
        ['Rain House, Ipoh', 'rain', { sub: 'one big gutter' }],
        ['Salt Barn School, Kampot', 'salt', { sub: 'walls that stop short' }],
        ['Slow Ramp Library, Penang', 'ramp', { sub: 'nine minutes up' }],
        ['Not now', null],
      ]);
    if (!m) return null;
    let n = 0;
    const r = await read(ctx, api, {
      v: MONO[m],
      w: 0.24,
      h: 0.31,
      buttons: [
        ['Put it down', null],
        ['Use this as my precedent', 'yes', 'main'],
      ],
      turned: () => n++,
    });
    if (r !== 'yes') {
      api.toast('You close it. It thuds. Somebody looks up.');
      loud(0.4);
      return null;
    }
    api.flag('precedent', m);
    api.S.best.site = Math.min(1, (api.S.best.site ?? 0) + (n > 2 ? 0.4 : 0.3));
    void had;
    return { text: `Precedent: ${PREC[m]}. ${n > 2 ? 'You even read it.' : 'You looked at the cover for a long time.'}` };
  };
  return { loud, N, open };
}
export { SUBJECT, closeup };
