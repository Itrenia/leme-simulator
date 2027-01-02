// The boxing ring on the lawn: step up, the server draws the pairs, two fight, the others watch. Rules: together/boxing.js, referee: server/src/boxing.js.
// What one sees of the own punches is drawn at once; whether they landed comes from the server.
import { Build, painted, slab } from '../engine/kit.js';
import { keys, stick } from '../play/input.js';
import { MOVE, ROUND, HP, RING, MAX } from '../together/boxing.js';
export const part = { kind: 'feature', order: 131 };

export default function (G) {
  const { env, F } = G,
    { ctx, ui, P, T } = env,
    { el } = ui,
    TG = G.together,
    clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
    wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
    now = () => performance.now() / 1000,
    rec = () => (F().box ??= { cups: 0, belt: false });
  if (!TG) return null;
  const { x: X, z: Z } = RING,
    TOP = 0.42,
    HALF = RING.r + 0.35;

  // ---- the ring
  {
    const b = new Build(),
      e = HALF + 0.3;
    b.surface('fabric');
    b.rbox('#24497a', X, 0, Z, e * 2, TOP - 0.03, e * 2, 0.04);
    b.add(slab(e * 2 - 0.06, e * 2 - 0.06, 0.03, 0.004), '#dfe3e4', X, TOP - 0.03, Z);
    b.add(slab(2.1, 2.1, 0.004, 0.001), '#c9582a', X, TOP, Z, Math.PI / 4);
    b.add(slab(1.8, 1.8, 0.004, 0.001), '#dfe3e4', X, TOP + 0.002, Z, Math.PI / 4);
    b.surface('auto');
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const c = sx === sz ? (sx < 0 ? '#b3343a' : '#2c5fa8') : '#eceae4';
      b.cyl('#363c40', X + sx * (HALF + 0.12), TOP, Z + sz * (HALF + 0.12), 0.05, 1.4, 0.05, 12);
      b.rbox(c, X + sx * (HALF + 0.03), TOP + 0.4, Z + sz * (HALF + 0.03), 0.16, 0.85, 0.16, 0.05);
    }
    for (const [h, c] of [
      [0.45, '#eceae4'],
      [0.8, '#b3343a'],
      [1.15, '#eceae4'],
    ]) {
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([sx, sz]) => new T.Vector3(X + sx * HALF, TOP + h, Z + sz * HALF)); // prettier-ignore
      for (let i = 0; i < 4; i++) b.bar(c, q[i], q[i + 1], 0.02, 6);
    }
    // the bell, and two steps up
    b.rbox('#363c40', X + HALF + 0.75, 0, Z + HALF + 0.3, 0.08, 1.15, 0.08, 0.01);
    b.surface('metal').ball('#e0b13c', X + HALF + 0.75, 1.2, Z + HALF + 0.3, 0.11, 16);
    b.surface('auto');
    b.rbox('#8d9094', X + HALF + 0.55, 0, Z - 1.2, 0.5, 0.2, 0.8, 0.02);
    const m = b.mesh(painted({ roughness: 0.75 }, 0.3));
    env.scene.add(m);
    const q = (a) => [[X - a, Z - a], [X + a, Z - a], [X + a, Z + a], [X - a, Z + a]]; // prettier-ignore
    ctx.floor(q(e), TOP, { name: 'Boxing ring' });
    ctx.box(X - e, X + e, Z - e, Z + e, 0, TOP + 1.2, false);
    ctx.place('ring', X + e + 1.4, 0, Z, -Math.PI / 2);
  }
  // ---- gloves and the belt: on whoever needs them
  const red = new T.MeshStandardMaterial({ color: '#c22f34', roughness: 0.45 }),
    blue = new T.MeshStandardMaterial({ color: '#2c5fa8', roughness: 0.45 }),
    gold = new T.MeshStandardMaterial({ color: '#e0b13c', roughness: 0.3, metalness: 0.75 }),
    leather = new T.MeshStandardMaterial({ color: '#23201f', roughness: 0.7 });
  function glove(p, mat) {
    if (!p?.bones?.h0 || (p.gloves?.mat ?? null) === mat) return;
    for (const m of p.gloves ?? []) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    p.gloves = null;
    if (!mat) return;
    p.gloves = [0, 1].map((j) => {
      const m = new T.Mesh(new T.SphereGeometry(0.082, 14, 10), mat);
      m.scale.set(0.85, 1.25, 1);
      m.position.set(0, -0.085, 0.005);
      m.castShadow = true;
      p.bones['h' + j].add(m);
      return m;
    });
    p.gloves.mat = mat;
  }
  function belt(p, yes) {
    if (!p?.bones?.spine || !!p.goldBelt === yes) return;
    if (!yes) {
      p.goldBelt.traverse((m) => m.geometry?.dispose());
      p.goldBelt.removeFromParent();
      p.goldBelt = null;
      return;
    }
    const g = new T.Group(),
      band = new T.Mesh(new T.CylinderGeometry(0.205, 0.21, 0.075, 28, 1, true), leather),
      plate = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.016, 24), gold),
      side = [-1, 1].map((s) => {
        const m = new T.Mesh(new T.CylinderGeometry(0.036, 0.036, 0.014, 18), gold);
        m.position.set(s * 0.122, 0, 0.131);
        m.rotation.set(Math.PI / 2, 0, -s * 0.72);
        return m;
      });
    band.scale.z = 0.76;
    leather.side = T.DoubleSide;
    plate.rotation.x = Math.PI / 2;
    plate.position.z = 0.167;
    g.add(band, plate, ...side);
    g.position.y = 0.11;
    p.bones.spine.add(g);
    p.goldBelt = g;
  }

  // ---- what the server says
  let V = { in: [], on: false, pairs: [], bout: null },
    until = 0,
    my = null; // my own bout: { i, foe, x, z, h, next, dodgeNext, hp }
  const swings = new Map(), // id -> { k, t, guard }
    swing = (id) => swings.get(id) ?? swings.set(id, { k: null, t: 0, guard: 0 }).get(id),
    near = () => Math.hypot(P.x - X, P.z - Z) < 26 && P.y < 8;
  TG.on.box = (m) => {
    const was = V.bout;
    V = m;
    until = now() + (m.bout?.left ?? 0);
    const b = m.bout,
      me = TG.id,
      i = b ? (b.a === me ? 0 : b.b === me ? 1 : -1) : -1;
    if (b && i >= 0 && !my && b.phase !== 'over') enter(i, i ? b.a : b.b);
    if (my && (!b || i < 0)) exit();
    if (b && b.phase === 'fight' && was?.phase !== 'fight') {
      bell(1);
      if (my || near()) big(`Round ${b.round}`, 1.2);
    }
    if (b && was?.phase === 'fight' && b.phase !== 'fight') bell(2);
    if (b && !was && i < 0) env.toast(`In the ring: ${TG.nameOf(b.a)} against ${TG.nameOf(b.b)}`, 4);
  };
  TG.on.act = (m) => {
    if (m.id !== TG.id) Object.assign(swing(m.id), { k: m.k, t: 0 });
  };
  TG.on.hit = (m) => {
    if (V.bout) V.bout.hp = m.hp;
    const me = m.id === TG.id,
      s = swing(m.id);
    if (!m.miss && !m.guard) Object.assign(s, { k: 'hurt', t: 0 });
    if (my || near()) {
      env.sfx(m.miss ? 'tick' : 'drop');
      if (!m.miss && !m.guard && m.k === 'heavy') env.sfx('bad');
      if (my)
        big(
          m.miss ? (me ? 'Dodged!' : 'They dodged') : m.guard ? 'Blocked' : me ? `-${m.dmg}` : `${m.dmg}!`,
          0.6,
          me && !m.miss ? 'bad' : '',
        );
    }
    if (me && !m.miss) {
      navigator.vibrate?.(m.guard ? 15 : m.k === 'heavy' ? 70 : 30);
      shake = m.guard ? 0.3 : m.k === 'heavy' ? 1 : 0.5;
    }
  };
  TG.on.won = (m) => {
    const t = m.how === 'left' ? 'The other one left' : m.how === 'ko' ? 'Knock-out!' : 'On points';
    if (my) big(m.id === TG.id ? `You win. ${t}` : `You lose. ${t}`, 4);
    else env.toast(`${TG.nameOf(m.id)} wins the bout. ${t}`, 4);
    lost = m.over;
    if (my || near()) env.sfx(m.id === TG.id || !my ? 'perfect' : 'bad');
  };
  let lost = 0;
  TG.on.champ = (m) => {
    const r = rec();
    if (!m.id) return;
    if (m.id === TG.id) {
      r.cups++;
      r.belt = true;
      env.fx({ sanity: 20 });
      env.toast('Champion! The belt is yours, and a cup stands in your room.', 7);
      G.count('boxchamp');
      if (!ctx.guest) ctx.myRoom?.draw(env.S.room, r.cups);
      env.emote('dance', 6);
    } else {
      if (r.belt) env.toast(`${TG.nameOf(m.id)} is the champion and takes the belt from you.`, 6);
      else env.toast(`${TG.nameOf(m.id)} is the champion!`, 6);
      r.belt = false;
    }
    env.save();
  };
  TG.on.lost = () => {
    V = { in: [], on: false, pairs: [], bout: null };
    swings.clear();
    if (my) exit();
  };
  const bell = (n) => {
    if (!my && !near()) return;
    for (let i = 0; i < n; i++) setTimeout(() => env.sfx('note'), i * 230);
  };

  // ---- on screen: two bars, round, time, big words, and four buttons
  const bars = [0, 1].map(() => el('i', {}, el('u', {}))),
    who = [0, 1].map(() => el('b', {})),
    won = [0, 1].map(() => el('small', {})),
    mid = el('span', {}),
    word = el('p', { id: 'boxword', hidden: true }),
    board = el('div', { id: 'bout', hidden: true }, el('div', {}, who[0], bars[0], won[0]), mid, el('div', {}, who[1], bars[1], won[1])),
    press = (k) => (e) => {
      e.preventDefault();
      if (k === 'guard') {
        guard(true);
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } else hit(k);
    },
    pad = el(
      'div',
      { id: 'boxpad', hidden: true },
      [
        ['guard', 'Guard', 'L'],
        ['dodge', 'Dodge', 'Space'],
        ['heavy', 'Heavy', 'K'],
        ['jab', 'Punch', 'J'],
      ].map(
        ([k, t, c]) => // prettier-ignore
        el('button', { class: 'u-btn', type: 'button', data: { k }, onpointerdown: press(k), onpointerup: k === 'guard' ? () => guard(false) : null, onpointercancel: k === 'guard' ? () => guard(false) : null }, t, ui.key(c)), // prettier-ignore
      ),
    );
  document.querySelector('.hud:not(#eyes)').append(board, word, pad);
  let wordT = 0,
    shake = 0;
  function big(t, s, kind = '') {
    word.textContent = t;
    word.dataset.kind = kind;
    word.hidden = false;
    wordT = s;
  }

  // ---- my own bout
  function enter(i, foe) {
    if (env.mode !== 'walk' || env.busy || ctx.game) {
      // in a menu or another game: it waits a moment, then the other one wins
      env.toast('Your bout starts. Come out of the menu!', 4);
      const b = V.bout;
      const again = setInterval(() => {
        if (my || !V.bout || V.bout.a !== b.a || V.bout.b !== b.b || V.bout.phase === 'over') return clearInterval(again);
        if (env.mode === 'walk' && !env.busy && !ctx.game) {
          clearInterval(again);
          enter(i, foe);
        }
      }, 200);
      return;
    }
    const s = i ? 1 : -1;
    my = { i, foe, x: X + s * RING.start, z: Z, h: -s * (Math.PI / 2), next: 0, dodgeNext: 0, v: 0, cam: null };
    keys.clear();
    ctx.warp({ x: my.x, y: TOP, z: my.z, h: my.h });
    swings.clear();
    TG.fast = true;
    ctx.game = {
      still: true,
      float: true,
      act: null,
      press() {},
      jump: () => hit('dodge'),
      get pose() {
        return V.bout?.phase === 'over' ? (lost === TG.id ? 'fall' : 'dance') : 'box';
      },
      figure() {},
      view: camera,
    };
    pad.hidden = false;
    document.documentElement.dataset.boxing = 1;
    big('Get ready', 2);
  }
  function exit() {
    const s = my.i ? 1 : -1;
    my = null;
    ctx.game = null;
    TG.fast = false;
    pad.hidden = true;
    delete document.documentElement.dataset.boxing;
    env.leme.box = null;
    glove(env.leme, null);
    ctx.warp({ x: X + s * (HALF + 1.5), y: 0, z: Z, h: (-s * Math.PI) / 2 });
  }
  function hit(k) {
    if (!my || V.bout?.phase !== 'fight') return;
    const t = now(),
      s = swing(TG.id);
    if (k === 'dodge') {
      if (t < my.dodgeNext) return;
      my.dodgeNext = t + MOVE.dodge.gap;
      const a = keys.has('KeyD') || stick.x > 0.3 ? 1 : keys.has('KeyA') || stick.x < -0.3 ? -1 : 0;
      my.slip = { t: 0.22, a };
    } else {
      if (t < my.next) return;
      my.next = t + MOVE[k].gap;
      guard(false);
    }
    Object.assign(s, { k, t: 0 });
    TG.cast({ t: 'act', k });
    env.sfx('hop');
  }
  let up = false;
  function guard(yes) {
    if (up === yes || !my) return;
    up = yes;
    TG.cast({ t: 'act', k: 'guard', on: yes });
  }
  const KEY = { KeyJ: 'jab', KeyG: 'jab', KeyK: 'heavy', KeyV: 'heavy' };
  addEventListener('keydown', (e) => {
    if (!my || e.repeat || env.mode !== 'walk') return;
    if (KEY[e.code]) hit(KEY[e.code]);
    if (e.code === 'KeyL' || e.code === 'ShiftLeft') guard(true);
  });
  addEventListener('keyup', (e) => (e.code === 'KeyL' || e.code === 'ShiftLeft') && guard(false));
  addEventListener('blur', () => guard(false));
  function foeAt() {
    const f = TG.mates.get(my.foe)?.o.body;
    return f && f.y > -10 && Math.hypot(f.x - X, f.z - Z) < 4.5 ? f : { x: X + (my.i ? -1 : 1) * RING.start, z: Z };
  }
  function step(dt) {
    const f = foeAt(),
      b = V.bout,
      over = b?.phase === 'over';
    const dx = f.x - my.x,
      dz = f.z - my.z,
      d = Math.hypot(dx, dz) || 1,
      ux = dx / d,
      uz = dz / d;
    let a = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stick.x,
      w = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - stick.y;
    const l = Math.hypot(a, w);
    if (l > 1) ((a /= l), (w /= l));
    const s = swing(TG.id),
      busy = s.k === 'heavy' ? 0.35 : s.k === 'hurt' ? 0.3 : 1,
      speed = over || b?.phase === 'ready' ? 0 : 2.3 * busy * (up ? 0.5 : 1);
    let vx = (ux * w - uz * a) * speed,
      vz = (uz * w + ux * a) * speed;
    if (my.slip) {
      vx += (-uz * my.slip.a - ux * (my.slip.a ? 0.2 : 1)) * 3.4;
      vz += (ux * my.slip.a - uz * (my.slip.a ? 0.2 : 1)) * 3.4;
      if ((my.slip.t -= dt) < 0) my.slip = null;
    }
    my.x += vx * dt;
    my.z += vz * dt;
    // not through the other one, not through the ropes
    const gx = my.x - f.x,
      gz = my.z - f.z,
      g = Math.hypot(gx, gz);
    if (g < 0.72 && g > 0.01) {
      my.x = f.x + (gx / g) * 0.72;
      my.z = f.z + (gz / g) * 0.72;
    }
    my.x = clamp(my.x, X - RING.r + 0.15, X + RING.r - 0.15);
    my.z = clamp(my.z, Z - RING.r + 0.15, Z + RING.r - 0.15);
    my.h += wrap(Math.atan2(f.x - my.x, f.z - my.z) - my.h) * Math.min(1, dt * 12);
    P.x = my.x;
    P.z = my.z;
    P.y = TOP;
    P.h = my.h;
    P.v = Math.hypot(vx, vz);
    const me = env.leme;
    s.guard += ((up ? 1 : 0) - s.guard) * Math.min(1, dt * 14);
    me.box = s;
    glove(me, my.i ? blue : red);
  }
  /** Over the shoulder, a little to the side: one sees both. */
  function camera(c, dt) {
    if (!my) return;
    const f = foeAt(),
      port = innerHeight > innerWidth,
      h = Math.atan2(f.x - my.x, f.z - my.z);
    my.cam = my.cam === null ? h : my.cam + wrap(h - my.cam) * Math.min(1, dt * 4);
    const s = Math.sin(my.cam),
      k = Math.cos(my.cam),
      back = port ? 2.9 : 2.5,
      side = port ? 0.75 : 1.15;
    shake = Math.max(0, shake - dt * 3);
    const j = shake * 0.05;
    c.position.set(
      my.x - s * back - k * side + (Math.random() - 0.5) * j,
      TOP + (port ? 2.7 : 1.95) + (Math.random() - 0.5) * j,
      my.z - k * back + s * side,
    );
    c.lookAt((my.x + f.x) / 2, TOP + (port ? 0.95 : 1.15), (my.z + f.z) / 2);
    ctx.eye.yaw = my.cam;
  }

  // ---- the board at the ring
  const line = (p) => {
    const n = (id) => TG.nameOf(id);
    return p[1] === null
      ? ui.row(n(p[0]), { still: true, lead: 'check', sub: 'Goes through without a bout' })
      : ui.row(`${n(p[0])} against ${n(p[1])}`, { still: true, lead: 'punch', done: p[2] !== null, sub: p[2] === null ? (V.bout && V.bout.a === p[0] && V.bout.b === p[1] ? 'In the ring now' : 'Still to come') : `${n(p[2])} won` }); // prettier-ignore
  };
  async function ring() {
    if (!TG.live) return TG.sheet();
    const inside = V.in.includes(TG.id),
      r = await env.board({
        title: 'Boxing championship',
        sub: V.on ? `Stage ${V.stage}` : `${V.in.length} of ${MAX} have stepped up`,
        body: [
          V.on
            ? ui.list(V.pairs.map(line))
            : V.in.length
              ? ui.list(V.in.map((id) => ui.row(TG.nameOf(id), { still: true, lead: 'punch', sub: id === TG.id ? 'You' : null })))
              : el('p', {}, 'Nobody has stepped up yet.'),
          el(
            'p',
            {},
            `${ROUND.n} rounds of ${ROUND.secs} seconds. ` +
              (ui.touch
                ? 'Stick: move. Buttons: punch, heavy, dodge. Hold Guard to block.'
                : 'W A S D: move. J: punch. K: heavy. Space: dodge. Hold L: guard.') +
              ' The winner gets the belt, and a cup for the room.',
          ),
        ],
        foot: [
          V.on
            ? null
            : ui.button(inside ? 'Step down' : 'Step up', { value: inside ? 'leave' : 'join', kind: inside ? undefined : 'main' }),
          !V.on && inside && V.in.length > 1 ? ui.button('Start the championship', { value: 'start', kind: 'main' }) : null,
          V.on ? ui.button('Watch', { value: 'ok', kind: 'main' }) : null,
        ].filter(Boolean),
      });
    if (r === 'join') {
      TG.cast({ t: 'join' });
      env.toast(V.in.length ? 'You are in. Start it at the ring when everybody is ready.' : 'You are in. One more is needed.', 4);
    }
    if (r === 'leave' || r === 'start') TG.cast({ t: r });
  }
  ctx.spot({
    id: 'ring',
    at: [X + HALF + 1.1, 0, Z],
    r: 2.6,
    text: 'Boxing championship',
    act: ring,
  });

  let showed = '';
  G.boxing = {
    ring,
    sub: () => (V.on ? 'A championship is on' : V.in.length ? `${V.in.length} have stepped up` : 'On the lawn. Win the belt'),
    async go() {
      const q = ctx.places.ring;
      await env.fade(() => ctx.warp(q));
    },
    /** The body of a friend: swings, gloves and belt (feat_together.js calls it every frame). */
    body(id, p, a, dt) {
      const b = V.bout,
        i = b ? (b.a === id ? 0 : b.b === id ? 1 : -1) : -1,
        s = swing(id);
      s.t += dt;
      s.guard += ((a[6] & 32 ? 1 : 0) - s.guard) * Math.min(1, dt * 14);
      p.box = s;
      glove(p, i < 0 ? null : i ? blue : red);
      belt(p, !!TG.mates.get(id)?.who.belt);
    },
    /** Whoever one fights needs no name over the head: it is on the bar. */ foe: () => my?.foe ?? 0,
    /** For tests. */ get view() {
      return { V, my, up };
    },
    hit,
    guard,
  };
  return {
    tick(dt) {
      if (my) step(dt);
    },
    figure(me) {
      if (!ctx.guest || me) belt(env.leme, rec().belt);
    },
    frame(dt) {
      const b = V.bout,
        s = swings.get(TG.id);
      if (s) s.t += dt;
      const show = !!b && (!!my || near()) && env.mode === 'walk';
      if (board.hidden === show) board.hidden = !show;
      if (show) {
        const left = Math.max(0, Math.ceil(until - now())),
          t =
            b.phase === 'ready'
              ? `Starts in ${left}`
              : b.phase === 'rest'
                ? `Rest ${left}`
                : b.phase === 'over'
                  ? 'Over'
                  : `Round ${b.round} · ${left}`,
          q = [b.a, b.b, t, b.hp, b.won].join();
        if (q !== showed) {
          showed = q;
          mid.textContent = t;
          [b.a, b.b].forEach((id, i) => {
            who[i].textContent = id === TG.id ? 'You' : TG.nameOf(id);
            bars[i].firstChild.style.scale = `${b.hp[i] / HP} 1`;
            won[i].textContent = b.won[i] ? `${b.won[i]} ${b.won[i] === 1 ? 'round' : 'rounds'}` : '';
          });
        }
      }
      if (wordT > 0 && (wordT -= dt) <= 0) word.hidden = true;
    },
  };
}
export const stickers = [
  { id: 'boxchamp', name: 'Champion of the lawn', hint: 'Win a boxing championship with friends.', test: ({ n }) => n('boxchamp') > 0 },
];
