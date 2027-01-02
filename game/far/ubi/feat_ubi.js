// The Ubi Driving Centre, everything except the driving: the hall with the counter, the theory test, booking and paying, the slip, the licence. The driving is feat_ubi_drive.js and is always called as G.ubi.drive(mode).
import { show } from '../../features/feat_scene.js';
export const part = { kind: 'feature', order: 130 };
const FEE = { theory: 6.5, lesson: 10, test: 16, again: 8, free: 3, can: 1.4 },
  MIN = { theory: 40, lesson: 50, test: 40, free: 30 },
  OPEN = 8,
  SHUT = 21,
  ASK = 8,
  NEED = 7,
  HOURS = '8 am to 9 pm';
/** Question, the right answer, two wrong ones. The facts are checked: change the wrong answers only. */
const POOL = [
  ['On which side of the road do you keep in Singapore?', 'The left', 'The right', 'Whichever side has shade'],
  ['A road has no speed limit sign. What is the limit?', '50 km/h', '70 km/h', 'There is none until somebody complains'],
  ['A school zone, and the lights on the sign are flashing. What is the limit?', '40 km/h', '50 km/h', '60 km/h, the children are fast'],
  ['For how long do you signal before you change lane?', 'At least 3 seconds', 'One blink is enough', 'Until the song ends'],
  [
    'The light turns amber as you come to the junction. What do you do?',
    'Stop, unless you are too close to the line to stop safely',
    'Speed up. Amber means hurry',
    'Sound the horn and carry on',
  ],
  [
    'Somebody steps onto the zebra crossing ahead. What do you do?',
    'Slow down and give way',
    'Flash the headlights so that they wait',
    'Keep your speed. They saw you',
  ],
  ['When may you drive into a yellow box?', 'Only when your exit is clear', 'Whenever the light is green', 'When the car in front does'],
  ['Double yellow lines along the side of the road mean:', 'No parking at all times', 'No parking during the day', 'Parking for two cars'],
  [
    'Double yellow zigzag lines along the side of the road mean:',
    'No stopping at all times',
    'No parking at all times, stopping is fine',
    'The painter had a long day',
  ],
  [
    'How near to a fire hydrant may you park?',
    'Not within 3 metres',
    'Not within 1 metre',
    'As near as you like, with the hazard lights on',
  ],
  ['How near to a junction may you park?', 'Not within 6 metres', 'Not within 2 metres', 'On the corner, if it is quick'],
  ['How near to a bus stop may you park?', 'Not within 9 metres', 'Not within 3 metres', 'In the bay. The bus can wait'],
  ['Between which hours must the headlights be on?', '7 pm to 7 am', '8 pm to 6 am', 'Only when you cannot see the bonnet'],
  ['What is the minimum tread depth of a tyre?', '1.6 mm', '0.6 mm', '16 mm'],
  ['Who in the car must wear a seat belt?', 'Everybody, front and back', 'Only the driver', 'Only the people in front'],
  [
    'The car is moving. You hold your phone and answer one message. Is that allowed?',
    'No. It is an offence',
    'Yes, below 30 km/h',
    'Yes, if the message is short',
  ],
  [
    'An ambulance with its siren on comes up behind you. What do you do?',
    'Give way, and move left when it is safe',
    'Stop at once, wherever you are',
    'Follow it closely. The road behind it is clear',
  ],
  ['What is the limit for alcohol in 100 ml of breath?', '35 microgrammes', '80 microgrammes', 'Two beers'],
  ['What is the minimum age for a car licence?', '18', '16', '21'],
  ['For how long does a new driver show the probation plate?', 'One year', 'Six months', 'Until the car is paid off'],
  [
    'A new driver collects 13 demerit points or more in the first year. What happens?',
    'The licence is revoked',
    'A warning letter comes',
    'One more year with the plate',
  ],
  [
    'How far behind the car in front do you follow?',
    'At least two seconds',
    'One car length at any speed',
    'Close enough to read its sticker',
  ],
  ['What fails the practical test?', 'One immediate failure, or 20 demerit points', 'Only an accident', 'Greeting the examiner too warmly'],
];
const VIEW = {
  hall: [[2.9, 1.95, 6.3], [0.1, 1.15, -3], 46, 0.5],
  desk: [[1.9, 1.7, 0.2], [-0.1, 1.25, -4.2], 40, 0.42],
  sit: [[3.2, 1.75, 3.7], [6.1, 0.95, 1.75], 38, 0.4],
  door: [[-2.5, 1.6, 2.3], [-5.5, 1.25, 0.3], 38, 0.42],
  coach: [[-4.3, 1.6, 6.0], [-5.3, 1.25, 3.0], 38, 0.42],
  photo: [[-4.3, 1.6, -1.6], [-5.3, 1.25, -4.4], 36, 0.4],
  card: [[0.3, 1.62, -2.72], [0.3, 1.1, -3.22], 34, 0.34],
};
const SPOT = {
  desk: [0.35, 0, -2.5, Math.PI],
  sit: [5.6, -0.36, 1.9, Math.PI / 2, 'type'],
  door: [-4.75, 0, 0.3, -Math.PI / 2],
  coach: [-4.65, 0, 3.0, -Math.PI / 2],
  photo: [-5.3, 0, -4.35, 0],
};
export default async function (G) {
  const { env, F } = G,
    { ctx, ui, T } = env,
    pick = (a) => a[Math.floor(Math.random() * a.length)],
    mix = (a) =>
      a
        .map((x) => [Math.random(), x])
        .sort((p, q) => p[0] - q[0])
        .map((x) => x[1]),
    $ = (n) => `$${n.toFixed(2)}`,
    times = (n) => (n === 2 ? 'twice' : `${n} times`);
  const BLANK = { theory: 0, tries: 0, lessons: 0, tests: 0, day: 0, best: null };
  /** The record in the save. theory: day it was passed (0 = not yet), tries: theory tests sat, lessons and tests: taken, day: day of the licence (0 = none), best: fewest points in a passed test. */
  const rec = () => {
    const r = (F().ubi ??= {});
    for (const k in BLANK) r[k] ??= BLANK[k];
    return r;
  };
  const open = () => {
      const h = G.hour();
      return h >= OPEN - 0.25 && h < SHUT - 0.25;
    },
    shut = () => G.hour() >= SHUT || G.hour() < OPEN - 0.3,
    when = () => `Week ${env.S.week}, ${env.WEEK?.[env.S.day]?.[0] ?? 'today'}`;
  const sub = () => {
    const r = rec();
    return !open()
      ? `Closed. The counter is open ${HOURS}`
      : r.day
        ? 'Free practice on the circuit, till 9 pm'
        : r.theory
          ? 'Lessons and the test, till 9 pm'
          : `Get a driving licence. Counter open ${HOURS}`;
  };
  const group = (marks) => {
    const m = new Map();
    for (const a of marks ?? []) {
      const g = m.get(a.t) ?? { t: String(a.t), n: 0, c: 0, f: false };
      g.c++;
      if (a.n === 'F') g.f = true;
      else g.n += +a.n || 0;
      m.set(a.t, g);
    }
    return [...m.values()];
  };
  let plan = null,
    paint = false,
    inside = false;
  try {
    plan = (await import('./feat_ubi_world.js')).plan;
  } catch (e) {
    console.error('feat_ubi: no map for the poster:', e.message ?? e);
  }
  const closed = async () => {
    paint = true;
    if (!inside) G.say('The circuit is closed for repainting. Come back another day.', 4);
    return null;
  };

  // ---------------------------------------------------------------- pictures: the poster, the door, the card
  const cv = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    },
    tex = (c) => {
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    },
    FONT = (z, w = 700) => `${w} ${z}px Archivo, Inter, Arial, sans-serif`;
  let posterC = null;
  const poster = () => {
    if (posterC) return posterC;
    const c = cv(512, 600),
      g = c.getContext('2d');
    g.fillStyle = '#f4f1e6';
    g.fillRect(0, 0, 512, 600);
    g.save();
    g.translate(16, 92);
    try {
      if (!plan) throw 0;
      plan(g, 480);
    } catch {
      g.fillStyle = '#26352e';
      g.fillRect(0, 0, 480, 480);
      g.strokeStyle = '#93a0a8';
      g.lineWidth = 16;
      g.strokeRect(70, 90, 340, 300);
    }
    g.restore();
    g.fillStyle = '#1f4a3c';
    g.fillRect(0, 0, 512, 78);
    g.fillStyle = '#fff';
    g.font = FONT(34, 800);
    g.textAlign = 'center';
    g.fillText('THE CIRCUIT', 256, 38);
    g.font = FONT(17, 600);
    g.fillStyle = '#cfe0d8';
    g.fillText('Keep left. Mind the kerb. Breathe', 256, 64);
    return (posterC = c);
  };
  const doorArt = (night) => {
    const c = cv(256, 352),
      g = c.getContext('2d'),
      k = g.createLinearGradient(0, 0, 0, 230);
    k.addColorStop(0, night ? '#0e1522' : '#8fc4e6');
    k.addColorStop(1, night ? '#27324a' : '#e3f1f6');
    g.fillStyle = k;
    g.fillRect(0, 0, 256, 352);
    g.fillStyle = night ? '#1c2a22' : '#6f9a5a';
    g.fillRect(0, 205, 256, 40);
    g.fillStyle = night ? '#23272b' : '#5d6468';
    g.fillRect(0, 238, 256, 114);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 2 ? '#f2f2ee' : '#22262a';
      g.fillRect(i * 30, 232, 30, 9);
    }
    g.fillStyle = night ? '#8f9396' : '#f2f2ee';
    for (let i = 0; i < 4; i++) g.fillRect(20 + i * 66, 292, 36, 6);
    g.fillStyle = '#e9ebe8';
    g.beginPath();
    g.roundRect?.(128, 250, 92, 26, 8);
    g.fill();
    g.fillStyle = '#1c262d';
    g.fillRect(146, 240, 50, 14);
    g.fillStyle = '#16191b';
    for (const x of [146, 202]) {
      g.beginPath();
      g.arc(x, 277, 9, 0, 7);
      g.fill();
    }
    if (night) {
      g.fillStyle = '#ffe9b8';
      g.fillRect(124, 258, 8, 6);
    }
    g.fillStyle = 'rgba(255,255,255,.16)';
    g.fillRect(124, 0, 8, 352);
    return c;
  };
  /** The licence as a picture. Made up: it copies no real card. */
  function card(r, done) {
    const c = cv(640, 400),
      g = c.getContext('2d'),
      draw = (img) => {
        g.fillStyle = '#f3efe0';
        g.fillRect(0, 0, 640, 400);
        g.strokeStyle = 'rgba(47,93,80,.13)';
        g.lineWidth = 1.5;
        for (let i = 0; i < 26; i++) {
          g.beginPath();
          for (let x = 0; x <= 640; x += 16) g.lineTo(x, 70 + i * 14 + Math.sin(x / 46 + i * 0.7) * 9);
          g.stroke();
        }
        g.fillStyle = '#1f4a3c';
        g.fillRect(0, 0, 640, 74);
        g.fillStyle = '#e0b23c';
        g.fillRect(0, 74, 640, 6);
        g.fillStyle = '#fff';
        g.textAlign = 'left';
        g.font = FONT(36, 800);
        g.fillText('DRIVING LICENCE', 30, 50);
        g.font = FONT(15, 600);
        g.textAlign = 'right';
        g.fillStyle = '#cfe0d8';
        g.fillText('UBI DRIVING CENTRE', 612, 34);
        g.fillText('MOTOR CAR', 612, 56);
        g.fillStyle = '#a9c9e8';
        g.fillRect(30, 108, 168, 212);
        if (img) g.drawImage(img, 30, 108, 168, 212);
        else {
          g.fillStyle = '#51606b';
          g.beginPath();
          g.arc(114, 190, 40, 0, 7);
          g.fill();
          g.beginPath();
          g.ellipse(114, 320, 74, 70, 0, Math.PI, 0);
          g.fill();
          g.fillStyle = '#f3efe0';
          g.font = FONT(13, 700);
          g.textAlign = 'center';
          g.fillText('PHOTO AT COUNTER 2', 114, 312);
        }
        g.strokeStyle = '#1f4a3c';
        g.lineWidth = 3;
        g.strokeRect(30, 108, 168, 212);
        g.textAlign = 'left';
        const row = (y, k, v, z = 27) => {
          g.fillStyle = '#6d7a72';
          g.font = FONT(13, 700);
          g.fillText(k, 226, y);
          g.fillStyle = '#17231d';
          g.font = FONT(z, 800);
          g.fillText(v, 226, y + z + 3);
        };
        row(122, 'NAME', String(r.name ?? 'Leme').toUpperCase(), 34);
        row(184, 'LICENCE NO.', r.no ?? 'U 0000 00');
        row(240, 'PASSED', r.when ?? 'Week 1');
        row(296, 'TEST', r.pts === 0 ? 'No demerit points' : `${r.pts ?? 0} demerit ${r.pts === 1 ? 'point' : 'points'}`, 22);
        g.fillStyle = '#e8792b';
        g.beginPath();
        g.moveTo(566, 250);
        g.lineTo(612, 330);
        g.lineTo(520, 330);
        g.closePath();
        g.fill();
        g.fillStyle = '#fff';
        g.font = FONT(30, 800);
        g.textAlign = 'center';
        g.fillText('P', 566, 322);
        g.fillStyle = '#6d7a72';
        g.font = FONT(13, 600);
        g.textAlign = 'left';
        g.fillText('Probation plate for one year. 13 demerit points in that year and the licence is revoked.', 30, 366, 580);
        g.fillText('Valid in Leme Simulator only.', 30, 386);
        done?.();
      };
    draw(null);
    if (r.pic) {
      const i = new Image();
      i.onload = () => draw(i);
      i.src = r.pic;
    }
    return c;
  }
  /** A small photo of the stage, taken beside the screen: it does not touch what is shown. null when the machine cannot. */
  function shoot(q, from, at) {
    const R = env.renderer,
      W = 168,
      H = 212;
    let rt = null,
      old = null;
    try {
      rt = new T.WebGLRenderTarget(W, H);
      const c = new T.PerspectiveCamera(17, W / H, 0.1, 30),
        px = new Uint8Array(W * H * 4);
      c.position.set(...from);
      c.lookAt(...at);
      c.updateMatrixWorld();
      old = R.getRenderTarget();
      R.setRenderTarget(rt);
      R.clear();
      R.render(q.sc, c);
      R.readRenderTargetPixels(rt, 0, 0, W, H, px);
      const o = cv(W, H),
        g = o.getContext('2d'),
        im = g.createImageData(W, H),
        d = im.data;
      let sum = 0;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const s = ((H - 1 - y) * W + x) * 4,
            t = (y * W + x) * 4;
          for (let k = 0; k < 3; k++) {
            const v = Math.pow(px[s + k] / 255, 1 / 2.2) * 255;
            d[t + k] = v;
            sum += v;
          }
          d[t + 3] = 255;
        }
      if (sum < W * H * 12) return null;
      g.putImageData(im, 0, 0);
      return o.toDataURL('image/jpeg', 0.74);
    } catch (e) {
      console.error('feat_ubi: photo:', e.message ?? e);
      return null;
    } finally {
      try {
        R.setRenderTarget(old);
        rt?.dispose();
      } catch {}
    }
  }

  // ---------------------------------------------------------------- the hall
  /** E: { k: 'in' | 'lesson' | 'test' | 'free', res, first: the licence was won just now }. Gives back 'lesson' | 'test' | 'free' when the player walks to the car, else nothing. */
  async function hall(E) {
    const r = rec(),
      night = G.hour() >= 19 || G.hour() < 7,
      low = ctx.low,
      tmp = new T.Vector3();
    let me = null,
      clerk = null,
      exam = null,
      coach = null,
      view = 'hall',
      cp = null,
      ca = null,
      num = 396 + ((env.S.week * 37 + env.S.day * 11 + Math.floor(G.hour() * 6)) % 500),
      numT = 5,
      dC = null,
      dT = null,
      cardM = null,
      cardT = null,
      can = false;
    const put = (k) => {
        const [x, y, z, h, pose = 'stand'] = SPOT[k];
        me.g.position.set(x, y, z);
        me.g.rotation.y = h;
        me.pose = pose;
        me.sit = y < 0;
      },
      go = (v, at) => {
        view = v;
        if (at) put(at);
      };
    const board = () => {
      const g = dC.getContext('2d');
      g.fillStyle = '#11161a';
      g.fillRect(0, 0, 512, 160);
      g.fillStyle = '#8fa1a8';
      g.font = FONT(24);
      g.textAlign = 'left';
      g.fillText('NOW SERVING', 28, 42);
      g.fillText('COUNTER', 352, 42);
      g.fillStyle = '#ffb13b';
      g.font = FONT(88, 800);
      g.fillText(String(num).padStart(4, '0'), 22, 132);
      g.fillText('2', 384, 132);
      dT.needsUpdate = true;
    };
    const o = {
      title: 'Ubi Driving Centre',
      bg: '#20262a',
      from: VIEW.hall[0],
      aim: VIEW.hall[1],
      fov: 46,
      wide: 0.5,
      far: 60,
      build(q) {
        const b = q.b,
          GR = '#2f7a68',
          YE = '#e0b23c',
          DK = '#3b4541',
          ST = '#8c959a';
        const flat = (col, quads, map) => {
          const p = [],
            uv = [];
          for (const [a, c, d, e] of quads) {
            p.push(...a, ...c, ...d, ...a, ...d, ...e);
            uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
          }
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
          g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
          const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: col, map: map ?? null, side: T.DoubleSide }));
          q.sc.add(m);
          return m;
        };
        flat('#e3e6e2', [
          [
            [-7.2, 3.2, -5.2],
            [7.2, 3.2, -5.2],
            [7.2, 3.2, 6.3],
            [-7.2, 3.2, 6.3],
          ],
        ]);
        flat(
          '#ffffff',
          [-2.9, 0.4, 3.7].flatMap((z) =>
            [-4.2, 0, 4.2].map((x) => [
              [x - 0.75, 3.19, z - 0.17],
              [x + 0.75, 3.19, z - 0.17],
              [x + 0.75, 3.19, z + 0.17],
              [x - 0.75, 3.19, z + 0.17],
            ]),
          ),
        );
        b.surface('tiles')
          .box('#d6d8d2', 0, -0.1, 0.5, 14.4, 0.1, 11.6)
          .surface('plaster')
          .box('#eef0ea', 0, 0, -5.1, 14.4, 3.2, 0.2)
          .box('#e8eae4', -7.1, 0, 0.5, 0.2, 3.2, 11.6)
          .box('#e8eae4', 7.1, 0, 0.5, 0.2, 3.2, 11.6)
          .surface('auto')
          .box('#2f5d50', 0, 2.82, -4.99, 14, 0.14, 0.03)
          .box(YE, 0, 2.78, -4.99, 14, 0.03, 0.03);
        // the counter: three windows, one clerk
        b.box('#f1eee6', 0, 0, -3.4, 7.2, 1.02, 0.7)
          .box('#2f5d50', 0, 0.12, -3.045, 7.2, 0.5, 0.02)
          .rbox(DK, 0, 1.02, -3.4, 7.3, 0.05, 0.82, 0.02);
        for (const x of [-3.58, -1.2, 1.2, 3.58]) b.box('#b9d3d6', x, 1.07, -3.36, 0.03, 0.75, 0.62);
        for (const x of [-2.4, -0.55, 2.4])
          b.box('#1d2226', x, 1.2, -3.66, 0.52, 0.34, 0.04).box('#1d2226', x, 1.07, -3.66, 0.06, 0.14, 0.06);
        for (const x of [-2.4, 2.4]) b.box(YE, x, 1.07, -3.2, 0.32, 0.12, 0.05);
        b.box('#f7f5ee', 0.75, 1.07, -3.22, 0.2, 0.012, 0.28)
          .cyl('#c9ced0', -0.6, 1.07, -3.18, 0.05, 0.035, 0.05, 20)
          .cyl('#c8433a', -0.6, 1.105, -3.18, 0.02, 0.015, 0.02, 12);
        dC = cv(512, 160);
        dT = tex(dC);
        flat(
          '#ffffff',
          [
            [
              [-1.2, 2.0, -4.97],
              [1.2, 2.0, -4.97],
              [1.2, 2.75, -4.97],
              [-1.2, 2.75, -4.97],
            ],
          ],
          dT,
        );
        b.box('#1d2226', 0, 1.96, -4.99, 2.52, 0.83, 0.03);
        board();
        b.box(DK, 5.0, 0.84, -4.995, 1.62, 1.86, 0.02);
        flat(
          '#ffffff',
          [
            [
              [4.25, 0.89, -4.975],
              [5.75, 0.89, -4.975],
              [5.75, 2.65, -4.975],
              [4.25, 2.65, -4.975],
            ],
          ],
          tex(poster()),
        );
        // the photo corner
        b.box('#a9c9e8', -5.3, 0.2, -4.97, 1.6, 2.2, 0.03)
          .box(YE, -5.43, 0.001, -4.35, 0.1, 0.004, 0.26)
          .box(YE, -5.17, 0.001, -4.35, 0.1, 0.004, 0.26)
          .cyl('#2a2e31', -5.3, 0, -2.3, 0.26, 0.03, 0.2, 24)
          .cyl('#2a2e31', -5.3, 0, -2.3, 0.02, 1.4, 0.02, 12)
          .box('#1d2226', -5.3, 1.4, -2.3, 0.2, 0.15, 0.14)
          .cyl('#0e1012', -5.3, 1.475, -2.41, 0.05, 0.08, 0.05, 18, 0, Math.PI / 2);
        // the door to the circuit
        flat(
          '#ffffff',
          [
            [
              [-6.985, 0, 2.5],
              [-6.985, 0, 0.9],
              [-6.985, 2.3, 0.9],
              [-6.985, 2.3, 2.5],
            ],
          ],
          tex(doorArt(night)),
        );
        b.box('#4a5356', -6.97, 2.3, 1.7, 0.06, 0.08, 1.76)
          .box('#4a5356', -6.97, 0, 0.86, 0.06, 2.3, 0.08)
          .box('#4a5356', -6.97, 0, 2.54, 0.06, 2.3, 0.08)
          .box('#2f5d50', -6.98, 2.45, 1.7, 0.03, 0.26, 1.3);
        // rows of plastic chairs
        for (const z of [0.6, 1.9]) {
          b.box(ST, -1.4, 0.3, z, 4.8, 0.06, 0.1);
          for (const x of [-3.5, -1.4, 0.7]) b.box(ST, x, 0, z, 0.06, 0.3, 0.42);
          for (let i = 0; i < 8; i++) {
            const c = i % 4 === 3 ? YE : GR,
              X = -3.5 + i * 0.6;
            b.rbox(c, X, 0.42, z, 0.52, 0.05, 0.46, 0.03).rbox(c, X, 0.52, z + 0.25, 0.52, 0.42, 0.05, 0.03);
          }
        }
        // the screens of the theory test
        b.box('#e6e2d8', 6.5, 0, 1.9, 0.9, 0.74, 3.9).rbox(DK, 6.5, 0.74, 1.9, 0.96, 0.04, 3.96, 0.01);
        for (const z of [0.1, 1.3, 2.5, 3.7]) b.box('#cfd5d2', 6.45, 0.78, z, 0.8, 0.56, 0.03);
        const scr = [];
        for (const z of [0.7, 1.9, 3.1]) {
          b.box('#1d2226', 6.62, 0.82, z, 0.05, 0.4, 0.58)
            .cyl(GR, 5.6, 0.42, z, 0.2, 0.05, 0.2, 26)
            .cyl(ST, 5.6, 0, z, 0.03, 0.42, 0.03, 12)
            .cyl(ST, 5.6, 0, z, 0.2, 0.02, 0.2, 20);
          scr.push([
            [6.59, 0.86, z - 0.25],
            [6.59, 0.86, z + 0.25],
            [6.59, 1.18, z + 0.25],
            [6.59, 1.18, z - 0.25],
          ]);
        }
        flat('#bfe4f7', scr);
        // the machine
        b.rbox('#1f4f5a', 6.55, 0, -2.6, 0.85, 1.95, 1.1, 0.03)
          .box('#11161a', 6.115, 0.25, -2.6, 0.02, 0.2, 0.8)
          .box('#11161a', 6.115, 0.85, -2.15, 0.02, 0.5, 0.14);
        flat('#f2fbff', [
          [
            [6.118, 0.6, -3.08],
            [6.118, 0.6, -2.3],
            [6.118, 1.78, -2.3],
            [6.118, 1.78, -3.08],
          ],
        ]);
        for (let j = 0; j < 4; j++) {
          b.box('#c9ced0', 6.1, 0.68 + j * 0.28, -2.69, 0.03, 0.015, 0.74);
          for (let i = 0; i < 5; i++)
            b.cyl(
              ['#c8433a', '#e0b23c', '#2b7fb8', '#3f8a5b', '#f4f1e8'][(i + j * 2) % 5],
              6.09,
              0.695 + j * 0.28,
              -3.0 + i * 0.15,
              0.033,
              0.12,
              0.033,
              12,
            );
        }
        cardT = tex(card(r));
        cardM = new T.Mesh(new T.PlaneGeometry(0.52, 0.325), new T.MeshBasicMaterial({ map: cardT }));
        cardM.rotation.x = -Math.PI / 2;
        cardM.position.set(0.3, 1.078, -3.22);
        cardM.visible = false;
        q.sc.add(cardM);
        q.sky('#f4f8f6', '#8f918a', 1.3);
        q.key('#ffffff', 1.5, 2.5, 7, 4.5, 9);
        clerk = q.add(env.person({ like: 'auntie2', hair: 'tudung', tudungC: '#2f5d50', topC: '#e9e5d8' }), 0.2, 0, -4.15, 0, 'stand');
        exam = q.add(
          env.person({ like: 'prof', hair: 'short', hairC: '#2b2826', top: 'long', topC: '#eef0ee', glasses: 'round' }),
          -6.0,
          0,
          0.3,
          Math.PI / 2,
          'stand',
        );
        if (!low || E.k === 'lesson') coach = q.add(env.person({ like: 'uncle5', topC: '#2f6b57' }), -5.9, 0, 3.0, Math.PI / 2, 'stand');
        const seats = [
          [41, 1, 0.6, 'sit'],
          [26, 5, 0.6, 'phone'],
          [12, 6, 1.9, 'sit'],
          [33, 2, 1.9, 'phone'],
        ].slice(0, low ? 2 : 4);
        for (const [w, i, z, p] of seats) q.add(env.person(w), -3.5 + i * 0.6, -0.36, z - 0.03, Math.PI, p, true);
        if (!low) q.add(env.person(51), 5.6, -0.36, 3.1, Math.PI / 2, 'type', true);
        me = q.add(q.me(), 0, 0, 0, 0, 'stand');
        put(E.k === 'test' && E.res ? 'door' : E.k === 'lesson' && E.res ? 'coach' : 'desk');
        view = E.k === 'test' && E.res ? 'door' : E.k === 'lesson' && E.res ? 'coach' : 'hall';
      },
      tick(dt, t, q) {
        const V = VIEW[view],
          k = 1 - Math.exp(-dt * 3.4),
          port = innerHeight > innerWidth,
          far = port ? 1.07 : 1;
        if (!cp) {
          cp = new T.Vector3(...V[0]).multiplyScalar(1.12);
          ca = new T.Vector3(...V[1]);
        }
        cp.lerp(
          tmp
            .set(...V[0])
            .sub(ca)
            .multiplyScalar(far)
            .add(ca),
          k,
        );
        ca.lerp(tmp.set(...V[1]), k);
        o.fov += (V[2] - o.fov) * k;
        o.wide += (V[3] * (port ? 1.12 : 1) - o.wide) * k;
        q.cam.position.copy(cp);
        q.cam.lookAt(ca);
        if ((numT -= dt) < 0) {
          numT = 6 + Math.random() * 7;
          num = (num + 1) % 10000;
          board();
        }
      },
      async play(q) {
        env.sfx('ok');
        const lines = (p, s, a) => {
          p.talking = true;
          return q.say(s, a).then((v) => {
            p.talking = false;
            return v;
          });
        };
        let v;
        // ---- what just happened on the circuit
        if (E.k !== 'in' && !E.res) {
          if (
            (await lines(
              clerk,
              paint
                ? '"The circuit is closed for repainting," says the clerk. "The lines must be straight. It takes as long as it takes." No charge.'
                : 'You are back before anything counted. The clerk tears the booking slip in two. No charge.',
              [['Okay', 1]],
            )) === undefined
          )
            return;
        } else if (E.k === 'lesson') {
          if ((await debrief(q, lines)) === undefined) return;
        } else if (E.k === 'test') {
          if ((await slip(q, lines)) === undefined) return;
          if (E.first && (await licence(q, lines, true)) === undefined) return;
        } else if (E.k === 'free') {
          if (
            (await lines(
              clerk,
              `You hand the key back. ${E.res.pts ? `${E.res.pts} demerit ${E.res.pts === 1 ? 'point' : 'points'} that nobody wrote down.` : 'Not one mark, and no examiner to see it.'} The clerk counts the corners of the car through the window.`,
              [['All four', 1]],
            )) === undefined
          )
            return;
        } else if (!r.seen) {
          r.seen = 1;
          if (
            (await lines(
              clerk,
              'Cold air, plastic chairs, one number display. The clerk does not look up. "Theory test first. Then lessons. Then the practical test. Take a number."',
              [['Take a number', 1]],
            )) === undefined
          )
            return;
        } else if (
          (await q.say(
            pick([
              'The same learner sleeps in the same chair. Possibly since last time.',
              `Your number is ${String(num + 3).padStart(4, '0')}. The display says ${String(num).padStart(4, '0')}. You sit down, then stand up again.`,
              'The air is 19 degrees. Somebody behind you whispers "mirror, signal, blind spot" like a prayer.',
              'The clerk nods at you. From her, that is a hug.',
            ]),
            [['Go to the counter', 1]],
          )) === undefined
        )
          return;
        // ---- the counter, until the player leaves or walks to the car
        for (;;) {
          if (q.left()) return;
          go('hall', 'desk');
          const late = shut(),
            poor = (k) => env.S.cash < FEE[k],
            fee = (k, s) => (poor(k) ? `${$(FEE[k])}. You have $${env.money(env.S.cash)}` : `${$(FEE[k])}. ${s}`),
            L = [];
          if (!late) {
            if (!r.theory)
              L.push([
                'Basic theory test',
                'theory',
                { sub: fee('theory', `${ASK} questions, ${NEED} right to pass`), disabled: poor('theory') },
              ]);
            L.push([
              'Circuit lesson',
              'lesson',
              {
                sub: r.theory ? fee('lesson', 'With the instructor. Nothing can fail') : 'Theory test first',
                disabled: !r.theory || poor('lesson'),
              },
            ]);
            if (r.theory && !r.day)
              L.push(['Watch the instructor drive', 'watch', { sub: 'Free. The whole test, by the book, from the back seat' }]);
            const tk = r.day ? 'again' : 'test';
            L.push([
              r.day ? 'Practical test, for fun' : 'Practical test',
              'test',
              {
                sub: !r.theory
                  ? 'Theory test first'
                  : !r.lessons
                    ? 'One lesson first'
                    : fee(tk, r.day ? 'The licence stays whatever happens' : '20 demerit points or one immediate failure ends it'),
                disabled: !r.theory || !r.lessons || poor(tk),
              },
            ]);
            if (r.day) L.push(['Free practice', 'free', { sub: fee('free', 'Petrol money. No examiner'), disabled: poor('free') }]);
            if (r.day && !r.pic) L.push(['Licence photo', 'photo', { sub: 'Counter 2 still needs your face' }]);
            else if (!can && L.length < 4) L.push(['A can from the machine', 'can', { sub: fee('can', 'Cold'), disabled: poor('can') }]);
          }
          L.push(['Leave', 'go', { sub: 'Train back to Upper Changi' }]);
          q.progress(
            r.day ? 1 : (r.theory ? 0.34 : 0) + Math.min(2, r.lessons) * 0.16 + Math.min(2, r.tests) * 0.08,
            r.day ? 'Licensed' : r.theory ? `Theory passed. Lessons: ${r.lessons}. Tests: ${r.tests}` : 'Step 1 of 3: theory',
          );
          v = await q.say(
            late
              ? 'The clerk pulls the shutter down halfway and looks at you through the gap. "Nine o\'clock. Come back tomorrow."'
              : r.day
                ? 'Counter 2. "You again. You have the licence already."'
                : r.theory
                  ? r.lessons
                    ? 'Counter 2. "Lesson or test?"'
                    : 'Counter 2. "Theory passed. Now a lesson."'
                  : 'Counter 2. "Yes?"',
            L,
            late ? null : `Counter open ${HOURS}`,
          );
          if (!v || v === 'go') return;
          if (v === 'theory') {
            if ((await theory(q, lines)) === undefined) return;
          } else if (v === 'photo') {
            if ((await licence(q, lines, false)) === undefined) return;
          } else if (v === 'can') {
            can = true;
            go('hall');
            G.pay({ cash: -FEE.can, energy: 7, sanity: 2, why: 'Vending machine' });
            env.sfx('drop');
            env.save();
            if (
              (await q.say(
                pick([
                  'Kopi in a can. It tastes of 2009. You feel a little faster.',
                  'Chrysanthemum tea. The machine gives the change in five cent coins, one at a time.',
                  'Barley, ice cold. The can falls with a sound that wakes two learners.',
                ]),
                [['Drink it', 1]],
              )) === undefined
            )
              return;
          } else {
            const k = v === 'test' && r.day ? 'again' : v;
            go('desk');
            const a = await lines(
              clerk,
              v === 'watch'
                ? '"Back seat. Belt on. He does not talk while he drives, and neither do you." No charge.'
                : v === 'lesson'
                  ? `"Bay 4, the white car. The instructor has his own brake and he likes to use it." ${$(FEE[k])}.`
                  : v === 'free'
                    ? `"Key. Bring it back with the same number of corners." ${$(FEE[k])}.`
                    : r.day
                      ? `"For fun. People are strange." ${$(FEE[k])}.`
                      : `"The examiner is waiting. Do not greet him too warmly, it makes him suspicious." ${$(FEE[k])}.`,
              [
                ['Go to the car', 1],
                ['Not now', 0],
              ],
            );
            if (a === undefined) return;
            if (a) return v;
          }
        }
      },
    };
    // ---- the theory test at the screen
    async function theory(q, lines) {
      G.pay({ cash: -FEE.theory, why: 'Theory test' });
      r.tries++;
      env.save();
      go('sit', 'sit');
      const qs = mix(POOL).slice(0, ASK),
        miss = [];
      let ok = 0;
      for (const [i, [t, right, ...wrong]] of qs.entries()) {
        q.progress(i / ASK, `Question ${i + 1} of ${ASK}`);
        const a = await q.say(t, mix([[right, 1], ...wrong.map((w, j) => [w, j + 2])]), `Basic theory test. ${NEED} of ${ASK} to pass`);
        if (a === undefined) return undefined;
        if (a === 1) ok++;
        else miss.push(`${t} ${right}.`);
        env.sfx('tick');
      }
      const pass = ok >= NEED;
      env.pass(MIN.theory, false);
      q.progress(1, `${ok} of ${ASK}`);
      if (pass) {
        r.theory = G.stamp();
        G.pay({ sanity: 6 });
        env.sfx('perfect');
      } else {
        G.pay({ sanity: -3 });
        env.sfx('bad');
      }
      env.save();
      me.pose = 'sit';
      const more = miss.length ? ` You missed: ${miss.slice(0, 2).join(' ')}${miss.length > 2 ? ` And ${miss.length - 2} more.` : ''}` : '';
      if (
        (await q.say(
          pass
            ? `${ok} of ${ASK}. The screen says PASS in green and then asks you to rate the experience.${more}`
            : `${ok} of ${ASK}. The screen says FAIL, in a calm font.${more}`,
          [[pass ? 'Five stars' : 'Stand up slowly', 1]],
        )) === undefined
      )
        return undefined;
      go('desk', 'desk');
      return lines(
        clerk,
        pass
          ? r.tries > 1
            ? `"Pass. Try number ${r.tries}." She stamps a paper without looking at it. "Lessons next."`
            : '"Pass. First try." She stamps a paper without looking at it. "Lessons next."'
          : `"${NEED} to pass. You can sit it again today, ${$(FEE.theory)}." She has already called the next number.`,
        [['Okay', 1]],
      );
    }
    // ---- the instructor after a lesson
    async function debrief(q, lines) {
      const R0 = E.res,
        g = group(R0.marks),
        bad = g.find((x) => x.f),
        pts = R0.pts ?? 0,
        list = g
          .filter((x) => !x.f)
          .slice(0, 4)
          .map((x) => `${x.t}${x.c > 1 ? `, ${times(x.c)}` : ''}`)
          .join('. '),
        who = coach ?? exam;
      go('coach', 'coach');
      q.progress(1, `Lesson ${r.lessons}`);
      const verdict = !g.length
        ? '"Nothing to write down. I do not trust it. We do it again."'
        : bad
          ? `"${bad.t}. On test day that ends it on the spot. Today it only costs me one year of my life."`
          : pts >= 20
            ? `"${pts} points. On test day that is a fail. Good thing today is not test day."`
            : pts > 10
              ? `"${pts} points. That passes. Just. Do not make the examiner sigh."`
              : `"${pts} points. Clean enough. Book the test before you forget how."`;
      return lines(
        who,
        `${R0.finished === false ? 'You came back before the end of the route. ' : ''}The instructor counts on his fingers. ${list ? `"${list}${g.length > 5 ? ', and some more' : ''}." ` : ''}${verdict}`,
        [['Thank you, Sir', 1]],
      );
    }
    // ---- the examiner reads the slip
    async function slip(q, lines) {
      const R0 = E.res,
        g = group(R0.marks),
        pts = R0.pts ?? 0;
      go('door', 'door');
      q.progress(0, 'The slip');
      if (
        (await lines(exam, 'The examiner walks in with the slip. He reads it the way other people read shopping lists.', [
          ['Listen', 1],
        ])) === undefined
      )
        return undefined;
      exam.talking = true;
      const say = async (s, k, w, sec = 1.7) => {
          q.progress(k, w);
          q.text(s);
          env.sfx('tick');
          await q.wait(sec);
        },
        shown = g.slice(0, 6);
      for (const [i, x] of shown.entries()) {
        await say(
          x.f ? `"${x.t}. Immediate failure."` : `"${x.t}${x.c > 1 ? `, ${times(x.c)}` : ''}. ${x.n} ${x.n === 1 ? 'point' : 'points'}."`,
          (i + 1) / (shown.length + 2),
          `Item ${i + 1} of ${g.length}`,
        );
        if (q.left()) return undefined;
      }
      if (g.length > 6) await say(`"And ${g.length - 6} more of the same kind."`, 0.8, 'More');
      if (!g.length) await say('"No marks." He turns the slip over. "No marks."', 0.5, 'Nothing', 2.2);
      if (q.left()) return undefined;
      await say(`"Total: ${pts} demerit ${pts === 1 ? 'point' : 'points'}."`, 0.92, 'Total', 2.1);
      exam.talking = false;
      if (q.left()) return undefined;
      q.progress(1, R0.pass ? 'Pass' : 'Fail');
      env.sfx(R0.pass ? 'perfect' : 'bad');
      if (R0.pass)
        return lines(
          exam,
          E.first
            ? '"Pass." He says it like a bus number. Then he tears off your half of the slip and is gone.'
            : `"Pass." ${r.best === pts ? 'Your best so far. He does not mention it.' : 'He does not look surprised, or anything else.'} The licence was yours already.`,
          [[E.first ? '...Pass?' : 'Thank you, Sir', 1]],
        );
      return lines(
        exam,
        `${R0.fail ? `"Immediate failure: ${R0.fail}. Fail."` : pts >= 20 ? '"Twenty or more is a fail. Fail."' : R0.finished === false ? '"The test was not completed. Fail."' : '"Fail."'} ${r.day ? 'He hands you the slip. The licence stays in your wallet, a little embarrassed.' : `He hands you the slip. The clerk already has the booking form out. "${$(FEE.test)}. Whenever you are ready."`}`,
        [['Take the slip', 1]],
      );
    }
    // ---- the photo and the card
    async function licence(q, lines, fresh) {
      go('photo', 'photo');
      const a = await lines(
        clerk,
        `${fresh ? 'Counter 2 again. ' : ''}The clerk points at a blue screen and two yellow footprints. "Photo. Chin down. Do not smile, it is a licence."`,
        [
          ['Do not smile', 'flat'],
          ['Smile a little anyway', 'smile'],
          ['Fix your hair first', 'hair'],
        ],
      );
      if (a === undefined) return undefined;
      me.pose = a === 'smile' ? 'laugh' : a === 'hair' ? 'wave' : 'stand';
      await q.wait(a === 'flat' ? 0.5 : 0.75);
      const pic = shoot(q, [-5.3, 1.5, -2.5], [-5.3, 1.47, -4.35]);
      document.getElementById('flash')?.animate([{ opacity: 1 }, { opacity: 0 }], 420);
      env.sfx('snap');
      if (pic) r.pic = pic;
      else r.pic ??= '';
      r.face = a;
      env.save();
      await q.wait(0.7);
      me.pose = 'stand';
      if (
        (await q.say(
          {
            flat: 'You look like a man whose model was called "interesting". It is perfect for a licence.',
            smile: 'The clerk looks at her screen for a long time. "Can." It is the best photo of you that exists.',
            hair: 'The photo shows your hand, still in your hair. "Cannot retake. The queue is long." There is no queue.',
          }[a],
          [['Look at the card', 1]],
        )) === undefined
      )
        return undefined;
      cardT.image = card(r, () => {
        cardT.needsUpdate = true;
      });
      cardT.needsUpdate = true;
      cardM.visible = true;
      go('card', 'desk');
      env.sfx('perfect');
      const v = await q.say(
        'The card is still warm from the printer. Your name, your face, and a probation plate for one year. "Thirteen points in that year and I get it back," says the clerk.',
        [['Put it in the wallet', 1]],
      );
      cardM.visible = false;
      return v;
    }
    return show(env, o);
  }

  // ---------------------------------------------------------------- the visit: hall, car, hall again
  /** One scene after another without the campus in between: the next one is put up while the screen is dark. */
  const cut = (f) =>
    new Promise((done, fail) => {
      env
        .fade(() => {
          let p;
          try {
            p = Promise.resolve(f());
          } catch (e) {
            p = Promise.reject(e);
          }
          p.then(done, fail);
          return Promise.race([p.catch(() => 0), new Promise((r) => setTimeout(r, 260))]);
        })
        .catch(fail);
    });
  function book(k, res) {
    const r = rec(),
      S = env.S;
    if (!res) return { k, res: null };
    let first = false;
    if (k === 'lesson') {
      r.lessons++;
      G.pay({ cash: -Math.min(FEE.lesson, S.cash), sanity: 3, why: 'Driving lesson' });
      G.count('ubilesson');
    } else if (k === 'free') {
      G.pay({ cash: -Math.min(FEE.free, S.cash), sanity: 5, why: 'Petrol at Ubi' });
      G.count('ubifree');
    } else {
      const fee = r.day ? FEE.again : FEE.test,
        pts = res.pts ?? 0;
      r.tests++;
      G.pay({ cash: -Math.min(fee, S.cash), why: 'Driving test' });
      G.count('ubitest');
      r.last = {
        p: pts,
        ok: !!res.pass,
        f: res.fail ?? null,
        m: group(res.marks)
          .slice(0, 8)
          .map((x) => [x.t, x.f ? 'F' : x.n, x.c]),
        w: when(),
      };
      if (res.pass) {
        r.best = r.best === null ? pts : Math.min(r.best, pts);
        if (!r.day) {
          first = true;
          r.day = G.stamp();
          r.when = when();
          r.pts = pts;
          r.name = G.who?.me?.()?.name ?? 'Leme';
          r.no = `U ${1000 + Math.floor(Math.random() * 9000)} ${10 + Math.floor(Math.random() * 90)}`;
          G.count('licence');
          G.pay({ sanity: 30 });
          G.note('Ubi', 'You have a driving licence. And a probation plate, for one year.');
          G.inbox?.('ma', 'Licence?? Who teach you one. Next time you fetch me to the market. Drive slowly.');
        } else G.pay({ sanity: 4 });
      } else G.pay({ sanity: -6 });
    }
    env.pass(MIN[k], true);
    env.save();
    return { k, res, first };
  }
  async function visit() {
    if (inside) return false;
    if (shut()) {
      env.sfx('bad');
      G.say(`Ubi Driving Centre. The shutters are down. The counter is open ${HOURS}.`, 4.5);
      return false;
    }
    inside = true;
    let E = { k: 'in' };
    try {
      for (;;) {
        const act = await cut(() => hall(E));
        if (!['lesson', 'test', 'free', 'watch'].includes(act)) break;
        paint = false;
        let res = null;
        try {
          res = await cut(() => G.ubi.drive(act));
        } catch (e) {
          console.error('feat_ubi: drive:', e.stack ?? e);
        }
        if (act === 'watch') {
          env.pass(8, false);
          E = { k: 'in' };
          continue;
        }
        E = book(act, res ?? null);
      }
    } catch (e) {
      console.error('feat_ubi:', e.stack ?? e);
    } finally {
      inside = false;
      env.save();
    }
    return true;
  }

  G.ubi = {
    visit,
    drive: closed,
    rec,
    open,
    sub,
    hall,
    book,
    card,
    pool: POOL,
    FEE,
    get has() {
      return !!rec().day;
    },
  };
  try {
    const d = (await (await import('./feat_ubi_drive.js')).default(G))?.drive;
    if (typeof d === 'function') G.ubi.drive = d;
  } catch (e) {
    if (!/fetch|import|module|404/i.test(String(e?.message ?? e))) console.error('feat_ubi_drive:', e.stack ?? e);
  }

  // ---------------------------------------------------------------- the phone
  (G.apps ??= []).push({
    id: 'licence',
    icon: 'brake',
    name: 'Licence',
    page: () => {
      const r = rec(),
        L = r.last,
        pic = r.day ? card(r) : null;
      if (pic) pic.style.cssText = 'display:block;width:100%;max-width:24rem;height:auto;margin:0 auto;border-radius:.6rem';
      return {
        title: 'Licence',
        sub: r.day
          ? `Passed: ${r.when ?? 'yes'}. Probation plate for one year`
          : `Ubi Driving Centre. Train from Upper Changi, counter open ${HOURS}`,
        body: [
          pic,
          ui.list([
            ui.row('Basic theory test', {
              still: true,
              lead: r.theory ? 'check' : 'note',
              done: !!r.theory,
              sub: r.theory
                ? `Passed${r.tries > 1 ? ` on try ${r.tries}` : ' on the first try'}`
                : r.tries
                  ? `Not yet. Tries so far: ${r.tries}`
                  : `${$(FEE.theory)}. ${ASK} questions, ${NEED} right to pass`,
            }),
            ui.row('Circuit lessons', {
              still: true,
              lead: r.lessons ? 'check' : 'brake',
              done: !!r.lessons,
              sub: !r.theory
                ? 'After the theory test'
                : r.lessons
                  ? `${r.lessons} taken`
                  : `${$(FEE.lesson)} each. One is needed before the test`,
            }),
            ui.row('Practical test', {
              still: true,
              lead: r.day ? 'check' : 'star',
              done: !!r.day,
              sub: r.day
                ? `Passed. Best: ${r.best ?? 0} demerit ${r.best === 1 ? 'point' : 'points'}. Tests taken: ${r.tests}`
                : !r.lessons
                  ? 'After one lesson'
                  : r.tests
                    ? `Not yet. Tests taken: ${r.tests}`
                    : `${$(FEE.test)}. 20 demerit points or one immediate failure fails it`,
            }),
          ]),
          L
            ? ui.card(
                `Last test slip: ${L.ok ? 'pass' : 'fail'}`,
                `${L.w}. ${L.p} demerit ${L.p === 1 ? 'point' : 'points'}${L.f ? `. Immediate failure: ${L.f}` : ''}`,
                L.m.length
                  ? ui.list(
                      L.m.map(([t, n, c]) =>
                        ui.row(c > 1 ? `${t}, ${times(c)}` : t, { still: true, end: ui.el('b', {}, n === 'F' ? 'F' : String(n)) }),
                      ),
                    )
                  : null,
              )
            : null,
        ].filter(Boolean),
      };
    },
  });
  return {};
}
