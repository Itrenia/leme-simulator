// Inside Dunman High: the canteen under the roof courts, the stage of the performing arts centre, a classroom on level 2.
import { Build, canvas, painted, detail } from '../../engine/kit.js';
import { P, FH, A } from './dhs_plan.js';
import { dishBuild, heap, fine } from '../../places/canteen/canteen_food.js';
import { meals } from '../../places/canteen/canteen_hand.js';
export default function rooms(ctx, T, K) {
  const { PI, low, V, put } = K,
    F = 'Archivo, Arial, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
    wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    pick = (a) => a[Math.floor(Math.random() * a.length)];
  // ================= canteen: sixteen counters, long tables, fans
  {
    const g = K.room(-92, 0, -36, 62, 9),
      b = new Build(),
      s = new Build(),
      m = new Build(),
      glow = new Build(),
      y = 0.037,
      V0 = -48.6,
      U0 = -127;
    // number, colour, name, second line, front, green trays, who stands there, what one can order: [words, price, dish, options]
    const E = (energy, sanity = 3) => ({ energy, sanity }),
      cf = (...items) => ({ items, ...E(17, 4) }),
      dk = (liquid, energy = 6, o = {}) => ({ liquid, ice: true, ...E(energy, 3), ...o });
    const MENU = [
      [
        'Ah Seng Chicken Rice',
        '鸡饭',
        '#b8402c',
        'birds',
        0,
        'Auntie Mei',
        [
          ['Steamed chicken rice', 3, 'chicken', { style: 'steamed', ...E(17, 4) }],
          ['Roasted chicken rice', 3.2, 'chicken', E(17, 4)],
          ['Roasted, more meat', 4.2, 'chicken', E(21, 4)],
        ],
      ],
      [
        'Kumo Don',
        '日式',
        '#23303a',
        'plates',
        0,
        'Uncle Desmond',
        [
          ['Katsu don', 3.8, 'katsu', E(19, 4)],
          ['Katsu don, large', 4.6, 'katsu', E(23, 4)],
          ['Ramen', 3.8, 'noodles', { style: 'ramen', ...E(17, 4) }],
        ],
      ],
      [
        'Hangang Kitchen',
        '韩式',
        '#8f2f3a',
        'plates',
        0,
        'Auntie Joo',
        [
          ['Army stew', 4.2, 'mala', E(20, 4)],
          ['Fried chicken and rice', 4, 'penyet', E(20, 4)],
          ['Ramyeon', 3.4, 'noodles', { style: 'mee', ...E(16, 3) }],
        ],
      ],
      [
        'Baan Suan Thai',
        '泰式',
        '#c07a1e',
        'trays',
        0,
        'Auntie Noi',
        [
          ['Curry chicken rice', 3.5, 'caifan', cf('curry', 'brinjal', 'longbean')],
          ['Kangkong, egg and rice', 3, 'caifan', cf('kangkong', 'egg')],
          ['Tom yum noodles', 3.8, 'noodles', { style: 'laksa', ...E(18, 4) }],
        ],
      ],
      [
        'Warung Selera',
        '马来餐',
        '#2b6b48',
        'trays',
        1,
        'Kak Ida',
        [
          ['Nasi lemak', 2.8, 'nasi', E(17, 4)],
          ['Ayam penyet', 3.8, 'penyet', E(20, 5)],
          ['Rice, prawns, long beans', 4, 'caifan', cf('prawn', 'longbean')],
        ],
      ],
      [
        'Mian Mian',
        '板面',
        '#7a5232',
        'soup',
        0,
        'Uncle Koh',
        [
          ['Ban mian', 3.4, 'noodles', { style: 'ban', ...E(18, 4) }],
          ['You mian', 3.4, 'noodles', { style: 'bcm', ...E(18, 4) }],
          ['Ban mian, big bowl', 4, 'noodles', { style: 'ban', ...E(22, 4) }],
        ],
      ],
      [
        'Hao Chi Mixed Rice',
        '菜饭',
        '#37708f',
        'trays',
        0,
        'Auntie Swee',
        [
          ['1 meat, 1 veg', 2.6, 'caifan', cf('pork', 'cabbage')],
          ['1 meat, 2 veg', 3.2, 'caifan', cf('curry', 'cabbage', 'broccoli')],
          ['Egg, tofu, sprouts', 2.4, 'caifan', cf('egg', 'tofu', 'sprouts')],
        ],
      ],
      [
        'Fork and Chop',
        '西餐',
        '#54395a',
        'plates',
        0,
        'Uncle Raymond',
        [
          ['Chicken chop', 4.5, 'western', E(22, 5)],
          ['Mushroom chicken chop', 4.8, 'western', { style: 'mushroom', ...E(22, 5) }],
          ['Fries', 2, 'fries', E(8, 3)],
        ],
      ],
      [
        'Bouncy Fishball',
        '鱼圆面',
        '#a87c1c',
        'soup',
        0,
        'Auntie Geok',
        [
          ['Fishball noodles', 3, 'noodles', { style: 'fishball', ...E(16, 4) }],
          ['Bak chor mee', 3.4, 'noodles', { style: 'bcm', ...E(18, 5) }],
          ['Wanton mee', 3.4, 'noodles', { style: 'wanton', ...E(18, 4) }],
        ],
      ],
      [
        'Curry Leaf',
        '印度餐',
        '#b05a24',
        'trays',
        1,
        'Uncle Selvam',
        [
          ['Chicken curry rice', 3.5, 'caifan', cf('curry', 'potato', 'cabbage')],
          ['Vegetable curry rice', 2.8, 'caifan', cf('potato', 'longbean', 'brinjal')],
          ['Mee goreng', 3.2, 'noodles', { style: 'mee', halal: true, ...E(18, 4) }],
        ],
      ],
      [
        'Green Bowl',
        '素食',
        '#56803a',
        'trays',
        0,
        'Auntie Lay Hoon',
        [
          ['Rice, 2 veg', 2.4, 'caifan', cf('broccoli', 'cabbage')],
          ['Rice, tofu, 2 veg', 2.8, 'caifan', cf('tofu', 'longbean', 'brinjal')],
          ['Rice, brinjal, sprouts', 2.4, 'caifan', cf('brinjal', 'sprouts')],
        ],
      ],
      [
        'Crust',
        '三明治',
        '#9a4038',
        'plates',
        0,
        'Uncle Benny',
        [
          ['Tuna sandwich', 2.4, 'sandwich', { style: 'tuna', tool: false, ...E(12, 3) }],
          ['Egg sandwich', 2, 'sandwich', { style: 'egg', tool: false, ...E(11, 3) }],
          ['Fries', 1.8, 'fries', { tool: false, ...E(8, 3) }],
        ],
      ],
      [
        'Kopi Corner',
        '咖啡',
        '#5f4230',
        'drinks',
        0,
        'Uncle Hock',
        [
          ['Kaya toast', 1.4, 'toast', { tool: false, ...E(9, 4) }],
          ['Kopi', 1.1, '', dk('#4a2a16', 9, { ice: false })],
          ['Teh', 1.1, '', dk('#b8743a', 7, { ice: false })],
        ],
      ],
      [
        'Fresh Press',
        '果汁',
        '#c8602e',
        'drinks',
        0,
        'Auntie Pei',
        [
          ['Orange juice', 1.8, '', dk('#f0a020')],
          ['Watermelon juice', 1.8, '', dk('#e0483c')],
          ['Lime juice', 1.5, '', dk('#cfd88a', 5)],
        ],
      ],
      [
        'Cool Cool',
        '甜品',
        '#b0507c',
        'drinks',
        0,
        'Auntie Fong',
        [
          ['Grass jelly drink', 1.5, '', dk('#2a1c18')],
          ['Bandung', 1.4, '', dk('#f0a0b4')],
          ['Cheng tng', 1.6, '', dk('#c08a4a', 7)],
        ],
      ],
      [
        'Pearl Hut',
        '奶茶',
        '#7a6099',
        'drinks',
        0,
        'Kak Rohana',
        [
          ['Milk tea', 2.4, '', dk('#c69a6a', 6)],
          ['Matcha milk', 2.6, '', dk('#a8bd78', 6)],
          ['Brown sugar milk', 2.8, '', dk('#b98a5c', 8)],
        ],
      ],
    ];
    const W0 = 2.75,
      UM = U0 + 8 * W0,
      M = meals(ctx),
      glass = new Build(),
      CUPS = [],
      SHUT = { 0: [6.5, 16.5, '6.30 am to 4.30 pm'], 15: [8, 17.5, '8 am to 5.30 pm'] };
    for (let i = 0; i < 5; i++) for (const v of [-29.5, -40]) K.box(-122.3 + i * 8.6, -121.7 + i * 8.6, v - 0.3, v + 0.3, 0, 3.9, true);
    b.surface('tiles').box('#e9e4d8', UM, y, V0 - 3.1, 16 * W0 + 0.4, 3.9, 0.2, 0, 0, 0, 0);
    for (const e of [-1, 1]) b.box('#e9e4d8', UM + e * (8 * W0 + 0.1), y, V0 - 1.45, 0.2, 3.9, 3.5, 0, 0, 0, 0);
    b.surface()
      .box('#8f8b82', UM, 0, V0 - 1.5, 16 * W0 + 0.4, 0.1, 3.4, 0, 0, 0, 0)
      .box('#d9d5ca', UM, y + 3.86, V0 - 1.4, 16 * W0 + 0.6, 0.12, 3.7, 0, 0, 0, 0)
      .box('#efece3', UM, y + 3.7, V0 + 0.24, 16 * W0 + 0.4, 0.44, 0.12, 0, 0, 0, 0);
    b.surface('tiles')
      .box('#a9aaa2', UM, 0, V0 + 1.0, 16 * W0 + 0.4, 0.042, 1.3, 0, 0, 0, 0)
      .surface();
    K.box(U0 - 0.2, U0 + 16 * W0 + 0.2, V0 - 3.2, V0 + 0.35, 0, 4.2, true);
    for (const h of [0, 1]) {
      const at = canvas(1024, 840, (c) =>
          MENU.slice(h * 8, h * 8 + 8).forEach(([n, zh, col, , hal, , L], i) => {
            const x = (i % 2) * 512,
              Y = Math.floor(i / 2) * 210,
              w = (t, X, yy, s, f, a = 'left', mx = 400, k = 700) => {
                c.font = `${k} ${s}px ${F}`;
                c.fillStyle = f;
                c.textAlign = a;
                c.textBaseline = 'middle';
                c.fillText(t, X, yy, mx);
              };
            c.fillStyle = '#fbf7ea';
            c.fillRect(x, Y, 512, 210);
            c.fillStyle = col;
            c.fillRect(x, Y, 512, 66);
            c.fillStyle = '#fffaf0';
            c.fillRect(x + 12, Y + 12, 42, 42);
            w(String(h * 8 + i + 1), x + 33, Y + 34, 28, col, 'center', 40, 800);
            w(n, x + 66, Y + 35, 34, '#fffaf0', 'left', 318, 800);
            w(zh, x + 500, Y + 35, 32, '#fffaf0', 'right', 110);
            L.forEach(([t, p], k) => {
              const q = Y + 92 + k * 42;
              w(t, x + 16, q, 30, '#2f2a24', 'left', hal && k === 2 ? 290 : 370, 600);
              w('$' + p.toFixed(2), x + 496, q, 30, col, 'right', 110, 800);
            });
            if (hal) {
              c.fillStyle = '#1f7a63';
              c.fillRect(x + 312, Y + 162, 80, 30);
              w('HALAL', x + 352, Y + 178, 21, '#fff', 'center', 74, 800);
            }
          }),
        ),
        pos = [],
        uv = [],
        ix = [];
      for (let i = 0; i < 8; i++) {
        const u = U0 + (h * 8 + i + 0.5) * W0,
          n = i * 4;
        for (const [a, e] of [
          [-1, 0],
          [1, 0],
          [1, 1],
          [-1, 1],
        ]) {
          pos.push(u + a * (W0 / 2 - 0.06), y + 2.62 + e * 1.07, V0 + 0.305);
          uv.push(((i % 2) + (a + 1) / 2) / 2, 1 - (Math.floor(i / 2) + 1 - e) / 4);
        }
        ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
      }
      const q = new T.BufferGeometry();
      q.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      q.setIndex(ix);
      q.computeVertexNormals();
      g.add(
        new T.Mesh(
          K.far(q),
          new T.MeshStandardMaterial({ map: at, emissiveMap: at, emissive: '#fff', emissiveIntensity: 0.35, roughness: 0.6 }),
        ),
      );
    }
    const SHOW = new Map(),
      show = (kind, o, u, h, v) => {
        if (!kind || low) return;
        const k = kind + (o.style ?? '') + (o.items ?? '');
        (SHOW.get(k) ?? SHOW.set(k, { kind, o, at: [] }).get(k)).at.push([u, h, v]);
      },
      HEAPS = ['curry', 'cabbage', 'pork', 'kangkong', 'egg', 'brinjal', 'prawn', 'potato', 'tofu', 'longbean'],
      VEG = ['broccoli', 'tofu', 'cabbage', 'brinjal', 'longbean'],
      dk0 = detail.k;
    fine.k = 0.6;
    detail.k = Math.min(dk0, 0.6);
    MENU.forEach(([n, , col, front, hal, who, L], i) => {
      const u = U0 + (i + 0.5) * W0,
        ct = y + 1.03,
        x = (k) => u - W0 / 2 + k;
      b.surface('tiles')
        .box(i % 2 ? '#e2ddcf' : '#d9e2df', u, y, V0, W0 - 0.12, 0.98, 0.7)
        .surface();
      m.box('#c3c9ca', u, y + 0.98, V0, W0 - 0.06, 0.05, 0.86);
      b.box('#cfc9ba', u - W0 / 2, y, V0 - 1.5, 0.1, 3.86, 3)
        .box(col, u, y + 2.5, V0 + 0.26, W0 - 0.1, 0.1, 0.12)
        .box(col, u, y + 0.86, V0 + 0.36, W0 - 0.14, 0.1, 0.02);
      // pay by card, a stack of trays, a screen of glass on steel posts
      s.rbox('#2a3034', x(2.5), ct, V0 + 0.22, 0.09, 0.16, 0.05, 0.012, 0, -0.4);
      glow.box('#bfe6d4', x(2.5), ct + 0.09, V0 + 0.247, 0.06, 0.04, 0.004, 0, -0.4);
      if (front !== 'drinks')
        for (let k = 0; k < 5; k++)
          s.box(hal ? '#2f7f6b' : '#8c4a34', x(2.38), ct + k * 0.016, V0 - 0.17, 0.42, 0.012, 0.31, k * 0.02 - 0.04, 0, 0, 0);
      if (front !== 'drinks') {
        for (const e of [0.12, 2.05]) m.cyl('#b4bcbe', x(e), ct, V0 + 0.33, 0.012, 0.46, 0.012, 10);
        glass.box('#ffffff', x(1.085), ct + 0.06, V0 + 0.33, 1.9, 0.36, 0.008, 0, 0, 0, 0);
        m.box('#c3c9ca', x(1.085), ct + 0.46, V0 + 0.2, 1.97, 0.02, 0.3);
      }
      const cups = (k, c) => {
        for (let j = 0; j < 5; j++) s.cyl(c, x(k), ct + j * 0.03, V0 - 0.2, 0.034, 0.1, 0.044, 20);
      };
      if (front === 'trays') {
        const list = i === 10 ? VEG : HEAPS;
        for (let k = 0; k < 5; k++) heap(s, list[(k + (i === 10 ? 0 : i * 3)) % list.length], x(0.29 + k * 0.4), ct, V0 + 0.08, 0.37, 0.34);
        s.surface();
      } else if (front === 'birds') {
        m.bar('#9aa3a6', [x(0.15), y + 2.2, V0 + 0.05], [x(2.02), y + 2.2, V0 + 0.05], 0.014, 10);
        for (const e of [0.15, 2.02]) m.bar('#9aa3a6', [x(e), ct, V0 + 0.05], [x(e), y + 2.2, V0 + 0.05], 0.014, 10);
        for (let k = 0; k < 6; k++) {
          const X = x(0.36 + k * 0.29),
            c = k % 3 ? '#a85a22' : '#e6cf96',
            h = y + 1.86;
          m.bar('#8b9598', [X, h + 0.13, V0 + 0.05], [X, y + 2.2, V0 + 0.05], 0.005, 6);
          s.ball(c, X, h, V0 + 0.05, [0.078, 0.12, 0.07], 18).bar(c, [X, h + 0.09, V0 + 0.05], [X + 0.015, h + 0.19, V0 + 0.07], 0.022, 10);
          for (const e of [-1, 1])
            s.bar(c, [X + e * 0.04, h - 0.09, V0 + 0.06], [X + e * 0.05, h - 0.19, V0 + 0.09], 0.026, 10, 0.014).ball(
              c,
              X + e * 0.075,
              h + 0.02,
              V0 + 0.06,
              [0.022, 0.06, 0.03],
              10,
            );
        }
        s.cyl('#c79a62', x(1.0), ct, V0 - 0.05, 0.19, 0.06, 0.19, 28);
      } else if (front === 'soup') {
        for (const k of [0.4, 0.9]) {
          m.cyl('#aab1b3', x(k), ct, V0 - 0.15, 0.17, 0.3, 0.17, 28).lathe(
            '#cfd5d6',
            [
              [0, 0.05],
              [0.03, 0.05],
              [0.1, 0.012],
              [0.172, 0.006],
              [0.176, 0],
            ],
            x(k),
            ct + 0.3,
            V0 - 0.15,
          );
          m.bar('#8b9598', [x(k) + 0.1, ct + 0.32, V0 - 0.15], [x(k) + 0.3, ct + 0.4, V0 - 0.25], 0.008, 8);
        }
        for (let j = 0; j < 7; j++)
          s.lathe(
            '#eef2ef',
            [
              [0, 0],
              [0.045, 0],
              [0.095, 0.06],
              [0.09, 0.06],
              [0.04, 0.008],
              [0, 0.008],
            ],
            x(1.32),
            ct + j * 0.022,
            V0 - 0.2,
          ).lathe(
            '#eef2ef',
            [
              [0, 0],
              [0.045, 0],
              [0.095, 0.06],
              [0.09, 0.06],
              [0.04, 0.008],
              [0, 0.008],
            ],
            x(1.56),
            ct + j * 0.022,
            V0 - 0.2,
          );
      } else if (front === 'plates') {
        m.cyl('#aab1b3', x(0.5), ct, V0 - 0.18, 0.16, 0.24, 0.16, 26);
        for (let j = 0; j < 9; j++) s.cyl('#f3f1ea', x(1.0), ct + j * 0.012, V0 - 0.2, 0.07, 0.01, 0.12, 24);
        s.rbox('#e9ece9', x(1.5), ct, V0 - 0.22, 0.34, 0.2, 0.24, 0.05).rbox('#c3c9ca', x(1.5), ct + 0.2, V0 - 0.22, 0.3, 0.02, 0.2, 0.01);
      } else {
        const J = L.filter((q) => !q[2]);
        J.forEach(([, , , o], k) => {
          const X = x(0.3 + k * 0.34);
          m.cyl('#aab1b3', X, ct, V0 + 0.02, 0.12, 0.05, 0.12, 24);
          s.cyl(o.liquid, X, ct + 0.05, V0 + 0.02, 0.105, 0.27, 0.105, 26);
          glass.cyl('#ffffff', X, ct + 0.05, V0 + 0.02, 0.115, 0.36, 0.115, 26);
          m.cyl('#c3c9ca', X, ct + 0.41, V0 + 0.02, 0.12, 0.02, 0.12, 24);
          s.box('#22282b', X, ct + 0.07, V0 + 0.15, 0.03, 0.04, 0.05);
        });
        cups(1.42, '#f4f1ea');
        cups(1.55, '#f4f1ea');
        if (i === 13)
          for (let k = 0; k < 9; k++)
            s.ball(
              ['#f0922a', '#f0922a', '#7fae3c'][k % 3],
              x(1.75 + (k % 3) * 0.1),
              ct + 0.045 + (k > 5 ? 0.075 : 0),
              V0 + 0.12 - (k % 6 > 2 ? 0.1 : 0),
              0.047,
              16,
            );
        else if (i === 12) {
          s.surface('timber')
            .box('#a5744a', x(1.95), ct, V0 + 0.08, 0.4, 0.02, 0.26)
            .surface();
          for (let k = 0; k < 5; k++) s.rbox('#c08a4a', x(1.81 + k * 0.07), ct + 0.02, V0 + 0.08, 0.028, 0.11, 0.12, 0.01, 0, 0, 0.12);
        } else
          for (let k = 0; k < 4; k++)
            s.cyl(
              ['#7a4a2c', '#e8d9b0', '#b0507c', '#3c2a22'][(k + i) % 4],
              x(1.78 + (k % 2) * 0.15),
              ct,
              V0 + 0.1 - (k > 1 ? 0.16 : 0),
              0.055,
              0.15,
              0.055,
              20,
            );
      }
      if (front === 'plates' || front === 'birds' || front === 'soup')
        L.forEach(([, , k, o], j) => show(k, o, x(0.42 + j * 0.62), ct + (front === 'birds' ? 0 : 0.002), V0 + 0.17));
      // behind: stove with a wok, hood, shelf, lamp
      s.box('#6f787b', u - 0.35, y, V0 - 2.55, W0 - 1.0, 0.88, 0.7);
      m.box('#aeb6b8', u - 0.35, y + 0.88, V0 - 2.55, W0 - 0.96, 0.04, 0.74);
      if (front !== 'drinks') {
        for (const k of [-0.85, -0.2]) s.cyl('#23282a', u + k, y + 0.92, V0 - 2.5, 0.16, 0.04, 0.16, 20);
        m.lathe(
          '#3c4346',
          [
            [0, 0],
            [0.09, 0.01],
            [0.2, 0.09],
            [0.21, 0.1],
            [0.19, 0.095],
            [0.08, 0.02],
            [0, 0.012],
          ],
          u - 0.85,
          y + 0.96,
          V0 - 2.5,
        ).cyl('#9aa3a6', u - 0.2, y + 0.96, V0 - 2.5, 0.17, 0.26, 0.17, 24);
        m.prism(
          '#c6cdce',
          [
            [-0.85, -0.32],
            [0.85, -0.32],
            [0.85, 0.32],
            [-0.85, 0.32],
          ],
          u - 0.4,
          y + 2.0,
          V0 - 2.6,
          0.28,
        ).box('#b3bbbd', u - 0.4, y + 2.28, V0 - 2.75, 0.5, 1.55, 0.36);
      } else {
        s.rbox('#dfe4e5', u - 0.75, y + 0.92, V0 - 2.55, 0.5, 0.42, 0.5, 0.03).rbox(
          '#33393c',
          u - 0.1,
          y + 0.92,
          V0 - 2.6,
          0.34,
          0.5,
          0.36,
          0.03,
        );
      }
      s.rbox('#e3e7e7', u + 0.85, y, V0 - 2.6, 0.72, 1.85, 0.62, 0.02);
      m.bar('#8b9598', [u + 0.55, y + 0.9, V0 - 2.27], [u + 0.55, y + 1.5, V0 - 2.27], 0.012, 8);
      if (front === 'drinks') {
        m.box('#c3c9ca', u - 0.4, y + 1.75, V0 - 2.85, 1.6, 0.03, 0.28);
        for (let k = 0; k < 9; k++)
          s.cyl([col, '#f3ead2', '#7d5a3c'][k % 3], u - 1.08 + k * 0.17, y + 1.78, V0 - 2.85, 0.055, 0.2, 0.055, 16);
      }
      glow.box('#fff6df', u, y + 3.8, V0 - 1.2, W0 - 0.9, 0.05, 0.12).box('#fff6df', u, y + 2.47, V0 + 0.05, W0 - 0.7, 0.03, 0.06);
      if (i && i < 15)
        K.person({
          at: [x(i === 1 || i === 4 ? 0.45 : 2.3), y, V0 - 0.6],
          h: 0,
          solid: true,
          look: {
            like: who[0] === 'U' ? ['uncle1', 'uncle3', 'uncle5'][i % 3] : ['auntie1', 'auntie2', 'auntie3', 'auntie4'][i % 4],
            bag: null,
            apron: col,
            ...(i === 4 ? { hair: 'tudung', tudungC: '#c9b7a4' } : {}),
          },
          pose: 'stand',
          name: who,
          lines: [
            ['Holiday also got people come. Good, good.', 'You graduate already still come here eat? I give you more.'],
            ['School holiday, no queue. Order, order.', 'Recess time, fifteen minutes, four hundred people. Now so quiet.'],
            ['Finish already, tray go back to the rack ah.', 'You last time always late for recess, I remember.'],
          ][i % 3],
        });
      const least = Math.min(...L.map((q) => q[1]));
      K.spot({
        id: 'dhs-stall-' + i,
        at: [u, y, V0 + 0.9],
        r: 1.3,
        text: `Order at ${n}`,
        when: (h) => {
          const c = SHUT[i];
          return !c || (h >= c[0] && h < c[1]) || `${n} is closed. Open ${c[2]}`;
        },
        act: async (api) => {
          const H = ctx.hands,
            h = H?.held,
            no = () => {
              api.sfx('bad');
              api.toast('Not enough on the card. The auntie has seen worse.', 2.6);
            };
          if (h && h.kind !== 'tray') return api.toast('Hands full. Put that down first.', 2.4);
          if (api.S.cash < least - 1e-6) return no();
          const w = await api.ask(who, 'What do you want?', [
            ...L.map(([t, p], k) => [`${t}, $${p.toFixed(2)}`, k + 1, { disabled: api.S.cash < p - 1e-6 }]),
            ['Nothing, thanks', 0],
          ]);
          if (!w) return;
          const [t, p, kind, o] = L[w - 1];
          if (api.S.cash < p - 1e-6) return no();
          api.fx({ cash: -p });
          api.pass(3, false);
          api.sfx('ok');
          const tr = h?.kind === 'tray' ? h : kind ? await M.giveTray(hal ? 'halal' : 'round') : null,
            name = t.toLowerCase(),
            done = () => {
              const k = (api.flag('dhsAte') ?? 0) + 1;
              api.flag('dhsAte', k);
              api.fx({ energy: Math.max(0, o.energy - 3.9), ...(k === 1 ? { sanity: 6 } : {}) });
            };
          if (kind) {
            await M.serve(kind, {
              ...o,
              energy: Math.min(3.9, o.energy),
              name,
              tray: tr,
              done,
              say: () =>
                api.flag('dhsAte') ? 'Finished. The bell does not ring for you any more.' : 'Tastes like recess. Exactly like recess.',
            });
            if (o.tool !== false)
              await M.giveTool(kind === 'noodles' || kind === 'katsu' ? 'chopsticks' : 'spoon', K.at(u, y + 1, V0 + 0.9));
            api.toast(
              pick([
                'Find a seat, put the tray down, then eat.',
                'Tray in the hands. Now find a seat.',
                'Extra gravy without asking. Now find a seat.',
              ]),
              3.2,
            );
          } else {
            for (const q of CUPS.splice(0)) if (!q.gone) CUPS.push(q);
            while (CUPS.length > (low ? 3 : 5)) {
              const q = CUPS.shift();
              if (!q.held) q.remove();
            }
            const d = await M.drink({
              ...o,
              energy: Math.min(3.9, o.energy),
              name,
              tray: tr,
              done: () => {
                api.pass(4, false);
                api.fx({ energy: Math.max(0, o.energy - 3.9) });
              },
            });
            CUPS.push(d);
            if (!tr) H?.take?.(d);
            api.toast(tr ? 'It goes on the tray. Walk slowly.' : 'Cold cup, warm day.', 2.6);
          }
        },
      });
    });
    const roll = Object.entries(SHUT).map(([i, c]) => {
      const t = canvas(512, 304, (g2, w, h) => {
          g2.fillStyle = '#aeb5b6';
          g2.fillRect(0, 0, w, h);
          for (let k = 0; k < 19; k++) {
            g2.fillStyle = k % 2 ? '#bcc3c4' : '#9fa7a8';
            g2.fillRect(0, k * 16, w, 7);
          }
          g2.fillStyle = '#fbf7ea';
          g2.fillRect(96, 76, 320, 152);
          g2.fillStyle = '#b8402c';
          g2.textAlign = 'center';
          g2.textBaseline = 'middle';
          g2.font = `800 62px ${F}`;
          g2.fillText('Closed', w / 2, 118, 300);
          g2.fillStyle = '#2f2a24';
          g2.font = `700 30px ${F}`;
          g2.fillText('休息', w / 2, 168);
          g2.fillText(c[2], w / 2, 204, 300);
        }),
        q = new T.Mesh(new T.PlaneGeometry(W0 - 0.12, 1.5), new T.MeshStandardMaterial({ map: t, roughness: 0.6 }));
      K.set(q, U0 + (+i + 0.5) * W0, y + 1.79, V0 + 0.4, 0, g);
      q.visible = false;
      q.userData.live = true;
      return [q, c];
    });
    ctx.update(() => {
      if (!g.visible) return;
      const h = globalThis.__leme?.api?.hour ?? 12;
      for (const [q, c] of roll) q.visible = h < c[0] || h >= c[1];
    });
    for (const { kind, o, at } of SHOW.values()) {
      const im = new T.InstancedMesh(dishBuild(kind, o).geo(), K.mats.shiny, at.length),
        M4 = new T.Matrix4();
      at.forEach((q, k) => im.setMatrixAt(k, M4.makeRotationY(K.H(0)).setPosition(...K.at(...q))));
      im.computeBoundingSphere();
      im.receiveShadow = true;
      g.add(im);
    }
    fine.k = 1;
    detail.k = dk0;
    put(
      glass,
      new T.MeshStandardMaterial({
        color: '#eef6f5',
        transparent: true,
        opacity: 0.07,
        roughness: 0.05,
        depthWrite: false,
        side: T.DoubleSide,
      }),
      g,
      false,
    );
    // tables with benches: steel legs, coloured tops
    const TB = new Build(),
      tops = ['#2c57a6', '#2c57a6', '#2c57a6', '#e8ded0'];
    const L = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) L.push([-122.5 + c * 5, -43.4 + r * 5.2, tops[(r + c) % 4]]);
    for (const [u, v, col] of L) {
      TB.prism(
        col,
        [
          [-1.2, -0.37],
          [1.2, -0.37],
          [1.2, 0.37],
          [-1.2, 0.37],
        ],
        u,
        y + 0.71,
        v,
        0.035,
        { bevel: 0.012 },
      );
      for (const e of [-1, 1]) {
        TB.prism(
          col,
          [
            [-1.15, -0.15],
            [1.15, -0.15],
            [1.15, 0.15],
            [-1.15, 0.15],
          ],
          u,
          y + 0.42,
          v + e * 0.68,
          0.03,
          { bevel: 0.01 },
        );
        m.bar('#8d9699', [u + e * 0.8, y, v - 0.68], [u + e * 0.8, y + 0.42, v - 0.68], 0.024, 8)
          .bar('#8d9699', [u + e * 0.8, y, v + 0.68], [u + e * 0.8, y + 0.42, v + 0.68], 0.024, 8)
          .bar('#8d9699', [u + e * 0.8, y + 0.06, v - 0.68], [u + e * 0.8, y + 0.06, v + 0.68], 0.02, 8)
          .bar('#8d9699', [u + e * 0.8, y + 0.06, v], [u + e * 0.8, y + 0.71, v], 0.03, 8);
      }
      K.box(u - 1.2, u + 1.2, v - 0.37, v + 0.37, 0, 0.75);
      K.rect(u - 1.2, u + 1.2, v - 0.37, v + 0.37, y + 0.745);
      K.box(u - 1.15, u + 1.15, v - 0.83, v + 0.83, 0, 0.46);
      for (const e of [-1, 1]) K.rect(u - 1.15, u + 1.15, v + e * 0.68 - 0.15, v + e * 0.68 + 0.15, y + 0.45);
      for (const e of [-1, 1])
        for (const a of [-0.6, 0.6])
          K.seat(u + a, y, v + e * 0.68, e > 0 ? PI : 0, {
            height: 0.45,
            name: 'Canteen bench',
            reach: 1.7,
            on: { sit: (h) => M.sit(h), up: () => M.up() },
          });
    }
    {
      const f = new Build().cyl('#dfe3e3', 0, 0, 0, 0.12, 0.1, 0.12, 24).cyl('#c9cfd0', 0, 0.1, 0, 0.05, 0.05, 0.03, 16);
      for (let k = 0; k < 3; k++)
        f.box('#dfe3e3', Math.cos(k * 2.094) * 0.42, 0.04, -Math.sin(k * 2.094) * 0.42, 0.66, 0.012, 0.13, k * 2.094, 0.2);
      const at = [];
      for (let i = 0; i < 5; i++) for (const v of [-45.6, -35.6, -30.4]) at.push([-117.7 + i * 8.6, v]);
      for (const [u, v] of at) m.cyl('#e7eaea', u, 3.33, v, 0.018, 0.82, 0.018, 10).cyl('#e7eaea', u, 4.07, v, 0.07, 0.08, 0.07, 16);
      const im = new T.InstancedMesh(f.geo(), K.mats.shiny, at.length),
        M4 = new T.Matrix4(),
        P0 = at.map(([u, v]) => K.at(u, 3.2, v)),
        spin = (t) => {
          P0.forEach((p, i) => im.setMatrixAt(i, M4.makeRotationY(t * (8 + (i % 4) * 0.6)).setPosition(...p)));
          im.instanceMatrix.needsUpdate = true;
        };
      spin(0);
      im.computeBoundingSphere();
      im.userData.live = true;
      g.add(im);
      let ft = 0;
      ctx.update((dt) => {
        if (g.visible) spin((ft += dt));
      });
      for (let i = 0; i < 9; i++)
        for (const v of [-40.8, -33]) {
          const u = -122 + i * 4.8;
          s.box('#f1f2ee', u, 3.98, v, 1.3, 0.06, 0.16);
          glow.box('#fffaf0', u, 3.955, v, 1.2, 0.025, 0.06);
        }
    }
    {
      const u = -78.6,
        v = -36,
        X = u - 0.34;
      for (const e of [-1, 0, 1]) for (const d of [-0.3, 0.3]) m.box('#9aa3a6', u + d, y, v + e * 0.95, 0.05, 1.75, 0.05);
      for (let k = 0; k < 4; k++) for (const e of [-1, 1]) m.box('#b9c0c1', u, y + 0.3 + k * 0.38, v + e * 0.475, 0.62, 0.025, 0.9);
      s.box('#3f7f5f', u, y + 1.75, v, 0.72, 0.42, 2.0);
      const t = canvas(1024, 200, (c, w, h) => {
          c.fillStyle = '#3f7f5f';
          c.fillRect(0, 0, w, h);
          c.fillStyle = '#fff';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = `800 84px ${F}`;
          c.fillText('Return your tray here', w / 2, h * 0.38, w - 40);
          c.font = `700 52px ${F}`;
          c.fillText('请归还托盘', w / 2, h * 0.78, w - 40);
        }),
        q = new T.Mesh(new T.PlaneGeometry(1.96, 0.38), new T.MeshStandardMaterial({ map: t, roughness: 0.6 }));
      K.set(q, u - 0.365, y + 1.96, v, -PI / 2, g);
      K.box(u - 0.33, u + 0.33, v - 1, v + 1, 0, 0.28);
      K.box(u + 0.2, u + 0.33, v - 1, v + 1, 0.28, 2.2);
      K.box(u - 0.33, u + 0.33, v - 1, v + 1, 1.75, 2.2);
      for (let k = 0; k < 3; k++)
        for (const e of [-1, 1])
          K.box(u - 0.31, u + 0.31, v + e * 0.475 - 0.45, v + e * 0.475 + 0.45, 0.31 + k * 0.38, y + 0.325 + k * 0.38);
      const back = [];
      for (let k = 0; k < 3; k++)
        for (const e of [-1, 1])
          ctx.slot({
            at: K.at(X + 0.3, y + 0.33 + k * 0.38, v + e * 0.475),
            r: 0.4,
            reach: 3,
            accepts: 'tray',
            yaw: K.H(PI / 2),
            name: 'tray return',
            on: {
              put: (h, api) => {
                const L = [...M.foods].filter(
                    (f) => Math.hypot(f.at.x - h.at.x, f.at.z - h.at.z) < 0.35 && Math.abs(f.at.y - h.at.y) < 0.25,
                  ),
                  left = L.some((f) => f.bites && !M.isEaten(f));
                api?.sfx?.('ok');
                if (left) api?.toast?.('You leave food on it. The auntie sees everything.', 2.8);
                else if (M.gain('dhsTray', { sanity: 1 }, 3)) api?.toast?.('Tray back. Some habits stay.', 2.2);
                back.push([h, L]);
                if (back.length > 4) {
                  const [o, F2] = back.shift();
                  for (const f of F2) if (!f.held) f.remove();
                  if (!o.held) o.remove();
                }
              },
              take: (h) => {
                const i = back.findIndex((q) => q[0] === h);
                if (i >= 0) back.splice(i, 1);
              },
            },
          });
      s.box('#4b5458', u, y, v + 1.45, 0.6, 0.86, 0.6).box('#2a3033', u, y + 0.86, v + 1.45, 0.62, 0.03, 0.62);
      K.box(u - 0.31, u + 0.31, v + 1.14, v + 1.76, 0, 0.9);
    }
    // the water cooler everybody talks about
    {
      const u = -81.6,
        v = -47;
      s.rbox('#dfe4e5', u, y, v, 0.5, 0.98, 0.42, 0.03).box('#2a3033', u, y, v + 0.01, 0.46, 0.08, 0.42);
      m.rbox('#b9c1c3', u, y + 0.98, v, 0.52, 0.05, 0.44, 0.015)
        .rbox('#7d878a', u, y + 1.026, v + 0.03, 0.38, 0.008, 0.28, 0.003)
        .rbox('#c6cdce', u, y + 1.0, v - 0.17, 0.5, 0.2, 0.08, 0.015);
      for (let k = 0; k < 5; k++) m.box('#6d777a', u, y + 0.2 + k * 0.045, v + 0.212, 0.34, 0.012, 0.006);
      for (const e of [-0.12, 0.12]) {
        m.tube(
          '#d5dbdc',
          [
            [u + e, y + 1.03, v - 0.09],
            [u + e, y + 1.13, v - 0.08],
            [u + e, y + 1.14, v - 0.03],
            [u + e, y + 1.11, v],
          ],
          0.011,
          { seg: 10 },
        );
        s.rbox('#2f86b5', u + e, y + 0.99, v + 0.215, 0.06, 0.03, 0.02, 0.006);
      }
      K.box(u - 0.25, u + 0.25, v - 0.21, v + 0.21, 0, 1.2);
      K.spot({
        id: 'dhs-water',
        at: [u, y, v + 0.6],
        r: 1.2,
        text: 'Drink from the cooler',
        act: async (api) => {
          api.sfx('pour');
          await wait(350);
          api.sfx('pour');
          M.gain('dhsWater', { energy: 2 }, 3);
          api.toast(
            pick([
              'The only cooler you can drink from without a bottle. A landmark.',
              'Cold. Too cold. Forehead hurts.',
              'Three years of queueing, and now nobody is in front of you.',
            ]),
            2.8,
          );
        },
      });
    }
    put(b, K.mats.wall, g);
    put(TB, K.mats.shiny, g);
    put(s, K.mats.shiny, g, false);
    put(m, K.mats.metal, g, false);
    put(glow, K.mats.glow, g, false);
    for (let i = 0; i < 5; i++) K.lamp(-122 + i * 9.5, 3.7, -45, 22, 12, '#fff0cf', 0.7);
  }

  // ================= classroom on level 2 of the east wing
  {
    const Q = K.room4,
      y = Q.y + 0.02,
      cu = (Q.u0 + Q.u1) / 2,
      cv = (Q.v0 + Q.v1) / 2,
      g = K.room(cu, Q.y, cv, 34, 4.2),
      b = new Build(),
      s = new Build(),
      m = new Build(),
      top = FH - 0.35,
      w = Q.u1 - Q.u0,
      d = Q.v1 - Q.v0;
    b.surface('terrazzo')
      .box('#cfc9ba', cu, y - 0.02, cv, w, 0.02, d, 0, 0, 0, 0)
      .surface()
      .box('#f1efe8', cu, y + top, cv, w, 0.06, d, 0, 0, 0, 0)
      .box('#f3efe3', cu, y, Q.v0 + 0.06, w, top, 0.12, 0, 0, 0, 0)
      .box('#f3efe3', cu, y, Q.v1 - 0.06, w, top, 0.12, 0, 0, 0, 0)
      .box('#8d9291', cu, y, Q.v0 + 0.13, w, 0.12, 0.03)
      .box('#8d9291', cu, y, Q.v1 - 0.13, w, 0.12, 0.03);
    K.rect(Q.u0, Q.u1, Q.v0, Q.v1, y, { ceil: y + top, name: 'Classroom' });
    K.rect(29.5, 30, Q.v1 - 2.95, Q.v1 - 1.65, y);
    for (const v of [Q.v0, Q.v1]) K.wall([Q.u0, v], [Q.u1, v], 0.2, y - 0.2, y + 3.4);
    // wall to the gallery: door near the south end, louvres
    const D0 = Q.v1 - 2.85,
      D1 = Q.v1 - 1.65,
      wl = (a, c) => {
        b.box('#f3efe3', Q.u0, y, (a + c) / 2, 0.14, 1.05, c - a, 0, 0, 0, 0).box(
          '#f3efe3',
          Q.u0,
          y + 2.5,
          (a + c) / 2,
          0.14,
          top - 2.5,
          c - a,
          0,
          0,
          0,
          0,
        );
        for (let k = 0; k < 8; k++) s.box('#a7b4b6', Q.u0, y + 1.12 + k * 0.175, (a + c) / 2, 0.1, 0.012, c - a - 0.1, 0, 0, 0.5, 0);
        for (let k = 0; k <= Math.round((c - a) / 1.4); k++)
          s.box('#23282b', Q.u0, y + 1.05, a + (k * (c - a)) / Math.round((c - a) / 1.4), 0.12, 1.45, 0.05, 0, 0, 0, 0);
        K.wall([Q.u0, a], [Q.u0, c], 0.16, y - 0.1, y + 3.4);
      };
    wl(Q.v0, D0 - 0.6);
    K.wall([Q.u0, D0 - 0.6], [Q.u0, D0], 0.16, y - 0.1, y + 3.4, false);
    b.box('#f3efe3', Q.u0, y, D0 - 0.3, 0.14, top, 0.6, 0, 0, 0, 0)
      .box('#f3efe3', Q.u0, y, (D1 + Q.v1) / 2, 0.14, top, Q.v1 - D1, 0, 0, 0, 0)
      .box('#f3efe3', Q.u0, y + 2.15, (D0 + D1) / 2, 0.14, top - 2.15, D1 - D0, 0, 0, 0, 0);
    K.wall([Q.u0, D1], [Q.u0, Q.v1], 0.16, y - 0.1, y + 3.4);
    for (const v of [D0, D1]) s.box('#96222a', Q.u0, y, v, 0.18, 2.15, 0.06);
    s.box('#96222a', Q.u0, y + 2.12, (D0 + D1) / 2, 0.18, 0.06, D1 - D0 + 0.06)
      .box('#96222a', Q.u0 + 0.12, y + 0.01, D1 + 0.6, 0.045, 2.1, 1.12, 0, 0, 0, 0.006)
      .box('#22323b', Q.u0 + 0.146, y + 0.95, D1 + 0.85, 0.008, 0.95, 0.14);
    m.box('#c9cfd1', Q.u0 + 0.146, y + 0.03, D1 + 0.6, 0.006, 0.2, 1.06)
      .bar('#c9cfd1', [Q.u0 + 0.19, y + 1.02, D1 + 1.09], [Q.u0 + 0.19, y + 1.02, D1 + 0.96], 0.01, 10)
      .bar('#c9cfd1', [Q.u0 + 0.14, y + 1.02, D1 + 1.09], [Q.u0 + 0.19, y + 1.02, D1 + 1.09], 0.01, 10);
    // one picture for the pin board, the clock and what one sees through the panes
    const art = canvas(1024, 512, (c) => {
        c.fillStyle = '#a84c30';
        c.fillRect(0, 0, 512, 256);
        c.fillStyle = '#fbfaf4';
        c.fillRect(24, 46, 290, 190);
        c.fillStyle = '#fff';
        c.font = `700 24px ${F}`;
        c.fillText('Timetable', 24, 33);
        c.fillText('Class duties', 338, 33);
        const C = ['#e7b9a8', '#b9d3e6', '#cfe0b4', '#f1dd9e', '#d3c3e2', '#e4e0d4'],
          N = ['CL', 'EL', 'MA', 'PHY', 'HIST', 'PE', 'CHEM', 'ART', 'GEOG'];
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        for (let i = 0; i < 5; i++) {
          c.fillStyle = '#2b3338';
          c.font = `700 13px ${F}`;
          c.fillText(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][i], 58 + i * 56, 58);
          for (let j = 0; j < 7; j++) {
            const k = i * 4 + j * 7 + ((i * j) % 3);
            c.fillStyle = j === 3 ? '#fff' : C[k % 6];
            c.fillRect(32 + i * 56, 70 + j * 23, 52, 20);
            c.fillStyle = '#2b3338';
            c.font = `600 12px ${F}`;
            c.fillText(j === 3 ? 'Recess' : N[k % 9], 58 + i * 56, 80.5 + j * 23);
          }
        }
        c.fillStyle = '#fdf3c4';
        c.fillRect(338, 46, 150, 112);
        c.fillStyle = '#f7d5cb';
        c.fillRect(338, 170, 150, 66);
        c.fillStyle = '#333c40';
        c.textAlign = 'left';
        c.font = `600 14px ${F}`;
        ['Board', 'Windows', 'Fans and lights', 'Sweep', 'Bins'].forEach((t, i) => c.fillText(t, 350, 62 + i * 20));
        c.fillText('Off the fans', 350, 192);
        c.fillText('before you go.', 350, 212);
        c.fillStyle = '#fbfbf8';
        c.fillRect(512, 0, 256, 256);
        c.fillStyle = '#20272a';
        c.textAlign = 'center';
        c.font = `700 30px ${F}`;
        for (let i = 1; i <= 12; i++) {
          const a = (i * PI) / 6;
          c.fillText(i, 640 + Math.sin(a) * 92, 128 - Math.cos(a) * 92);
        }
        for (let i = 0; i < 60; i++) {
          c.save();
          c.translate(640, 128);
          c.rotate((i * PI) / 30);
          c.fillRect(-1, -122, i % 5 ? 2 : 4, 9);
          c.restore();
        }
        const q = c.createLinearGradient(0, 256, 0, 512);
        q.addColorStop(0, '#a9cde4');
        q.addColorStop(0.6, '#e3eef0');
        c.fillStyle = q;
        c.fillRect(0, 256, 1024, 256);
        for (let i = 0; i < 15; i++) {
          const x = i * 71 + ((i * 37) % 30),
            w0 = 34 + ((i * 23) % 34),
            h = 44 + ((i * 47) % 62);
          c.fillStyle = ['#c9d2d3', '#d6d5cc', '#bfcbd0'][i % 3];
          c.fillRect(x, 440 - h, w0, h + 20);
          c.fillStyle = 'rgba(110,130,140,.35)';
          for (let k = 6; k < h; k += 8) c.fillRect(x + 3, 440 - h + k, w0 - 6, 3);
        }
        c.fillStyle = '#5d7f4e';
        c.fillRect(0, 446, 1024, 66);
        for (let i = 0; i < 900; i++) {
          const x = ((i * 97.3) % 1040) - 8,
            d = i / 900;
          c.fillStyle = `hsl(${88 + ((i * 13) % 24)},${20 + ((i * 7) % 12)}%,${47 - d * 17 + ((i * 5) % 8)}%)`;
          c.beginPath();
          c.arc(x, 438 + d * 72 - (Math.sin(x * 0.021) * 9 + Math.sin(x * 0.067) * 5) * (1 - d), 4 + ((i * 11) % 6), 0, 7);
          c.fill();
        }
      }),
      artM = new T.MeshStandardMaterial({ map: art, roughness: 0.8 }),
      cut = (geo, x, y0, w0, h) => {
        const a = geo.attributes.uv;
        for (let i = 0; i < a.count; i++) a.setXY(i, (x + a.getX(i) * w0) / 1024, 1 - (y0 + (1 - a.getY(i)) * h) / 512);
        return geo;
      };
    K.set(new T.Mesh(cut(new T.PlaneGeometry(2.4, 1.2), 0, 0, 512, 256), artM), cu - 4.35, y + 1.6, Q.v0 + 0.15, 0, g);
    s.box('#c3c9ca', cu - 4.35, y + 0.97, Q.v0 + 0.13, 2.48, 1.26, 0.025);
    {
      const cx = cu + 3.3,
        cy = y + 2.72,
        cz = Q.v0 + 0.17,
        H1 = [
          [0.085, 0.012],
          [0.125, 0.008],
        ].map(([l, w0], i) => {
          const q = new T.Mesh(
            new T.BoxGeometry(w0, l, 0.004).translate(0, l / 2 - 0.015, 0),
            (K.mats.dark ??= new T.MeshStandardMaterial({ color: '#1c2225', roughness: 0.6 })),
          );
          q.userData.live = true;
          return K.set(q, cx, cy, cz + 0.006 + i * 0.005, 0, g);
        });
      K.set(new T.Mesh(cut(new T.CircleGeometry(0.165, 40), 512, 0, 256, 256), artM), cx, cy, cz, 0, g);
      s.cyl('#2b3338', cx, cy - 0.025, Q.v0 + 0.14, 0.185, 0.05, 0.185, 40, 0, PI / 2);
      ctx.update(() => {
        if (!g.visible) return;
        const t = globalThis.__leme?.S?.min ?? 0;
        H1[0].rotation.set(0, K.H(0), (-t / 720) * 2 * PI, 'YXZ');
        H1[1].rotation.set(0, K.H(0), (-t / 60) * 2 * PI, 'YXZ');
      });
    }
    s.rbox('#e6e4dc', cu - 3.3, y + 2.6, Q.v0 + 0.2, 0.28, 0.36, 0.15, 0.015).box(
      '#8f9694',
      cu - 3.3,
      y + 2.64,
      Q.v0 + 0.276,
      0.22,
      0.28,
      0.006,
    );
    s.rbox('#eceeec', cu, y + 3.2, Q.v0 + 0.27, 3.1, 0.12, 0.12, 0.02);
    // projector, tubes, switches by the door
    const tube = new Build(),
      tubeM = new T.MeshBasicMaterial({ color: '#fffaf0' }),
      LP = [];
    s.rbox('#eceeec', cu, y + top - 0.62, cv - 1.4, 0.38, 0.12, 0.3, 0.02).cyl(
      '#23292c',
      cu + 0.09,
      y + top - 0.56,
      cv - 1.555,
      0.035,
      0.03,
      0.035,
      20,
      0,
      PI / 2,
    );
    m.cyl('#c9cfd1', cu, y + top - 0.5, cv - 1.4, 0.02, 0.5, 0.02, 10);
    for (const du of [-5, 0, 5])
      for (const dv of [-2.6, 2.4]) {
        s.box('#f2f3f0', cu + du, y + top - 0.05, cv + dv, 1.3, 0.05, 0.2);
        for (const e of [-1, 1]) tube.box('#fff', cu + du, y + top - 0.08, cv + dv + e * 0.05, 1.22, 0.03, 0.03);
      }
    // windows to the outside
    b.box('#f3efe3', Q.u1 - 0.1, y, cv, 0.14, 1, d, 0, 0, 0, 0).box('#f3efe3', Q.u1 - 0.1, y + 2.7, cv, 0.14, top - 2.7, d, 0, 0, 0, 0);
    {
      const vm = new T.MeshStandardMaterial({ map: art, roughness: 0.25, emissive: '#fff', emissiveMap: art, emissiveIntensity: 0.6 });
      K.set(new T.Mesh(cut(new T.PlaneGeometry(d, 1.7), 0, 256, 1024, 256), vm), Q.u1 - 0.09, y + 1.85, cv, -PI / 2, g);
      ctx.update(() => {
        if (!g.visible) return;
        const k = 1 - (ctx.night ?? 0);
        vm.emissiveIntensity = 0.6 * k;
        vm.color.setRGB(0.05 + 0.95 * k, 0.07 + 0.93 * k, 0.12 + 0.88 * k);
      });
      s.box('#23282b', Q.u1 - 0.12, y + 2.18, cv, 0.06, 0.05, d, 0, 0, 0, 0).box('#e9e7df', Q.u1 - 0.24, y + 0.98, cv, 0.18, 0.03, d);
      m.bar('#c9cfd1', [Q.u1 - 0.27, y + 2.8, Q.v0 + 0.15], [Q.u1 - 0.27, y + 2.8, Q.v1 - 0.15], 0.012, 10);
      s.surface('fabric');
      for (const v of [Q.v0 + 0.5, cv - 0.35, cv + 0.35, Q.v1 - 0.5])
        s.curtain('#e0d1ab', Q.u1 - 0.27, y + 2.8, v, 0.6, 1.95, { ry: PI / 2, folds: 7, amp: 0.05 });
      s.surface();
    }
    for (let k = 0; k <= 8; k++) s.box('#23282b', Q.u1 - 0.1, y + 1, Q.v0 + (k * d) / 8, 0.1, 1.7, 0.06, 0, 0, 0, 0);
    K.wall([Q.u1 - 0.1, Q.v0], [Q.u1 - 0.1, Q.v1], 0.2, y, y + 3.4);
    // whiteboard on the north wall: one can write on it
    s.box('#aab3b6', cu, y + 0.88, Q.v0 + 0.15, 5.1, 1.35, 0.03);
    {
      const wb = new T.Mesh(new T.PlaneGeometry(4.96, 1.22), new T.MeshStandardMaterial({ color: '#fbfcfb', roughness: 0.25 }));
      K.set(wb, cu, y + 1.56, Q.v0 + 0.18, 0, g);
      ctx.surface({ mesh: wb, w: 4.96, h: 1.22, tools: ['pen', 'eraser'], color: '#1f4f8a', save: 'dhs-board', name: 'Whiteboard' });
      m.box('#9aa3a6', cu, y + 0.86, Q.v0 + 0.24, 4.9, 0.03, 0.12);
    }
    {
      const t = canvas(1024, 160, (c, W0, h) => {
          c.fillStyle = '#b3282f';
          c.fillRect(0, 0, W0, h);
          c.fillStyle = '#ffe9b8';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = '700 98px "Noto Serif SC", "Songti SC", STSong, serif';
          c.fillText('大学之道，在明明德', W0 / 2, h / 2, W0 - 60);
        }),
        q = new T.Mesh(new T.PlaneGeometry(4.2, 0.65), new T.MeshStandardMaterial({ map: t, roughness: 0.7 }));
      K.set(q, cu, y + 2.72, Q.v0 + 0.14, 0, g);
    }
    const tops = ['#4b4f54', '#2f63b4'].map((e) =>
        new Build()
          .prism(
            e,
            [
              [-0.33, -0.23],
              [0.33, -0.23],
              [0.33, 0.23],
              [-0.33, 0.23],
            ],
            0,
            0.7,
            0,
            0.026,
            { bevel: 0.008 },
          )
          .box('#4b4f54', 0, 0.7255, 0, 0.61, 0.001, 0.41)
          .box('#2b2e32', 0, 0.7262, -0.185, 0.36, 0.0006, 0.016),
      ),
      desk = new Build().box('#8fa0a6', 0, 0.59, -0.01, 0.54, 0.01, 0.36).box('#8fa0a6', 0, 0.59, -0.19, 0.54, 0.105, 0.01),
      leg = new Build(),
      chair = new Build().sheet(
        '#f2b21c',
        new T.Matrix4(),
        low ? 4 : 12,
        low ? 8 : 24,
        (i, j, o) => {
          const x = (i - 0.5) * 0.4,
            t = j;
          if (t < 0.55) o.set(x, 0.44 - Math.sin(t * 5.7) * 0.012 + (i - 0.5) ** 2 * 0.05, 0.2 - (t / 0.55) * 0.38);
          else {
            const q = (t - 0.55) / 0.45;
            o.set(x * (1 - q * 0.08), 0.45 + q * 0.38, -0.19 - q * 0.07 + (i - 0.5) ** 2 * 0.16);
          }
        },
        { both: true },
      );
    for (const e of [-1, 1]) {
      const G = '#5b666b',
        k = low ? 6 : 12;
      desk.box('#8fa0a6', e * 0.27, 0.59, -0.01, 0.01, 0.105, 0.36);
      leg
        .bar(G, [e * 0.3, 0, 0.2], [e * 0.3, 0.688, 0.19], 0.0125, k)
        .bar(G, [e * 0.3, 0, -0.2], [e * 0.3, 0.688, -0.19], 0.0125, k)
        .bar(G, [e * 0.3, 0.685, 0.19], [e * 0.3, 0.685, -0.19], 0.0125, k)
        .bar(G, [e * 0.3, 0.12, 0.2], [e * 0.3, 0.12, -0.2], 0.01, k);
      chair
        .bar(G, [e * 0.18, 0, 0.18], [e * 0.16, 0.418, 0.14], 0.011, k)
        .bar(G, [e * 0.18, 0, -0.23], [e * 0.16, 0.418, -0.14], 0.011, k)
        .bar(G, [e * 0.16, 0.418, 0.14], [e * 0.16, 0.418, -0.195], 0.011, k)
        .bar(G, [e * 0.16, 0.418, -0.195], [e * 0.155, 0.7, -0.236], 0.011, k);
      for (const z of [-0.2, 0.2]) leg.cyl('#22282b', e * 0.3, 0, z, 0.017, 0.025, 0.017, k);
    }
    leg.bar('#5b666b', [-0.3, 0.12, -0.2], [0.3, 0.12, -0.2], 0.01, 8);
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 6; c++) {
        const u = Q.u0 + 2.1 + c * 1.66,
          v = Q.v0 + 3.2 + r * 1.65;
        s.copy(tops[(r * 3 + c * 2) % 7 === 1 ? 1 : 0], u, y, v);
        s.copy(desk, u, y, v);
        m.copy(leg, u, y, v);
        s.copy(chair, u, y, v + 0.58, PI);
        K.box(u - 0.33, u + 0.33, v - 0.23, v + 0.23, y, y + 0.73);
        K.rect(u - 0.33, u + 0.33, v - 0.23, v + 0.23, y + 0.725);
        K.box(u - 0.18, u + 0.18, v + 0.45, v + 0.8, y, y + 0.44);
        K.seat(u, y, v + 0.6, PI, { height: 0.44, kind: 'chair', name: r === 3 && c === 4 ? 'Your old seat' : 'Classroom chair' });
        if ((r * 7 + c) % 9 === 2)
          s.surface('fabric')
            .rbox(['#26303c', '#5b2f33', '#2f4a42'][c % 3], u + 0.46, y, v + 0.05, 0.17, 0.42, 0.3, 0.06, 0.1)
            .rbox(['#323e4c', '#6d3a3f', '#3b5b51'][c % 3], u + 0.56, y + 0.05, v + 0.05, 0.07, 0.2, 0.22, 0.03, 0.1)
            .surface();
        if ((r * 5 + c * 2) % 7 === 3)
          s.cyl(['#d8e4e6', '#3f8f86', '#d06a4a'][r % 3], u + 0.24, y + 0.726, v - 0.12, 0.033, 0.19, 0.033, low ? 12 : 24).cyl(
            '#2a3034',
            u + 0.24,
            y + 0.916,
            v - 0.12,
            0.024,
            0.03,
            0.024,
            low ? 12 : 24,
          );
        if ((r + c * 3) % 5 === 1)
          s.box('#5f7f9a', u - 0.1, y + 0.602, v, 0.2, 0.035, 0.27).box('#c9a24a', u - 0.09, y + 0.637, v + 0.01, 0.19, 0.02, 0.25, 0.08);
        if ((r * 5 + c * 3) % 4 === 0)
          s.box(['#c8462f', '#2f6f9f', '#e0b03a'][c % 3], u - 0.08, y + 0.727, v, 0.21, 0.02, 0.15, 0.2).box(
            '#f4f2ea',
            u - 0.08,
            y + 0.747,
            v,
            0.2,
            0.004,
            0.14,
            0.2,
          );
      }
    b.surface('timber')
      .box('#b98a58', Q.u1 - 2.4, y, Q.v0 + 1.5, 1.5, 0.76, 0.7)
      .surface();
    K.box(Q.u1 - 3.15, Q.u1 - 1.65, Q.v0 + 1.15, Q.v0 + 1.85, y, y + 0.76);
    s.copy(chair, Q.u1 - 2.4, y, Q.v0 + 0.8);
    K.box(Q.u1 - 2.6, Q.u1 - 2.2, Q.v0 + 0.55, Q.v0 + 1, y, y + 0.44);
    K.seat(Q.u1 - 2.4, y, Q.v0 + 0.78, 0, { height: 0.44, kind: 'chair', name: "Teacher's chair" });
    s.rbox('#dfe2e0', Q.u1 - 1.95, y + 0.76, Q.v0 + 1.45, 0.24, 0.03, 0.3, 0.01).rbox(
      '#dfe2e0',
      Q.u1 - 1.95,
      y + 1.12,
      Q.v0 + 1.5,
      0.07,
      0.04,
      0.16,
      0.012,
    );
    m.bar('#8b9498', [Q.u1 - 1.95, y + 0.78, Q.v0 + 1.36], [Q.u1 - 1.95, y + 1.13, Q.v0 + 1.44], 0.01, 10);
    for (let k = 0; k < 6; k++)
      s.box(k % 2 ? '#f4f2ea' : '#e9e2c9', Q.u1 - 2.88, y + 0.76 + k * 0.012, Q.v0 + 1.5, 0.21, 0.011, 0.29, (((k * 7) % 5) - 2) * 0.05);
    {
      const n = 9,
        W1 = 0.5,
        u0 = cu + 0.2,
        z = Q.v1 - 0.34,
        f = z - 0.215,
        lu = u0 + (n * W1) / 2;
      b.box('#2c3033', lu, y, z, n * W1 + 0.04, 1.88, 0.42).box('#e8dfc6', lu, y + 1.88, z, n * W1 + 0.06, 0.025, 0.45);
      for (let k = 0; k < n * 4; k++) {
        const u = u0 + ((k % n) + 0.5) * W1,
          y1 = y + 0.09 + Math.floor(k / n) * 0.445;
        s.box('#e8dfc6', u, y1, f, W1 - 0.025, 0.425, 0.018);
        if (!low) for (let q = 0; q < 3; q++) s.box('#8d866f', u, y1 + 0.33 + q * 0.022, f - 0.01, 0.16, 0.006, 0.003);
        m.box('#b9bec0', u + 0.17, y1 + 0.17, f - 0.014, 0.022, 0.06, 0.012);
        if ((k * 5) % 7 < 3) m.rbox('#c9a24a', u + 0.17, y1 + 0.13, f - 0.022, 0.03, 0.032, 0.014, 0.004);
      }
      K.box(u0, u0 + n * W1, f - 0.02, Q.v1, y, y + 1.9);
    }
    {
      const u = Q.u1 - 0.75,
        v = Q.v1 - 0.3;
      for (const [k, c] of [
        [0, '#2f6fa8'],
        [1, '#3b4347'],
      ]) {
        s.lathe(
          c,
          [
            [0, 0],
            [0.12, 0],
            [0.15, 0.4],
            [0.158, 0.41],
            [0.145, 0.4],
            [0.115, 0.02],
            [0, 0.02],
          ],
          u - 0.2 - k * 0.36,
          y,
          v - 0.05,
          { seg: low ? 16 : 36 },
        );
        K.disc(u - 0.2 - k * 0.36, v - 0.05, 0.16, y, y + 0.42);
      }
      m.bar('#d9b44a', [u + 0.24, y + 0.06, v - 0.12], [u + 0.3, y + 1.35, v + 0.16], 0.012, 10);
      s.box('#b0552f', u + 0.24, y, v - 0.12, 0.3, 0.09, 0.05).rbox('#3f8f86', u + 0.05, y, v + 0.06, 0.24, 0.24, 0.05, 0.01, 0, -0.2);
    }
    s.rbox('#2a3034', Q.u1 - 2.4, y + 0.76, Q.v0 + 1.5, 0.34, 0.02, 0.24, 0.006).box(
      '#2a3034',
      Q.u1 - 2.4,
      y + 0.77,
      Q.v0 + 1.4,
      0.34,
      0.22,
      0.012,
      0,
      -0.3,
    );
    {
      const t = canvas(1024, 512, (c, W0, h) => {
          c.fillStyle = '#a84c30';
          c.fillRect(0, 0, W0, h);
          const C = ['#f7f3e4', '#f3c95a', '#e88a6a', '#a9d3df', '#f7f3e4', '#cfe3b0'];
          for (let i = 0; i < 18; i++) {
            c.save();
            c.translate(80 + (i % 9) * 108, 130 + Math.floor(i / 9) * 230);
            c.rotate((((i * 37) % 11) - 5) * 0.02);
            c.fillStyle = C[i % 6];
            c.fillRect(-46, -66, 92, 132);
            c.fillStyle = 'rgba(40,40,40,.55)';
            for (let k = 0; k < 6; k++) c.fillRect(-36, -50 + k * 18, 40 + ((i * k * 13) % 34), 4);
            c.restore();
          }
          c.fillStyle = '#fff';
          c.font = `800 44px ${F}`;
          c.fillText('Class of whenever', 30, 52);
        }),
        q = new T.Mesh(new T.PlaneGeometry(4.4, 1.7), new T.MeshStandardMaterial({ map: t, roughness: 0.85 }));
      K.set(q, cu - 2.35, y + 1.75, Q.v1 - 0.13, PI, g);
    }
    let fanOn = 1,
      fanV = 8;
    ctx.update((dt) => {
      if (g.visible) fanV += ((fanOn ? 8 : 0) - fanV) * Math.min(1, dt * 0.7);
    });
    for (const [u, cv1] of [
      [cu - 2.5, cv - 2.6],
      [cu + 2.5, cv - 2.6],
      [cu - 2.5, cv + 2.4],
      [cu + 2.5, cv + 2.4],
    ]) {
      m.cyl('#e9eceb', u, y + top - 0.5, cv1, 0.02, 0.5, 0.02, 8);
      const f = new Build().cyl('#e9eceb', 0, 0, 0, 0.1, 0.1, 0.1, 20);
      for (let k = 0; k < 3; k++)
        f.box('#e9eceb', Math.cos(k * 2.094) * 0.4, 0.04, -Math.sin(k * 2.094) * 0.4, 0.62, 0.01, 0.12, k * 2.094, 0.2);
      const q = f.mesh(K.mats.shiny, false);
      q.userData.live = true;
      K.set(q, u, y + top - 0.6, cv1, 0, g);
      ctx.update((dt) => {
        if (g.visible) q.rotation.y += dt * fanV;
      });
    }
    for (const u of [cu - 3.2, cu + 3.2]) {
      const n = ctx.lamps.length;
      K.lamp(u, y + top - 0.5, cv, 22, 9, '#f6f3e6', 0.5);
      LP.push(ctx.lamps[n]);
    }
    const LP0 = LP.map((l) => l.power);
    s.rbox('#f4f3ee', Q.u0 + 0.075, y + 1.2, D0 - 0.3, 0.012, 0.1, 0.23, 0.004);
    [
      [
        'Lights',
        (v) => {
          tubeM.color.set(v ? '#fffaf0' : '#8f9491');
          LP.forEach((l, i) => {
            l.power = v ? LP0[i] : 0.01;
          });
        },
      ],
      [
        'Fans',
        (v) => {
          fanOn = v ? 1 : 0;
        },
      ],
    ].forEach(([n, f], i) => {
      const k = new Build().surface('plastic').rbox('#ffffff', 0, 0, 0, 0.06, 0.072, 0.012, 0.004).mesh(K.mats.shiny, false);
      K.set(k, Q.u0 + 0.084, y + 1.214, D0 - 0.3 + (i ? -0.05 : 0.05), PI / 2, g);
      ctx.button({ mesh: k, axis: '-z', travel: 0.004, toggle: true, value: 1, name: n, on: { change: (v) => f(!!v) } });
    });
    {
      const q = put(tube, tubeM, g, false);
      void q;
    }
    K.spot({
      id: 'dhs-test',
      at: [Q.u1 - 2.4, y, Q.v0 + 2.3],
      r: 1.3,
      text: 'Sit the surprise test',
      act: async (api) => {
        const all = [
          [
            '"德明" comes from which old text?',
            ['The Great Learning', 'The Art of War', 'Journey to the West'],
            0,
            'The way of the Great Learning lies in making bright virtue bright.',
          ],
          ['Finish it: 百年树___', ['人', '木', '神'], 0, 'Ten years for a tree, a hundred for a person.'],
          ['When is the time capsule in the courtyard due?', ['2031', '2026', 'After the crit'], 0, 'Laid in 2006, for 25 years.'],
          [
            'Which tree is on the hall outside?',
            ['Casuarina', 'Rain tree', 'Coconut'],
            0,
            'Rhu is the Malay name for it. Hence Tanjong Rhu.',
          ],
          [
            'The school motto has four words. Which is not one?',
            ['Speed', 'Courage', 'Loyalty'],
            0,
            '诚信勇忠: honesty, trustworthiness, courage, loyalty.',
          ],
        ]
          .sort(() => Math.random() - 0.5)
          .slice(0, 3);
        let n = 0;
        for (const [q, o, r, why] of all) {
          const a = await api.ask(
            'Paper 1',
            q,
            o
              .map((t, i) => [t, i])
              .sort(() => Math.random() - 0.5)
              .concat([['Hand in a blank paper', null]]),
          );
          if (a === null || a === undefined) {
            api.toast('Blank. Brave.');
            return;
          }
          if (a === r) {
            n++;
            api.sfx('good');
          } else api.sfx('bad');
          await api.talk('Paper 1', why);
        }
        api.pass(12);
        const first = !api.flag('dhsTest') && n === 3;
        if (first) api.flag('dhsTest', 1);
        api.fx({ sanity: n * 2 - 1 + (first ? 5 : 0) });
        api.toast(n === 3 ? '3 out of 3. The board tells the next class.' : `${n} out of 3. See me after school.`, 3);
      },
    });
    put(b, K.mats.wall, g);
    put(s, K.mats.shiny, g);
    put(m, K.mats.metal, g);
  }

  // ================= performing arts centre
  {
    const O = [-21.25, -153.95],
      E = [-0.7902, 0.6129],
      N = [0.6129, 0.7902],
      at = (a, t) => [O[0] + E[0] * a + N[0] * t, O[1] + E[1] * a + N[1] * t],
      r0 = Math.atan2(-E[1], E[0]),
      HF = Math.atan2(N[0], N[1]),
      g = K.room(...((q) => [q[0], 0, q[1]])(at(0, 17)), 40, 16),
      b = new Build(),
      s = new Build(),
      m = new Build(),
      glow = new Build(),
      X = (B, col, a, y, t, w, h, d, r = 0) => {
        const q = at(a, t);
        B.box(col, q[0], y, q[1], w, h, d, r0 + r, 0, 0, 0);
        return B;
      },
      pl = (a0, a1, t0, t1) => [at(a0, t0), at(a1, t0), at(a1, t1), at(a0, t1)];
    K.pac = { at, r0, HF };
    b.surface('carpet');
    K.flat(b, '#4b3a34', P.fan, 0.03);
    b.surface();
    b.surface('timber');
    K.flat(b, '#cbb793', [at(-12.4, 10), at(12.4, 10), at(12.4, 15.55), at(-12.4, 15.55)], 0.036);
    b.surface();
    K.flat(b, '#2b2a2b', P.fan, 11.4, [], false);
    K.floor(P.fan, 0.035, { ceil: 11.2, name: 'Performing Arts Centre' });
    K.sides(P.fan, (c, ry, out, l, i, d, q) => {
      const e = [q[0] + d[0] * l, q[1] + d[1] * l];
      if (i !== K.pacDoor) K.wall(q, e, 0.5, 0, 20);
      else {
        const h = (l - 2.6) / 2;
        K.wall(q, [q[0] + d[0] * h, q[1] + d[1] * h], 0.5, 0, 20);
        K.wall([e[0] - d[0] * h, e[1] - d[1] * h], e, 0.5, 0, 20);
        K.door = { c, out, d };
      }
      b.box(
        i === 0 ? '#3a3f3c' : '#8f6b4a',
        c[0] - out[0] * 0.45,
        i > 0 && i !== K.pacDoor ? 6.9 : i ? 2.8 : 0,
        c[1] - out[1] * 0.45,
        l + 0.3,
        i === K.pacDoor ? 8.6 : i ? 4.6 : 11.4,
        0.1,
        ry,
        0,
        0,
        0,
      );
    });
    {
      const gl = new Build(),
        T1 = (q) => (q[0] - O[0]) * N[0] + (q[1] - O[1]) * N[1];
      K.sides(P.fan, (c, ry, out, l, i, d) => {
        const back = T1(c) < 11.3;
        if (i && i !== K.pacDoor) {
          b.box(back ? '#26282a' : '#74543a', c[0] - out[0] * 0.45, 0, c[1] - out[1] * 0.45, l + 0.3, 6.92, 0.1, ry, 0, 0, 0).box(
            '#2b211c',
            c[0] - out[0] * 0.55,
            0,
            c[1] - out[1] * 0.55,
            l + 0.1,
            0.2,
            0.14,
            ry,
            0,
            0,
            0,
          );
          if (!back) {
            const n = Math.max(1, Math.round(l / 0.6));
            for (let k = 0; k < n; k++) {
              const a = ((k + 0.5) * l) / n - l / 2;
              b.box(
                '#8f6b4a',
                c[0] + d[0] * a - out[0] * 0.53,
                0.25,
                c[1] + d[1] * a - out[1] * 0.53,
                (l / n) * 0.55,
                6.3,
                0.06,
                ry,
                0,
                0,
                0,
              );
            }
          }
        }
        if (i === K.pacDoor) {
          const h = (l - 2.6) / 2;
          for (const e of [-1, 1]) {
            const a = e * (l / 2 - h / 2);
            gl.box('#93b4bd', c[0] + d[0] * a + out[0] * 0.4, 0.05, c[1] + d[1] * a + out[1] * 0.4, h, 2.7, 0.02, ry, 0, 0, 0);
            m.box('#c9cfd1', c[0] + d[0] * e * 1.33 + out[0] * 0.4, 0, c[1] + d[1] * e * 1.33 + out[1] * 0.4, 0.07, 2.78, 0.1, ry);
            m.box('#c9cfd1', c[0] + d[0] * a + out[0] * 0.4, 0, c[1] + d[1] * a + out[1] * 0.4, h, 0.08, 0.08, ry);
          }
        }
      });
      put(gl, K.mats.glass, g, false);
      let was = null;
      ctx.update((dt, t, P1) => {
        const q = at(0, 17),
          w = K.at(q[0], 0, q[1]),
          now = Math.hypot(P1.x - w[0], P1.z - w[2]) < 19;
        if (now !== was) {
          was = now;
          for (const o of K.overs ?? []) o.polygonOffset = !now;
        }
      });
    }
    // seats: ten rows, two aisles, rising towards the back
    const rows = low ? 8 : 10,
      T0s = 16.2,
      st = 1.0,
      rise = 0.17,
      back = T0s + rows * st,
      topY = rows * rise + 0.035,
      AI = 6.2,
      edge2 = (q) =>
        Math.min(
          ...P.fan.map((a, i) => {
            const b = P.fan[(i + 1) % P.fan.length],
              dx = b[0] - a[0],
              dz = b[1] - a[1],
              k = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
            return Math.hypot(q[0] - a[0] - dx * k, q[1] - a[1] - dz * k);
          }),
        );
    const seat = new Build()
      .rbox('#2f7f86', 0, 0.36, 0.02, 0.46, 0.11, 0.44, 0.04)
      .rbox('#2f7f86', 0, 0.44, 0.27, 0.46, 0.52, 0.1, 0.045, 0, 0.14)
      .box('#8f6b4a', -0.26, 0.3, 0.05, 0.05, 0.32, 0.4)
      .box('#8f6b4a', 0.26, 0.3, 0.05, 0.05, 0.32, 0.4)
      .box('#2a2c2e', 0, 0, 0.05, 0.08, 0.36, 0.3);
    for (let r = 0; r < rows; r++) {
      const t = T0s + r * st,
        y = 0.035 + r * rise,
        hw = Math.min(14.6, 17.2 - r * 0.72);
      X(b, r % 2 ? '#54423b' : '#4b3a34', 0, 0, t + 0.08, hw * 2, y + rise * 0, st);
      K.floor(pl(-hw, hw, t - st / 2, t + st / 2), y);
      for (const [a0, a1] of [
        [-hw + 0.3, -AI - 0.9],
        [-AI + 0.9, AI - 0.9],
        [AI + 0.9, hw - 0.3],
      ]) {
        const n = Math.floor((a1 - a0) / 0.56);
        if (n < 1) continue;
        const o = (a0 + a1) / 2,
          in2 = [];
        for (let k = 0; k < n; k++) {
          const a = o + (k - (n - 1) / 2) * 0.56,
            q = at(a, t);
          if ([-0.29, 0.29].some((e) => [-0.22, 0.36].some((f) => edge2(at(a + e, t + f)) < 0.6))) continue;
          in2.push(a);
          s.copy(seat, q[0], y, q[1], r0 + PI);
          if (k % (low ? 4 : 2) === 1)
            K.seat(q[0], y, q[1], HF + PI, { height: 0.46, kind: 'chair', name: 'Row ' + 'KJIHGFEDCBA'.slice(-r - 1)[0] });
        }
        if (in2.length) K.solid(pl(in2[0] - 0.28, in2.at(-1) + 0.28, t + 0.02, t + 0.34), y, y + 0.9, false);
      }
    }
    for (const e of [-1, 1]) {
      const p = at(e * AI, T0s - 0.6),
        q = at(e * AI, back - 0.4),
        k = at(e * AI, back + 3.6);
      K.ramp([p[0], 0.03, p[1]], [q[0], topY, q[1]], 1.7);
      K.ramp([k[0], 0.03, k[1]], [q[0], topY, q[1]], 1.7);
      X(b, '#3f322d', e * AI, topY - 0.06, back - 0.1, 1.7, 0.06, 1);
      const n = 12;
      for (let i = 0; i < n; i++)
        X(b, i % 2 ? '#6b5348' : '#5f4a41', e * AI, 0, back + 3.6 - ((i + 0.5) * 4) / n, 1.7, (topY * (i + 1)) / n, 4 / n);
      for (let r = 0; r < rows; r++)
        glow.box(
          '#ffd890',
          ...((c) => [c[0], 0.05 + r * rise, c[1]])(at(e * (AI - 0.84), T0s + r * st - 0.45)),
          0.05,
          0.03,
          0.12,
          r0,
          0,
          0,
          0,
        );
    }
    {
      const h = back + 0.55;
      for (const [a0, a1] of [
        [-13, -AI - 0.95],
        [-AI + 0.95, AI - 0.95],
        [AI + 0.95, 13],
      ]) {
        X(b, '#7d5c40', (a0 + a1) / 2, 0, h, a1 - a0, 4.6, 0.18);
        K.solid(pl(a0, a1, h - 0.1, h + 0.1), 0, 4.6);
      }
      X(b, '#7d5c40', 0, 4.6, h, 26, 0.3, 0.3);
    }
    // stage: bent front, honey coloured boards, green curtains
    {
      const edge = [];
      for (let i = 0; i <= 28; i++) {
        const a = -12.5 + (i * 25) / 28;
        edge.push([a, 11.2 + Math.cos(((a / 12.5) * PI) / 2) * 2.2]);
      }
      const pg = [...edge.map(([a, t]) => at(a, t)), at(12.5, 1.4), at(-12.5, 1.4)];
      b.surface('timber');
      K.flat(b, '#c98f45', pg, 0.95);
      edge.slice(1).forEach(([a, t], i) => {
        const [p, u] = edge[i],
          q = [(a + p) / 2, (t + u) / 2];
        X(b, i % 2 ? '#b57a36' : '#bd8340', q[0], 0, q[1], Math.hypot(a - p, t - u) + 0.02, 0.94, 0.06, Math.atan2(t - u, a - p));
      });
      b.surface();
      for (let i = 0; i < 52; i++) X(b, '#a8732f', -12.3 + i * 0.48, 0.951, 6.4, 0.012, 0.002, 9.6);
      K.floor(pg, 0.955, { ceil: 11 });
      for (const w of [
        [
          [12.5, 0.4],
          [18.7, 0.4],
          [17.4, 11.1],
          [12.5, 11.1],
        ],
        [
          [-12.5, 11.1],
          [-15.8, 11.1],
          [-18.6, 0.4],
          [-12.5, 0.4],
        ],
        [
          [-12.5, 1.4],
          [-12.5, 0.4],
          [12.5, 0.4],
          [12.5, 1.4],
        ],
      ]) {
        const q = w.map((p) => at(...p));
        b.surface('timber');
        K.flat(b, '#a8783f', q, 0.95);
        b.surface();
        K.floor(q, 0.955, { ceil: 11 });
      }
      K.solid(pg, 0, 0.7, false);
      for (const e of [-1, 1]) {
        const q = at(e * 11, 13.65),
          p = at(e * 11, 11.75);
        K.ramp([q[0], 0.03, q[1]], [p[0], 0.96, p[1]], 1.6);
        for (let i = 0; i < 5; i++)
          (X(b, '#a8732f', e * 11, 0, 13.4 - i * 0.38 - (i === 4 ? 0.2 : 0), 1.6, 0.189 * (i + 1), i === 4 ? 0.78 : 0.38),
            X(b, '#2f2a26', e * 11, 0.189 * (i + 1), 13.57 - i * 0.38, 1.6, 0.003, 0.03));
      }
      const C = '#3f5f49';
      for (const [a, t, w, h] of [
        [0, 1.5, 25, 9.6],
        [-13.2, 6, 0, 0],
      ])
        if (w) {
          const q = at(a, t);
          s.surface('fabric').curtain(C, q[0], 1 + h, q[1], w, h, { ry: r0, folds: low ? 24 : 60, amp: 0.13 });
        }
      for (const e of [-1, 1])
        for (const [t, w] of [
          [10.2, 3.6],
          [6.6, 2.4],
          [3.6, 1.8],
        ]) {
          const q = at(e * (12.2 - w / 2 + 0.4), t);
          s.curtain('#456a50', q[0], 10.4, q[1], w, 9.4, { ry: r0, folds: low ? 6 : 14, amp: 0.12 });
        }
      {
        const q = at(0, 10.8);
        s.curtain('#9fb59c', q[0], 10.6, q[1], 26, 1.3, { ry: r0, folds: low ? 24 : 70, amp: 0.09 });
      }
      s.surface();
      X(b, '#d8cdb8', 0, 10.4, 11.4, 34, 1, 0.5);
      for (const e of [-1, 1]) (X(b, '#d8cdb8', e * 15, 0, 11.3, 5, 11.2, 0.5), K.solid(pl(e * 15 - 2.5, e * 15 + 2.5, 11, 11.6), 0, 11));
      const ch = new Build()
        .rbox('#1c1f21', 0, 0.43, 0, 0.42, 0.05, 0.4, 0.02)
        .rbox('#1c1f21', 0, 0.62, -0.2, 0.4, 0.3, 0.03, 0.014, 0, -0.12);
      for (const x of [-0.18, 0.18]) for (const z of [-0.17, 0.17]) ch.bar('#6d7579', [x, 0.43, z], [x * 1.15, 0, z * 1.2], 0.01, 6);
      const stand = new Build()
        .bar('#22272a', [0, 0.05, 0], [0, 1.05, 0], 0.012, 8)
        .box('#22272a', 0, 1.02, 0.02, 0.46, 0.32, 0.012, 0, -0.45);
      for (let k = 0; k < 3; k++) stand.bar('#22272a', [0, 0.16, 0], [Math.cos(k * 2.1) * 0.24, 0, Math.sin(k * 2.1) * 0.24], 0.009, 6);
      for (let r = 0; r < 3; r++) {
        const n = 7 + r * 3;
        for (let i = 0; i < n; i++) {
          const a = (i / (n - 1) - 0.5) * 2.3,
            R = 3.2 + r * 1.5,
            p = [Math.sin(a) * R, 8.6 - Math.cos(a) * R * 0.92];
          if (Math.abs(p[0]) > 9) continue;
          const q = at(...p);
          s.copy(ch, q[0], 0.955, q[1], HF + a * 0.9);
          if (i % 2) K.seat(q[0], 0.955, q[1], HF + a * 0.9, { height: 0.48, kind: 'chair', name: 'Orchestra chair' });
          if (i % 2 === 0) {
            const w = at(p[0] * 0.86, p[1] + 0.55);
            m.copy(stand, w[0], 0.955, w[1], HF + a * 0.9 + PI);
          }
        }
      }
      const bt = canvas(1024, 200, (c, w, h) => {
          c.fillStyle = '#1e2422';
          c.fillRect(0, 0, w, h);
          c.strokeStyle = '#c9b88a';
          c.lineWidth = 4;
          for (let i = 0; i < 6; i++) {
            c.beginPath();
            c.moveTo(0, 60 + i * 16);
            c.bezierCurveTo(300, 20 + i * 16, 600, 130 + i * 12, w, 70 + i * 16);
            c.stroke();
          }
          c.fillStyle = '#f3ecd6';
          c.font = 'italic 700 104px Georgia, serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText('Homecoming', w / 2, h / 2 + 6);
        }),
        q = new T.Mesh(
          new T.PlaneGeometry(7, 1.37),
          new T.MeshStandardMaterial({ map: bt, emissiveMap: bt, emissive: '#fff', emissiveIntensity: 0.25 }),
        ),
        c = at(0, 1.95);
      K.set(q, c[0], 7.4, c[1], HF, g);
    }
    // light bar over the stage, lamps in the house, exit signs
    {
      for (const [t, y, w, n] of [
        [8, 8.45, 19, 9],
        [13.6, 9.6, 22, 8],
      ]) {
        const p = at(-w / 2, t),
          q = at(w / 2, t);
        m.bar('#3a4043', [p[0], y, p[1]], [q[0], y, q[1]], 0.03, 12);
        for (const e of [-1, 0, 1]) {
          const k = at(e * (w / 2 - 1), t);
          m.bar('#3a4043', [k[0], y, k[1]], [k[0], 11.4, k[1]], 0.015, 8);
        }
        for (let i = 0; i < n; i++) {
          const a = ((i - (n - 1) / 2) * (w - 2)) / (n - 1);
          if (t === 8 && Math.abs(Math.abs(a) - 5) * Math.abs(a) < 2) continue;
          const k = at(a, t);
          s.cyl('#1c1f21', k[0], y - 0.42, k[1], 0.13, 0.34, 0.1, low ? 12 : 24, r0, t > 9 ? -0.5 : 0);
        }
      }
      for (const a of [-9, -3, 3, 9])
        for (const t of [17, 20.5, 24]) {
          const q = at(a, t);
          m.cyl('#8b8f90', q[0], 11.3, q[1], 0.2, 0.1, 0.2, low ? 12 : 28);
          glow.cyl('#ffe6bd', q[0], 11.29, q[1], 0.15, 0.012, 0.15, low ? 12 : 28);
        }
      X(b, '#8a5a2a', 0, 0.955, 9.2, 1.1, 0.14, 0.9);
      K.floor(pl(-0.55, 0.55, 8.75, 9.65), 1.095);
      const et = canvas(256, 96, (c, w, h) => {
          c.fillStyle = '#0b7a43';
          c.fillRect(0, 0, w, h);
          c.fillStyle = '#fff';
          c.font = '800 66px Archivo, Arial';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText('EXIT', w / 2, h / 2 + 4);
        }),
        em = new T.MeshBasicMaterial({ map: et }),
        h = back + 0.4;
      for (const e of [-1, 1]) {
        const q = at(e * AI, h);
        K.set(new T.Mesh(new T.PlaneGeometry(0.62, 0.23), em), q[0], 4.3, q[1], HF + PI, g);
        X(m, '#8b8f90', e * AI, 4.17, h + 0.03, 0.66, 0.27, 0.05);
        X(m, '#8b8f90', e * AI, 4.4, h + 0.03, 0.02, 0.25, 0.02);
      }
    }
    // things to play: a big red drum, a gong, three faders for the light
    const drum = new Build()
      .surface('timber')
      .lathe(
        '#b3231f',
        [
          [0, 0],
          [0.42, 0],
          [0.5, 0.12],
          [0.54, 0.35],
          [0.5, 0.58],
          [0.42, 0.7],
          [0, 0.7],
        ],
        0,
        0.62,
        0,
        { seg: 48 },
      )
      .surface()
      .cyl('#ead9b0', 0, 1.318, 0, 0.42, 0.012, 0.42, 48);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * 2 * PI;
      for (const y of [0.68, 1.26]) drum.ball('#e2b84a', Math.cos(a) * 0.45, y, Math.sin(a) * 0.45, 0.018, 8);
    }
    for (let k = 0; k < 4; k++) {
      const a = (k * PI) / 2 + PI / 4;
      drum.bar('#5b2a1e', [Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62], [Math.cos(a) * 0.5, 0.9, Math.sin(a) * 0.5], 0.035, 10);
    }
    const dq = at(-6.6, 10.4),
      dm = drum.mesh(K.mats.shiny);
    K.set(dm, dq[0], 0.955, dq[1], HF, g);
    K.disc(dq[0], dq[1], 0.6, 0.9, 2.2);
    let hits = 0,
      lastHit = -9,
      kick = 0;
    const skin = new Build().cyl('#f0e0b8', 0, 0, 0, 0.4, 0.012, 0.4, 48).mesh(K.mats.shiny, false);
    K.set(skin, dq[0], 0.955 + 1.33, dq[1], HF, g);
    ctx.button({
      mesh: skin,
      axis: '-y',
      travel: 0.012,
      sound: 'kick',
      name: 'Drum',
      on: {
        press: (h, api) => {
          const now = performance.now() / 1000;
          hits = now - lastHit < 1.2 ? hits + 1 : 1;
          lastHit = now;
          kick = 1;
          ctx.hands?.sound?.('thud', K.at(dq[0], 2.2, dq[1]), 1, 0.62);
          ctx.hands?.sound?.('kick', K.at(dq[0], 2.2, dq[1]), 1, 0.7);
          if (hits === 16) {
            api?.toast?.('Sixteen in a row. The row at the back wakes up and claps.', 3);
            clap();
            if (!api?.flag?.('dhsDrum')) {
              api?.flag?.('dhsDrum', 1);
              api?.fx?.({ sanity: 6 });
            }
          }
        },
      },
    });
    const gq = at(6.8, 10.2),
      fr = new Build()
        .bar('#5b2a1e', [-0.62, 0, 0], [-0.62, 1.75, 0], 0.035, 12)
        .bar('#5b2a1e', [0.62, 0, 0], [0.62, 1.75, 0], 0.035, 12)
        .bar('#5b2a1e', [-0.7, 1.75, 0], [0.7, 1.75, 0], 0.04, 12)
        .box('#5b2a1e', -0.62, 0, 0, 0.08, 0.06, 0.6)
        .box('#5b2a1e', 0.62, 0, 0, 0.08, 0.06, 0.6);
    K.set(fr.mesh(K.mats.shiny), gq[0], 0.955, gq[1], HF, g);
    const gong = new Build()
      .lathe(
        '#c9a04a',
        [
          [0, 0.034],
          [0.44, -0.006],
          [0.455, -0.05],
          [0.47, -0.05],
          [0.46, 0.0],
          [0.4, 0.012],
          [0.13, 0.03],
          [0.1, 0.05],
          [0, 0.05],
        ],
        0,
        0,
        0,
        { seg: 56, rx: PI / 2 },
      )
      .mesh(K.mats.metal);
    const hang = new T.Group();
    K.set(hang, gq[0], 0.955 + 1.7, gq[1], HF, g);
    gong.position.y = -0.7;
    hang.add(gong);
    hang.userData.live = true;
    let sw = 0,
      sv = 0;
    ctx.button({
      mesh: gong,
      axis: '-z',
      travel: 0.01,
      name: 'Gong',
      on: {
        press: () => {
          sv += 2.4;
          const p = K.at(gq[0], 2, gq[1]);
          ctx.hands?.sound?.('metal', p, 1, 0.16);
          ctx.hands?.sound?.('metal', p, 1, 0.11);
          ctx.hands?.sound?.('metal', p, 0.8, 0.24);
        },
      },
    });
    K.wall([gq[0] - E[0] * 0.66, gq[1] - E[1] * 0.66], [gq[0] + E[0] * 0.66, gq[1] + E[1] * 0.66], 0.2, 0.9, 2.7, false);
    const spots = [
      [-5, '#ffd9a0'],
      [0, '#fff3df'],
      [5, '#a9d4ff'],
    ].map(([a, c]) => {
      const q = at(a, 8),
        o = ctx.lamps.length;
      K.lamp(q[0], 7.6, q[1], 60, 15, c, 1);
      const L = ctx.lamps[o],
        cone = new T.Mesh(
          new T.ConeGeometry(1.7, 7, 32, 1, true).translate(0, -3.5, 0),
          new T.MeshBasicMaterial({
            color: c,
            transparent: true,
            opacity: 0.045,
            depthWrite: false,
            side: T.DoubleSide,
            blending: T.AdditiveBlending,
          }),
        );
      K.set(cone, q[0], 8.2, q[1], 0, g);
      s.cyl('#1c1f21', q[0], 8, q[1], 0.16, 0.4, 0.12, 20);
      return { L, cone, p: L.power };
    });
    {
      const c = at(9.6, 8.6),
        pan = new Build()
          .rbox('#23292c', 0, 0.86, 0, 0.62, 0.1, 0.42, 0.02)
          .box('#3a4347', 0, 0, 0, 0.5, 0.86, 0.3)
          .box('#0f1213', 0, 0.955, 0, 0.5, 0.01, 0.3);
      K.set(pan.mesh(K.mats.shiny), c[0], 0.955, c[1], HF, g);
      K.disc(c[0], c[1], 0.3, 0.9, 1.9);
      spots.forEach((S, i) => {
        const k = new Build().rbox(['#e2963a', '#f0ece0', '#5a9fd6'][i], 0, 0, 0, 0.05, 0.035, 0.03, 0.006).mesh(K.mats.shiny, false),
          h = new T.Group();
        K.set(h, c[0], 0.955 + 0.97, c[1], HF, g);
        k.position.set(-0.16 + i * 0.16, 0, -0.1);
        h.add(k);
        ctx.slider({
          mesh: k,
          axis: 'z',
          min: 0,
          max: 0.2,
          value: 0.14,
          name: ['Warm light', 'White light', 'Blue light'][i],
          on: {
            change: (v) => {
              const q = typeof v === 'number' ? v / 0.2 : 0.7;
              S.L.power = S.p * q * 1.4;
              S.cone.material.opacity = 0.064 * q;
            },
          },
        });
      });
    }
    const clap = (K.clap = () => {
      const q = at(0, 22),
        p = K.at(q[0], 1.5, q[1]);
      for (let i = 0; i < 46; i++)
        setTimeout(
          () =>
            ctx.hands?.sound?.(
              'clack',
              [p[0] + Math.random() * 12 - 6, 1.4, p[2] + Math.random() * 8 - 4],
              0.3 + Math.random() * 0.35,
              0.8 + Math.random() * 0.5,
            ),
          i * 46 + Math.random() * 60,
        );
    });
    let show = 0,
      done = -1;
    ctx.update((dt, t, p) => {
      if (!g.visible) return;
      sv += -sw * 26 * dt;
      sv *= 1 - dt * 0.7;
      sw += sv * dt;
      hang.rotation.x = sw * 0.35;
      kick = Math.max(0, kick - dt * 6);
      dm.scale.set(1 + kick * 0.02, 1 - kick * 0.02, 1 + kick * 0.02);
      const l = globalThis.__leme,
        on = p.y > 0.8 && p.y < 1.2 && l?.leme?.pose === 'dance';
      show = on ? show + dt : 0;
      if (show > 6) {
        show = -14;
        clap();
        const d = l.S.week * 10 + l.S.day;
        l.api.toast(
          pick([
            'The hall claps. Someone shouts encore.',
            'Standing ovation, from eleven people.',
            'Best thing on this stage since the string ensemble.',
          ]),
          3,
        );
        if (done !== d) {
          done = d;
          l.api.fx({ sanity: 7 });
        }
      }
    });
    for (const [a, t] of [
      [-9, 20],
      [0, 22],
      [9, 20],
      [0, 30],
    ]) {
      const q = at(a, t);
      K.lamp(q[0], 6, q[1], 20, 13, '#ffd9a6', 0.9);
    }
    // door leaves stand open, foyer light
    {
      const { c, out, d } = K.door;
      for (const e of [-1, 1])
        m.box(
          '#c9cfd1',
          c[0] + d[0] * e * 1.35 + out[0] * 0.7,
          0.36,
          c[1] + d[1] * e * 1.35 + out[1] * 0.7,
          0.06,
          2.35,
          0.95,
          Math.atan2(out[0], out[1]),
          0,
          0,
          0,
        );
      const o = (k) => [c[0] + out[0] * k, c[1] + out[1] * k];
      const S = new Build().surface('concrete');
      for (let i = 0; i < 2; i++) {
        const q = [];
        for (let j = 0; j <= 16; j++) {
          const a = Math.atan2(out[1], out[0]) - PI / 2 + (j / 16) * PI,
            r = 4.2 - i * 0.7;
          q.push([c[0] + Math.cos(a) * r * 1.4 * Math.abs(d[0]) + Math.cos(a) * r * Math.abs(out[0]), c[1] + Math.sin(a) * r]);
        }
        void q;
      }
      const w = o(1.6);
      S.box('#b9b4a9', w[0], 0, w[1], 7, 0.17, 2.6, Math.atan2(-d[1], d[0]));
      put(S);
      K.solid;
      const p0 = o(3),
        p1 = o(2.8),
        p2 = o(0.2);
      K.floor(
        [
          [w[0] - d[0] * 3.5 - out[0] * 1.3, w[1] - d[1] * 3.5 - out[1] * 1.3],
          [w[0] + d[0] * 3.5 - out[0] * 1.3, w[1] + d[1] * 3.5 - out[1] * 1.3],
          [w[0] + d[0] * 3.5 + out[0] * 1.3, w[1] + d[1] * 3.5 + out[1] * 1.3],
          [w[0] - d[0] * 3.5 + out[0] * 1.3, w[1] - d[1] * 3.5 + out[1] * 1.3],
        ],
        0.17,
      );
      void p0;
      void p1;
      void p2;
      const q = o(-3);
      K.lamp(q[0], 4.5, q[1], 26, 12, '#ffe2b4', 0.8);
      K.lamp(...((z) => [z[0], 3.6, z[1]])(o(1.4)), 18, 10, '#ffe2b4', 0);
    }
    put(b, K.mats.wall, g);
    put(s, K.mats.shiny, g);
    put(m, K.mats.metal, g);
    put(glow, K.mats.glow, g, false);
    void painted;
    void A;
    void V;
  }
}
