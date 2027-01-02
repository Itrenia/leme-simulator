// Driving at the Ubi centre, the part one sees and touches: the car on the real roads, wheel and pedals, the examiner's words, the little map.
// The rules and the physics are in feat_ubi_car.js, the place in feat_ubi_world.js.
import * as T from '../../engine/three.module.min.js';
import { Build, LOW } from '../../engine/kit.js';
import { show } from '../../features/feat_scene.js';
import { world, plan } from './feat_ubi_world.js';
import { makeCar, makeTraffic, makeWalker, makeExam, makeBot, MID } from './feat_ubi_car.js';
import { car as shape } from '../../features/feat_drive.js';

const hyp = Math.hypot,
  cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const CSS = `
.ubi-hud{position:fixed;inset:0;pointer-events:none;z-index:4;color:#fff;font-weight:700;font-variant-numeric:tabular-nums}
.ubi-hud>*{position:absolute}
.ubi-map{left:10px;top:74px;border-radius:10px}
.ubi-top{right:10px;top:74px;background:rgba(20,28,32,.8);border-radius:10px;padding:6px 10px;text-align:right;max-width:46vw;line-height:1.25}
.ubi-top small{display:block;font-weight:500;opacity:.85}
.ubi-dash{left:50%;transform:translateX(-50%);bottom:calc(var(--ubi-dock,120px) + 10px);background:rgba(20,28,32,.8);border-radius:999px;padding:5px 14px;display:flex;gap:12px;align-items:center;white-space:nowrap}
.ubi-sig{opacity:.25}.ubi-sig.on{opacity:1;color:#7dff9a}
.ubi-gear{background:#fff;color:#14201c;border-radius:6px;padding:0 7px}.ubi-gear.r{background:#ffcf4a}
.ubi-wheel{left:14px;bottom:calc(var(--ubi-dock,120px) + 10px);width:54px;height:54px;border:5px solid rgba(255,255,255,.85);border-radius:50%;background:rgba(20,28,32,.45)}
.ubi-wheel:before{content:'';position:absolute;left:50%;top:-5px;width:6px;height:14px;margin-left:-3px;background:#ffcf4a;border-radius:2px}
.ubi-line{left:50%;transform:translateX(-50%);top:56px;width:max-content;max-width:54vw;background:rgba(20,28,32,.82);border-radius:10px;padding:5px 10px;font-weight:600;font-size:.8rem;line-height:1.25;text-align:center}
.ubi-stop{inset:0;display:grid;place-items:center;font-size:clamp(3rem,18vw,9rem);font-weight:900;background:rgba(200,20,20,.5);opacity:0;transition:opacity .08s}
.ubi-stop.on{opacity:1}
.ubi-keys{display:grid;grid-template-columns:1fr 1fr 1fr 1.5fr 1.5fr;gap:6px;touch-action:none;user-select:none;-webkit-user-select:none}
.ubi-keys button{min-height:3.1rem;min-width:0;padding:0 .3rem;touch-action:none}
.ubi-keys button.on{filter:brightness(1.35)}
@media (max-height:500px) and (orientation:landscape){.ubi-map{top:58px}.ubi-top{top:58px}.ubi-keys button{min-height:2.6rem}}`;
const HEAD = (h) => [-Math.sin(h), -Math.cos(h)];

export default function (G) {
  const { env } = G,
    { ui } = env;
  /** mode: 'lesson', 'test', 'free', or 'watch' (the instructor drives the whole route and one looks on). Gives back what feat_ubi.js reads, or null. */
  async function drive(mode = 'lesson') {
    if (!document.getElementById('ubi-css'))
      document.head.append(Object.assign(document.createElement('style'), { id: 'ubi-css', textContent: CSS }));
    const W = world(),
      R = W.route(),
      watch = mode === 'watch',
      rules = watch ? 'lesson' : mode,
      h = G.hour(),
      night = h > 19.2 || h < 6.6,
      p0 = R.at(5);
    const car = makeCar(W, p0[0], p0[1], Math.atan2(-p0[2], -p0[3])),
      C = car.C,
      zb = W.zebras.find((q) => q.w.id === '4389') ?? W.zebras[0],
      walker = makeWalker(zb),
      X = makeExam(W, R, rules, car, walker, zb);
    const U = (G.ubi ??= {});
    let seed = (Date.now() % 9973) + 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
      traffic = makeTraffic(W, watch ? 0 : (U.cars ?? (LOW ? 3 : 5)), rnd, [p0[0], p0[1]]) /* he shows it on an empty circuit */,
      bot = makeBot(W, R, car, X, walker, () => traffic.things()),
      poles = W.poles.map((q) => [q[0], q[1], 0.1, 'pole']);
    const keys = new Set(),
      touch = { gas: 0, brake: 0, steer: null };
    let high = false,
      ended = false,
      said = [],
      hold = 0,
      blink = 0,
      camH = C.h,
      camD = 7.4,
      camY = 3.4,
      camK = 1,
      camL = 0,
      frame = 0,
      did = 0,
      marks = 0,
      me,
      look,
      hud,
      els = {},
      guide = [],
      ring,
      auntie,
      keyL,
      mapBase,
      mapXY,
      lineEl,
      idle = '';
    const sig = (d) => {
        X.sig = X.sig === d ? 0 : d;
        env.sfx('tick');
      },
      gear = () => {
        if (Math.abs(C.v) > 0.6) {
          env.sfx('bad');
          said.push('Stop first, then change gear.');
          return;
        }
        C.gear = -C.gear;
        env.sfx('tick');
      };
    const kd = (e) => {
      if (!/^(Arrow(Up|Down|Left|Right)|Key[WASDRQEC]|Space)$/.test(e.code)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      keys.add(e.code);
      if (e.code === 'KeyR') gear();
      if (e.code === 'KeyQ') sig(1);
      if (e.code === 'KeyE') sig(-1);
      if (e.code === 'KeyC') high = !high;
    };
    const ku = (e) => keys.delete(e.code),
      away = () => keys.clear(), // no keyup comes while another window is in front
      pd = (e) => {
        if (e.target.closest?.('button,.u-head,header,a')) return;
        touch.steer = { id: e.pointerId, x0: e.clientX, v: 0 };
      },
      pm = (e) => {
        if (touch.steer?.id === e.pointerId) touch.steer.v = cl(-(e.clientX - touch.steer.x0) / 72, -1, 1);
      },
      pu = (e) => {
        if (touch.steer?.id === e.pointerId) touch.steer = null;
      };
    addEventListener('keydown', kd, true);
    addEventListener('keyup', ku, true);
    addEventListener('blur', away);
    addEventListener('pointerdown', pd);
    addEventListener('pointermove', pm);
    addEventListener('pointerup', pu);
    addEventListener('pointercancel', pu);
    const input = () => {
      if (watch || U.auto) return bot.tick();
      const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0);
      return {
        gas: k('KeyW', 'ArrowUp') || touch.gas,
        brake: k('KeyS', 'ArrowDown') || keys.has('Space') ? 1 : touch.brake,
        steer: touch.steer ? touch.steer.v : k('KeyA', 'ArrowLeft') - k('KeyD', 'ArrowRight'),
        quick: !!touch.steer,
      };
    };
    U.now = () => ({ C, X, car, R, W, traffic, walker, mode, keys, touch });
    try {
      return await show(env, {
        title: mode === 'test' ? 'Practical test' : mode === 'free' ? 'Free practice' : watch ? 'The instructor drives' : 'Circuit lesson',
        bg: night ? '#0f1624' : '#bcd6e6',
        from: [p0[0], 4, p0[1] + 8],
        aim: [p0[0], 1, p0[1]],
        fov: 56,
        far: 760,
        wide: 0.5,
        build(q) {
          const sc = q.sc,
            mesh = (f, sh = true) => {
              const b = new Build();
              f(b);
              return b.mesh(q.M, sh);
            };
          sc.fog = new T.Fog(night ? '#0f1624' : '#bcd6e6', 150, 700);
          q.sky(night ? '#8fa3cc' : '#ffffff', night ? '#262a30' : '#8c8f78', night ? 0.95 : 1.25);
          keyL = q.key(night ? '#aebfe6' : '#fff0d2', night ? 0.8 : 2.3, 30, 60, 22, LOW ? 26 : 34);
          sc.add(keyL.target);
          look = W.build(q, night);
          // my car: white, a sign on the roof, lamps that work
          me = new T.Group();
          me.add(
            mesh((b) => {
              shape(b, '#eceeeb');
              b.rbox('#f4f2ea', 0, 1.28, 0.25, 0.62, 0.2, 0.3, 0.04)
                .box('#2f6f9e', 0, 1.3, 0.09, 0.5, 0.16, 0.02)
                .box('#2f6f9e', 0, 1.3, 0.41, 0.5, 0.16, 0.02);
            }),
          );
          const lampM = (c) => new T.MeshBasicMaterial({ color: c }),
            bar = (m, x, y, z, w = 0.3, hh = 0.1) => {
              const o = new T.Mesh(new T.BoxGeometry(w, hh, 0.04), m);
              o.position.set(x, y, z);
              me.add(o);
              return o;
            };
          els.brake = lampM('#501512');
          bar(els.brake, -0.62, 0.6, 2.02);
          bar(els.brake, 0.62, 0.6, 2.02);
          els.rev = lampM('#555');
          bar(els.rev, 0, 0.42, 2.03, 0.3, 0.08);
          els.sl = lampM('#4a3208');
          els.sr = lampM('#4a3208');
          for (const z of [-2.01, 2.02]) {
            bar(els.sl, -0.78, 0.5, z, 0.12, 0.1);
            bar(els.sr, 0.78, 0.5, z, 0.12, 0.1);
          }
          if (night) {
            const s = new T.SpotLight('#fff0cc', 70, 46, 0.55, 0.6, 1.2);
            s.position.set(0, 0.9, -1.6);
            s.target.position.set(0, 0, -16);
            me.add(s, s.target);
          }
          sc.add(me);
          // the other learners
          const COL = ['#eceeeb', '#c9d3d8', '#e9e2c9'],
            proto = COL.map((c) =>
              mesh((b) => {
                shape(b, c);
                b.rbox('#f4f2ea', 0, 1.28, 0.25, 0.62, 0.2, 0.3, 0.04).box('#2f6f9e', 0, 1.3, 0.09, 0.5, 0.16, 0.02);
              }),
            );
          for (const [i, c] of traffic.cars.entries()) {
            const m = i < 3 ? proto[i] : new T.Mesh(proto[i % 3].geometry, proto[i % 3].material);
            m.castShadow = true;
            sc.add(m);
            c.m = m;
          }
          for (let i = traffic.cars.length; i < 3; i++) proto[i].geometry.dispose();
          // arrows on the road and a ring where to put the car
          const tri = new T.BufferGeometry();
          tri.setAttribute(
            'position',
            new T.Float32BufferAttribute([0, 0, -0.9, -0.7, 0, 0.5, 0, 0, 0.15, 0, 0, -0.9, 0, 0, 0.15, 0.7, 0, 0.5], 3),
          );
          const gm = new T.MeshBasicMaterial({ color: '#63f08f', transparent: true, opacity: 0.8, depthWrite: false });
          for (let i = 0; i < (rules === 'free' ? 0 : 6); i++) {
            const m = new T.Mesh(tri, gm);
            m.renderOrder = 2;
            sc.add(m);
            guide.push(m);
          }
          ring = new T.Mesh(
            new T.RingGeometry(0.9, 1.25, 28).rotateX(-Math.PI / 2),
            new T.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: 0.8, depthWrite: false }),
          );
          ring.visible = false;
          ring.renderOrder = 2;
          sc.add(ring);
          auntie = q.add(env.person({ like: 'auntie3' }), walker.x, 0, walker.z, 0, 'stand');
        },
        tick(dt, t, q) {
          frame++;
          dt = Math.min(dt, 0.1) * (U.fast ?? 1);
          // the world moves on, in small steps
          const n = Math.max(1, Math.ceil(dt / 0.021)),
            d = dt / n;
          let inp = null;
          for (let i = 0; i < n && !ended; i++) {
            inp = input();
            if (X.hold > 0) inp = { ...inp, gas: 0, brake: 1 };
            walker.tick(d);
            traffic.tick(d, X.t, car.body());
            const things = poles.concat(traffic.things());
            if (walker.on) things.push([walker.x, walker.z, 0.4, 'walker']);
            const ev = car.step(d, inp, things);
            X.tick(d, inp, ev);
            for (const e of ev) {
              env.sfx(e[0] === 'strike' ? 'bad' : 'drop');
              navigator.vibrate?.(e[0] === 'strike' ? 40 : 90);
              hold = 0.25;
            }
          }
          if (X.did > did) {
            did = X.did;
            env.sfx('good');
          }
          if (X.marks.length > marks) {
            marks = X.marks.length;
            env.sfx('bad');
          }
          said.push(...X.lines.splice(0));
          // the cars
          const f = car.fwd(),
            c = car.centre();
          hold = Math.max(0, hold - dt);
          me.position.set(c[0] + Math.sin(t * 70) * hold * 0.1, C.y, c[1]);
          me.rotation.set(C.pitch, C.h, -C.steer * cl(C.v / 9, -1, 1) * 0.035, 'YXZ');
          for (const k of traffic.cars) {
            k.m.position.set(k.x, 0, k.z);
            k.m.rotation.y = k.h;
          }
          blink = (blink + dt) % 0.8;
          const on = blink < 0.4,
            braking = (inp?.brake ?? 0) > 0.05 || X.hold > 0;
          els.brake.color.set(braking ? '#ff2a1c' : '#501512');
          els.rev.color.set(C.gear < 0 ? '#ffffff' : '#555');
          els.sl.color.set(X.sig > 0 && on ? '#ffb020' : '#4a3208');
          els.sr.color.set(X.sig < 0 && on ? '#ffb020' : '#4a3208');
          auntie.g.position.set(walker.x, 0, walker.z);
          auntie.g.rotation.y = Math.atan2(walker.dir[0], walker.dir[1]);
          auntie.pose = walker.moving ? 'walk' : 'stand';
          auntie.v = walker.moving ? 1.25 : 0;
          for (const ax of [0, 1]) {
            const s = W.lamp(ax, X.t);
            look.lamps[ax + 'r'].color.set(s === 'r' ? '#ff3b2a' : '#3a1210');
            look.lamps[ax + 'a'].color.set(s === 'a' ? '#ffb020' : '#3a2a08');
            look.lamps[ax + 'g'].color.set(s === 'g' ? '#35ff7a' : '#0f2b18');
          }
          // the way to go
          const st = X.ST[X.cur],
            lot = st && W.lots[st.id];
          for (const [i, m] of guide.entries()) {
            const s = X.prog + 7 + i * 6 + ((t * 5) % 6),
              g = R.at(s),
              w = g[4],
              off = w && w.k === 'road' && !w.o && w.l !== 3 ? w.hw * 0.5 : 0,
              x = g[0] + g[3] * off,
              z = g[1] - g[2] * off;
            m.visible = s < R.L - 1 && !X.over && !(lot && X.zone);
            m.position.set(x, W.height(x, z) + 0.07, z);
            m.rotation.y = Math.atan2(-g[2], -g[3]);
          }
          ring.visible = !!lot && !X.over;
          if (lot) {
            ring.position.set(lot.x, 0.08, lot.z);
            ring.material.opacity = 0.55 + Math.sin(t * 5) * 0.3;
            ring.scale.setScalar(1 + Math.sin(t * 5) * 0.08);
          }
          // the camera: behind and above; from high up when reversing or parking
          const up = high || C.gear < 0 || !!X.zone,
            tall = innerHeight > innerWidth;
          let dh = C.h - camH;
          dh = Math.atan2(Math.sin(dh), Math.cos(dh));
          camH += dh * Math.min(1, dt * (up ? 2 : 3.4));
          const k = Math.min(1, dt * 2.5);
          camD += ((up ? 4.4 : 7.4) * (tall ? 1.25 : 1) - camD) * k;
          camY += ((up ? 13.5 : 3.4) * (tall ? 1.15 : 1) - camY) * k;
          const b = HEAD(camH),
            a = up ? 0.8 : 5;
          let near = 1,
            lift = 0;
          for (const s of [1, 0.75, 0.55, 0.4, 0.28]) {
            near = s;
            if (!W.indoors(c[0] - b[0] * camD * s, c[1] - b[1] * camD * s)) break;
            if (s === 0.28) lift = 9;
          }
          camK += ((near < 1 ? near : 1) - camK) * Math.min(1, dt * (near < camK ? 12 : 2));
          camL += (lift - camL) * Math.min(1, dt * 5);
          q.cam.position.set(c[0] - b[0] * camD * camK, C.y + camY + camL + (1 - camK) * 2.2, c[1] - b[1] * camD * camK);
          q.cam.lookAt(c[0] + b[0] * a, C.y + 0.8, c[1] + b[1] * a);
          keyL.position.set(c[0] + 26, 58, c[1] + 20);
          keyL.target.position.set(c[0], 0, c[1]);
          if (frame % 3 === 0) paint(t);
        },
        async play(q) {
          env.sfx('ok');
          q.text(
            watch
              ? 'He drives the whole test, by the book. Watch the wheel.'
              : ui.touch
                ? 'Slide a thumb on the picture to steer. Pedals below.'
                : 'W gas, S brake, A and D steer. R reverse gear, Q and E signals, C camera from above.',
          );
          const dock = document.querySelector('#mg .u-dock');
          lineEl = dock?.querySelector('.u-say');
          idle = lineEl?.textContent ?? '';
          hud = ui.el('div', { class: 'ubi-hud' });
          const sz = innerWidth < 700 || innerHeight < 500 ? 104 : 150,
            dpr = Math.min(2, devicePixelRatio || 1);
          els.map = Object.assign(document.createElement('canvas'), { className: 'ubi-map', width: sz * dpr, height: sz * dpr });
          els.map.style.width = els.map.style.height = sz + 'px';
          mapBase = Object.assign(document.createElement('canvas'), { width: sz * dpr, height: sz * dpr });
          mapXY = plan(mapBase.getContext('2d'), sz * dpr, W);
          els.top = ui.el('div', { class: 'ubi-top' });
          els.kmh = ui.el('span', {}, '0 km/h');
          els.gear = ui.el('span', { class: 'ubi-gear' }, 'D');
          els.l = ui.el('span', { class: 'ubi-sig' }, '\u25C0');
          els.r = ui.el('span', { class: 'ubi-sig' }, '\u25B6');
          els.wheel = ui.el('div', { class: 'ubi-wheel' });
          els.stop = ui.el('div', { class: 'ubi-stop' }, 'STOP!');
          hud.append(els.map, els.top, ui.el('div', { class: 'ubi-dash' }, els.l, els.kmh, els.gear, els.r), els.wheel, els.stop);
          (document.getElementById('mg') ?? document.body).append(hud);
          if (ui.touch && lineEl && innerHeight < 500 && innerWidth > innerHeight) {
            lineEl.style.display = 'none';
            els.line = ui.el('div', { class: 'ubi-line' }, idle);
            hud.append(els.line);
            lineEl = els.line; /* a phone on its side: the words go over the picture, the road keeps the height */
          }
          if (ui.touch && !watch && dock) {
            const mk = (label, kind, down, up2) => {
              const b = ui.button(label, { kind });
              b.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                b.setPointerCapture?.(e.pointerId);
                b.classList.add('on');
                down();
              });
              for (const ev of ['pointerup', 'pointercancel'])
                b.addEventListener(ev, () => {
                  b.classList.remove('on');
                  up2?.();
                });
              return b;
            };
            els.bg = mk('D', 'quiet', () => gear());
            dock.append(
              ui.el(
                'div',
                { class: 'ubi-keys' },
                mk('\u25C0', 'quiet', () => sig(1)),
                mk('\u25B6', 'quiet', () => sig(-1)),
                els.bg,
                mk(
                  'Brake',
                  'quiet',
                  () => (touch.brake = 1),
                  () => (touch.brake = 0),
                ),
                mk(
                  'Gas',
                  'main',
                  () => (touch.gas = 1),
                  () => (touch.gas = 0),
                ),
              ),
            );
          } else if (!watch && rules !== 'test' && dock) {
            const b = ui.button('Put me back on the road', { kind: 'quiet', on: () => rescue() });
            b.style.justifySelf = 'start';
            dock.append(b);
            els.back = b;
          }
          let shown = 0,
            cur = '';
          const loop = setInterval(() => {
            const now = performance.now();
            if (said.length && now - shown > (said.length > 2 ? 1300 : 2500)) {
              cur = said.shift();
              shown = now;
              if (lineEl) lineEl.textContent = cur;
            } else if (cur && now - shown > 5200) {
              cur = '';
              if (lineEl) lineEl.textContent = X.goal() ? `Next: ${X.goal().toLowerCase()}. ${idle}` : idle;
            }
            document.documentElement.style.setProperty(
              '--ubi-dock',
              Math.max(60, innerHeight - (dock?.getBoundingClientRect().top ?? innerHeight - 120)) + 'px',
            );
          }, 200);
          try {
            while (!X.over && !q.left()) await q.wait(0.15);
            const left = q.left();
            if (!left) await q.wait(X.fail ? 3.4 : 1.6);
            ended = true;
            if (watch) return null;
            const r = X.result();
            if (left && mode === 'test' && X.prog > 25) {
              r.fail = 'Got out in the middle of the test';
              r.marks.push({ n: 'F', t: r.fail });
              r.pass = false;
              return r;
            }
            return left && X.prog < 25 ? null : r;
          } finally {
            clearInterval(loop);
            hud.remove();
          }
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
      U.now = null;
    }

    /** Lessons and free practice: when stuck, back onto the route, standing still. */
    function rescue() {
      const g = R.at(Math.max(5, X.prog)),
        w = g[4],
        off = w && w.k === 'road' && !w.o && w.l !== 3 ? w.hw * 0.5 : 0;
      C.x = g[0] + g[3] * off - g[2] * MID;
      C.z = g[1] - g[2] * off - g[3] * MID;
      C.h = Math.atan2(-g[2], -g[3]);
      C.v = 0;
      C.steer = 0;
      C.gear = 1;
      C.out = -1;
      env.sfx('ok');
    }
    /** The numbers and the little map. */
    function paint(t) {
      if (!hud) return;
      els.kmh.textContent = `${Math.round(Math.abs(C.v) * 3.6)} km/h`;
      els.gear.textContent = C.gear > 0 ? 'D' : 'R';
      els.gear.classList.toggle('r', C.gear < 0);
      if (els.bg) els.bg.textContent = C.gear > 0 ? 'D' : 'R';
      const on = blink < 0.4;
      els.l.classList.toggle('on', X.sig > 0 && on);
      els.r.classList.toggle('on', X.sig < 0 && on);
      els.wheel.style.transform = `rotate(${-C.steer * 120}deg)`;
      els.stop.classList.toggle('on', X.stop && Math.sin(t * 22) > -0.3);
      const goal = X.goal();
      els.top.replaceChildren(
        rules === 'free' ? 'Free practice' : rules === 'test' ? `Demerit points: ${X.pts}` : `Lesson: ${X.pts} points`,
        ui.el('small', {}, rules === 'free' ? 'No examiner. Almost no rules.' : rules === 'test' ? `20 fail. ${goal}` : goal),
      );
      const g = els.map.getContext('2d'),
        { X: mx, Z: mz } = mapXY,
        s = els.map.width / (parseFloat(els.map.style.width) || 1);
      g.clearRect(0, 0, els.map.width, els.map.height);
      g.drawImage(mapBase, 0, 0);
      if (rules !== 'free') {
        g.strokeStyle = '#63f08f';
        g.lineWidth = 2.2 * s;
        g.beginPath();
        for (let d = 0; d <= 150; d += 6) {
          const a = R.at(X.prog + d);
          d ? g.lineTo(mx(a[0]), mz(a[1])) : g.moveTo(mx(a[0]), mz(a[1]));
        }
        g.stroke();
        const st = X.ST[X.cur],
          lot = st && W.lots[st.id];
        if (lot) {
          g.fillStyle = '#ffd84a';
          g.beginPath();
          g.arc(mx(lot.x), mz(lot.z), 3.4 * s, 0, 7);
          g.fill();
        }
      }
      g.fillStyle = '#9fb7c4';
      for (const k of traffic.cars) {
        g.beginPath();
        g.arc(mx(k.x), mz(k.z), 1.8 * s, 0, 7);
        g.fill();
      }
      const c = car.centre(),
        f = car.fwd();
      g.save();
      g.translate(mx(c[0]), mz(c[1]));
      g.rotate(Math.atan2(f[0], -f[1]));
      g.fillStyle = '#ff5a3c';
      g.strokeStyle = '#fff';
      g.lineWidth = 1.2 * s;
      g.beginPath();
      g.moveTo(0, -6 * s);
      g.lineTo(4.2 * s, 5 * s);
      g.lineTo(0, 2.6 * s);
      g.lineTo(-4.2 * s, 5 * s);
      g.closePath();
      g.fill();
      g.stroke();
      g.restore();
    }
  }
  return { drive };
}
