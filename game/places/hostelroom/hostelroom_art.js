// Everything flat with a picture on it in the hostel: one canvas of 1024, one texture. Used by hostelroom.js only.
import { canvas } from '../../engine/kit.js';
const F = (s, w = 700) => `${w} ${s}px Archivo, Arial, sans-serif`,
  H = (s) => `italic 600 ${s}px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive`;
const fill = (g, c, x, y, w, h) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const text = (g, t, x, y, font, c = '#23272a', al = 'left') => {
  g.font = font;
  g.fillStyle = c;
  g.textAlign = al;
  g.textBaseline = 'alphabetic';
  g.fillText(t, x, y);
};
const line = (g, c, w, ...p) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
let sd = 5;
const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const tag = (no, a, b, c) => [
  120,
  74,
  (g, w, h) => {
    fill(g, '#f7f4ea', 0, 0, w, h);
    fill(g, c, 0, 0, w, 20);
    text(g, no, 8, 16, F(15, 800), '#fff');
    for (const [t, y] of [
      [a, 42],
      [b, 64],
    ]) {
      let z = 17;
      do g.font = H(z--);
      while (g.measureText(t).width > w - 14);
      text(g, t, 8, y, H(z + 1));
    }
  },
];
const wb = (f) => [
  128,
  88,
  (g, w, h) => {
    fill(g, '#fdfdfb', 0, 0, w, h);
    g.strokeStyle = '#9da3a6';
    g.lineWidth = 5;
    g.strokeRect(0, 0, w, h);
    f(g, w, h);
  },
];
const paper = (w, h, f, bg = '#f5f2e8') => [
  w,
  h,
  (g) => {
    fill(g, bg, 0, 0, w, h);
    f(g, w, h);
  },
];
const plate = (w, h, t, bg = '#33393d', fg = '#fff', s = 0.55) => [
  w,
  h,
  (g) => {
    fill(g, bg, 0, 0, w, h);
    text(g, t, w / 2, h * 0.5 + h * s * 0.36, F(h * s, 800), fg, 'center');
  },
];
const vend = (bg, name, cs) => [
  150,
  270,
  (g, w, h) => {
    fill(g, bg, 0, 0, w, h);
    text(g, name, 10, 28, F(20, 800), '#fff');
    fill(g, '#11181b', 8, 38, 104, 180);
    for (let i = 0; i < 5; i++) {
      fill(g, '#dfe9ea', 10, 68 + i * 35, 100, 3);
      for (let k = 0; k < 6; k++) {
        fill(g, cs[(i * 2 + k) % cs.length], 13 + k * 16, 45 + i * 35, 12, 23);
        fill(g, '#ffffffaa', 14 + k * 16, 52 + i * 35, 10, 5);
      }
    }
    fill(g, '#dfe4e4', 118, 60, 25, 40);
    fill(g, '#15363b', 120, 64, 21, 11);
    text(g, '$', 125, 94, F(13, 800));
    for (let i = 0; i < 9; i++) fill(g, '#eef', 119 + (i % 3) * 8, 110 + Math.floor(i / 3) * 9, 6, 7);
    fill(g, '#fff', 116, 150, 30, 26);
    text(g, 'EXACT', 118, 161, F(8, 800), '#c33');
    text(g, 'CHANGE', 118, 171, F(7, 800), '#c33');
    fill(g, '#0a0d0e', 12, 228, 96, 30);
  },
];
const ITEMS = {
  white: [16, 16, (g) => fill(g, '#fff', 0, 0, 16, 16)],
  tagYou: tag('07-14', 'Leme (ASD)', 'Darren (CS)', '#c9582a'),
  tagA: tag('07-13', 'Hui Min', 'Sofia, bakes', '#3b7a78'),
  tagB: tag('07-15', 'Kumar, Zhi Hao', 'pls knock', '#5b6470'),
  tagC: tag('07-17', 'Farah + Yen', '(asleep)', '#7a9a2f'),
  wbYou: wb((g) => {
    text(g, 'crit in', 10, 26, H(18), '#26459a');
    text(g, 'NOT TODAY', 12, 52, F(19, 800), '#c33b2b');
    text(g, 'who took my glue', 8, 76, H(13));
  }),
  wbB: wb((g) => {
    text(g, 'GYM 7am', 12, 32, H(20), '#23803f');
    text(g, '(cancelled)', 14, 56, H(17), '#c33b2b');
    text(g, '|||| ||', 14, 78, F(14));
  }),
  wbC: wb((g) => {
    text(g, 'shhh', 34, 40, H(28), '#7a3b9a');
    g.strokeStyle = '#222';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(98, 60, 14, 0, 7);
    g.stroke();
    line(g, '#222', 2, [90, 57], [96, 57]);
    line(g, '#222', 2, [101, 57], [107, 57]);
  }),
  notice: [
    300,
    190,
    (g, w, h) => {
      fill(g, '#b98a57', 0, 0, w, h);
      for (let i = 0; i < 500; i++) fill(g, r() < 0.5 ? '#a97a49' : '#c89a66', r() * w, r() * h, 2, 2);
      const n = (x, y, a, b, c, t, s, k = '#23272a', rot = 0) => {
        g.save();
        g.translate(x, y);
        g.rotate(rot);
        fill(g, c, 0, 0, a, b);
        t.forEach((q, i) => text(g, q, 7, 7 + s * (i + 1) * 1.15, i ? F(s * 0.72, 600) : F(s, 800), k));
        fill(g, '#d43', a / 2 - 3, 2, 6, 6);
        g.restore();
      };
      n(10, 10, 84, 80, '#fff', ['FIRE DRILL', 'Wed 10 am', 'yes, really'], 13);
      n(104, 14, 92, 56, '#f6d04d', ['DSBJ!!!', 'curry puffs L7', 'pantry, 9 pm'], 15, '#23272a', -0.03);
      n(206, 8, 84, 104, '#2f4d6e', ['MOVIE', 'NIGHT', 'Block 57', 'lounge, Fri', 'bring pillow'], 15, '#fff', 0.02);
      n(12, 100, 78, 76, '#e9f0d9', ['QUIET', 'HOURS', '11 pm - 7 am'], 14, '#23272a', 0.03);
      n(100, 82, 98, 46, '#fff', ['LOST: left sock', 'grey, brave'], 11);
      n(104, 134, 90, 48, '#f2b7a4', ['Selling mini', 'fridge, $40', '(hums)'], 12);
      n(208, 120, 80, 60, '#fff', ['Aircon top-up', 'at the kiosk'], 10);
    },
  ],
  plan: paper(150, 200, (g, w, h) => {
    g.lineJoin = 'miter';
    for (let i = 0; i < 15; i++) {
      const x = 15 + r() * 100,
        y = 20 + r() * 115;
      fill(g, '#1c1c1e', x, y, 8 + r() * 24, 6 + r() * 26);
    }
    line(g, '#c9582a', 3, [10, 150], [60, 90], [140, 70]);
    text(g, 'FIGURE GROUND', 10, 176, F(11, 800));
    text(g, 'scale: vibes', 10, 189, F(9, 500));
  }),
  section: paper(220, 130, (g, w) => {
    fill(g, '#222', 0, 96, w, 6);
    for (let i = 0; i < 4; i++) {
      g.strokeStyle = '#222';
      g.lineWidth = 3;
      g.strokeRect(40 + i * 8, 76 - i * 19, 110 - i * 14, 19);
    }
    for (const x of [20, 176, 200]) {
      line(g, '#567d3d', 2, [x, 96], [x, 70]);
      g.fillStyle = '#8fb36a88';
      g.beginPath();
      g.arc(x, 62, 13, 0, 7);
      g.fill();
    }
    line(g, '#d2622f', 1.5, [150, 14], [110, 50], [128, 90]);
    text(g, 'SECTION A-A, v14_final_FINAL', 10, 120, F(11, 700));
  }),
  trace: paper(
    150,
    110,
    (g) => {
      g.globalAlpha = 0.85;
      for (let k = 0; k < 5; k++) {
        const p = [];
        for (let i = 0; i < 9; i++) p.push([12 + i * 16, 45 + Math.sin(i * 0.8 + k * 0.35) * 24 + k * 6]);
        line(g, k === 2 ? '#c33b2b' : '#2a2c30', k === 2 ? 3 : 1.4, ...p);
      }
      text(g, 'more public??', 50, 102, H(14), '#c33b2b');
    },
    '#ece5c8',
  ),
  axo: paper(
    150,
    200,
    (g) => {
      const cube = (x, y, s, c) => {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + s, y - s * 0.5);
        g.lineTo(x + s, y + s * 0.5);
        g.lineTo(x, y + s);
        g.fill();
        g.fillStyle = '#fff8';
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + s, y - s * 0.5);
        g.lineTo(x, y - s);
        g.lineTo(x - s, y - s * 0.5);
        g.fill();
        g.fillStyle = '#0004';
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - s, y - s * 0.5);
        g.lineTo(x - s, y + s * 0.5);
        g.lineTo(x, y + s);
        g.fill();
      };
      cube(75, 125, 34, '#e08a3c');
      cube(94, 88, 26, '#d2622f');
      cube(60, 82, 22, '#efb04e');
      cube(80, 50, 17, '#c9582a');
      text(g, 'VOID IS THE PROGRAMME', 12, 186, F(10, 800), '#fff');
    },
    '#37424a',
  ),
  gig: paper(
    130,
    180,
    (g) => {
      g.fillStyle = '#f2c14b';
      g.beginPath();
      g.arc(65, 76, 44, 0, 7);
      g.fill();
      fill(g, '#1b2540', 60, 20, 9, 100);
      text(g, 'NULL POINTERS', 65, 146, F(15, 800), '#fff', 'center');
      text(g, 'live at the amphitheatre', 65, 163, F(9, 600), '#f2c14b', 'center');
    },
    '#1b2540',
  ),
  exitplan: [
    150,
    112,
    (g, w, h) => {
      fill(g, '#fdfdfb', 0, 0, w, h);
      fill(g, '#1f7a45', 0, 0, w, 20);
      text(g, 'FIRE ESCAPE PLAN', 8, 14, F(11, 800), '#fff');
      g.strokeStyle = '#333';
      g.lineWidth = 1.5;
      g.strokeRect(10, 32, 130, 52);
      for (let i = 1; i < 6; i++) {
        line(g, '#333', 1.2, [10 + i * 22, 32], [10 + i * 22, 50]);
        line(g, '#333', 1.2, [10 + i * 22, 64], [10 + i * 22, 84]);
      }
      line(g, '#1f9a55', 4, [46, 57], [128, 57]);
      g.fillStyle = '#1f9a55';
      g.beginPath();
      g.moveTo(126, 50);
      g.lineTo(138, 57);
      g.lineTo(126, 64);
      g.fill();
      g.fillStyle = '#d43';
      g.beginPath();
      g.arc(42, 57, 4, 0, 7);
      g.fill();
      text(g, 'You are here. Stairs B, not the lift.', 10, 100, F(7.5, 600));
    },
  ],
  quiet: paper(
    110,
    150,
    (g) => {
      text(g, 'QUIET', 10, 34, F(26, 800), '#26459a');
      text(g, 'HOURS', 10, 60, F(26, 800), '#26459a');
      text(g, '11 pm to 7 am', 10, 82, F(12, 700));
      text(g, 'Crying is allowed,', 10, 106, F(10, 600));
      text(g, 'softly.', 10, 119, F(10, 600));
      text(g, 'Your house guardian', 10, 138, F(8, 600), '#777');
    },
    '#e6edf0',
  ),
  supper: paper(
    120,
    148,
    (g) => {
      text(g, 'SUPPER', 8, 30, F(24, 800), '#c33b2b');
      text(g, 'JIO', 8, 56, F(28, 800), '#c33b2b');
      text(g, 'Prata, 11.30 pm', 8, 80, H(13));
      text(g, 'Lift lobby, level 1', 8, 98, H(12));
      text(g, 'Hui Min  +1', 8, 118, H(12), '#26459a');
      text(g, 'Kumar  +1 (hungry)', 8, 134, H(11), '#23803f');
    },
    '#fbe9a8',
  ),
  cat: paper(110, 110, (g) => {
    g.fillStyle = '#e8a04a';
    g.beginPath();
    g.ellipse(55, 60, 26, 22, 0, 0, 7);
    g.fill();
    for (const x of [36, 74]) {
      g.beginPath();
      g.moveTo(x - 8, 48);
      g.lineTo(x, 26);
      g.lineTo(x + 9, 46);
      g.fill();
    }
    g.fillStyle = '#222';
    for (const x of [46, 64]) {
      g.beginPath();
      g.arc(x, 57, 3, 0, 7);
      g.fill();
    }
    line(g, '#222', 1.5, [50, 68], [55, 71], [60, 68]);
    text(g, 'NOT LOST.', 55, 96, F(12, 800), '#222', 'center');
    text(g, 'He just visits.', 55, 107, F(8, 600), '#222', 'center');
    text(g, 'ORANGE CAT', 55, 17, F(12, 800), '#c9582a', 'center');
  }),
  aircon: paper(130, 112, (g) => {
    text(g, 'AIRCON SERVICING', 8, 22, F(12, 800), '#26459a');
    text(g, 'Level 7: Thursday, 10 am', 8, 42, F(9.5, 700));
    text(g, 'Please clear the space', 8, 60, F(9.5, 600));
    text(g, 'under the unit. Models,', 8, 73, F(9.5, 600));
    text(g, 'people, everything.', 8, 86, F(9.5, 600));
    text(g, 'thank you!!', 60, 105, H(12), '#c33b2b');
  }),
  photos: [
    186,
    126,
    (g, w, h) => {
      fill(g, '#efeee7', 0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        const x = 8 + (i % 4) * 44,
          y = 8 + (i >> 2) * 58;
        g.save();
        g.translate(x + 19, y + 24);
        g.rotate((((i * 5) % 7) - 3) * 0.03);
        fill(g, '#fff', -19, -24, 38, 48);
        fill(g, ['#7fb0c9', '#e6b04a', '#3a4a3c', '#d98a6a', '#22303f', '#9db88a', '#e8d3b0', '#5b4a6e'][i], -16, -21, 32, 32);
        for (let k = 0; k < 3; k++) {
          g.fillStyle = ['#e8bd98', '#c98f68', '#8a5a3c'][(k + i) % 3];
          g.beginPath();
          g.arc(-9 + k * 9, -2 + (k % 2) * 3, 4.2, 0, 7);
          g.fill();
          fill(g, ['#1b1c1e', '#e8e3d6', '#c33b2b'][(k * 2 + i) % 3], -14 + k * 9, 3 + (k % 2) * 3, 10, 8);
        }
        g.restore();
      }
    },
  ],
  socks: paper(120, 52, (g) => {
    text(g, 'LOST SOCKS', 60, 22, F(15, 800), '#26459a', 'center');
    text(g, 'singles only, no swapping', 60, 40, F(8.5, 600), '#222', 'center');
  }),
  code: [
    150,
    92,
    (g, w, h) => {
      fill(g, '#12171f', 0, 0, w, h);
      const C = ['#7fd1b9', '#e7a26a', '#86a8e7', '#c6ccd3'];
      for (let i = 0; i < 12; i++) {
        let x = 8 + [0, 8, 16, 16, 8, 0][i % 6];
        for (let k = 0; k < 3 + r() * 3; k++) {
          const q = 8 + r() * 24;
          fill(g, C[Math.floor(r() * 4)], x, 6 + i * 7, q, 3);
          x += q + 5;
        }
      }
    },
  ],
  cad: [
    150,
    92,
    (g, w, h) => {
      fill(g, '#dfe3e4', 0, 0, w, h);
      fill(g, '#4a5257', 0, 0, w, 9);
      fill(g, '#c2c8ca', 0, 9, 14, h);
      for (let i = 0; i < 6; i++) {
        g.strokeStyle = i % 2 ? '#222' : '#c33b2b';
        g.lineWidth = 1;
        g.strokeRect(36 + i * 5, 22 + i * 7, 86 - i * 9, 46 - i * 5);
      }
      text(g, 'Not responding', 54, 7, F(7, 700), '#fff');
    },
  ],
  tv0: [
    192,
    108,
    (g, w, h) => {
      fill(g, '#256b38', 0, 0, w, h);
      for (let i = 0; i < 6; i++) fill(g, '#2c7a41', i * 34, 0, 17, h);
      g.strokeStyle = '#fff';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(96, 58, 20, 0, 7);
      g.stroke();
      line(g, '#fff', 2, [96, 0], [96, h]);
      for (let i = 0; i < 12; i++) fill(g, i % 2 ? '#e33' : '#fff', 15 + r() * 160, 22 + r() * 70, 5, 9);
      fill(g, '#111c', 6, 5, 66, 13);
      text(g, 'RED 0 : 0 WHT', 9, 15, F(9, 800), '#fff');
    },
  ],
  tv1: [
    192,
    108,
    (g, w, h) => {
      fill(g, '#3a1f2c', 0, 0, w, h);
      fill(g, '#7a4a3c', 0, 70, w, 40);
      for (const [x, c] of [
        [62, '#d9b06a'],
        [126, '#6a8ad9'],
      ]) {
        fill(g, c, x - 20, 56, 40, 52);
        g.fillStyle = '#e8bd98';
        g.beginPath();
        g.arc(x, 42, 16, 0, 7);
        g.fill();
        fill(g, '#1b1819', x - 16, 24, 32, 12);
      }
      text(g, '"You are my long lost sister."', 96, 101, F(11, 700), '#fff', 'center');
    },
  ],
  tv2: [
    192,
    108,
    (g, w, h) => {
      fill(g, '#e8efe9', 0, 0, w, h);
      fill(g, '#c9582a', 0, 86, w, 22);
      text(g, 'RAIN AGAIN', 10, 34, F(24, 800), '#22485e');
      text(g, '32 to 34 degrees, feels like 41', 10, 54, F(11, 600));
      text(g, 'Changi: planes', 10, 72, F(11, 600));
      text(g, 'thundery showers in the afternoon', 8, 101, F(11, 700), '#fff');
    },
  ],
  vendA: vend('#2a5d7c', 'COLD DRINKS', ['#d8432f', '#e7b13c', '#59a14f', '#eee', '#3c6fb0', '#8b5fb0']),
  vendB: vend('#a8482a', 'SNACKS 24H', ['#f0c330', '#c33b2b', '#5da356', '#e98a35', '#7a4a2d', '#f3e6c8']),
  wash: paper(130, 170, (g) => {
    text(g, 'WHOSE CLOTHES', 8, 26, F(14, 800), '#c33b2b');
    text(g, 'since 9 am???', 8, 46, H(16));
    line(g, '#999', 1, [8, 54], [120, 54]);
    text(g, 'Not mine. - L4', 8, 74, H(13), '#26459a');
    text(g, 'Nice shorts tho', 8, 94, H(13), '#23803f');
    text(g, 'pls I need', 8, 116, H(13));
    text(g, 'this machine', 8, 132, H(13));
    text(g, 'it is WEDNESDAY', 8, 156, H(12), '#c33b2b');
  }),
  fish: paper(
    130,
    56,
    (g) => {
      text(g, 'NO FISH IN THE', 8, 22, F(14, 800));
      text(g, 'MICROWAVE. Ever.', 8, 42, F(14, 800), '#c33b2b');
    },
    '#f6e7a0',
  ),
  mugs: paper(
    120,
    60,
    (g) => {
      text(g, 'Your mother does', 7, 22, H(13));
      text(g, 'not live here.', 7, 38, H(13));
      text(g, 'Wash your pan.', 7, 54, H(13), '#c33b2b');
    },
    '#f3c6d3',
  ),
  chilli: paper(110, 52, (g) => {
    text(g, 'CHILLI PADI', 7, 20, F(14, 800), '#c33b2b');
    text(g, 'thesis plant. NO PICK', 7, 40, F(8.5, 700));
  }),
  rules: paper(
    110,
    130,
    (g) => {
      text(g, 'VIEWING DECK', 8, 20, F(12, 800));
      ['No BBQ', 'No drones', 'No sleeping (ok,', 'short sleeping)', 'Close 11.59 pm', 'Water the plants'].forEach((t, i) =>
        text(g, t, 8, 40 + i * 16, F(10.5, 600)),
      );
    },
    '#dfe6e2',
  ),
  laundry: plate(200, 46, 'LAUNDRY', '#c9582a'),
  pantry: plate(150, 40, 'PANTRY 7', '#33393d'),
  shower: plate(120, 40, 'SHOWERS', '#33393d'),
  stairs: plate(120, 40, 'STAIRS B', '#1f7a45'),
  n59: plate(150, 100, '59', '#c9582a', '#fff', 0.85),
  n57: plate(230, 46, '57  LOUNGE', '#33393d'),
  l1: plate(56, 56, '1', '#c9582a', '#fff', 0.8),
  l7: plate(56, 56, '7', '#c9582a', '#fff', 0.8),
  l12: plate(56, 56, '12', '#c9582a', '#fff', 0.8),
  going: plate(70, 34, '7  ^', '#0c0f10', '#ff8a3c', 0.7),
  games: [
    150,
    74,
    (g, w, h) => {
      fill(g, '#efe9da', 0, 0, w, h);
      let y = 0;
      for (const [t, c, k] of [
        ['PROPERTY TYCOON, SG', '#b8332a', 15],
        ['SHEEP FOR WOOD', '#d98a2b', 13],
        ['WORD TILES', '#2f6b4f', 14],
        ['BLOCK TOWER', '#6b4a8c', 13],
        ['GO FISH (3 cards lost)', '#2f5b8c', 19],
      ]) {
        fill(g, c, 0, y, w, k - 1);
        text(g, t, 6, y + k - 4, F(9, 800), '#fff');
        y += k;
      }
    },
  ],
};
export function art() {
  const at = {},
    L = Object.entries(ITEMS).sort((a, b) => b[1][1] - a[1][1]);
  let x = 3,
    y = 3,
    row = 0;
  for (const [k, [w, h]] of L) {
    if (x + w + 3 > 1024) {
      x = 3;
      y += row + 5;
      row = 0;
    }
    at[k] = [x, y, w, h];
    x += w + 5;
    row = Math.max(row, h);
  }
  if (y + row > 1024) console.error('hostel art too tall', y + row);
  const map = canvas(1024, 1024, (g) => {
    for (const [k, [w, h, f]] of L) {
      g.save();
      g.translate(at[k][0], at[k][1]);
      g.beginPath();
      g.rect(0, 0, w, h);
      g.clip();
      f(g, w, h);
      g.restore();
    }
  });
  return {
    map,
    uv: (k) => {
      const [a, b, w, h] = at[k];
      return [a / 1024, 1 - (b + h) / 1024, (a + w) / 1024, 1 - b / 1024];
    },
  };
}
/** The whiteboard on Hui Min's door, on its own small canvas because you write on it. */
export function board() {
  const map = canvas(256, 176, () => 0),
    g = map.image.getContext('2d');
  const write = (a) => {
    fill(g, '#fdfdfb', 0, 0, 256, 176);
    g.strokeStyle = '#9da3a6';
    g.lineWidth = 10;
    g.strokeRect(0, 0, 256, 176);
    text(g, 'cookies? knock', 20, 40, H(26), '#3b7a78');
    if (a) a.split('|').forEach((t, i) => text(g, t, 20, 90 + i * 36, H(29), i % 2 ? '#26459a' : '#c33b2b'));
    map.needsUpdate = true;
  };
  write('');
  return { map, write };
}
