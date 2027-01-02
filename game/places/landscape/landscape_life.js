// Outside life: koi, a monitor lizard, litter, a door that opens, things to do, and the people who come for them.
import { Build, painted, R, V, clamp } from '../../engine/kit.js';
import { tame, joy, wait } from '../sports/sports_kit.js';
import { rubbish, frisbee, stones, vending } from './landscape_toys.js';
import { cats, dogWalk } from './landscape_pets.js';
import { fishFood, turtles, leaves, sprinklers, joint, lion as stoneLion } from './landscape_yard.js';
export function peopleAndSpots(ctx, A) {
  const { T, PLAN, W, loc, HS, h0, h1, h3, pav, D1, BENCH, BINS, RACK, POSTS, PLQ, FEED, wet, w, veg, water } = A,
    skin = painted({ roughness: 0.6 }, 0),
    G = tame(ctx),
    wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
    pick = (a) => a[Math.floor(Math.random() * a.length)];
  let now = 0;
  const ripple = (x, z, k = 1) => water.uRip.value.set(x, z, ctx.U.time.value, k),
    keep = (api, id, name, note) => {
      const p = api.flag('precedents') ?? {};
      p[id] = { name, note };
      api.flag('precedents', p);
      return Object.keys(p).length;
    };

  // ---- koi: they circle by the deck of the second house and come when somebody feeds them
  const home = loc(HS[1], -D1[0] / 2 - 2.6, -1.2),
    N = 13,
    koiB = new Build();
  {
    const n = ctx.low ? 8 : 16,
      pts = Array.from({ length: n }, (_, i) => V(0, 0, 0.27 - (i / (n - 1)) * 0.56));
    koiB.tube(
      '#ffffff',
      pts,
      (t) => 0.066 * Math.max(0.09, Math.sin(Math.min(1, 0.14 + t * 0.92) * Math.PI) ** 0.72) * (t > 0.75 ? 1 - (t - 0.75) * 1.6 : 1),
    );
    const fin = (P, c) => {
      const g = new T.BufferGeometry(),
        q = P.flat();
      g.setAttribute('position', new T.Float32BufferAttribute([...q, ...P.slice().reverse().flat()], 3));
      g.computeVertexNormals();
      koiB.add(g, c);
    };
    for (const s of [-1, 1]) {
      fin(
        [
          [0, 0.0, -0.27],
          [s * 0.012, 0.075, -0.42],
          [s * 0.004, 0.0, -0.36],
        ],
        '#f6e8dc',
      );
      fin(
        [
          [0, 0.0, -0.27],
          [s * 0.004, 0.0, -0.36],
          [s * 0.012, -0.07, -0.41],
        ],
        '#f6e8dc',
      );
      fin(
        [
          [s * 0.05, -0.01, 0.12],
          [s * 0.15, -0.02, 0.05],
          [s * 0.052, -0.012, 0.03],
        ],
        '#f6e8dc',
      );
      koiB.ball('#111', s * 0.034, 0.018, 0.225, 0.007);
    }
    fin(
      [
        [0, 0.05, 0.1],
        [0, 0.092, 0.0],
        [0, 0.05, -0.12],
      ],
      '#f6e8dc',
    );
  }
  const koi = new T.InstancedMesh(koiB.geo(), skin, N),
    fish = Array.from({ length: N }, (_, i) => ({
      x: home[0] + R(-1, 1),
      z: home[1] + R(-1, 1),
      h: R(0, 6),
      v: 0.3,
      p: R(0, 6),
      r: R(0.8, 3.2),
      s: R(0.8, 1.35),
    })),
    M = new T.Matrix4(),
    Q = new T.Quaternion(),
    E = new T.Euler();
  fish.forEach((f, i) => koi.setColorAt(i, new T.Color(['#e8662a', '#f2efe6', '#e0a02f', '#d8432a', '#39383a'][i % 5])));
  koi.frustumCulled = false;
  ctx.scene.add(koi);
  let fed = -99,
    foodAt = home,
    food = null;
  const feed = (x, z) => {
    fed = now;
    food = [x, z];
    if (Math.hypot(x - home[0], z - home[1]) < 12) foodAt = [x, z];
    else fed = now - 6;
    ripple(x, z, 1);
  };
  ctx.update((dt, t, P) => {
    now = t;
    koi.visible = Math.hypot(P.x - home[0], P.z - home[1]) < 70;
    if (!koi.visible) return;
    const eat = t - fed < 11;
    if (!eat) food = null;
    fish.forEach((f, i) => {
      const a = t * (0.09 + (i % 4) * 0.03) * (i % 2 ? 1 : -1) + f.p,
        tx = eat ? foodAt[0] + Math.cos(i * 2.4) * 0.45 : home[0] + Math.cos(a) * f.r,
        tz = eat ? foodAt[1] + Math.sin(i * 2.4) * 0.45 : home[1] + Math.sin(a) * f.r * 0.9,
        d = Math.hypot(tx - f.x, tz - f.z),
        want = Math.atan2(tx - f.x, tz - f.z);
      f.h += wrap(want - f.h) * Math.min(1, dt * (eat ? 5 : 1.6));
      f.v += ((eat ? clamp(d * 2, 0.15, 2.2) : 0.35) - f.v) * Math.min(1, dt * 3);
      const nx = f.x + Math.sin(f.h) * f.v * dt,
        nz = f.z + Math.cos(f.h) * f.v * dt;
      if (wet(nx, nz)) {
        f.x = nx;
        f.z = nz;
      } else f.h += dt * 3;
      M.compose(
        V(f.x, W + (eat ? 0.015 : -0.012), f.z),
        Q.setFromEuler(E.set(0, f.h + Math.sin(t * (4 + f.v * 6) + i) * 0.16, 0)),
        V(f.s, f.s, f.s),
      );
      koi.setMatrixAt(i, M);
    });
    koi.instanceMatrix.needsUpdate = true;
    if (eat && Math.random() < dt * 4) ripple(foodAt[0] + R(-0.5, 0.5), foodAt[1] + R(-0.5, 0.5), 0.35);
  });

  // ---- the monitor lizard: sleeps on the bank, walks to the water when it has had enough of you
  const lz = new Build();
  {
    const c1 = '#4f4a38',
      c2 = '#8a8156',
      S = (r, c, y, z, s) => lz.add(new T.SphereGeometry(r, 9, 7), c, 0, y, z, 0, 0, 0, s);
    S(0.13, c1, 0.15, 0, [1, 0.72, 2.3]);
    S(0.09, c1, 0.17, 0.33, [0.9, 0.8, 1.6]);
    S(0.07, c1, 0.2, 0.5, [0.9, 0.75, 1.75]);
    lz.box('#d9a9a0', 0, 0.185, 0.64, 0.012, 0.006, 0.09);
    for (const s of [-1, 1]) {
      lz.add(new T.SphereGeometry(0.012, 6, 5), '#121210', s * 0.05, 0.235, 0.53);
      for (const z of [0.2, -0.2]) {
        lz.bar(c1, V(s * 0.08, 0.14, z), V(s * 0.22, 0.12, z + 0.03), 0.035, 6, 0.026);
        lz.bar(c1, V(s * 0.22, 0.12, z + 0.03), V(s * 0.23, 0.02, z + 0.08), 0.026, 6, 0.02);
        for (let i = -1; i < 2; i++) lz.bar('#2e2b22', V(s * 0.23, 0.02, z + 0.08), V(s * (0.24 + i * 0.03), 0.01, z + 0.16), 0.009, 3);
      }
    }
    let a = V(0, 0.13, -0.26);
    for (let i = 1; i <= 8; i++) {
      const b = V(0, 0.13 - i * 0.012, -0.26 - i * 0.105);
      lz.bar(i % 2 ? c1 : '#6b6345', a, b, 0.075 - (i - 1) * 0.0085, 7, 0.075 - i * 0.0085);
      a = b;
    }
    for (let i = 0; i < 9; i++)
      for (const s of [-1, 0, 1])
        lz.add(new T.SphereGeometry(0.017, 5, 4), c2, s * 0.055, 0.235 - Math.abs(s) * 0.018, 0.22 - i * 0.055, 0, 0, 0, [1, 0.5, 1]);
  }
  const liz = lz.mesh(skin),
    base = liz.geometry.attributes.position.array.slice();
  ctx.scene.add(liz);
  const shoreAt = (q) => {
    const P = A.POND,
      [x, z] = q;
    let bd = 1e9,
      o = null;
    P.forEach((a, i) => {
      const c = P[(i + 1) % P.length],
        dx = c[0] - a[0],
        dz = c[1] - a[1],
        t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1),
        X = a[0] + dx * t,
        Z = a[1] + dz * t,
        d = Math.hypot(x - X, z - Z);
      if (d < bd) {
        bd = d;
        o = [X, Z];
      }
    });
    return o;
  };
  const land = w(543, 172),
    sh = shoreAt(land),
    dl = Math.hypot(land[0] - sh[0], land[1] - sh[1]) || 1,
    ux = (land[0] - sh[0]) / dl,
    uz = (land[1] - sh[1]) / dl,
    L = { x: sh[0] + ux * 2, z: sh[1] + uz * 2, h: 0.4, go: 0, back: 0 },
    lizHome = [L.x, L.z],
    lizIn = [sh[0] - ux * 3.2, sh[1] - uz * 3.2];
  ctx.update((dt, t, P) => {
    const near = Math.hypot(P.x - L.x, P.z - L.z);
    liz.visible = near < 60;
    if (!liz.visible) {
      if (L.go === 2 && t > L.back) Object.assign(L, { x: lizHome[0], z: lizHome[1], go: 0 });
      return;
    }
    if (!L.go && near < 1.5) {
      L.go = 1;
    }
    let v = 0;
    if (L.go === 1) {
      const d = Math.hypot(lizIn[0] - L.x, lizIn[1] - L.z);
      L.h += wrap(Math.atan2(lizIn[0] - L.x, lizIn[1] - L.z) - L.h) * Math.min(1, dt * 4);
      v = 0.95;
      L.x += Math.sin(L.h) * v * dt;
      L.z += Math.cos(L.h) * v * dt;
      if (d < 0.3) {
        L.go = 2;
        L.back = t + 40;
      }
    }
    if (L.go === 2 && t > L.back && near > 14) Object.assign(L, { x: lizHome[0], z: lizHome[1], go: 0 });
    const k = clamp(((L.x - sh[0]) * ux + (L.z - sh[1]) * uz + 0.2) / 1.0, 0, 1),
      sw = L.go === 2;
    liz.position.set(L.x, (W - 0.1) * (1 - k) + 0.0 * k, L.z);
    liz.rotation.y = L.h;
    if (L.go === 1 && k < 0.05 && Math.random() < dt * 5) ripple(L.x, L.z, 0.7);
    const p = liz.geometry.attributes.position,
      am = v ? 0.09 : sw ? 0.05 : 0.012,
      q = v ? 9 : 1.2;
    for (let i = 0; i < p.count; i++) {
      const z = base[i * 3 + 2];
      p.setX(i, base[i * 3] + Math.sin(z * 4.2 + t * q) * am * (0.25 + Math.abs(z - 0.1)));
    }
    p.needsUpdate = true;
  });

  // ---- small things that move: litter, the door of the lawn house, the bicycle bell needs none
  const db = new Build(),
    bw = h3.bw - 0.28,
    dh = 2.9,
    DK = '#3a271e';
  for (const o of [0.05, bw - 0.05]) db.box(DK, o, 0.04, 0, 0.09, dh, 0.07);
  for (const y of [0.04, 0.95, dh - 0.05]) db.box(DK, bw / 2, y, 0, bw, 0.09, 0.065);
  db.box('#5a3524', bw / 2, 0.1, 0, bw - 0.1, 0.86, 0.03);
  for (let i = 1; i < 7; i++) db.box('#4c2f22', (bw * i) / 7, 1.04, 0, 0.028, dh - 1.1, 0.03);
  for (let i = 1; i < 6; i++) db.box('#4c2f22', bw / 2, 1.04 + ((dh - 1.1) * i) / 6, 0, bw - 0.1, 0.028, 0.03);
  db.cyl('#b79a55', bw - 0.13, 1.05, 0.05, 0.035, 0.03, 0.035, 10);
  const door = db.mesh(skin),
    dp = loc(HS[3], -bw / 2, h3.zf);
  door.position.set(dp[0], 0, dp[1]);
  door.rotation.y = HS[3].r;
  ctx.scene.add(door);
  const da = loc(HS[3], -bw / 2, h3.zf),
    dc = loc(HS[3], bw / 2, h3.zf);
  ctx.hinge({
    mesh: door,
    axis: 'y',
    min: 0,
    max: 1.75,
    mass: 26,
    name: 'Lattice door',
    solid: ctx.wall(da[0], da[1], dc[0], dc[1], 0.1, 0, 3, true),
    on: {
      grab: () => ctx.hands.sound('creak', [da[0], 1, da[1]], 0.6, 0.7),
      open: (_v, _h, api) => {
        if (api?.flag && !api.flag('door')) {
          api.flag('door', 1);
          joy(api, 'door', { sanity: 4 });
          api.toast('It turns on two wooden pins. No hinge. It sounds like an old person standing up.', 3.6);
        }
      },
    },
  });
  let gustTo = 1,
    gustT = 20;
  ctx.update((dt) => {
    if ((gustT -= dt) < 0) {
      gustTo = gustTo > 1 ? 1 : 2.8;
      gustT = gustTo > 1 ? 5 : R(26, 60);
    }
    veg.uGust.value += (gustTo - veg.uGust.value) * Math.min(1, dt * 1.2);
  });

  // ---------------------------------------------------------------- things to do
  const S = G.spot,
    p3 = (p, y = 0) => [p[0], y, p[1]];
  const JO = {
    tenon: [
      'Mortise and tenon',
      'No nails, no glue. The tenon goes through and the wedge pulls it tight. You draw it exploded, three times, until it can come apart in your head.',
      'joint',
    ],
    bracket: [
      'Bracket under the beam',
      'A small arm that makes the span shorter and the corner stiffer. You draw the load as a red line. It goes where you hoped.',
      'bracket',
    ],
    roof: [
      'The curve of the roof',
      'Every purlin sits a bit lower than a straight line would want. Steep on top, flat at the eave: rain leaves fast and lands far.',
      'roof curve',
    ],
  };
  S({
    id: 'joinery',
    at: p3(loc(HS[0], -3.6, 0.1)),
    r: 2.3,
    text: 'Sketch the joinery',
    act: async (api) => {
      const a = await api.ask('Sketchbook', 'The frame is all in front of you, and nobody has hidden anything. What do you draw?', [
        ['The joint, exploded', 'tenon'],
        ['The bracket under the beam', 'bracket'],
        ['The curve of the roof', 'roof'],
        ['Take a photo and go', null],
      ]);
      if (!a) {
        api.sfx('snap');
        api.toast('Photo number 4,212. You will never open it again.');
        return;
      }
      for (let i = 0; i < 5; i++) {
        api.sfx('note');
        await wait(180);
      }
      await api.fade(() => api.pass(30));
      const [name, note, tag] = JO[a],
        n = keep(api, 'timber-' + a, name + ', timber house', note);
      await api.talk('Sketchbook', note);
      api.fx({ sanity: 6, energy: -2 });
      api.toast(`Precedent saved: ${tag}. ${n} in your sketchbook.`, 4);
    },
  });
  const col = pav.cols[1];
  S({
    id: 'handmeasure',
    at: p3(loc(HS[2], col[0], col[1] + 0.75), pav.h0),
    r: 1.7,
    text: 'Measure the column with your hand',
    act: async (api) => {
      api.sfx('tick');
      await wait(220);
      api.sfx('tick');
      await wait(220);
      api.sfx('tick');
      const a = await api.ask(
        'Your hand',
        'Your span is 20 cm, thumb to little finger. The square column takes one and a half spans on each side. So one side is about:',
        [
          ['20 cm', 20],
          ['30 cm', 30],
          ['45 cm', 45],
        ],
      );
      api.pass(5);
      if (a === 30) {
        api.flag('handspan', 20);
        keep(api, 'column', 'Pavilion column, 30 cm', 'Square, about 30 cm. Height a bit over 3 m, so 1 to 10.');
        api.sfx('good');
        api.fx({ sanity: 5 });
        await api.talk(
          'Your hand',
          'Thirty. The column is a bit over three metres high, so one to ten. That is why it looks slim and not thin.',
        );
        api.toast('You have a ruler that you cannot leave in studio.');
      } else {
        api.sfx('bad');
        api.toast('You check again. One span, and then half. Slowly. Thirty.');
      }
    },
  });
  S({
    id: 'plaque',
    at: [PLQ[0] + Math.sin(HS[1].r) * 0.8, 0, PLQ[1] + Math.cos(HS[1].r) * 0.8],
    r: 1.7,
    text: 'Read the plaque',
    act: async (api) => {
      await api.talk(
        'Plaque',
        'Four timber houses, some of them centuries old, taken down piece by piece somewhere else, shipped, and put up again on this campus.',
        'The frame carries the roof. The walls only keep out the weather. Take the walls away and the house still stands.',
      );
      const a = await api.ask('You think', 'So where does the load of the roof go?', [
        ['Into the white walls', 0],
        ['Purlin, beam, column, stone', 1],
      ]);
      api.pass(5);
      if (a) {
        api.sfx('good');
        api.fx({ sanity: 4 });
        keep(api, 'frame', 'Timber house, frame and infill', 'Load path: purlin, beam, column, stone base. Walls carry nothing.');
        api.toast('Exactly. You will say "load path" at the crit and mean it.');
      } else {
        api.sfx('bad');
        api.toast('Read line two again.');
      }
    },
  });
  S({
    id: 'stage',
    at: p3(loc(HS[2], 0, 0.3), pav.h0),
    r: 2,
    text: 'Stand on the stage',
    act: async (api) => {
      const a = await api.ask('The pavilion', 'Lawn in front, curved steps behind it. Sometimes there is a band here. Now there is you.', [
        ['Practise your crit, out loud', 1],
        ['Clap once', 2],
        ['Step down quietly', 0],
      ]);
      if (a === 1) {
        api.pass(15);
        api.sfx('good');
        api.flag('rehearsed', 1);
        api.fx({ sanity: 5, energy: -2 });
        api.toast('"So, um, basically." You start again without the um and the basically. Better.');
      }
      if (a === 2) {
        api.sfx('snap');
        await wait(260);
        api.sfx('snap');
        api.fx({ sanity: 2 });
        api.toast('The curved roof gives it back, a bit warmer. Timber ceiling, stone floor.');
      }
    },
  });
  S({
    id: 'bike',
    at: [RACK[0][0], 0, RACK[0][1] + 1.5],
    r: 2,
    text: 'Check on your bicycle',
    act: async (api) => {
      api.sfx('perfect');
      const n = (api.flag('bike') ?? 0) + 1;
      api.flag('bike', n);
      api.fx({ sanity: 2 });
      if (n === 1) {
        const a = await api.ask('Bicycle', 'Front tyre flat. There is a pump chained to the rack.', [
          ['Pump it', 1],
          ['Next week', 0],
        ]);
        if (a) {
          for (let i = 0; i < 6; i++) {
            api.sfx('plot');
            await wait(230);
          }
          api.pass(6);
          api.fx({ energy: -2, sanity: 5 });
          api.flag('tyre', 1);
          api.toast('Hard as a stone. Changi Village is now 20 minutes away, in theory.');
        }
      } else api.toast(api.flag('tyre') ? 'The bell works, the tyre holds. One day you will also ride it.' : 'Still flat. Still yours.');
    },
  });
  S({
    id: 'signpost',
    at: [POSTS[0][0], 0, POSTS[0][1] + 1],
    r: 1.7,
    text: 'Read the signpost',
    act: async (api) => {
      const a = await api.ask('Signpost', 'Five arrows, one of you.', [
        ['Building 1', 'Library on level 1, print room and Pi Lab on level 5.'],
        ['Building 2', 'Canteen on level 2, Studios 3 and 4 on level 5.'],
        ['Building 5', 'Fab Lab, levels 1 and 2. Past building 2, across the small road.'],
        ['Hostel', 'Covered walk behind building 3. You stay dry until block 59.'],
        ['MRT', 'West along the spine to the main road. Downtown Line.'],
      ]);
      api.sfx('tick');
      api.toast(a, 5);
    },
  });
  S({
    id: 'columns',
    at: [...((p) => [p[0], 0, p[1]])(w(478, 331))],
    r: 2,
    text: 'Pace out the covered walk',
    act: async (api) => {
      for (let i = 0; i < 6; i++) {
        api.sfx('drop');
        await wait(210);
      }
      const a = await api.ask('Your feet', 'Six normal steps from column to column. One step of yours is about 72 cm. So the bay is:', [
        ['A bit over 3 m', 3],
        ['A bit over 4 m', 4],
        ['Around 6 m', 6],
      ]);
      api.pass(4);
      if (a === 4) {
        api.flag('pace', 72);
        api.sfx('good');
        api.fx({ sanity: 4 });
        keep(
          api,
          'covered walk',
          'Covered walk, 4.35 m bays',
          'Two slim posts, one beam, a flat roof with a strip of glass so that it is not a tunnel.',
        );
        api.toast('4.3 metres. Now you can site-measure with nothing but shoes.');
      } else {
        api.sfx('bad');
        api.toast('Six times 0.72. You did A-level maths.');
      }
    },
  });

  // ---- things one handles
  const free = A.free,
    clear = (cx, cz, rad, m = 1.2) => {
      for (let i = 0; i < 12; i++)
        for (const k of [0.35, 0.7, 1]) if (!free(cx + Math.cos(i * 0.524) * rad * k, cz + Math.sin(i * 0.524) * rad * k, m)) return false;
      return !A.TREES.some((t) => Math.hypot(t[0] - cx, t[1] - cz) < rad + 0.8);
    },
    look = (list, f) => list.find(f) ?? list[0],
    ring = (c, r0, r1, n = 90) =>
      Array.from({ length: n }, (_, i) => {
        const a = i * 2.4,
          r = r0 + (r1 - r0) * Math.sqrt(i / n);
        return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
      });
  fishFood(ctx, { at: FEED, h: HS[1].r + Math.PI / 2, W, wet, feed, ripple });
  {
    const q = look(ring(home, 3.4, 11), ([x, z]) => wet(x, z, 1.9) && A.ringD(A.POND, x, z) > 1.7);
    turtles(ctx, { log: q, yaw: 0.7, W, wet, ripple, food: () => food });
  }
  {
    const h = HS[0],
      D = A.D0,
      far = (x, z, a) => {
        let k = 0;
        for (let d = 1; d < 26; d += 1) if (wet(x + Math.sin(a) * d, z + Math.cos(a) * d)) k++;
        return k;
      },
      C = [
        [-4.6, D[1] / 2 - 0.55, 0],
        [D[0] / 2 - 0.55, 5, Math.PI / 2],
        [-D[0] / 2 + 0.55, 3, -Math.PI / 2],
        [-D[0] / 2 + 0.55, -4, -Math.PI / 2],
        [3, -D[1] / 2 + 0.55, Math.PI],
        [-6, -D[1] / 2 + 0.55, Math.PI],
      ]
        .map(([x, z, a]) => {
          const p = loc(h, x, z);
          return [far(p[0], p[1], h.r + a), p, h.r + a];
        })
        .sort((a, b) => b[0] - a[0])[0];
    stones(ctx, { at: [C[1][0], 0, C[1][1], C[2]], wet, W, ripple });
  }
  joint(ctx, { at: [loc(HS[0], -2.75, -1.1)[0], 0.77, loc(HS[0], -2.75, -1.1)[1]], yaw: HS[0].r });
  for (const s of [-1, 1]) {
    const p = loc(HS[2], s * 4.1, pav.d / 2 + 4.45);
    stoneLion(ctx, { at: [p[0], 1.38, p[1]], h: HS[2].r });
  }
  {
    const seen = [],
      want = [[BENCH.tree.x, BENCH.tree.z], w(612, 372), w(566, 326), w(470, 505)].slice(0, ctx.low ? 3 : 4);
    for (const q of want) {
      const t = veg.list
        .filter((o) => o.kind === 'rain' && !seen.includes(o))
        .sort((a, b) => Math.hypot(a.x - q[0], a.z - q[1]) - Math.hypot(b.x - q[0], b.z - q[1]))[0];
      if (t) seen.push(t);
    }
    leaves(ctx, {
      heaps: seen.map((t, i) => {
        const p = ring([t.x, t.z], 1.7, 4.5, 40).find(([x, z]) => free(x, z, 0.9)) ?? [t.x + 2, t.z];
        return [p[0], p[1], i % 2 ? 1 : 1.35];
      }),
      gust: () => veg.uGust.value,
    });
  }
  const LW = [
    [560, 505],
    [520, 545],
    [600, 555],
    [640, 520],
    [500, 575],
    [545, 560],
    [625, 540],
  ].map((q) => w(...q));
  {
    let best = null;
    for (const c of LW.flatMap((q) => ring(q, 0, 9, 16)))
      for (let k = 0; k < 6 && !best; k++) {
        const a = k * 0.524,
          u = [Math.sin(a), Math.cos(a)];
        let ok = true;
        for (let d = -10; d <= 10 && ok; d += 1.6)
          if (
            !free(c[0] + u[0] * d, c[1] + u[1] * d, 1.3) ||
            A.TREES.some((t) => Math.hypot(t[0] - c[0] - u[0] * d, t[1] - c[1] - u[1] * d) < 1.6)
          )
            ok = false;
        if (ok)
          best = [
            [c[0] - u[0] * 8, c[1] - u[1] * 8],
            [c[0] + u[0] * 8, c[1] + u[1] * 8],
          ];
      }
    best ??= [LW[0], [LW[0][0] + 14, LW[0][1]]];
    frisbee(ctx, { from: best[0], to: best[1] });
    A.lawn = best;
  }
  {
    const c = look(
      [w(618, 398), w(560, 400), w(530, 420), w(640, 440), ...ring(w(590, 400), 0, 30, 60)],
      ([x, z]) => clear(x, z, 4.2, 0.6) && !(A.lawn && Math.hypot(x - A.lawn[0][0], z - A.lawn[0][1]) < 10),
    );
    sprinklers(ctx, {
      heads: [
        [c[0] - 1.6, c[1]],
        [c[0] + 2.2, c[1] + 0.8],
      ],
      box: [c[0] - 4.4, c[1] + 0.4, 0.3],
      folk: () => ctx.people.map((o) => o.body).filter((f) => f?.p),
    });
    A.spring = c;
  }
  rubbish(ctx, {
    bins: ctx.land.bins,
    spots: [
      [w(330, 470.2)[0], 0.0, w(330, 470.2)[1]],
      [w(520, 291)[0], 0, w(520, 291)[1]],
      [...((p) => [p[0], 0, p[1]])(loc(HS[1], 5.6, D1[1] / 2 - 0.9))],
      [w(128, 459)[0], 0, w(128, 459)[1]],
      [BENCH.host[0][0] + 1.4, 0, BENCH.host[0][1] + 0.3],
      [w(604, 291)[0], 0, w(604, 291)[1]],
      [w(484, 473)[0], 0, w(484, 473)[1]],
      [w(436, 473)[0], 0, w(436, 473)[1]],
      [w(545, 262)[0], 0, w(545, 262)[1]],
    ],
  });
  {
    const p = loc(HS[3], 3.3, HS[3].s[1] / 2 + 0.6);
    cats(ctx, { biscuits: [p[0] + 0.1, 0.47, p[1]] });
  }
  dogWalk(ctx, {
    path: [w(560, 252), w(597, 288), w(622, 297), w(597, 288)],
    look: { like: 88, sex: 'f', hair: 'bob', top: 'tee', topC: '#8d86a8', bottom: 'shorts', shoe: 'sneaker', bag: null },
    name: 'Sharon, block 53',
    dog: 'Biscuit',
    breed: 'corgi',
    legs: 0.13,
    prick: true,
    stub: true,
    hours: [6.6, 10.5],
    lines: [
      'Biscuit, no. Biscuit. BISCUIT.',
      'He likes architects. You all have crumbs.',
      'Faculty dog, technically. He has attended more reviews than you.',
    ],
  });
  dogWalk(ctx, {
    path: [w(470, 474), w(560, 479), w(640, 484), w(560, 479)],
    look: { like: 93, sex: 'm', age: 0.6, top: 'polo', topC: '#4f6b5c', bottom: 'shorts', shoe: 'sneaker', bag: null },
    name: 'Uncle Ravi',
    dog: 'Milo',
    breed: 'local',
    hours: [17, 21.5],
    lines: [
      'Milo is from Pulau Ubin. He walks me.',
      'You can touch. Back only, not the tail.',
      'Every evening same round. The dog has a schedule. I have none.',
    ],
  });
  // the lizard and the frogs want somebody who stands still
  let still = 0,
    calm = 0,
    croak = 0;
  ctx.update((dt, t, p) => {
    still = p.v < 0.2 ? still + dt : 0;
    const api = globalThis.__leme?.api;
    if (!api) return;
    if (!L.go && Math.hypot(p.x - L.x, p.z - L.z) < 4.6 && still > 5 && api.flag('lizDay') !== api.S.week * 10 + api.S.day) {
      api.flag('lizDay', api.S.week * 10 + api.S.day);
      api.flag('lizard', 1);
      joy(api, 'lizard', { sanity: 8 });
      api.toast('It looks at you with one eye, decides you are furniture, and goes back to sleep.', 4);
    }
    const h = (ctx.hour ?? 10) % 24,
      q = loc(HS[0], 3.2, A.D0[1] / 2 - 1.3),
      d = Math.hypot(p.x - q[0], p.z - q[1]);
    if ((h > 19 || h < 6) && d < 24) {
      calm = p.v > 1.5 ? 0 : calm + dt;
      if (calm > 3 && (croak -= dt) < 0) {
        croak = R(0.25, 0.9);
        const a = R(0, 6.28),
          r = R(5, 12),
          x = q[0] + Math.cos(a) * r,
          z = q[1] + Math.sin(a) * r;
        ctx.hands?.sound?.('creak', [x, 0, z], 0.55, R(0.8, 1.5));
        if (wet(x, z)) ripple(x, z, 0.3);
        if (calm > 14 && api.flag('frogDay') !== api.S.week * 10 + api.S.day) {
          api.flag('frogDay', api.S.week * 10 + api.S.day);
          joy(api, 'frogs', { sanity: 10 });
          api.toast('One starts, then all of them. You are allowed to stay because you do not move.', 4);
        }
      }
    }
  });

  // ---------------------------------------------------------------- people
  const P = G.person,
    seat = (b, o, f = 0) => {
      const [[x, z], r] = b;
      return [x + Math.cos(r) * o + Math.sin(r) * f, 0, z - Math.sin(r) * o + Math.cos(r) * f];
    };
  P({
    at: p3(w(296, 472.3)),
    look: 'uncle',
    pose: 'walk',
    speed: 0.55,
    path: [w(296, 472.2), w(356, 471.6), w(368, 477), w(356, 471.6)],
    name: 'Mr Rahim, gardener',
    hours: [7, 12],
    lines: [
      'Morning. Mind the hose.',
      'These ones like the wind between the two buildings. The ferns do not. So the ferns are at the back.',
    ],
    talk: async (api) => {
      const n = (api.flag('rahim') ?? 0) + 1;
      api.flag('rahim', n);
      const a = await api.ask(
        'Mr Rahim, gardener',
        n === 1 ? 'You all always walk past very fast. You want to ask something?' : 'You again. Good. What is it?',
        [
          ['Which tree is this?', 1],
          ['What should I plant in my model?', 2],
          ['Can I water something?', 3],
        ],
      );
      if (a === 1) {
        api.fx({ sanity: 3 });
        await api.talk(
          'Mr Rahim, gardener',
          'See how the branches come out in flat layers? Like floors. You are architecture, you should like this one.',
        );
      }
      if (a === 2) {
        api.flag('plantTip', 1);
        api.fx({ sanity: 3 });
        await api.talk(
          'Mr Rahim, gardener',
          'Not one lollipop every five metres. Three together, then nothing, then one. And give them soil, 1.5 metres. Last year one student gave my tree 30 centimetres.',
        );
      }
      if (a === 3) {
        api.sfx('burn');
        api.pass(10);
        api.fx({ sanity: 7, energy: -2 });
        await api.talk('Mr Rahim, gardener', 'At the root, not the leaf. Slowly. There. Now you have done one real thing today.');
      }
    },
  });
  P({
    at: p3(loc(HS[0], 2.6, 0.7)),
    h: HS[0].r - 2.4,
    look: 'uncle',
    pose: 'stand',
    name: 'Mr Goh, visitor',
    hours: [9, 18],
    lines: [
      'Look up. Everybody looks at the door. Look up.',
      'My grandfather had a house with a beam like this. Lower. Everybody hit their head.',
    ],
    talk: async (api) => {
      const q = [
          ['How do you know so much?', 1],
          ['Is there really no nail?', 2],
          ['What should I look at?', 3],
        ],
        a = await api.ask(
          'Mr Goh, visitor',
          'I come on Tuesdays. And also the other days. You are a student? Architecture? Then sit down, this one is yours.',
          q,
        );
      if (a === 1)
        await api.talk(
          'Mr Goh, visitor',
          'I was a carpenter, 40 years. Formwork, mostly. You build it with great care, then they pour the concrete and throw it away.',
          'So I come here and look at some that were allowed to stay.',
        );
      if (a === 2)
        await api.talk(
          'Mr Goh, visitor',
          'In the main frame, none that I can find. The joint must be able to move a bit. When the ground shakes the whole house says "excuse me" and stays.',
        );
      if (a === 3) {
        keep(
          api,
          'purlins',
          'The step of the purlins',
          'Mr Goh: look at the distance between the round beams under the roof. It is never the same twice.',
        );
        await api.talk(
          'Mr Goh, visitor',
          'The round beams under the roof. Look how each one drops less than the one above. That is the curve. Not a drawing, only steps.',
        );
        api.toast('Written down as a precedent.');
      }
      api.pass(6);
      api.fx({ sanity: 4 });
    },
  });
  const bp = PLAN.centre([w(527.5, 152.5), w(533, 163.5), loc(HS[1], D1[0] / 2, D1[1] / 2)]);
  P({
    at: [bp[0] - 0.6, 0, bp[1]],
    h: -1.2,
    look: 4,
    name: 'Shanti, birdwatcher',
    hours: [7, 11],
    lines: ['Shh. On the reed. No, the other reed.', 'White-throated kingfisher at 7.40. Then somebody rode past with a speaker.'],
    talk: async (api) => {
      const a = await api.ask(
        'Shanti, birdwatcher',
        'I only have an hour before work. Want to look? Left of the second lotus, blue back.',
        [
          ['Look through the binoculars', 1],
          ['Ask what else lives here', 2],
        ],
      );
      api.sfx('tick');
      if (a === 1) {
        api.pass(5);
        api.fx({ sanity: 9 });
        api.flag('kingfisher', 1);
        await api.talk(
          'Shanti, birdwatcher',
          'See it? Blue like that does not exist in a paint chart. It is structure, not pigment. That one you can use in a crit.',
        );
      } else
        await api.talk(
          'Shanti, birdwatcher',
          'Herons, waterhens, the big monitor on the east bank. If you hear many birds scolding together, look there first. They always tell on him.',
        );
    },
  });
  P({
    at: seat(BENCH.pondA, -0.42),
    h: BENCH.pondA[1],
    look: 12,
    pose: 'sit',
    seat: 0.46,
    name: 'Wei Ling',
    hours: [17, 23],
    lines: ['He said he brought dinner. It is one curry puff.', 'If we both finish by Friday, we go eat something with a table.'],
  });
  P({
    at: seat(BENCH.pondA, 0.42),
    h: BENCH.pondA[1],
    look: 7,
    pose: 'sit',
    seat: 0.46,
    name: 'Haziq',
    hours: [17, 23],
    lines: [
      'It is a very good curry puff.',
      'I am computer science, she is architecture. We see each other at 9 pm or at breakfast.',
      'She pointed at the roof and said "purlin". I think it was romantic.',
    ],
  });
  P({
    at: seat(BENCH.pav, 0.3),
    h: BENCH.pav[1] + 1.9,
    look: 6,
    pose: 'sit',
    seat: 0.46,
    name: 'Jia En, sketching',
    hours: [10, 18],
    lines: ['The corner of that roof goes up AND out. My perspective does not agree.', 'Third page. The first two are now "process".'],
    talk: async (api) => {
      const a = await api.ask('Jia En, sketching', 'Honest answer: does my roof look like a roof or like a bat?', [
        ['Like a roof', 1],
        ['Bat', 2],
        ['Draw the shadow, not the edge', 3],
      ]);
      api.pass(5);
      if (a === 3) {
        api.fx({ sanity: 6 });
        keep(api, 'corner', 'Pavilion roof corner', 'Goes up and out at once. The dark under the eave draws it for you.');
        await api.talk('Jia En, sketching', 'Wait. Wait wait wait. Yes. The dark part is the roof. Why did nobody say this in Term 3?');
      } else {
        api.fx({ sanity: 3 });
        await api.talk(
          'Jia En, sketching',
          a === 1 ? 'You are kind and you are lying. Kopi after this?' : 'Thank you. Finally. A bat with good proportions, but a bat.',
        );
      }
    },
  });
  P({
    at: p3(w(100, 459)),
    look: 9,
    pose: 'walk',
    speed: 3.1,
    path: [w(100, 457), w(250, 463), w(362, 466), w(250, 464)],
    name: 'Darren, running',
    hours: [17, 20],
    lines: ["Can't. Stop. Twelve. Minutes.", 'Spine and back is 330 metres. I measured. Six more.'],
  });
  P({
    at: [POSTS[0][0] - 1.1, 0, POSTS[0][1] + 0.9],
    h: 0.5 + Math.PI,
    look: 15,
    name: "Somebody's father",
    hours: [9, 17],
    lines: ['The map says I am inside building 1. I am not inside building 1.'],
    talk: async (api) => {
      const a = await api.ask(
        "Somebody's father",
        'Sorry, I am meeting my son at the Fab Lab. He said "opposite the canteen". The canteen is upstairs?',
        [
          ['Building 5, past building 2, across the small road', 1],
          ['Building 1, level 5', 2],
          ["I also don't know", 3],
        ],
      );
      api.pass(3);
      if (a === 1) {
        api.sfx('good');
        api.fx({ sanity: 6 });
        await api.talk("Somebody's father", 'Ah, that one! Thank you. He told me not to touch anything there. Must be nice inside.');
      } else if (a === 2) {
        api.fx({ sanity: -3 });
        await api.talk("Somebody's father", 'Level 5, okay. I hope there is a lift.');
        api.toast('That is the print room. You know it is the print room.');
      } else await api.talk("Somebody's father", 'Then we are both here for some time.');
    },
  });
  P({
    at: p3(loc(HS[2], -3.4, 9.6)),
    h: HS[2].r + Math.PI,
    look: 11,
    pose: 'sit',
    seat: 0.12,
    name: 'Marcus, guitar',
    hours: [19, 24],
    lines: [
      'We open for the open-mic. Four people are coming. Three are in the band.',
      'The pavilion has better sound than the auditorium. Cheaper also.',
      'Stay for one song lah, your model will not run away.',
    ],
  });
  const cp = w(556, 290);
  P({
    at: p3(cp),
    look: 'auntie',
    pose: 'walk',
    speed: 0.7,
    path: [w(556, 257), w(596, 291), w(620, 297), w(596, 291)],
    name: 'Mdm Salmah, cleaner',
    hours: [7, 16],
    lines: [
      "Leaves I don't mind. Leaves have a reason. Cups, no reason.",
      'Block 59, somebody throws away one good chair every term. Tell your friends to look on Mondays.',
      'You sleep already or not? Your eyes like that.',
    ],
  });
  ctx.cats = [p3(loc(HS[3], -2.6, HS[3].s[1] / 2 + 0.4)), [w(344, 471.4)[0], 0, w(344, 471.4)[1] - 0.6], p3(w(607, 286))];
}
