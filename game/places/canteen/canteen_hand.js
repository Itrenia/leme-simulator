// What the canteen, the food row and the hostel share: eating bite by bite, trays that slosh, things handed out from a stack, limits per day, a television.
import * as T from '../../engine/three.module.min.js';
import { Build, LOW, canvas } from '../../engine/kit.js';
import { dish, mats, glassMat, trayMesh, spoonGeo, saucerGeo, tissueGeo, glassGeo } from './canteen_food.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  UP = V(0, 1, 0),
  clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const GHOST = new T.MeshBasicMaterial({ visible: false });

export function meals(ctx) {
  if (ctx.meals) return ctx.meals;
  const H = () => ctx.hands,
    A = () => globalThis.__leme?.api,
    day = () => {
      const S = A()?.S;
      return S ? S.week * 10 + S.day : 0;
    },
    M = mats(),
    foods = new Set(),
    drinks = new Set(),
    trays = new Set(),
    sfx = (n, at, l = 0.6, p = 1) => H()?.sound?.(n, at, l, p);
  const K = (ctx.meals = { A, day, pick, sfx, foods, trays, onDone: new Set(), onBite: new Set() });
  /** Counts a good thing only `n` times a day: no endless sanity. Returns true while it still counts. */
  K.gain = (key, fx, n = 1) => {
    const a = A();
    if (!a) return false;
    const k = 'g_' + key,
      f = a.flag(k),
      c = f?.d === day() ? f.n : 0;
    if (c >= n) {
      const e = fx.energy > 0 && fx.keep ? { energy: fx.energy } : null;
      if (e) a.fx(e);
      return false;
    }
    a.flag(k, { d: day(), n: c + 1 });
    a.fx(fx);
    return true;
  };
  K.count = (key) => {
    const f = A()?.flag('g_' + key);
    return f?.d === day() ? f.n : 0;
  };
  K.pay = (c, no = 'Card declined. The balsa wood got there first.') => {
    const a = A();
    if (a.S.cash >= c - 1e-6) {
      a.fx({ cash: -c });
      return true;
    }
    a.sfx('bad');
    a.toast(no);
    return false;
  };
  K.say = (who, text, s = 3.6) => {
    const a = A();
    if (!a) return;
    a.toast(`${who}: "${text}"`, s);
  };
  /** Something one points at or presses that has no mesh of its own: an unseen box, the soft outline shows it. at = middle. */
  K.touch = ({ at, size, r = 0, verb = 'press', name = '', press, when, reach, group, sound = false }) => {
    const m = new T.Mesh(new T.BoxGeometry(...size), GHOST);
    m.castShadow = false;
    if (group) {
      group.add(m);
      m.position.copy(group.worldToLocal(V(...at)));
      m.rotation.y = r - (group.rotation.y || 0);
    } else {
      m.position.set(...at);
      m.rotation.y = r;
      ctx.scene.add(m);
    }
    m.updateMatrixWorld(true);
    return ctx.button({ mesh: m, travel: 0, axis: '-y', verb, name, when, reach, sound, on: { press } });
  };
  const settle = async (t) => {
    for (let i = 0; i < 4 && !t.ready; i++) await Promise.resolve();
    return t;
  };
  /** A stack that never ends: gives one of at most `max` things into the hand. make() returns the options for ctx.thing. */
  K.stack = (make, max = 6) => {
    const L = [];
    return async (to = 'hand', at = null) => {
      for (let i = L.length - 1; i >= 0; i--) if (L[i].gone) L.splice(i, 1);
      let t = null;
      if (L.length >= max) {
        t = L.find((q) => !q.held && !q.slot && !q.carrier) ?? L.find((q) => !q.held);
        if (t) {
          t.remove();
          L.splice(L.indexOf(t), 1);
        }
      }
      t = ctx.thing({ stays: true, ...make() });
      L.push(t);
      await settle(t);
      if (at) t.set(at);
      if (to === 'hand') {
        H().take(t);
      }
      return t;
    };
  };

  // ---- trays
  const TR = { round: '#8c4a34', halal: '#2f7f6b' };
  K.tray = K.stack(
    () => ({
      mesh: trayMesh(TR[K.trayKind ?? 'round']),
      at: [0, -50, 0],
      mass: 0.45,
      kind: 'tray',
      name: K.trayKind === 'halal' ? 'halal tray' : 'tray',
      stuff: 'plastic',
      halal: K.trayKind === 'halal',
    }),
    LOW ? 4 : 7,
  );
  K.giveTray = async (kind) => {
    K.trayKind = kind;
    const t = await K.tray();
    trays.add(t);
    sfx('plastic', t.at, 0.5);
    return t;
  };
  const SPOTS = {
    main: [-0.075, 0.0],
    main2: [0.09, 0.03],
    drink: [0.15, -0.095],
    sauce: [0.15, 0.085],
    side: [0.02, 0.105],
    tool: [0.066, 0.0],
  };
  /** Puts a thing on a tray that is in the hands or lying about. */
  K.onTray = (tray, t, place = 'main') => {
    const B = tray.body,
      C = t.body,
      n = tray.riders?.length ?? 0,
      used = (tray.places ??= new Set());
    if (tray.riders) for (const q of [...used]) if (![...tray.riders].some((r) => r.t.trayPlace === q)) used.delete(q);
    if (!tray.riders) used.clear();
    if (place === 'main' && used.has('main')) place = 'main2';
    let [x, z] = SPOTS[place] ?? SPOTS.side;
    if (used.has(place)) {
      x += (n % 3) * 0.02 - 0.02;
      z += (n % 2) * 0.03 - 0.02;
    }
    used.add(place);
    t.trayPlace = place;
    C.q.setFromAxisAngle(UP, 0);
    C.axes();
    const p = V(x, 0.003 + C.axes().up, z),
      q = new T.Quaternion().setFromAxisAngle(UP, place === 'tool' ? 0.05 : 0.15 * ((n % 3) - 1));
    if (tray.held) {
      t.sleep();
      t.carrier = tray;
      (tray.riders ??= []).push({ t, p, q });
    } else {
      const w = p.clone().applyQuaternion(B.q).add(B.p);
      t.set([w.x, B.p.y + 0.012, w.z]);
    }
    sfx(t.stuff, B.p, 0.5);
  };
  /** The tray one is dealing with: in the hands, or lying within r of a place. */
  K.trayNear = (at, r = 0.8) => {
    const h = H().held;
    if (h?.kind === 'tray') return h;
    let b = null,
      d = r;
    for (const t of trays) {
      if (t.gone) {
        trays.delete(t);
        continue;
      }
      if (t.slot?.o.rack) continue;
      const e = Math.hypot(t.at.x - at[0], t.at.z - at[2]);
      if (e < d && Math.abs(t.at.y - at[1]) < 0.7) {
        d = e;
        b = t;
      }
    }
    return b;
  };

  // ---- food as a thing
  const eaten = (t) => t.bites.every((b) => !b.visible);
  /** Makes a dish. o: { style, items, name, energy, sanity, at, tray, on: { done } }. Lands on the tray, else at `at`. */
  K.serve = async (kind, o = {}) => {
    const d = dish(kind, o),
      t = ctx.thing({
        mesh: d.mesh,
        at: o.at ?? [0, -50, 0],
        shape: 'cyl',
        size: d.size,
        mass: 0.5,
        kind: 'food',
        name: o.name ?? d.name,
        stays: true,
        useText: 'Eat',
        use: (api, q) => K.bite(q),
        on: { hit: (v, q) => v > 2.6 && K.splat(q) },
      });
    t.bites = d.bites;
    t.food = { energy: 18, sanity: 4, ...o };
    t.halal = !!d.halal;
    foods.add(t);
    await settle(t);
    if (o.liquid) {
      t.soup = 1;
    }
    const L = [...foods].filter((q) => q !== t && !q.held);
    while (L.length > (LOW ? 4 : 9)) {
      const q = L.shift();
      foods.delete(q);
      q.remove();
    }
    if (o.tray) K.onTray(o.tray, t, 'main');
    else if (o.at) t.set(o.at);
    return t;
  };
  K.drink = async (o = {}) => {
    const b = new Build();
    (o.geo ?? ((q) => glassGeo(q)))(b);
    const gm = b.mesh(o.geo ? M.glaze : glassMat());
    if (!o.geo) {
      gm.castShadow = false;
      gm.renderOrder = 3;
      const lm = new T.MeshStandardMaterial({ color: o.liquid ?? '#a9682e', roughness: 0.15 }),
        body = new T.Mesh(new T.CylinderGeometry(0.0318, 0.0275, 0.108, LOW ? 14 : 36), lm);
      body.geometry.translate(0, 0.054, 0);
      body.position.y = 0.0112;
      body.userData.hull = true;
      gm.add(body);
      gm.userData.body = body;
      if (o.ice) {
        const q = new Build();
        for (let k = 0; k < 5; k++)
          q.rbox('#eaf5f7', Math.cos(k * 1.35) * 0.014, 0.1 + (k % 2) * 0.009, Math.sin(k * 1.35) * 0.014, 0.018, 0.017, 0.018, 0.004, k);
        const ice = q.mesh(M.glaze);
        ice.userData.hull = true;
        gm.add(ice);
      }
    }
    const t = ctx.thing({
      mesh: gm,
      fill: !!o.geo,
      at: o.at ?? [0, -50, 0],
      shape: 'cyl',
      size: o.size ?? [0.075, 0.125, 0.075],
      inner: o.inner ?? 0.031,
      mass: 0.3,
      kind: o.kind ?? 'drink',
      name: o.name ?? 'drink',
      stuff: o.stuff ?? 'glass',
      level: o.level ?? 0.92,
      liquid: o.liquid ?? '#a9682e',
      stays: true,
      useText: 'Drink',
      use: (api, q) => K.sip(q),
    });
    t.food = { energy: 8, sanity: 2, ...o };
    t.sips = 4;
    t.glass = gm.userData.body;
    drinks.add(t);
    if (o.foam) {
      const f = new T.Mesh(
        new T.CylinderGeometry(0.03, 0.029, 0.014, LOW ? 12 : 32),
        new T.MeshStandardMaterial({ color: '#e8cfa6', roughness: 0.9 }),
      );
      f.position.y = 0.118;
      f.userData.hull = true;
      t.mesh.add(f);
      t.foam = f;
    }
    foods.add(t);
    await settle(t);
    if (o.tray) K.onTray(o.tray, t, 'drink');
    else if (o.at) t.set(o.at);
    return t;
  };
  let mouthful = null;
  const chewed = (m) => {
    m.updateWorldMatrix(true, false);
    const q = new T.Mesh(m.geometry, m.material);
    m.getWorldPosition(q.position);
    m.getWorldQuaternion(q.quaternion);
    ctx.scene.add(q);
    m.visible = false;
    if (mouthful) mouthful.q.removeFromParent();
    m.geometry.computeBoundingSphere();
    mouthful = { q, a: q.position.clone(), c: m.geometry.boundingSphere.center.clone(), t: 0 };
  };
  K.bite = (t) => {
    const a = A(),
      f = t.food,
      L = t.bites,
      k = L.findIndex((b) => b.visible);
    if (k < 0) {
      a.toast(pick(['The plate is clean. So clean.', 'Empty. Now it goes to the tray return.']));
      return false;
    }
    if (a.S.energy >= 99.5 && L.length - k > 2 && !t.full) {
      t.full = 1;
      a.toast('You are full already. But you did pay for it.');
    }
    chewed(L[k]);
    sfx(pick(['foam', 'cloth', 'rub']), t.at, 0.9, 1.2 + Math.random() * 0.5);
    if (Math.random() < 0.4) sfx('ceramic', t.at, 0.2, 1.5);
    const n = L.length,
      first = K.count('meal') < 3;
    a.fx({ energy: (f.energy / n) * (first ? 1 : 0.5) });
    a.pass(2, false);
    if (k === 0) {
      const h = H(),
        tool = [...h.all].some((q) => q.kind === 'cutlery' && Math.hypot(q.at.x - t.at.x, q.at.z - t.at.z) < 0.6),
        chilli = [...h.all].some((q) => q.kind === 'saucer' && q.level > 0.12 && Math.hypot(q.at.x - t.at.x, q.at.z - t.at.z) < 0.6);
      if (f.tool !== false && !tool && !t.hands) {
        t.hands = 1;
        a.toast('No spoon. You eat with your hands and look nobody in the eye.', 3);
        a.fx({ sanity: -1 });
      } else if (chilli) {
        if (K.gain('chilli', { sanity: 2 })) a.toast('With chilli. As it should be.', 2.4);
      }
      if (!h.seat && f.stand !== false && !t.stood) {
        t.stood = 1;
      }
    }
    for (const f2 of K.onBite) f2(t, k);
    if (eaten(t)) {
      if (first) K.gain('meal', { sanity: f.sanity }, 3);
      a.sfx('good');
      a.toast(typeof f.say === 'function' ? f.say() : (f.say ?? 'All gone. You are a person again.'), 4.4);
      f.done?.(t, a);
      for (const q of K.onDone) q(t, a);
    }
    return true;
  };
  K.sip = (t) => {
    const a = A(),
      f = t.food;
    if (!(t.level > 0.05)) {
      a.toast('Empty.');
      return;
    }
    t.sips--;
    const s = Math.min(t.level, 0.24);
    t.set(t.level - s);
    if (t.foam) {
      t.foam.scale.setScalar(Math.max(0.01, t.level));
      t.foam.position.y = 0.012 + t.level * 0.095;
      if (t.level < 0.2) t.foam.visible = false;
    }
    sfx('pour', t.at, 0.5, 1.7);
    a.fx({ energy: (f.energy / 4) * (K.count('drink') < 4 ? 1 : 0.4) });
    if (t.level <= 0.05) {
      K.gain('drink', { sanity: f.sanity }, 4);
      if (f.say) a.toast(f.say, 3.6);
      f.done?.(t, a);
    }
  };
  /** Dropped food: what was on it is on the floor now. */
  K.splat = (t) => {
    const L = t.bites?.filter((b) => b.visible);
    if (!L?.length || t.splat) return;
    t.splat = 1;
    const a = A(),
      p = t.at;
    L.forEach((b) => (b.visible = false));
    H().puddle?.(p.x, Math.max(0, p.y - t.body.up), p.z, 0.05, t.food.soup ?? '#b5651a');
    sfx('splash', p, 0.9);
    sfx('ceramic', p, 1);
    a.fx({ sanity: -4 });
    a.toast(
      pick([
        'Down it goes. The whole canteen says "OHHH" together.',
        'Your lunch is now part of the floor finish.',
        'Somebody claps. It was not kind clapping.',
      ]),
      4.2,
    );
    K.spilled = (K.spilled ?? 0) + 1;
    for (const q of K.onDone) q(t, a, true);
  };
  K.isEaten = (t) => !t.bites || eaten(t);

  // ---- sitting down to eat: every dish and cup in reach gets a place to tap
  let table = null;
  const plates = new Map();
  const clearTable = () => {
    for (const [, b] of plates) b.remove();
    plates.clear();
  };
  K.sit = (h) => {
    table = h;
    K.sat = h;
  };
  K.up = () => {
    table = null;
    clearTable();
  };
  const lookTable = () => {
    const p = table.pos ?? table.c;
    for (const [t, b] of plates)
      if (t.gone || t.held || t.at.distanceTo(b.was) > 0.03 || (t.bites ? eaten(t) : t.level < 0.05)) {
        b.remove();
        plates.delete(t);
        t.o.off = false;
      }
    for (const t of foods) {
      if (plates.has(t) || t.held || t.gone || !t.ready || t.carrier?.held || (t.bites ? eaten(t) : !(t.level > 0.05))) continue;
      if (Math.hypot(t.at.x - p.x, t.at.z - p.z) > 0.95 || Math.abs(t.at.y - p.y - 0.8) > 0.35 || t.body.v.lengthSq() > 0.01) continue;
      const s = t.size,
        g = new T.Mesh(new T.CylinderGeometry(s[0] * 0.5, s[0] * 0.42, s[1] + 0.03, 20), GHOST);
      g.position.set(t.at.x, t.at.y + 0.02, t.at.z);
      ctx.scene.add(g);
      t.o.off = true;
      const b = ctx.button({
        mesh: g,
        travel: 0,
        axis: '-y',
        verb: t.bites ? 'eat' : 'drink',
        name: t.name,
        sound: false,
        on: { press: () => (t.bites ? K.bite(t) : K.sip(t)) },
      });
      b.was = t.at.clone();
      plates.set(t, b);
    }
  };
  K.seat = (o) =>
    ctx.seat({
      reach: 1.7,
      ...o,
      on: {
        sit: (h, api) => {
          K.sit(h);
          o.on?.sit?.(h, api);
        },
        up: (h, api) => {
          K.up();
          o.on?.up?.(h, api);
        },
      },
    });

  // ---- a tray that is carried badly
  const lastV = V(),
    acc = V(),
    now = V(),
    loc = V(),
    iq = new T.Quaternion();
  let slow = 0,
    jig = 0,
    warned = 0,
    ph = 0;
  ctx.update((dt, time, P) => {
    const h = H();
    if (!h) return;
    for (const t of drinks) {
      if (t.gone) {
        drinks.delete(t);
        continue;
      }
      if (t.glass) {
        t.glass.visible = t.level > 0.03;
        t.glass.scale.y = Math.max(0.01, t.level ?? 0);
        if (t.color && t.color !== t.shown) {
          t.shown = t.color;
          t.glass.material.color.set(t.color);
        }
      }
    }
    if ((slow -= dt) < 0) {
      slow = 0.4;
      if (table && h.seat) lookTable();
      else if (table) K.up();
      for (const t of foods) if (t.gone) foods.delete(t);
    }
    if (mouthful) {
      const m = mouthful;
      m.t += dt / 0.34;
      const k = clamp(m.t, 0, 1),
        y = P.y + (h.seat ? 1.12 : 1.5),
        s = 1 - k * 0.75,
        tx = P.x + Math.sin(P.h) * 0.12,
        tz = P.z + Math.cos(P.h) * 0.12;
      loc.copy(m.c).applyQuaternion(m.q.quaternion);
      m.q.position.set(
        m.a.x + (tx - m.a.x - loc.x) * k,
        m.a.y + (y - m.a.y - loc.y) * k + Math.sin(k * 3.14) * 0.1,
        m.a.z + (tz - m.a.z - loc.z) * k,
      );
      m.q.scale.setScalar(s);
      if (k >= 1) {
        m.q.removeFromParent();
        mouthful = null;
      }
    }
    const t = h.held;
    if (t?.kind !== 'tray' || !t.riders?.length || dt < 1e-4) {
      lastV.set(Math.sin(P.h) * P.v, 0, Math.cos(P.h) * P.v);
      acc.set(0, 0, 0);
      return;
    }
    now.set(Math.sin(P.h) * P.v, 0, Math.cos(P.h) * P.v);
    loc.subVectors(now, lastV).divideScalar(dt);
    lastV.copy(now);
    acc.lerp(loc, 1 - Math.exp(-dt / 0.13));
    if (P.v > 4.4 || P.air) {
      ph += dt * (P.v > 5.6 ? 9 : 7);
      jig += dt;
      if (Math.sin(ph) > 0.86) {
        acc.x += Math.cos(P.h) * 26 * Math.sin(ph * 3.7) + Math.sin(P.h) * 9;
        acc.z += -Math.sin(P.h) * 26 * Math.sin(ph * 3.7) + Math.cos(P.h) * 9;
      }
    } else jig = Math.max(0, jig - dt);
    const a = Math.hypot(acc.x, acc.z),
      over = a - 15;
    if (over > 0) {
      if (jig > 0.5 && time - warned > 9) {
        warned = time;
        A()?.toast('The plates are sliding. Walk, do not run.', 2.4);
        sfx('ceramic', t.at, 0.6);
      }
      iq.copy(t.body.q).invert();
      loc.set(-acc.x / a, 0, -acc.z / a).applyQuaternion(iq);
      const v = Math.min(0.75, over * 0.018);
      for (const r of [...t.riders]) {
        const q = r.t,
          w = (q.body.shape === 'cyl' ? 1 : 0.6) * (0.7 + ((q.id * 7) % 5) * 0.12);
        r.p.x += loc.x * v * dt * w;
        r.p.z += loc.z * v * dt * w;
        if (Math.random() < dt * 5) sfx('scrape', t.at, 0.4, 1.4);
        if (q.level > 0.3) h.spill?.(q, dt * 0.35 * Math.min(1.5, over / 14));
        if (Math.abs(r.p.x) > 0.225 || Math.abs(r.p.z) > 0.17) {
          const u = q.body;
          q.wake();
          u.v.set(now.x * 0.7 - acc.x * 0.02, 0.5, now.z * 0.7 - acc.z * 0.02);
          u.w.set(-loc.z * 4, 0, loc.x * 4);
        }
      }
    }
  });

  // ---- cutlery, saucers, tissue
  const G = (f, ...a) => {
      const b = new Build();
      f(b, ...a);
      return b.mesh(M.glaze);
    },
    toolGeo = {};
  K.tool = K.stack(() => {
    const k = K.toolKind ?? 'spoon',
      g = (toolGeo[k] ??= (() => {
        const b = new Build();
        spoonGeo(b, '#d5dadb', k);
        return b.geo();
      })()),
      m = new T.Mesh(g, M.glaze);
    m.castShadow = !LOW;
    return {
      mesh: m,
      at: [0, -50, 0],
      mass: 0.05,
      kind: 'cutlery',
      name: k,
      stuff: k === 'chopsticks' ? 'wood' : 'metal',
      hold: { at: [-0.26, 1.24, 0.36], rot: [0.5, 0, 0] },
    };
  }, 6);
  K.giveTool = async (kind, near) => {
    K.toolKind = kind;
    const tr = near && K.trayNear(near, 0.9),
      t = await K.tool(tr ? 'tray' : 'hand');
    if (tr) K.onTray(tr, t, 'tool');
    sfx(kind === 'chopsticks' ? 'wood' : 'metal', near ?? t.at, 0.5, 1.3);
    return t;
  };
  K.saucer = K.stack(
    () => ({
      mesh: G(saucerGeo),
      at: [0, -50, 0],
      shape: 'cyl',
      mass: 0.12,
      kind: 'saucer',
      name: 'saucer',
      inner: 0.033,
      volume: 0.05,
      level: 0,
      liquid: '#b5281c',
      stuff: 'ceramic',
    }),
    LOW ? 3 : 6,
  );
  K.tissue = K.stack(
    () => ({
      mesh: G(tissueGeo, pick(['#3fa7c4', '#d8567a', '#7aa93c'])),
      at: [0, -50, 0],
      mass: 0.06,
      kind: 'tissue',
      name: 'tissue packet',
      stuff: 'paper',
    }),
    4,
  );

  // ---- a television with programmes that move
  /** Returns { mesh, next(), set(i), names, tick(t) }. w by h metres, front to +z. */
  K.tv = (w, h, start = 0) => {
    const W = LOW ? 256 : 448,
      HH = Math.round((W * h) / w),
      tex = canvas(W, HH, () => 0),
      g = tex.image.getContext('2d'),
      sw = tex.image.width / W;
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
    let ch = start,
      last = -1,
      flash = 0;
    const F = 'Archivo, Arial, sans-serif',
      tx = (t, x, y, s, c, al = 'left', we = 700) => {
        g.font = `${we} ${(s * W) / 448}px ${F}`;
        g.fillStyle = c;
        g.textAlign = al;
        g.textBaseline = 'middle';
        g.fillText(t, x * W, y * HH);
      },
      box = (c, x, y, a, b) => {
        g.fillStyle = c;
        g.fillRect(x * W, y * HH, a * W, b * HH);
      },
      dot = (c, x, y, r, e = 1) => {
        g.fillStyle = c;
        g.beginPath();
        g.ellipse(x * W, y * HH, r * W, r * W * e, 0, 0, 7);
        g.fill();
      };
    const P22 = Array.from({ length: 20 }, (_, i) => [0.1 + ((i * 0.37) % 0.8), 0.22 + ((i * 0.61) % 0.68), i]);
    let goals = [0, 0],
      goalT = -99;
    const SHOW = [
      [
        'Football',
        (t) => {
          for (let i = 0; i < 8; i++) box(i % 2 ? '#2c7d42' : '#328a4a', i / 8, 0, 0.126, 1);
          g.strokeStyle = '#eef5ec';
          g.lineWidth = W / 190;
          g.strokeRect(W * 0.04, HH * 0.14, W * 0.92, HH * 0.8);
          g.beginPath();
          g.moveTo(W / 2, HH * 0.14);
          g.lineTo(W / 2, HH * 0.94);
          g.stroke();
          g.beginPath();
          g.arc(W / 2, HH * 0.54, W * 0.09, 0, 7);
          g.stroke();
          for (const s of [0.04, 0.84]) g.strokeRect(W * s, HH * 0.36, W * 0.12, HH * 0.36);
          const bx = 0.5 + 0.42 * Math.sin(t * 0.53) * Math.cos(t * 0.21),
            by = 0.54 + 0.3 * Math.sin(t * 0.8 + 1);
          if (Math.abs(bx - 0.5) > 0.405 && t - goalT > 25) {
            goalT = t;
            goals[bx > 0.5 ? 0 : 1]++;
          }
          for (const [x, y, i] of P22) {
            const k = 0.18 + (i % 4) * 0.09,
              X = x + (bx - x) * k + Math.sin(t * 1.3 + i) * 0.015,
              Y = y + (by - y) * k + Math.cos(t * 1.1 + i * 2) * 0.02;
            dot('rgba(0,0,0,.25)', X + 0.006, Y + 0.022, 0.011, 0.5);
            box(i % 2 ? '#d8322a' : '#f6f6f2', X - 0.008, Y - 0.035, 0.016, 0.036);
            box(i % 2 ? '#fff' : '#26407a', X - 0.008, Y, 0.016, 0.016);
            dot('#8a5a3a', X, Y - 0.045, 0.0075);
          }
          dot('#fff', bx, by, 0.008);
          box('rgba(10,18,24,.85)', 0.03, 0.03, 0.4, 0.085);
          tx(`RED ${goals[0]} : ${goals[1]} WHITE`, 0.05, 0.073, 17, '#fff');
          tx(`${Math.floor(t / 6) % 90}:${String(Math.floor(t * 10) % 60).padStart(2, '0')}`, 0.41, 0.073, 15, '#ffd84a', 'right');
          if (t - goalT < 3) {
            box('rgba(216,50,42,.9)', 0.2, 0.4, 0.6, 0.24);
            tx('GOAL', 0.5, 0.53, 54, '#fff', 'center', 900);
          }
        },
      ],
      [
        'Drama',
        (t) => {
          const s = Math.floor(t / 5) % 4;
          box('#4a2a36', 0, 0, 1, 1);
          box('#7a4a3c', 0, 0.68, 1, 0.32);
          box('#caa46a', 0.7, 0.1, 0.2, 0.34);
          box('#e8f0ec', 0.715, 0.125, 0.17, 0.29);
          const two = s % 2,
            X = [0.3, 0.68];
          for (const k of two ? [s >> 1] : [0, 1]) {
            const x = two ? 0.5 : X[k],
              z = two ? 2 : 1,
              y = 0.52 + Math.sin(t * 2 + k) * 0.006,
              c = k ? '#4a6fb5' : '#c9a24a';
            dot(c, x, y + 0.42 * z, 0.13 * z, 1.25);
            dot('#e6b990', x, y, 0.062 * z, 1.18);
            dot('#1b1514', x, y - 0.075 * z, 0.068 * z, 0.62);
            if (!k) {
              box('#1b1514', x - 0.068 * z, y - 0.07 * z, 0.026 * z, 0.26 * z);
              box('#1b1514', x + 0.042 * z, y - 0.07 * z, 0.026 * z, 0.26 * z);
            }
            for (const e of [-1, 1]) dot('#1a1a1a', x + e * 0.023 * z, y + 0.005, 0.0068 * z, Math.sin(t * 1.7 + k) > 0.97 ? 0.15 : 1.1);
            dot('#9a3f3a', x, y + 0.075 * z, 0.013 * z, 0.35 + 0.35 * Math.abs(Math.sin(t * 7)));
            if (s === 3) dot('#bfe4f2', x + 0.026 * z, y + 0.03 + (t % 1) * 0.12, 0.006 * z, 1.5);
          }
          box('rgba(0,0,0,.55)', 0, 0.86, 1, 0.14);
          tx(
            [
              '"You are my long lost sister."',
              '"Then why do you have my necklace?"',
              '"The factory was never yours, Ah Boon."',
              '"I know. I always knew."',
            ][s],
            0.5,
            0.93,
            19,
            '#fff',
            'center',
            600,
          );
        },
      ],
      [
        'Weather',
        (t) => {
          const k = g.createLinearGradient(0, 0, 0, HH);
          k.addColorStop(0, '#2f6f94');
          k.addColorStop(1, '#8fc0cf');
          g.fillStyle = k;
          g.fillRect(0, 0, W, HH);
          g.fillStyle = '#5fa35a';
          g.beginPath();
          g.moveTo(W * 0.18, HH * 0.5);
          g.bezierCurveTo(W * 0.24, HH * 0.24, W * 0.5, HH * 0.18, W * 0.66, HH * 0.3);
          g.bezierCurveTo(W * 0.86, HH * 0.32, W * 0.92, HH * 0.42, W * 0.82, HH * 0.52);
          g.bezierCurveTo(W * 0.66, HH * 0.6, W * 0.6, HH * 0.8, W * 0.44, HH * 0.72);
          g.bezierCurveTo(W * 0.3, HH * 0.72, W * 0.16, HH * 0.66, W * 0.18, HH * 0.5);
          g.fill();
          for (let i = 0; i < 3; i++) {
            const x = 0.68 + i * 0.07 + Math.sin(t * 0.4 + i) * 0.03,
              y = 0.3 + i * 0.03;
            for (const [a, b, r] of [
              [-0.03, 0, 0.03],
              [0.01, -0.03, 0.038],
              [0.045, 0, 0.028],
            ])
              dot('#eef2f3', x + a, y + b, r);
            g.strokeStyle = '#d6ecf5';
            g.lineWidth = W / 220;
            for (let j = 0; j < 5; j++) {
              const f = (t * 1.6 + j * 0.23 + i * 0.4) % 1;
              g.beginPath();
              g.moveTo(W * (x - 0.03 + j * 0.018), HH * (y + 0.07 + f * 0.16));
              g.lineTo(W * (x - 0.036 + j * 0.018), HH * (y + 0.11 + f * 0.16));
              g.stroke();
            }
          }
          tx('Upper Changi 33', 0.6, 0.62, 18, '#fff');
          tx('feels like 41', 0.6, 0.69, 14, '#dfeef2');
          box('#c9582a', 0, 0.86, 1, 0.14);
          g.save();
          g.beginPath();
          g.rect(0, HH * 0.86, W, HH * 0.14);
          g.clip();
          tx(
            'Thundery showers in the late morning. And afternoon. And during your site visit.     ',
            1 - ((t * 0.09) % 2.6),
            0.93,
            19,
            '#fff',
          );
          g.restore();
        },
      ],
      [
        'Cooking',
        (t) => {
          box('#e9dcc3', 0, 0, 1, 1);
          for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) box((i + j) % 2 ? '#dccba8' : '#e4d5b6', i / 8, j * 0.16, 0.12, 0.15);
          box('#5b4130', 0, 0.66, 1, 0.34);
          dot('#1e2224', 0.5, 0.76, 0.24, 0.3);
          dot('#33393b', 0.5, 0.735, 0.225, 0.26);
          for (let i = 0; i < 22; i++) {
            const a = i * 2.4 + t * 0.7,
              r = 0.02 + (i % 7) * 0.025,
              up = Math.max(0, Math.sin(t * 3 + i * 0.5)) ** 3 * 0.24;
            dot(
              ['#f4ecd2', '#e8762e', '#5fa544', '#f0c23c', '#c23a22'][i % 5],
              0.5 + Math.cos(a) * r,
              0.735 + Math.sin(a) * r * 0.4 - up,
              0.011,
              0.7,
            );
          }
          for (let i = 0; i < 6; i++) {
            const f = (t * 0.5 + i / 6) % 1;
            g.globalAlpha = 0.3 * (1 - f);
            dot('#fff', 0.42 + i * 0.035 + Math.sin(t + i) * 0.02, 0.6 - f * 0.45, 0.02 + f * 0.035);
            g.globalAlpha = 1;
          }
          tx('Fried rice in 4 minutes', 0.05, 0.1, 25, '#5b2a18', 'left', 800);
          tx('day 11 of 11', 0.05, 0.18, 15, '#8a5a3a');
        },
      ],
      [
        'Snow',
        () => {
          for (let i = 0; i < 700; i++) {
            const v = (Math.random() * 255) | 0;
            g.fillStyle = `rgb(${v},${v},${v})`;
            g.fillRect(Math.random() * W, Math.random() * HH, W / 90, HH / 90);
          }
          tx('No signal. Hit the box.', 0.5, 0.5, 24, '#fff', 'center', 800);
        },
      ],
    ];
    void sw;
    return {
      mesh,
      names: SHOW.map((q) => q[0]),
      get ch() {
        return ch;
      },
      set(i) {
        ch = (i + SHOW.length) % SHOW.length;
        flash = 2;
        last = -1;
      },
      next() {
        this.set(ch + 1);
        return SHOW[ch][0];
      },
      tick(t) {
        const n = Math.floor(t * (LOW ? 5 : 11));
        if (n === last) return;
        last = n;
        g.save();
        if (flash-- > 0) SHOW[4][1](t);
        else SHOW[ch][1](t);
        g.restore();
        tex.needsUpdate = true;
      },
    };
  };
  return K;
}
