// Photo mode: the camera leaves the head. Turn, move, zoom, poses and dances, real depth of field (many pictures from slightly different places, averaged), frames, an album.
import { DANCES } from '../body/dances.js';
export const part = { kind: 'feature', order: 50 };
export default function (G) {
  const { env, F } = G,
    { ctx, ui, P } = env,
    { cl, pick } = G.R,
    { el, icon, iconButton, button } = ui,
    KEY = 'leme-album',
    MAX = 18,
    V3 = env.camera.position.constructor,
    at = new V3(),
    dir = new V3(),
    right = new V3(),
    upv = new V3(),
    eye = new V3();
  const POSES = [
      ['stand', 'Just stand'],
      ['wave', 'Wave'],
      ['laugh', 'Laugh'],
      ['highfive', 'High five'],
      ['phone', 'On the phone'],
      ['jump', 'In the air'],
      ['startled', 'Shock'],
      ['angry', 'Not amused'],
      ['talk', 'Explaining'],
      ['fall', 'On the floor'],
    ],
    FRAMES = [
      ['Plain', 'plain'],
      ['Print', 'print'],
      ['Panel', 'panel'],
      ['Film', 'film'],
    ];
  G.dances = DANCES.length;
  let on = null;
  const album = () => {
      try {
        return JSON.parse(localStorage.getItem(KEY)) ?? [];
      } catch {
        return [];
      }
    },
    keep = (L) => {
      while (L.length) {
        try {
          localStorage.setItem(KEY, JSON.stringify(L));
          return true;
        } catch {
          L.pop(); /* full: the oldest goes */
        }
      }
      try {
        localStorage.removeItem(KEY);
      } catch {
        /* no storage */
      }
      return false;
    };
  G.album = album;
  const size = () => {
    const port = innerHeight > innerWidth,
      k = port ? 3 / 4 : 4 / 3;
    let h = innerHeight * (port ? 0.62 : 0.92),
      w = h * k;
    const most = innerWidth * (port ? 0.92 : 0.62);
    if (w > most) {
      w = most;
      h = w / k;
    }
    return { w: Math.round(w), h: Math.round(h), k };
  };

  function open() {
    if (env.mode !== 'walk' || env.busy || on) return;
    env.letGo();
    env.photo = true;
    env.mode = 'photo';
    for (const m of env.marks) m.visible = false;
    ctx.hands?.letGo?.();
    const yaw = env.yaw;
    at.set(P.x, P.y + 1.15, P.z);
    on = {
      yaw: yaw,
      pitch: 0.12,
      dist: innerHeight > innerWidth ? 3.6 : 3,
      fov: innerHeight > innerWidth ? 60 : 46,
      blur: 3,
      pose: 'wave',
      frame: 'print',
      h: yaw + Math.PI,
      still: 0,
      n: 0,
      acc: null,
      t: 0,
      tab: 0,
    };
    const H = document.getElementById('mg'),
      pts = new Map();
    let pin = 0,
      mid = null;
    const view = el('canvas', { class: 'cam-view', 'aria-hidden': 'true' }),
      crop = el('div', { class: 'cam-crop', 'aria-hidden': 'true' }),
      chips = (L, get, set) =>
        el(
          'div',
          { class: 'cam-chips' },
          L.map(([v, t]) =>
            el(
              'button',
              {
                type: 'button',
                'aria-pressed': get() === v,
                onclick: (e) => {
                  set(v);
                  [...e.currentTarget.parentNode.children].forEach((b) => b.setAttribute('aria-pressed', b === e.currentTarget));
                  env.sfx('tick');
                  moved();
                },
              },
              t,
            ),
          ),
        );
    const TABS = [
        [
          'Pose',
          () =>
            chips(
              [...POSES, ...DANCES.map((d) => ['d:' + d.id, d.name])],
              () => on.pose,
              (v) => (on.pose = v),
            ),
        ],
        [
          'Lens',
          () =>
            el(
              'div',
              { class: 'cam-lens' },
              ui.slider('Blur behind', {
                min: 0,
                max: 10,
                value: on.blur,
                format: (v) => (v ? String(v) : 'Off'),
                on: (v) => {
                  on.blur = v;
                  moved();
                },
              }),
              ui.slider('Zoom', {
                min: 20,
                max: 84,
                value: 104 - on.fov,
                format: (v) => `${Math.round(12 / Math.tan(((104 - v) * Math.PI) / 360))} mm`,
                on: (v) => {
                  on.fov = 104 - v;
                  moved();
                },
              }),
            ),
        ],
        [
          'Frame',
          () =>
            chips(
              FRAMES.map(([t, v]) => [v, t]),
              () => on.frame,
              (v) => (on.frame = v),
            ),
        ],
      ],
      tray = el('div', { class: 'cam-tray' }),
      tabs = el(
        'div',
        { class: 'cam-tabs', role: 'tablist' },
        TABS.map(([t], i) => el('button', { type: 'button', role: 'tab', onclick: () => tab(i) }, t)),
      ),
      tab = (i) => {
        on.tab = i;
        tray.replaceChildren(TABS[i][1]());
        [...tabs.children].forEach((b, j) => b.setAttribute('aria-selected', i === j));
      };
    const shoot = el('button', { type: 'button', class: 'cam-shoot', 'aria-label': 'Take the photo', onclick: () => snap() }),
      last = el('button', { type: 'button', class: 'cam-last', 'aria-label': 'Album', onclick: () => book() }),
      box = el(
        'section',
        { class: 'u-cam', role: 'dialog', 'aria-label': 'Camera' },
        view,
        crop,
        el(
          'div',
          { class: 'cam-top' },
          iconButton('close', 'Leave the camera', { on: () => shut() }),
          el(
            'p',
            { class: 'cam-tip' },
            ui.touch ? 'One finger turns, two fingers move and zoom' : 'Drag to turn, right drag or WASD to move, wheel to zoom',
          ),
          iconButton('restart', 'Turn Leme', {
            on: () => {
              on.h += Math.PI / 4;
              moved();
            },
          }),
        ),
        el(
          'div',
          { class: 'cam-foot' },
          tabs,
          tray,
          el('div', { class: 'cam-row' }, last, shoot, iconButton('people', 'Everybody look here', { on: () => cheese() })),
        ),
      );
    H.dataset.scrim = 0;
    H.replaceChildren(box);
    H.hidden = false;
    on.view = view;
    on.last = last;
    on.crop = crop;
    tab(0);
    thumb();
    const keys = new Set(),
      kd = (e) => {
        if (document.getElementById('big')?.hidden === false) return;
        if (e.code === 'Escape') {
          e.preventDefault();
          return shut();
        }
        if (e.code === 'Space' && !e.repeat) {
          e.preventDefault();
          return snap();
        }
        if (/^(Key[WASDQE]|Arrow)/.test(e.code)) {
          e.preventDefault();
          keys.add(e.code);
        }
      },
      ku = (e) => keys.delete(e.code);
    on.keys = keys;
    addEventListener('keydown', kd);
    addEventListener('keyup', ku);
    const wipe = () => {
      keys.clear();
      pts.clear();
    };
    addEventListener('blur', wipe);
    const dn = (e) => {
        if (e.target.closest('button,input,.cam-foot,.cam-top')) return;
        box.setPointerCapture(e.pointerId);
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY, r: e.button === 2 });
        pin = 0;
        mid = null;
      },
      mv = (e) => {
        const q = pts.get(e.pointerId);
        if (!q) return;
        const dx = e.clientX - q.x,
          dy = e.clientY - q.y;
        q.x = e.clientX;
        q.y = e.clientY;
        if (pts.size === 1) {
          if (q.r || e.shiftKey) slide(-dx, dy);
          else {
            on.yaw -= dx * 0.006;
            on.pitch = cl(on.pitch + dy * 0.005, -0.35, 1.35);
          }
          moved();
          return;
        }
        const [a, b] = [...pts.values()],
          d = Math.hypot(a.x - b.x, a.y - b.y),
          m = [(a.x + b.x) / 2, (a.y + b.y) / 2];
        if (pin) {
          on.dist = cl(on.dist * (pin / d), 0.7, 12);
          slide(mid[0] - m[0], m[1] - mid[1]);
        }
        pin = d;
        mid = m;
        moved();
      },
      up = (e) => {
        pts.delete(e.pointerId);
        pin = 0;
        mid = null;
      };
    const slide = (x, y) => {
        const k = (on.dist / innerHeight) * 1.1;
        at.addScaledVector(right, x * k).addScaledVector(upv, y * k);
        fence();
      },
      wh = (e) => {
        on.dist = cl(on.dist * Math.exp(e.deltaY * 0.001), 0.7, 12);
        moved();
      };
    box.addEventListener('pointerdown', dn);
    box.addEventListener('pointermove', mv);
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(t, up);
    box.addEventListener('wheel', wh, { passive: true });
    on.off = () => {
      removeEventListener('keydown', kd);
      removeEventListener('keyup', ku);
      removeEventListener('blur', wipe);
      H.hidden = true;
      H.replaceChildren();
    };
  }
  const fence = () => {
      const d = Math.hypot(at.x - P.x, at.z - P.z);
      if (d > 9) {
        at.x = P.x + ((at.x - P.x) * 9) / d;
        at.z = P.z + ((at.z - P.z) * 9) / d;
      }
      at.y = cl(at.y, P.y + 0.15, P.y + 6);
    },
    moved = () => {
      if (!on) return;
      on.still = 0;
      on.n = 0;
      on.view.classList.remove('on');
    };
  function shut() {
    if (!on) return;
    on.off();
    on = null;
    env.photo = false;
    env.mode = 'walk';
    const L = env.leme;
    L.lookAt = null;
    L.g.visible = true;
    env.save();
  }
  const cheese = () => {
    let n = 0;
    for (const f of env.folk)
      if (f.p && Math.hypot(f.x - P.x, f.z - P.z) < 9 && Math.abs(f.y - P.y) < 2 && n < 6) {
        f.h = Math.atan2(env.camera.position.x - f.x, env.camera.position.z - f.z);
        env.react(f, f.p.sit ? f.o.pose : pick(['wave', 'laugh', 'highfive', 'startled']), '', 6);
        n++;
      }
    env.sfx('tick');
    G.say(n ? `${n} ${n === 1 ? 'person looks' : 'people look'} at you.` : 'Nobody is here. Brave.', 2.5);
    moved();
  };

  // ---- where the camera is; sample i of n moves it over the lens
  const place = (i = 0, n = 1) => {
    const c = env.camera,
      cp = Math.cos(on.pitch);
    dir.set(-Math.sin(on.yaw) * cp, Math.sin(on.pitch), -Math.cos(on.yaw) * cp);
    let d = 0.5;
    const ceil = ctx.ceilAt(at.x, at.z, P.y);
    for (; d < on.dist; d += 0.15) {
      eye.copy(at).addScaledVector(dir, d);
      if (ctx.blocked(eye.x, eye.y, eye.z) || eye.y > ceil - 0.2) break;
    }
    eye.copy(at).addScaledVector(dir, Math.max(0.5, Math.min(d - 0.12, on.dist)));
    eye.y = Math.max(eye.y, P.y + 0.12);
    right.set(-dir.z, 0, dir.x).normalize();
    upv.crossVectors(right, dir).negate().normalize();
    if (upv.y < 0) upv.negate();
    c.fov = on.fov;
    c.position.copy(eye);
    if (n > 1) {
      const r = Math.sqrt((i + 0.5) / n) * on.blur * 0.011,
        a = i * 2.39996;
      c.position.addScaledVector(right, Math.cos(a) * r).addScaledVector(upv, Math.sin(a) * r);
    }
    const f = focus();
    /* the plane that stays sharp goes through Leme */ c.lookAt(at);
    if (n > 1) {
      c.lookAt(eye.x - dir.x * f, eye.y - dir.y * f, eye.z - dir.z * f);
    }
    c.aspect = innerWidth / innerHeight;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  };
  const focus = () => {
    const x = P.x - eye.x,
      y = P.y + 1.3 - eye.y,
      z = P.z - eye.z;
    return Math.max(0.5, -(x * dir.x + y * dir.y + z * dir.z));
  };
  const N = env.low ? 12 : 22;
  function add(sum, k, w, h, sx, sy, sw, sh) {
    k.g.drawImage(env.canvas, sx, sy, sw, sh, 0, 0, w, h);
    const d = k.g.getImageData(0, 0, w, h).data;
    for (let i = 0; i < sum.length; i++) sum[i] += d[i];
  }
  const canvas2 = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return { c, g: c.getContext('2d', { willReadFrequently: true }) };
    },
    write = (sum, n, k, w, h) => {
      const m = k.g.createImageData(w, h),
        d = m.data;
      for (let i = 0; i < sum.length; i++) d[i] = sum[i] / n;
      k.g.putImageData(m, 0, 0);
    };

  // ---- the shutter
  const thumb = () => {
    const p = album()[0];
    on.last.replaceChildren(p ? el('img', { src: p.s, alt: '' }) : icon('camera'));
  };
  function snap() {
    if (!on || on.busy) return;
    on.busy = true;
    env.sfx('snap');
    const s = size(),
      W0 = env.canvas.width,
      k = W0 / innerWidth,
      r = on.crop.getBoundingClientRect(),
      sx = r.left * k,
      sy = r.top * k,
      w = s.k < 1 ? 480 : 640,
      h = Math.round(w / s.k),
      n = on.blur ? N : 1,
      q = canvas2(w, h),
      sum = new Float32Array(w * h * 4);
    for (let i = 0; i < n; i++) {
      place(i, n);
      env.pic.draw();
      add(sum, q, w, h, sx, sy, r.width * k, r.height * k);
    }
    write(sum, n, q, w, h);
    place();
    const pic = framed(q.c, w, h),
      cap = `${env.WEEK[env.S.day][0]}, ${env.clock(env.S.min)}. ${env.where(P)?.t ?? 'Outside'}`,
      small = canvas2(Math.round(pic.width * 0.62), Math.round(pic.height * 0.62));
    small.g.drawImage(pic, 0, 0, small.c.width, small.c.height);
    const L = album();
    L.unshift({ s: small.c.toDataURL('image/jpeg', 0.74), t: cap, w: env.S.week });
    L.length = Math.min(L.length, MAX);
    const ok = keep(L);
    F().album = L.length;
    G.hooks.on('photo');
    const c = env.camera;
    let who = 0;
    for (const f of env.folk)
      if (f.p && Math.hypot(f.x - P.x, f.z - P.z) < 10) {
        const v = new V3(f.x, f.y + 1.3, f.z).project(c);
        if (v.z < 1 && Math.abs(v.x) < 0.7 && Math.abs(v.y) < 0.8) {
          G.friends?.on?.('photo', f);
          who++;
        }
      }
    if (G.pay && who && on.first !== who) {
      on.first = who;
      env.fx({ sanity: Math.min(3, who) });
    }
    const F0 = document.getElementById('flash');
    F0?.animate([{ opacity: 1 }, { opacity: 0 }], 380);
    thumb();
    on.last.classList.remove('pop');
    void on.last.offsetWidth;
    on.last.classList.add('pop');
    if (!ok) G.say('The album could not be saved here. The photo stays until you leave.', 4);
    on.busy = false;
    moved();
  }
  /** Print: white border and a line of text. Panel: a drawing sheet with its title block. Film: a strip. */
  function framed(src, w, h) {
    const T1 = `${env.where(P)?.t ?? 'SUTD'}`,
      T2 = `Week ${env.S.week}, ${env.WEEK[env.S.day][0]}`,
      k = canvas2(w, h),
      font = (z, b = 700) => `${b} ${z}px Archivo, Inter, Arial, sans-serif`,
      F1 = on.frame;
    const make = (W, H, x, y) => {
        k.c.width = W;
        k.c.height = H;
        return () => k.g.drawImage(src, x, y);
      },
      g = k.g;
    if (F1 === 'plain') {
      k.g.drawImage(src, 0, 0);
      return k.c;
    }
    if (F1 === 'print') {
      const b = 22,
        draw = make(w + b * 2, h + b * 2 + 48, b, b);
      g.fillStyle = '#fffdf6';
      g.fillRect(0, 0, k.c.width, k.c.height);
      draw();
      g.fillStyle = '#1f2629';
      g.font = font(22, 650);
      g.textBaseline = 'middle';
      g.fillText(`${T1}`, b + 2, h + b + 36);
      g.textAlign = 'right';
      g.fillStyle = '#535d60';
      g.fillText(T2, w + b - 2, h + b + 36);
      return k.c;
    }
    if (F1 === 'film') {
      const b = 44,
        draw = make(w + 12, h + b * 2, 6, b);
      g.fillStyle = '#17130f';
      g.fillRect(0, 0, k.c.width, k.c.height);
      draw();
      g.fillStyle = '#efe7d6';
      for (let x = 12; x < k.c.width - 12; x += 34)
        for (const y of [8, k.c.height - 26]) {
          g.beginPath();
          g.roundRect(x, y, 18, 18, 4);
          g.fill();
        }
      g.fillStyle = '#ee7233';
      g.font = font(13);
      g.fillText(`LEME 400    ${12 + ((F().n.photo ?? 0) % 24)}A`, 16, 40);
      return k.c;
    }
    const b = 26,
      foot = 84,
      draw = make(w + b * 2, h + b + foot, b, b);
    g.fillStyle = '#faf8f1';
    g.fillRect(0, 0, k.c.width, k.c.height);
    draw();
    g.strokeStyle = g.fillStyle = '#1f2629';
    g.lineWidth = 2;
    g.strokeRect(8, 8, k.c.width - 16, k.c.height - 16);
    const y = h + b + 14;
    g.font = font(24, 850);
    g.textBaseline = 'top';
    g.fillText('THE LEME TOWER', b, y);
    g.font = font(16, 600);
    g.fillText(`${T1}. ${T2}. Scale 1:1, roughly`, b, y + 30);
    g.beginPath();
    g.arc(w + b - 24, y + 22, 18, 0, 7);
    g.stroke();
    g.beginPath();
    g.moveTo(w + b - 24, y);
    g.lineTo(w + b - 16, y + 34);
    g.lineTo(w + b - 24, y + 27);
    g.lineTo(w + b - 32, y + 34);
    g.fill();
    return k.c;
  }
  async function book() {
    const L = album();
    if (!L.length) {
      G.say('The album is empty. The big button.', 2.5);
      return;
    }
    let s;
    const pickd = await env.board({
      title: 'Album',
      sub: `${L.length} of ${MAX}`,
      cls: 'u-album',
      body: el(
        'div',
        { class: 'cam-grid' },
        L.map((p, i) =>
          el('button', { type: 'button', 'aria-label': p.t, onclick: () => s.close(String(i)) }, el('img', { src: p.s, alt: '' })),
        ),
      ),
      foot: [button('Back', { kind: 'main', value: 'x' })],
      open: (q) => (s = q),
    });
    const p = L[+pickd];
    if (pickd === null || !p) return;
    const r = await env.board({
      title: 'Photo',
      sub: p.t,
      cls: 'u-album',
      body: el('img', { class: 'cam-big', src: p.s, alt: p.t }),
      foot: [button('Throw away', { value: 'del' }), button('Keep', { kind: 'main', value: 'ok' })],
    });
    if (r === 'del') {
      L.splice(+pickd, 1);
      keep(L);
      if (!L.length)
        try {
          localStorage.removeItem(KEY);
        } catch {
          /* fine */
        }
      if (on) thumb();
    }
    return book();
  }
  G.photo = {
    open,
    book,
    get on() {
      return on;
    },
    snap,
    shut,
  };

  return {
    frame(dt) {
      if (!on) return;
      const L = env.leme,
        k = on.keys;
      if (k.size) {
        const s = dt * 2.2,
          a = (n) => (k.has(n) ? 1 : 0),
          x = a('KeyD') + a('ArrowRight') - a('KeyA') - a('ArrowLeft'),
          z = a('KeyW') + a('ArrowUp') - a('KeyS') - a('ArrowDown'),
          y = a('KeyE') - a('KeyQ');
        at.x += (Math.sin(on.yaw) * z - Math.cos(on.yaw) * x) * s;
        at.z += (Math.cos(on.yaw) * z + Math.sin(on.yaw) * x) * s;
        at.y += y * s;
        fence();
        moved();
      }
      const hold = on.n > 0 && on.n < N;
      on.hold = hold;
      if (!hold) {
        on.t += dt;
        const D = on.pose.startsWith('d:');
        L.dance = D ? on.pose.slice(2) : L.dance;
        L.pose = D ? 'dance' : on.pose;
        L.g.position.set(P.x, P.y + 0.03 + (on.pose === 'jump' ? 0.42 : 0), P.z);
        L.g.rotation.y = on.h + (L.spin ?? 0);
        const a = Math.atan2(eye.x - P.x, eye.z - P.z) - on.h;
        L.lookAt = cl(Math.atan2(Math.sin(a), Math.cos(a)), -1, 1);
        L.step(dt, 0);
        ctx.hands?.figure?.(L, dt);
        G.hooks.figure(L, dt);
      }
      L.g.visible = true;
      const s = size(),
        r = on.crop;
      if (r.dataset.s !== `${s.w} ${s.h}`) {
        r.dataset.s = `${s.w} ${s.h}`;
        r.style.setProperty('--w', s.w + 'px');
        r.style.setProperty('--h', s.h + 'px');
      }
      on.still += dt;
    },
    view() {
      if (!on) return false;
      const run = on.blur > 0 && on.still > 0.35 && !on.pose.startsWith('d:') && !on.busy;
      if (!run) {
        on.n = 0;
        place();
        return true;
      }
      if (on.n >= N) {
        place();
        return true;
      }
      if (!on.n) {
        const w = Math.min(900, innerWidth),
          h = Math.round((w * innerHeight) / innerWidth);
        if (!on.acc || on.acc.w !== w || on.acc.h !== h) {
          on.acc = { w, h, k: canvas2(w, h), sum: new Float32Array(w * h * 4) };
          on.view.width = w;
          on.view.height = h;
          on.view2 = on.view.getContext('2d');
        }
        on.acc.sum.fill(0);
      }
      place(on.n, N);
      return true;
    },
    /** After the picture is on the canvas: one more layer for the soft background. */
    drawn() {
      if (!on || on.busy || !on.acc || !(on.blur > 0 && on.still > 0.35) || on.n >= N || on.pose.startsWith('d:')) return;
      const a = on.acc;
      add(a.sum, a.k, a.w, a.h, 0, 0, env.canvas.width, env.canvas.height);
      on.n++;
      if (on.n === N) {
        write(a.sum, N, a.k, a.w, a.h);
        on.view2.drawImage(a.k.c, 0, 0);
        on.view.classList.add('on');
      }
    },
    still: () => !!on?.hold,
  };
}
