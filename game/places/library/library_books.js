// The books of the library: 21 titles, one picture for all spines and covers, one shape with a round back, boards and a paper block,
// thousands of them in one InstancedMesh. Every one can be taken out: hold(i) makes it a thing when somebody stands in front of the shelf.
import * as T from '../../engine/three.module.min.js';
import { canvas } from '../../engine/kit.js';
import { seeded, type } from '../centre/centre_close.js';
const V = (x, y, z) => new T.Vector3(x, y, z),
  PI = Math.PI;
/** Shelf marks: colour of the little label. */
export const SUBJECT = {
  NA: ['Architecture', '#e0782c'],
  TA: ['Engineering', '#4f9a3c'],
  QA: ['Maths and code', '#2f78b4'],
  PR: ['Stories', '#8a4f9e'],
};
/** title, author, shelf mark, colours it comes in, light letters?, what one reads inside (left to right, short) */
export const TITLES = [
  [
    'The Honest Column',
    'R. Tay',
    'NA',
    ['#b8452f', '#7d3f2c'],
    1,
    ['A column never asks for a feature wall.', 'Chapter 3: Columns that wish they were trees.', 'If you box it up with gypsum, it knows.'],
  ],
  [
    'Small Rooms',
    'M. Osman',
    'NA',
    ['#e9e4d8', '#d9d2c0'],
    0,
    [
      'The smallest room in this book is a lift.',
      'A bed, a window, a kettle. In that order.',
      'The book is enormous. The author apologises.',
    ],
  ],
  [
    'Shade: a Manual',
    'P. Krishnan',
    'NA',
    ['#2f6f63', '#1f4f49'],
    1,
    [
      'One metre of overhang buys two hours of afternoon.',
      'Every student draws the sun once and then forgets it.',
      'Plate 9: a carpark, 3 pm, the coolest place in town.',
    ],
  ],
  [
    'Stairs and Regret',
    'L. Haber',
    'NA',
    ['#33383c', '#23272a'],
    1,
    [
      'Twice the riser plus the going. You know this. You still checked.',
      'A stair with nobody on it is a sculpture with a handrail.',
      'The appendix lists every stair that was too steep.',
    ],
  ],
  [
    'Wind Loads for Worriers',
    'S. Goh',
    'TA',
    ['#3d7a52', '#5f8f3c'],
    1,
    [
      'It will move. That is not the same as falling.',
      'Table 4: things that flew off roofs, by weight.',
      'Your canopy is a sail. Please bolt the sail.',
    ],
  ],
  [
    'Fluid Mechanics, 9th ed.',
    'Ito and Rao',
    'TA',
    ['#17191d', '#1f2329'],
    1,
    [
      'Water finds the one gap you did not draw.',
      'Problem 7.12 has been wrong since the 3rd edition.',
      'In this chapter nothing is viscous. In life, everything.',
    ],
  ],
  [
    'Beams, a Love Story',
    'C. Fong',
    'TA',
    ['#d97b35', '#c8602a'],
    1,
    ['They met at midspan. There was tension at the bottom.', 'He deflected. She had a camber.', 'Span over twenty, and nobody gets hurt.'],
  ],
  [
    'Soil and Other Letdowns',
    'J. Sim',
    'TA',
    ['#8a6b43', '#6f5636'],
    1,
    [
      'Marine clay: see also sorrow.',
      'Under every good building is somebody who worried about mud.',
      'Figure 2: the hole. Figure 3: the hole, full of water.',
    ],
  ],
  [
    'Linear Algebra, Again',
    'D. Wee',
    'QA',
    ['#5b4b93', '#6d5aa8'],
    1,
    [
      'A matrix is a machine for moving arrows.',
      'You learned this in year one. Welcome back.',
      'The eigenvector does not turn. Be like the eigenvector.',
    ],
  ],
  [
    'Proofs Nobody Wanted',
    'K. Lund',
    'QA',
    ['#4a6fa5', '#38598a'],
    1,
    [
      'We leave the hard part to the reader, who has a crit.',
      'Assume the staircase is infinite.',
      'Q.E.D. is Latin for "please stop asking".',
    ],
  ],
  [
    'Graphs',
    'N. Bakri',
    'QA',
    ['#e6e0d2', '#dcd6c6'],
    0,
    [
      'A campus is a graph. The canteen has the highest degree.',
      'Shortest path from studio to bed: see chapter 11, open problems.',
      'Every node here is somebody waiting for a lift.',
    ],
  ],
  [
    'Compilers at 3 am',
    'T. Cheong',
    'QA',
    ['#22262b', '#2c3239'],
    1,
    [
      'Line 1: missing bracket. Line 2: missing sleep.',
      'The parser is the friend who corrects your grammar.',
      'It works. Do not touch it. Walk away slowly.',
    ],
  ],
  [
    'The Last Bus',
    'A. Yeo',
    'PR',
    ['#7d3f63', '#9a4a72'],
    1,
    [
      'He ran. The driver saw him run. The driver was also tired.',
      'Upper deck, front seat, nobody else: that was the year.',
      'At the interchange the lights go off in rows.',
    ],
  ],
  [
    'Poems for Lifts',
    'R. Menon',
    'PR',
    ['#cfd6de', '#b9c4cf'],
    0,
    [
      'Level four, a stranger. Level five, a stranger still.',
      'Door closing. Door closing. Me too.',
      'We all look up at the number as if it could love us.',
    ],
  ],
  [
    'A Cat in Tampines',
    'S. Lau',
    'PR',
    ['#e2b13c', '#d9a02c'],
    0,
    [
      'The cat owned blocks 201 to 214 and one auntie.',
      'On Tuesdays there was fish. On Wednesdays there was patience.',
      'Nobody named him. Everybody called him something.',
    ],
  ],
  [
    'Monsoon, Interrupted',
    'F. Aziz',
    'PR',
    ['#2f6f8f', '#245a76'],
    1,
    [
      'It rained so hard the carpark became a sentence.',
      'My mother phoned to ask if it was raining here also.',
      'Afterwards the drains sang for an hour.',
    ],
  ],
  [
    'Rain House, Ipoh',
    'Monograph',
    'NA',
    ['#3f6f86'],
    1,
    [
      'The gutter is wider than the bedroom. The whole house is a drawing of water.',
      'Page 23: one big gutter, 1:20. Somebody has kissed this page with kopi.',
      'When it rains the owner turns off the radio.',
    ],
  ],
  [
    'Salt Barn School, Kampot',
    'Monograph',
    'NA',
    ['#d8d2c2'],
    0,
    [
      'Walls that stop 40 cm below the roof. No aircon, no regrets.',
      'You measure the gap with your finger. It is still 40 cm.',
      'The children named the gap "the sky shelf".',
    ],
  ],
  [
    'Slow Ramp Library, Penang',
    'Monograph',
    'NA',
    ['#a83f35'],
    1,
    [
      'It takes nine minutes to reach the top. The architect called this generous.',
      'Halfway there is a chair. Nobody planned the chair.',
      'You trace the ramp with your finger. Eleven seconds. Cheater.',
    ],
  ],
  [
    'Concrete, Slowly',
    'O. Brandt',
    'NA',
    ['#8f989b'],
    0,
    [
      'Day 1: grey. Day 7: grey. Day 28: grey, but strong.',
      'Formwork is the model. The building is only the print.',
      'The library stamp in here says 19 days ago.',
    ],
  ],
  [
    'Gutters of SE Asia, Vol. 1',
    'H. Lim',
    'NA',
    ['#c9b06a'],
    0,
    [
      'Nobody has read this page since 2015. Hello.',
      'Volume 2 begins where the downpipe ends.',
      'Plate 1: a gutter in Muar, seen from below, in love.',
    ],
  ],
];
export const MONO = { rain: 16, salt: 17, ramp: 18 },
  OVERDUE = 19,
  HIDDEN = 20;
const SW = 48,
  CW = 128,
  CH = 170,
  CY = 512;
/** The picture. Alpha: 1 takes the colour of the book, 0.5 keeps what is painted. */
function atlas() {
  return canvas(1024, 1024, (g) => {
    g.clearRect(0, 0, 1024, 1024);
    const raw = (c, a = 0.5) => {
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = c;
        g.globalAlpha = a;
      },
      cut = (x, y, w, h) => {
        g.globalAlpha = 1;
        g.clearRect(x, y, w, h);
      },
      block = (x, y, w, h, c) => {
        cut(x, y, w, h);
        raw(c);
        g.fillRect(x, y, w, h);
      };
    const words = (t, x, y, s, c, max, turn) => {
      g.save();
      g.translate(x, y);
      if (turn) g.rotate(PI / 2);
      g.textAlign = turn ? 'left' : 'left';
      g.textBaseline = 'middle';
      let z = s;
      do g.font = `800 ${z--}px Archivo, Arial, sans-serif`;
      while (g.measureText(t).width > max && z > 9);
      g.globalCompositeOperation = 'destination-out';
      g.globalAlpha = 1;
      g.fillText(t, 0, 0);
      raw(c);
      g.fillText(t, 0, 0);
      g.restore();
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    };
    TITLES.forEach(([t, a, sub, , light], i) => {
      const x = i * SW,
        ink = light ? '#f6efdc' : '#23272a',
        q = seeded(t);
      g.globalAlpha = 1;
      const s = g.createLinearGradient(x, 0, x + SW, 0);
      s.addColorStop(0, '#b9b9b9');
      s.addColorStop(0.3, '#ffffff');
      s.addColorStop(0.7, '#f4f4f4');
      s.addColorStop(1, '#a4a4a4');
      g.fillStyle = s;
      g.fillRect(x, 0, SW, 448);
      g.fillStyle = 'rgba(0,0,0,.18)';
      g.fillRect(x, 6, SW, 2);
      g.fillRect(x, 440, SW, 2);
      if (i % 3 === 0) for (const y of [30, 34, 330]) block(x, y, SW, i % 2 ? 3 : 2, ink);
      if (i % 3 === 1) block(x, 312, SW, 26, ink);
      words(t.toUpperCase(), x + SW / 2, 44, i % 3 === 1 ? 26 : 23, ink, 258, true);
      if (i % 3 !== 1) words(a, x + SW / 2, 346 - 24, 12, ink, 60, false);
      block(x + 3, 366, SW - 6, 54, '#f3f0e4');
      block(x + 3, 366, SW - 6, 9, SUBJECT[sub][1]);
      g.globalAlpha = 0.5;
      g.globalCompositeOperation = 'source-over';
      cut(x + 3, 376, 0, 0);
      g.fillStyle = '#2a2d2f';
      g.textAlign = 'center';
      g.font = '800 15px Archivo, Arial';
      g.fillText(sub, x + SW / 2, 391);
      g.font = '700 11px Archivo, Arial';
      g.fillText(String(720 + i * 13), x + SW / 2, 404);
      g.fillText(a.slice(0, 3).toUpperCase(), x + SW / 2, 416);
      // front cover: a block of colour, one drawing, the title
      const cx = (i % 8) * CW,
        cy = CY + Math.floor(i / 8) * CH;
      g.globalAlpha = 1;
      g.fillStyle = '#fff';
      g.fillRect(cx, cy, CW, CH);
      g.fillStyle = 'rgba(0,0,0,.16)';
      g.fillRect(cx + 7, cy, 2, CH);
      g.save();
      g.beginPath();
      g.rect(cx + 14, cy + 52, CW - 26, CH - 78);
      g.clip();
      block(cx + 14, cy + 52, CW - 26, CH - 78, light ? '#efe8d6' : '#2c3134');
      g.globalAlpha = 0.5;
      g.strokeStyle = g.fillStyle = light ? '#23272a' : '#efe8d6';
      g.lineWidth = 2;
      const k = i % 6;
      for (let n = 0; n < 9; n++) {
        g.beginPath();
        if (k === 0) g.rect(cx + 20 + n * 11, cy + 66 + q() * 20, 6, 80);
        if (k === 1) g.strokeRect(cx + 24 + n * 4, cy + 60 + n * 4, 84 - n * 8, 74 - n * 8);
        if (k === 2) {
          g.moveTo(cx + 14, cy + 70 + n * 9);
          g.bezierCurveTo(cx + 45, cy + 56 + n * 9, cx + 80, cy + 86 + n * 9, cx + 118, cy + 66 + n * 9);
        }
        if (k === 3) {
          g.moveTo(cx + 18 + n * 11, cy + 142);
          g.lineTo(cx + 18 + n * 11, cy + 136 - n * 8);
          g.lineTo(cx + 29 + n * 11, cy + 136 - n * 8);
        }
        if (k === 4) g.arc(cx + 64, cy + 98, 6 + n * 4, 0, 4.4 + n * 0.2);
        if (k === 5) {
          g.moveTo(cx + 20 + q() * 90, cy + 56 + q() * 80);
          g.lineTo(cx + 20 + q() * 90, cy + 56 + q() * 80);
        }
        k === 0 ? g.fill() : g.stroke();
      }
      g.restore();
      g.globalAlpha = 1;
      const two = t.length > 15 ? [t.slice(0, t.lastIndexOf(' ', 15)), t.slice(t.lastIndexOf(' ', 15) + 1)] : [t];
      two.forEach((s2, n) => words(s2, cx + 14, cy + 17 + n * 17, 16, ink, CW - 24, false));
      words(a, cx + 14, cy + CH - 13, 11, ink, CW - 24, false);
    });
    // cloth and paper
    g.globalAlpha = 1;
    g.fillStyle = '#fff';
    g.fillRect(0, 448, 256, 64);
    const q = seeded('cloth');
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = `rgba(0,0,0,${0.03 + q() * 0.05})`;
      g.fillRect(q() * 256, 448 + q() * 64, 2, 1);
    }
    block(256, 448, 256, 64, '#efe8d6');
    g.globalAlpha = 0.5;
    for (let i = 0; i < 64; i++) {
      g.fillStyle = i % 3 ? '#e2d9c2' : '#cfc4a8';
      g.fillRect(256, 448 + i, 256, 0.6);
    }
    g.globalAlpha = 1;
  });
}
/** One book, back towards +z, standing on y = 0. t thick, h high, d deep. v = title for a single book, undefined for the shared shape. */
function shape(low, v) {
  const t = 0.034,
    h = 0.25,
    d = 0.18,
    S = low ? 3 : 6,
    b = 0.0026,
    x = t / 2,
    z0 = -d / 2,
    z1 = d / 2 - 0.006,
    P = [],
    N = [],
    U = [],
    K = [],
    I = [],
    px = (a, c) => [a / 1024, 1 - c / 1024];
  const add = (p, n, uv, k) => {
      P.push(...p);
      N.push(...n);
      U.push(...uv);
      K.push(k);
      return K.length - 1;
    },
    quad = (a, q, c, e, n, r, k = 0) => {
      const o = [a, q, c, e].map((p, i) => add(p, n, px(r[0] + (i === 1 || i === 2 ? r[2] : 0), r[1] + (i < 2 ? r[3] : 0)), k));
      I.push(o[0], o[1], o[2], o[0], o[2], o[3]);
    };
  const cloth = [10, 452, 200, 50],
    paper = [262, 450, 200, 58],
    cover = [2, CY + 2, CW - 4, CH - 4];
  quad([x, 0, z1], [x, 0, z0], [x, h, z0], [x, h, z1], [1, 0, 0], cover, 2);
  quad([-x, 0, z0], [-x, 0, z1], [-x, h, z1], [-x, h, z0], [-1, 0, 0], cloth);
  for (let i = 0; i <= S; i++) {
    const a = (i / S - 0.5) * 2,
      w = Math.sqrt(Math.max(0, 1 - a * a * 0.92)),
      n = V(a * 0.9, 0, Math.max(0.35, w)).normalize();
    for (const y of [0, h]) add([a * x, y, z1 + 0.0085 * w - 0.002], [n.x, 0, n.z], px((i / S) * (SW - 2) + 1, y ? 1 : 446), 1);
  }
  for (let i = 0; i < S; i++) {
    const o = K.length - (S + 1) * 2 + i * 2;
    I.push(o, o + 2, o + 3, o, o + 3, o + 1);
  }
  {
    const o = add([0, h, z1 - 0.002], [0, 1, 0], px(100, 480), 0);
    for (let i = 0; i <= S; i++) {
      const a = (i / S - 0.5) * 2;
      add([a * x, h, z1 + 0.0085 * Math.sqrt(Math.max(0, 1 - a * a * 0.92)) - 0.002], [0, 1, 0], px(100 + a * 20, 470), 0);
    }
    for (let i = 0; i < S; i++) I.push(o, o + 1 + i, o + 2 + i);
  }
  for (const s of [1, -1]) {
    const o = s * x,
      i = s * (x - b),
      [l, r] = s > 0 ? [i, o] : [o, i];
    quad([l, h, z1], [r, h, z1], [r, h, z0], [l, h, z0], [0, 1, 0], cloth);
    quad([r, 0, z0], [l, 0, z0], [l, h, z0], [r, h, z0], [0, 0, -1], cloth);
    if (!low) quad([l, 0, z0], [r, 0, z0], [r, 0, z1], [l, 0, z1], [0, -1, 0], cloth);
  }
  const q = x - b,
    y0 = 0.004,
    y1 = h - 0.004,
    f = z0 + 0.005;
  quad([-q, y1, z1], [q, y1, z1], [q, y1, f], [-q, y1, f], [0, 1, 0], paper);
  quad([q, y0, f], [-q, y0, f], [-q, y1, f], [q, y1, f], [0, 0, -1], paper);
  if (!low) quad([-q, y0, f], [q, y0, f], [q, y0, z1], [-q, y0, z1], [0, -1, 0], paper);
  const g = new T.BufferGeometry();
  if (v !== undefined) {
    for (let i = 0; i < K.length; i++) {
      if (K[i] === 1) U[i * 2] += (v * SW) / 1024;
      if (K[i] === 2) {
        U[i * 2] += ((v % 8) * CW) / 1024;
        U[i * 2 + 1] -= (Math.floor(v / 8) * CH) / 1024;
      }
    }
  } else g.setAttribute('aU', new T.Float32BufferAttribute(K, 1));
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

export function makeBooks(ctx, G, warm = (m) => m) {
  const low = ctx.low,
    tex = atlas(),
    list = [],
    strips = [],
    geos = {},
    geoOf = (v) => (geos[v] ??= shape(low, v));
  const mat = (o = {}) => {
    const m = new T.MeshStandardMaterial({ map: tex, roughness: 0.68, envMapIntensity: 0.7, ...o });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aV;attribute float aU;')
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>\n#ifdef USE_INSTANCING\nif(aU>1.5)vMapUv+=vec2(mod(aV+.1,8.)-.1,0.)*vec2(${(CW / 1024).toFixed(5)},0.)-vec2(0.,floor((aV+.1)/8.)*${(CH / 1024).toFixed(6)});else if(aU>.5)vMapUv.x+=aV*${(SW / 1024).toFixed(6)};\n#endif`,
        );
      s.fragmentShader = s.fragmentShader.replace(
        '#include <color_fragment>',
        'vec3 tintB=diffuse;\n#ifdef USE_COLOR\ntintB=vColor.rgb;\n#endif\ndiffuseColor.rgb=sampledDiffuseColor.rgb*mix(vec3(1.),tintB,smoothstep(.55,.95,sampledDiffuseColor.a));',
      );
    };
    m.customProgramCacheKey = () => 'books';
    return warm(m);
  };
  const many = mat(),
    solos = new Map(),
    soloMat = (c) => solos.get(c) ?? (solos.set(c, mat({ color: c })), solos.get(c));
  let inst = null;
  const M = new T.Matrix4(),
    Q = new T.Quaternion(),
    E = new T.Euler(),
    C = new T.Color();
  const book = (v, c, x, y, z, h, s, roll = 0, slip = 0) => {
    list.push({
      v,
      c,
      m: new T.Matrix4().compose(
        V(x + Math.sin(h) * slip, y, z + Math.cos(h) * slip),
        Q.setFromEuler(E.set(0, h, roll, 'YXZ')).clone(),
        V(...s),
      ),
      h,
      x,
      y,
      z,
    });
    return list.length - 1;
  };
  return {
    list,
    strips,
    /** Fills one shelf: middle of its front edge x, y, z, facing h, w wide, room high. sub = shelf mark. full = 0..1 */
    fill(x, y, z, h, w, room, sub, rnd, full = 0.6) {
      const st = { x, y, z, h, ids: [], on: false, sub },
        c = Math.cos(h),
        n = Math.sin(h),
        own = TITLES.map((q, i) => [q, i]).filter(([q, i]) => q[2] === sub && i < 16),
        put = (u, v, col, s, roll = 0, dy = 0, back = 0) =>
          st.ids.push(book(v, col, x + c * u - n * (0.105 + back), y + dy, z - n * u - c * (0.105 + back), h, s, roll));
      let u = -w / 2 + 0.012;
      const end = w / 2 - 0.012;
      while (u < end - 0.03) {
        if (rnd() > full) {
          u += 0.05 + rnd() * 0.22;
          continue;
        }
        const [q, v] = own[Math.floor(rnd() * own.length)],
          col = q[3][Math.floor(rnd() * q[3].length)],
          k = rnd();
        if (k < 0.1 && end - u > 0.3) {
          let dy = 0;
          const n2 = 2 + Math.floor(rnd() * 3);
          for (let i = 0; i < n2; i++) {
            const [q2, v2] = own[Math.floor(rnd() * own.length)],
              sx = 0.7 + rnd() * 0.7,
              sy = 0.86 + rnd() * 0.2;
            if (dy + 0.034 * sx > room - 0.02) break;
            put(u + 0.13 + 0.125 * sy + (rnd() - 0.5) * 0.02, v2, q2[3][0], [sx, sy, 0.95], PI / 2, dy + 0.017 * sx);
            dy += 0.034 * sx;
          }
          u += 0.29;
          continue;
        }
        const same = k < 0.62,
          num = same ? 3 + Math.floor(rnd() * 6) : 2 + Math.floor(rnd() * 5),
          sx0 = 0.55 + rnd() * 0.8,
          sy0 = Math.min((room - 0.03) / 0.25, 0.86 + rnd() * 0.42);
        for (let i = 0; i < num; i++) {
          const [q2, v2] = same ? [q, v] : own[Math.floor(rnd() * own.length)],
            sx = same ? sx0 : 0.45 + rnd() * 1.0,
            sy = same ? sy0 : Math.min((room - 0.03) / 0.25, 0.8 + rnd() * 0.42),
            t = 0.034 * sx + 0.0012;
          if (u + t > end) {
            u = end;
            break;
          }
          put(u + t / 2, v2, same ? col : q2[3][Math.floor(rnd() * q2[3].length)], [sx, sy, 0.86 + rnd() * 0.16], 0, 0, rnd() * 0.012);
          u += t;
        }
        if (rnd() < 0.4 && end - u > 0.12) {
          const a = 0.2 + rnd() * 0.12,
            sy = 0.9 + rnd() * 0.1;
          put(u + 0.017 + 0.25 * sy * Math.sin(a), v, col, [0.8, sy, 0.95], a, 0.004);
          u += 0.05 + 0.25 * sy * Math.sin(a);
        }
        if (rnd() < 0.5) u += rnd() * 0.12;
      }
      if (st.ids.length) strips.push(st);
      return st;
    },
    /** After all fill(): one mesh. */
    build() {
      if (!list.length) return null;
      const g = shape(low);
      g.setAttribute('aV', new T.InstancedBufferAttribute(new Float32Array(list.map((b) => b.v)), 1));
      inst = new T.InstancedMesh(g, many, list.length);
      list.forEach((b, i) => {
        inst.setMatrixAt(i, b.m);
        inst.setColorAt(i, C.set(b.c));
      });
      inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
      inst.frustumCulled = false;
      inst.castShadow = false;
      inst.receiveShadow = !low;
      inst.userData.live = true;
      G.add(inst);
      return inst;
    },
    get inst() {
      return inst;
    },
    /** A single book as its own mesh. */
    single(v, c = TITLES[v][3][0], s = [1, 1, 1]) {
      const m = new T.Mesh(geoOf(v), soloMat(c));
      m.scale.set(...s);
      m.castShadow = m.receiveShadow = true;
      return m;
    },
    /** What hands.js took out of the big mesh gets its own title. */
    own(mesh, v, c) {
      mesh.geometry = geoOf(v);
      mesh.material = soloMat(c);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    },
  };
}

// ---- what is printed inside. draw(g, W, H, page, book) for page 0, 1, 2 ...
const INK = '#23282a',
  RED = '#b8452f';
const PLANS = {
  plan(g, W, H, q) {
    const x = W * 0.12,
      y = H * 0.2,
      w = W * 0.74,
      h = H * 0.5;
    g.lineWidth = W * 0.012;
    g.strokeStyle = INK;
    g.strokeRect(x, y, w, h);
    g.lineWidth = W * 0.007;
    let a = x;
    while (a < x + w * 0.8) {
      a += w * (0.18 + q() * 0.2);
      if (a > x + w * 0.9) break;
      g.beginPath();
      g.moveTo(a, y);
      g.lineTo(a, y + h * (0.3 + q() * 0.25));
      g.moveTo(a, y + h * (0.66 + q() * 0.1));
      g.lineTo(a, y + h);
      g.stroke();
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(a, y + h * 0.6, w * 0.07, 0, PI / 2);
      g.stroke();
      g.lineWidth = W * 0.007;
    }
    g.beginPath();
    g.moveTo(x, y + h * 0.52);
    g.lineTo(x + w * 0.72, y + h * 0.52);
    g.stroke();
    g.lineWidth = 1.2;
    for (let i = 0; i < 9; i++) g.strokeRect(x + w * 0.76 + i * w * 0.022, y + h * 0.06, w * 0.022, h * 0.3);
    for (let i = 0; i < 24; i++) {
      g.beginPath();
      g.arc(x + ((i % 8) * w) / 7, y + (Math.floor(i / 8) * h) / 2, W * 0.006, 0, 7);
      g.fillStyle = INK;
      g.fill();
    }
  },
  section(g, W, H, q) {
    const y = H * 0.66;
    g.fillStyle = '#c9b48e';
    g.fillRect(0, y, W, H * 0.1);
    g.strokeStyle = INK;
    g.lineWidth = W * 0.012;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
    const x = W * 0.2,
      w = W * 0.55;
    for (let i = 0; i < 3; i++) {
      g.lineWidth = W * 0.01;
      g.strokeRect(x + i * W * 0.03, y - (i + 1) * H * 0.12, w - i * W * 0.06, H * 0.12);
    }
    g.beginPath();
    g.moveTo(x - W * 0.07, y - H * 0.36);
    g.lineTo(x + w * 0.5, y - H * (0.46 + q() * 0.05));
    g.lineTo(x + w + W * 0.07, y - H * 0.36);
    g.stroke();
    g.lineWidth = 1.4;
    g.strokeStyle = RED;
    for (let i = 0; i < 6; i++) {
      const a = W * 0.02 + i * W * 0.03;
      g.beginPath();
      g.moveTo(a, H * 0.12 + i * 6);
      g.lineTo(a + W * 0.42, y - H * 0.06 * (i + 1));
      g.stroke();
    }
    g.fillStyle = '#7f9a62';
    for (const a of [0.09, 0.88]) {
      g.beginPath();
      g.arc(W * a, y - H * 0.12, W * 0.07, 0, 7);
      g.fill();
      g.fillRect(W * a - 2, y - H * 0.1, 4, H * 0.1);
    }
    person(g, W * 0.5, y, H * 0.07);
    person(g, W * 0.12 + W * 0.2 * q(), y, H * 0.07);
  },
  axon(g, W, H, q) {
    const o = (x, y, z) => [W * 0.5 + (x - z) * W * 0.055, H * 0.62 + (x + z) * W * 0.03 - y * W * 0.06],
      face = (p, c) => {
        g.beginPath();
        p.forEach((v, i) => (i ? g.lineTo(...v) : g.moveTo(...v)));
        g.closePath();
        g.fillStyle = c;
        g.fill();
        g.stroke();
      };
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    for (let x = 0; x < 5; x++)
      for (let z = 0; z < 5; z++) {
        const h = 0.6 + q() * 3.6;
        face([o(x - 2, h, z - 2), o(x - 1.1, h, z - 2), o(x - 1.1, h, z - 1.1), o(x - 2, h, z - 1.1)], q() > 0.8 ? '#e0a03c' : '#fbf8ee');
        face([o(x - 2, h, z - 1.1), o(x - 1.1, h, z - 1.1), o(x - 1.1, 0, z - 1.1), o(x - 2, 0, z - 1.1)], '#d8d2c0');
        face([o(x - 1.1, h, z - 2), o(x - 1.1, h, z - 1.1), o(x - 1.1, 0, z - 1.1), o(x - 1.1, 0, z - 2)], '#b9b29e');
      }
  },
  joint(g, W, H) {
    g.strokeStyle = INK;
    g.lineWidth = 2;
    const b = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
      g.strokeRect(x, y, w, h);
      g.lineWidth = 0.8;
      for (let i = 1; i < 6; i++) {
        g.beginPath();
        if (w > h) {
          g.moveTo(x, y + (h * i) / 6);
          g.lineTo(x + w, y + (h * i) / 6 + 3);
        } else {
          g.moveTo(x + (w * i) / 6, y);
          g.lineTo(x + (w * i) / 6 + 3, y + h);
        }
        g.stroke();
      }
      g.lineWidth = 2;
    };
    b(W * 0.42, H * 0.12, W * 0.18, H * 0.58, '#dcb37a');
    b(W * 0.1, H * 0.32, W * 0.8, H * 0.12, '#e7c48f');
    b(W * 0.46, H * 0.33, W * 0.1, H * 0.1, '#c8935a');
    g.fillStyle = RED;
    g.beginPath();
    g.arc(W * 0.51, H * 0.38, W * 0.02, 0, 7);
    g.fill();
    g.strokeStyle = RED;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(W * 0.1, H * 0.5);
    g.lineTo(W * 0.42, H * 0.5);
    g.stroke();
    type(g, W * 0.18, H * 0.5, W, [['120', W * 0.05, 700, RED]]);
  },
  photo(g, W, H, q) {
    const s = g.createLinearGradient(0, H * 0.08, 0, H * 0.7);
    const h = q() * 360;
    s.addColorStop(0, `hsl(${200 + q() * 20},45%,${62 + q() * 14}%)`);
    s.addColorStop(1, `hsl(${28 + q() * 20},60%,86%)`);
    g.fillStyle = s;
    g.fillRect(W * 0.06, H * 0.08, W * 0.88, H * 0.62);
    g.save();
    g.beginPath();
    g.rect(W * 0.06, H * 0.08, W * 0.88, H * 0.62);
    g.clip();
    g.fillStyle = `hsl(${90 + h / 12},24%,34%)`;
    g.beginPath();
    g.moveTo(0, H * 0.6);
    for (let i = 0; i <= 12; i++) g.lineTo((W * i) / 12, H * (0.52 + q() * 0.06));
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.fill();
    g.fillStyle = '#efe9dc';
    const x = W * (0.2 + q() * 0.1),
      w = W * 0.52;
    g.fillRect(x, H * 0.36, w, H * 0.24);
    g.fillStyle = '#b9ac95';
    g.fillRect(x + w * 0.72, H * 0.36, w * 0.28, H * 0.24);
    g.fillStyle = '#4d4438';
    g.beginPath();
    g.moveTo(x - W * 0.05, H * 0.37);
    g.lineTo(x + w * 0.4, H * 0.27);
    g.lineTo(x + w + W * 0.05, H * 0.37);
    g.fill();
    g.fillStyle = '#2c3b40';
    for (let i = 0; i < 5; i++) g.fillRect(x + w * (0.06 + i * 0.13), H * 0.42, w * 0.07, H * 0.12);
    person(g, x + w * 0.5, H * 0.62, H * 0.05);
    g.restore();
  },
  graph(g, W, H, q) {
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(W * 0.14, H * 0.12);
    g.lineTo(W * 0.14, H * 0.62);
    g.lineTo(W * 0.92, H * 0.62);
    g.stroke();
    for (const [c, a] of [
      [RED, 1 + q()],
      ['#2f78b4', 2 + q()],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = 3;
      g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const t = i / 40,
          y = H * 0.6 - H * 0.42 * (a > 2 ? t ** 2.2 : Math.sin(t * PI * a) * 0.5 + 0.5 * t);
        i ? g.lineTo(W * (0.14 + 0.76 * t), y) : g.moveTo(W * 0.14, y);
      }
      g.stroke();
    }
  },
  nodes(g, W, H, q) {
    const P = Array.from({ length: 11 }, () => [W * (0.14 + q() * 0.72), H * (0.12 + q() * 0.5)]);
    g.strokeStyle = '#8b9194';
    g.lineWidth = 1.6;
    P.forEach((a, i) =>
      P.forEach((b, j) => {
        if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < W * 0.36) {
          g.beginPath();
          g.moveTo(...a);
          g.lineTo(...b);
          g.stroke();
        }
      }),
    );
    P.forEach((a, i) => {
      g.fillStyle = i ? '#2f78b4' : RED;
      g.beginPath();
      g.arc(...a, W * (i ? 0.022 : 0.036), 0, 7);
      g.fill();
    });
  },
  rain(g, W, H, q) {
    g.strokeStyle = '#6a8fa5';
    g.lineWidth = 1.6;
    for (let i = 0; i < 90; i++) {
      const x = q() * W,
        y = H * 0.06 + q() * H * 0.5;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - W * 0.02, y + H * 0.04);
      g.stroke();
    }
    g.fillStyle = '#3b4a52';
    for (let i = 0; i < 7; i++) g.fillRect((W * i) / 7, H * (0.44 + q() * 0.1), W / 7 + 1, H * 0.3);
    g.fillStyle = '#f2c65a';
    for (let i = 0; i < 26; i++) g.fillRect(W * q(), H * (0.56 + q() * 0.1), W * 0.018, W * 0.018);
  },
};
function person(g, x, y, h) {
  g.fillStyle = '#23282a';
  g.beginPath();
  g.arc(x, y - h * 0.9, h * 0.1, 0, 7);
  g.fill();
  g.beginPath();
  g.moveTo(x - h * 0.13, y - h * 0.76);
  g.lineTo(x + h * 0.13, y - h * 0.76);
  g.lineTo(x + h * 0.07, y);
  g.lineTo(x - h * 0.07, y);
  g.fill();
}
const ART = {
  NA: ['plan', 'photo', 'section', 'axon', 'joint'],
  TA: ['graph', 'section', 'joint', 'photo'],
  QA: ['nodes', 'graph', 'axon'],
  PR: ['rain', 'photo', 'rain'],
};
export const PAGES = 12;
/** b = { title, author, sub, lines, ink } */
export function printPage(g, W, H, n, b) {
  const q = seeded(b.title + n),
    s = W / 512,
    left = n % 2 === 0,
    M = 46 * s;
  g.fillStyle = b.sub === 'MAG' ? '#fdfdfa' : '#f7f1e2';
  g.fillRect(0, 0, W, H);
  const art = b.sub === 'MAG' ? ['photo', 'axon', 'plan', 'photo', 'section'] : (ART[b.sub] ?? ART.NA);
  if (n === 0) {
    g.save();
    g.translate(W / 2, H * 0.4);
    g.rotate(-0.06);
    g.strokeStyle = RED;
    g.lineWidth = 3 * s;
    g.strokeRect(-140 * s, -46 * s, 280 * s, 92 * s);
    g.textAlign = 'center';
    g.fillStyle = RED;
    g.font = `800 ${30 * s}px Archivo, Arial`;
    g.fillText('LIBRARY', 0, -4 * s);
    g.font = `600 ${17 * s}px Archivo, Arial`;
    g.fillText('due back, honestly', 0, 24 * s);
    g.restore();
    return;
  }
  if (n === 1) {
    type(g, M, H * 0.22, W - M * 2, [
      [b.title, 58 * s, 850, INK, 1.08],
      [b.author, 26 * s, 550, '#6f716c', 1.9],
    ]);
    g.fillStyle = b.ink ?? RED;
    g.fillRect(M, H * 0.82, 90 * s, 8 * s);
    return;
  }
  const k = (n - 2) >> 1;
  if (left === (k % 2 === 0)) {
    PLANS[art[k % art.length]](g, W, H, q);
    type(g, M, H * 0.76, W - M * 2, [
      [
        `Fig. ${n - 1}. ${['Not to scale. Nothing is.', 'North is somewhere up.', 'Drawn on a Sunday.', 'The arrow is important.', 'Redrawn four times.'][k % 5]}`,
        19 * s,
        600,
        '#6f716c',
      ],
    ]);
  } else {
    const line = b.lines[k % b.lines.length];
    let y = type(g, M, H * 0.12, W - M * 2, [[line, (line.length > 70 ? 32 : 38) * s, 750, INK, 1.2]]) + 26 * s;
    g.fillStyle = '#b9b29e';
    while (y < H * 0.84) {
      const w = (W - M * 2) * (q() < 0.16 ? 0.35 + q() * 0.4 : 0.92 + q() * 0.08);
      g.fillRect(M, y, w, 5 * s);
      y += 17 * s;
      if (q() < 0.12) y += 14 * s;
    }
    if (k === 1) {
      g.save();
      g.translate(W * 0.6, H * 0.78);
      g.rotate(-0.12);
      g.fillStyle = '#4b6fae';
      g.font = `600 ${25 * s}px "Comic Sans MS", "Segoe Print", cursive`;
      g.textAlign = 'center';
      g.fillText(['so true', 'crit!!!', 'why', 'see studio 3', 'cite this'][Math.floor(q() * 5)], 0, 0);
      g.restore();
    }
  }
  g.fillStyle = '#8c8a80';
  g.font = `600 ${17 * s}px Archivo, Arial`;
  g.textAlign = left ? 'left' : 'right';
  g.fillText(String(n + 18), left ? M : W - M, H * 0.95);
  const sh = g.createLinearGradient(left ? W : 0, 0, left ? W * 0.82 : W * 0.18, 0);
  sh.addColorStop(0, 'rgba(60,45,20,.34)');
  sh.addColorStop(1, 'rgba(60,45,20,0)');
  g.fillStyle = sh;
  g.fillRect(0, 0, W, H);
}
export { atlas as _atlas };
