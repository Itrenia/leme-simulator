// Dad's old car waits near the drop-off. In the evening one can drive to Stef with a cake on the seat: three lanes, slow people, two traffic lights. The place is invented.
import { show } from './feat_scene.js';
import { Build, painted } from '../engine/kit.js';
import { DROPOFF } from '../engine/plan.js';
export const part = { kind: 'feature', order: 120 };
/** A small car, front to -z, middle of the wheels at y 0.31. */
export function car(b, c, own) {
  const G = '#1c262d';
  b.surface('metal')
    .rbox(c, 0, 0.3, 0, 1.68, 0.5, 4.0, 0.16)
    .rbox(c, 0, 0.5, 0.05, 1.66, 0.3, 3.8, 0.12)
    .rbox(G, 0, 0.76, 0.22, 1.46, 0.5, 2.0, 0.2)
    .rbox(c, 0, 1.19, 0.28, 1.3, 0.09, 1.5, 0.04);
  for (const s of [-1, 1]) {
    b.rbox(c, s * 0.7, 0.8, 0.28, 0.07, 0.42, 0.09, 0.02)
      .rbox('#16191b', s * 0.93, 0.86, -0.72, 0.2, 0.13, 0.08, 0.03)
      .rbox('#ffe9b8', s * 0.6, 0.55, -1.99, 0.34, 0.14, 0.06, 0.03)
      .rbox('#c4261d', s * 0.62, 0.58, 1.98, 0.36, 0.16, 0.06, 0.03)
      .rbox('#ff8a2a', s * 0.62, 0.52, 1.985, 0.3, 0.05, 0.06, 0.02);
    for (const z of [-1.28, 1.26])
      b.cyl('#17191b', s * 0.78, 0.21, z, 0.31, 0.2, 0.31, 40, 0, 0, Math.PI / 2).cyl(
        '#b9bfc2',
        s * 0.86,
        0.28,
        z,
        0.19,
        0.06,
        0.19,
        30,
        0,
        0,
        Math.PI / 2,
      );
  }
  b.rbox('#dfe3e2', 0, 0.4, 2.0, 0.5, 0.12, 0.03, 0.01)
    .rbox('#1b1e20', 0, 0.3, 1.96, 1.5, 0.12, 0.1, 0.03)
    .rbox(G, 0, 0.82, 1.2, 1.24, 0.34, 0.12, 0.05);
  if (own) b.rbox('#e6d9b8', 0.45, 1.25, 0.3, 0.2, 0.06, 0.9, 0.02);
  return b;
}
export default function (G) {
  const { env, F } = G,
    { ctx, ui, P, T } = env,
    pick = (a) => a[Math.floor(Math.random() * a.length)],
    cl = G.R.cl,
    rec = () => (F().drive ??= { day: -1, n: 0, best: 0 }),
    sm = (a, b, x) => {
      const t = cl((x - a) / (b - a));
      return t * t * (3 - 2 * t);
    };
  const LANE = [-3.5, 0, 3.5],
    CITY = 900,
    L1 = 1040,
    L2 = 1210,
    END = 1360,
    COL = ['#e9ebe8', '#23282c', '#8d979d', '#a42a26', '#2d5a8c', '#d8b23a', '#3f7d6a'];
  async function drive() {
    let x = 0,
      vx = 0,
      v = 0,
      d = 0,
      cake = 100,
      hits = 0,
      fines = 0,
      brake = false,
      steer = 0,
      aim = null,
      bend = 0,
      bendTo = 0,
      night = G.hour() > 19,
      done = false,
      wait = [0, 0],
      green = [false, false],
      me = null,
      roads = [],
      things = [],
      cars = [],
      lights = [],
      gate = null,
      shake = 0,
      said = '',
      hint = 6;
    const keys = new Set();
    const kd = (e) => {
        if (/^(Arrow|Key[ASDW]|Space)/.test(e.code)) {
          keys.add(e.code);
          e.preventDefault();
          e.stopPropagation();
        }
      },
      ku = (e) => keys.delete(e.code),
      away = () => keys.clear(), // no keyup comes while another window is in front
      pd = (e) => {
        if (e.target.closest?.('button,.u-head')) return;
        aim = { id: e.pointerId, x0: e.clientX, s0: x };
      },
      pm = (e) => {
        if (aim?.id === e.pointerId) aim.x = e.clientX;
      },
      pu = (e) => {
        if (aim?.id === e.pointerId) aim = null;
      };
    addEventListener('keydown', kd, true);
    addEventListener('keyup', ku, true);
    addEventListener('blur', away);
    addEventListener('pointerdown', pd);
    addEventListener('pointermove', pm);
    addEventListener('pointerup', pu);
    addEventListener('pointercancel', pu);
    const cx = (z) => bend * (Math.max(0, -z) / 100) ** 2 * 9;
    G.drive.now = () => ({
      x,
      d,
      v,
      cake,
      cars,
      red: lights
        .filter((L) => !green[L.i])
        .map((L) => -(L.z + d))
        .filter((z) => z > 0)[0],
    });
    try {
      return await show(env, {
        title: 'To Stef',
        bg: night ? '#131a29' : '#d9b39a',
        from: [0, 3, 6.4],
        aim: [0, 1, -8],
        fov: 52,
        far: 420,
        build(q) {
          const B = q.b.constructor,
            mesh = (f, sh = false) => {
              const b = new B();
              f(b);
              return b.mesh(q.M, sh);
            };
          q.sc.fog = new T.Fog(night ? '#131a29' : '#d9b39a', 60, 260);
          q.sky(night ? '#7f93bd' : '#ffe2cc', night ? '#23262c' : '#6d6452', night ? 1.0 : 1.25);
          q.key(night ? '#9fb4e0' : '#ffd0a0', night ? 0.9 : 2.3, -6, 9, 5, 14);
          const seg = mesh((b) => {
            b.box('#4b4f52', 0, -0.12, 0, 12.4, 0.12, 10.2)
              .box('#7d8f4e', -26, -0.16, 0, 40, 0.12, 10.2)
              .box('#7d8f4e', 26, -0.16, 0, 40, 0.12, 10.2)
              .box('#c9c7bd', -6.4, -0.02, 0, 0.5, 0.2, 10.2)
              .box('#c9c7bd', 6.4, -0.02, 0, 0.5, 0.2, 10.2)
              .box('#f4f2e8', -5.6, 0.004, 0, 0.13, 0.006, 10.2)
              .box('#f4f2e8', 5.6, 0.004, 0, 0.13, 0.006, 10.2);
            for (const X of [-1.75, 1.75]) b.box('#f4f2e8', X, 0.004, -1.8, 0.14, 0.006, 3.4);
            b.box('#aeb4b5', -7.1, 0.5, 0, 0.06, 0.28, 10.2)
              .box('#aeb4b5', -7.1, 0, 2, 0.08, 0.6, 0.12)
              .box('#aeb4b5', -7.1, 0, -3, 0.08, 0.6, 0.12);
          }, false);
          seg.receiveShadow = true;
          for (let i = 0; i < 28; i++) {
            const m = i ? new T.Mesh(seg.geometry, seg.material) : seg;
            m.receiveShadow = true;
            q.sc.add(m);
            roads.push(m);
          }
          const tree = mesh((b) =>
              b
                .cyl('#6b5844', 0, 0, 0, 0.22, 4.4, 0.16, 12)
                .ball('#5b8443', 0, 5.6, 0, [3.0, 1.5, 3.0], 16)
                .ball('#6f9a4c', 0.9, 6.3, 0.5, [1.9, 1.1, 1.9], 14)
                .ball('#4d7239', -1.1, 6.0, -0.6, [2.0, 1.1, 2.0], 14),
            ),
            blocks = [0, 1, 2].map((k) =>
              mesh((b) => {
                const c = ['#e7dcc6', '#d6dfe0', '#ecd2c2'][k],
                  a = ['#c8433a', '#2b7fb8', '#d99a2e'][k],
                  H = 30 + k * 7;
                b.box(c, 0, 0, 0, 13, H, 30);
                for (let y = 3; y < H - 2; y += 3)
                  for (const s of [-1, 1]) {
                    b.box(night ? ((y * 7 + k) % 5 < 2 ? '#ffd98f' : '#38424c') : '#71838f', s * 6.52, y + 0.9, 0, 0.06, 1.3, 27);
                    b.box('#f7f4ec', s * 6.56, y, 0, 0.12, 0.35, 30);
                  }
                b.box(a, 0, 0, 15.04, 13, H, 0.1).box(a, 0, H, 0, 5, 3, 5);
              }),
            ),
            lamp = mesh((b) =>
              b
                .cyl('#8b9294', 0, 0, 0, 0.09, 8, 0.06, 14)
                .box('#8b9294', 1.1, 7.9, 0, 2.3, 0.07, 0.07)
                .box('#fff2c9', 2.0, 7.8, 0, 0.7, 0.08, 0.2),
            );
          const cl0 = (m) => {
            const n = new T.Mesh(m.geometry, m.material);
            q.sc.add(n);
            return n;
          };
          for (let i = 0; i < 26; i++) things.push({ m: cl0(tree), x: (i % 2 ? 1 : -1) * (9.5 + ((i * 7) % 6)), z: -i * 10.5, L: 273 });
          for (let i = 0; i < 10; i++)
            things.push({ m: cl0(blocks[i % 3]), x: (i % 2 ? 1 : -1) * (30 + ((i * 5) % 9)), z: -i * 34, L: 340 });
          for (let i = 0; i < 14; i++) {
            const m = cl0(lamp);
            if (i % 2) m.rotation.y = Math.PI;
            things.push({ m, x: i % 2 ? 7 : -7.6, z: -i * 21, L: 294 });
          }
          const board = (t, s) => {
            const c = document.createElement('canvas');
            c.width = 512;
            c.height = 160;
            const g = c.getContext('2d');
            g.fillStyle = '#0f6b43';
            g.fillRect(0, 0, 512, 160);
            g.strokeStyle = '#fff';
            g.lineWidth = 6;
            g.strokeRect(8, 8, 496, 144);
            g.fillStyle = '#fff';
            g.textAlign = 'center';
            g.font = '700 58px Archivo, Inter, Arial';
            g.fillText(t, 256, 76);
            g.font = '600 36px Archivo, Inter, Arial';
            g.fillText(s, 256, 126);
            const x2 = new T.CanvasTexture(c);
            x2.colorSpace = T.SRGBColorSpace;
            const m = mesh((b) =>
                b
                  .cyl('#8b9294', -6.9, 0, 0, 0.16, 6.6, 0.14, 16)
                  .cyl('#8b9294', 6.9, 0, 0, 0.16, 6.6, 0.14, 16)
                  .box('#8b9294', 0, 6.4, 0, 14, 0.2, 0.2),
              ),
              p = new T.Mesh(new T.PlaneGeometry(7, 2.19), new T.MeshBasicMaterial({ map: x2 }));
            p.position.set(0, 5.6, 0.14);
            m.add(p);
            q.sc.add(m);
            return m;
          };
          [
            [230, 'Stef', '1 km'],
            [620, 'Keep left', 'for your own good'],
            [900, 'Stef', 'next exit'],
            [1290, 'Visitor parking', 'be nice to the guard'],
          ].forEach(([z, t, s]) => things.push({ m: board(t, s), x: 0, z: -z, once: true }));
          for (const [i, z] of [L1, L2].entries()) {
            const m = mesh((b) => {
                for (const X of [-6.9, 6.9])
                  b.cyl('#23282b', X, 0, 0, 0.09, 4.4, 0.08, 16).rbox('#15181a', X, 3.3, 0.02, 0.42, 1.15, 0.3, 0.05);
                b.box('#f4f2e8', 0, 0.006, 3.2, 11.2, 0.008, 0.4);
                for (let k = -5; k < 6; k++) b.box('#f4f2e8', k * 1.05, 0.006, 0, 0.5, 0.008, 3);
              }),
              L = [];
            for (const X of [-6.9, 6.9])
              for (const [k, y] of [
                [0, 4.18],
                [1, 3.62],
              ]) {
                const s = new T.Mesh(new T.SphereGeometry(0.15, 18, 12), new T.MeshBasicMaterial({ color: '#331' }));
                s.position.set(X, y, 0.16);
                m.add(s);
                L.push([k, s]);
              }
            q.sc.add(m);
            lights.push({ m, z: -z, L, i });
          }
          gate = mesh((b) =>
            b
              .box('#efe7d6', -5, 0, -6, 1.4, 4.4, 1.4)
              .box('#efe7d6', 5, 0, -6, 1.4, 4.4, 1.4)
              .box('#c9704a', 0, 4.4, -6, 13, 0.4, 2.4)
              .box('#e9e0cc', 0, 0, -34, 40, 24, 12)
              .box('#5f8a4a', -9, 0, -8, 5, 1, 8)
              .box('#5f8a4a', 9, 0, -8, 5, 1, 8),
          );
          q.sc.add(gate);
          for (let i = 0; i < 7; i++) {
            const m = mesh((b) => car(b, COL[i % 7]), true);
            q.sc.add(m);
            cars.push({ m, l: i % 3, x: LANE[i % 3], z: -45 - i * 30, v: 13 + ((i * 5) % 6), t: 3 + i });
          }
          me = new T.Group();
          me.add(mesh((b) => car(b, '#3e7f86', true), true));
          q.sc.add(me);
          if (night) {
            const s = new T.SpotLight('#fff0cc', 90, 60, 0.5, 0.6, 1.2);
            s.position.set(0, 1, -2);
            s.target.position.set(0, 0, -20);
            me.add(s, s.target);
          }
        },
        tick(dt, t, q) {
          if (done) {
            v = Math.max(0, v - 14 * dt);
          }
          hint -= dt;
          const town = d > CITY,
            cap = town ? 13.5 : 26,
            k = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0),
            slow = brake || keys.has('Space') || keys.has('ArrowDown') || keys.has('KeyS');
          let want = k * 6.2;
          if (aim?.x !== undefined) want = cl((aim.s0 + ((aim.x - aim.x0) / Math.min(innerWidth, 700)) * 16 - x) * 5, -7.5, 7.5);
          if (done) want = 0;
          const ax = (want - vx) * Math.min(1, dt * 6);
          vx += ax;
          x = cl(x + vx * dt * cl(v / 9), -5, 5);
          const v0 = v;
          if (!done) v = cl(v + (slow ? -15 : 5.2) * dt, 0, v > cap ? v - 5 * dt : cap);
          d += v * dt;
          cake = Math.max(0, cake - (Math.abs(ax / Math.max(dt, 0.001)) > 26 ? 2.4 * dt : 0) - (v0 - v > 13.5 * dt ? 3.2 * dt : 0));
          bendTo = town ? 0 : Math.sin(d / 170) * 0.9;
          bend += (bendTo - bend) * Math.min(1, dt);
          if (!done) x = cl(x - bend * v * 0.022 * dt * 3, -5, 5);
          for (const [i, m] of roads.entries()) {
            const z = 10 - i * 10 + (d % 10);
            m.position.set(cx(z), 0, z);
            m.rotation.y = ((-bend * Math.max(0, -z)) / 100) * 0.18;
          }
          for (const o of things) {
            let z = o.z + d;
            if (!o.once) {
              z = ((((z - 20) % o.L) + o.L) % o.L) - o.L + 20;
            }
            o.m.visible = z < 22 && z > -275;
            o.m.position.set(o.x + cx(z), 0, z);
          }
          for (const L of lights) {
            const z = L.z + d;
            L.m.visible = z < 20 && z > -240;
            L.m.position.set(cx(z), 0, z);
            if (z > -62 && z < 6 && !green[L.i]) {
              wait[L.i] += dt;
              if (wait[L.i] > 4.6 && v < 5) green[L.i] = true;
              if (z > 1.2) {
                green[L.i] = true;
                fines++;
                shake = 0.2;
                env.sfx('snap');
                document.getElementById('flash')?.animate([{ opacity: 1 }, { opacity: 0 }], 380);
                said = 'FLASH. That was red. They have a very good photo of you.';
              }
            }
            for (const [kk, s] of L.L)
              s.material.color.set(kk === 0 ? (green[L.i] ? '#3a1210' : '#ff3b2a') : green[L.i] ? '#35ff7a' : '#0f2b18');
          }
          gate.position.set(0, 0, -END + d);
          gate.visible = d > END - 270;
          let red = lights.find((L) => !green[L.i] && L.z + d > -70 && L.z + d < 2);
          for (const c of cars) {
            c.t -= dt;
            let u = town ? c.v * 0.6 : c.v;
            if (red && c.z < 0) {
              const s = red.z + d + 6;
              if (c.z > s && c.z - s < 26) u = Math.min(u, Math.max(0, (c.z - s) * 0.7 - 1));
            }
            for (const o of cars) if (o !== c && Math.abs(o.x - c.x) < 1.6 && o.z < c.z && c.z - o.z < 11) u = Math.min(u, o.u ?? o.v);
            if (c.t < 0) {
              c.t = 5 + Math.random() * 8;
              const l = cl(c.l + (Math.random() < 0.5 ? -1 : 1), 0, 2);
              if (
                !cars.some((o) => o !== c && o.l === l && Math.abs(o.z - c.z) < 14) &&
                !(Math.abs(LANE[l] - x) < 2 && c.z > -12 && c.z < 14)
              )
                c.l = l;
            }
            c.u = c.u === undefined ? u : c.u + (u - c.u) * Math.min(1, dt * 2);
            c.x += cl(LANE[c.l] - c.x, -1.6 * dt, 1.6 * dt);
            c.z += (v - c.u) * dt;
            if (c.z > 24) {
              c.z = -200 - Math.random() * 60;
              c.l = Math.floor(Math.random() * 3);
              c.x = LANE[c.l];
            }
            if (c.z < -290) c.z = 22;
            if (d - c.z > END - 60) c.z = 23.5;
            c.m.position.set(c.x + cx(c.z), 0, c.z);
            c.m.visible = d < END - 40;
            if (!done && c.m.visible && Math.abs(c.z) < 3.95 && Math.abs(c.x - x) < 1.62) {
              hits++;
              shake = 0.4;
              cake = Math.max(0, cake - 5 - Math.abs(v - c.u) * 0.6);
              env.sfx('drop');
              env.sfx('bad');
              navigator.vibrate?.(70);
              if (c.z < 0) {
                c.z = -4.6;
                c.u = v + 3;
                v = Math.max(3, v * 0.45);
              } else {
                c.z = 4.6;
                c.u = Math.max(0, v - 4);
              }
              vx = (x > c.x ? 1 : -1) * 3;
              said = pick([
                'Bonk. He shows you his whole hand.',
                'That was the cake.',
                'Sorry! Sorry sorry sorry.',
                'The auntie takes a photo of your plate.',
              ]);
            }
          }
          if (d > END - 14 && !done) done = true;
          shake *= Math.exp(-4 * dt);
          me.position.set(x, Math.abs(Math.sin(t * 23)) * 0.012 * (v / 20), 0);
          me.rotation.set((-(v - v0) / Math.max(dt, 0.001)) * -0.0016, -vx * 0.035, -vx * 0.012);
          const s = shake * Math.sin(t * 60) * 0.3;
          q.cam.position.set(x * 0.72 + s, 3.0 - v * 0.012, 6.7 + v * 0.03);
          q.cam.lookAt(x * 0.5 + bend * 2.4, 0.9, -9);
          q.progress(d / END, `${Math.round(v * 3.6)} km/h, cake ${Math.round(cake)}%`);
          if (said) {
            q.line?.(said);
            said = '';
          }
        },
        async play(q) {
          env.sfx('ok');
          const b = ui.button('Brake', { kind: 'main' });
          b.addEventListener('pointerdown', () => (brake = true));
          for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, () => (brake = false));
          q.text(
            ui.touch
              ? 'Slide your thumb to change lanes. Smooth: there is a cake on the seat.'
              : 'A and D change lanes, S brakes. Smooth: there is a cake on the seat.',
          );
          const dock = document.querySelector('#mg .u-dock'),
            line = dock?.querySelector('.u-say');
          dock?.append(b);
          if (dock && innerHeight < 500 && innerWidth > innerHeight) {
            dock.style.gridTemplateColumns = 'minmax(0,1fr) auto';
            dock.style.alignItems = 'center';
            b.style.minWidth = '11rem';
          }
          /* a phone on its side: the brake beside the words, the road keeps the height */ let off = 0;
          q.line = (s) => {
            if (line) {
              line.textContent = s;
              clearTimeout(off);
              off = setTimeout(() => (line.textContent = d > CITY ? 'Town now. Red means red.' : 'Smooth hands.'), 3200);
            }
          };
          while (!(done && v < 0.3) && !q.left()) await q.wait(0.2);
          if (q.left()) return null;
          await q.wait(0.6);
          return { cake: Math.round(cake), hits, fines };
        },
      });
    } finally {
      removeEventListener('keydown', kd, true);
      removeEventListener('keyup', ku, true);
      removeEventListener('blur', away);
      removeEventListener('pointerdown', pd);
      removeEventListener('pointermove', pm);
      removeEventListener('pointerup', pu);
      removeEventListener('pointercancel', pu);
    }
  }

  // ---------------------------------------------------------------- her place
  async function home(r) {
    const good = r.cake > 80,
      flat = r.cake < 35;
    let love = good ? 10 : flat ? 2 : 6,
      sum = 0;
    const LOOK = ctx.people.find((o) => o.name === 'Stef')?.look ?? 21;
    const ok = await show(env, {
      title: "At Stef's place",
      bg: '#2b2420',
      from: [2.2, 1.7, 3.6],
      to: [1.35, 1.5, 2.75],
      aim: [-0.1, 0.78, -0.4],
      fov: 42,
      build(q) {
        const b = q.b;
        b.surface('tiles')
          .box('#c9a67c', 0, -0.1, 0, 14, 0.1, 11)
          .surface('plaster')
          .box('#efe6d6', 0, 0, -2.1, 14, 3.2, 0.15)
          .box('#eadfcb', -3.2, 0, 0, 0.15, 3.2, 11)
          .surface('auto')
          .box('#24324a', 1.7, 1.0, -2.0, 1.7, 1.4, 0.04)
          .box('#f8f5ec', 1.7, 0.95, -1.99, 1.86, 0.06, 0.08)
          .box('#f8f5ec', 1.7, 2.4, -1.99, 1.86, 0.06, 0.08)
          .rbox('#5f7d86', -0.3, 0.12, -1.35, 2.5, 0.3, 0.9, 0.07)
          .rbox('#6b8b94', -0.3, 0.4, -1.72, 2.5, 0.52, 0.22, 0.09)
          .rbox('#6b8b94', -1.62, 0.12, -1.35, 0.22, 0.56, 0.9, 0.08)
          .rbox('#6b8b94', 1.02, 0.12, -1.35, 0.22, 0.56, 0.9, 0.08)
          .rbox('#e4714e', -1.25, 0.5, -1.5, 0.4, 0.38, 0.14, 0.06, 0, -0.2)
          .rbox('#b98a58', 0.1, 0.36, -0.1, 1.25, 0.045, 0.62, 0.015)
          .box('#5b4030', -2.6, 0, -1.7, 0.9, 1.7, 0.35);
        for (const x of [-0.45, 0.65]) for (const z of [-0.33, 0.13]) b.cyl('#8a6242', x, 0, z, 0.018, 0.36, 0.018, 12);
        for (let i = 0; i < 18; i++)
          b.box(
            ['#c8433a', '#2f5e7a', '#e6b54a', '#3f7d6a', '#efe7d6'][i % 5],
            -2.96 + (i % 6) * 0.12,
            0.45 + Math.floor(i / 6) * 0.42,
            -1.5,
            0.09,
            0.28 + (i % 3) * 0.03,
            0.2,
          );
        b.cyl('#fbfaf5', 0.1, 0.405, -0.1, 0.2, 0.012, 0.2, 44);
        if (flat)
          b.ball('#f3dfc0', 0.06, 0.415, -0.08, [0.17, 0.035, 0.15], 24)
            .ball('#d9455f', 0.14, 0.43, -0.02, 0.02, 14)
            .ball('#d9455f', -0.02, 0.44, -0.12, 0.02, 14);
        else {
          b.cyl('#f3dfc0', 0.1, 0.417, -0.1, 0.14, 0.1, good ? 0.14 : 0.125, 44, 0, 0, good ? 0 : 0.12).cyl(
            '#fff8ee',
            0.1,
            0.51,
            -0.1,
            0.144,
            0.022,
            0.144,
            44,
            0,
            0,
            good ? 0 : 0.12,
          );
          for (let i = 0; i < 8; i++)
            b.ball('#d9455f', 0.1 + Math.cos(i * 0.785) * 0.1, 0.545, -0.1 + Math.sin(i * 0.785) * 0.1, 0.019, 14);
        }
        b.cyl('#3b4248', 1.75, 0, -1.4, 0.13, 0.03, 0.13, 26)
          .cyl('#3b4248', 1.75, 0, -1.4, 0.012, 1.45, 0.012, 12)
          .cyl('#ffe2a8', 1.75, 1.4, -1.4, 0.2, 0.26, 0.13, 32);
        q.sky('#ffe8cc', '#6e5442', 1.15);
        q.key('#ffdcae', 2.3, 2.5, 4, 3);
        q.st = q.add(env.person(LOOK), -0.72, -0.33, -1.22, 0.2, 'sit', true);
        q.add(q.me(), 0.42, -0.33, -1.22, -0.2, 'sit', true);
        if (!ctx.low) q.add(env.person('auntie4'), -2.3, 0, 0.1, 1.1, 'stand');
      },
      async play(q) {
        env.sfx('good');
        const say = async (t, a) => {
          q.st.talking = true;
          const v = await q.say(t, a);
          q.st.talking = false;
          return v;
        };
        if (
          !(await say(
            good
              ? 'Stef opens the box. "It is... round. You drove here and it is ROUND."'
              : flat
                ? 'Stef opens the box. There is a silence. "It was a cake," she says. It is not a question.'
                : 'Stef opens the box. "It leans," she says. "Like your model in week two."',
            [[good ? 'I took the slow lane' : flat ? 'It is deconstructed' : 'It has character', 1]],
          ))
        )
          return true;
        const a = await say(pick(['"My mum asks what an architect does all day."', '"Mum wants to know if you eat enough. Say yes."']), [
          ['Tell her about the stairs', 1],
          ['Ask her about the soup', 2],
          ['Say yes, and eat', 3],
        ]);
        if (!a) return true;
        sum += [0, 2, 5, 4][a];
        await say(
          [
            '',
            'Her mum nods for eleven minutes. Then she asks how much the stairs cost.',
            'Her mum sits down, puts her hands together, and begins at 1987. Stef mouths "thank you".',
            'You eat two slices and a bowl of soup. A third appears. It was always going to.',
          ][a],
          [['Later', 1]],
        );
        const c = await say('She walks you to the car. It is warm, and the frogs are loud.', [
          ['Text me when you sleep', 1],
          ['One hug', 2],
          ['Same time next week?', 3],
        ]);
        if (!c) return true;
        sum += [0, 3, 5, 4][c];
        await say(
          [
            '',
            '"You text me when YOU sleep," she says.',
            'She smells of cake and laundry. Nobody says anything about studio.',
            '"Bring the same cake," she says. "Drive slower."',
          ][c],
          [['Drive home', 1]],
        );
        return true;
      },
    });
    void ok;
    const st = env.S.stef;
    if (st) {
      st.love = cl(st.love + love + sum - r.hits, 0, 100);
      st.seen = true;
    }
    G.pay({ sanity: 12 + sum, energy: 10 });
    if (good) G.count('cake');
  }

  // ---------------------------------------------------------------- the car by the drop-off
  const ready = () => {
    const h = G.hour(),
      st = env.S.stef;
    return h < 17
      ? "Dad's car. Stef is home from 5 pm"
      : h > 21.6
        ? "Dad's car. Too late to visit tonight"
        : rec().day === G.stamp()
          ? 'Once a day. Petrol is not free'
          : (st?.love ?? 45) < 40
            ? 'She would like a talk first. Two hearts'
            : env.S.cash < 6
              ? 'A cake costs $6. You have less'
              : true;
  };
  let going = false;
  async function go() {
    if (going) return;
    const a = await env.pickOne(
      'Drive to Stef',
      [
        ['Buy a cake and go', 'go', { sub: '$6. Drive smoothly, it sits on the seat', lead: 'gift' }],
        ['Not today', null, { lead: 'close' }],
      ],
      { sub: 'About 20 minutes each way' },
    );
    if (a !== 'go') return;
    going = true;
    try {
      if (ctx.hands?.held) ctx.hands.putDown?.();
      const r = await drive();
      if (!r) {
        G.say('You turn round at the first exit. The cake looks at you.', 3.5);
        return;
      }
      G.pay({ cash: -6, why: 'Cake' });
      const D = rec();
      D.day = G.stamp();
      D.n++;
      D.best = Math.max(D.best, r.cake);
      G.count('drive');
      if (r.fines) G.pay({ cash: -Math.min(env.S.cash, r.fines * 6), why: 'Red light' });
      await env.fade(() => env.pass(22, false));
      await home(r);
      await env.fade(() => env.pass(85, false));
      G.say(
        `Back on campus. Cake: ${r.cake}%${r.hits ? `, bumps: ${r.hits}` : ''}${r.fines ? `, photos at red: ${r.fines}` : ''}. Best cake: ${D.best}%.`,
        5,
      );
    } finally {
      going = false;
      env.save();
    }
  }
  G.drive = { drive, home, go, ready };
  G.later(async () => {
    await env.rest;
    const ok = (x, z, h, far = 3.4, wide = 1.3) => {
      const s = Math.sin(h),
        c = Math.cos(h);
      for (const a of [-wide, 0, wide])
        for (const b of [-2.6, -1.3, 0, 1.3, 2.6]) {
          const o = { x: x + c * a + s * b, z: z - s * a + c * b },
            p = { ...o };
          ctx.pushOut(p, 0, 0.25);
          if (Math.hypot(p.x - o.x, p.z - o.z) > 0.01 || ctx.heightAt(o.x, o.z, 0.2) > 0.1) return false;
        }
      return (
        !ctx.people.some(
          (q) => Math.abs(q.at[1]) < 1 && [[q.at[0], q.at[2]], ...(q.path ?? [])].some((p) => Math.hypot(p[0] - x, p[1] - z) < far),
        ) && !ctx.spots.some((q) => Math.abs(q.at[1]) < 1 && Math.hypot(q.at[0] - x, q.at[2] - z) < far)
      );
    }; // at the kerb of the drop-off, on the straight, in the direction the cars go round: never on the zebra crossing at its head
    const [ox, oz] = DROPOFF.c,
      z0 = oz - DROPOFF.len / 2 + DROPOFF.r,
      lane = DROPOFF.r - 1.25,
      C = [4, 36];
    let B = null,
      bd = 1e9,
      side = 1;
    for (const [e, z] of [
      [1, z0 + 2.7],
      [1, z0 + 16],
      [-1, z0 + 3.5],
      [-1, z0 + 21],
      [1, z0 + 23],
    ])
      if (ok(ox + e * lane, z, e > 0 ? Math.PI : 0, 2, 0.95)) {
        B = [ox + e * lane, z, e > 0 ? Math.PI : 0];
        side = -1;
        break;
      }
    if (!B)
      for (let x = -24; x < 34; x += 1)
        for (let z = 26; z < 60; z += 1)
          for (const h of [0, Math.PI / 2]) {
            const d = Math.hypot(x - C[0], z - C[1]);
            if (d < bd && !(Math.abs(x - ox) < 5.5 && Math.abs(z - (z0 - 7.6)) < 5.5) && ok(x, z, h)) {
              bd = d;
              B = [x, z, h];
            }
          }
    if (!B) return;
    const b = new Build();
    car(b, '#3e7f86', true);
    const m = b.mesh(painted({}, 0.4));
    m.position.set(B[0], 0, B[1]);
    m.rotation.y = B[2];
    ctx.scene.add(m);
    ctx.rbox(B[0], B[1], 1.75, 4.1, B[2], 0, 1.25);
    const s = Math.sin(B[2]),
      c = Math.cos(B[2]),
      door = [B[0] + c * 1.5 * side, 0, B[1] - s * 1.5 * side];
    ctx.spot({
      id: 'p-car',
      at: side < 0 ? [B[0], 0, B[1]] : door,
      r: side < 0 ? 2.75 : 2,
      /* at the kerb it is reached from every side, also from the road */ text: 'Drive to Stef',
      when: () => ready(),
      act: () => go(),
    });
    ctx.placeName?.('stefcar', "Dad's car, to Stef");
    ctx.place('stefcar', ...door, 0);
    G.drive.at = door;
  });
  return {};
}
