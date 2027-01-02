// The train: tap in at Upper Changi, stand or sit, look out of the window, hold on when it brakes, get off somewhere. Also what waits at the stops: the church, and Simei once it is unlocked.
import { show } from './feat_scene.js';
export const part = { kind: 'feature', order: 90 };
const FARE = 1.9;
export default function (G) {
  const { env, F } = G,
    { ctx, ui, P } = env,
    { T } = env,
    pick = (a) => a[Math.floor(Math.random() * a.length)],
    cl = G.R.cl,
    rec = () => (F().town ??= { church: -99, sit: -1, simei: 0, rides: 0 });
  const holy = () => (F().holy ??= { v: 20, log: [] });
  /** Holiness: 0 to 100. Goes up by helping and by going to church, down by pushing people around. It makes the days a little lighter. */
  const bless = (n, why) => {
    const h = holy(),
      was = h.v;
    h.v = cl(h.v + n, 0, 100);
    if (why && Math.abs(n) >= 1) {
      h.log.unshift({ t: why, n: Math.round(n), d: G.stamp() });
      h.log.length = Math.min(h.log.length, 20);
    }
    if (was < 60 && h.v >= 60) G.tell('People trust you with their laptops now. Holiness 60.', { s: 4, icon: 'heart' });
    return h.v;
  };
  G.bless = bless;
  {
    const o = ctx.outfit,
      d = o?.drain;
    if (o) o.drain = () => (d?.() ?? 1) * (1.04 - holy().v * 0.002);
  }

  // ---------------------------------------------------------------- in the train
  const STOPS = {
    dhs: ['Upper Changi', 'Tampines East', 'Bedok North', 'MacPherson', 'Mountbatten'],
    church: ['Upper Changi', 'Tampines East', 'Tampines'],
    simei: ['Upper Changi', 'Expo', 'Tanah Merah', 'Simei'],
    ubi: ['Upper Changi', 'Tampines', 'Bedok North', 'Kaki Bukit', 'Ubi'],
    loop: ['Upper Changi', 'Tampines East', 'Bedok North', 'Upper Changi'],
    home: ['Upper Changi', 'Somewhere', 'Almost', 'Home'] /* no real station: the game is public */,
  };
  const EVENT = [
    {
      t: 'An auntie with three bags gets in. You have the last seat.',
      a: [
        ['Auntie, sit here', 1],
        ['Close your eyes very hard', 0],
      ],
      r: ['She calls you "boy" and gives you an orange.', 'You can feel her looking at you through your eyelids.'],
      fx: [{ sanity: 4, energy: 2 }, { sanity: -3 }],
      holy: [4, -3],
    },
    {
      t: 'A small child stares at your model box.',
      a: [
        ['Show the inside', 1],
        ['Hold it tighter', 0],
      ],
      r: ['"Who lives there?" Best crit question of the week.', 'The child decides that there is a cake in it.'],
      fx: [{ sanity: 5 }, { sanity: 1 }],
      holy: [2, 0],
    },
    {
      t: 'Somebody left an umbrella on the seat. The doors are closing.',
      a: [
        ['Run after them', 1],
        ['It is a nice umbrella', 0],
      ],
      r: [
        'You make it back in with two centimetres to spare. They wave from the platform.',
        "It has a name on it. In a child's handwriting. You leave it.",
      ],
      fx: [{ sanity: 5, energy: -3 }, { sanity: -1 }],
      holy: [4, 0],
    },
    {
      t: 'The man beside you sleeps on your shoulder.',
      a: [
        ['Let him', 1],
        ['Move one seat', 0],
      ],
      r: ['He wakes up, says sorry twice, and gets off one stop too late.', 'He falls over slowly, like a tower in a studio review.'],
      fx: [{ sanity: 2 }, { sanity: 1 }],
      holy: [3, -1],
    },
  ];
  async function trip(to, { back = false } = {}) {
    const L = back ? [...STOPS[to]].reverse() : STOPS[to],
      open = to === 'simei',
      night = G.hour() > 19 || G.hour() < 6.5;
    let v = 0,
      goal = 1,
      x = 0,
      near = 0,
      jolt = 0,
      straps = [],
      out = null,
      lights = [],
      plat = null,
      sway = 0,
      at = 0,
      line = null,
      me = null,
      step = 0;
    const paint = () => {
      const g = line.getContext('2d');
      g.fillStyle = '#10141a';
      g.fillRect(0, 0, 1024, 96);
      g.strokeStyle = '#2f7de0';
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(90, 34);
      g.lineTo(934, 34);
      g.stroke();
      g.font = '700 25px Archivo, Inter, Arial';
      g.textAlign = 'center';
      L.forEach((n, i) => {
        const q = 90 + (844 * i) / (L.length - 1);
        g.fillStyle = i < at ? '#5b6672' : i === at ? '#ffb13b' : '#eef3f7';
        g.beginPath();
        g.arc(q, 34, i === at ? 17 : 12, 0, 7);
        g.fill();
        g.fillText(n, Math.min(900, Math.max(118, q)), 82);
      });
      step++;
    };
    return show(env, {
      title: back ? 'Train home' : to === 'home' ? 'Train home' : `Train to ${L.at(-1)}`,
      bg: open ? (night ? '#141b2b' : '#a9cbdc') : '#0a0c10',
      from: [1.9, 1.55, 1.24],
      to: [1.15, 1.5, 1.22],
      aim: [-0.35, 1.12, -1.3],
      fov: 56,
      wide: 0.6,
      far: 160,
      build(q) {
        const b = q.b;
        b.box('#dfe4e7', -7, 0, 0, 0.1, 2.5, 3)
          .box('#8b969c', -6.93, 0, 0, 0.04, 2.05, 0.95)
          .box('#1c2228', -6.9, 1.1, 0, 0.02, 0.8, 0.55)
          .box('#dfe4e7', 7, 0, 0, 0.1, 2.5, 3)
          .box('#e6eaec', 0, 0, 1.5, 14, 2.5, 0.1)
          .box('#6f7a80', 0, -0.06, 0, 14, 0.06, 3.1)
          .box('#e6eaec', 0, 0, -1.46, 14, 0.92, 0.1)
          .box('#e6eaec', 0, 1.92, -1.46, 14, 0.5, 0.1)
          .box('#f2f4f5', 0, 2.42, 0, 14, 0.06, 3)
          .box('#cfd6da', 0, 2.36, -0.3, 14, 0.06, 0.12);
        for (let i = -4; i <= 4; i++)
          b.box('#e6eaec', i * 1.62, 0.9, -1.46, 0.2, 1.04, 0.1).box('#aab4ba', i * 1.62, 0.92, -1.41, 0.24, 1.0, 0.015);
        for (let i = -7; i < 7; i++) {
          const c = i === -2 || i === -1 ? '#c8433a' : '#2b7fb8',
            X = i * 0.52 + 0.26;
          b.rbox(c, X, 0.4, -1.08, 0.49, 0.07, 0.5, 0.025).rbox(c, X, 0.5, -1.36, 0.49, 0.46, 0.06, 0.025);
        }
        b.box('#9aa4aa', 0, 0.1, -1.12, 7.4, 0.3, 0.36);
        for (const X of [-3.9, -1.3, 1.3, 3.9]) b.cyl('#d5dadd', X, 0, -0.62, 0.017, 2.4, 0.017, 20);
        b.box('#d5dadd', 0, 2.1, -0.62, 14, 0.032, 0.032);
        for (let i = -9; i < 10; i++) {
          const s = new q.b.constructor();
          s.box('#3b4248', 0, -0.2, 0, 0.025, 0.2, 0.006).torus?.('#e9ecee', 0, -0.27, 0, 0.065, 0.011);
          if (!s.torus)
            s.box('#e9ecee', 0, -0.33, 0, 0.13, 0.02, 0.02)
              .box('#e9ecee', 0, -0.21, 0, 0.13, 0.02, 0.02)
              .box('#e9ecee', -0.06, -0.33, 0, 0.015, 0.13, 0.02)
              .box('#e9ecee', 0.06, -0.33, 0, 0.015, 0.13, 0.02);
          const m = s.mesh(q.M);
          m.position.set(i * 0.42 + 0.2, 2.1, -0.62);
          q.sc.add(m);
          straps.push(m);
        }
        line = document.createElement('canvas');
        line.width = 1024;
        line.height = 96;
        q.tex = new T.CanvasTexture(line);
        q.tex.colorSpace = T.SRGBColorSpace;
        const lm = new T.Mesh(new T.PlaneGeometry(3.3, 0.31), new T.MeshBasicMaterial({ map: q.tex }));
        lm.position.set(-0.35, 2.14, -1.39);
        q.sc.add(lm);
        paint();
        out = new T.Group();
        q.sc.add(out);
        const Bd = q.b.constructor,
          far = new Bd(),
          tun = new Bd();
        if (open) {
          const c = ['#e9dfcd', '#d8c3a5', '#c9d4d6', '#e6cfc0', '#d5d9c8'];
          for (let i = 0; i < 26; i++) {
            const X = -130 + i * 10.4,
              h = 16 + ((i * 7) % 5) * 5,
              z = -24 - ((i * 13) % 4) * 7,
              k = c[i % 5];
            far.box(k, X, -9, z, 7.4, h, 6);
            for (let y = 0; y < h - 3; y += 2.7)
              far
                .box(night && (i + y) % 3 < 1.2 ? '#ffdf9a' : '#6f7f8a', X, -7.6 + y, z + 3.03, 6.4, 1.1, 0.06)
                .box('#ffffff', X, -8.4 + y, z + 3.06, 7.4, 0.25, 0.1);
            far.box(['#c8433a', '#2b7fb8', '#d99a2e', '#3f8a5b'][i % 4], X + 3.72, -9, z, 0.1, h, 6.05);
          }
          for (let i = 0; i < 40; i++) far.ball('#5f8a4a', -130 + i * 6.6, -6.5, -13 - (i % 3) * 2, [2, 1.7, 2], 12);
          far.box('#8d9a6a', 0, -9.4, -30, 300, 0.4, 60);
        }
        const fm = far.vn ? far.mesh(q.M, false) : null;
        if (fm) out.add(fm);
        for (let i = 0; i < 12; i++) {
          const m = new T.Mesh(
            new T.PlaneGeometry(open ? 0.25 : 1.1, open ? 5 : 0.09),
            new T.MeshBasicMaterial({ color: open ? '#6b7378' : '#fff3cf' }),
          );
          m.position.set(-24 + i * 4, open ? 1 : 1.75, open ? -3.4 : -2.3);
          q.sc.add(m);
          lights.push(m);
        }
        void tun;
        plat = new T.Group();
        const pb = new Bd();
        pb.box('#b9b3a6', 0, -0.1, -3.4, 16, 0.1, 3.6)
          .box('#efeae0', 0, 0, -5.2, 16, 3, 0.15)
          .box('#ffd23c', 0, 0.001, -1.75, 16, 0.006, 0.12)
          .box('#f8f4ea', 0, 2.5, -3.4, 16, 0.08, 3.6);
        for (const X of [-5, 0, 5]) pb.cyl('#d8d4c8', X, 0, -3.6, 0.24, 2.6, 0.24, 28);
        plat.add(pb.mesh(q.M, false));
        const sg = document.createElement('canvas');
        sg.width = 512;
        sg.height = 80;
        q.sign = (n) => {
          const g = sg.getContext('2d');
          g.fillStyle = '#1d2329';
          g.fillRect(0, 0, 512, 80);
          g.fillStyle = '#fff';
          g.font = '700 42px Archivo, Inter, Arial';
          g.textAlign = 'center';
          g.fillText(n, 256, 55);
          st.needsUpdate = true;
        };
        const st = new T.CanvasTexture(sg);
        st.colorSpace = T.SRGBColorSpace;
        for (const X of [-3.2, 0.2, 3.6]) {
          const m = new T.Mesh(new T.PlaneGeometry(1.9, 0.3), new T.MeshBasicMaterial({ map: st }));
          m.position.set(X, 1.72, -5.1);
          plat.add(m);
        }
        q.sc.add(plat);
        q.sign(L[0]);
        q.sky(open && !night ? '#eaf4fa' : '#dfe8ee', '#77706a', open && !night ? 1.5 : 1.15);
        q.key('#ffffff', 1.5, 0.6, 5, 2.4, 4);
        const seats = [
          [-3.38, 41],
          [-2.34, 'auntie2'],
          [-1.3, 26],
          [1.3, 'uncle3'],
        ];
        for (const [X, w] of seats) q.add(env.person(w), X, -0.36, -1.1, 0, w === 26 ? 'phone' : 'sit', true);
        me = q.add(q.me(), 0.02, 0, -0.72, 0.35, 'stand');
        q.add(env.person(33), -2.0, 0, 0.35, 2.6, 'phone');
      },
      tick(dt, t, q) {
        const acc = goal * 17;
        v += cl(acc - v, -5.5 * dt, 3.2 * dt);
        x += v * dt;
        const br = (acc - v) / 17;
        sway += (-br * 0.35 + Math.sin(t * 2.1) * 0.03 * (v / 17) - sway) * Math.min(1, dt * 5);
        straps.forEach((m, i) => {
          m.rotation.z = sway + Math.sin(t * 3 + i) * 0.02 * (v / 17);
        });
        for (const [i, m] of lights.entries()) {
          m.position.x = -24 + ((((i * 4 - x) % 48) + 48) % 48);
        }
        if (out.children[0]) out.children[0].position.x = -((x * 0.55) % 30);
        plat.position.x = near - x;
        plat.visible = Math.abs(plat.position.x) < 26;
        if (me) {
          me.g.rotation.z = sway * 0.5 + jolt;
          jolt *= Math.exp(-3 * dt);
        }
        q.cam.position.y += Math.sin(t * 11) * 0.0025 * (v / 17);
        q.tex.needsUpdate = true;
      },
      async play(q) {
        const n = L.length,
          ev = pick(EVENT),
          evAt = 1 + Math.floor(Math.random() * Math.max(1, n - 2));
        env.sfx('ok');
        q.progress(0, L[0]);
        v = 0;
        goal = 0;
        if (
          (await q.say(
            pick(['Doors closing. Please mind the platform gap.', 'You get in. The air is 19 degrees, as always.']),
            [
              ['Hold the pole', 1],
              ['Sleep until the last stop', 2],
            ],
            open ? 'East-West line, above the ground' : 'Downtown line, under the ground',
          )) !== 1 ||
          q.left()
        )
          return true;
        goal = 1;
        for (let i = 1; i < n; i++) {
          q.text(`Next: ${L[i]}`);
          await q.wait(3.4);
          if (q.left()) return true;
          if (i === evAt && n > 2) {
            const a = await q.say(
              ev.t,
              ev.a.map(([s, r]) => [s, r]),
            );
            if (a === undefined || a === null) return true;
            const k = a ? 0 : 1;
            G.pay(ev.fx[k]);
            if (ev.holy[k]) bless(ev.holy[k], a ? 'Kind on the train' : 'Looked away on the train');
            await q.say(ev.r[k], [['Go on', 1]]);
            if (q.left()) return true;
          } else await q.wait(1.2);
          near = x + 28;
          goal = 0;
          let held = false;
          let over = false;
          const hold = q.say(`${L[i]}. It brakes!`, [['Hold on!', 1]]).then((v) => {
            held = true;
            if (v && !over)
              q.text(
                pick([
                  'You hold on. An uncle nods at your stance.',
                  'One hand on the pole, feet apart. Like a local.',
                  'You hold on. Your tote bag does not.',
                ]),
              );
          });
          await q.wait(1.5);
          over = true;
          if (!held) {
            jolt = 0.55;
            env.sfx('drop');
            if (me) me.pose = 'startled';
            q.text(pick(['You hug a stranger. He lets you.', 'You run three steps to the front. The train had other plans.']));
            await q.wait(1.6);
            if (me) me.pose = 'stand';
          }
          void hold;
          if (q.left()) return true;
          at = i;
          q.sign(L[i]);
          paint();
          q.progress(i / (n - 1), L[i]);
          env.sfx('good');
          await q.wait(1);
          if (i < n - 1) {
            goal = 1;
            near = -1e4;
          }
        }
        await q.say(back ? 'Upper Changi. Your feet know the way.' : `${L.at(-1)}. The doors open.`, [['Get off', 1]]);
        return true;
      },
    });
  }

  // ---------------------------------------------------------------- church
  const glassArt = () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const g = c.getContext('2d'),
      C = ['#d9482f', '#e9a53a', '#2f6fb3', '#3f9a68', '#7a4fa0', '#f1d57a', '#54a8c7'];
    g.fillStyle = '#17181c';
    g.fillRect(0, 0, 256, 512);
    for (let y = 0; y < 13; y++)
      for (let x = 0; x < 7; x++) {
        const o = (y % 2) * 18;
        g.fillStyle = C[(x * 3 + y * 5 + ((x * y) % 3)) % 7];
        g.beginPath();
        g.moveTo(x * 38 - 18 + o + 19, y * 40 + 2);
        g.lineTo(x * 38 + 17 + o, y * 40 + 20);
        g.lineTo(x * 38 - 18 + o + 19, y * 40 + 38);
        g.lineTo(x * 38 - 16 + o, y * 40 + 20);
        g.fill();
      }
    g.fillStyle = '#fff4cf';
    g.beginPath();
    g.arc(128, 150, 44, 0, 7);
    g.fill();
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  const full = () => env.S.day === 2 && env.S.week - Math.floor(rec().church / 10) >= 2 && G.hour() >= 17.5 && G.hour() < 21;
  async function church() {
    const big = full(),
      r = rec();
    let lit = null,
      glow = [],
      who = [];
    const ok = await show(env, {
      title: big ? 'Wednesday evening service' : 'The church, open and empty',
      bg: '#211a16',
      from: [1.6, 1.9, 5.4],
      to: [0.9, 1.65, 4.2],
      aim: [0, 1.75, -4],
      fov: 46,
      wide: 0.5,
      build(q) {
        const b = q.b;
        b.surface('terrazzo')
          .box('#b8a78e', 0, -0.1, -1, 13, 0.1, 18)
          .surface('carpet')
          .box('#7c2f2c', 0, 0.002, -1, 1.25, 0.012, 14)
          .surface('plaster')
          .box('#f0e7d6', 0, 0, -7, 13, 8, 0.2)
          .box('#ece2cf', -5.6, 0, -1, 0.2, 7, 18)
          .box('#ece2cf', 5.6, 0, -1, 0.2, 7, 18)
          .surface('auto')
          .box('#8a6242', 0, 0, -5.6, 7, 0.3, 2.6)
          .box('#9a7050', 0, 0.3, -5.5, 2.1, 0.95, 0.75)
          .box('#fbf8f0', 0, 1.25, -5.5, 2.3, 0.03, 0.85)
          .box('#fbf8f0', 0, 0.72, -5.1, 2.0, 0.54, 0.02)
          .box('#6b472e', 0, 2.5, -6.85, 0.16, 2.3, 0.1)
          .box('#6b472e', 0, 3.85, -6.85, 1.3, 0.16, 0.1)
          .box('#8a6242', 2.4, 0.3, -4.9, 0.55, 1.1, 0.42)
          .box('#8a6242', 2.4, 1.4, -4.88, 0.68, 0.04, 0.5);
        for (let z = -2.6; z < 4.2; z += 1.15)
          for (const s of [-1, 1])
            b.rbox('#8f6644', s * 2.5, 0.41, z, 3.4, 0.05, 0.42, 0.012)
              .rbox('#8f6644', s * 2.5, 0.5, z + 0.24, 3.4, 0.48, 0.045, 0.012)
              .box('#7a5438', s * 0.86, 0, z + 0.02, 0.06, 0.95, 0.5)
              .box('#7a5438', s * 4.14, 0, z + 0.02, 0.06, 0.95, 0.5);
        for (let z = -6; z < 6; z += 2.6) b.box('#7a5438', 0, 6.6, z, 11.4, 0.25, 0.22);
        const tx = glassArt(),
          gm = new T.MeshBasicMaterial({ map: tx });
        for (const [X, w, h] of [
          [-3.2, 1.2, 3.4],
          [3.2, 1.2, 3.4],
        ]) {
          const m = new T.Mesh(new T.PlaneGeometry(w, h), gm);
          m.position.set(X, 3.5, -6.88);
          q.sc.add(m);
          b.box('#d8cbb2', X, 1.7, -6.9, w + 0.2, 0.1, 0.12);
        }
        for (const z of [-4, -1.2, 1.6])
          for (const s of [-1, 1]) {
            const m = new T.Mesh(new T.PlaneGeometry(1, 2.8), gm);
            m.position.set(s * 5.48, 3.3, z);
            m.rotation.y = (-s * Math.PI) / 2;
            q.sc.add(m);
          }
        b.box('#5b4030', -2.5, 0.3, -4.9, 1.1, 0.8, 0.4);
        for (let i = 0; i < 9; i++) {
          const X = -2.94 + i * 0.11,
            Z = -4.98 + (i % 2) * 0.13;
          b.cyl('#f7f1e0', X, 1.1, Z, 0.017, 0.1 + (i % 3) * 0.03, 0.017, 14);
          const f = new T.Mesh(new T.SphereGeometry(0.016, 10, 8), new T.MeshBasicMaterial({ color: '#ffc765' }));
          f.scale.y = 1.9;
          f.position.set(X, 1.235 + (i % 3) * 0.03, Z);
          f.visible = i < 5;
          q.sc.add(f);
          glow.push(f);
        }
        q.sky('#ffe6c4', '#5b4636', 1.0);
        q.key('#ffd9a0', 2.2, 3, 6, 3, 7);
        const seat = (w, X, z) => q.add(env.person(w), X, -0.37, z, Math.PI, 'sit', true);
        if (big) {
          [
            [44, -1.4, -1.45],
            ['auntie', -2.1, -1.45],
            [12, 1.5, -1.45],
            ['uncle', 2.4, -1.45],
            [51, -2.8, -0.3],
            [23, 1.9, -0.3],
            [61, 2.9, -2.6],
            ['auntie6', -1.6, -2.6],
          ]
            .slice(0, ctx.low ? 5 : 8)
            .forEach((a) => who.push(seat(...a)));
          q.add(
            env.person({ like: 'prof', hair: 'short', hairC: '#6d6a68', top: 'long', topC: '#2a2c33', glasses: 'round' }),
            2.4,
            0.3,
            -5.5,
            0,
            'talk',
          );
        } else who.push(seat('auntie6', 2.2, -1.45));
        q.me0 = seat2(q);
        function seat2(q2) {
          return q2.add(q2.me(), -1.35, -0.37, 0.85, Math.PI, 'sit', true);
        }
      },
      tick(dt, t) {
        glow.forEach((f, i) => {
          f.scale.x = f.scale.z = 1 + Math.sin(t * 9 + i * 2) * 0.12;
        });
        void lit;
      },
      async play(q) {
        env.sfx('ok');
        if (big) {
          q.progress(0.1, 'The doors close softly');
          if (
            !(await q.say('You sit down in the third row. Somebody hands you a sheet with the songs, already open at the right page.', [
              ['Thank you', 1],
            ]))
          )
            return true;
          q.progress(0.35, 'The first song');
          for (const p of who) p.pose = 'sit';
          const s = await q.say('Everybody sings. You know the tune from somewhere.', [
            ['Sing out loud', 1],
            ['Hum along', 2],
            ['Just listen', 3],
          ]);
          if (!s) return true;
          const A = env.sound();
          if (A.ac && !env.S.mute)
            [392, 440, 494, 523, 494, 440, 392].forEach((f, i) => {
              A.tone(f, A.ac.currentTime + i * 0.42, 0.6, 0.07, 'triangle');
              A.tone(f / 2, A.ac.currentTime + i * 0.42, 0.6, 0.05, 'sine');
            });
          await q.say(
            [
              '',
              'The auntie in front turns round and nods. High praise.',
              'Your phone buzzes twice. You do not look. It gets easy after a minute.',
              'It is the first hour this week in which nobody wants a drawing from you.',
            ][s],
            [['Go on', 1]],
          );
          if (q.left()) return true;
          q.progress(0.65, 'A few words');
          if (
            !(await q.say('The talk is about a builder who starts again after the rain. You write one line down. Not for the crit.', [
              ['Stay a moment', 1],
            ]))
          )
            return true;
        } else {
          q.progress(0.3, 'Quiet');
          if (!(await q.say('Only the fans, and one auntie who arranges flowers. She points at a seat.', [['Sit down', 1]]))) return true;
        }
        q.progress(0.85, 'The candles');
        const c = await q.say('There are candles at the side. For whom do you light one?', [
          ['Ma', 'Ma'],
          ['Stef', 'Stef'],
          ['Everybody still in the studio', 'the studio'],
          ['Myself, today', 'yourself'],
        ]);
        if (!c) return true;
        for (const f of glow)
          if (!f.visible) {
            f.visible = true;
            break;
          }
        env.sfx('good');
        await q.say(`One small light for ${c}. It is enough.`, [['Back to campus', 1]]);
        q.lit = c;
        r.light = c;
        return 'done';
      },
    });
    if (ok === 'done') {
      const first = r.sit !== G.stamp();
      r.sit = G.stamp();
      if (big) {
        r.church = G.stamp();
        bless(15, 'Went to the service');
        G.pay({ sanity: 14 });
        env.pass(75, false);
      } else if (first) {
        bless(3, 'Sat in the quiet church');
        G.pay({ sanity: 5 });
        env.pass(20, false);
      }
      if (r.light === 'Stef' && env.S.stef) env.S.stef.love = cl(env.S.stef.love + 3, 0, 100);
      if (r.light === 'Ma') G.inbox?.('ma', 'I was just thinking about you. Eat already?');
      G.count('church');
      env.save();
    }
    return ok;
  }

  // ---------------------------------------------------------------- Simei: only for those who passed a crit
  const passed = () => env.S.grades.some((g) => !['D', 'F'].includes(g));
  async function simei() {
    const r = rec(),
      first = !r.simei;
    r.simei++;
    let pot = null;
    const ok = await show(env, {
      title: 'Simei, the void deck',
      bg: G.hour() > 19 ? '#141b2b' : '#bcd2dc',
      from: [2.5, 1.75, 3.5],
      to: [1.7, 1.55, 2.6],
      aim: [0, 0.85, -0.2],
      fov: 42,
      build(q) {
        const b = q.b,
          top = new b.constructor();
        top.surface('plaster').box('#e6ddc9', 0, 3, -2, 24, 0.3, 14).box('#d8674a', 0, 2.72, 3.4, 24, 0.3, 0.14);
        q.sc.add(top.mesh(q.M, false));
        /* the slab above throws no shadow: the light comes in from the sides */ b.surface('concrete')
          .box('#a9a397', 0, -0.1, -2, 24, 0.1, 18)
          .surface('plaster');
        for (const X of [-6, -2.6, 2.6, 6])
          for (const z of [-4.5, 1.2]) b.box('#efe7d6', X, 0, z, 0.5, 3, 0.5).box('#d8674a', X, 0, z, 0.53, 0.5, 0.53);
        b.box('#e9dfca', 0, 0, -6.5, 12, 3, 0.2).surface('auto');
        for (let i = 0; i < 12; i++) b.box('#8f989c', -4.4 + (i % 6) * 0.55, 0.9 + Math.floor(i / 6) * 0.42, -6.36, 0.5, 0.38, 0.05);
        b.cyl('#c9c4b8', 0, 0, 0, 0.09, 0.7, 0.09, 20).cyl('#d9d4c6', 0, 0.7, 0, 0.62, 0.06, 0.62, 56);
        for (let i = 0; i < 64; i++)
          if ((i + Math.floor(i / 8)) % 2)
            b.box('#4a4038', -0.245 + (i % 8) * 0.07, 0.7605, -0.245 + Math.floor(i / 8) * 0.07, 0.07, 0.002, 0.07);
        for (const [X, z, c] of [
          [-0.2, 0.28, '#f4f1e8'],
          [0.32, 0.2, '#e6b54a'],
          [0.05, -0.38, '#c8433a'],
        ])
          b.cyl(c, X, 0.76, z, 0.035, 0.1, 0.04, 20);
        q.sky('#fff0d8', '#6e675c', 1.35);
        q.key('#fff2d6', 2.4, 3, 6, 5);
        const L = [
          [14, 0, -1.02],
          [22, 0.98, -0.1],
          [35, -0.98, -0.1],
        ];
        for (const [w, X, z] of [...L, [null, 0.1, 1.02]]) {
          b.cyl('#c9c4b8', X, 0, z, 0.19, 0.45, 0.17, 30);
          q.add(w === null ? q.me() : env.person(w), X, -0.33, z, Math.atan2(-X, -z), w === 22 ? 'laugh' : 'sit', true);
        }
        void pot;
      },
      async play(q) {
        env.sfx('perfect');
        if (
          !(await q.say(
            first ? 'Simei. It is real. For years people told you that you are not ready.' : 'Simei again. The table is still warm.',
            [['Sit down', 1]],
          ))
        )
          return true;
        const a = await q.say(
          first ? '"You passed. Now you may know," says the one with the kopi. Everybody goes quiet.' : 'They kept your chair. What now?',
          [
            ['One more round of chess', 1],
            ['Tell them about the crit', 2],
            ['Say nothing, drink kopi', 3],
          ],
        );
        if (!a) return true;
        await q.say(
          [
            '',
            'You lose in eleven moves to somebody who is also eating.',
            'They laugh at the right places. Then they ask the only good question: "So who sweeps the stairs?"',
            'Best conversation in months.',
          ][a],
          [['Last train', 1]],
        );
        return 'done';
      },
    });
    if (ok === 'done') {
      G.pay({ sanity: first ? 20 : 9 });
      env.pass(60, false);
      G.count('simei');
      if (first) G.note('Simei', 'You were there. You do not talk about it.');
      env.save();
    }
    return ok;
  }

  // ---------------------------------------------------------------- Leme's house. Rooms and furniture are made up, and nothing says where it is
  const mine = () => (env.S.who ?? 'leme') === 'leme';
  async function house() {
    const r = rec(),
      night = G.hour() > 18.8,
      last = r.house === G.stamp(),
      did = new Set(),
      sum = { energy: 0, sanity: 0 },
      sofa = [-1.55, -0.36, -1.3],
      LEFT = { v: null };
    const ok = await show(env, {
      title: mine() ? 'Home' : "Leme's house",
      bg: '#2b2420',
      from: [3.0, 1.95, 4.3],
      to: [2.1, 1.7, 3.5],
      aim: [-0.25, 0.85, -0.7],
      tall: { aim: [0.55, 0.85, -1.3], wide: 0.62 },
      fov: 47,
      wide: 0.5,
      build(q) {
        const b = q.b,
          top = new b.constructor();
        top.surface('plaster').box('#f7f3ea', 0, 3.1, -0.5, 15, 0.1, 6);
        q.sc.add(top.mesh(q.M, false));
        b.surface('tiles')
          .box('#d8c6a6', 0, -0.1, 0, 15, 0.1, 12)
          .surface('plaster')
          .box('#f1eadc', -3.9, 0, -2.4, 4.2, 3.1, 0.15)
          .box('#f1eadc', 5.0, 0, -2.4, 4.6, 3.1, 0.15)
          .box('#f1eadc', 0.45, 2.45, -2.4, 4.6, 0.65, 0.15)
          .box('#ece3d2', -4.6, 0, 0, 0.15, 3.1, 12)
          .surface('auto');
        b.box('#c9c3b6', 0.45, -0.02, -3.3, 4.8, 0.03, 1.7).box('#dfe6e6', 0.45, 0.98, -4.1, 4.8, 0.05, 0.06);
        for (let i = 0; i < 25; i++) b.box('#8b9599', -1.9 + i * 0.196, 0, -4.1, 0.02, 1, 0.02);
        for (const x of [-1.8, 0.45, 2.7]) b.box('#7c868a', x, 0, -2.38, 0.06, 2.45, 0.08);
        b.cyl('#a9b0b2', 0.45, 2.1, -3.5, 0.015, 3.9, 0.015, 14, 0, 0, Math.PI / 2);
        [
          ['#1f2125', -0.9],
          ['#1f2125', -0.35],
          ['#24496b', 0.25],
          ['#1f2125', 0.85],
          ['#c3202b', 1.45],
        ].forEach(([c, x]) => b.box(c, x, 1.42, -3.5, 0.44, 0.62, 0.03));
        for (const x of [-1.5, 2.4])
          b.lathe(
            '#b5653f',
            [
              [0, 0],
              [0.15, 0],
              [0.2, 0.3],
              [0.17, 0.3],
              [0, 0.26],
            ],
            x,
            0,
            -3.7,
            { seg: 30 },
          )
            .ball('#4f8a45', x, 0.62, -3.7, [0.3, 0.36, 0.3], 18)
            .ball('#6fa84f', x + 0.12, 0.8, -3.6, [0.18, 0.22, 0.18], 14);
        b.box(night ? '#141b2b' : '#bcd8e4', 0.45, -6, -22, 90, 40, 0.2);
        for (let i = 0; i < 9; i++) {
          const X = -26 + i * 6.6,
            h = 5 + ((i * 5) % 7);
          b.box(['#e7dcc6', '#d6dfe0', '#ecd2c2'][i % 3], X, -6, -18, 4.6, h + 4, 3);
          for (let y = 0; y < h + 2; y += 1.1)
            b.box(night && (i + Math.round(y)) % 3 ? '#ffd98f' : '#7d8b94', X, -5 + y, -16.46, 3.8, 0.5, 0.04);
        }
        b.rbox('#8a7f72', -1.75, 0.12, -1.55, 2.5, 0.3, 0.92, 0.07)
          .rbox('#9a8f81', -1.75, 0.4, -1.93, 2.5, 0.52, 0.22, 0.09)
          .rbox('#9a8f81', -3.05, 0.12, -1.55, 0.22, 0.54, 0.92, 0.08)
          .rbox('#9a8f81', -0.45, 0.12, -1.55, 0.22, 0.54, 0.92, 0.08)
          .rbox('#2f7a5b', -2.65, 0.48, -1.72, 0.42, 0.4, 0.14, 0.06, 0, -0.2)
          .rbox('#e0a53a', -0.88, 0.48, -1.72, 0.42, 0.4, 0.14, 0.06, 0, -0.2)
          .box('#b9a88c', -1.75, 0.002, -0.35, 2.7, 0.012, 1.7)
          .rbox('#6b472e', -1.75, 0.34, -0.45, 1.15, 0.05, 0.55, 0.015);
        for (const x of [-2.25, -1.25]) for (const z of [-0.66, -0.24]) b.cyl('#4f3422', x, 0, z, 0.02, 0.34, 0.02, 12);
        b.cyl('#e4714e', -1.5, 0.39, -0.4, 0.036, 0.09, 0.04, 24).box('#23282c', -2.0, 0.39, -0.4, 0.15, 0.012, 0.045);
        b.box('#b98a58', 3.35, 0, -2.05, 1.9, 0.84, 0.6)
          .box('#e9ecea', 3.35, 0.84, -2.05, 1.96, 0.04, 0.66)
          .box('#b98a58', 3.35, 1.65, -2.17, 1.9, 0.7, 0.34)
          .box('#dfe4e6', 4.85, 0, -2.0, 0.75, 1.85, 0.7)
          .box('#aeb6ba', 4.55, 0.9, -1.64, 0.03, 0.5, 0.03)
          .box('#23282c', 3.15, 0.88, -2.0, 0.62, 0.02, 0.46)
          .cyl('#c7cdd0', 3.15, 0.9, -2.0, 0.17, 0.2, 0.17, 40)
          .cyl('#aeb6ba', 3.15, 1.1, -2.0, 0.175, 0.015, 0.175, 40)
          .ball('#22272a', 3.15, 1.13, -2.0, 0.022, 14);
        [
          ['#f7e27c', 0],
          ['#ffffff', 1],
          ['#bfe3c8', 2],
        ].forEach(([c, i]) => b.box(c, 4.68 + i * 0.16, 1.35 + (i % 2) * 0.12, -1.645, 0.11, 0.14, 0.004));
        b.rbox('#c59a68', 1.55, 0.7, -0.35, 1.25, 0.045, 0.8, 0.015);
        for (const x of [1.0, 2.1]) for (const z of [-0.68, -0.02]) b.cyl('#a57d4f', x, 0, z, 0.024, 0.7, 0.024, 14);
        for (const x of [1.25, 1.85])
          b.lathe(
            '#f6f3ea',
            [
              [0, 0.004],
              [0.04, 0.004],
              [0.085, 0.065],
              [0.08, 0.065],
              [0.036, 0.012],
              [0, 0.012],
            ],
            x,
            0.745,
            -0.35,
            { seg: 36 },
          ).cyl('#d9913f', x, 0.79, -0.35, 0.068, 0.004, 0.068, 30);
        for (const [x, z] of [
          [0.95, 0.5],
          [2.15, 0.5],
        ]) {
          b.rbox('#d9b88a', x, 0.42, z, 0.4, 0.04, 0.4, 0.012).rbox('#d9b88a', x, 0.48, z + 0.19, 0.4, 0.42, 0.03, 0.012);
          for (const e of [-0.16, 0.16]) for (const g of [-0.16, 0.16]) b.cyl('#a57d4f', x + e, 0, z + g, 0.014, 0.42, 0.014, 10);
        }
        b.box('#8a6242', -4.4, 1.3, -0.7, 0.05, 0.62, 0.9).box('#fbf8f0', -4.36, 1.35, -0.7, 0.02, 0.52, 0.8);
        const m = env.paperModel(env.S.floors, 0.05);
        m.position.set(-1.95, 0.39, -0.55);
        LEFT.m = m;
        m.visible = false;
        q.sc.add(m);
        q.sky(night ? '#ffe6c8' : '#fff4e2', '#6f5a48', night ? 1.05 : 1.35);
        q.key(night ? '#ffd9a4' : '#fff1d8', night ? 1.8 : 2.4, 3.2, 2.7, 6);
        q.ma = q.add(env.person({ like: 'auntie3', apron: '#2f7a5b' }), 2.75, 0, -1.35, 0.4, 'stand');
        q.pa = q.add(env.person('uncle6'), -2.45, -0.36, -1.33, 0.1, 'sit', true);
        q.him = q.add(q.me(), ...sofa, 0.2, 'sit', true);
      },
      async play(q) {
        env.sfx('good');
        const guest = !mine(),
          who = guest ? 'Leme is in the shower. ' : '';
        q.progress(0, last ? 'Second visit today' : 'Shoes off');
        const talk = async (p, t, a) => {
          p.talking = true;
          const v = await q.say(t, a);
          p.talking = false;
          return v;
        };
        if (
          !(await talk(
            q.ma,
            last
              ? '"Forgot something?" Ma is already opening the fridge.'
              : `${who}"${guest ? 'Sit, sit. You are too thin also' : 'You are home! Why never call? Sit'}." There is already a bowl on the table.`,
            [['Hi Ma. Hi Pa', 1]],
          ))
        )
          return true;
        while (did.size < 3 && !q.left()) {
          const o = [
            ["Eat Ma's soup", 'soup'],
            ['Lie down on the sofa for a bit', 'nap'],
            ['Show them the model', 'model'],
            ['Watch the news with Pa', 'news'],
          ]
            .filter((x) => !did.has(x[1]))
            .slice(0, 4);
          o.push(['Back to campus', 'go']);
          const v = await q.say(did.size ? 'And now?' : 'The fan turns. It smells of soup and clean laundry.', o);
          if (!v || v === 'go') break;
          did.add(v);
          q.progress(did.size / 3, `${did.size} of 3`);
          if (v === 'soup') {
            q.him.g.position.set(0.95, -0.36, 0.42);
            q.him.g.rotation.y = Math.PI * 0.86;
            await talk(q.ma, 'Six hours on a small fire. You finish it and the bowl is full again. You did not see her move.', [
              ['Thank you, Ma', 1],
            ]);
            sum.energy += 20;
            sum.sanity += 6;
            F().ate = G.stamp();
          }
          if (v === 'nap') {
            q.him.g.position.set(...sofa);
            q.him.g.rotation.y = 0.2;
            q.him.pose = 'sleep';
            await q.say('Ten minutes. Then somebody puts a blanket on you, and it is forty.', [['Wake up', 1]]);
            q.him.pose = 'sit';
            sum.energy += 14;
            sum.sanity += 3;
            env.pass(40, false);
          }
          if (v === 'model') {
            LEFT.m.visible = true;
            q.him.g.position.set(...sofa);
            q.him.g.rotation.y = 0.2;
            await talk(
              q.pa,
              'Pa leans over it for a long time. "Where does the water go when it rains?" It is the best question of the week.',
              [['...I will draw it', 1]],
            );
            sum.sanity += 7;
            const B = env.S.best;
            B.site = Math.min(1, B.site + 0.05);
          }
          if (v === 'news') {
            await talk(q.pa, 'You sit. He turns the sound up by one. At the weather he says "bring umbrella". You both nod.', [['Nod', 1]]);
            sum.sanity += 6;
          }
          if (q.left()) return true;
        }
        await talk(q.ma, '"Take this." It is a bag with four boxes, two oranges and a jacket. It is 32 degrees.', [['I will call', 1]]);
        return true;
      },
    });
    void ok;
    const k = last ? 0.25 : 1;
    r.house = G.stamp();
    G.pay({ energy: Math.round(sum.energy * k), sanity: Math.round(sum.sanity * k) });
    if (did.size) env.pass(45, false);
    G.count('house');
    if (!last && did.size) bless(2, 'Went home to see the family');
    env.save();
  }

  // ---------------------------------------------------------------- the gate at the station
  let going = false;
  const no = (t) => {
    env.sfx('bad');
    G.say(t, 3);
  };
  async function gate(api) {
    if (going) return;
    const late = env.S.min >= 23.5 * 60,
      w = full(),
      r = await env.pickOne(
        'Upper Changi station',
        [
          ['Dunman High School', 'dhs', { sub: 'Mountbatten side, 35 minutes', lead: 'board' }],
          [
            'The church',
            'church',
            { sub: w ? 'Service tonight, 7.30 pm' : `Open and quiet. Service: every second Wednesday evening`, lead: 'heart' },
          ],
          [
            'Simei',
            'simei',
            { sub: passed() ? 'You are ready' : 'Locked. Pass a crit first', lead: passed() ? 'star' : 'close', disabled: !passed() },
          ],
          [mine() ? 'Home' : "Leme's house", 'home', { sub: mine() ? 'Ma made soup' : 'His mother made soup', lead: 'home' }],
          ...(G.ubi ? [['Ubi Driving Centre', 'ubi', { sub: G.ubi.sub(), lead: 'brake', disabled: !G.ubi.open() }]] : []),
          ['Just ride', 'loop', { sub: 'Round and back. Good for thinking', lead: 'play' }],
        ],
        { sub: `Tap in: $${FARE.toFixed(2)} each way` },
      );
    if (!r) return;
    if (late) return no('Last train is gone. The gates are down.');
    if (env.S.cash < FARE) return no(`The gate wants $${FARE.toFixed(2)}. You have less.`);
    if (env.leme.limp || ctx.bikes?.on) return no('Bike first, then the train.');
    going = true;
    try {
      rec().rides++;
      G.count('train');
      if (r === 'dhs') {
        const ok = await trip('dhs');
        if (ok) await ctx.visit(api);
        return;
      }
      G.pay({ cash: -FARE, why: 'Train' });
      const ok = await trip(r);
      if (!ok) return;
      await env.fade(() => env.pass(r === 'loop' ? 30 : 15, false));
      if (r === 'loop') {
        G.pay({ sanity: 4 });
        G.say('Once round and back. One good idea, written on your hand.', 3.5);
        return;
      }
      if (r === 'church') await church();
      if (r === 'simei') await simei();
      if (r === 'home') await house();
      if (r === 'ubi') await G.ubi.visit();
      await env.fade(() => {
        env.pass(15, false);
        G.pay({ cash: -Math.min(FARE, env.S.cash), why: 'Train' });
      });
      G.say(
        r === 'church'
          ? 'Upper Changi. It is louder here than before.'
          : r === 'home'
            ? 'Upper Changi. The bag is still warm.'
            : r === 'ubi'
              ? G.ubi.has
                ? 'Upper Changi. You look at every parked car like an owner.'
                : 'Upper Changi. You check the blind spot before you cross.'
              : 'Upper Changi. You smile at the gate for no reason.',
        3.5,
      );
    } finally {
      going = false;
      env.save();
    }
  }
  const hook = () => {
    const s = ctx.spots.find((q) => q.id === 'dhs-train');
    if (!s) return false;
    s.text = 'Take the train';
    s.act = (api) => gate(api);
    return true;
  };
  G.town = { gate, trip, church, simei, house, full, passed, holy: () => holy().v };
  let hooked = false,
    told = -1;

  (G.apps ??= []).push({
    id: 'spirit',
    icon: 'heart',
    name: 'Holiness',
    page: () => {
      const h = holy();
      return {
        title: 'Holiness',
        sub: 'Helping people adds. Pushing people takes away. More of it, and the days weigh less',
        body: [
          ui.meter('Holiness', h.v, { icon: 'heart' }),
          ui.card(
            'Next service',
            full()
              ? 'Tonight at 7.30 pm. Take the train at Upper Changi.'
              : env.S.week - Math.floor(rec().church / 10) >= 2
                ? 'Wednesday, 7.30 pm. The church is open for a quiet moment every day.'
                : `Wednesday in week ${Math.floor(rec().church / 10) + 2}. The church is open for a quiet moment every day.`,
          ),
          h.log.length
            ? ui.list(
                h.log
                  .slice(0, 10)
                  .map((q) => ui.row(q.t, { still: true, end: ui.el('b', {}, `${q.n > 0 ? '+' : '\u2212'}${Math.abs(q.n)}`) })),
              )
            : null,
        ].filter(Boolean),
      };
    },
  });
  let base = null;
  return {
    slow() {
      if (!hooked) hooked = hook();
      const n = F().n;
      base ??= { favour: n.favour ?? 0, gift: n.gift ?? 0, lend: n.lend ?? 0 };
      for (const [k, v, t] of [
        ['favour', 6, 'Did somebody a favour'],
        ['gift', 3, 'Gave a present'],
        ['lend', 4, 'Lent an umbrella'],
      ])
        if ((n[k] ?? 0) > base[k]) {
          base[k] = n[k];
          bless(v, t);
        }
      if (full() && told !== G.stamp()) {
        told = G.stamp();
        G.tell('Service tonight, every second Wednesday. The train goes from Upper Changi.', { s: 5, icon: 'heart' });
      }
    },
    on(e) {
      if (e === 'bump') bless(-1.5, 'Knocked somebody over');
    },
  };
}
