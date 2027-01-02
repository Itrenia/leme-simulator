// What one does in the canteen: queue, take a tray, point at dishes, tap the card, sauce, chope, sit, eat, give the tray back, pull teh. Called by canteen.js.
import * as T from '../../engine/three.module.min.js';
import { Build, LOW, canvas, detail } from '../../engine/kit.js';
import { ING, MENU, mats, dish, dishBuild, glassGeo, fine } from './canteen_food.js';
import { meals } from './canteen_hand.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  m2 = (x) => '$' + x.toFixed(2),
  PI = Math.PI;
export default function play(ctx, { L, W, g, Y, RM, stallU, tables, seats, man, pr }) {
  const K = meals(ctx),
    M = mats(),
    H = () => ctx.hands,
    A = K.A,
    at = (f, u, y, v) => {
      const [x, z] = f.at(u, v);
      return [x, Y + y, z];
    },
    put = (m, f, u, y, v, r = 0) => {
      m.position.set(...at(f, u, y, v));
      m.rotation.y = f.h + r;
      g.add(m);
      return m;
    },
    mesh = (draw, mat = M.glaze) => {
      const b = new Build();
      draw(b);
      return b.mesh(mat);
    },
    hour = () => A()?.hour ?? 12,
    open = () => hour() >= 8 && hour() < 20.5,
    shut = () => {
      A().toast(hour() < 8 ? 'Shutters half down. The stall opens at 8.' : 'The stall is closed. Only the smell is left.');
      return true;
    };
  const WHO = ['Uncle Lim', 'Auntie Geok', 'Auntie Lian', 'Uncle Seng', 'Mala boss', 'Kak Yati', 'Uncle Raj'],
    RU = [1.55, 1.45, 1.85, 1.75, 1.97, 1.95, 1.9],
    far = (P, i, d = 5.5) => {
      const [x, , z] = at(L, stallU(i), 0, 4.2);
      return Math.hypot(P.x - x, P.z - z) > d || Math.abs(P.y - RM.y) > 1.5;
    };

  // ================================================================ card readers and the small screen that shows what one owes
  const readers = new Build();
  for (let i = 0; i < 7; i++) {
    const [x, y, z] = at(L, stallU(i) + RU[i], 1.025, 3.27);
    const q = new Build();
    q.rbox('#2b2f33', 0, 0, 0, 0.085, 0.03, 0.15, 0.012, 0, 0.42);
    q.rbox('#dfe4e6', 0, 0.012, 0.012, 0.07, 0.026, 0.085, 0.006, 0, 0.42);
    q.cyl('#2b2f33', 0, 0, -0.02, 0.032, 0.02, 0.026);
    for (let k = 0; k < 4; k++) q.bar('#5fd49a', [-0.018 + k * 0.012, 0.046, 0.012], [-0.018 + k * 0.012, 0.05, -0.002], 0.0016);
    readers.copy(q, x, y, z, L.h);
  }
  g.add(readers.mesh(M.glaze));
  const scrT = canvas(256, 128, () => 0),
    sg = scrT.image.getContext('2d'),
    scr = new T.Mesh(new T.PlaneGeometry(0.2, 0.1), new T.MeshBasicMaterial({ map: scrT, toneMapped: false })),
    scrB = mesh((b) => b.rbox('#22282b', 0, -0.056, -0.012, 0.22, 0.12, 0.02, 0.006).cyl('#22282b', 0, -0.16, -0.012, 0.008, 0.11));
  scr.add(scrB);
  scr.visible = false;
  scr.rotation.order = 'YXZ';
  g.add(scr);
  let bill = null,
    bt = 0;
  const show = (i, a, b) => {
    sg.fillStyle = '#0f1a1c';
    sg.fillRect(0, 0, 256, 128);
    sg.textAlign = 'center';
    sg.textBaseline = 'middle';
    sg.fillStyle = '#8fe3bb';
    sg.font = '700 26px Archivo, Arial';
    sg.fillText(a, 128, 34);
    sg.fillStyle = '#fff';
    sg.font = '800 48px Archivo, Arial';
    sg.fillText(b, 128, 84);
    scrT.needsUpdate = true;
    const p = at(L, stallU(i) + RU[i] + (i === 4 ? -0.02 : 0.02), 1.2, 3.1);
    scr.position.set(...p);
    scr.rotation.y = L.h;
    scr.visible = true;
  };
  const owe = (i, price, then, note = 'Tap card') => {
      bill = { i, price: +price.toFixed(2), then };
      bt = 0;
      show(i, note, price < 0.01 ? '?' : m2(price));
    },
    noBill = () => {
      bill = null;
      scr.visible = false;
    };
  const card = mesh((b) => {
    b.surface('plastic')
      .rbox('#e8f0ee', 0, 0, 0, 0.086, 0.0016, 0.054, 0.0007)
      .box('#c9322e', -0.026, 0.0012, 0.018, 0.026, 0.0008, 0.008, 0, 0, 0, 0)
      .box('#8fa3a8', 0.026, 0.0012, -0.004, 0.02, 0.0008, 0.026, 0, 0, 0, 0);
  });
  card.visible = false;
  g.add(card);
  let cardT = 9;
  const cardTo = V();
  const tap = async (i) => {
    const a = A();
    if (!open() && i) return shut();
    if (!bill || bill.i !== i) {
      a.toast(
        [
          'Order first, then tap.',
          'Order first, then tap.',
          'Point at the dishes first.',
          'Point at a bowl first.',
          'Fill a bowl first.',
          'Point at a plate first.',
          'Point at a plate first.',
        ][i],
        2.2,
      );
      return;
    }
    const b = bill;
    cardTo.set(...at(L, stallU(i) + RU[i], 1.085, 3.27));
    cardT = 0;
    card.visible = true;
    if (b.before && (await b.before(b, a)) === false) return;
    if (bill !== b) return;
    setTimeout(() => {
      if (!K.pay(b.price)) return;
      noBill();
      K.sfx('click', cardTo, 0.8, 1.6);
      a.sfx('ok');
      b.then(b, a);
    }, 420);
  };
  for (let i = 0; i < 7; i++) {
    const [x, y, z] = at(L, stallU(i) + RU[i], 1.05, 3.27);
    K.touch({ at: [x, y, z], size: [0.1, 0.07, 0.17], r: L.h, verb: 'tap card', name: 'card reader', group: g, press: () => tap(i) });
  }
  /** Where food comes over the counter, and the place for the tray on the rail below it. */
  const drop = (i) => at(L, stallU(i) + RU[i] - (i === 4 ? 0.62 : 0.5), 0.885, 3.6),
    railS = [];
  for (let i = 0; i < 7; i++) {
    const p = drop(i),
      [x, z] = L.at(stallU(i), 3.6);
    ctx.rbox(x, z, 4.05, 0.26, L.h, RM.y + 0.88, RM.y + 0.914);
    railS[i] = ctx.slot({ at: [p[0], RM.y + 0.918, p[2]], r: 0.32, accepts: 'tray', yaw: L.h, name: 'tray rail' });
  }
  const give = async (i, kind, o) => {
    const tr = K.trayNear(drop(i), 1.7),
      t = o.drink
        ? await K.drink({ ...o, tray: tr, at: tr ? null : drop(i) })
        : await K.serve(kind, { ...o, tray: tr, at: tr ? null : drop(i) });
    if (!tr) A().toast('No tray. You can carry one plate in your hands, if you are brave.', 3.4);
    return t;
  };

  // ================================================================ trays: two stacks, and one for the halal stall
  const cartB = new Build(),
    stackAt = [
      [8.45, 'round'],
      [21.2, 'round'],
      [29.7, 'halal'],
    ];
  for (const [u, k] of stackAt) {
    const [x, y, z] = at(L, u, 0, 4.12),
      q = new Build();
    q.surface('brushed');
    for (const [a, b] of [
      [-0.2, -0.15],
      [0.2, -0.15],
      [0.2, 0.15],
      [-0.2, 0.15],
    ]) {
      q.cyl('#b9bfc1', a, 0.05, b, 0.012, 0.72, 0.012, 8);
      q.cyl('#2b2f31', a, 0, b, 0.022, 0.03, 0.022, 10, 0, 0, 0);
    }
    q.rbox('#c9ced0', 0, 0.74, 0, 0.46, 0.02, 0.36, 0.008);
    q.rbox('#c9ced0', 0, 0.22, 0, 0.44, 0.016, 0.34, 0.008);
    q.surface();
    const c = k === 'halal' ? '#2f7f6b' : '#8c4a34';
    for (let i = 0; i < 9; i++) {
      const w = 0.42,
        d = 0.31,
        y0 = 0.76 + i * 0.0145;
      q.surface('plastic').rbox(c, ((i % 3) - 1) * 0.002, y0, 0, w, 0.013, d, 0.006, (i % 2) * 0.012);
    }
    q.sweep(
      c,
      [
        [0, 0],
        [-0.013, 0.013],
        [-0.018, 0.012],
        [-0.004, 0],
      ].map(([a, h]) => [-a, h]),
      [
        [-0.19, 0.888, -0.135],
        [0.19, 0.888, -0.135],
        [0.19, 0.888, 0.135],
        [-0.19, 0.888, 0.135],
      ],
      { closed: true },
    );
    q.surface();
    cartB.copy(q, x, y, z, L.h);
    ctx.rbox(x, z, 0.46, 0.36, L.h, RM.y, RM.y + 0.93);
    K.touch({
      at: [x, Y + 0.84, z],
      size: [0.43, 0.15, 0.32],
      r: L.h,
      verb: 'take a tray',
      name: k === 'halal' ? 'halal trays' : 'trays',
      group: g,
      press: () => {
        if (H().held?.kind === 'tray') {
          A().toast('One tray is enough. You are not a waiter.', 2.2);
          return;
        }
        K.giveTray(k);
      },
    });
  }
  g.add(cartB.mesh(M.soft));

  // ================================================================ the queue for chicken rice
  const q0 = stallU(1) - 0.75,
    QP = [
      [q0, 4.12],
      [q0, 4.92],
      [q0 + 0.05, 5.72],
      [q0 + 0.85, 5.8],
      [q0 + 1.65, 5.8],
      [q0 + 2.45, 5.8],
      [q0 + 3.25, 5.8],
    ].map(([u, v]) => L.at(u, v)),
    QH = QP.map((p, i) => {
      const n = QP[i - 1] ?? L.at(q0, 3.2);
      return Math.atan2(n[0] - p[0], n[1] - p[1]);
    });
  const feet = new Build();
  QP.forEach((p, i) => {
    for (const s of [-1, 1]) {
      const c = Math.cos(QH[i]),
        n = Math.sin(QH[i]),
        O = [];
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * PI * 2;
        O.push([Math.sin(a) * 0.042 * (1 + 0.16 * Math.cos(a)), Math.cos(a) * 0.12]);
      }
      feet.prism('#f2c84a', O, p[0] + c * s * 0.085, Y + 0.001, p[1] - n * s * 0.085, 0.002, { ry: QH[i], bevel: 0 });
    }
  });
  const fm = feet.mesh(M.soft, false);
  g.add(fm);
  const ringM = new T.Mesh(
    new T.RingGeometry(0.3, 0.36, LOW ? 24 : 48),
    new T.MeshBasicMaterial({ color: '#ff8a5c', transparent: true, opacity: 0.85, depthWrite: false }),
  );
  ringM.rotation.x = -PI / 2;
  ringM.visible = false;
  g.add(ringM);
  const cast = [],
    line = [],
    WAY = [
      [q0 + 0.9, 4.7],
      [q0 + 4.6, 5.0],
      [q0 + 8.6, 6.2],
      [q0 + 8.6, 9.0],
    ].map(([u, v]) => L.at(u, v));
  const inLine = (o, i) => {
    const [x, z] = QP[i];
    man({
      at: [x, RM.y, z],
      h: QH[i],
      hours: [11, 14.5],
      direct: true,
      steer: (f) => f.qv ?? 0,
      ...o,
      talk: async (api) => {
        const f = me2.body,
          ix = line.indexOf(f);
        f.said = ((f.said ?? -1) + 1) % o.lines.length;
        const w = await api.ask(o.name, o.lines[f.said], [
          ['How long already?', 'q'],
          [o.more?.[0] ?? 'What are you having?', 'm'],
          ['Can I go before you?', 'c'],
          ['See you', 0],
        ]);
        if (w === 'q')
          await api.ask(
            o.name,
            ix <= 0 ? 'I am next. Do not talk to me, I am choosing.' : `${ix} in front of me. So ${ix * 2} minutes, or one Bryan.`,
          );
        if (w === 'm') await api.ask(o.name, o.more?.[1] ?? 'Chicken rice. This is the chicken rice queue.');
        if (w === 'c') {
          await api.ask(
            o.name,
            pick(['No.', 'Got crit? No crit, no cutting.', 'Behind got feet painted on the floor. Those are for you.']),
          );
          if (K.gain('cut', { sanity: 1 })) void 0;
        }
      },
    });
    const me2 = ctx.people.at(-1);
    cast.push(me2);
    return me2;
  };
  inLine(
    {
      look: { like: 13, sex: 'm', hair: 'swept' },
      name: 'Bryan',
      lines: [
        'Roasted, please. No, steamed. No, roasted.',
        'I have been thinking about this order since 10 am.',
        'Wait, where is my card.',
      ],
      more: ['What are you having?', 'Half roasted, half steamed. She will scold me. It is worth it.'],
    },
    0,
  );
  inLine(
    {
      look: 'prof',
      name: 'Prof Quek',
      lines: [
        'No, no, I queue like everybody. The queue is the only honest institution.',
        'A good canteen is a section. Kitchen, counter, void, tree. Look up sometimes.',
        'I see your studio light at 3 am. I see it because I am also awake.',
        'The chilli is the concept. The rice is the structure.',
        'I told your year to simplify. Now they all order plain rice.',
      ],
      more: ['Want to see my model?', 'Please do not show me the model here. Fine, show me quickly. Hm. More rice, less chilli.'],
    },
    1,
  );
  inLine(
    {
      look: { like: 22, sex: 'f', hair: 'long' },
      name: 'Shanti',
      pose: 'phone',
      lines: [
        'Is this the queue for chicken rice or for the rest of my life?',
        'That is a professor, right? Do I say hi? I will not say hi.',
        'I have 12 minutes to eat and get to building 1.',
      ],
      more: ['What is on your phone?', 'They say DSBJ on the channel. What is a bo jio?'],
    },
    2,
  );
  inLine(
    {
      look: { like: 6, sex: 'm', hair: 'crop' },
      name: 'Wei Jie, ISTD',
      lines: [
        'I wrote a script that watches this queue. The script says come at 11.20.',
        'If I add egg, that is one more state to handle.',
      ],
      more: ['Does the script work?', 'It works. I just do not wake up at 11.20.'],
    },
    3,
  );
  inLine(
    {
      look: { like: 19, sex: 'f', hair: 'pony' },
      name: 'Hana, year 1',
      lines: ['Somebody told me to say "add chilli, less rice". I am practising.', 'If I drop my tray here I will change university.'],
      more: ['First time here?', 'First week. I ate cereal for six days.'],
    },
    4,
  );
  let mine = -1,
    front = 0,
    off = 0,
    asking = false,
    cutT = 0,
    busyQ = false;
  const here = (P, p, r) => Math.hypot(P.x - p[0], P.z - p[1]) < r && Math.abs(P.y - RM.y) < 1.2;
  const order = async () => {
    if (asking) return;
    asking = true;
    const a = A();
    try {
      const tired = a.S.energy < 45,
        got = K.count('geok');
      const w = await a.ask(
        'Auntie Geok',
        got ? 'You again. Good. Which one?' : 'Next! Yes, you, with the cardboard. Steamed or roasted?',
        [
          ['Roasted, $4.50', 'roast', { lead: 'bolt' }],
          ['Steamed, $4.50', 'steamed'],
          ['Which one is better?', 'q'],
          ['Sorry, not yet', 0],
        ],
      );
      if (!w) return;
      let s = w;
      if (w === 'q') {
        await a.ask('Auntie Geok', 'You ask me to choose between my own chickens? Steamed. Tells you if the stall is any good.');
        s = 'steamed';
      }
      const extra = tired && !got;
      owe(
        1,
        4.5,
        async () => {
          if (extra) K.gain('geok', { sanity: 6 });
          const t = await give(1, 'chicken', {
            style: s,
            name: s === 'roast' ? 'roasted chicken rice' : 'steamed chicken rice',
            energy: extra ? 30 : 24,
            sanity: 6,
            soup: '#4a2f14',
            say: 'Chicken rice, extra chilli. You are a person again.',
          });
          t.food.lunch = true;
          K.say(
            'Auntie Geok',
            extra ? 'Look at your face. I put more rice. Do not say anything. Next!' : 'Chilli over there. Do not take five. Next!',
          );
          leave();
        },
        'Tap card',
      );
      a.toast('Tap your card on the reader. A tray helps.', 3.4);
    } finally {
      asking = false;
    }
  };
  const leave = () => {
    const i = line.indexOf('me');
    if (i >= 0) line.splice(i, 1);
    mine = -1;
    ringM.visible = false;
  };
  (ctx.does ??= {}).lunch = async (api) => {
    if (line.length && line[0] !== 'me' && busyQ) {
      api.toast(mine > 0 ? `${mine} in front of you. Stay on your feet.` : 'There is a queue. Stand on the last yellow feet.', 3);
      return;
    }
    await order();
  };
  let qT = 0;
  const queue = (dt, P) => {
    const h = hour(),
      on = h >= 11 && h < 14.5;
    busyQ = on;
    if (!cast[0].body) return;
    if (on && !line.some((f) => f !== 'me')) {
      cast.forEach((o, i) => {
        const f = o.body;
        [f.x, f.z] = QP[i];
        f.h = QH[i];
        line.push(f);
        f.way = -1;
      });
      if (mine >= 0) leave();
    }
    if (!on) {
      for (let i = line.length - 1; i >= 0; i--) if (line[i] !== 'me') line.splice(i, 1);
    }
    const close = here(P, QP[2], 26);
    if (!close) {
      if (mine >= 0) leave();
      return;
    }
    // people move up, leave with their plate, come back later as if they were somebody else
    for (const o of cast) {
      const f = o.body;
      f.qv = 0;
      let to, hd;
      if (f.way >= 0) {
        if (f.way >= WAY.length) {
          f.wait -= dt;
          if (f.wait < 0 && line.length < 6) {
            f.way = -1;
            line.push(f);
          }
          continue;
        }
        to = WAY[f.way];
        if (Math.hypot(to[0] - f.x, to[1] - f.z) < 0.25) {
          f.way++;
          if (f.way >= WAY.length) f.wait = 6 + Math.random() * 14;
          continue;
        }
      } else {
        const i = line.indexOf(f);
        if (i < 0) continue;
        to = QP[Math.min(i, 6)];
        hd = QH[Math.min(i, 6)];
      }
      if (f.stop > 0) continue;
      const dx = to[0] - f.x,
        dz = to[1] - f.z,
        d = Math.hypot(dx, dz);
      if (d > 0.05) {
        const v = Math.min(1.25, d * 4),
          block = Math.hypot(P.x - f.x - (dx / d) * 0.4, P.z - f.z - (dz / d) * 0.4) < 0.45 && d > 0.3;
        if (block) continue;
        f.x += (dx / d) * v * dt;
        f.z += (dz / d) * v * dt;
        f.qv = v;
        hd = d > 0.25 ? Math.atan2(dx, dz) : hd;
      }
      if (hd !== undefined) {
        const e = Math.atan2(Math.sin(hd - f.h), Math.cos(hd - f.h));
        f.h += e * Math.min(1, dt * 6);
      }
    }
    const tail = line.length;
    if (mine < 0) {
      if (tail < 7 && on && here(P, QP[tail], 0.62) && P.v < 1.5) {
        line.push('me');
        mine = tail;
        off = 0;
        A().toast(tail ? `You are in the queue. ${tail} in front of you.` : 'You are next.', 2.6);
        K.sfx('click', null, 0.5);
      } else if (on && tail && here(P, QP[0], 1.05) && !bill) {
        cutT += dt;
        if (cutT > 2.2) {
          cutT = -14;
          const f = line.find((q) => q !== 'me');
          K.say(
            f?.o?.name ?? 'Somebody',
            pick(['Eh, the queue is behind.', 'Hello, got queue, you know.', 'Behind, behind. We are also hungry.']),
          );
          A().fx({ sanity: -1 });
        }
      }
    } else {
      const i = line.indexOf('me');
      if (i !== mine) {
        mine = i;
        if (i > 0) {
          A().toast(`Move up. ${i} in front of you.`, 1.8);
          K.sfx('click', null, 0.5);
        }
      }
      if (!here(P, QP[i], 1.9)) {
        off += dt;
        if (off > 5) {
          A().toast('You left the queue. Somebody took your place in one second.', 3);
          leave();
        }
      } else off = 0;
      if (i === 0 && here(P, QP[0], 0.8) && !asking && !bill && (qT -= dt) < 0) {
        qT = 12;
        order();
      }
    }
    const m = mine >= 0 ? QP[mine] : on && tail < 7 && here(P, QP[tail], 5) ? QP[tail] : null;
    ringM.visible = !!m;
    if (m) {
      ringM.position.set(m[0], Y + 0.012, m[1]);
      ringM.material.opacity = 0.55 + 0.3 * Math.sin(performance.now() / 260);
    }
    const f0 = line[0];
    if (f0 && f0 !== 'me' && Math.hypot(f0.x - QP[0][0], f0.z - QP[0][1]) < 0.2 && f0.stop <= 0) {
      front += dt;
      if (front > (f0 === cast[0].body ? 7.5 : 4.2)) {
        front = 0;
        line.shift();
        f0.way = 0;
        K.sfx('ceramic', at(L, q0, 1.1, 3.2), 0.6);
      }
    }
  };

  // ================================================================ economic rice: point, point, point
  const c2 = stallU(2),
    rows = [];
  let plate = null,
    items = [],
    said = 0;
  const clearPlate = () => {
    plate?.removeFromParent();
    plate?.traverse((n) => n.geometry?.dispose());
    plate = null;
    items = [];
  };
  MENU.forEach((k, i) => {
    const u = c2 - 1.88 + (i % 8) * 0.45,
      v = 2.9 + (i >> 3) * 0.3,
      p = at(L, u, 1.08, v),
      q = ING[k];
    rows.push(p);
    K.touch({
      at: p,
      size: [0.4, 0.09, 0.27],
      r: L.h,
      verb: 'point at',
      name: q.t,
      group: g,
      press: async (h, api) => {
        if (!open()) return shut();
        if (bill && bill.i !== 2) noBill();
        if (items.length >= 4) {
          K.say('Auntie Lian', 'Four already. This is a plate, not a site.');
          return;
        }
        items.push(k);
        K.sfx('metal', p, 0.5, 0.9);
        flyFrom(k, p);
        const n = items.length;
        setTimeout(() => {
          if (!items.length) return;
          const keep = [...items];
          plate?.removeFromParent();
          const d = dish('caifan', { items: keep });
          plate = d.mesh;
          put(plate, L, c2 + 1.62, 1.03, 3.0);
          K.sfx('ceramic', p, 0.5);
        }, 420);
        K.say(
          'Auntie Lian',
          n === 1
            ? pick([`${q.t}. Next one?`, `${q.t}, okay. What else?`])
            : n === 2
              ? 'Second one. Faster ah, behind got people.'
              : n === 3
                ? k === 'fish'
                  ? 'Fish. You did not ask the price. Good, brave.'
                  : 'Okay, three. Tap your card. Or one more?'
                : 'Four! Rich.',
          2.6,
        );
        const sum = () => {
            const fish = items.includes('fish'),
              cheap = items.length < 4 && !items.some((q2) => ING[q2].meat) && items.length > 0;
            return { fish, cheap, c: cheap ? 0.6 + items.length * 0.6 : 0.7 + items.reduce((a, q2) => a + ING[q2].p, 0) };
          },
          s = sum();
        owe(
          2,
          s.c,
          async (b, a) => {
            const s2 = sum(),
              its = [...items];
            clearPlate();
            await give(2, 'caifan', {
              items: its,
              name: its.map((q2) => ING[q2].t.toLowerCase()).join(', '),
              energy: 14 + its.length * 3,
              sanity: s2.cheap ? 7 : s2.fish ? 1 : 5,
              soup: '#b5651a',
              say: s2.fish
                ? 'Best fish of your life. It cost one sheet of acrylic.'
                : s2.cheap
                  ? 'Full, for the price of a bus ride. You tell three people immediately.'
                  : 'Curry on everything. As designed.',
            });
            K.say(
              'Auntie Lian',
              s2.fish
                ? `${m2(b.price)}. You asked for no price, and that was the mistake.`
                : s2.cheap
                  ? `Student ah? ${m2(b.price)}. Eat more meat next time.`
                  : `${m2(b.price)}. No receipt, no appeal.`,
            );
          },
          its(items.length),
        );
      },
    });
  });
  const its = (n) => `${n} dish${n > 1 ? 'es' : ''}`;
  const flyM = [],
    fa = V(),
    fb = V();
  let flyK = 9;
  const flyFrom = (k, p) => {
    const m = (flyM[k] ??= (() => {
      const b = new Build();
      for (let i = 0; i < 4; i++) ING[k].d(b, (i % 2) * 0.03 - 0.015, 0, (i >> 1) * 0.03 - 0.015, i + 1, 0);
      return b.mesh(M.soft);
    })());
    for (const q in flyM) flyM[q].visible = false;
    g.add(m);
    m.visible = true;
    flyM.now = m;
    fa.set(p[0], p[1] + 0.05, p[2]);
    fb.set(...at(L, c2 + 1.62, 1.07, 3.0));
    flyK = 0;
  };

  // ================================================================ mala by weight
  const c4 = stallU(4),
    ML = ['cabbage', 'broccoli', 'potato', 'luncheon', 'prawn', 'tofu', 'kangkong', 'sausage', 'sprouts'];
  let gram = 0,
    heat = 1,
    inBowl = 0;
  ML.forEach((k, i) => {
    const p = at(L, c4 - 1.9 + i * 0.32, 1.09, 3.1),
      m = ING[k].meat;
    K.touch({
      at: p,
      size: [0.29, 0.12, 0.4],
      r: L.h,
      verb: 'add',
      name: ING[k].t.replace('The ', ''),
      group: g,
      press: async () => {
        if (!open() || hour() < 10) return shut();
        if (bill && bill.i !== 4) noBill();
        inBowl++;
        const w = (m ? 55 : 38) + Math.round(Math.random() * 25);
        gram += w;
        K.sfx(pick(['foam', 'cloth']), p, 0.8);
        K.sfx('metal', at(L, c4 + 1.5, 1.1, 3.05), 0.3, 1.4);
        if (inBowl === 7) K.say('Mala boss', 'Your bowl is one kilo already. Feeding who?');
        owe(
          4,
          (gram / 100) * 2.1,
          async (b, a) => {
            const h = heat,
              g0 = gram;
            gram = inBowl = 0;
            await give(4, 'mala', {
              name: `mala, ${['mild', 'medium', 'very hot'][h]}`,
              energy: 20,
              sanity: [3, 7, -4][h],
              soup: '#9c1f10',
              say: [
                'The uncle says mild is for tourists. It is still quite spicy.',
                'Lips numb, mind clear. The section problem solves itself.',
                'You can hear colours. You read the fire plan in the toilet for half an hour. It is a good plan.',
              ][h],
              done: (t, api) => {
                if (h === 2) {
                  api.pass(30, false);
                  api.flag('dala', (api.flag('dala') ?? 0) + 1);
                }
              },
            });
            K.say('Mala boss', g0 > 500 ? `${g0} grams. Good luck.` : `${g0} grams. On diet?`);
          },
          `${gram} g`,
        );
        bill.before = async (b, a) => {
          heat = await a.ask('Mala boss', `${gram} grams, ${m2(b.price)}. What level?`, [
            ['Mild, 小辣', 0],
            ['Medium, 中辣', 1],
            ['Very hot, 大辣', 2],
          ]);
        };
      },
    });
  });

  // ================================================================ the other stalls: plates to point at
  const samples = new Build(),
    was = fine.k;
  const sample = (i, du, kind, o, price, meal, v = 3.08) => {
    const u = stallU(i) + du,
      p = at(L, u, 1.027, v);
    let hh = 0.05;
    if (kind === 'glass') {
      const q = new Build();
      glassGeo(q, 0.034, 0.125, o.liquid);
      q.lathe(
        '#e6f0f1',
        [
          [0.0338, 0.116],
          [0.0343, 0.126],
          [0.0325, 0.126],
          [0.032, 0.116],
        ],
        0,
        0,
        0,
        { seg: 16 },
      );
      q.surface('glass').cyl(o.liquid, 0, 0.1, 0, 0.0315, 0.012, 0.032, 16);
      if (o.ice)
        for (let k = 0; k < 4; k++)
          q.rbox('#e6f3f5', Math.cos(k * 1.6) * 0.012, 0.1 + (k % 2) * 0.008, Math.sin(k * 1.6) * 0.012, 0.018, 0.016, 0.018, 0.003, k);
      samples.copy(q, ...p, L.h);
      hh = 0.13;
    } else {
      fine.k = 0.6;
      detail.k = 0.7;
      samples.copy(dishBuild(kind, o), ...p, L.h);
      fine.k = was;
      detail.k = 1;
    }
    K.touch({
      at: [p[0], p[1] + hh / 2, p[2]],
      size: [kind === 'glass' ? 0.1 : 0.25, hh + 0.03, kind === 'glass' ? 0.1 : 0.25],
      r: L.h,
      verb: 'order',
      name: `${meal.name}, ${m2(price)}`,
      group: g,
      press: () => {
        if (i ? !open() : hour() < 7 || hour() > 21) return shut();
        if (i === 6 && hour() < 10) {
          K.say('Uncle Raj', "Fryer still cold. Ten o'clock.");
          return;
        }
        owe(i, price, (b, a) => meal.go(a), meal.name.split(',')[0].slice(0, 15));
        K.say(WHO[i], pick(meal.ask), 2.4);
      },
    });
  };
  const plain = (i, kind, o, say) => async () => {
    await give(i, kind, o);
    if (say) K.say(WHO[i], pick(say));
  };
  sample(3, -0.02, 'noodles', { style: 'ban' }, 4.5, {
    name: 'Ban mian',
    ask: ['Ban mian. Chilli or no chilli? Say before I put.'],
    go: plain(
      3,
      'noodles',
      {
        style: 'ban',
        name: 'ban mian',
        energy: 20,
        sanity: 5,
        soup: '#d9b56a',
        say: 'The egg yolk breaks at the right moment. Small wins.',
      },
      ['Number 41! That is you. Hot, hot.'],
    ),
  });
  sample(3, 0.33, 'noodles', { style: 'bcm' }, 4.5, {
    name: 'Bak chor mee',
    ask: ['Dry, chilli, vinegar. Correct.'],
    go: plain(
      3,
      'noodles',
      {
        style: 'bcm',
        name: 'bak chor mee',
        energy: 19,
        sanity: 6,
        soup: '#a8652a',
        say: 'You stand at the vinegar for longer than is normal.',
      },
      ['Mix it first. Do not photo it first.'],
    ),
  });
  sample(3, 0.68, 'noodles', { style: 'laksa' }, 4.8, {
    name: 'Laksa',
    ask: ['Laksa. White shirt today? Brave.'],
    go: plain(
      3,
      'noodles',
      { style: 'laksa', name: 'laksa', energy: 21, sanity: 4, soup: '#d8683a', say: 'One drop on the shirt. Of course one drop.' },
      ['Slowly. It jumps.'],
    ),
  });
  sample(5, -0.02, 'nasi', {}, 4, {
    name: 'Nasi lemak',
    ask: ['Dik, sambal on top, ya?'],
    go: plain(
      5,
      'nasi',
      { name: 'nasi lemak', energy: 20, sanity: 6, soup: '#a5321a', say: 'She gave extra ikan bilis without saying anything.' },
      ['Tray goes back to the teal rack, ya. Thank you, dik.'],
    ),
  });
  sample(5, 0.29, 'penyet', {}, 5.5, {
    name: 'Ayam penyet',
    ask: ['Penyet means smashed. Like you, today.'],
    go: plain(5, 'penyet', { name: 'ayam penyet', energy: 23, sanity: 5, soup: '#a3240f', say: 'Smashed, crispy, gone.' }, [
      'Sambal today a bit strong. I warn you first.',
    ]),
  });
  let buzz = null;
  const buzzer = K.stack(
    () => ({
      mesh: mesh((b) => {
        b.surface('plastic').rbox('#22262a', 0, 0, 0, 0.085, 0.024, 0.13, 0.011).rbox('#d84a2e', 0, 0.02, 0.028, 0.05, 0.008, 0.028, 0.004);
        for (let i = 0; i < 4; i++) b.cyl('#ff5a4a', -0.024 + i * 0.016, 0.023, -0.03, 0.004, 0.003, 0.004, 8);
      }),
      at: [0, -50, 0],
      mass: 0.2,
      kind: 'buzzer',
      name: 'buzzer',
      stuff: 'plastic',
    }),
    2,
  );
  const western = (o) => async (a) => {
    K.say('Uncle Raj', 'Ten minutes. It will ring. Do not shake the buzzer.');
    const t = await buzzer(H().held ? 'x' : 'hand');
    if (!H().held || H().held !== t) {
      const tr = K.trayNear(drop(6), 1.7);
      tr ? K.onTray(tr, t, 'side') : t.set(drop(6));
    }
    buzz = { t: 11, o, thing: t, ring: 0 };
    void a;
  };
  sample(6, 0.33, 'western', { style: 'pepper' }, 6.5, {
    name: 'Chicken chop, pepper',
    ask: ['Black pepper. My own recipe.'],
    go: western({
      style: 'pepper',
      name: 'chicken chop, black pepper',
      energy: 25,
      sanity: 5,
      soup: '#3a2413',
      say: 'Fries, coleslaw, a chop the size of an A5 sheet.',
    }),
  });
  sample(6, 0.66, 'western', { style: 'mushroom' }, 6.5, {
    name: 'Chicken chop, mushroom',
    ask: ['Mushroom. Also my own recipe.'],
    go: western({
      style: 'mushroom',
      name: 'chicken chop, mushroom',
      energy: 24,
      sanity: 6,
      soup: '#a88a62',
      say: 'Gravy to the edge of the plate. Full bleed.',
    }),
  });
  sample(6, 0.98, 'fries', {}, 4, {
    name: 'Cheese fries',
    ask: ['To share, right?'],
    go: plain(6, 'fries', { name: 'cheese fries', energy: 13, sanity: 5, soup: '#e6ad3e', say: 'You said share. You ate them alone.' }, [
      'Finish by seven, or it becomes mashed potato.',
    ]),
  });
  sample(0, 0.05, 'glass', { liquid: '#b5702f', ice: 1 }, 1.6, {
    name: 'Teh peng',
    ask: ['Teh peng. Less ice, more drink, I also lose money.'],
    go: async () =>
      give(0, 0, {
        drink: 1,
        ice: 1,
        name: 'teh peng',
        liquid: '#b5702f',
        energy: 9,
        sanity: 2,
        say: 'Sweet, cold, brown. Your blood type.',
      }),
  });
  sample(0, 0.22, 'glass', { liquid: '#efe6cc', ice: 1 }, 1.2, {
    name: 'Barley',
    ask: ['Barley. Good for the heat. Good for the crit.'],
    go: async () =>
      give(0, 0, {
        drink: 1,
        ice: 1,
        name: 'barley',
        liquid: '#e9dfc0',
        energy: 6,
        sanity: 2,
        say: 'Your grandmother approves from a distance.',
      }),
  });
  sample(0, 0.39, 'glass', { liquid: '#c9d86a', ice: 1 }, 1.5, {
    name: 'Lime juice',
    ask: ['Lime juice. Wake up a bit.'],
    go: async () =>
      give(0, 0, {
        drink: 1,
        ice: 1,
        name: 'lime juice',
        liquid: '#cfdc7a',
        energy: 7,
        sanity: 2,
        say: 'Sour. Every pore is paying attention.',
      }),
  });
  sample(0, 0.72, 'toast', {}, 1.8, {
    name: 'Kaya toast',
    ask: ['Toast. Butter inside is not for looking.'],
    go: plain(0, 'toast', { name: 'kaya toast', energy: 11, sanity: 3, tool: false, say: 'Kaya on one finger, crumbs on the drawing.' }),
  });
  g.add(samples.mesh(M.soft, false));

  // ================================================================ sauce station: pumps, spoons, saucers, tissue
  const SX = 16.7,
    sv = 5.5,
    st = new Build(),
    P3 = [
      ['chilli', '#b5281c', 0.12],
      ['dark soy sauce', '#2a140c', 0.36],
      ['garlic chilli', '#e07a2a', 0.6],
    ],
    put2 = (q, u, y, v) => st.copy(q, ...at(L, u, y, v), L.h);
  {
    const q = new Build();
    q.surface('brushed');
    for (let k = 0; k < 3; k++) {
      q.lathe(
        '#c3c9cb',
        [
          [0, 0],
          [0.05, 0],
          [0.052, 0.004],
          [0.058, 0.15],
          [0.055, 0.15],
          [0.049, 0.008],
          [0, 0.006],
        ],
        -0.85 + k * 0.19,
        0,
        0.02,
      );
    }
    put2(q, SX, 0.96, sv);
    fine.k = 0.7;
    for (let k = 0; k < 3; k++)
      for (let m = 0; m < (k === 2 ? 7 : 6); m++) {
        const c = new Build();
        const kk = ['spoon', 'fork', 'chopsticks'][k];
        c.surface(k === 2 ? 'timber' : 'metal');
        const a = m * 1.05,
          r = 0.03;
        if (k === 2)
          c.bar(
            '#a5622e',
            [Math.cos(a) * 0.02, 0.01, Math.sin(a) * 0.02],
            [Math.cos(a) * 0.05, 0.25, Math.sin(a) * 0.05],
            0.002,
            6,
            0.0035,
          );
        else {
          c.bar('#d5dadb', [Math.cos(a) * 0.012, 0.01, Math.sin(a) * 0.012], [Math.cos(a) * r, 0.17, Math.sin(a) * r], 0.003, 6);
          if (k)
            for (let j = -1; j < 2; j++)
              c.bar(
                '#d5dadb',
                [Math.cos(a) * r + j * 0.007, 0.165, Math.sin(a) * r],
                [Math.cos(a) * r * 1.15 + j * 0.007, 0.215, Math.sin(a) * r * 1.15],
                0.0016,
                5,
              );
          else c.ball('#d5dadb', Math.cos(a) * r * 1.12, 0.192, Math.sin(a) * r * 1.12, [0.017, 0.027, 0.006], 12, -a);
        }
        void kk;
        put2(c, SX - 0.85 + k * 0.19, 0.96, sv + 0.02);
      }
    fine.k = 1;
    const s = new Build();
    s.surface('plastic');
    for (let k = 0; k < 9; k++)
      s.lathe(
        '#fbfaf5',
        [
          [0, 0],
          [0.026, 0],
          [0.036, 0.007],
          [0.042, 0.0175],
          [0.034, 0.009],
          [0, 0.003],
        ],
        0,
        k * 0.0075,
        0,
      );
    put2(s, SX - 0.2, 0.96, sv);
    const x = new Build();
    x.rbox('#e4d6b8', 0, 0, 0, 0.26, 0.1, 0.17, 0.01);
    for (let k = 0; k < 6; k++)
      x.rbox(
        ['#3fa7c4', '#d8567a', '#7aa93c'][k % 3],
        -0.075 + (k % 3) * 0.075,
        0.085 + (k > 2 ? 0.012 : 0),
        -0.035 + (k > 2 ? 0.06 : 0),
        0.068,
        0.024,
        0.1,
        0.008,
        k * 0.2,
        0.3,
      );
    put2(x, SX + 0.92, 0.96, sv);
  }
  ['spoon', 'fork', 'chopsticks'].forEach((k, i) =>
    K.touch({
      at: at(L, SX - 0.85 + i * 0.19, 1.07, sv + 0.02),
      size: [0.13, 0.24, 0.13],
      r: L.h,
      verb: 'take',
      name: k,
      group: g,
      press: () => K.giveTool(k, at(L, SX, 0.96, sv)),
    }),
  );
  K.touch({
    at: at(L, SX - 0.2, 1.0, sv),
    size: [0.1, 0.1, 0.1],
    r: L.h,
    verb: 'take',
    name: 'saucer',
    group: g,
    press: async () => {
      const free = pumps.find((p) => !p.slot.thing);
      if (H().held && free) {
        const t = await K.saucer('x');
        t.putIn(free.slot);
      } else await K.saucer();
    },
  });
  K.touch({
    at: at(L, SX + 0.92, 1.04, sv),
    size: [0.28, 0.16, 0.19],
    r: L.h,
    verb: 'take',
    name: 'tissue packet',
    group: g,
    press: async () => {
      const tr = K.trayNear(at(L, SX, 0.96, sv), 1);
      const t = await K.tissue(tr ? 'x' : 'hand');
      if (tr) K.onTray(tr, t, 'side');
      A().toast('A packet of tissue. In this country it is also a deed of ownership. Put it on a table.', 3.8);
    },
  });
  const pumps = P3.map(([n, c, du]) => {
    const q = new Build();
    q.surface('plastic').lathe(
      '#f1ede2',
      [
        [0, 0],
        [0.052, 0],
        [0.056, 0.006],
        [0.056, 0.17],
        [0.046, 0.19],
        [0.03, 0.194],
        [0, 0.194],
      ],
      0,
      0,
      0,
    );
    q.lathe(
      c,
      [
        [0.0565, 0.05],
        [0.0568, 0.05],
        [0.0568, 0.13],
        [0.0565, 0.13],
      ],
      0,
      0,
      0,
    );
    q.cyl('#33383b', 0, 0.19, 0, 0.024, 0.02, 0.022);
    q.surface();
    put2(q, SX + du, 0.96, sv + 0.02);
    const hd = mesh((b) => {
      b.surface('plastic').cyl('#33383b', 0, -0.05, 0, 0.007, 0.06, 0.007);
      b.rbox('#33383b', 0, 0.006, -0.012, 0.036, 0.016, 0.06, 0.007);
      b.tube(
        '#33383b',
        [
          [0, 0.012, -0.03],
          [0, 0.014, -0.085],
          [0, 0.004, -0.108],
          [0, -0.014, -0.112],
        ],
        0.0065,
        { seg: 10 },
      );
    });
    put(hd, L, SX + du, 0.96 + 0.262, sv + 0.02);
    const btn = ctx.button({
        mesh: hd,
        axis: '-y',
        travel: 0.045,
        verb: 'pump',
        name: n,
        sound: 'squeak',
        pitch: 1.4,
        on: { press: () => (o.k = 1) },
      }),
      o = { btn, k: 0 };
    const [x, y, z] = at(L, SX + du, 0.96, sv + 0.02 - 0.112);
    o.slot = ctx.slot({ at: [x, y + 0.002, z], r: 0.075, accepts: 'saucer', name: `under the ${n}` });
    ctx.pour({ from: { at: [x, Y + 1.19, z], flow: () => o.k }, into: ['saucer', 'food'], color: c, rate: 0.034 });
    return o;
  });
  g.add(st.mesh(M.soft));
  {
    const [x, z] = L.at(SX, sv);
    ctx.rbox(x, z, 2.3, 0.62, L.h, RM.y, RM.y + 1.0);
  }

  // ================================================================ chope: whoever leaves something on a table has it
  let chope = null,
    peakT = 5;
  const taken = new T.InstancedMesh(
    (() => {
      const b = new Build();
      b.surface('plastic').rbox('#f6f6f2', 0, 0, 0, 0.108, 0.024, 0.072, 0.008).rbox('#d8567a', 0, 0.0004, 0, 0.044, 0.0244, 0.0728, 0.008);
      b.surface('fabric')
        .bar('#26407a', [-0.3, 0.03, 0.13], [0.22, 0.03, 0.17], 0.012, 8, 0.03)
        .bar('#c9a06a', [-0.3, 0.03, 0.13], [-0.37, 0.03, 0.125], 0.009, 8);
      return b.geo();
    })(),
    M.soft,
    16,
  );
  taken.count = 0;
  taken.frustumCulled = false;
  g.add(taken);
  const mt = new T.Matrix4(),
    showTaken = () => {
      let n = 0;
      for (const t of tables) if (t.full && n < 16) taken.setMatrixAt(n++, mt.makeRotationY(t.h + n * 1.3).setPosition(t.x, t.y, t.z));
      taken.count = n;
      taken.instanceMatrix.needsUpdate = true;
    };
  for (const t of tables) {
    t.slot = ctx.slot({
      at: [t.x, t.y, t.z],
      r: 0.3,
      accepts: (q) => ['tissue', 'card', 'umbrella', 'model'].includes(q.kind),
      name: 'this table',
      on: {
        put: (q, api) => {
          if (t.full) {
            K.say('Somebody', 'Eh, sorry, I chope already.');
            q.wake();
            q.throw([0.6, 1.2, 0.4]);
            return;
          }
          if (chope && chope !== t && chope.slot.thing) api.toast('Two tables? Greedy.', 2);
          chope = t;
          if (K.gain('chope', { sanity: 2 })) api.toast('Choped. One packet of tissue, legally binding.', 3.4);
          else api.toast('This table is yours again.', 2.2);
        },
        take: () => {
          if (chope === t) chope = null;
        },
      },
    });
  }
  for (const s of seats) {
    const t = tables.find((q) => q.seats?.includes(s));
    K.seat({
      at: s.at,
      h: s.h,
      height: s.high ?? 0.47,
      kind: 'chair',
      on: {
        sit: (h, api) => {
          if (t?.full)
            setTimeout(() => {
              if (H().seat === h) {
                H().stand();
                K.say('Somebody with a tray', 'Sorry ah, this one got people. See? Tissue.');
                api.fx({ sanity: -1 });
              }
            }, 1100);
        },
      },
    });
  }

  // ================================================================ tray return
  const rackN = [0, 0];
  [
    [35.1, false],
    [37.4, true],
  ].forEach(([u, hal], r) => {
    for (let y = 2; y < 5; y++)
      for (let q = 0; q < 3; q++) {
        const s = ctx.slot({
          at: at(L, u + (q - 1) * 0.61, 0.257 + y * 0.24, 0.62),
          r: 0.24,
          accepts: 'tray',
          yaw: L.h,
          name: hal ? 'halal rack' : 'tray rack',
          on: {
            put: (t, api) => {
              const riders = [...K.foods].filter(
                  (f) => Math.hypot(f.at.x - t.at.x, f.at.z - t.at.z) < 0.3 && Math.abs(f.at.y - t.at.y) < 0.15,
                ),
                mix = riders.some((f) => f.halal === false && f.bites) && hal,
                wrong = t.halal !== hal || mix,
                full = riders.some((f) => f.bites && !K.isEaten(f));
              t.back = performance.now();
              rackN[r]++;
              const n = (api.flag('trays') ?? 0) + 1;
              if (wrong) {
                api.sfx('bad');
                K.say(
                  'Mdm Sal',
                  hal
                    ? 'That one is not from the halal stall. Brown goes left. Never mind, I move it.'
                    : 'Green tray goes to the teal rack, right side. Never mind, I move it.',
                );
                return;
              }
              api.flag('trays', n);
              if (full) K.say('Mdm Sal', 'Never finish? Next time take less, ah.');
              else if (K.gain('tray', { sanity: 4 })) K.say('Mdm Sal', 'Thank you ah. Your mother raised you well.');
              else
                api.toast(
                  pick(['Clack. You are building a reputation.', `Tray number ${n}. Mdm Sal says you can start work on Monday.`]),
                  3,
                );
              if (n === 25) api.toast('25 trays. Mdm Sal gives you a hairnet of honour.', 4);
            },
          },
        });
        s.o.rack = true;
      }
  });

  // ================================================================ water: hold the lever, watch the level
  const cu = 39.4;
  const lever = mesh((b) => b.surface('plastic').rbox('#2f86b5', 0, -0.045, 0.012, 0.05, 0.075, 0.014, 0.006), M.glaze);
  put(lever, L, cu, 1.36, 0.6);
  const tapW = ctx.button({ mesh: lever, axis: '-z', travel: 0.014, verb: 'hold for', name: 'cold water', sound: 'click' });
  const wp = at(L, cu, 1.4, 0.57);
  ctx.pour({
    from: { at: wp, flow: () => (tapW.down ? 0.9 : 0), drain: Y + 1.155 },
    into: ['flask', 'drink', 'cup', 'cupnoodle'],
    color: '#cfe8f0',
    rate: 0.16,
    on: {
      level: (v, t) => {
        if (v > 0.97 && !t.fullSaid) {
          t.fullSaid = 1;
          if (t.kind === 'flask') A().toast(`Full. The counter says ${48212 + (A().flag('flasks') ?? 0)} bottles saved.`, 3);
          A().flag('flasks', (A().flag('flasks') ?? 0) + 1);
        }
      },
    },
  });
  const fl = mesh((b) => {
    b.surface('metal').lathe(
      '#3a8fa3',
      [
        [0, 0],
        [0.034, 0],
        [0.036, 0.004],
        [0.036, 0.16],
        [0.028, 0.185],
        [0.025, 0.188],
        [0.025, 0.205],
        [0.022, 0.205],
        [0.022, 0.18],
        [0.031, 0.158],
        [0.031, 0.008],
        [0, 0.007],
      ],
      0,
      0,
      0,
    );
    b.surface('paper').lathe(
      '#f2c84a',
      [
        [0.0365, 0.06],
        [0.0366, 0.1],
      ],
      0,
      0,
      0,
    );
  });
  const fslot = ctx.slot({ at: at(L, cu, 1.156, 0.57), r: 0.12, accepts: ['flask', 'drink', 'cup', 'cupnoodle'], name: 'under the tap' });
  ctx.thing({
    mesh: fl,
    at: at(L, cu - 0.0, 1.156, 0.57),
    shape: 'cyl',
    mass: 0.35,
    kind: 'flask',
    name: 'your bottle',
    stuff: 'metal',
    level: 0.1,
    liquid: '#cfe8f0',
    inner: 0.021,
    volume: 0.6,
    slot: fslot,
    useText: 'Drink',
    use: (api, t) => {
      if (t.level < 0.12) {
        api.toast('Empty. Hold the blue lever at the cooler.', 2.6);
        return;
      }
      t.set(t.level - 0.3);
      t.fullSaid = 0;
      K.sfx('pour', t.at, 0.6, 1.6);
      if (!K.gain('water', { energy: 3, sanity: 1 }, 3)) api.toast('You are now mostly water.', 2.2);
      else api.toast(pick(['Cold, free, 11 degrees.', 'When did you last drink water?', 'You drink half at once.']), 2.6);
    },
  });

  // ================================================================ microwaves and hot water in the west wing
  const mw = 10.9;
  const micros = [-1.3, -0.7].map((q, i) => {
    const d = mesh((b) => {
      b.rbox('#e9e9e4', 0.18, 0, 0, 0.37, 0.27, 0.022, 0.006);
      b.rbox('#15181a', 0.17, 0.035, 0.003, 0.29, 0.2, 0.02, 0.004);
      b.bar('#c9ced0', [0.345, 0.05, 0.024], [0.345, 0.22, 0.024], 0.006, 8);
    });
    put(d, W, mw + q - 0.24, 0.95, 0.595);
    const dr = ctx.hinge({ mesh: d, axis: '-y', max: 1.9, mass: 1.5, name: 'microwave', sound: 'clack' }),
      btn = mesh((b) => b.rbox('#4f8f63', 0, 0, 0, 0.05, 0.03, 0.012, 0.004));
    put(btn, W, mw + q + 0.18, 1.0, 0.592);
    const lamp = new T.Mesh(
      new T.PlaneGeometry(0.27, 0.18),
      new T.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0.5 }),
    );
    put(lamp, W, mw + q - 0.07, 1.085, 0.612);
    lamp.visible = false;
    const slot = ctx.slot({
        at: at(W, mw + q - 0.05, 0.968, 0.42),
        r: 0.16,
        accepts: ['food', 'cupnoodle', 'drink', 'flask'],
        name: 'microwave',
        on: {},
      }),
      o = { t: 0, lamp, dr, slot, i };
    ctx.button({
      mesh: btn,
      axis: '-z',
      travel: 0.006,
      verb: 'start',
      name: 'microwave',
      on: {
        press: (h, api) => {
          if (dr.value > 0.1) {
            api.toast('Door first.');
            return;
          }
          if (o.t > 0) {
            o.t = 0.01;
            return;
          }
          o.t = 6;
          K.sfx('click', slot.pos, 0.8);
        },
      },
    });
    return o;
  });
  void 0;
  const hot = mesh((b) => {
    b.surface('plastic').rbox('#c23a2a', 0, 0, 0.012, 0.03, 0.014, 0.05, 0.005);
  });
  put(hot, W, mw + 0.1, 1.08, 0.58);
  const hotK = ctx.button({ mesh: hot, axis: '-y', travel: 0.012, verb: 'hold for', name: 'hot water', sound: 'click' });
  ctx.pour({
    from: { at: at(W, mw + 0.1, 1.03, 0.625), flow: () => (hotK.down ? 0.8 : 0), drain: Y + 0.94 },
    into: ['cupnoodle', 'cup', 'drink'],
    color: '#e8dfc4',
    rate: 0.12,
  });
  ctx.slot({ at: at(W, mw + 0.1, 0.942, 0.625), r: 0.1, accepts: ['cupnoodle', 'cup', 'drink'], name: 'under the hot tap' });

  // ================================================================ teh tarik: pull it. The higher and the smoother, the more foam
  const tu = stallU(5) + 1.28,
    tv = 3.12,
    steel = (b) => {
      b.surface('metal').lathe(
        '#ccd2d4',
        [
          [0, 0],
          [0.05, 0],
          [0.054, 0.005],
          [0.058, 0.13],
          [0.061, 0.132],
          [0.058, 0.134],
          [0.053, 0.13],
          [0.049, 0.009],
          [0, 0.007],
        ],
        0,
        0,
        0,
      );
      b.tube(
        '#b9bfc1',
        [
          [0.054, 0.108, 0],
          [0.098, 0.106, 0],
          [0.1, 0.04, 0],
          [0.053, 0.03, 0],
        ],
        0.0055,
        { seg: 8 },
      );
      b.surface();
    },
    low = mesh(steel),
    upG = new T.Group(),
    upM = mesh(steel);
  put(low, L, tu, 1.03, tv);
  upG.add(upM);
  put(upG, L, tu + 0.005, 1.235, tv - 0.03, 0);
  const teaM = new T.MeshStandardMaterial({ color: '#c08248', roughness: 0.2 }),
    foamM = new T.MeshStandardMaterial({ color: '#ecd5ae', roughness: 0.95 }),
    teaL = new T.Mesh(new T.CylinderGeometry(0.05, 0.047, 0.01, 28), teaM),
    foamL = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 1, 28), foamM);
  low.add(teaL, foamL);
  const flow = new T.Mesh(new T.CylinderGeometry(1, 0.75, 1, 12, 1, true), teaM);
  flow.visible = false;
  g.add(flow);
  const tea = { on: false, up: 1, low: 0, foam: 0, pulls: 0, best: 0, v0: 0, spill: 0 };
  const pull = ctx.slider({
    mesh: upG,
    axis: [0, 1, 0],
    min: 0,
    max: 0.92,
    mass: 0.6,
    friction: 7,
    verb: 'pull up',
    name: 'teh',
    sound: 'metal',
    quiet: true,
    reach: 3.1,
    on: {
      grab: (h, api) => {
        if (tea.on) return;
        if (hour() < 7.8 || hour() > 20.5) {
          shut();
          return;
        }
        tea.on = true;
        Object.assign(tea, { up: 1, low: 0, foam: 0, pulls: 0, best: 0, spill: 0 });
        api.toast('Kak Yati lets you try. Drag the top mug up, smoothly, then down again.', 4);
      },
    },
  });
  K.touch({
    at: at(L, tu + 0.19, 1.09, tv),
    size: [0.09, 0.14, 0.09],
    r: L.h,
    verb: 'pour out',
    name: 'teh tarik, $1.50',
    group: g,
    press: async (h, api) => {
      if (!tea.on || tea.pulls < 1) {
        K.say('Kak Yati', 'Pull first, dik. Two mugs, one love.');
        return;
      }
      if (!K.pay(1.5)) return;
      const f = tea.foam,
        sp = tea.spill;
      tea.on = false;
      pull.move(0);
      const tr = K.trayNear(drop(5), 1.7);
      await K.drink({
        name: 'teh tarik',
        liquid: '#bd7f45',
        foam: f > 0.25,
        energy: 9,
        sanity: 2 + Math.round(f * 4),
        tray: tr,
        at: tr ? null : drop(5),
        say: f > 0.8 ? 'Foam up to the nose. You made this.' : 'It is teh. It has been through something.',
      });
      if (f > 0.8 && K.gain('teh', { sanity: 4 })) api.sfx('perfect');
      K.say(
        'Kak Yati',
        sp > 0.4
          ? 'The floor also had some. Good for the floor.'
          : f > 0.8
            ? "Wah. Foam like my father's. You want a job?"
            : 'Flat, but honest. Higher next time.',
      );
    },
  });
  {
    const q = new Build();
    glassGeo(q);
    const m = q.mesh(M.glaze);
    put(m, L, tu + 0.19, 1.027, tv);
  }
  const mug = (dt) => {
    const v = pull.value ?? 0,
      sp = (v - tea.v0) / Math.max(dt, 0.004);
    tea.v0 = v;
    const tilt = clamp((v - 0.05) / 0.12, 0, 1),
      left = tea.up;
    upM.rotation.z = tilt * (1.05 + (1 - left) * 0.75);
    upM.position.set(-0.03 - tilt * 0.05, 0, 0);
    let f = 0;
    if (tea.on && tilt > 0.6 && left > 0.002) {
      f = Math.min(left, dt * 0.62);
      tea.up -= f;
      const jerk = Math.abs(sp) > 2.3;
      if (jerk) {
        tea.spill += f;
        if (Math.random() < 0.4) H().puddle?.(...at(L, tu + (Math.random() - 0.5) * 0.3, 1.027, tv + 0.12), 0.012, '#c08248');
        K.sfx('splash', low.position, 0.5);
      } else {
        tea.low += f;
        tea.foam = Math.min(1, tea.foam + f * v * 0.62);
        tea.best = Math.max(tea.best, v);
      }
      if (Math.random() < dt * 16) K.sfx('pour', low.position, 0.4 + v * 0.4, 0.8 + v * 0.7);
      if (tea.up <= 0.003) {
        tea.pulls++;
        const a = A();
        a.toast(
          tea.foam > 0.8
            ? 'That is foam. Pour it out into the glass.'
            : `Pull ${tea.pulls}: ${(tea.best * 100 + 20).toFixed(0)} cm. ${tea.best < 0.5 ? 'Higher!' : 'Bring it down and go again.'}`,
          2.4,
        );
      }
    } else if (tea.on && v < 0.05 && tea.up <= 0.003) {
      tea.up = Math.max(0.2, tea.low);
      tea.low = 0;
      K.sfx('metal', low.position, 0.6);
    }
    flow.visible = f > 0;
    if (f > 0) {
      const a = at(L, tu, 1.235 + v + 0.02, tv - 0.02),
        b = Y + 1.05 + tea.low * 0.08,
        l = a[1] - b,
        w = 0.006 + 0.004 * (1 - v);
      flow.position.set(low.position.x, b + l / 2, low.position.z);
      flow.scale.set(w * (1 + 0.15 * Math.sin(performance.now() / 31)), l, w);
    }
    const lv = 0.012 + tea.low * 0.082;
    teaL.visible = tea.low > 0.02;
    teaL.position.y = lv;
    const fh = tea.foam * 0.028;
    foamL.visible = tea.low > 0.02 && tea.foam > 0.06;
    foamL.scale.y = Math.max(0.001, fh);
    foamL.position.y = lv + 0.005 + fh / 2;
  };

  // ================================================================ television, catering, the noodle balcony
  const tv2 = K.tv(1.66, 0.93, 0);
  put(tv2.mesh, W, 5.3, 2.51, 0.205);
  const box = mesh((b) => {
    b.rbox('#22282b', 0, 0, 0, 0.16, 0.06, 0.03, 0.008);
    b.cyl('#ff5a4a', 0.055, 0.03, 0.016, 0.006, 0.003, 0.006, 8, 0, PI / 2);
  });
  put(box, W, 5.95, 1.35, 0.14);
  ctx.button({
    mesh: box,
    axis: '-z',
    travel: 0.006,
    verb: 'change',
    name: 'the channel',
    on: {
      press: (h, api) => {
        const n = tv2.next();
        if (tv2.ch === 4) api.toast('No signal. The uncle at the next table looks at you.', 2.6);
        else if (tv2.ch === 0) K.gain('tv', { sanity: 2 });
        void n;
      },
    },
  });
  const CT = [5.2, 11];
  [-1.15, -0.4, 0.35].forEach((u, i) =>
    K.touch({
      at: at(W, CT[0] + u, 0.9, CT[1]),
      size: [0.6, 0.3, 0.45],
      r: W.h,
      verb: 'take a plate of',
      name: ['bee hoon', 'samosas', 'mini eclairs'][i],
      group: g,
      when: (h) => h >= 14 && h < 16.6,
      press: async (h, api) => {
        if (K.count('feast') >= 2) {
          api.toast('You had yours. The bee hoon is watching you.');
          return;
        }
        K.gain('feast', { sanity: K.count('feast') ? 0 : 3 }, 2);
        await K.serve('party', {
          name: 'free bee hoon',
          energy: 14,
          sanity: 5,
          at: at(W, CT[0] + 0.7, 0.77, CT[1] - 0.25),
          say: 'Free samosa. Flavour: free.',
        });
        api.toast('Your plate is on the table. Tap it to take it.', 2.6);
      },
    }),
  );

  // finished meals count for the task of the day
  K.onDone.add((t, a, spilled) => {
    if (!spilled && t.food?.energy >= 14) a.finish?.('lunch', '');
  });
  let slow = 0,
    wasIn = false;
  ctx.update((dt, time, P) => {
    if (!g.visible) return;
    const inside = Math.abs(P.y - RM.y) < 2.4;
    mug(dt);
    if (inside) queue(Math.min(dt, 0.05), P);
    if (cardT < 1) {
      cardT += dt / 0.8;
      const k = Math.sin(clamp(cardT, 0, 1) * PI),
        px = P.x + Math.sin(P.h) * 0.25,
        pz = P.z + Math.cos(P.h) * 0.25;
      card.position.set(px + (cardTo.x - px) * k, P.y + 1.1 + (cardTo.y - P.y - 1.1) * k, pz + (cardTo.z - pz) * k);
      card.rotation.y = L.h;
      if (cardT >= 1) card.visible = false;
    }
    if (flyK < 1) {
      flyK += dt / 0.42;
      const k = clamp(flyK, 0, 1),
        m = flyM.now;
      m.position.lerpVectors(fa, fb, k);
      m.position.y += Math.sin(k * PI) * 0.22;
      if (k >= 1) m.visible = false;
    }
    for (const p of pumps) p.k = p.btn.down ? Math.max(0.35, p.k - dt * 1.2) : 0;
    for (const o of micros) {
      o.lamp.visible = o.t > 0;
      if (o.t > 0) {
        o.t -= dt;
        if (Math.random() < dt * 9) K.sfx('roll', o.slot.pos, 0.4, 1.6);
        if (o.t <= 0) {
          K.sfx('glass', o.slot.pos, 1, 0.9);
          const t = o.slot.thing;
          if (t) {
            t.hot = 1;
            A().toast(o.i ? 'Same temperature, but it has been on a journey.' : 'Lava at the edge. The middle is still Tuesday.', 3);
            if (t.food) t.food.energy += 2;
          }
        }
      }
    }
    if (buzz && (buzz.t -= dt) < 0) {
      const b = buzz;
      if (!b.cooked) {
        b.cooked = true;
      }
      if ((b.ring -= dt) < 0) {
        b.ring = 0.9;
        K.sfx('squeak', b.thing.at, 1, 0.5);
        K.sfx('metal', b.thing.at, 0.4, 0.4);
        if (b.thing.held !== 'hand' && !b.thing.carrier) b.thing.throw?.([(Math.random() - 0.5) * 0.7, 0.6, (Math.random() - 0.5) * 0.7]);
      }
      if (!far(P, 6, 2.6)) {
        buzz = null;
        b.thing.remove();
        K.say('Uncle Raj', 'There. The buzzer, give me back.');
        give(6, 'western', b.o);
      } else if (b.t < -40) {
        buzz = null;
        b.thing.remove();
      }
    }
    if ((slow -= dt) < 0) {
      slow = 0.5;
      if (bill) {
        bt += 0.5;
        if (far(P, bill.i)) {
          const i = bill.i;
          if (i === 2) clearPlate();
          if (i === 4) gram = inBowl = 0;
          noBill();
          K.say(WHO[i], pick(['Oi! You order already!', 'Hello? Your food?']));
        }
      }
      const h = hour(),
        peak = h >= 11.7 && h < 13.6;
      if (peak && inside) {
        if ((peakT -= 0.5) < 0) {
          peakT = 7;
          const L2 = tables.filter((t) => !t.full && t !== chope && !t.slot.thing && Math.hypot(t.x - P.x, t.z - P.z) > 2.2 && !t.keep),
            left = L2.length;
          if (left > 2) {
            pick(L2).full = 1;
            showTaken();
          }
        }
      } else if (!peak && taken.count) {
        for (const t of tables) t.full = 0;
        showTaken();
      }
      if (inside !== wasIn) {
        wasIn = inside;
      }
      for (const t of K.trays)
        if (t.back && performance.now() - t.back > 25000 && Math.hypot(t.at.x - P.x, t.at.z - P.z) > 4) {
          for (const f of [...(ctx.hands.near ? near(t) : [])]) f.remove();
          K.trays.delete(t);
          t.remove();
        }
      if (inside) {
        const p = L.at(stallU(2), 3);
        if (
          P.y > RM.y + 0.8 &&
          Math.abs((P.x - p[0]) * Math.sin(L.h) + (P.z - p[1]) * Math.cos(L.h)) < 0.6 &&
          K.count('climb') < 1 &&
          K.gain('climb', { sanity: -1 })
        )
          K.say('Auntie Lian', 'GET DOWN! This one is for food, not for shoes!');
      }
    }
    if (inside) tv2.tick(time);
  });
  const near = (t) => {
    const L2 = [];
    H().near(t.at.x, t.at.z, 0.4, (q) => {
      if (
        q.type === 'thing' &&
        q !== t &&
        !q.held &&
        Math.abs(q.at.y - t.at.y) < 0.2 &&
        Math.hypot(q.at.x - t.at.x, q.at.z - t.at.z) < 0.3 &&
        ['food', 'drink', 'cutlery', 'saucer', 'tissue'].includes(q.kind)
      )
        L2.push(q);
    });
    return L2;
  };
  void pr;
  void micros;
  /** For the mynahs: food that nobody guards. */
  return {
    snack: (P) => {
      let b = null,
        bd = 1e9;
      for (const t of K.foods) {
        if (!t.bites || t.held || t.carrier?.held || t.gone || K.isEaten(t) || t.slot || t.carrier?.slot) continue;
        const [ax, az] = L.at(44.7, -2),
          d = Math.hypot(t.at.x - P.x, t.at.z - P.z),
          o = Math.hypot(t.at.x - ax, t.at.z - az);
        if (o > 14 || Math.abs(t.at.y - RM.y - 0.8) > 1 || (o > 9.5 && d < 3)) continue;
        if (o < bd) {
          bd = o;
          b = t;
        }
      }
      return b;
    },
    K,
  };
}
