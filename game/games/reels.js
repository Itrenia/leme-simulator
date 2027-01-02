// The phone. Endless short videos, drawn by code, and the clock that runs away while one watches.
import { clamp } from '../engine/kit.js';
import { el as make, icon, button } from '../engine/ui.js';
const pick = (a) => a[Math.floor(Math.random() * a.length)],
  TAU = Math.PI * 2,
  W = 270,
  H = 480;
const bg = (g, a, b) => {
    const q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, a);
    q.addColorStop(1, b);
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
  },
  dot = (g, x, y, r, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  },
  box = (g, x, y, w, h, c, r = 0) => {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  },
  txt = (g, s, x, y, z = 20, c = '#fff', w = 800) => {
    g.font = `${w} ${z}px Archivo, Inter, Arial, sans-serif`;
    g.textAlign = 'center';
    g.lineJoin = 'round';
    g.lineWidth = z / 4;
    g.strokeStyle = 'rgba(0,0,0,.55)';
    s.split('\n').forEach((l, i) => {
      g.strokeText(l, x, y + i * z * 1.15);
      g.fillStyle = c;
      g.fillText(l, x, y + i * z * 1.15);
    });
  };
const line = (g, p, c, w) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
  g.stroke();
};
/** A little person. a = arm swing, l = leg swing, y = feet. */
const man = (g, x, y, s, top, a = 0, l = 0, hair = '#1c1a1b') => {
  line(
    g,
    [
      [x, y - 52 * s],
      [x - 9 * s - l * 9, y - 26 * s],
      [x - 9 * s - l * 14, y],
    ],
    '#39404a',
    11 * s,
  );
  line(
    g,
    [
      [x, y - 52 * s],
      [x + 9 * s + l * 9, y - 26 * s],
      [x + 9 * s + l * 14, y],
    ],
    '#39404a',
    11 * s,
  );
  box(g, x - 16 * s, y - 100 * s, 32 * s, 54 * s, top, 10 * s);
  for (const k of [-1, 1])
    line(
      g,
      [
        [x + k * 15 * s, y - 92 * s],
        [x + k * (28 + a * 8) * s, y - (76 + a * 22 * k) * s],
        [x + k * (24 + a * 16) * s, y - (60 + a * 58) * s],
      ],
      '#dfae88',
      8 * s,
    );
  dot(g, x, y - 116 * s, 15 * s, '#e3b48e');
  g.fillStyle = hair;
  g.beginPath();
  g.arc(x, y - 119 * s, 16 * s, Math.PI, TAU);
  g.fill();
  dot(g, x - 5 * s, y - 115 * s, 1.7 * s, '#222');
  dot(g, x + 5 * s, y - 115 * s, 1.7 * s, '#222');
};
const cat = (g, x, y, s, c, t) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y - 20 * s, 30 * s, 20 * s, 0, 0, TAU);
  g.fill();
  dot(g, x + 24 * s, y - 40 * s, 15 * s, c);
  for (const k of [14, 34]) {
    g.beginPath();
    g.moveTo(x + (k - 6) * s, y - 48 * s);
    g.lineTo(x + k * s, y - 64 * s);
    g.lineTo(x + (k + 6) * s, y - 48 * s);
    g.fill();
  }
  line(
    g,
    [
      [x - 28 * s, y - 20 * s],
      [x - 46 * s, y - 34 * s + Math.sin(t * 4) * 8],
      [x - 42 * s, y - 56 * s + Math.sin(t * 4) * 12],
    ],
    c,
    7 * s,
  );
  dot(g, x + 19 * s, y - 42 * s, 2 * s, '#1b2a1e');
  dot(g, x + 30 * s, y - 42 * s, 2 * s, '#1b2a1e');
};
// [tag, account, caption, likes, draw(g, t), sanity]
const R = [
  [
    'craft',
    'foam.cutter.daily',
    'one blade, no tears',
    '1.2M',
    (g, t) => {
      bg(g, '#dfe8ea', '#b7c8cc');
      const c = (t * 42) % 200;
      box(g, 35, 210, 200, 110, '#8fc7e8', 6);
      box(g, 35 + c, 205, 3, 122, '#fff');
      g.save();
      g.translate(235 - c * 0.06, 320);
      g.rotate(-0.0009 * c);
      box(g, -200 + c, -110, 200 - c, 110, '#7bb6da', 4);
      g.restore();
      box(g, 20 + c, 140, 34, 75, '#e4a73a', 8);
      txt(g, 'so satisfying', 135, 100, 24);
    },
    3,
  ],
  [
    'cat',
    'studio.cat.sg',
    'he has notes on the massing',
    '884K',
    (g, t) => {
      bg(g, '#e9dcc3', '#c9a877');
      const f = Math.min(1, (t % 4) / 2.6);
      for (let i = 0; i < 6; i++) {
        g.save();
        g.translate(190, 340 - i * 24);
        if (f > 0.9) {
          g.translate(i * 9 * (f - 0.9) * 9, i * 18 * (f - 0.9) * 8);
          g.rotate(i * 0.12 * (f - 0.9) * 10);
        }
        box(g, -28, -22, 56, 20, i % 2 ? '#f1ede3' : '#d8bf95', 2);
        g.restore();
      }
      cat(g, 40 + f * 95, 342, 1.2, '#33363a', t);
      box(g, 0, 342, W, 140, '#8a6b4e');
      txt(g, 'final model,\n11:58 pm', 135, 90, 25);
    },
    5,
  ],
  [
    'archi',
    'archi.with.aidan',
    'day in my life as an archi student (realistic!!)',
    '402K',
    (g, t) => {
      const k = Math.floor(t / 1.1) % 4;
      bg(
        g,
        ...[
          ['#ffd9a8', '#ff9a76'],
          ['#cfe6f5', '#8fb6d0'],
          ['#e6d6f5', '#b397d0'],
          ['#1a2040', '#0b0f22'],
        ][k],
      );
      man(g, 135, 400, 1.6, '#f4f4f0', Math.abs(Math.sin(t * 5)), 0);
      txt(g, ['5 am: journaling', '7 am: matcha run', '10 am: model done!', '9 pm: 8 hours sleep'][k], 135, 110, 25);
    },
    -4,
  ],
  [
    'archi',
    'rhino.crash.asmr',
    'wait for it',
    '2.1M',
    (g, t) => {
      box(g, 0, 0, W, H, '#20262a');
      box(g, 18, 120, 234, 190, '#b9c0c3', 6);
      for (let i = 0; i < 7; i++)
        line(
          g,
          [
            [40 + i * 28, 290],
            [70 + i * 22, 150],
          ],
          '#8a9499',
          1,
        );
      const k = t % 5;
      if (k < 2.6) {
        g.save();
        g.translate(135, 225);
        g.rotate(t);
        box(g, -30, -30, 60, 60, '#ee7233', 4);
        g.restore();
        txt(g, 'unsaved since 2 pm', 135, 90, 22);
      } else {
        box(g, 45, 180, 180, 82, '#f6f6f4', 6);
        txt(g, 'Not responding', 135, 214, 17, '#fff');
        txt(g, 'NOOOOO', 135, 400, 44, '#ffd27a');
      }
    },
    -3,
  ],
  [
    'food',
    'chickenrice.uncle',
    '4.50 only. sound on',
    '3.4M',
    (g, t) => {
      bg(g, '#7a3b28', '#3a1a12');
      dot(g, 135, 300, 105, '#f4f1e8');
      g.fillStyle = '#efe3bf';
      g.beginPath();
      g.ellipse(100, 300, 48, 38, 0, 0, TAU);
      g.fill();
      for (let i = 0; i < 7; i++) box(g, 130 + i * 9, 262 + Math.abs(i - 3) * 3, 7, 70, i % 2 ? '#f3dfb8' : '#e8c78e', 3);
      const k = Math.abs(Math.sin(t * 6));
      g.save();
      g.translate(215, 215 - k * 60);
      g.rotate(-0.4);
      box(g, -10, -50, 60, 78, '#c9d0d2', 4);
      box(g, 8, -98, 16, 52, '#4a2c1c', 5);
      g.restore();
      if (k < 0.2) txt(g, 'TOK', 70, 170, 40, '#ffd27a');
    },
    4,
  ],
  [
    'craft',
    'wheel.throwing',
    'centre yourself, literally',
    '560K',
    (g, t) => {
      bg(g, '#d9cdbb', '#9c8a74');
      const h = 70 + Math.sin(t * 0.8) * 35;
      g.fillStyle = '#b5694a';
      g.beginPath();
      g.moveTo(85, 340);
      g.bezierCurveTo(60, 340 - h * 0.6, 110, 340 - h, 95 + Math.sin(t) * 10, 340 - h * 1.6);
      g.lineTo(175 - Math.sin(t) * 10, 340 - h * 1.6);
      g.bezierCurveTo(160, 340 - h, 210, 340 - h * 0.6, 185, 340);
      g.fill();
      for (let i = 0; i < 6; i++)
        line(
          g,
          [
            [82 + ((t * 90 + i * 30) % 90), 330 - i * 13],
            [100 + ((t * 90 + i * 30) % 84), 330 - i * 13],
          ],
          '#ffffff30',
          3,
        );
      box(g, 40, 340, 190, 14, '#4a4038', 6);
    },
    4,
  ],
  [
    'home',
    'tinyhomes.tokyo',
    '3 sqm. 4 people. 1 dream',
    '1.9M',
    (g, t) => {
      bg(g, '#f1ece0', '#d5cbb7');
      const k = (Math.sin(t * 1.4) + 1) / 2;
      box(g, 55, 130, 160, 250, '#fff', 4);
      box(g, 65, 140 + k * 60, 140, 26, '#4f9c93', 4);
      box(g, 65, 330 - k * 50, 140, 34, '#e4a73a', 4);
      box(g, 65 + k * 80, 230, 60, 44, '#b98a58', 4);
      txt(g, 'the bed is the\nkitchen is the door', 135, 80, 21);
      txt(g, '$1.4M', 135, 430, 34, '#8ff0bd');
    },
    1,
  ],
  [
    'gym',
    'liftwithmarcus',
    'your thesis is not heavy. THIS is heavy',
    '740K',
    (g, t) => {
      bg(g, '#30363c', '#15181b');
      const k = Math.abs(Math.sin(t * 1.8));
      man(g, 135, 400, 1.7, '#ee7233', k, 0);
      const y = 300 - k * 75;
      line(
        g,
        [
          [45, y],
          [225, y],
        ],
        '#c9ccca',
        7,
      );
      for (const x of [45, 225]) box(g, x - 9, y - 34, 18, 68, '#4a6a7a', 4);
      txt(g, 'ONE MORE', 135, 90, 32);
    },
    -1,
  ],
  [
    'plane',
    'changi.spotters',
    'go around!! at 02C',
    '95K',
    (g, t) => {
      bg(g, '#ffb27a', '#5b5f94');
      const x = -60 + ((t * 85) % 390),
        y = 210 + Math.sin(t * 2) * 6 + Math.max(0, 80 - Math.abs(x - 150)) * 0.5;
      g.save();
      g.translate(x, y);
      g.rotate(-0.12);
      box(g, -55, -8, 110, 17, '#f4f3ef', 9);
      g.fillStyle = '#dfe3e3';
      g.beginPath();
      g.moveTo(-6, 4);
      g.lineTo(-34, 34);
      g.lineTo(12, 5);
      g.fill();
      g.fillStyle = '#ee7233';
      g.beginPath();
      g.moveTo(-54, -4);
      g.lineTo(-64, -36);
      g.lineTo(-36, -6);
      g.fill();
      g.restore();
      box(g, 0, 380, W, 100, '#2e3a34');
      for (let i = 0; i < 9; i++) box(g, i * 34 - ((t * 60) % 34), 404, 18, 4, '#fff');
    },
    2,
  ],
  [
    'dance',
    'epd.but.make.it.dance',
    'we should be soldering',
    '310K',
    (g, t) => {
      bg(g, '#d6c3f0', '#7e68b0');
      for (let i = 0; i < 3; i++)
        man(g, 60 + i * 75, 400, 1.15, ['#ee7233', '#4f9c93', '#f0b63f'][i], Math.sin(t * 6 + i * 0.4), Math.cos(t * 6 + i * 0.4));
      txt(g, 'POV: the group chat\nsaid "quick meeting"', 135, 90, 21);
    },
    2,
  ],
  [
    'craft',
    'concrete.poetry',
    'in situ. no patching',
    '1.1M',
    (g, t) => {
      bg(g, '#c9cfd1', '#8b9396');
      const k = (t % 6) / 6;
      box(g, 45, 160, 180, 240, '#b98a58');
      box(g, 57, 172, 156, 216, '#6e6257');
      box(g, 57, 388 - 216 * Math.min(1, k * 1.4), 156, 216 * Math.min(1, k * 1.4), '#a9a8a2');
      if (k < 0.72)
        line(
          g,
          [
            [135, 90],
            [135 + Math.sin(t * 8) * 3, 388 - 216 * k * 1.4],
          ],
          '#a9a8a2',
          18,
        );
      else for (let i = 0; i < 6; i++) dot(g, 85 + (i % 2) * 100, 210 + Math.floor(i / 2) * 65, 4, '#7d7c77');
    },
    4,
  ],
  [
    'archi',
    'profsaidwhat',
    '"interesting" (derogatory)',
    '221K',
    (g, t) => {
      bg(g, '#e8e3d6', '#c2baa6');
      man(g, 95, 400, 1.7, '#1d1f22', 0.15, 0, '#a9a6a2');
      const k = Math.floor(t / 1.5) % 3;
      box(g, 100, 105, 158, 88, '#fff', 14);
      txt(g, ['Hm.', 'Where is\nthe toilet?', 'I had this\nin 1994.'][k], 179, 140, 22, '#ffd27a');
    },
    -2,
  ],
  [
    'animal',
    'mynah.wars',
    'canteen level 2, 12.40 pm',
    '677K',
    (g, t) => {
      bg(g, '#d7e6d3', '#9ab38f');
      box(g, 60, 330, 150, 16, '#f6f3ea', 8);
      box(g, 100, 312, 70, 20, '#efe3bf', 10);
      for (const k of [-1, 1]) {
        const x = 135 + k * (58 + Math.sin(t * 9 + k) * 16),
          y = 300 - Math.abs(Math.sin(t * 7 + k)) * 36;
        g.fillStyle = '#3b2c25';
        g.beginPath();
        g.ellipse(x, y, 24, 16, k * 0.4, 0, TAU);
        g.fill();
        dot(g, x - k * 22, y - 14, 11, '#1b1716');
        g.fillStyle = '#f0b63f';
        g.beginPath();
        g.moveTo(x - k * 30, y - 18);
        g.lineTo(x - k * 44, y - 12);
        g.lineTo(x - k * 30, y - 9);
        g.fill();
      }
      txt(g, 'round 2. FIGHT', 135, 110, 28);
    },
    4,
  ],
  [
    'quote',
    'mindset.architects',
    'save this for later',
    '58K',
    (g, t) => {
      bg(g, '#ff9f6b', '#43366f');
      dot(g, 135, 300 + Math.sin(t * 0.5) * 10, 48, '#ffe2ad');
      box(g, 0, 330, W, 150, '#2b2550');
      txt(g, 'you did not come\nthis far to only\nscroll this far', 135, 130, 25);
    },
    -5,
  ],
  [
    'ad',
    'software.guru.official',
    'Sponsored',
    '12',
    (g, t) => {
      bg(g, '#1450c8', '#0a2a70');
      txt(g, 'LEARN BIM IN\n7 MINUTES', 135, 130, 32, '#ffe45c');
      man(g, 135, 420, 1.3, '#fff', 0.8, 0);
      if (Math.sin(t * 6) > 0) box(g, 50, 220, 170, 44, '#ffe45c', 22);
      txt(g, 'ENROL NOW', 135, 249, 20);
    },
    -3,
  ],
  [
    'friend',
    'your.studio.mate',
    'finished!! going home before midnight lol',
    '34',
    (g, t) => {
      bg(g, '#263238', '#101619');
      for (let i = 0; i < 14; i++) box(g, 95 + (i % 3), 380 - i * 17, 80 - i * 2, 14, i % 2 ? '#f1ede3' : '#c79f6b', 2);
      dot(g, 135 + Math.sin(t) * 40, 90, 70, '#ffe2ad22');
      txt(g, 'model done', 135, 90, 26);
    },
    -8,
  ],
];
const DM = [
  ['Studio group', 'eh who took the steel ruler'],
  ['Ma', 'Have you eaten? Sleep early.'],
  ['Section leader', 'Pin up moved EARLIER, see email'],
  ['Groupmate', 'you said "5 more min" 40 min ago'],
  ['Landlord of your brain', 'Go outside.'],
  ['Fab Lab booking', 'Your slot starts in 10 minutes'],
  ['Roommate', 'are you still up??'],
];
const CM = [
  'need this energy for crit',
  'why am i here at this hour',
  'the way i GASPED',
  'tag a friend who should be working',
  'bro forgot the toilet',
  'sound on or you miss it',
  'who sent me this',
  'me instead of my section drawing',
  'first',
  'algorithm knows too much',
];
/** c = { sfx }, S = the save. Returns { reels, minutes, sanity, energy }. */
export function doomscroll(c, S, night) {
  return new Promise((done) => {
    const host = document.getElementById('mg'),
      side = (c, name, word) => make('button', { class: c, type: 'button', 'aria-label': word }, icon(name), make('span', {}, word)),
      el = make(
        'section',
        { class: 'u-phone', role: 'dialog', 'aria-label': 'Your phone' },
        make(
          'div',
          { class: 'scr' },
          make('canvas', { width: 540, height: 960 }),
          make('header', {}, make('b', { class: 'pt' }), make('span', {}, 'Reelz'), icon('battery')),
          make('div', { class: 'side' }, side('lk', 'heart', 'Like'), side('sv', 'mark', 'Save')),
          make('footer', {}, make('b'), make('p'), make('em')),
          make('div', { class: 'dm', hidden: true }, make('b'), make('span')),
          make('div', { class: 'love' }, icon('heart')),
        ),
        make('div', { class: 'ctl' }, button('Put it down', { icon: 'close' }), button('Next reel', { kind: 'main' })),
      );
    host.dataset.scrim = 1;
    host.replaceChildren(el);
    host.hidden = false;
    const q = (s) => el.querySelector(s),
      g = q('canvas').getContext('2d');
    g.scale(2, 2);
    const taste = (S.taste ??= {}),
      start = S.min;
    let cur = null,
      old = null,
      slide = 1,
      n = 0,
      t = 0,
      liked = false,
      over = false,
      last = performance.now(),
      next = 4 + Math.random() * 4,
      dm = 0,
      seen = [],
      san = 0,
      sinceNag = 0;
    const choose = () => {
      const pool = R.filter((r) => !seen.slice(-7).includes(r));
      let sum = 0;
      const w = pool.map((r) => (sum += 1 + (taste[r[0]] ?? 0) * 0.9));
      const k = Math.random() * sum;
      return pool[w.findIndex((x) => x >= k)] ?? pick(pool);
    };
    const show = () => {
      old = cur && { r: cur, t };
      cur = choose();
      seen.push(cur);
      n++;
      t = 0;
      slide = old ? 0 : 1;
      liked = false;
      q('.lk').classList.remove('on');
      q('.lk span').textContent = cur[3];
      q('footer b').textContent = '@' + cur[1];
      q('footer p').textContent = cur[2];
      q('footer em').textContent = '"' + pick(CM) + '"';
      const f = n < 6 ? 1 : n < 14 ? 0.35 : -0.25,
        gain = cur[5] > 0 ? cur[5] * f : cur[5] * 0.6;
      san += gain;
      S.sanity = clamp(S.sanity + gain, 0, 100);
      S.min += 2 + Math.random() * 3 + Math.min(6, n * 0.25);
      S.energy = clamp(S.energy - 0.25 - (night ? 0.5 : 0), 0, 100);
      if (n > 1) c.sfx('tick');
      sinceNag++;
    };
    const like = () => {
      if (liked) return;
      liked = true;
      taste[cur[0]] = Math.min(6, (taste[cur[0]] ?? 0) + 1);
      q('.lk').classList.add('on');
      const b = q('.love');
      b.classList.remove('go');
      void b.offsetWidth;
      b.classList.add('go');
      c.sfx('note');
    };
    const quit = () => {
        if (over) return;
        over = true;
        removeEventListener('keydown', key);
        host.hidden = true;
        host.replaceChildren();
        done({ reels: n, minutes: Math.round(S.min - start), sanity: Math.round(san) });
      },
      key = (e) => {
        if (/^(ArrowDown|Space|KeyS|ArrowUp)$/.test(e.code)) {
          e.preventDefault();
          if (!e.repeat) show();
        }
        if (e.code === 'KeyL') like();
        if (e.code === 'Escape') quit();
      };
    addEventListener('keydown', key);
    let y0 = null,
      tap = 0;
    const scr = q('.scr');
    scr.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('button')) {
        y0 = e.clientY;
        scr.setPointerCapture(e.pointerId);
      }
    });
    scr.addEventListener('pointercancel', () => (y0 = null));
    scr.addEventListener('pointerup', (e) => {
      if (y0 === null) return;
      const d = y0 - e.clientY;
      y0 = null;
      if (d > 36) show();
      else if (Math.abs(d) < 10) {
        const now = performance.now();
        if (now - tap < 330) like();
        tap = now;
      }
    });
    scr.addEventListener(
      'wheel',
      (() => {
        let w = 0;
        return (e) => {
          const now = performance.now();
          if (e.deltaY > 8 && now - w > 420) {
            w = now;
            show();
          }
        };
      })(),
      { passive: true },
    );
    q('.ctl [data-kind=main]').onclick = show;
    q('.ctl [data-kind=plain]').onclick = quit;
    q('.lk').onclick = like;
    q('.sv').onclick = (e) => {
      e.currentTarget.classList.toggle('on');
      c.sfx('tick');
    };
    show();
    const clock = () => {
      const m = S.min,
        h = Math.floor(m / 60) % 24;
      return `${h % 12 || 12}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
    };
    const frame = (now) => {
      if (over) return;
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      t += dt;
      if (slide < 1) slide = Math.min(1, slide + dt * 4.6);
      const e = 1 - (1 - slide) ** 3;
      g.clearRect(0, 0, W, H);
      if (old && slide < 1) {
        g.save();
        g.translate(0, -e * H);
        old.r[4](g, old.t);
        g.restore();
      }
      g.save();
      g.translate(0, (1 - e) * H);
      g.beginPath();
      g.rect(0, 0, W, H);
      g.clip();
      cur[4](g, t);
      g.restore();
      const sh = g.createLinearGradient(0, H - 130, 0, H);
      sh.addColorStop(0, 'rgba(0,0,0,0)');
      sh.addColorStop(1, 'rgba(0,0,0,.72)');
      g.fillStyle = sh;
      g.fillRect(0, H - 130, W, 130);
      box(g, 0, H - 3, W * Math.min(1, (t % 7) / 7), 3, '#fff');
      q('.pt').textContent = clock();
      dm -= dt;
      if (dm <= 0) q('.dm').hidden = true;
      if ((next -= dt) < 0) {
        next = 11 + Math.random() * 9;
        const m = pick(DM);
        q('.dm b').textContent = m[0];
        q('.dm span').textContent = m[1];
        q('.dm').hidden = false;
        dm = 3.6;
        c.sfx('ok');
      }
      if (S.min > 26 * 60 + 40) return quit();
      if (n >= 22 && sinceNag >= 22) {
        sinceNag = 0;
        q('.dm b').textContent = 'Your wrist';
        q('.dm span').textContent = `That was ${n} reels. I am going numb.`;
        q('.dm').hidden = false;
        dm = 5;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
