// Everything round the campus: Upper Changi station, bus stops, lights, traffic, the skyline, aeroplanes, and the soft edge of the map.
import { Build, painted, canvas, foliage, U, V, clamp } from '../../engine/kit.js';
import { Facades, facadeMaterial, buildSkyline } from './city_skyline.js';
import { vehicles } from './city_traffic.js';
import { people } from './city_people.js';
import { street } from './city_street.js';
export const part = { kind: 'place', order: 70, title: 'Changi, all around', weight: 2, first: true, detail: 0.45 };

export default function (ctx, { T, PLAN }) {
  let sd = 41;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647,
    R = (a, b) => a + rnd() * (b - a),
    scene = new T.Group(),
    nights = (ctx.onNight ??= []);
  scene.name = 'city';
  ctx.scene.add(scene);
  // ---------------------------------------------------------------- lines along the roads
  /** A polyline one can ask for a point: at(s, o) = point at s metres, o metres to its left, with heading. */
  const line = (pts) => {
    const S = [0];
    for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = S.at(-1);
    return {
      pts,
      len,
      at(s, o = 0) {
        s = clamp(s, 0, len);
        let i = 1;
        while (i < S.length - 1 && S[i] < s) i++;
        const a = pts[i - 1],
          b = pts[i],
          l = S[i] - S[i - 1] || 1,
          k = (s - S[i - 1]) / l,
          dx = (b[0] - a[0]) / l,
          dz = (b[1] - a[1]) / l;
        return { x: a[0] + (b[0] - a[0]) * k + dz * o, z: a[1] + (b[1] - a[1]) * k - dx * o, h: Math.atan2(dx, dz) };
      },
      near(x, z) {
        let bd = 1e9,
          bs = 0;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1],
            b = pts[i],
            l = S[i] - S[i - 1] || 1,
            dx = (b[0] - a[0]) / l,
            dz = (b[1] - a[1]) / l,
            t = clamp((x - a[0]) * dx + (z - a[1]) * dz, 0, l),
            d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
          if (d < bd) {
            bd = d;
            bs = S[i - 1] + t;
          }
        }
        return bs;
      },
    };
  };
  const ext = (p, a, b) => {
    const n = p.length,
      f = (q, r, d) => {
        const l = Math.hypot(q[0] - r[0], q[1] - r[1]);
        return [q[0] + ((q[0] - r[0]) / l) * d, q[1] + ((q[1] - r[1]) / l) * d];
      };
    return [...(a ? [f(p[0], p[1], a)] : []), ...p, ...(b ? [f(p[n - 1], p[n - 2], b)] : [])];
  };
  const soft = (p) => {
    let q = p;
    for (let k = 0; k < 2; k++) {
      const o = [q[0]];
      for (let i = 1; i < q.length - 1; i++) {
        const m = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        o.push(m(q[i], q[i - 1], 0.22), m(q[i], q[i + 1], 0.22));
      }
      o.push(q.at(-1));
      q = o;
    }
    return q;
  };
  const road = (n) => PLAN.ROADS.find((r) => r.name === n),
    rMain = road('Upper Changi Road East'),
    rAve = road('Changi South Avenue 1'),
    rSom = road('Somapah Road'),
    rSouth = road('south road'),
    rMid = road('campus road mid');
  const main = line(soft(ext(rMain.p, 240, 420))),
    ave = line(soft(ext(rAve.p, 300, 300))),
    som = line(soft(ext(rSom.p, 0, 130)));
  // ---------------------------------------------------------------- materials and builders
  const st = new Build(),
    glow = new Build(),
    F = new Facades();
  const C = { steel: '#8b9295', dark: '#3b4144', white: '#dfe2e0', pave: '#b3afa6', kerb: '#c9c7c0', granite: '#77797a', tact: '#d3a92f' };
  const quads = { p: [], n: [], uv: [], i: [] },
    atlas = {};
  const tex = canvas(1024, 1024, (g) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 1024, 1024);
    g.textBaseline = 'middle';
    const reg = (n, x, y, w, h, bg, f) => {
      atlas[n] = [x, y, w, h];
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      g.translate(x, y);
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      f(w, h);
      g.restore();
    };
    const t = (s, x, y, px, c = '#fff', al = 'left', wt = 700) => {
      g.font = `${wt} ${px}px Archivo, Arial, sans-serif`;
      g.fillStyle = c;
      g.textAlign = al;
      g.fillText(s, x, y);
    };
    const pill = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(x, y, w, h, h / 2);
      g.fill();
    };
    reg('name', 0, 0, 1024, 110, '#23282b', (w, h) => {
      pill(24, 24, 150, 62, '#0f5fb4');
      t('DT34', 99, 57, 44, '#fff', 'center', 800);
      t('Upper Changi', 200, 57, 64);
      g.fillStyle = '#e8b63a';
      g.fillRect(w - 96, 18, 74, 74);
      t('A', w - 59, 57, 58, '#23282b', 'center', 800);
    });
    reg('map', 0, 116, 512, 330, '#f6f6f2', (w) => {
      t('Rail network', 18, 24, 24, '#23282b');
      g.lineWidth = 9;
      g.lineJoin = g.lineCap = 'round';
      const L = (c, ...p) => {
        g.strokeStyle = c;
        g.beginPath();
        p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
        g.stroke();
        for (let i = 1; i < p.length; i++) {
          const n = Math.max(2, Math.round(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 26));
          for (let k = 0; k <= n; k++) {
            g.fillStyle = '#fff';
            g.beginPath();
            g.arc(p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * k) / n, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * k) / n, 3, 0, 7);
            g.fill();
          }
        }
      };
      L('#1b9447', [40, 200], [130, 200], [190, 245], [270, 245], [340, 200], [450, 200]);
      L('#d8352a', [120, 180], [120, 90], [250, 60], [280, 110], [250, 270]);
      L('#8d3b9b', [410, 90], [330, 110], [250, 210], [200, 285]);
      L('#f29a1e', [200, 270], [130, 230], [150, 150], [260, 130], [320, 180], [270, 270]);
      L('#8a5a35', [270, 60], [300, 170], [290, 260], [390, 285]);
      L('#0f5fb4', [90, 110], [170, 150], [230, 220], [250, 285], [330, 235], [400, 160], [440, 205]);
      g.fillStyle = '#e4532d';
      g.beginPath();
      g.arc(424, 186, 11, 0, 7);
      g.fill();
      t('You are here', 412, 166, 18, '#e4532d', 'right', 800);
      t('Home is a few lines away', w / 2, 316, 15, '#667', 'center', 600);
    });
    reg('stopA', 520, 116, 250, 200, '#f4f4f0', () => {
      g.fillStyle = '#2f6d3c';
      g.fillRect(0, 0, 250, 44);
      t('Upp Changi Stn / SUTD', 125, 23, 20, '#fff', 'center');
      [
        ['318', 'Simei loop'],
        ['21A', 'Bedok North'],
        ['907M', 'Tampines Conc'],
        ['66E', 'City, slowly'],
      ].forEach(([a, b], i) => {
        g.fillStyle = i % 2 ? '#7b3f98' : '#c8372d';
        g.fillRect(12, 54 + i * 36, 74, 29);
        t(a, 49, 70 + i * 36, 21, '#fff', 'center', 800);
        t(b, 98, 70 + i * 36, 18, '#23282b', 'left', 600);
      });
    });
    reg('stopB', 776, 116, 248, 200, '#f4f4f0', () => {
      g.fillStyle = '#2f6d3c';
      g.fillRect(0, 0, 248, 44);
      t('Changi Sth Ave 1', 124, 23, 21, '#fff', 'center');
      [
        ['47B', 'Business Park'],
        ['318', 'Simei loop'],
        ['12N', 'Night only'],
      ].forEach(([a, b], i) => {
        g.fillStyle = i % 2 ? '#7b3f98' : '#c8372d';
        g.fillRect(12, 58 + i * 42, 74, 32);
        t(a, 49, 75 + i * 42, 21, '#fff', 'center', 800);
        t(b, 98, 75 + i * 42, 18, '#23282b', 'left', 600);
      });
    });
    reg('road1', 520, 322, 504, 60, '#1f6b3f', (w, h) => t('Upper Changi Road East', w / 2, h / 2 + 2, 38, '#fff', 'center'));
    reg('road2', 520, 388, 504, 60, '#1f6b3f', (w, h) => t('Changi South Avenue 1', w / 2, h / 2 + 2, 38, '#fff', 'center'));
    reg('totem', 0, 452, 150, 400, '#23282b', (w) => {
      pill(25, 22, 100, 44, '#0f5fb4');
      t('DT34', w / 2, 46, 30, '#fff', 'center', 800);
      t('Upper', 18, 96, 32);
      t('Changi', 18, 132, 32);
      g.strokeStyle = '#0f5fb4';
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(30, 180);
      g.lineTo(30, 340);
      g.stroke();
      ['Expo', 'Upper Changi', 'Tampines East', 'Tampines'].forEach((s, i) => {
        g.fillStyle = i === 1 ? '#e8b63a' : '#fff';
        g.beginPath();
        g.arc(30, 190 + i * 46, 8, 0, 7);
        g.fill();
        t(s, 48, 191 + i * 46, 14, i === 1 ? '#e8b63a' : '#fff');
      });
      t('Exit A', 18, 374, 22, '#e8b63a');
    });
    reg('hoard', 160, 452, 864, 120, '#e9ece6', (w, h) => {
      g.fillStyle = '#7fa65a';
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 12) g.lineTo(x, 82 - Math.sin(x * 0.021) * 16 - Math.sin(x * 0.05) * 7);
      g.lineTo(w, h);
      g.fill();
      t('Works ahead. We are building something for you.', 28, 34, 30, '#3c5a34');
      t('No entry beyond this point. Thank you for your patience since 2019.', 28, 66, 17, '#5d6b58', 'left', 600);
    });
    reg('shop', 160, 580, 560, 80, '#b5402c', (w, h) => {
      t('Ah Leng Curry Puff', w / 2, h / 2 + 3, 50, '#fff3d8', 'center', 800);
    });
    reg('menu', 730, 580, 294, 200, '#2a2320', () => {
      t('Fried today, honest', 147, 26, 22, '#ffd98a', 'center');
      [
        ['Curry chicken puff', '1.80'],
        ['Sardine puff', '1.80'],
        ['Yam puff, till sold out', '1.60'],
        ['Kopi / teh peng', '1.90'],
      ].forEach(([a, b], i) => {
        t(a, 16, 66 + i * 34, 19, '#fff', 'left', 600);
        t(b, 278, 66 + i * 34, 19, '#ffd98a', 'right');
      });
    });
    ['108', '114', '126', '139', '142', '155', '163', '170'].forEach((s, i) =>
      reg('no' + i, 160 + (i % 4) * 140, 668 + (i >> 2) * 92, 132, 84, ['#e3a27e', '#8fb7c4', '#e9cf8a', '#a9c39a'][i % 4], (w, h) =>
        t(s, w / 2, h / 2 + 4, 62, '#fff', 'center', 800),
      ),
    );
    [
      ['Meridian Data', '#1c3d5a'],
      ['Kelong Systems', '#3d6b62'],
      ['Temasek Dye Works', '#6d3a35'],
      ['Eastwind Freight', '#38424a'],
    ].forEach(([s, c], i) =>
      reg('biz' + i, (i % 2) * 330, 862 + (i >> 1) * 72, 322, 66, c, (w, h) => t(s, w / 2, h / 2 + 3, 34, '#fff', 'center')),
    );
    reg('press', 664, 862, 110, 134, '#e8b63a', (w) => {
      t('Press', w / 2, 26, 26, '#23282b', 'center', 800);
      t('to cross', w / 2, 52, 20, '#23282b', 'center');
      g.fillStyle = '#c8372d';
      g.beginPath();
      g.arc(w / 2, 94, 26, 0, 7);
      g.fill();
    });
    reg('tiles', 790, 862, 234, 134, '#efe9dc', (w, h) => {
      t('SUTD', w / 2, 44, 44, '#23282b', 'center', 800);
      t('this way, 3 minutes', w / 2, 80, 19, '#23282b', 'center', 600);
      t('5 if raining', w / 2, 106, 19, '#77705f', 'center', 600);
    });
  });
  /** A picture from the atlas, standing at x, y (bottom), z and looking towards heading r. */
  const pic = (n, x, y, z, w, h, r, two = false) => {
    const [a, b, c, d] = atlas[n],
      put = (r) => {
        const k = quads.p.length / 3,
          s = Math.sin(r),
          q = Math.cos(r);
        for (const [i, j] of [
          [-0.5, 0],
          [0.5, 0],
          [0.5, 1],
          [-0.5, 1],
        ]) {
          quads.p.push(x + q * i * w, y + j * h, z - s * i * w);
          quads.n.push(s, 0, q);
          quads.uv.push((a + (i + 0.5) * c) / 1024, 1 - (b + (1 - j) * d) / 1024);
        }
        quads.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
      };
    put(r);
    if (two) {
      x -= Math.sin(r) * 0.12;
      z -= Math.cos(r) * 0.12;
      put(r + Math.PI);
    }
  };
  const inst = (geo, mat, list, shadow = false) => {
    const m = new T.InstancedMesh(geo, mat, list.length),
      o = new T.Object3D();
    o.rotation.order = 'YXZ';
    list.forEach(([x, y, z, r = 0, s = 1, c], i) => {
      o.position.set(x, y, z);
      o.rotation.set(0, r, 0);
      typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (c) m.setColorAt(i, new T.Color(c));
    });
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  const plain = painted({ roughness: 0.7 }, 0.7);
  // ---------------------------------------------------------------- flat things: far ground, the roads beyond the plan, pavements
  const flat = new Build(),
    strip = (b, ln, a, e, o0, o1, y, c, step = 10) => {
      const P = [],
        n = Math.max(1, Math.ceil((e - a) / step));
      for (let i = 0; i < n; i++) {
        const s0 = a + ((e - a) * i) / n,
          s1 = a + ((e - a) * (i + 1)) / n,
          p = [ln.at(s0, o0), ln.at(s0, o1), ln.at(s1, o0), ln.at(s1, o1)],
          [A, B, D, E] = o1 > o0 ? p : [p[1], p[0], p[3], p[2]];
        for (const q of [A, D, B, B, D, E]) P.push(q.x, y, q.z);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) {
        for (let i = 0; i < P.length; i += 9)
          for (let k = 0; k < 3; k++) {
            const t = P[i + 3 + k];
            P[i + 3 + k] = P[i + 6 + k];
            P[i + 6 + k] = t;
          }
        g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
        g.computeVertexNormals();
      }
      b.add(g, c);
    };
  flat.add(new T.PlaneGeometry(2600, 2600), '#7c8f4a', 0, -0.3, 0, 0, -Math.PI / 2);
  const beyond = (ln, w, p) => {
    const a = ln.near(...p[0]),
      e = ln.near(...p.at(-1));
    for (const [s0, s1] of [
      [0, a],
      [e, ln.len],
    ])
      if (s1 - s0 > 5) {
        strip(flat, ln, s0, s1, -w / 2 - 3, w / 2 + 3, -0.05, C.pave, 40);
        strip(flat, ln, s0, s1, -w / 2, w / 2, 0.02, '#5c6063', 40);
        for (let s = s0; s < s1; s += 9)
          for (const o of w > 20 ? [-4.3, -8, 4.3, 8] : [-3.7, 3.7]) strip(flat, ln, s, s + 3, o - 0.07, o + 0.07, 0.05, '#dcdcd6', 9);
      }
  };
  beyond(main, 24, rMain.p);
  beyond(ave, 15, rAve.p);
  beyond(som, 9, rSom.p);
  for (const [w, ...p] of [
    [9, [-170, -206], [-140, -206.6]],
    [8, [-220, 74], [-208, 73.6]],
    [8, [190, 121], [197, 122.6]],
    [7, [224, 72], [231.5, 78.8]],
    [7, [348.7, -67.5], [355, -44]],
  ]) {
    const l = line(p);
    strip(flat, l, 0, l.len, -w / 2, w / 2, 0.06, '#5c6063', 6);
  }
  // ---------------------------------------------------------------- crossings and lights
  const signals = [],
    heads = [],
    rails = [],
    arms = [],
    hedges = [],
    brc = [],
    lamps = [],
    trees = [],
    shrubs = [],
    crossings = [];
  function crossing(ln, w, z0) {
    const s = ln.near(...z0),
      sig = { ln, s, t: R(8, 20), state: 'go', req: false, heads: [], boxes: [] };
    signals.push(sig);
    for (let o = -w / 2 + 0.5; o < w / 2; o += 1.1) strip(flat, ln, s - 2, s + 2, o, o + 0.6, 0.07, '#e9e9e4', 4);
    for (const k of [-1, 1])
      strip(flat, ln, s + k * 5 - 0.15, s + k * 5 + 0.15, k > 0 ? 0.6 : -w / 2 + 0.2, k > 0 ? w / 2 - 0.2 : -0.6, 0.07, '#e9e9e4', 4);
    const pole = (o, ds, dir) => {
      const p = ln.at(s + ds, o),
        h = p.h + (dir > 0 ? Math.PI : 0);
      st.cyl('#31363a', p.x, 0, p.z, 0.07, 4.2, 0.07, 6);
      st.box('#17191a', p.x, 3.05, p.z, 0.36, 1.05, 0.24, h);
      const f = [Math.sin(h), Math.cos(h)];
      ['red', 'amber', 'green'].forEach((k, i) => sig.heads.push({ k, x: p.x + f[0] * 0.14, y: 3.88 - i * 0.31, z: p.z + f[1] * 0.14, h }));
      ctx.disc(p.x, p.z, 0.15, 0, 3);
    };
    // traffic towards larger s keeps to its left (o > 0) and must stop before the zebra: its light looks back at it
    pole(w / 2 + 0.7, -4.4, 1);
    pole(0.05, -4.4, 1);
    pole(-w / 2 - 0.7, 4.4, -1);
    pole(-0.05, 4.4, -1);
    for (const k of [-1, 1]) {
      const p = ln.at(s + 2.9 * k, k * (w / 2 + 0.75)),
        q = ln.at(s, 0),
        h = p.h + (k > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI,
        g = p.h + (k > 0 ? -Math.PI / 2 : Math.PI / 2);
      void q;
      st.cyl('#31363a', p.x, 0, p.z, 0.06, 2.9, 0.06, 6);
      st.box('#17191a', p.x, 2.2, p.z, 0.34, 0.66, 0.22, h);
      const f = [Math.sin(g), Math.cos(g)];
      ['stop', 'walk'].forEach((n, i) => sig.heads.push({ k: n, x: p.x + f[0] * 0.13, y: 2.7 - i * 0.31, z: p.z + f[1] * 0.13, h: g }));
      sig.boxes.push([p.x - f[0] * 0.115, 1.12, p.z - f[1] * 0.115, g + Math.PI]);
      ctx.disc(p.x, p.z, 0.14, 0, 3);
      strip(flat, ln, s - 2, s + 2, k * (w / 2 + 0.35), k * (w / 2 + 0.95), 0.085, C.tact, 4);
      sig[k > 0 ? 'left' : 'right'] = [p.x - f[0] * 0.9, 0, p.z - f[1] * 0.9];
    }
    // nobody wanders off the zebra into the lanes
    for (const k of [-1, 1]) {
      const a = ln.at(s + k * 2.7, -w / 2),
        b = ln.at(s + k * 2.7, w / 2);
      ctx.wall(a.x, a.z, b.x, b.z, 0.2, 0, 2, false);
    }
    return sig;
  }
  const X1 = crossing(main, 24, [-219, 0]),
    X2 = crossing(ave, 15, [262, 50]);
  // ---------------------------------------------------------------- the soft edge
  /** Walks along ln at offset o from s0 to s1 and puts something there; skips the gaps [s, half width]. */
  function edge(ln, o, s0, s1, kind, gaps = [], mouths = []) {
    const step = kind === 'hoard' ? 8.6 : kind === 'rail' || kind === 'bollard' ? 2 : 3;
    for (let s = s0; s < s1 - 0.1; s += step) {
      const m = s + step / 2;
      if (gaps.some(([g, w]) => Math.abs(g - m) < w)) continue;
      const p = ln.at(m, o),
        a = ln.at(s, o),
        b = ln.at(Math.min(s1, s + step), o),
        r = p.h - Math.PI / 2,
        k = mouths.some(([x, z, w = 6]) => Math.hypot(x - p.x, z - p.z) < w) ? 'arm' : kind;
      if (k === 'rail') rails.push([p.x, 0, p.z, r]);
      else if (k === 'arm') arms.push([p.x, 0, p.z, r, step]);
      else if (k === 'hedge') {
        hedges.push([p.x, 0, p.z, r, [1, R(0.9, 1.15), 1], ['#7f9a55', '#8aa45c', '#73904f'][Math.floor(rnd() * 3)]]);
        const q = ln.at(m, o + 0.75 * edge.side);
        brc.push([q.x, 0, q.z, r]);
      } else if (k === 'bollard') {
        st.cyl('#c9ccc9', p.x, 0, p.z, 0.11, 0.85, 0.1, 8);
        st.cyl('#d8a92c', p.x, 0.62, p.z, 0.115, 0.1, 0.115, 8);
      } else if (k === 'hoard') {
        st.box('#dfe3dc', p.x, 0, p.z, step, 2.5, 0.08, r);
        const f = edge.side > 0 ? r + Math.PI : r;
        pic('hoard', p.x + Math.sin(f) * 0.06, 0.5, p.z + Math.cos(f) * 0.06, step - 0.1, 1.25, f);
      }
      ctx.wall(a.x, a.z, b.x, b.z, k === 'hedge' ? 0.9 : 0.2, 0, k === 'hoard' ? 2.5 : 1.3, k === 'hoard');
    }
  }
  const sM = (z) => {
    let a = 0,
      b = main.len;
    for (let i = 0; i < 30; i++) {
      const m = (a + b) / 2;
      main.at(m).z < z ? (a = m) : (b = m);
    }
    return a;
  };
  // main road runs north to south: its left (+) is the campus side
  const E = 12.75,
    stopE = sM(-30),
    stopW = sM(-24),
    mouthsW = [
      [-169, -206, 7],
      [-219.5, 74, 6],
    ];
  edge.side = 1;
  edge(main, E, sM(-216), stopE - 7, 'rail', [], mouthsW);
  edge(main, E, stopE - 7, stopE + 7, 'bollard');
  edge(main, E, stopE + 7, sM(97), 'rail', [[X1.s, 2.6]], mouthsW);
  const wa = sM(-46),
    wb = sM(13);
  edge(main, -E, wa, stopW - 7, 'rail');
  edge(main, -E, stopW - 7, stopW + 7, 'bollard');
  edge(main, -E, stopW + 7, wb, 'rail', [[X1.s, 2.6]]);
  edge.side = -1;
  edge(main, -E - 7.2, wa, wb, 'hedge');
  for (const s of [wa, wb]) {
    const a = main.at(s, -E),
      b = main.at(s, -E - 7.2);
    edge.side = s === wa ? 1 : -1;
    edge(
      line([
        [a.x, a.z],
        [b.x, b.z],
      ]),
      0,
      0,
      7.2,
      'hedge',
    );
  }
  strip(flat, main, wa, wb, -12, -E - 6.6, 0.05, C.pave);
  strip(flat, main, sM(-214), sM(68), 12, E + 3.6, 0.05, C.pave);
  // median with a hedge, broken at the crossing
  for (let s = 40; s < main.len - 40; s += 12)
    if (Math.abs(s + 6 - X1.s) > 13) {
      strip(flat, main, s, s + 12, -0.9, 0.9, 0.14, '#7d8f5c', 12);
      for (let k = 0; k < 4; k++) {
        const p = main.at(s + 1.5 + k * 3, 0);
        if (rnd() < 0.85)
          hedges.push([p.x, 0, p.z, p.h - Math.PI / 2, [1, 0.55, 0.8], ['#8aa45c', '#7f9a55', '#a9707f'][Math.floor(rnd() * 3)]]);
      }
    }
  // Changi South Avenue 1 runs north-east to south-west: the campus is on its right (-)
  const A = 8.2,
    sA = (x, z) => ave.near(x, z),
    stopC = sA(286, 21),
    stopD = sA(236, 82),
    mouthsA = [
      [191 + 4, 121 + 4, 9],
      [232, 79, 6],
      [349, -40, 8],
    ],
    a0 = sA(364, -40),
    a1 = sA(181, 150);
  void stopD;
  edge.side = -1;
  edge(ave, -A, a0, stopC - 7, 'rail', [], mouthsA);
  edge(ave, -A, stopC - 7, stopC + 7, 'bollard');
  edge(ave, -A, stopC + 7, a1, 'rail', [[X2.s, 2.6]], mouthsA);
  strip(flat, ave, a0, a1, -7.5, -A - 3, 0.05, C.pave);
  {
    const p0 = X2.s - 9,
      p1 = X2.s + 26;
    edge.side = 1;
    edge(ave, A, p0, X2.s + 9, 'rail', [[X2.s, 2.6]]);
    edge(ave, A, X2.s + 9, p1, 'bollard');
    edge(ave, A + 6.5, p0, p1, 'hedge');
    strip(flat, ave, p0, p1, 7.5, A + 6, 0.05, C.pave);
    for (const s of [p0, p1]) {
      const a = ave.at(s, A),
        b = ave.at(s, A + 6.5);
      edge.side = s === p0 ? -1 : 1;
      edge(
        line([
          [a.x, a.z],
          [b.x, b.z],
        ]),
        0,
        0,
        6.5,
        'hedge',
      );
    }
  }
  // south of the south road, north of Somapah Road, along the north and the north-east road
  {
    const so = line(soft(ext(rSouth.p, 14, 0)));
    edge.side = -1;
    edge(so, -8, 0, so.len - 3, 'hedge', [[so.len * 0.52, 26]]);
    edge(so, -8, so.len * 0.52 - 26, so.len * 0.52 + 26, 'hoard');
    const sl = line(soft(ext(rSom.p, 30, 0))),
      sE = sl.near(52, -281);
    edge.side = 1;
    edge(sl, 7.5, 0, sE, 'hedge');
    const q = sl.at(sE, 7.5),
      nn = line([
        [q.x, q.z],
        [272, -281],
      ]);
    edge.side = 1;
    edge(nn, 0, 0, 34.4, 'hoard');
    edge(nn, 0, 34.4, nn.len, 'hedge');
    const ne = line(
      soft([
        [272, -281],
        [288, -236],
        [361, -84],
        [372, -46],
      ]),
    );
    edge(ne, 0, 0, ne.len, 'hedge');
  }
  const post = new Build().box('#c8ccca', -0.97, 0, 0, 0.07, 1.05, 0.07);
  for (const y of [0.32, 0.64, 0.98]) post.box('#c8ccca', 0, y, 0, 2, 0.055, 0.055);
  inst(post.geo(), plain, rails);
  arms.forEach(([x, , z, r, l], i) => {
    st.box(i % 2 ? '#c8372d' : '#eceae4', x, 0.88, z, l, 0.14, 0.07, r);
    if (i % 3 === 0) st.box('#d9b233', x, 0, z, 0.3, 1.05, 0.3, r);
  });
  const hg = new T.BoxGeometry(3.15, 1.2, 0.95, ...(ctx.low ? [3, 1, 1] : [4, 2, 1])),
    hp = hg.attributes.position,
    hn = hg.attributes.normal;
  for (let i = 0; i < hp.count; i++) {
    const x = hp.getX(i),
      y = hp.getY(i),
      z = hp.getZ(i),
      e = Math.abs(x) > 1.5 ? 0 : 1,
      n = Math.sin(x * 5.3 + y * 4 + z * 7) * 0.5 + Math.sin(x * 2.1 - z * 6 + y * 3) * 0.5,
      c = 1 - 0.16 * Math.max(0, y / 0.6) ** 2;
    hp.setXYZ(i, x, y * (1 - 0.1 * (z / 0.475) ** 2 * (y > 0 ? 1 : 0)) + 0.58 + (y > 0 ? n * 0.09 * e : 0), z * c * (1 + n * 0.14 * e));
    hn.setXYZ(
      i,
      Math.cos(x * 5.3 + z * 7) * 0.3,
      y > -0.1 ? 0.45 + Math.max(0, y) * 0.9 : 0.1,
      Math.sign(z) * Math.abs(z / 0.475) ** 1.5 + n * 0.2,
    );
  }
  hn.needsUpdate = true;
  const hb = new Build().add(hg, '#ffffff');
  {
    const c = hb.c;
    for (let i = 0; i < c.length; i += 3) {
      const k = 0.42 + 0.5 * clamp(hb.p[i + 1] / 1.1, 0, 1);
      c[i] = c[i + 1] = c[i + 2] = k;
    }
  }
  const hedgeM = painted({ roughness: 0.95 }, 1),
    hb0 = hedgeM.onBeforeCompile;
  hedgeM.onBeforeCompile = (s) => {
    hb0(s);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\nfloat lf=n3(vW*vec3(17.,21.,17.)),lg=n3(vW*vec3(41.,37.,41.)),ld=clamp(1.-fwidth(vW.x+vW.y+vW.z)*7.,0.,1.); diffuseColor.rgb*=mix(1.,.38+.75*smoothstep(.25,.6,lf)+.45*(lg-.35),ld); diffuseColor.rgb+=vec3(.05,.07,.0)*smoothstep(.62,.8,lg)*ld;',
    );
  };
  hedgeM.customProgramCacheKey = () => 'city-hedge';
  inst(hb.geo(), hedgeM, hedges);
  const wire = canvas(256, 192, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#5b7263';
    g.lineWidth = 3;
    for (let x = 4; x < w; x += 15.5) {
      g.beginPath();
      g.moveTo(x, 6);
      g.lineTo(x, h);
      g.stroke();
    }
    g.lineWidth = 5;
    for (const y of [8, 26, 70, 114, 158, 184]) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
    g.fillStyle = '#4e6356';
    g.fillRect(0, 0, 11, h);
  });
  inst(
    new T.PlaneGeometry(3, 1.9).translate(0, 0.95, 0),
    new T.MeshStandardMaterial({ map: wire, alphaTest: 0.35, side: T.DoubleSide, roughness: 0.7 }),
    brc,
  );
  // ---------------------------------------------------------------- Upper Changi station
  const rs = main.at(sM(58)).h,
    SX = -206.5,
    SZ = 58.5,
    sn = Math.sin(rs),
    cs = Math.cos(rs),
    W = (x, z) => [SX + cs * x + sn * z, SZ - sn * x + cs * z];
  const gl = new Build(),
    sb = (c, x, y, z, w, h, d, b = st) => {
      const [a, q] = W(x, z);
      b.box(c, a, y, q, w, h, d, rs);
    },
    ss = (x, z, w, d, y0, y1, cam) => {
      const [a, q] = W(x, z);
      ctx.rbox(a, q, w, d, rs, y0, y1, cam);
    };
  const FY = 0.3;
  sb('#a9a69d', 1.6, 0.0, -8.6, 21, 0.07, 9.5);
  sb('#a9a69d', 8.4, 0.0, 0.4, 7, 0.07, 9);
  sb(C.granite, 0, 0.0, 0, 9.4, FY, 17.6);
  sb('#8d8f8e', 0, 0.0, -9, 9.4, FY / 2, 0.8);
  ctx.floor(
    [
      [-4.7, -8.8],
      [4.7, -8.8],
      [4.7, 8.8],
      [-4.7, 8.8],
    ].map(([a, b]) => W(a, b)),
    FY,
    { ceil: 4.1, name: 'Upper Changi station' },
  );
  ctx.floor(
    [
      [-4.7, -9.4],
      [4.7, -9.4],
      [4.7, -8.8],
      [-4.7, -8.8],
    ].map(([a, b]) => W(a, b)),
    FY / 2,
  );
  sb(C.tact, 0, FY, -8.35, 9, 0.015, 0.3);
  sb(C.tact, 0, FY, -2.35, 6.6, 0.015, 0.4);
  for (let x = -3.5; x < 4.6; x += 1.17) sb('#8a8c8c', x, FY, -5.3, 0.025, 0.006, 5.6);
  for (const x of [-4.45, 4.45])
    for (const z of [-8.3, -5.1, -1.9, 1.3, 4.5, 8.3]) {
      sb(C.dark, x, FY, z, 0.2, 3.9, 0.2);
      ss(x, z, 0.24, 0.24, 0, 4);
    }
  for (const x of [-1.5, 1.5]) sb(C.dark, x, FY, 8.3, 0.2, 3.9, 0.2);
  // roof: a thin tray that reaches out over the entrance, bright soffit, louvres on top
  sb('#c4c9ca', 0, 4.35, -1.2, 11.6, 0.42, 22);
  sb('#e9ebe8', 0, 4.2, -1.2, 10.9, 0.15, 21.3);
  sb(C.dark, 0, 4.77, 0.5, 9, 0.35, 15);
  for (let z = -6; z < 8; z += 0.8) sb('#9aa1a4', 0, 5.12, z, 9, 0.24, 0.12);
  for (const z of [-10.4, -7.4, -4.4, -1.4, 1.6, 4.6]) for (const x of [-2.9, 2.9]) sb('#fff6e0', x, 4.17, z, 1.5, 0.035, 0.16, glow);
  for (const x of [-4.45, 4.45]) {
    for (const [a, b] of [
      [-8.3, -5.1],
      [-5.1, -1.9],
      [-1.9, 1.3],
      [1.3, 4.5],
      [4.5, 8.3],
    ]) {
      sb('#a9c9cd', x, FY + 0.12, (a + b) / 2, 0.03, 3.5, b - a - 0.2, gl);
      sb(C.steel, x, FY, (a + b) / 2, 0.12, 0.14, b - a);
      sb(C.steel, x, 2.62, (a + b) / 2, 0.07, 0.07, b - a);
    }
    ss(x, 0, 0.16, 16.8, 0, 4, true);
  }
  sb('#a9c9cd', 0, FY + 0.12, 8.3, 8.7, 3.5, 0.03, gl);
  sb(C.steel, 0, 2.62, 8.3, 8.8, 0.07, 0.07);
  ss(0, 8.3, 9, 0.2, 0, 4, true);
  const [nx, nz] = W(0, -12.32);
  pic('name', nx, 4.36, nz, 3.7, 0.4, rs + Math.PI);
  {
    const a = W(-5.88, -3),
      b = W(5.88, -3);
    pic('name', ...[a[0], 4.36, a[1]], 3.7, 0.4, rs - Math.PI / 2);
    pic('name', b[0], 4.36, b[1], 3.7, 0.4, rs + Math.PI / 2);
    const q = W(0, -8.1);
    sb('#23282b', 0, 3.42, -8, 7.4, 0.8, 0.12);
    pic('name', q[0], 3.42, q[1], 7.4, 0.8, rs + Math.PI);
  }
  // the mouth: glass sides, rubber handrails, steel combs
  for (const x of [-3.35, 3.35]) {
    sb('#a9c9cd', x, FY, 1.6, 0.04, 0.95, 7.8, gl);
    sb('#26292b', x, FY + 0.95, 1.6, 0.09, 0.07, 8);
    ss(x, 1.7, 0.2, 8.4, 0, 1.4);
  }
  for (const x of [-1.75, -1.05, 1.05, 1.75]) {
    sb('#26292b', x, FY + 0.9, -2.15, 0.07, 0.06, 1.3);
    sb('#26292b', x, FY + 0.25, -2.78, 0.07, 0.68, 0.06);
    sb('#a5abad', x, FY, -2.15, 0.1, 0.25, 1.3);
    sb('#a9c9cd', x, FY + 0.25, -2.15, 0.03, 0.66, 1.2, gl);
  }
  sb('#26292b', 0, FY + 0.95, 5.6, 6.8, 0.07, 0.09);
  sb('#a9c9cd', 0, FY, 5.6, 6.7, 0.95, 0.04, gl);
  ss(0, 1.7, 6.9, 7.9, 0, 1.4);
  for (const x of [-2.5, 2.5]) sb('#b9bec0', x, FY, -2.1, 1.4, 0.02, 0.5);
  // the lift for wheels and prams
  sb(C.dark, 3.2, FY, 7, 2.1, 3.7, 2);
  sb('#aeb5b7', 3.2, FY + 0.05, 5.98, 1.1, 2.2, 0.04);
  sb('#6fd07a', 4.0, FY + 1.1, 5.96, 0.09, 0.14, 0.03, glow);
  ss(3.2, 7, 2.1, 2.2, 0, 4);
  // the pit: a real hole seen only through the mouth; its depth is written at the mouth, so the ground above does not hide it
  {
    const P = [],
      Cc = [],
      K = [],
      f = (a, b, c, d, col, k = 0) => {
        const q = new T.Color(col);
        for (const v of [a, b, c, a, c, d]) {
          P.push(...v);
          const dim = clamp(0.98 + v[1] * 0.1, 0.4, 1);
          Cc.push(q.r * dim, q.g * dim, q.b * dim);
          K.push(k);
        }
      },
      y0 = FY,
      zz = 2.5,
      X = 3.3,
      a = -2.3,
      end = 24,
      yb = -4.7,
      zb = a + (y0 - yb) * zz;
    for (const x of [-X, X]) {
      f([x, y0, a], [x, y0, end], [x, yb, end], [x, yb, a], '#cfd4d4');
      f([x * 0.995, y0 - 0.9, a], [x * 0.995, yb + 2.3, zb], [x * 0.995, yb + 2.12, zb], [x * 0.995, y0 - 1.08, a], '#fffbe8', 4);
    }
    f([-1.7, y0, a], [1.7, y0, a], [1.7, yb, zb], [-1.7, yb, zb], '#8b8f90', 1);
    for (const [m, n] of [
      [-X, -3.05],
      [-1.95, -1.7],
      [1.7, 1.95],
      [3.05, X],
    ])
      f([m, y0, a], [n, y0, a], [n, yb, zb], [m, yb, zb], '#5d6264');
    f([-X, yb, zb], [X, yb, zb], [X, yb, end], [-X, yb, end], '#8f8b83');
    f([-X, y0, end], [X, y0, end], [X, yb, end], [-X, yb, end], '#0f5fb4');
    for (const [x, k] of [
      [-2.5, 2],
      [2.5, 3],
    ]) {
      f([x - 0.55, y0 + 0.0, a], [x + 0.55, y0 + 0.0, a], [x + 0.55, yb + 0.05, zb], [x - 0.55, yb + 0.05, zb], '#6a6f72', k);
      for (const s of [-0.72, 0.72]) {
        f([x + s, y0 + 0, a + 0.4], [x + s, yb + 0.9, zb], [x + s, yb, zb], [x + s, y0 - 0.9, a + 0.4], '#a9c0c4');
        f(
          [x + s - 0.06, y0, a + 0.3],
          [x + s + 0.06, y0, a + 0.3],
          [x + s + 0.06, yb + 0.95, zb],
          [x + s - 0.06, yb + 0.95, zb],
          '#1f2224',
        );
      }
    }
    f([-X, y0 - 0.4, 5.5], [X, y0 - 0.4, 5.5], [X, yb + 2.9, zb], [-X, yb + 2.9, zb], '#c4c9c8');
    for (const x of [-1.6, 1.6])
      f([x - 0.1, y0 - 0.45, 5.5], [x + 0.1, y0 - 0.45, 5.5], [x + 0.1, yb + 2.85, zb], [x - 0.1, yb + 2.85, zb], '#fffbe8', 4);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3));
    g.setAttribute('k', new T.Float32BufferAttribute(K, 1));
    const u = {
      uCam: { value: V(0, 5, 0) },
      uVP: { value: new T.Matrix4() },
      uTime: U.time,
      uRect: { value: new T.Vector4(-X, a, X, 5.5) },
      uY: { value: y0 + 0.012 },
    };
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: u,
        vertexShader:
          'attribute vec3 color;attribute float k;varying vec3 c,l;varying float q;void main(){c=color;l=position;q=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 c,l;varying float q;uniform vec3 uCam;uniform mat4 uVP;uniform float uTime,uY;uniform vec4 uRect;
void main(){vec3 d=l-uCam;if(uCam.y<uY||d.y>-.0001)discard;vec3 h=uCam+d*((uY-uCam.y)/d.y);if(h.x<uRect.x||h.x>uRect.z||h.z<uRect.y||h.z>uRect.w)discard;float n=length(d);vec4 p=uVP*vec4(h-normalize(d)*(.3-.28*clamp(n/40.,0.,1.)),1.);gl_FragDepth=p.z/p.w*.5+.5;
vec3 o=c;if(q>.5&&q<3.5){float s=q<1.5?0.:(q<2.5?-uTime*.8:uTime*.8),f=fract((l.z+s)/.42),w=smoothstep(.15,.5,fwidth(l.z/.42));vec3 e=c*(.55+.6*smoothstep(.05,.3,f));if(f<.1)e=q>1.5?vec3(.75,.56,.1):vec3(.7,.7,.66);o=mix(e,c*.95,w);}o*=q>3.5?1.5:.72;gl_FragColor=vec4(o,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
      }),
    );
    m.position.set(SX, 0, SZ);
    m.rotation.y = rs;
    m.updateMatrixWorld();
    const inv = m.matrixWorld.clone().invert();
    m.frustumCulled = false;
    m.renderOrder = 1;
    m.onBeforeRender = (r, s, cam) => {
      u.uCam.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv);
      u.uVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(m.matrixWorld);
    };
    scene.add(m);
  }
  // train times, redrawn now and then
  const bc = document.createElement('canvas');
  bc.width = 512;
  bc.height = 128;
  const bt = new T.CanvasTexture(bc);
  bt.colorSpace = T.SRGBColorSpace;
  const trains = { a: 3, b: 6, t: 20 };
  const board = () => {
    const g = bc.getContext('2d'),
      h = (ctx.hour ?? 10) % 24,
      shut = h > 0.4 && h < 5.6;
    g.fillStyle = '#101416';
    g.fillRect(0, 0, 512, 128);
    g.textBaseline = 'middle';
    g.font = '700 34px Archivo, Arial, sans-serif';
    const row = (s, n, y) => {
      g.fillStyle = '#fff';
      g.textAlign = 'left';
      g.fillText(s, 20, y);
      g.fillStyle = '#ffc94d';
      g.textAlign = 'right';
      g.fillText(n, 492, y);
    };
    shut
      ? (row('No more trains', '', 38), row('First train', '5.59 am', 92))
      : (row('Bukit Panjang', trains.a ? trains.a + ' min' : 'Arr', 38), row('Expo', trains.b ? trains.b + ' min' : 'Arr', 92));
    bt.needsUpdate = true;
    return shut;
  };
  board();
  {
    const q = W(-1.2, -2.8);
    const m = new T.Mesh(new T.PlaneGeometry(2.6, 0.65), new T.MeshBasicMaterial({ map: bt }));
    m.position.set(q[0], 3.3, q[1]);
    m.rotation.y = rs + Math.PI;
    scene.add(m);
    sb('#23282b', -1.2, 2.93, -2.7, 2.75, 0.75, 0.12);
    for (const x of [-2.2, -0.2]) sb('#23282b', x, 3.65, -2.7, 0.05, 0.6, 0.05);
  }
  // totem with the network map, sign to the campus
  const TT = [-209.5, 41.2];
  st.box('#23282b', TT[0], 0, TT[1], 1.1, 3.1, 0.26, rs);
  pic('totem', TT[0] + sn * 0.14, 0.15, TT[1] + cs * 0.14, 1.05, 2.8, rs);
  pic('totem', TT[0] - sn * 0.14, 0.15, TT[1] - cs * 0.14, 1.05, 2.8, rs + Math.PI);
  ctx.rbox(TT[0], TT[1], 1.1, 0.3, rs, 0, 3);
  const [mx, mz] = W(-4.3, -6.7);
  sb('#23282b', -4.3, 0.95, -6.7, 0.08, 1.5, 2.3);
  {
    const q = W(-4.25, -6.7);
    pic('map', q[0], 1.0, q[1], 2.2, 1.42, rs + Math.PI / 2);
  }
  void mx;
  void mz;
  {
    const [a, b] = [-201.5, 39.2];
    for (const k of [-0.7, 0.7]) st.cyl(C.steel, a + cs * k, 0, b - sn * k, 0.04, 2.2, 0.04, 6);
    pic('tiles', a + sn * 0.05, 1.3, b + cs * 0.05, 1.5, 0.86, rs, true);
    ctx.rbox(a, b, 1.6, 0.2, rs, 0, 2.2);
  }
  // curry puff shop, front to the north
  const KX = 9.2,
    KZ = -1.8;
  sb('#d9d2c2', KX, 0.05, KZ + 1.2, 4.6, 2.9, 0.12);
  for (const k of [-2.24, 2.24]) sb('#d9d2c2', KX + k, 0.05, KZ, 0.12, 2.9, 2.5);
  sb('#7a2f22', KX, 2.95, KZ - 0.35, 5, 0.16, 3.4);
  sb('#c9b48c', KX, 0.05, KZ - 1.1, 4.4, 0.95, 0.5);
  sb('#e3e0d6', KX, 1.0, KZ - 1.1, 4.5, 0.05, 0.62);
  sb('#4a4643', KX, 0.05, KZ - 0.2, 4.3, 0.02, 2.2);
  sb('#a9c9cd', KX + 0.9, 1.05, KZ - 1.2, 2.2, 0.5, 0.35, gl);
  sb('#c9ccca', KX - 1.2, 1.0, KZ + 0.85, 1.4, 0.9, 0.6);
  sb('#a5abad', KX - 1.2, 2.2, KZ + 0.8, 1.6, 0.5, 0.7);
  for (let i = 0; i < 14; i++) {
    const [a, b] = W(KX + 0.02 + (i % 7) * 0.3, KZ - 1.27 + (i > 6) * 0.17);
    st.add(
      new T.SphereGeometry(0.075, 7, 4, 0, 6.3, 0, 1.57),
      ['#cf9440', '#c2832f', '#dba552'][i % 3],
      a,
      1.06,
      b,
      i,
      0,
      0,
      [1.5, 1.05, 0.9],
    );
  }
  {
    const q = W(KX, KZ - 2.07);
    pic('shop', q[0], 2.45, q[1], 4.5, 0.62, rs + Math.PI);
    sb('#b5402c', KX, 2.45, KZ - 1.99, 4.6, 0.62, 0.1);
    const m = W(KX + 0.9, KZ + 1.12);
    pic('menu', m[0], 1.45, m[1], 1.7, 1.15, rs + Math.PI);
    sb('#fff1cf', KX, 2.9, KZ - 0.5, 3.6, 0.04, 0.15, glow);
  }
  ss(KX, KZ + 1.2, 4.7, 0.2, 0, 3, true);
  for (const k of [-2.24, 2.24]) ss(KX + k, KZ, 0.2, 2.5, 0, 3, true);
  ss(KX, KZ - 1.1, 4.5, 0.62, 0, 1.1);
  const puff = new T.Mesh(
    new T.SphereGeometry(0.1, 10, 6, 0, 6.3, 0, 1.57),
    new T.MeshStandardMaterial({ color: '#d59a45', roughness: 0.6 }),
  );
  {
    const q = W(KX - 1.1, KZ - 1.2);
    puff.position.set(q[0], 1.06, q[1]);
    puff.scale.set(1.5, 1.05, 0.9);
    puff.visible = false;
    scene.add(puff);
  }
  for (const [a, b] of [
    [6.1, -5.6],
    [7.9, -6.1],
  ]) {
    const [x, z] = W(a, b);
    st.cyl('#c0bdb4', x, 0.06, z, 0.05, 0.7, 0.05, 6);
    st.cyl('#e2ded2', x, 0.75, z, 0.38, 0.04, 0.38, 14);
    for (let k = 0; k < 3; k++) st.cyl('#c8472f', x + Math.cos(k * 2.1) * 0.65, 0.06, z + Math.sin(k * 2.1) * 0.65, 0.17, 0.44, 0.14, 8);
    ctx.disc(x, z, 0.42, 0, 0.9);
  }
  // bicycles under a small roof
  const BX = -199.5,
    BZ = 30.5,
    rb = -0.5;
  {
    const c = Math.cos(rb),
      s = Math.sin(rb),
      L = (a, b) => [BX + c * a + s * b, BZ - s * a + c * b],
      cols = ['#c8472f', '#2f6f8c', '#2d2f31', '#d9b233', '#5e8a58', '#e5e3dd'];
    st.box('#9fa09b', BX, 0, BZ, 12.6, 0.06, 2.8, rb);
    st.box('#dfe2e0', BX, 2.5, BZ, 12.8, 0.1, 2.9, rb);
    for (const a of [-6, 0, 6]) {
      const [x, z] = L(a, 1.2);
      st.cyl(C.steel, x, 0, z, 0.05, 2.5, 0.05, 6);
    }
    for (let i = 0; i < 15; i++) {
      const a = -5.7 + i * 0.81,
        [x, z] = L(a, 0.55),
        up = V(x, 0.9, z);
      st.bar(C.steel, V(...[L(a - 0.2, 0.9)[0], 0.05, L(a - 0.2, 0.9)[1]]), V(L(a - 0.2, 0.3)[0], 0.75, L(a - 0.2, 0.3)[1]), 0.022, 4);
      void up;
      if ([3, 8, 12].includes(i)) continue;
      const col = cols[i % 6],
        P = (q, y) => {
          const [m, n] = L(a, q);
          return V(m, y, n);
        };
      for (const q of [-0.62, 0.42]) {
        const [m, n] = L(a, q);
        st.add(new T.TorusGeometry(0.31, 0.022, 4, 14), '#1b1c1d', m, 0.38, n, rb + Math.PI / 2);
      }
      const bb = P(-0.08, 0.36),
        seat = P(0.12, 0.86),
        hd = P(-0.46, 0.84);
      st.bar(col, bb, seat, 0.022, 4);
      st.bar(col, bb, hd, 0.022, 4);
      st.bar(col, P(0.08, 0.76), hd, 0.02, 4);
      st.bar(col, P(0.42, 0.38), bb, 0.016, 4);
      st.bar(col, P(-0.62, 0.38), P(-0.44, 1), 0.018, 4);
      st.box('#1b1c1d', ...P(0.12, 0.86).toArray(), 0.13, 0.05, 0.25, rb);
      st.box('#1b1c1d', ...P(-0.43, 1).toArray(), 0.52, 0.03, 0.03, rb);
      if (i % 3 === 1) st.box('#4a4d4f', ...P(-0.66, 0.78).toArray(), 0.34, 0.22, 0.24, rb);
    }
    ctx.rbox(BX, BZ, 12.4, 2.2, rb, 0, 1.2);
  }
  // ---------------------------------------------------------------- bus stops
  const stops = [];
  function busStop(ln, s, side, w, art, x = {}) {
    const o = side * (w / 2 + 2.6),
      p = ln.at(s, o),
      r = p.h + (side > 0 ? -Math.PI / 2 : Math.PI / 2),
      c = Math.cos(r),
      q = Math.sin(r),
      L = (a, b) => [p.x + c * a + q * b, p.z - q * a + c * b],
      B = (col, a, y, b, ww, h, d, t = st) => {
        const [m, n] = L(a, b);
        t.box(col, m, y, n, ww, h, d, r);
      }; // local z towards the road
    B('#8f9290', 0, 0.02, -0.2, 11.5, 0.06, 3.2);
    B('#e4e6e2', 0, 2.62, -0.1, 11, 0.14, 3.1);
    B('#5c8a4a', 0, 2.56, 1.42, 11, 0.24, 0.08);
    B('#cfd3d0', 0, 2.76, -0.5, 10.4, 0.1, 1.9);
    for (const a of [-5, -1.7, 1.7, 5]) {
      B('#9aa09f', a, 0.05, -1.2, 0.14, 2.6, 0.14);
      const [m, n] = L(a, -1.2);
      ctx.rbox(m, n, 0.2, 0.2, r, 0, 2.6);
    }
    for (const a of [-4.4, -2.9, -1.4, 0.1]) {
      B('#d38a3a', a, 0.44, -0.75, 1.3, 0.06, 0.42);
      B('#8d9392', a, 0.05, -0.75, 0.08, 0.4, 0.3);
    }
    {
      const [m, n] = L(-2.15, -0.75);
      ctx.rbox(m, n, 6, 0.4, r, 0, 0.55);
    }
    B('#a9c9cd', -3.3, 0.5, -1.22, 3.2, 1.7, 0.03, gl);
    B('#a9c9cd', 3.3, 0.5, -1.22, 3.2, 1.7, 0.03, gl);
    B('#2c3133', 2.9, 0.75, -1.12, 1.6, 1.35, 0.08);
    {
      const [m, n] = L(2.9, -1.06);
      pic(art, m, 0.82, n, 1.5, 1.2, r);
    }
    B('#fff6e0', 0, 2.57, -0.2, 7, 0.04, 0.12, glow);
    {
      const [m, n] = L(5.6, 1.35);
      st.cyl('#d8dbd8', m, 0, n, 0.05, 3, 0.05, 6);
      pic(art, m + q * 0.07, 2.1, n + c * 0.07, 0.95, 0.76, r + Math.PI / 2, true);
      ctx.disc(m, n, 0.12, 0, 3);
    }
    ctx.lamp(...[L(0, 0)[0], 2.4, L(0, 0)[1]], 26, 11, '#fff2d8', 0);
    const S = {
      s,
      side,
      ln,
      x: p.x,
      z: p.z,
      r,
      L,
      wait: [L(-0.5, 0.75)[0], 0, L(-0.5, 0.75)[1]],
      sit: (a) => [L(a, -0.62)[0], 0, L(a, -0.62)[1]],
    };
    stops.push(S);
    return S;
  }
  const SE = busStop(main, stopE, 1, 24, 'stopA'),
    SW = busStop(main, stopW, -1, 24, 'stopA'),
    SC = busStop(ave, stopC, -1, 15, 'stopB'),
    SD = busStop(ave, X2.s + 17.5, 1, 15, 'stopB');
  for (const [n, ln, s, o] of [
    ['road1', main, X1.s + 9, 14.4],
    ['road1', main, sM(-190), 14.4],
    ['road2', ave, X2.s - 10, -10],
    ['road2', ave, sA(205, 118), -10],
  ]) {
    const p = ln.at(s, o),
      r = p.h + (o > 0 ? -Math.PI / 2 : Math.PI / 2);
    for (const k of [-0.9, 0.9]) st.cyl('#b9bdbb', p.x + Math.cos(r) * k, 0, p.z - Math.sin(r) * k, 0.035, 1, 0.035, 5);
    pic(n, p.x + Math.sin(r) * 0.05, 0.75, p.z + Math.cos(r) * 0.05, 2.4, 0.29, r, true);
    ctx.rbox(p.x, p.z, 2.4, 0.2, r, 0, 1.1);
  }
  // ---------------------------------------------------------------- street lamps and trees along the roads
  const lampRow = (ln, o, a, b, step) => {
    for (let s = a; s < b; s += step) {
      const p = ln.at(s, o),
        r = p.h + (o > 0 ? -Math.PI / 2 : Math.PI / 2);
      if (Math.hypot(p.x - SX, p.z - SZ) > 11) lamps.push([p.x, 0, p.z, r]);
    }
  };
  lampRow(main, 13.6, sM(-340), sM(320), 34);
  lampRow(main, -13.6, sM(-323), sM(337), 34);
  lampRow(ave, -9, sA(500, -103), sA(80, 268), 33);
  lampRow(ave, 9, sA(480, -94), sA(95, 250), 33);
  lampRow(som, 6, 10, som.len - 60, 32);
  const lb = new Build();
  lb.cyl('#aab0b0', 0, 0, 0, 0.12, 9.2, 0.07, 7);
  lb.bar('#aab0b0', V(0, 9, 0), V(0, 9.7, 2.3), 0.05, 5);
  lb.box('#8d9494', 0, 9.62, 2.6, 0.34, 0.12, 0.95);
  inst(lb.geo(), plain, lamps);
  const lh = inst(new T.BoxGeometry(0.26, 0.05, 0.8).translate(0, 9.58, 2.6), new T.MeshBasicMaterial({ color: '#777' }), lamps);
  lh.receiveShadow = false;
  lamps.forEach(([x, , z, r]) => {
    ctx.disc(x, z, 0.22, 0, 3);
    if (Math.hypot(x + 215, z - 30) < 75) ctx.lamp(x + Math.sin(r) * 2.6, 7.5, z + Math.cos(r) * 2.6, 90, 24, '#ffd9a0', 0);
  });
  {
    const [a, b] = W(0, -5),
      [c, d] = W(0, -11),
      [e, f] = W(KX, KZ - 2.6);
    ctx.lamp(a, 3.7, b, 45, 13, '#fff4dd', 0.25);
    ctx.lamp(c, 3.7, d, 40, 14, '#fff4dd', 0);
    ctx.lamp(e, 2.7, f, 24, 9, '#ffdca0', 0.1);
  }
  const tree = (x, z, s) =>
    trees.push([
      x,
      0,
      z,
      R(0, 6),
      [s * R(0.9, 1.15), s * R(0.85, 1.1), s * R(0.9, 1.15)],
      ['#ffffff', '#e8f0d8', '#d9e6c4', '#f3eed2'][Math.floor(rnd() * 4)],
    ]);
  for (let s = 60; s < main.len - 100; s += 19) {
    const p = main.at(s, -21 - R(0, 3));
    if (s < wa - 4 || s > wb + 4) tree(p.x, p.z, R(0.95, 1.35));
    else {
      const q = main.at(s, -24);
      tree(q.x, q.z, 1.2);
    }
    if (s % 38 < 19) {
      const q = main.at(s + 7, -31 - R(0, 6));
      tree(q.x, q.z, R(0.8, 1.2));
    }
  }
  for (let s = 40; s < ave.len - 60; s += 21) {
    const p = ave.at(s, 18.5 + R(0, 4));
    tree(p.x, p.z, R(0.85, 1.25));
  }
  for (let x = -148; x < 45; x += 17) {
    tree(x, -224 - R(0, 6), R(0.8, 1.2));
  }
  for (let x = 80; x < 270; x += 18) tree(x, -290 - R(0, 6), R(0.8, 1.2));
  for (let x = -190; x < 150; x += 20) {
    const q = 84 + (x + 190) * 0.12 + 42 + R(0, 6);
    tree(x, q, R(0.7, 1.05));
  }
  for (let k = 0; k < 12; k++) tree(298 + k * 7 + R(4, 9), -240 + k * 15.5, R(0.8, 1.2));
  for (const [z, d] of [
    [-300, 35],
    [-205, 95],
    [-190, 112],
    [-105, 100],
    [-20, 108],
    [-5, 40],
    [60, 112],
    [72, 36],
    [160, 100],
    [168, 40],
    [270, 105],
    [-255, 110],
    [-160, 40],
    [-90, 118],
    [100, 118],
    [190, 118],
  ])
    for (let k = 0; k < 3; k++) {
      const p = main.at(sM(z + R(-13, 13)), -d - R(-9, 9));
      tree(p.x, p.z, R(0.8, 1.2));
    }
  // ---------------------------------------------------------------- the housing estate across the main road
  const zones = [
    [62, 142, -43, -28],
    [-104, -26, -42.5, -28],
    [-9, 13, -56, -30],
    [-13, 17, -82, -62],
  ].map(([a, b, c, d]) => [sM(a), sM(b), c, d]);
  let parked = [];
  for (let i = trees.length; i--;) {
    const t = trees[i],
      s = main.near(t[0], t[2]),
      q = main.at(s, 0),
      o = (t[0] - q.x) * Math.cos(q.h) - (t[2] - q.z) * Math.sin(q.h);
    if (zones.some(([a, b, c, d]) => s > a - 2 && s < b + 2 && o > c - 2 && o < d + 2)) trees.splice(i, 1);
  }
  function estate() {
    const cars = [],
      on = (s, o) => main.at(s, o),
      box = (c, s, o, y, w, h, d, r = 0, t = st) => {
        const p = on(s, o);
        t.box(c, p.x, y, p.z, w, h, d, p.h + r);
      }; // w across the road, d along it
    for (const [a, b] of zones.slice(0, 2)) {
      strip(flat, main, a - 1, b + 1, -43, -27.6, 0.03, '#a9a69d');
      strip(flat, main, a, b, -42.4, -28.2, 0.05, '#63676a');
      for (let s = a + 1, i = 0; s < b - 1.2; s += 2.5, i++)
        for (const [o0, o1, k] of [
          [-42.2, -37.4, -1],
          [-33.2, -28.4, 1],
        ]) {
          strip(flat, main, s - 0.05, s + 0.05, o0, o1, 0.07, '#dcdcd6', 3);
          if (rnd() < (ctx.low ? 0.22 : 0.4)) {
            const p = on(s + 1.25, (o0 + o1) / 2 + R(-0.15, 0.15));
            cars.push([p.x, p.z, p.h + ((rnd() < 0.7 ? k : -k) * Math.PI) / 2 + R(-0.03, 0.03)]);
          }
        }
    }
    // the path under a long low roof, posts every 6 m
    const p0 = sM(-128),
      p1 = sM(170);
    strip(flat, main, p0, p1, -47.4, -44.6, 0.04, C.pave);
    for (let s = p0; s < p1 - 6; s += 6) {
      box('#dfe2e0', s + 3, -46, 2.55, 3.1, 0.14, 6.05);
      box('#8f4a39', s + 3, -44.4, 2.5, 0.08, 0.26, 6.05);
      box('#e6e4dc', s, -44.8, 0, 0.18, 2.55, 0.18);
      box('#e6e4dc', s, -47.2, 0, 0.18, 2.55, 0.18);
    }
    for (const z of [-14, 20, 40]) {
      const s = sM(z);
      strip(flat, main, s - 1.1, s + 1.1, -45, -21, 0.035, C.pave, 3);
      strip(flat, main, s - 1.1, s + 1.1, -66, -47, 0.035, C.pave, 3);
    }
    // playground: soft floor in two colours, a tower with a slide, a swing, a ball court behind it
    const s0 = sM(2),
      o0 = -38,
      disc = (r, y, c, ds, dof) => {
        const p = on(s0 + ds, o0 + dof);
        flat.add(new T.CircleGeometry(r, 22), c, p.x, y, p.z, 0, -Math.PI / 2);
      };
    disc(7.6, 0.05, '#c9c7c0', 0, 0);
    disc(7.2, 0.07, '#b9573f', 0, 0);
    disc(3.4, 0.085, '#e0ad45', -2.5, 1.5);
    disc(2.5, 0.085, '#4a7f97', 3.6, -1.4);
    for (const a of [-0.9, 0.9]) for (const d of [-0.9, 0.9]) box('#3c6f8f', s0 - 2.5 + a, o0 + 1.5 + d, 0.05, 0.14, 3.1, 0.14);
    box('#d9b233', s0 - 2.5, o0 + 1.5, 1.35, 2, 0.1, 2);
    {
      const p = on(s0 - 2.5, o0 + 1.5);
      st.add(new T.ConeGeometry(1.75, 1.1, 4).rotateY(Math.PI / 4), '#c8372d', p.x, 3.7, p.z, p.h);
    }
    box('#3f8a5c', s0 - 2.5, o0 + 0.55, 1.45, 0.06, 0.8, 1.8);
    {
      const p = on(s0 - 1.5, o0 + 1.5),
        q = on(s0 + 1.6, o0 + 1.5);
      for (const k of [-0.32, 0, 0.32]) {
        const n = [Math.cos(p.h) * k, -Math.sin(p.h) * k];
        st.bar(k ? '#d8462f' : '#e8a33a', V(p.x + n[0], 1.5, p.z + n[1]), V(q.x + n[0], 0.25, q.z + n[1]), k ? 0.07 : 0.2, 6);
      }
    }
    for (const d of [-1.7, 1.7]) {
      const p = on(s0 + 3.6, o0 - 1.4 + d),
        a = on(s0 + 2.8, o0 - 1.4 + d),
        b = on(s0 + 4.4, o0 - 1.4 + d);
      for (const q of [a, b]) st.bar('#3c6f8f', V(q.x, 0.05, q.z), V(p.x, 2.5, p.z), 0.06, 6);
    }
    {
      const a = on(s0 + 3.6, o0 - 3.1),
        b = on(s0 + 3.6, o0 + 0.3);
      st.bar('#3c6f8f', V(a.x, 2.5, a.z), V(b.x, 2.5, b.z), 0.06, 6);
      for (const d of [-0.8, 0.8]) {
        box('#26292b', s0 + 3.6, o0 - 1.4 + d, 0.55, 0.5, 0.06, 0.24);
        for (const e of [-0.22, 0.22]) box('#9aa0a2', s0 + 3.6, o0 - 1.4 + d + e, 0.6, 0.02, 1.9, 0.02);
      }
    }
    for (const [ds, dof] of [
      [-6.5, -6],
      [6.5, -6],
      [7.5, 5],
    ]) {
      box('#a87c50', s0 + ds, o0 + dof, 0.42, 0.42, 0.06, 1.7);
      box('#8d9392', s0 + ds, o0 + dof, 0, 0.34, 0.42, 1.3);
    }
    {
      const a = sM(-10),
        b = sM(16);
      strip(flat, main, a - 1, b + 1, -81, -63, 0.05, '#4d7a63');
      strip(flat, main, a, b, -80, -64, 0.065, '#a8553c');
      for (const o of [-79.9, -72, -64.1]) strip(flat, main, a, b, o - 0.05, o + 0.05, 0.08, '#efece2');
      for (const s of [a, (a + b) / 2, b]) strip(flat, main, s - 0.05, s + 0.05, -80, -64, 0.08, '#efece2');
      for (const [s, k] of [
        [a - 0.6, 1],
        [b + 0.6, -1],
      ]) {
        box('#4b5054', s, -72, 0, 0.16, 3.4, 0.16);
        box('#eceae4', s + k * 0.5, -72, 2.9, 1.7, 1.05, 0.05);
      }
    }
    // hedges and small trees along the blocks, tables under the trees
    for (let s = sM(-125); s < sM(165); s += 3.2) {
      if ([-14, 20, 40].some((z) => Math.abs(sM(z) - s) < 2.6)) continue;
      const p = on(s, -26.3);
      if (s % 40 < 30)
        hedges.push([
          p.x,
          0,
          p.z,
          p.h - Math.PI / 2,
          [1, R(0.55, 0.75), 0.9],
          ['#8aa45c', '#7f9a55', '#a9707f', '#93a860'][Math.floor(s / 10) % 4],
        ]);
    }
    for (const [z, o, k] of [
      [-20, -52, 0.9],
      [-17, -34, 0.8],
      [18, -36, 0.85],
      [19, -52, 0.95],
      [27, -31, 1],
      [45, -33, 0.9],
      [52, -52, 0.8],
      [-122, -36, 1.05],
      [-114, -31, 0.9],
      [150, -38, 1],
      [-3, -58.5, 0.8],
      [10, -59, 0.75],
    ]) {
      const p = on(sM(z), o);
      tree(p.x, p.z, k);
    }
    for (const [z, o] of [
      [-18, -40],
      [24, -40],
      [48, -40],
    ]) {
      const p = on(sM(z), o);
      st.cyl('#c9c5ba', p.x, 0, p.z, 0.12, 0.7, 0.12, 8);
      st.cyl('#d8d4c9', p.x, 0.7, p.z, 0.5, 0.07, 0.5, 14);
      for (let k = 0; k < 4; k++)
        st.cyl('#bdb9ae', p.x + Math.cos(k * 1.57) * 0.95, 0, p.z + Math.sin(k * 1.57) * 0.95, 0.19, 0.44, 0.19, 9);
    }
    return cars;
  }
  {
    const n = hedges.length;
    parked = estate();
    inst(hb.geo(), hedgeM, hedges.slice(n));
  }
  ctx.cityTrees = [trees.length];
  for (let i = trees.length; i--;) {
    const v = Math.sin(trees[i][0] * 12.9898 + trees[i][2] * 78.233) * 43758.5453;
    if (v - Math.floor(v) > 0.2) trees.splice(i, 1);
  }
  ctx.cityTrees.push(trees.length); // four in five left out, so that one sees the campus
  const fo = foliage(),
    blobs = [
      [0, 8, 0, 3],
      [3, 7.4, 1, 2.3],
      [-2.9, 7.6, 1.2, 2.4],
      [0.8, 7.5, -3, 2.4],
      [-1.4, 7.1, 3.1, 2],
      [1.6, 9, 1, 2],
    ].map(([x, y, z, r]) => ({ p: V(x, y, z), r, f: 0.55 })),
    cr = inst(fo.crown(blobs, ctx.low ? 9 : 13, 1.25, '#7f9a4e'), fo.leafM, trees, true);
  cr.customDepthMaterial = fo.depth;
  const tb = new Build().cyl('#6d5f50', 0, 0, 0, 0.26, 5, 0.17, 6);
  for (const [x, y, z] of [
    [2.4, 7.2, 0.8],
    [-2.3, 7.4, 0.9],
    [0.6, 7.3, -2.3],
  ])
    tb.bar('#6d5f50', V(0, 4.6, 0), V(x, y, z), 0.12, 4, 0.05);
  inst(
    tb.geo(),
    plain,
    trees.map((t) => t.slice(0, 5)),
  );
  {
    const hl = Array.from({ length: 5 }, (_, i) => ({ p: V((i - 2) * 0.66, 0.66, 0), r: 0.7, f: 0.95 })),
      m = inst(fo.crown(hl, ctx.low ? 2 : 4, 0.22, '#93ad58'), fo.leafM, hedges);
    m.name = 'city hedge leaves';
    ctx.update((dt, t, P) => {
      const v = P.y > 14 || P.x < -60 || P.x > 170;
      if (v !== m.visible) for (const o of scene.children) if (/city (hedge leaves|parked)/.test(o.name)) o.visible = v;
    });
  }
  // ---------------------------------------------------------------- the skyline
  buildSkyline({ T, F, R, rnd, main, ave, sM, sA, pic, glow, V });
  {
    /* the skyline is a painted backdrop: nobody walks or rides closer than 20 m to it (the bus stops across the roads are 22 m and more from it). main.js and bikes.js ask after their own limits. */ const D = 20,
      near = F.fp.filter(([x, z, w, d]) => {
        const r = Math.hypot(w, d) + D;
        return x + r > -262 && x - r < 380 && z + r > -285 && z - r < 205;
      });
    for (const [x, z, w, d, c, s] of near)
      F.box(
        x,
        z,
        w * 2 + 5,
        d * 2 + 5,
        Math.atan2(s, c),
        0,
        0.1,
        [0.42, 0.42, 0.4],
        [0, 0],
        0,
        [0.42, 0.42, 0.4],
      ); /* and each stands on paving, not in the grass */
    ctx.edge = (o) => {
      for (let n = 0; n < 2; n++)
        for (const [x, z, w, d, c, s] of near) {
          const dx = o.x - x,
            dz = o.z - z,
            A = c * dx - s * dz,
            B = s * dx + c * dz,
            ex = Math.abs(A) - w,
            ez = Math.abs(B) - d;
          if (ex >= D || ez >= D) continue;
          let a = 0,
            b = 0;
          if (ex > 0 && ez > 0) {
            const l = Math.hypot(ex, ez);
            if (l >= D) continue;
            a = ((Math.sign(A) * ex) / l) * (D - l);
            b = ((Math.sign(B) * ez) / l) * (D - l);
          } else if (ex > ez) a = (A < 0 ? -1 : 1) * (D - ex);
          else b = (B < 0 ? -1 : 1) * (D - ez);
          o.x += c * a + s * b;
          o.z += -s * a + c * b;
        }
    };
  }
  const fm = facadeMaterial(T),
    fmesh = new T.Mesh(F.geo(T), fm);
  fmesh.frustumCulled = false;
  scene.add(fmesh);
  // ---------------------------------------------------------------- meshes
  const fl = flat.mesh(painted({ roughness: 0.95 }, 0.55), false);
  fl.material.polygonOffset = true;
  fl.material.polygonOffsetFactor = -1;
  fl.material.polygonOffsetUnits = -1;
  scene.add(fl, st.mesh(plain));
  const gm = gl.mesh(
    new T.MeshStandardMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.24,
      roughness: 0.08,
      metalness: 0.1,
      envMapIntensity: 1.6,
      depthWrite: false,
    }),
    false,
  );
  gm.receiveShadow = false;
  gm.renderOrder = 2;
  scene.add(gm);
  const glowM = new T.MeshBasicMaterial({ vertexColors: true });
  const gmesh = glow.mesh(glowM, false);
  gmesh.receiveShadow = false;
  scene.add(gmesh);
  const qg = new T.BufferGeometry();
  qg.setAttribute('position', new T.Float32BufferAttribute(quads.p, 3));
  qg.setAttribute('normal', new T.Float32BufferAttribute(quads.n, 3));
  qg.setAttribute('uv', new T.Float32BufferAttribute(quads.uv, 2));
  qg.setIndex(quads.i);
  const signM = new T.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#fff', emissiveIntensity: 0.12, roughness: 0.55 });
  scene.add(new T.Mesh(qg, signM));
  // light discs of all signals
  for (const s of signals) for (const h of s.heads) heads.push({ ...h, sig: s });
  const disc = inst(
    new T.CircleGeometry(0.115, 12),
    new T.MeshBasicMaterial(),
    heads.map((h) => [h.x, h.y, h.z, h.h, 1, '#222']),
  );
  disc.receiveShadow = false;
  const ON = { red: '#ff3a28', amber: '#ffb52e', green: '#2fe88a', stop: '#ff3a28', walk: '#2fe88a' },
    tc = new T.Color();
  const paint = (sig) => {
    const on = { go: ['green', 'stop'], amber: ['amber', 'stop'], halt: ['red', 'walk'], clear: ['red', 'stop'] }[sig.state];
    heads.forEach((h, i) => {
      if (h.sig === sig) disc.setColorAt(i, tc.set(on.includes(h.k) ? ON[h.k] : '#1d2022').multiplyScalar(on.includes(h.k) ? 1.8 : 1));
    });
    disc.instanceColor.needsUpdate = true;
  };
  signals.forEach(paint);
  const NEXT = { go: ['amber', 3], amber: ['halt', 13], halt: ['clear', 3], clear: ['go', 40] };
  // ---------------------------------------------------------------- traffic and aeroplanes
  const cab = (() => {
      const D = PLAN.DROPOFF,
        [x, z] = D.c,
        hz = D.len / 2 - D.r,
        S = rSouth.p,
        zr = S[3][1],
        rr = 7.7,
        L = [
          [S[1][0] + 6, S[1][1] - 1],
          [S[2][0], S[2][1] - 2],
          [x - 12, zr - 2],
          [x - 4.5, zr - 3.5],
          [x - 2.1, zr - 9],
          [x - 2.1, z + hz + 9],
          [x - 5.6, z + hz + 3.5],
          [x - rr, z + hz - 3],
          [x - rr, z],
          [x - rr, z - hz],
        ];
      for (let i = 1; i < 8; i++) {
        const a = Math.PI + (i / 8) * Math.PI;
        L.push([x + Math.cos(a) * rr, z - hz + Math.sin(a) * rr]);
      }
      L.push(
        [x + rr, z - hz],
        [x + rr, z],
        [x + rr, z + hz - 3],
        [x + 5.6, z + hz + 3.5],
        [x + 2.1, z + hz + 9],
        [x + 2.1, zr - 9],
        [x + 4.5, zr - 3.5],
        [x + 12, zr - 2.2],
        [S[4][0], S[4][1] - 2],
        [S[5][0], S[5][1] - 2],
        [S[6][0] - 6, S[6][1] - 2],
      );
      const ln = line(soft(L));
      return { ln, s: ln.near(x - rr, z - 3) };
    })(),
    traffic = vehicles(ctx, { scene, T, R, rnd, line, main, ave, som, signals, stops, cab });
  traffic.parked(parked);
  nights.push((n) => {
    lh.material.color
      .set('#8d9090')
      .lerp(tc.set('#ffdfae'), n)
      .multiplyScalar(1 + n * 1.2);
    glowM.color.setScalar(0.85 + n * 0.75);
    signM.emissiveIntensity = 0.1 + n * 0.55;
    fm.userData.night.value = n;
    traffic.night(n);
  });
  let bt0 = 0;
  ctx.update((dt, t, P) => {
    for (const s of signals) {
      s.t -= dt;
      if (s.req && s.state === 'go') {
        s.t = Math.min(s.t, 1.4);
        s.req = false;
      }
      if (s.t <= 0) {
        [s.state, s.t] = NEXT[s.state];
        paint(s);
      }
    }
    traffic.step(dt, t, P);
    if ((bt0 -= dt) < 0) {
      bt0 = 12;
      trains.a = trains.a > 0 ? trains.a - 1 : 5;
      trains.b = trains.b > 0 ? trains.b - 1 : 7;
      board();
    }
  });
  people(ctx, {
    T,
    W,
    FY,
    rs,
    SX,
    SZ,
    KX,
    KZ,
    BX,
    BZ,
    TT,
    signals: [X1, X2],
    stops: { SE, SW, SC, SD },
    traffic,
    trains,
    board,
    puff,
    main,
    sM,
  });
  street(ctx, { scene, signals: [X1, X2], stops: [SE, SW, SC, SD], traffic, W, rs, KX, KZ, main, cabStop: cab });
  const [px, pz] = W(0, -11.5);
  ctx.place('mrt', px, 0, pz, rs + Math.PI);
}
