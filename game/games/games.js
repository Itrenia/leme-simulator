// The mini-games. Each one is async (c, ...) => score 0..1, or null when the player walks away.
// c = { stage(s | null), sfx(name), quick } ; a stage is { scene, camera, update(dt) } drawn instead of the campus.
import * as T from '../engine/three.module.min.js';
import { painted, Build, clamp } from '../engine/kit.js';
import { person, paperModel, CARD } from '../body/people.js';
import { frame, result, el, row, icon, meter, gauge, choices, button, key } from '../engine/ui.js';
const $ = (h) => {
    const t = document.createElement('template');
    t.innerHTML = h.trim();
    return t.content.firstChild;
  },
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  shuffle = (a) =>
    a
      .map((x) => [Math.random(), x])
      .sort((p, q) => p[0] - q[0])
      .map((x) => x[1]);
/** The frame, the header, the progress and the way out are ui.frame; see docs/UI.md. A big button for a thumb; the press itself is heard on the whole screen. */
const hold = (text, name, k, cls = 'any') => {
  const b = button(text, { icon: name });
  b.classList.add('u-hold', ...cls.split(' '));
  const q = k && key(k);
  if (q) b.prepend(q);
  return b;
};
/** Runs f(dt) every frame until it returns something; also ends when the player leaves. */
function run(left, f) {
  return new Promise((res) => {
    let last = performance.now(),
      on = true;
    left.then(() => {
      on = false;
      res(null);
    });
    const step = (t) => {
      if (!on) return;
      const r = f(Math.min(0.05, (t - last) / 1000));
      last = t;
      if (r !== undefined) {
        on = false;
        res(r);
      } else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
/** Press and release anywhere in the game, or the space bar. A lost touch counts as released. */
function press(f, down, up = () => {}) {
  const el = f.el.parentElement,
    held = (v) => f.el.toggleAttribute('data-held', v),
    dn = down,
    u0 = up;
  down = (e) => {
    held(true);
    dn(e);
  };
  up = (e) => {
    held(false);
    u0(e);
  };
  let id = null;
  const d = (e) => {
      if (e.target.closest?.('.u-leave')) return;
      e.preventDefault();
      id = e.pointerId;
      down(e);
    },
    pu = (e) => {
      if (e.type === 'blur' || e.pointerId === id) {
        id = null;
        up(e);
      }
    },
    kd = (e) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        down(e);
      }
    },
    ku = (e) => e.code === 'Space' && up(e);
  el.addEventListener('pointerdown', d);
  addEventListener('pointerup', pu);
  addEventListener('pointercancel', pu);
  addEventListener('blur', pu);
  addEventListener('keydown', kd);
  addEventListener('keyup', ku);
  return () => {
    el.removeEventListener('pointerdown', d);
    removeEventListener('pointerup', pu);
    removeEventListener('pointercancel', pu);
    removeEventListener('blur', pu);
    removeEventListener('keydown', kd);
    removeEventListener('keyup', ku);
  };
}
const verdict = (f, c, s, lines) => {
  c.sfx(s > 0.6 ? 'good' : s > 0.3 ? 'ok' : 'bad');
  return result(f, s, lines);
};

// ---- kopi: hear the order, pull the cup
const ORDERS = [
  ['Kopi', 'coffee condensed'],
  ['Kopi-O', 'coffee sugar'],
  ['Kopi-O kosong', 'coffee'],
  ['Kopi-C', 'coffee evap sugar'],
  ['Kopi-C kosong', 'coffee evap'],
  ['Kopi peng', 'coffee condensed ice'],
  ['Kopi-O kosong peng', 'coffee ice'],
  ['Kopi-C peng', 'coffee evap sugar ice'],
  ['Teh', 'tea condensed'],
  ['Teh-O peng', 'tea sugar ice'],
  ['Teh-C', 'tea evap sugar'],
  ['Teh-C kosong peng', 'tea evap ice'],
  ['Yuan yang', 'coffee tea condensed'],
];
const PARTS = [
  ['coffee', 'Coffee', '#4a2c1c'],
  ['tea', 'Tea', '#a4532a'],
  ['condensed', 'Sweet milk', '#f3e3b8'],
  ['evap', 'Evap milk', '#f7f2e4'],
  ['sugar', 'Sugar', '#ffffff'],
  ['ice', 'Ice', '#cfe9f2'],
];
export async function kopi(c) {
  const f = frame({
    title: 'Uncle Lim Kopi',
    how: 'Plain kopi or teh comes with sweet milk. O: no milk, add sugar. C: evap milk, add sugar. Kosong: no sugar. Peng: ice.',
  });
  let good = 0;
  const orders = shuffle(ORDERS).slice(0, 3);
  for (let i = 0; i < 3; i++) {
    const [name, need] = orders[i],
      on = new Set(),
      say = el('p', { class: 'u-say' }, `\u201c${['Boss,', 'Next one,', 'Last one,'][i]} `, el('b', {}, name), '!\u201d'),
      cup = $(
        `<svg class="cup" viewBox="0 0 120 130" aria-hidden="true"><defs><clipPath id="cup"><path d="M22 14h66l-6 92a8 8 0 0 1-8 7H36a8 8 0 0 1-8-7z"/></clipPath></defs><g clip-path="url(#cup)"><rect width="120" height="130" fill="#fffdf6"/><g class="fill"></g></g><path d="M22 14h66l-6 92a8 8 0 0 1-8 7H36a8 8 0 0 1-8-7z" fill="none" stroke="#1f2629" stroke-width="3"/><path d="M87 32c22-3 22 36-3 38" fill="none" stroke="#1f2629" stroke-width="5"/></svg>`,
      ),
      fill = cup.querySelector('.fill'),
      go = button('Serve', { kind: 'main', disabled: true });
    f.progress(i / 3, `Order ${i + 1} of 3`);
    const draw = () => {
      const liq = PARTS.filter(([k]) => on.has(k) && k !== 'sugar' && k !== 'ice');
      let y = 113,
        s = '';
      const h = liq.length ? 82 / Math.max(2, liq.length) : 0;
      for (const [k, , col] of [...liq].sort((a) => (a[0] === 'condensed' ? -1 : 1))) {
        const H = k === 'condensed' || k === 'evap' ? h * 0.6 : h * 1.15;
        y -= H;
        s += `<rect x="0" y="${y}" width="120" height="${H + 1}" fill="${col}"/>`;
      }
      if (on.has('sugar'))
        for (let q = 0; q < 9; q++)
          s += `<rect x="${36 + q * 5}" y="${106 - (q % 3) * 3}" width="3" height="3" fill="#fff" stroke="#c9b48c" stroke-width=".6"/>`;
      if (on.has('ice'))
        for (let q = 0; q < 4; q++)
          s += `<rect x="${32 + (q % 3) * 17}" y="${24 + (q % 2) * 17}" width="15" height="15" rx="3" fill="#e2f4fa" fill-opacity=".85" stroke="#8fbccb" transform="rotate(${q * 23} 40 34)"/>`;
      fill.innerHTML = s;
      go.disabled = !on.size;
    };
    const parts = PARTS.map(([k, t, col]) => {
      const dot = el('i', { class: 'dot' });
      dot.style.setProperty('--c', col);
      const b = row(t, {
        lead: dot,
        pressed: 'false',
        on: () => {
          on.has(k) ? on.delete(k) : on.add(k);
          b.setAttribute('aria-pressed', on.has(k));
          c.sfx('tick');
          draw();
        },
      });
      return b;
    });
    f.bd.replaceChildren(el('div', { class: 'kopi' }, say, cup, el('div', { class: 'u-list' }, parts)));
    f.ft.replaceChildren(go);
    if ((await Promise.race([new Promise((r) => (go.onclick = () => r(1))), f.left])) === null) {
      f.close();
      return null;
    }
    const ok = [...on].sort().join(' ') === need.split(' ').sort().join(' ');
    good += ok;
    c.sfx(ok ? 'good' : 'bad');
    say.textContent = ok
      ? pick(['\u201cSteady lah, archi student.\u201d', '\u201cWah, can come and work here.\u201d', '\u201cCorrect! You slept?\u201d'])
      : `\u201cAiyo. ${name} is ${need
          .split(' ')
          .map((k) => PARTS.find((p) => p[0] === k)[1].toLowerCase())
          .join(' + ')}.\u201d`;
    go.disabled = true;
    parts.forEach((b) => (b.disabled = true));
    if ((await Promise.race([wait(ok ? 1000 : 2300), f.left])) === null) {
      f.close();
      return null;
    }
  }
  return verdict(f, c, 0.1 + good * 0.3, [
    'Uncle Lim drinks it himself',
    'One of them was drinkable',
    'Not bad for a non-barista',
    'Uncle Lim offers you a job',
  ]);
}

// ---- laser: hold for power, keep the beam in the band while it follows the line
export async function laser(c) {
  const f = frame({
      title: 'Laser cutter',
      how: 'Hold to add power, let go to drop it. Stay in the green: too weak and it does not cut, too strong and it burns.',
    }),
    W = 540,
    H = 276,
    G = gauge(['Too weak', 'Burns']);
  f.bd.append($(`<div class="cut"><canvas width="${W * 2}" height="${H * 2}"></canvas></div>`), G);
  f.ft.append(hold('Hold for power', 'bolt', 'Space'));
  const g = f.bd.querySelector('canvas').getContext('2d');
  g.scale(2, 2);
  g.translate(-14, -12);
  const P = [
      [60, 240],
      [60, 90],
      [130, 90],
      [130, 50],
      [250, 50],
      [250, 120],
      [330, 120],
      [330, 60],
      [430, 60],
      [430, 150],
      [510, 150],
      [510, 240],
      [350, 240],
      [350, 190],
      [220, 190],
      [220, 240],
      [60, 240],
    ],
    seg = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1])),
    L = seg.reduce((a, b) => a + b, 0),
    at = (d) => {
      for (let i = 0; i < seg.length; i++) {
        if (d <= seg[i]) {
          const t = d / seg[i];
          return [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t];
        }
        d -= seg[i];
      }
      return P[0];
    };
  let firing = false,
    pow = 0.35,
    d = 0,
    good = 0,
    n = 0,
    t = 0;
  const cuts = [],
    sparks = [],
    off = press(
      f,
      () => {
        firing = true;
      },
      () => {
        firing = false;
      },
    );
  const s = await run(f.left, (dt) => {
    t += dt;
    const mid = 0.52 + Math.sin(t * 0.9) * 0.17 + Math.sin(t * 2.3) * 0.06,
      half = 0.13;
    pow = clamp(pow + (firing ? 0.85 : -0.75) * dt, 0, 1);
    if (t > 1) {
      d += (dt * L) / 17;
      const k = pow < mid - half ? 0 : pow > mid + half ? 2 : 1;
      n++;
      good += k === 1;
      const p = at(d);
      cuts.push([...p, k]);
      if (k) for (let i = 0; i < k; i++) sparks.push([p[0], p[1], (Math.random() - 0.5) * 90, -Math.random() * 90, 0.4]);
      if (n % 9 === 0) c.sfx(k === 2 ? 'burn' : k ? 'zap' : 'hum');
    }
    g.fillStyle = '#3a4246';
    g.fillRect(14, 12, W, H);
    g.fillStyle = '#d8bf95';
    g.fillRect(24, 22, 520, 256);
    g.fillStyle = 'rgba(120,80,40,.12)';
    for (let i = 0; i < 26; i++) g.fillRect(24, 26 + i * 10 + Math.sin(i * 7) * 3, 520, 1.5);
    g.strokeStyle = '#2b6cb0';
    g.lineWidth = 1;
    g.setLineDash([5, 4]);
    g.beginPath();
    P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
    g.stroke();
    g.setLineDash([]);
    g.lineCap = 'round';
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1],
        b = cuts[i];
      if (b[2] === 2) {
        g.strokeStyle = 'rgba(40,20,8,.2)';
        g.lineWidth = 11;
        g.beginPath();
        g.moveTo(a[0], a[1]);
        g.lineTo(b[0], b[1]);
        g.stroke();
      }
      g.strokeStyle = ['#a5814f', '#1f1712', '#140b06'][b[2]];
      g.lineWidth = [1, 2.4, 4][b[2]];
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
      g.stroke();
    }
    for (const q of sparks) {
      q[0] += q[2] * dt;
      q[1] += q[3] * dt;
      q[3] += 220 * dt;
      q[4] -= dt;
      if (q[4] > 0) {
        g.fillStyle = `rgba(255,${120 + q[4] * 300},60,${q[4] * 2.4})`;
        g.fillRect(q[0], q[1], 2.5, 2.5);
      }
    }
    while (sparks.length && sparks[0][4] <= 0) sparks.shift();
    const p = at(d),
      r = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 10 + pow * 16);
    r.addColorStop(0, '#fff');
    r.addColorStop(0.25, '#ff7a45');
    r.addColorStop(1, 'rgba(255,90,40,0)');
    g.fillStyle = r;
    g.beginPath();
    g.arc(p[0], p[1], 10 + pow * 16, 0, 7);
    g.fill();
    G.set(pow, mid - half, mid + half);
    f.progress(d / L, t < 1 ? 'Get ready' : `Cutting, ${Math.round((d / L) * 100)}%`);
    g.textAlign = 'left';
    if (t < 1) {
      g.font = '800 40px Archivo, Inter, Arial';
      g.fillStyle = '#1f2629';
      g.fillText('Ready...', 200, 168);
    }
    if (d >= L) return good / n;
  });
  off();
  if (s === null) {
    f.close();
    return null;
  }
  return verdict(f, c, s, ['You have invented charcoal', 'It cuts if you snap it hard', 'Clean edges. Mostly', 'So crisp it hurts']);
}

// ---- lecture: write the word down when it passes, and keep your eyes open
const WORDS = [
  [
    'tectonics',
    'phenomenology',
    'parametricism',
    'genius loci',
    'poché',
    'enfilade',
    'brise-soleil',
    'heterotopia',
    'porosity',
    'liminality',
  ],
  ['lunch', 'nap', 'aircon', 'Shopee', 'supper', 'my bed'],
];
export async function lecture(c) {
  const f = frame({
    title: 'History, Theory and Culture',
    how: 'Tap when the archi word is over the notebook. Let the daydreams pass. Every good note opens your eyes.',
  });
  f.bd.append(
    $(
      '<div class="lect"><div class="slide"><b></b></div><div class="lane"><div class="note">notebook</div></div><div class="lid t"></div><div class="lid b"></div></div>',
    ),
  );
  f.ft.append(hold('Write it down', 'check', 'Space'));
  const q = (s) => f.bd.querySelector(s),
    lane = q('.lane'),
    slide = q('.slide b');
  let eye = 0.15,
    t = 0,
    next = 0.4,
    sent = 0,
    hit = 0,
    real = 0,
    bad = 0;
  const live = [],
    TOTAL = 13;
  const topics = shuffle([
    'Le Corbusier: a machine for living in',
    'Is a duck a building? Discuss',
    'Metabolism, and not the biology one',
    'Kampung to HDB in one generation',
    'Ornament: crime or just expensive?',
  ]);
  slide.textContent = topics[0];
  const tap = () => {
    const W = lane.clientWidth,
      z = live.find((w) => !w.done && Math.abs(w.x - 0.5) < 0.13 + 30 / W);
    if (!z) {
      eye = Math.min(1, eye + 0.06);
      c.sfx('tick');
      return;
    }
    z.done = true;
    if (z.real) {
      hit++;
      eye = Math.max(0, eye - 0.3);
      z.el.classList.add('hit');
      c.sfx('note');
    } else {
      bad++;
      eye = Math.min(1, eye + 0.16);
      z.el.classList.add('miss');
      c.sfx('bad');
    }
  };
  const off = press(f, tap);
  const s = await run(f.left, (dt) => {
    t += dt;
    next -= dt;
    eye = Math.min(1, eye + dt * (0.055 + t * 0.0011));
    if (next <= 0 && sent < TOTAL) {
      const isReal = real < 9 && (TOTAL - sent <= 9 - real || Math.random() < 0.68),
        el = $(`<span>${pick(WORDS[isReal ? 0 : 1])}</span>`);
      lane.append(el);
      live.push({ el, x: 1.15, real: isReal, v: 0.34 + sent * 0.014 });
      sent++;
      real += isReal;
      next = 1.5 - sent * 0.025;
      if (sent % 4 === 0) slide.textContent = topics[(sent / 4) % 5];
    }
    for (const w of live) {
      w.x -= w.v * dt;
      w.el.style.left = w.x * 100 + '%';
    }
    const lid = Math.pow(eye, 1.3) * 52 + Math.max(0, Math.sin(t * 1.7) - 0.82) * 60 * eye;
    q('.lid.t').style.height = q('.lid.b').style.height = Math.min(51, lid) + '%';
    f.progress(sent / TOTAL, `${hit} good ${hit === 1 ? 'note' : 'notes'}`);
    if (eye >= 1) return -hit;
    if (sent === TOTAL && live.every((w) => w.x < -0.2)) return hit;
  });
  off();
  if (s === null) {
    f.close();
    return null;
  }
  const slept = s < 0 || Object.is(s, -0);
  return verdict(f, c, clamp((Math.abs(s) / 9) * (slept ? 0.6 : 1) - bad * 0.05, 0.05, 1), [
    slept ? 'You woke up. The slides did not wait' : 'Your notes say "lunch"',
    slept ? 'Dozed off, notes trail into a line' : 'Some of it went in',
    'Decent notes',
    'Your friends want a photo of these',
  ]);
}

// ---- the plotter: keep the sheet straight
export async function plot(c) {
  const f = frame({
      title: 'A1 plotter',
      how: 'The paper drifts. Hold left or right to keep the sheet between the lines until it is out.',
    }),
    W = 560,
    H = 320,
    CW = 440,
    CH = 304;
  f.bd.append($(`<canvas width="${CW * 2}" height="${CH * 2}"></canvas>`));
  const sides = [
    [-1, 'Left', 'left'],
    [1, 'Right', 'right'],
  ].map(([d, t, n]) => {
    const b = hold(t, n, d < 0 ? 'A' : 'D', 'half');
    b.dataset.d = d;
    return b;
  });
  f.ft.append(...sides);
  const g = f.bd.querySelector('canvas').getContext('2d');
  g.scale(2, 2);
  g.translate(-60, -8);
  const keys = new Set();
  sides.forEach((b) => {
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      b.dataset.down = 1;
      keys.add(+b.dataset.d);
    };
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
        () => {
          delete b.dataset.down;
          keys.delete(+b.dataset.d);
        };
  });
  const kd = (e) => {
    const d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code];
    if (d) e.type === 'keydown' ? keys.add(d) : keys.delete(d);
  };
  addEventListener('keydown', kd);
  addEventListener('keyup', kd);
  let x = 0,
    v = 0,
    t = 0,
    good = 0,
    n = 0,
    wind = 0,
    jam = 0;
  const T1 = 14,
    trail = [];
  const ink = Array.from({ length: 60 }, () => [Math.random(), Math.random(), Math.random() * 60, Math.random() < 0.5]);
  const s = await run(f.left, (dt) => {
    t += dt;
    wind = Math.sin(t * 1.1) * 70 + Math.sin(t * 2.7 + 1) * 60 * Math.min(1, t / 6);
    const push = (keys.has(1) ? 1 : 0) - (keys.has(-1) ? 1 : 0);
    v += (wind + push * 240 - v * 1.6) * dt;
    x += v * dt;
    if (Math.abs(x) > 85) {
      x = Math.sign(x) * 85;
      v *= -0.35;
      if (jam <= 0) {
        jam = 0.6;
        c.sfx('burn');
      }
    }
    jam -= dt;
    n++;
    good += clamp(1.25 - Math.abs(x) / 34, 0, 1);
    if (n % 14 === 0) {
      c.sfx('plot');
    }
    trail.push(x);
    const p = Math.min(1, t / T1),
      len = p * 212;
    g.fillStyle = '#e6e2d7';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#d3cdbf';
    g.fillRect(0, 262, W, 58);
    g.save();
    g.translate(W / 2, 74);
    g.fillStyle = 'rgba(0,0,0,.14)';
    g.fillRect(-108 + x, 5, 226, len + 5);
    for (let i = 0; i < len; i += 2) {
      const k = trail[Math.max(0, trail.length - 1 - Math.floor((i / 212) * T1 * 60 * (n / (t * 60))))] ?? x;
      g.fillStyle = '#fdfcf7';
      g.fillRect(-112 + x, i, 224, 2.6);
      g.fillStyle = '#1f2629';
      const row = Math.round((len - i) / 2);
      if (row % 26 === 0) g.fillRect(-92 + k, i, 184, 1.4);
      g.fillRect(-92 + k, i, 1.6, 2.6);
      g.fillRect(90 + k, i, 1.6, 2.6);
      for (const [a, r, w, c1] of ink)
        if (Math.abs(row - r * 106) < 1) {
          g.fillStyle = c1 ? '#ee7233' : '#1f2629';
          g.fillRect(-86 + a * 120 + k, i, w, 1.6);
        }
    }
    g.restore();
    g.strokeStyle = Math.abs(x) < 34 ? '#3aa37a' : '#c8553d';
    g.lineWidth = 3;
    g.setLineDash([8, 6]);
    for (const q of [-1, 1]) {
      g.beginPath();
      g.moveTo(W / 2 + q * 146, 82);
      g.lineTo(W / 2 + q * 146, 292);
      g.stroke();
    }
    g.setLineDash([]);
    g.fillStyle = '#2f3539';
    g.beginPath();
    g.roundRect(70, 16, 420, 62, 12);
    g.fill();
    g.fillStyle = '#11171a';
    g.fillRect(110, 66, 340, 9);
    g.fillStyle = '#ee7233';
    g.fillRect(W / 2 + x + Math.sin(t * 16) * 92 - 12, 58, 24, 17);
    f.progress(p, jam > 0 ? 'Paper jam' : `Printing, ${Math.round(p * 100)}%`);
    if (t >= T1) return good / n;
  });
  removeEventListener('keydown', kd);
  removeEventListener('keyup', kd);
  if (s === null) {
    f.close();
    return null;
  }
  return verdict(f, c, clamp(s * 1.05, 0, 1), [
    'It is a very long receipt now',
    'Crooked, but "intentional"',
    'Good enough to pin up',
    'Perfect. Nobody touch it',
  ]);
}

// ---- the model: drop floor plates on a desk at night
function deskScene(night = true) {
  const scene = new T.Scene();
  scene.background = new T.Color(night ? '#141a1e' : '#cfd6d4');
  scene.fog = new T.Fog(scene.background, 22, 48);
  const b = new Build();
  b.box('#d9d3c4', 0, -0.4, 0, 60, 0.3, 40);
  b.box('#2f7a5b', 0, -0.1, 0, 13, 0.02, 10);
  for (let i = -6; i <= 6; i++) b.box('#8cc0a5', i, -0.079, 0, 0.02, 0.004, 9.6);
  for (let i = -4; i <= 4; i++) b.box('#8cc0a5', 0, -0.079, i, 12.6, 0.004, 0.02);
  b.box('#c8ccd0', 4.6, -0.08, 3.4, 5, 0.04, 0.5, 0.35);
  b.box('#ee7233', -4.8, -0.08, 3.3, 2.1, 0.16, 0.3, -0.5);
  b.box('#d5dadd', -3.6, -0.06, 2.65, 1, 0.05, 0.22, -0.5);
  b.cyl('#c9854a', -5.2, -0.1, -3, 0.45, 1.5, 0.58, 20);
  b.cyl('#3a2418', -5.2, 1.36, -3, 0.5, 0.05, 0.5, 20);
  b.cyl('#f4f0e4', 5.6, -0.1, -2.8, 0.35, 1.1, 0.35, 16);
  b.add(new T.ConeGeometry(0.3, 0.6, 14), '#e4a73a', 5.6, 1.3, -2.8);
  for (let i = 0; i < 9; i++) b.box(CARD[i % 4], -7 + ((i * 3.7) % 14), -0.1, 4.3 + (i % 3) * 0.7, 0.5, 0.05, 0.3, i);
  scene.add(b.mesh(painted({}, 0)));
  scene.add(new T.HemisphereLight(night ? '#8fa7bd' : '#ffffff', '#5b4c3c', night ? 0.75 : 1.6));
  const k = new T.SpotLight('#ffdfae', 900, 60, 0.75, 0.6, 1.7);
  k.position.set(-7, 13, 6);
  k.castShadow = true;
  k.shadow.mapSize.set(1024, 1024);
  k.shadow.bias = -0.0006;
  k.shadow.radius = 4;
  scene.add(k, k.target);
  const r = new T.DirectionalLight('#7fb0d8', 0.8);
  r.position.set(8, 6, -8);
  scene.add(r);
  return { scene, key: k };
}
export async function build(c) {
  const f = frame({ title: 'Build the model', how: 'Tap to drop each floor. What hangs over gets sliced off.', see: true }),
    { scene, key } = deskScene(),
    cam = new T.PerspectiveCamera(38, 1, 0.1, 100),
    floors = [{ x: 0, z: 0, w: 4, d: 4 }],
    H = 0.44,
    MAX = 12;
  let model = paperModel(floors);
  scene.add(model);
  const cheer = el('b', { class: 'u-cheer' });
  f.bd.append(cheer);
  f.ft.append(hold('Drop the floor', 'drop', 'Space'));
  const count = () => {
    f.progress(floors.length / MAX, `Floor ${floors.length} of ${MAX}`);
    if (floors.length > 3) f.how('');
  };
  count();
  let cur = null,
    dir = 0,
    t = 0,
    over = null,
    perfect = 0,
    combo = 0,
    lift = 0,
    tail = 0;
  const bits = [],
    mat = painted({}, 0),
    piece = (w, d) =>
      new Build()
        .box(CARD[floors.length % 4], 0, 0, 0, w, 0.1, d)
        .box('#a9c3c6', 0, 0.1, 0, w * 0.86, H - 0.1, d * 0.86)
        .mesh(mat);
  const spawn = () => {
    const q = floors[floors.length - 1];
    dir = floors.length % 2;
    cur = { m: piece(q.w, q.d), w: q.w, d: q.d };
    cur.m.position.set(q.x, floors.length * H, q.z);
    scene.add(cur.m);
    t = 0;
  };
  spawn();
  const drop = () => {
    if (!cur || over !== null) return;
    const q = floors[floors.length - 1],
      ax = dir ? 'x' : 'z',
      sz = dir ? 'w' : 'd';
    let off = cur.m.position[ax] - q[ax];
    const left = q[sz] - Math.abs(off);
    scene.remove(cur.m);
    if (left <= 0.12) {
      cur.m.userData.v = 0;
      bits.push(cur.m);
      scene.add(cur.m);
      cur = null;
      over = floors.length;
      c.sfx('bad');
      cheer.textContent = 'Aiyo';
      return;
    }
    const n = { ...q };
    if (Math.abs(off) < 0.14) {
      perfect++;
      combo++;
      c.sfx('perfect');
      cheer.textContent = ['Clean!', 'Steady!', 'Wah!', 'Pro sia!'][Math.min(3, combo - 1)];
      if (combo > 2) n[sz] = Math.min(4, n[sz] + 0.18);
    } else {
      combo = 0;
      cheer.textContent = '';
      c.sfx('drop');
      n[sz] = left;
      n[ax] = q[ax] + off / 2;
      const o = piece(dir ? Math.abs(off) : q.w, dir ? q.d : Math.abs(off));
      o.position.set(q.x, floors.length * H, q.z);
      o.position[ax] = q[ax] + (Math.sign(off) * (q[sz] + Math.abs(off))) / 2;
      if (Math.abs(off) > 0) o.position[ax] = n[ax] + (Math.sign(off) * (left + Math.abs(off))) / 2;
      o.userData.v = 0;
      o.userData.r = Math.sign(off);
      o.userData.ax = ax;
      bits.push(o);
      scene.add(o);
    }
    floors.push(n);
    scene.remove(model);
    model.traverse((m) => m.geometry?.dispose());
    model = paperModel(floors);
    scene.add(model);
    count();
    cheer.classList.remove('pop');
    void cheer.offsetWidth;
    cheer.classList.add('pop');
    if (floors.length >= MAX) {
      cur = null;
      over = MAX;
      c.sfx('good');
    } else spawn();
  };
  const off = press(f, drop);
  c.stage({
    scene,
    camera: cam,
    update(dt) {
      t += dt;
      lift += (floors.length * H - lift) * Math.min(1, dt * 4);
      const port = innerHeight > innerWidth,
        D = (port ? 17 : 11.5) + (over !== null ? 1.5 + lift * 0.3 : 0),
        a = 0.72 + (over !== null ? (tail += dt) * 0.35 : 0);
      cam.aspect = innerWidth / innerHeight;
      cam.updateProjectionMatrix();
      cam.position.set(Math.sin(a) * D, 5.6 + lift * (over !== null ? 0.8 : 1), Math.cos(a) * D);
      cam.lookAt(0, over !== null ? lift * 0.5 : lift * 0.92 + 0.4, 0);
      key.position.y = 13 + lift;
      key.target.position.y = lift * 0.7;
      if (cur) {
        const q = floors[floors.length - 1],
          sp = 1.55 + floors.length * 0.13;
        cur.m.position[dir ? 'x' : 'z'] = q[dir ? 'x' : 'z'] + Math.cos(t * sp + (floors.length % 4 < 2 ? 0 : Math.PI)) * 4.4;
      }
      for (const b of bits) {
        b.userData.v += 13 * dt;
        if (b.position.y > -0.05) {
          b.position.y -= b.userData.v * dt;
          if (b.userData.ax) {
            b.position[b.userData.ax] += b.userData.r * dt * 1.6;
            b.rotation[b.userData.ax === 'x' ? 'z' : 'x'] += (b.userData.ax === 'x' ? -1 : 1) * b.userData.r * dt * 2.6;
          }
        }
      }
    },
  });
  const s = await run(f.left, () => {
    if (over !== null && tail > 2) {
      const q = floors[floors.length - 1],
        area = (q.w * q.d) / 16;
      return clamp((floors.length / MAX) * 0.62 + area * 0.3 + (perfect / MAX) * 0.25, 0.05, 1);
    }
  });
  off();
  if (s === null) {
    f.close();
    c.stage(null);
    return null;
  }
  const r = await verdict(f, c, s, ['Call it a pavilion', 'Tapered. Very "contextual"', 'A proper little tower', 'The studio goes quiet']);
  c.stage(null);
  return { score: r ?? s, floors };
}

// ---- the crit
const QS = [
  [
    'So. What is the concept?',
    ['It is a threshold between community and solitude', 2],
    ['It is about flow, prof', 1],
    ['Honestly? The deadline', 0],
  ],
  [
    'Where does the sun come from?',
    ['West face is shaded by fins, core sits on that side', 2],
    ['The sun path diagram is on panel two', 1],
    ['From... above', 0],
  ],
  [
    'Why this form?',
    ['The site pushed it: wind, noise, and the old rain tree', 2],
    ['I tested nine massings, this one stood up', 1],
    ['The laser cutter decided', 0],
  ],
  [
    'Where is the toilet?',
    ['Every floor, stacked, next to the riser', 2],
    ['In the core. I think', 1],
    ['The project is a critique of toilets', 0],
  ],
  [
    'How does somebody in a wheelchair arrive?',
    ['Same ramp as everybody, it is the main entrance', 2],
    ['There is a lift behind the bin centre', 0],
    ['Level access from the drop-off', 1],
  ],
  [
    'Is this a building or an object?',
    ['An object from the road, a building once you walk under it', 2],
    ['A building, there are doors', 1],
    ['It is a vibe', 0],
  ],
  [
    'What did you learn from the site?',
    ['People cut across the lawn, so the path became the plan', 2],
    ['It is hot', 1],
    ['I used Street View', 0],
  ],
  ['What would you do with one more week?', ['Test the ground floor at 1:20, that is the weak part', 2], ['More renders', 1], ['Sleep', 1]],
];
export async function crit(c, { model, panels, notes, floors, face, rules }) {
  const eyes = [...(rules?.hints ?? [])]; // rules: { start, cap, step: [bad, okay, good], hints: [friends one can look at], help: [lines] }
  const f = frame({ title: 'Final crit', see: true }),
    scene = new T.Scene();
  scene.background = new T.Color('#d9d6cd');
  const b = new Build();
  b.box('#c4bcad', 0, -0.1, 0, 16, 0.1, 14);
  b.box('#f1eee6', 0, 0, -3.4, 16, 5, 0.2);
  b.box('#e4dfd3', -6, 0, 0, 0.2, 5, 14);
  b.box('#b98a58', 2.1, 0.7, -0.15, 2.9, 0.06, 0.8, -0.9);
  for (const [x, z] of [
    [1.5, -1.2],
    [2.9, 0.8],
  ])
    b.box('#30363a', x, 0, z, 0.06, 0.7, 0.06);
  b.box('#efece4', -0.65, 0, -1.1, 0.75, 0.92, 0.75);
  scene.add(b.mesh(painted({}, 0.5)));
  scene.add(new T.HemisphereLight('#fff', '#8a7a66', 1.5));
  const sun = new T.DirectionalLight('#fff0d8', 2.6);
  sun.position.set(4, 6, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  const m = paperModel(floors.length > 1 ? floors : [{ x: 0, z: 0, w: 4, d: 4 }], 0.105);
  m.position.set(-0.65, 0.93, -1.1);
  scene.add(m);
  const art = (i) => {
    const k = document.createElement('canvas');
    k.width = 420;
    k.height = 594;
    const g = k.getContext('2d');
    g.fillStyle = i === 1 ? '#244f6b' : '#faf8f1';
    g.fillRect(0, 0, 420, 594);
    const ink = i === 1 ? '#e8f1f7' : '#1f2629';
    g.strokeStyle = g.fillStyle = ink;
    g.lineWidth = 2;
    g.font = '800 26px Archivo, Inter, Arial';
    g.fillText(['THE LEME TOWER', 'SECTION', 'SITE'][i], 28, 46);
    if (i < 2)
      floors.forEach((q, j) => {
        const y = 500 - j * 31,
          w = (i ? q.d : q.w) * 68,
          x = 210 + (i ? q.z : q.x) * 68 - w / 2;
        g.strokeRect(x, y - 27, w, 27);
        if (i) {
          g.globalAlpha = 0.4;
          g.fillRect(x + w * 0.4, y - 27, w * 0.16, 27);
          g.globalAlpha = 1;
        } else
          for (let z = 8; z < w; z += 13) {
            g.beginPath();
            g.moveTo(x + z, y - 27);
            g.lineTo(x + z, y);
            g.stroke();
          }
      });
    else {
      for (let j = 0; j < 9; j++) {
        g.beginPath();
        g.ellipse(210, 300, 40 + j * 19, 60 + j * 22, 0.4, 0, 7);
        g.globalAlpha = 0.5;
        g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = '#ee7233';
      g.fillRect(160, 250, 100, 90);
    }
    g.fillStyle = ink;
    g.fillRect(20, 502, 380, 3);
    for (let j = 0; j < 4; j++) g.fillRect(28, 530 + j * 12, 120 + ((j * 53) % 90), 3);
    const t = new T.CanvasTexture(k);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    const p = new T.Mesh(new T.PlaneGeometry(1.2, 1.7), new T.MeshStandardMaterial({ map: t, roughness: 0.9 }));
    p.position.set(-2.5 + i * 1.32, 2.0, -3.28);
    p.rotation.z = (1 - panels) * (i - 0.7) * 0.22;
    if (panels < 0.35 && i === 2) {
      p.rotation.z = -0.5;
      p.position.y = 1.4;
    }
    p.castShadow = p.receiveShadow = true;
    scene.add(p);
  };
  [0, 1, 2].forEach(art);
  const me = person(c.look ?? 'leme');
  me.g.position.set(-1.75, 0, -1.2);
  me.g.rotation.y = 1.0;
  scene.add(me.g);
  const J = [
    ['prof', 2.35, -1.4],
    [3, 2.95, -0.35],
    [6, 3.35, 0.75],
  ].map(([k, x, z]) => {
    const p = person(k);
    p.sit = true;
    p.g.position.set(x, -0.3, z);
    p.g.rotation.y = -Math.PI / 2 - 0.35;
    scene.add(p.g);
    b.p.length = 0;
    const s = new Build()
      .box('#3f6f88', x + 0.05, 0.42, z, 0.5, 0.06, 0.5)
      .cyl('#8c9296', x + 0.05, 0, z, 0.05, 0.42)
      .mesh(painted({}, 0));
    scene.add(s);
    return p;
  });
  const cam = new T.PerspectiveCamera(42, 1, 0.1, 60);
  let t = 0,
    look = 0,
    shown = 0;
  c.stage({
    scene,
    camera: cam,
    update(dt) {
      t += dt;
      shown += (look - shown) * Math.min(1, dt * 2.2);
      const port = innerHeight > innerWidth;
      const W = innerWidth,
        H = innerHeight,
        top = 80,
        end = Math.max(top + 120, f.ft.getBoundingClientRect().top || H),
        free = end - top;
      /* the room is seen between the header and the jury's paper */ cam.aspect = W / H;
      cam.fov = (2 * Math.atan(Math.max(Math.tan(((port ? 46 : 31) * Math.PI) / 360) * (H / free), 0.5 * (H / W))) * 180) / Math.PI;
      cam.setViewOffset(W, H, 0, H / 2 - (top + end) / 2, W, H);
      const a = [new T.Vector3(1.3, 1.75, port ? 5.4 : 4.4), new T.Vector3(-0.4, 1.7, 2.9)],
        l = [new T.Vector3(port ? 0.75 : 0.5, 1.05, -1.4), new T.Vector3(-0.9, port ? 0.9 : 1.2, -2.2)];
      cam.position.lerpVectors(a[0], a[1], shown);
      cam.position.x += Math.sin(t * 0.3) * 0.1;
      cam.lookAt(l[0].clone().lerp(l[1], shown));
      me.step(dt, 0);
      J.forEach((p, i) => {
        p.step(dt, 0);
        p.g.children[0].rotation.x = 0.04 + Math.sin(t * 0.7 + i * 2) * 0.03;
      });
    },
  });
  let mood = rules?.start ?? 0.3 + model * 0.28 + panels * 0.14 + notes * 0.12 + (face > 40 ? 0.03 : -0.05);
  const start = clamp(mood, 0, 1);
  const mm = meter('Jury mood', 0, { bare: true, low: 36 }),
    Q = el('p', { class: 'u-say' }),
    A = el('div');
  f.ft.append(el('div', { class: 'u-dock' }, mm, el('div', {}, el('b', { class: 'u-who' }, 'Professor'), Q), A));
  const show = () => {
    mood = clamp(mood, 0.02, rules?.cap ?? 1);
    mm.set(mood * 100);
  };
  show();
  const ask = async (q, answers, nod) => {
    Q.textContent = q;
    const best = Math.max(...answers.map((a) => a[1])),
      L = choices([
        ...answers.map((a, i) => [a[0], i, nod && a[1] === best ? { end: 'check' } : {}]),
        ...(eyes.length && !nod && answers.length > 2 ? [[`Look at ${eyes[0]}`, 'nod', { lead: 'look' }]] : []),
      ]);
    A.replaceChildren(L.el);
    const at = await Promise.race([L.picked, f.left]);
    if (at === 'nod') {
      const who = eyes.shift();
      c.sfx('note');
      f.progress(null, `${who} nods at one of them`);
      return ask(q, answers, true);
    }
    [...L.el.children].forEach((b, i) => {
      b.disabled = true;
      if (i === at) b.setAttribute('aria-pressed', 'true');
    });
    return at === null ? null : answers[at][1];
  };
  look = 1;
  if (
    (await ask(
      model > 0.75
        ? 'Good morning. Hm. That is quite a model.'
        : model > 0.4
          ? 'Good morning. I see a model. Of sorts.'
          : 'Good morning. Is the model... still coming?',
      [
        ['Good morning, professors', 1],
        ['(nod, you have no voice left)', 1],
      ],
    )) === null
  ) {
    f.close();
    c.stage(null);
    return null;
  }
  for (const l of (rules?.help ?? []).slice(0, 3)) {
    look = 0;
    if (
      (await ask(l, [
        ['Thank you, all of you', 1],
        ['(a small wave)', 1],
      ])) === null
    ) {
      f.close();
      c.stage(null);
      return null;
    }
  }
  let pts = 0;
  for (const [i, q] of shuffle(QS).slice(0, 4).entries()) {
    look = i % 2;
    f.progress(i / 4, `Question ${i + 1} of 4`);
    const v = await ask(q[0], shuffle(q.slice(1)));
    if (v === null) {
      f.close();
      c.stage(null);
      return null;
    }
    pts += v;
    mood += (rules?.step ?? [-0.11, 0.025, 0.1])[v];
    show();
    c.sfx(['bad', 'ok', 'good'][v]);
    Q.textContent = `${pick(
      [
        ['Hmm.', 'I have been teaching for thirty years.', '(writes something down for a long time)'],
        ['Okay.', 'Go on.', 'That is one way to say it.'],
        ['Yes. Good.', 'Finally, somebody who went to the site.', 'I like that. Write it down.'],
      ][v],
    )}`;
    await Promise.race([wait(1700), f.left]);
  }
  f.close();
  c.stage(null);
  return { score: clamp(mood, 0, 1), start, pts };
}
