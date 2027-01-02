// The street as one uses it: buttons at the crossings that beep, horns, buses with doors one walks through, a taxi, seats at the stops, the curry puff one holds.
import * as T from '../../engine/three.module.min.js';
import { Build, painted, V, clamp } from '../../engine/kit.js';
import { joy, tame, pick, rand, ease, ui, wait, vacant } from '../sports/sports_kit.js';
import { vending } from '../landscape/landscape_toys.js';
import { DOORS } from './city_cars.js';
let AC = null; /** Short tones for horns and beeps, as loud as the setting says. */
export function tone(P, at, f, len, g = 0.2, type = 'square', cut = 1600) {
  if (!ui.settings.sound || document.hidden) return;
  const d = Math.hypot(P.x - at[0], P.z - at[1]),
    k = (g * (ui.settings.sound / 100)) / (1 + (d / 9) ** 1.6);
  if (k < 0.002) return;
  try {
    AC ??= new AudioContext();
    if (AC.state !== 'running') {
      AC.resume?.();
      return;
    }
  } catch {
    return;
  }
  const t = AC.currentTime,
    a = AC.createGain(),
    l = AC.createBiquadFilter();
  l.type = 'lowpass';
  l.frequency.value = cut;
  a.gain.setValueAtTime(0, t);
  a.gain.linearRampToValueAtTime(k, t + 0.012);
  a.gain.setValueAtTime(k, t + len * 0.8);
  a.gain.exponentialRampToValueAtTime(0.0001, t + len);
  for (const q of [].concat(f)) {
    const o = AC.createOscillator();
    o.type = type;
    o.frequency.value = q;
    o.connect(l);
    o.start(t);
    o.stop(t + len + 0.03);
  }
  l.connect(a).connect(AC.destination);
}
export function street(ctx, { scene, signals, stops, traffic, W, rs, KX, KZ, main, cabStop }) {
  const { spot } = tame(ctx),
    P = () => ctx.hands?.ear?.() ?? { x: 0, y: 0, z: 0 },
    mat = painted({ roughness: 0.4 }, 0.1);
  ctx.horn = (c, k, hard) => {
    const p = P(),
      at = [c.x, c.z],
      f = [410 * k, 512 * k];
    tone(p, at, f, hard ? 0.7 : 0.16, 0.24, 'sawtooth', 1300);
    if (!hard) setTimeout(() => tone(p, at, f, 0.22, 0.2, 'sawtooth', 1300), 240);
  };
  // ---- crossing buttons: a yellow box, a big steel button with a red ring that lights when it has understood
  const btn = [];
  for (const sig of signals)
    for (const q of sig.boxes) {
      const [x, y, z, h] = q,
        b = new Build(),
        s = Math.sin(h),
        c = Math.cos(h);
      b.rbox('#e2ad27', 0, -0.15, -0.05, 0.13, 0.3, 0.1, 0.022)
        .rbox('#c48f18', 0, -0.16, -0.05, 0.14, 0.02, 0.11, 0.008)
        .add(new T.CylinderGeometry(0.047, 0.05, 0.012, 40).rotateX(Math.PI / 2), '#23272a', 0, -0.055, 0.006)
        .rbox('#23272a', 0, 0.035, 0.002, 0.09, 0.085, 0.006, 0.003);
      b.ball('#f4f1e2', -0.012, 0.1, 0.007, [0.0075, 0.0075, 0.003])
        .bar('#f4f1e2', V(-0.012, 0.09, 0.007), V(-0.006, 0.066, 0.007), 0.005, 6)
        .bar('#f4f1e2', V(-0.006, 0.066, 0.007), V(0.01, 0.046, 0.007), 0.004, 6)
        .bar('#f4f1e2', V(-0.008, 0.066, 0.007), V(-0.022, 0.046, 0.007), 0.004, 6)
        .bar('#f4f1e2', V(-0.012, 0.086, 0.007), V(0.012, 0.074, 0.007), 0.0035, 6);
      const m = b.mesh(mat);
      m.position.set(x, y, z);
      m.rotation.y = h;
      scene.add(m);
      const rg = new T.Mesh(new T.TorusGeometry(0.044, 0.0045, 10, 40), new T.MeshBasicMaterial({ color: '#4a1512' }));
      rg.position.set(x + s * 0.014, y - 0.055, z + c * 0.014);
      rg.rotation.y = h;
      scene.add(rg);
      const k = new Build();
      k.add(new T.CylinderGeometry(0.036, 0.038, 0.016, 40).rotateX(Math.PI / 2), '#c9cfd1', 0, 0, 0);
      const km = k.mesh(painted({ metalness: 0.6, roughness: 0.25 }, 0));
      km.position.set(x + s * 0.016, y - 0.055, z + c * 0.016);
      km.rotation.y = h;
      scene.add(km);
      let n = 0,
        last = 0;
      ctx.button({
        mesh: km,
        axis: '-z',
        travel: 0.009,
        sound: 'click',
        name: 'Crossing button',
        verb: 'press',
        reach: 2.4,
        on: {
          press: (_h, api) => {
            const now = performance.now();
            n = now - last < 2500 ? n + 1 : 1;
            last = now;
            tone(P(), [x, z], 1250, 0.07, 0.12, 'sine', 4000);
            if (sig.state === 'halt') {
              if (n === 1) api.toast('Green man already. Go, go.', 1.8);
              return;
            }
            if (!sig.req) {
              sig.req = true;
              if (sig.state === 'clear') sig.t = Math.min(sig.t, 1);
            }
            if (n === 5) api.toast('Five presses. Everybody knows it helps.', 2);
          },
        },
      });
      btn.push({ sig, rg, x, z, t: 0 });
    }
  let req = null;
  ctx.update((dt, t, p) => {
    for (const b of btn) {
      if (Math.abs(p.x - b.x) + Math.abs(p.z - b.z) > 40) continue;
      const walk = b.sig.state === 'halt',
        on = b.sig.req || walk;
      b.rg.material.color.set(walk ? '#2fe88a' : on ? '#ff3a28' : '#4a1512');
      if ((b.t -= dt) < 0) {
        b.t = walk ? (b.sig.t < 4 ? 0.13 : 0.24) : 1.6;
        tone(p, [b.x, b.z], walk ? 980 : 620, 0.045, walk ? 0.09 : 0.035, 'sine', 3000);
      }
    }
  });
  // ---- buses. Two pairs of door leaves and a lit doorway stand in for the doors of the bus that waits next to the player
  const door = new T.Group();
  door.visible = false;
  door.userData.live = true;
  scene.add(door);
  const inb = new Build(),
    leaves = [];
  for (const [z, w] of DOORS) {
    inb
      .box('#30363a', 1.262, 0.34, z, 0.012, 2.05, w)
      .box('#fff3d8', 1.27, 2.2, z, 0.008, 0.05, w - 0.12)
      .box('#d9a92f', 1.272, 0.4, z, 0.008, 0.035, w - 0.06)
      .box('#5b6b72', 1.271, 0.46, z, 0.006, 0.6, w - 0.5)
      .box('#e2ad27', 1.274, 0.75, z - w * 0.32, 0.01, 1.2, 0.025)
      .box('#e2ad27', 1.274, 0.75, z + w * 0.32, 0.01, 1.2, 0.025);
    for (const s of [-1, 1]) {
      const b = new Build(),
        h = w / 2;
      b.rbox('#23282b', 0, 0, 0, 0.035, 2.02, h - 0.01, 0.01)
        .rbox('#5a7480', 0.012, 0.12, 0, 0.025, 1.8, h - 0.13, 0.012)
        .rbox('#d9a92f', 0.028, 0.75, -s * (h / 2 - 0.1), 0.02, 0.5, 0.022, 0.008);
      const m = b.mesh(mat, false);
      door.add(m);
      leaves.push([m, z, s, h]);
    }
  }
  const inM = inb.mesh(new T.MeshBasicMaterial({ vertexColors: true }), false);
  door.add(inM);
  const board = spot({
    id: 'board',
    at: [0, -99, 0],
    r: 1.5,
    text: 'Board the bus',
    act: async (api) => {
      const b = B;
      if (!b) return;
      if (api.S.cash < 1.2) {
        api.sfx('bad');
        api.toast('The reader says no. The driver looks at the ceiling. $1.20.', 2.6);
        return;
      }
      b.hold = 9;
      const here = stops.find((q) => q === at),
        rest = stops.filter((q) => q !== here),
        to = await api.ask(
          'Driver',
          pick([
            'Where to? Move to the back, please.',
            'Tap your card. Hold on.',
            'This one goes round and comes back. Like your design process.',
          ]),
          rest.map((q) => [NAME.get(q), q, { sub: q.sub }]).concat([['Get off again', null]]),
        );
      if (!to) {
        b.hold = 0;
        return;
      }
      tone(P(), [b.x, b.z], 1480, 0.1, 0.15, 'sine', 4000);
      api.fx({ cash: -1.2 });
      b.hold = 0;
      b.wait = 99;
      const D = Math.hypot(to.x - b.x, to.z - b.z),
        min = Math.round(4 + D / 45);
      await api.fade(async () => {
        api.pass(min, false);
        ctx.warp({ x: to.wait[0], y: 0, z: to.wait[2], h: to.r });
        await wait(350);
      });
      const n = (api.flag('bus') ?? 0) + 1;
      api.flag('bus', n);
      joy(api, 'bus', { sanity: 4, energy: 2 });
      api.toast(
        n === 1
          ? `${min} minutes. Upper deck, front seat, feet on the ledge. The driver saw.`
          : `${min} minutes. ${pick(['Everybody on the phone, you too.', 'Somebody sleeps on your shoulder, politely.', 'You nearly miss it because of the air-con.'])}`,
        3.4,
      );
    },
  });
  const NAME = new Map(
    stops.map((q, i) => [q, ['Upper Changi station', 'Opposite the station', 'Changi South Avenue 1', 'Business park side'][i]]),
  );
  stops.forEach((q, i) => {
    q.sub = ['Campus side, west gate', 'Across the main road', 'Campus side, east gate', 'Across the avenue'][i];
    for (const a of [-4.4, -2.9, -1.4, 0.1]) {
      const p = q.sit(a);
      ctx.seat({ at: [p[0], 0.05, p[2]], h: q.r, height: 0.46, kind: 'bench', name: 'Bus stop', when: vacant(ctx, p[0], p[2]) });
    }
  });
  let B = null,
    at = null,
    op = 0,
    near = 0,
    ask = 0;
  ctx.update((dt, t, p) => {
    const s = stops.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 16);
    if (s && Math.hypot(s.x - p.x, s.z - p.z) < 7) {
      near += dt;
      if (globalThis.__leme?.leme?.pose === 'wave') near = Math.max(near, 9);
      if (near > 6 && (ask -= dt) < 0) {
        ask = 22;
        traffic.bus(s);
        if (!told) {
          told = true;
          globalThis.__leme?.api?.toast('Something green, far away. It is always the wrong number, and then it is not.', 3);
        }
      }
    } else near = 0;
    const b = s && traffic.all.find((c) => (c.k === 'bus' || c.k === 'deck') && c.stand > 0.35 && Math.hypot(c.x - s.x, c.z - s.z) < 15);
    if (b && b !== B) {
      B = b;
      at = s;
      tone(p, [b.x, b.z], [180, 240], 0.35, 0.1, 'sawtooth', 500);
    }
    const want = b && b.wait < 9.2 ? 1 : 0;
    if (want && op < 0.05) {
      ctx.hands?.sound?.('whoosh', [b.x, 1, b.z], 1, 0.7);
      ctx.hands?.sound?.('roll', [b.x, 1, b.z], 0.8, 0.8);
    }
    op += (want - op) * ease(want ? 3 : 5, dt);
    if (!b && op < 0.03) {
      B = null;
    }
    door.visible = !!B && (op > 0.03 || !!b) && !!b;
    if (b) {
      door.position.set(b.x, 0.03, b.z);
      door.rotation.y = b.h;
      for (const [m, z, sd, h] of leaves) {
        m.position.set(1.285 + Math.sin(op * Math.PI) * 0.02 + op * 0.03, 0.34, z + sd * (h / 2 + op * h * 0.94));
      }
      const c = Math.cos(b.h),
        q = Math.sin(b.h),
        dz = DOORS[0][0];
      board.at = op > 0.6 ? [b.x + c * 1.75 + q * dz, 0, b.z - q * 1.75 + c * dz] : [0, -99, 0];
    } else board.at = [0, -99, 0];
  });
  let told = false;
  void req;
  // ---- the taxi at the drop-off
  if (cabStop) {
    const cab = traffic.all.find((c) => c.k === 'taxi'),
      to = [
        ['Block 59', 'hostel', 6.2],
        ['Sports centre', 'sc', 6.8],
        ['Upper Changi station', 'mrt', 5.4],
      ],
      s2 = spot({
        id: 'taxi',
        at: [0, -99, 0],
        r: 2.4,
        text: 'Take the taxi',
        act: async (api) => {
          if (!cab) return;
          cab.hold = 12;
          const r = await api.ask(
            'Auntie Joyce, taxi',
            pick([
              'Going where? Model can sit in front.',
              'Boy, big box all put behind. Where to?',
              'You look like you never sleep. Address?',
            ]),
            to.map(([n, id, c]) => [`${n}, $${c.toFixed(2)}`, id, { disabled: api.S.cash < c }]).concat([['Just asking', null]]),
          );
          cab.hold = 0;
          if (!r) {
            api.toast('She winds the window up slowly, so that you feel it.', 2.2);
            return;
          }
          const q = to.find((k) => k[1] === r),
            pl = { hostel: [97, -104], sc: [139.5, -78], mrt: null }[r],
            M = ctx.places.mrt;
          api.fx({ cash: -q[2] });
          ctx.hands.sound('clack', [cab.x, 1, cab.z], 0.9, 0.6);
          cab.wait = 99;
          await api.fade(async () => {
            api.pass(5, false);
            ctx.warp(pl ? { x: pl[0], y: 0, z: pl[1], h: r === 'hostel' ? 0.8 : 2.4 } : { x: M.x, y: 0, z: M.z, h: M.h });
            await wait(400);
          });
          joy(api, 'taxi', { energy: 3, sanity: 3 });
          api.toast(
            pick(['Five minutes. She knows every shortcut and every minister.', 'The box did sit in front. It wore the belt.']),
            3.2,
          );
        },
      });
    ctx.update((dt, t, p) => {
      if (!cab) return;
      if (cab.stand > 0.5 && Math.hypot(cab.x - p.x, cab.z - p.z) < 14)
        s2.at = [cab.x + Math.cos(cab.h) * 1.4, 0, cab.z - Math.sin(cab.h) * 1.4];
      else s2.at = [0, -99, 0];
    });
  }
  // ---- drinks at the station
  {
    const [x, z] = W(KX + 3.6, KZ + 0.9);
    vending(ctx, { at: [x, 0.05, z], h: rs + Math.PI, id: 'mrt' });
  }
  void main;
  void clamp;
  void rand;
}
/** What one buys at the counter comes over the counter: a thing in paper, still hot. */
export function puffThing(ctx, at, kind) {
  const b = new Build(),
    tea = kind === 'teh';
  if (tea) {
    b.lathe(
      '#c9935c',
      [
        [0, 0.003],
        [0.03, 0.003],
        [0.041, 0.13],
        [0, 0.13],
      ],
      0,
      0,
      0,
    )
      .lathe(
        '#e9eef0',
        [
          [0.032, 0],
          [0.044, 0.15],
          [0.042, 0.15],
          [0.031, 0.006],
        ],
        0,
        0,
        0,
      )
      .tube('#c8402c', [V(0.01, 0.03, 0), V(0.035, 0.21, 0)], 0.0045);
    for (let i = 0; i < 4; i++) b.rbox('#e6f1f3', Math.cos(i * 1.6) * 0.018, 0.112, Math.sin(i * 1.6) * 0.018, 0.018, 0.018, 0.018, 0.004);
  } else {
    b.pillow('#efe6d2', 0, 0, 0, 0.17, 0.03, 0.13, { wrinkle: 1 });
    const g = new T.SphereGeometry(0.05, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        r = Math.hypot(x, z),
        a = Math.atan2(z, x),
        e = r > 0.044 ? 1 + 0.09 * Math.sin(a * 22) : 1;
      p.setXYZ(i, x * 1.5 * e, p.getY(i) * 0.85, (z * e - x * x * 6) * 0.95);
    }
    g.computeVertexNormals();
    b.add(g, '#cf9440', 0, 0.018, 0.005);
  }
  const m = b.mesh(painted({ roughness: 0.6 }, 0.1));
  ctx.scene.add(m);
  let n = 3;
  return ctx.thing({
    mesh: m,
    at,
    shape: tea ? 'cyl' : 'box',
    mass: tea ? 0.35 : 0.12,
    kind: tea ? 'can' : 'puff',
    stuff: tea ? 'plastic' : 'paper',
    name: tea ? 'Teh peng' : kind === 'sardine' ? 'Sardine puff' : 'Curry puff',
    stays: true,
    useText: tea ? 'Drink' : 'Bite',
    hold: { at: [-0.22, 1.24, 0.36], rot: [0, 0, 0] },
    use: async (api, t) => {
      if (n <= 0) {
        api.toast('Only paper and memory. Find a bin.', 2);
        return;
      }
      n--;
      const a = t.o.hold.at;
      for (let k = 0; k <= 12; k++) {
        const u = Math.sin((k / 12) * Math.PI);
        a[1] = 1.24 + u * 0.3;
        a[2] = 0.36 - u * 0.12;
        await new Promise((r) => setTimeout(r, 30));
      }
      ctx.hands.sound(tea ? 'pour' : 'paper', t.at, 0.4, 1.3);
      api.fx({ energy: tea ? 3 : 4, sanity: n ? 1 : 3 });
      if (n === 2 && !tea && !api.flag('puffs2')) {
        api.flag('puffs2', 1);
        api.toast('You bite the corner and burn your tongue. There is an egg inside.', 3);
      }
      if (!n) {
        t.kind = 'litter';
        t.name = tea ? 'Empty cup' : 'Paper bag';
        t.o.useText = 'Look inside';
        m.scale.setScalar(0.7);
      }
    },
  });
}
