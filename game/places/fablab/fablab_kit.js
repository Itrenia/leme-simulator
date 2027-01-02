// Tools of the Fab Lab: local frame, sign atlas, machines. Used by fablab.js only.
import * as T from '../../engine/three.module.min.js';
import { Build, painted, canvas, slab, LOW } from '../../engine/kit.js';
import { mach } from './fablab_mach.js';
export { chairGeo, printerGeo } from './fablab_mach.js';
import { indoor } from '../../engine/indoor.js';
const V = (x, y, z) => new T.Vector3(x, y, z),
  PI = Math.PI;
export const COL = {
  wall: '#dedcd3',
  dark: '#1f2224',
  floor: '#6f746e',
  purple: '#51489a',
  purpleD: '#3f3880',
  blue: '#2f6db4',
  blueD: '#2b4a94',
  steel: '#a9afb2',
  steelD: '#6d7376',
  black: '#202224',
  ply: '#c9a26b',
  mdf: '#a9835a',
  cream: '#d8cfa4',
  yellow: '#f2cf1d',
  red: '#c2352b',
  white: '#f0f0ec',
};

// ---- one picture with every sign, notice and screen
export function atlas() {
  const cells = {},
    N = 1024,
    NH = 1408;
  let cx = 0,
    cy = 0,
    rowH = 0;
  const jobs = [];
  const cell = (id, w, h, draw) => {
    if (cx + w > N) {
      cx = 0;
      cy += rowH + 2;
      rowH = 0;
    }
    cells[id] = [(cx + 0.8) / N, 1 - (cy + h - 0.8) / NH, (cx + w - 0.8) / N, 1 - (cy + 0.8) / NH];
    jobs.push([cx, cy, w, h, draw]);
    cx += w + 2;
    rowH = Math.max(rowH, h);
  };
  const F = (g, s, w = 800) => (g.font = `${w} ${s}px Archivo, Arial, sans-serif`),
    mid = (g) => {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
    };
  const txt = (g, t, x, y, max, s, w) => {
    do {
      F(g, s, w);
      s *= 0.95;
    } while (g.measureText(t).width > max);
    g.fillText(t, x, y);
  };
  const label = (id, w, h, t, bg, fg, sub) =>
    cell(id, w, h, (g) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = fg;
      mid(g);
      txt(g, t, w / 2, h * (sub ? 0.38 : 0.54), w * 0.92, h * (sub ? 0.46 : 0.66));
      if (sub) txt(g, sub, w / 2, h * 0.78, w * 0.92, h * 0.24, 600);
    });
  const lines = (g, x, y, w, n, dy, c = '#8b8f92') => {
    g.fillStyle = c;
    for (let i = 0; i < n; i++) g.fillRect(x, y + i * dy, w * (0.55 + ((i * 37) % 45) / 100), Math.max(1.5, dy * 0.32));
  };
  // tape along the walkways
  cell('tape', 512, 32, (g) => {
    g.fillStyle = '#f4d21c';
    g.fillRect(0, 0, 512, 32);
    g.fillStyle = '#17181a';
    mid(g);
    for (const o of [0, 256]) {
      F(g, 19);
      g.fillText('WEAR SAFETY GLASSES', o + 110, 17);
      g.lineWidth = 2.5;
      g.strokeStyle = '#17181a';
      g.beginPath();
      g.ellipse(o + 234, 16, 15, 8, 0, 0, 7);
      g.stroke();
      g.fillRect(o + 232, 9, 4, 14);
    }
  });
  label('exit', 96, 40, 'EXIT', '#1f8fb8', '#f4ffff');
  const pic = (id, bg, shape, t, draw) =>
    cell(id, 92, 118, (g) => {
      g.fillStyle = '#fbfbf8';
      g.fillRect(0, 0, 92, 118);
      g.fillStyle = bg;
      if (shape === 'o') {
        g.beginPath();
        g.arc(46, 44, 38, 0, 7);
        g.fill();
      } else if (shape === 'tri') {
        g.beginPath();
        g.moveTo(46, 5);
        g.lineTo(88, 80);
        g.lineTo(4, 80);
        g.closePath();
        g.fill();
        g.lineWidth = 5;
        g.strokeStyle = '#1a1a1a';
        g.stroke();
      } else if (shape === 'no') {
        g.lineWidth = 9;
        g.strokeStyle = bg;
        g.beginPath();
        g.arc(46, 44, 33, 0, 7);
        g.stroke();
      } else g.fillRect(4, 4, 84, 82);
      g.fillStyle = shape === 'tri' || shape === 'no' ? '#1a1a1a' : '#fff';
      g.strokeStyle = g.fillStyle;
      draw(g);
      if (shape === 'no') {
        g.lineWidth = 8;
        g.strokeStyle = bg;
        g.beginPath();
        g.moveTo(23, 21);
        g.lineTo(69, 67);
        g.stroke();
      }
      g.fillStyle = bg === '#f4d21c' ? '#f4d21c' : bg;
      g.fillRect(4, 90, 84, 24);
      g.fillStyle = bg === '#f4d21c' ? '#111' : '#fff';
      mid(g);
      txt(g, t, 46, 103, 78, 13);
    });
  const head = (g) => {
    g.beginPath();
    g.arc(46, 42, 19, 0, 7);
    g.fill();
    g.fillRect(32, 58, 28, 14);
  };
  pic('eye', '#1d55a8', 'o', 'WEAR GOGGLES', (g) => {
    head(g);
    g.fillStyle = '#1d55a8';
    g.fillRect(28, 35, 36, 11);
    g.fillStyle = '#fff';
    g.fillRect(31, 38, 12, 5);
    g.fillRect(49, 38, 12, 5);
  });
  pic('ear', '#1d55a8', 'o', 'EAR PROTECTION', (g) => {
    head(g);
    g.fillStyle = '#1d55a8';
    g.fillRect(23, 34, 9, 18);
    g.fillRect(60, 34, 9, 18);
    g.lineWidth = 4;
    g.strokeStyle = '#1d55a8';
    g.beginPath();
    g.arc(46, 40, 21, PI, 0);
    g.stroke();
  });
  pic('shoe', '#1d55a8', 'o', 'COVERED SHOES', (g) => {
    g.beginPath();
    g.moveTo(24, 26);
    g.lineTo(42, 26);
    g.lineTo(46, 44);
    g.lineTo(72, 52);
    g.lineTo(72, 62);
    g.lineTo(22, 62);
    g.fill();
  });
  pic('hand', '#f4d21c', 'tri', 'MIND YOUR HANDS', (g) => {
    for (let i = 0; i < 4; i++) g.fillRect(32 + i * 7, 36 + (i % 3) * 3, 5, 24);
    g.fillRect(32, 54, 27, 15);
  });
  pic('beam', '#f4d21c', 'tri', 'LASER BEAM', (g) => {
    for (let i = 0; i < 12; i++) {
      g.save();
      g.translate(46, 56);
      g.rotate((i * PI) / 6);
      g.fillRect(0, -1.5, i ? 17 : 34, 3);
      g.restore();
    }
  });
  pic('nofood', '#c8281e', 'no', 'NO FOOD OR DRINK', (g) => {
    g.fillRect(33, 32, 20, 26);
    g.fillRect(50, 26, 3, 12);
  });
  pic('noslip', '#c8281e', 'no', 'NO SLIPPERS', (g) => {
    g.beginPath();
    g.ellipse(46, 48, 24, 10, 0, 0, 7);
    g.fill();
    g.lineWidth = 4;
    g.beginPath();
    g.arc(46, 46, 14, PI, 0);
    g.stroke();
  });
  pic('aid', '#17845a', 's', 'FIRST AID', (g) => {
    g.fillRect(38, 18, 16, 54);
    g.fillRect(19, 37, 54, 16);
  });
  pic('wash', '#17845a', 's', 'EYE WASH', (g) => {
    g.beginPath();
    g.arc(46, 34, 13, 0, 7);
    g.fill();
    for (let i = 0; i < 4; i++) g.fillRect(28 + i * 10, 54, 5, 20);
  });
  cell('codes', 200, 150, (g) => {
    g.fillStyle = '#fdfdfb';
    g.fillRect(0, 0, 200, 150);
    g.fillStyle = '#111';
    mid(g);
    txt(g, 'EQUIPMENT SAFETY COLOUR CODES', 100, 13, 186, 14);
    g.lineWidth = 1.2;
    g.strokeStyle = '#222';
    for (let i = 0; i < 8; i++) {
      g.strokeRect(8, 26 + i * 15, 96, 15);
      for (let j = 0; j < 3; j++) {
        g.fillStyle = i > 0 && (i + j) % 4 === 3 ? '#aeb2b5' : '#fdfdfb';
        g.fillRect(104 + j * 29, 26 + i * 15, 29, 15);
        g.strokeRect(104 + j * 29, 26 + i * 15, 29, 15);
        g.fillStyle = '#222';
        F(g, 11);
        if (i && (i + j) % 4 !== 3) g.fillText('✓', 118 + j * 29, 34 + i * 15);
      }
      g.fillStyle = '#444';
      g.fillRect(13, 31 + i * 15, 40 + ((i * 23) % 45), 4);
    }
    g.fillStyle = '#f4d21c';
    g.beginPath();
    g.moveTo(147, 28);
    g.lineTo(155, 40);
    g.lineTo(139, 40);
    g.fill();
    g.fillStyle = '#c8281e';
    g.beginPath();
    g.moveTo(176, 28);
    g.lineTo(184, 40);
    g.lineTo(168, 40);
    g.fill();
  });
  for (const [id, h] of [
    ['a4a', '#c8281e'],
    ['a4b', '#1d55a8'],
    ['a4c', '#222'],
  ])
    cell(id, 70, 98, (g) => {
      g.fillStyle = '#fcfcfa';
      g.fillRect(0, 0, 70, 98);
      g.fillStyle = h;
      g.fillRect(8, 8, 46, 8);
      lines(g, 8, 24, 54, 7, 7);
      g.fillStyle = id === 'a4b' ? '#b9c9da' : '#d9d4c4';
      g.fillRect(8, 74, 26, 17);
      lines(g, 38, 76, 24, 3, 6);
    });
  cell('poster', 150, 100, (g) => {
    g.fillStyle = '#eceff0';
    g.fillRect(0, 0, 150, 100);
    g.fillStyle = '#27325e';
    mid(g);
    txt(g, '3D PRINTING, STEP BY STEP', 75, 12, 140, 13);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = ['#e8b23a', '#7d8f99', '#4a5da8', '#c65a3e'][i];
      g.fillRect(8 + i * 35, 26, 28, 26);
      lines(g, 8 + i * 35, 60, 28, 5, 6);
    }
  });
  for (let i = 1; i < 9; i++) label('stn' + i, 76, 30, 'STN ' + i, '#f4f4f0', '#26282a');
  label('signin', 210, 50, 'SIGN IN HERE', '#5a4ba6', '#fff');
  label('mach', 210, 50, 'METAL BAY', '#e8e7e1', '#c2352b');
  label('wood', 280, 50, 'WOOD WORKSHOP', '#e8e7e1', '#c2352b');
  label('cnc', 210, 50, 'CNC ROUTER', '#e8e7e1', '#c2352b');
  label('jet', 250, 50, 'WATER-JET CUTTER', '#e8e7e1', '#c2352b');
  label('laser', 250, 50, 'LASER CUTTERS', '#e8e7e1', '#c2352b');
  label('p3d', 210, 50, '3D PRINTING', '#e8e7e1', '#c2352b');
  label('mk2', 380, 80, 'MAKERSPACE 2', '#5a4ba6', '#fff', 'OPEN 24 HOURS. CLEAN UP AFTER YOURSELF');
  label('mat', 210, 50, 'MATERIALS', '#e8e7e1', '#c2352b');
  label('off', 200, 60, 'OFFCUTS', '#f4d21c', '#17181a', 'FREE. TAKE, DO NOT DUMP');
  label('elec', 210, 50, 'ELECTRONICS', '#e8e7e1', '#c2352b');
  label('up', 200, 50, 'LEVEL 2: LASER, 3D PRINT', '#5a4ba6', '#fff');
  label('down', 200, 50, 'LEVEL 1: WORKSHOPS', '#5a4ba6', '#fff');
  label('hose', 130, 50, 'HOSE REEL', '#f4f4f0', '#c2352b');
  label('welcome', 190, 60, 'WELCOME', '#b3262b', '#f6e9e6');
  label('robot', 220, 46, 'ROBOT CELL. KEEP OUT', '#f4d21c', '#17181a');
  label('asm', 210, 50, 'ASSEMBLY HALL', '#e8e7e1', '#c2352b');
  cell('peg', 256, 120, (g) => {
    g.fillStyle = '#2f6db4';
    g.fillRect(0, 0, 256, 120);
    g.fillStyle = '#1f4f8a';
    for (let x = 6; x < 256; x += 9) for (let y = 6; y < 120; y += 9) g.fillRect(x, y, 2, 2);
    const c = ['#c2352b', '#2a2c2e', '#c9ced1', '#e0a52c'];
    for (let i = 0; i < 15; i++) {
      const x = 12 + i * 16;
      g.fillStyle = c[i % 4];
      g.fillRect(x, 14 + (i % 3) * 3, 6, 24);
      g.fillStyle = '#c9ced1';
      g.fillRect(x + 1.5, 38, 3, 16 + (i % 4) * 5);
    }
    g.strokeStyle = '#c9ced1';
    for (let i = 0; i < 8; i++) {
      g.lineWidth = 3.4;
      g.beginPath();
      g.arc(24 + i * 29, 92, 6 + (i % 3) * 3, 0.6, 5.7);
      g.stroke();
      g.fillStyle = '#c9ced1';
      g.fillRect(22 + i * 29, 100, 4, 14);
    }
  });
  const board = (id, f) =>
    cell(id, 300, 150, (g) => {
      g.fillStyle = '#fafaf8';
      g.fillRect(0, 0, 300, 150);
      g.lineJoin = g.lineCap = 'round';
      g.lineWidth = 2;
      f(g);
    });
  board('wb1', (g) => {
    g.strokeStyle = '#1f3f9a';
    g.strokeRect(20, 30, 70, 44);
    g.strokeRect(120, 30, 60, 44);
    g.beginPath();
    g.moveTo(90, 52);
    g.lineTo(120, 52);
    g.moveTo(180, 52);
    g.lineTo(212, 52);
    g.moveTo(212, 52);
    g.arc(232, 52, 20, PI, 3.1 * PI);
    g.stroke();
    g.fillStyle = '#1f3f9a';
    mid(g);
    F(g, 13, 600);
    g.fillText('sensor', 55, 53);
    g.fillText('brain?', 150, 53);
    g.fillText('motor', 232, 53);
    g.fillStyle = '#c2352b';
    g.textAlign = 'left';
    F(g, 15, 700);
    g.fillText('DO NOT ERASE (since week 3)', 20, 104);
    g.fillText('who took the 3 mm hex key', 20, 128);
  });
  board('wb2', (g) => {
    g.fillStyle = '#17845a';
    g.textAlign = 'left';
    F(g, 17, 700);
    g.fillText('days without smoke:', 18, 34);
    g.fillStyle = '#c2352b';
    F(g, 40);
    g.fillText('0', 200, 42);
    g.strokeStyle = '#1f3f9a';
    g.beginPath();
    g.moveTo(24, 128);
    g.lineTo(24, 66);
    g.moveTo(24, 128);
    g.lineTo(150, 128);
    g.moveTo(24, 120);
    g.bezierCurveTo(70, 118, 80, 76, 146, 74);
    g.stroke();
    g.fillStyle = '#1f3f9a';
    F(g, 13, 600);
    g.fillText('sleep vs progress', 40, 62);
    g.strokeStyle = '#26282a';
    g.beginPath();
    g.arc(230, 92, 22, 0, 7);
    g.moveTo(214, 76);
    g.lineTo(212, 58);
    g.lineTo(226, 71);
    g.moveTo(246, 76);
    g.lineTo(249, 58);
    g.lineTo(235, 71);
    g.moveTo(222, 96);
    g.lineTo(230, 101);
    g.lineTo(238, 96);
    g.stroke();
  });
  cell('cad', 128, 80, (g) => {
    g.fillStyle = '#20262c';
    g.fillRect(0, 0, 128, 80);
    g.fillStyle = '#39424b';
    g.fillRect(0, 0, 128, 8);
    g.fillRect(0, 8, 18, 72);
    g.strokeStyle = '#7fd0ff';
    for (let i = 0; i < 4; i++) g.strokeRect(34 + i * 7, 22 + i * 6, 52, 24);
    g.strokeStyle = '#ff6a4d';
    g.strokeRect(96, 16, 22, 48);
  });
  cell('code', 128, 80, (g) => {
    g.fillStyle = '#16181d';
    g.fillRect(0, 0, 128, 80);
    for (let i = 0; i < 12; i++) {
      g.fillStyle = ['#7fd08a', '#c9b06a', '#8aa8e0', '#e07f7f'][i % 4];
      g.fillRect(8 + (i % 3) * 8, 6 + i * 6, 30 + ((i * 29) % 60), 2.4);
    }
  });
  cell('scope', 100, 70, (g) => {
    g.fillStyle = '#081510';
    g.fillRect(0, 0, 100, 70);
    g.strokeStyle = '#1f4a38';
    for (let i = 1; i < 8; i++) {
      g.beginPath();
      g.moveTo(i * 12.5, 0);
      g.lineTo(i * 12.5, 70);
      g.moveTo(0, i * 10);
      g.lineTo(100, i * 10);
      g.stroke();
    }
    g.strokeStyle = '#ffe14d';
    g.lineWidth = 2;
    g.beginPath();
    for (let x = 0; x < 100; x++) g.lineTo(x, 26 + Math.sin(x * 0.25) * 12);
    g.stroke();
    g.strokeStyle = '#4de1ff';
    g.beginPath();
    for (let x = 0; x < 100; x++) g.lineTo(x, x % 25 < 12 ? 46 : 60);
    g.stroke();
  });
  cell('lcd', 64, 32, (g) => {
    g.fillStyle = '#3f63d8';
    g.fillRect(0, 0, 64, 32);
    g.fillStyle = '#dfe8ff';
    g.fillRect(6, 6, 36, 4);
    g.fillRect(6, 14, 24, 4);
    g.fillRect(6, 23, 52, 4);
  });
  cell('panel', 80, 54, (g) => {
    g.fillStyle = '#101820';
    g.fillRect(0, 0, 80, 54);
    g.strokeStyle = '#ff5b4d';
    g.strokeRect(8, 8, 40, 28);
    g.strokeRect(14, 13, 12, 16);
    g.fillStyle = '#38c172';
    g.fillRect(55, 8, 18, 8);
    g.fillStyle = '#e0b43c';
    g.fillRect(55, 20, 18, 8);
    g.fillStyle = '#c8d0d4';
    g.fillRect(8, 42, 64, 4);
  });
  cell('tablet', 110, 80, (g) => {
    g.fillStyle = '#f4f5fb';
    g.fillRect(0, 0, 110, 80);
    g.fillStyle = '#5a4ba6';
    g.fillRect(0, 0, 110, 16);
    g.fillStyle = '#fff';
    mid(g);
    txt(g, 'Fab Lab sign-in', 55, 9, 90, 11);
    lines(g, 10, 24, 80, 3, 9);
    g.fillStyle = '#38a169';
    g.fillRect(24, 56, 62, 16);
    g.fillStyle = '#fff';
    txt(g, 'I am here', 55, 65, 56, 11);
  });
  cell('shadow', 64, 64, () => 0);
  cell('spd', 110, 66, (g) => {
    g.fillStyle = '#e9ebea';
    g.fillRect(0, 0, 110, 66);
    g.fillStyle = '#c2352b';
    g.fillRect(0, 0, 110, 13);
    g.fillStyle = '#fff';
    mid(g);
    txt(g, 'SPEED', 55, 7, 90, 11);
    g.strokeStyle = '#30363a';
    g.lineWidth = 1;
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++) {
        g.strokeRect(5 + j * 25, 18 + i * 9, 25, 9);
        g.fillStyle = '#333';
        txt(g, j ? String((i + 2) * j * 140) : 'ABCDE'[i], 17 + j * 25, 23 + i * 9, 20, 8, 700);
      }
  });
  label('saw', 200, 50, 'BAND SAW', '#2f6db4', '#f4f8ff');
  cell('honey', 300, 216, (g) => {
    g.fillStyle = '#0c0d0e';
    g.fillRect(0, 0, 300, 216);
    g.strokeStyle = '#8f8a80';
    g.lineWidth = 1.1;
    const a = 4.4;
    for (let j = 0; j < 30; j++)
      for (let i = 0; i < 41; i++) {
        const x = i * a * 1.732 + (j % 2) * a * 0.866,
          y = j * a * 1.5 + 2;
        g.strokeStyle = ['#a39c8e', '#7d776c', '#5b5650'][(i * 7 + j * 3) % 3];
        g.beginPath();
        for (let k = 0; k < 4; k++) g.lineTo(x + a * Math.sin(k * 1.047), y - a * Math.cos(k * 1.047));
        g.stroke();
      }
  });
  label('never', 150, 54, 'NEVER IN THE LASER', '#c2352b', '#fff', 'PVC. IT MAKES CHLORINE');
  label('press', 120, 40, 'I AM HERE', '#38a169', '#fff');
  label('air', 110, 44, 'COMPRESSED AIR', '#2f6db4', '#fff');
  label('estop', 120, 44, 'EMERGENCY STOP', '#f2cf1d', '#17181a');
  label('reset', 90, 40, 'TWIST TO RESET', '#f4f4f0', '#26282a');
  label('vac', 120, 44, 'VACUUM FORMER', '#e8e7e1', '#c2352b');
  label('hot', 120, 44, 'HOT WIRE', '#e8e7e1', '#c2352b');
  label('tools', 180, 44, 'EVERYTHING HAS A PLACE', '#5a4ba6', '#fff');
  label('goga', 120, 44, 'TAKE GOGGLES', '#1d55a8', '#fff');
  const vert = (id, t) =>
    cell(id, 26, 130, (g) => {
      g.fillStyle = COL.wall;
      g.fillRect(0, 0, 26, 130);
      g.save();
      g.translate(13, 65);
      g.rotate(-PI / 2);
      g.fillStyle = '#c2352b';
      mid(g);
      F(g, 21);
      g.fillText(t, 0, 1);
      g.restore();
    });
  vert('v1', '5.1 WOOD');
  vert('v2', '5.1 CNC');
  vert('v3', '5.2 LASER');
  vert('v4', '5.2 PRINT');
  const ck = LOW ? 0.7 : 1,
    cc = document.createElement('canvas');
  cc.width = Math.round(N * ck);
  cc.height = Math.round(NH * ck);
  const tex = new T.CanvasTexture(cc);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = LOW ? 4 : 8;
  if (cy + rowH > NH) console.warn('fablab: signs do not fit', cy + rowH);
  ((g) => {
    g.scale(ck, ck);
    g.fillStyle = '#888';
    g.fillRect(0, 0, N, NH);
    for (const [x, y, w, h, d] of jobs) {
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      g.translate(x, y);
      d(g);
      g.restore();
    }
  })(cc.getContext('2d'));
  return { tex, cells, used: cy + rowH };
}
/** Flat pictures: quads into one mesh. */
export class Quads {
  constructor(cells) {
    this.k = cells;
    this.p = [];
    this.n = [];
    this.t = [];
  }
  add(id, x, y, z, w, h, ry = 0, rx = 0) {
    const q = new T.Quaternion().setFromEuler(new T.Euler(rx, ry, 0, 'YXZ')),
      n = V(0, 0, 1).applyQuaternion(q),
      u = this.k?.[id] ?? [0, 0, 1, 1];
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ]) {
      const v = V((a - 0.5) * w, (b - 0.5) * h, 0).applyQuaternion(q);
      this.p.push(v.x + x, v.y + y, v.z + z);
      this.n.push(n.x, n.y, n.z);
      this.t.push(a ? u[2] : u[0], b ? u[3] : u[1]);
    }
  }
  mesh(mat) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.t, 2));
    return new T.Mesh(g, mat);
  }
}
/** Moving boxes of one level: one draw call. */
export class Movers {
  constructor(n, mat, geo = new T.BoxGeometry(1, 1, 1)) {
    this.m = new T.InstancedMesh(geo, mat, n);
    this.m.frustumCulled = false;
    this.n = 0;
    this.o = new T.Object3D();
    this.m.count = 0;
  }
  add(color, x, y, z, w, h, d, ry = 0) {
    const i = this.n++;
    this.m.count = this.n;
    this.m.setColorAt(i, new T.Color(color));
    this.set(i, x, y, z, w, h, d, ry);
    return i;
  }
  set(i, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) {
    const o = this.o;
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz, 'YXZ');
    o.scale.set(w || 1e-4, h || 1e-4, d || 1e-4);
    o.updateMatrix();
    this.m.setMatrixAt(i, o.matrix);
    this.m.instanceMatrix.needsUpdate = true;
  }
}
export const MAT = {};
export function materials(A) {
  MAT.main = painted({ roughness: 0.8, envMapIntensity: 0.4 }, 0.35);
  MAT.floor = painted({ roughness: 0.54, envMapIntensity: 0.35 }, 0.8);
  // light that has bounced around the white room: only the nearest lamps are real, so at night the far end would be black
  MAT.fill = { value: 0 };
  for (const m of [MAT.main, MAT.floor]) {
    const f = m.onBeforeCompile,
      k = m.customProgramCacheKey();
    m.onBeforeCompile = (s) => {
      f(s);
      s.uniforms.uFill = MAT.fill;
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', 'uniform float uFill;\n#include <common>')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uFill;');
    };
    m.customProgramCacheKey = () => k + 'fab';
  }
  indoor(MAT.main, { k: 9 });
  MAT.pic = new T.MeshStandardMaterial({ map: A.tex, emissiveMap: A.tex, emissive: '#fff', emissiveIntensity: 0.22, roughness: 0.7 });
  MAT.glass = new T.MeshStandardMaterial({
    color: '#a9cbc9',
    transparent: true,
    opacity: 0.16,
    roughness: 0.08,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const sh = canvas(64, 64, (g) => {
    const d = g.createImageData(64, 64);
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const f = (t) => Math.min(1, Math.max(0, (1 - Math.abs(t / 31.5 - 1)) / 0.42)),
          a = f(x) * f(y);
        d.data[(y * 64 + x) * 4 + 3] = 150 * a * a * (3 - 2 * a);
      }
    g.putImageData(d, 0, 0);
  });
  MAT.blob = new T.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const me = canvas(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(70,74,76,.32)';
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#b4b9ba';
    g.lineWidth = 5;
    for (let i = -4; i < 9; i++) {
      g.beginPath();
      g.moveTo(i * 32, 0);
      g.lineTo(i * 32 + 64, 128);
      g.moveTo(i * 32 + 64, 0);
      g.lineTo(i * 32, 128);
      g.stroke();
    }
  });
  me.wrapS = me.wrapT = T.RepeatWrapping;
  MAT.mesh = new T.MeshStandardMaterial({
    map: me,
    transparent: true,
    side: T.DoubleSide,
    roughness: 0.6,
    metalness: 0.1,
    depthWrite: false,
  });
  MAT.move = new T.MeshStandardMaterial({ roughness: 0.55 });
}

/** A box without its underside: below eye height nobody sees it. */
const lidBox = (w, h, d) => {
  const g = new T.BoxGeometry(w, h, d),
    i = Array.from(g.index.array);
  i.splice(18, 6);
  g.setIndex(i);
  return g;
};
/** A level under construction. at(x, z, r) gives a pencil that draws in its own frame: front = +z of that frame. */
export class Level {
  constructor(ctx, toWorld, r0, y, cells) {
    Object.assign(this, { ctx, W: toWorld, r0, y, e: y ? 0 : 0.018 });
    this.B = new Build();
    this.F = new Build();
    this.G = new Build();
    this.L = new Build();
    this.Q = new Quads(cells);
    this.S = new Quads();
    this.M = new Quads();
  }
  at(x, z, r = 0) {
    const K = this,
      c = Math.cos(r),
      s = Math.sin(r),
      P = (a, b) => [x + c * a + s * b, z - s * a + c * b];
    const me = {
      x,
      z,
      r,
      P,
      K,
      box: (col, a, y, b, w, h, d, ry = 0, rx = 0, rz = 0, bevel) => {
        const [X, Z] = P(a, b);
        if (y < 1.1 && !rx && !rz && (LOW || bevel === 0 || Math.max(w, h, d) > 3.5 || Math.min(w, h, d) < 0.012))
          K.B.add(lidBox(w, h, d), col, X, y + h / 2, Z, r + ry);
        else K.B.box(col, X, y, Z, w, h, d, r + ry, rx, rz, bevel);
        return me;
      },
      /** Truly round edges; flat plate with round corners; ring (axis along x, y or z); turned shape; smooth pipe; ball; cushion. */
      rb: (col, a, y, b, w, h, d, q = 0.02, ry = 0, rx = 0, rz = 0) => {
        const [X, Z] = P(a, b);
        K.B.rbox(col, X, y, Z, w, h, d, q, r + ry, rx, rz);
        return me;
      },
      slab: (col, a, y, b, w, h, d, q = 0.02, ry = 0) => {
        const [X, Z] = P(a, b);
        K.B.add(slab(w, d, q, h), col, X, y, Z, r + ry);
        return me;
      },
      ring: (col, a, y, b, rad, t, along = 'z') => {
        const [X, Z] = P(a, b);
        K.B.add(
          new T.TorusGeometry(rad, t, LOW ? 4 : 10, LOW ? 14 : 40),
          col,
          X,
          y,
          Z,
          along === 'x' ? r + PI / 2 : r,
          along === 'y' ? PI / 2 : 0,
        );
        return me;
      },
      lathe: (col, o, a, y, b, q = {}) => {
        const [X, Z] = P(a, b);
        K.B.lathe(col, o, X, y, Z, { ...q, ry: r + (q.ry ?? 0) });
        return me;
      },
      tube: (col, pts, rad, o = {}) => {
        K.B.tube(
          col,
          pts.map(([a, y, b]) => {
            const [X, Z] = P(a, b);
            return V(X, y, Z);
          }),
          rad,
          o,
        );
        return me;
      },
      ball: (col, a, y, b, rad) => {
        const [X, Z] = P(a, b);
        K.B.ball(col, X, y, Z, rad, 8, r);
        return me;
      },
      pillow: (col, a, y, b, w, h, d, o = {}) => {
        const [X, Z] = P(a, b);
        K.B.pillow(col, X, y, Z, w, h, d, { ...o, ry: r + (o.ry ?? 0) });
        return me;
      },
      prism: (col, pts, a, y, b, h, o = {}) => {
        const [X, Z] = P(a, b);
        K.B.prism(col, pts, X, y, Z, h, { ...o, ry: r + (o.ry ?? 0) });
        return me;
      },
      cyl: (col, a, y, b, rad, h, r2 = rad, seg = 10) => {
        const [X, Z] = P(a, b);
        K.B.cyl(col, X, y, Z, rad, h, r2, seg);
        return me;
      },
      /** Lying cylinder; along 'x' or 'z' of this frame, y = its middle. */
      rod: (col, a, y, b, rad, len, along = 'x', seg = 12) => {
        const [X, Z] = P(a, b);
        K.B.add(new T.CylinderGeometry(rad, rad, len, seg), col, X, y, Z, along === 'x' ? r : r + PI / 2, 0, PI / 2);
        return me;
      },
      bar: (col, p, q, rad, seg = 6, r2 = rad) => {
        const [a, b] = P(p[0], p[2]),
          [d, e] = P(q[0], q[2]);
        K.B.bar(col, V(a, p[1], b), V(d, q[1], e), rad, seg, r2);
        return me;
      },
      hose: (col, pts, rad, n = 11, seg = 5) => {
        K.B.add(
          new T.TubeGeometry(
            new T.CatmullRomCurve3(
              pts.map(([a, y, b]) => {
                const [X, Z] = P(a, b);
                return V(X, y, Z);
              }),
            ),
            n,
            rad,
            seg,
          ),
          col,
        );
        return me;
      },
      pic: (id, a, y, b, w, h, ry = 0, rx = 0) => {
        const [X, Z] = P(a, b);
        K.Q.add(id, X, y, Z, w, h, r + ry, rx);
        return me;
      },
      glass: (a, y, b, w, h, d = 0.015) => {
        const [X, Z] = P(a, b);
        K.G.box('#fff', X, y, Z, w, h, d, r);
        return me;
      },
      glow: (col, a, y, b, w, h, d) => {
        const [X, Z] = P(a, b);
        K.L.box(col, X, y, Z, w, h, d, r);
        return me;
      },
      blob: (a, b, w, d) => {
        if (!K.ctx) return me;
        const [X, Z] = P(a, b);
        K.S.add('', X, 0.04 + K.e, Z, w + 0.5, d + 0.5, r, -PI / 2);
        return me;
      },
      solid: (a, b, w, d, h = 1, cam = false, y0 = 0) => {
        if (!K.ctx) return me;
        const [X, Z] = K.W(...P(a, b));
        K.ctx.rbox(X, Z, w, d, K.r0 + r, K.y + y0, K.y + h, cam);
        return y0 > 0.2 ? me : me.blob(a, b, w, d);
      },
      sub: (a, b, rr = 0) => K.at(...P(a, b), r + rr),
    };
    return me;
  }
  world(x, z, y = 0) {
    const [X, Z] = this.W(x, z);
    return [X, this.y + y, Z];
  }
  /** A white partition from a to b (metres along it): openings [kind 'door' | 'win', from, to]. White up to 3.05, black above like the real one. */
  wall(a, b, open = [], o = {}) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      len = Math.hypot(dx, dz),
      H = o.h ?? 4.1,
      top = o.top ?? 3.05,
      p = this.at(a[0], a[1], Math.atan2(-dz, dx)),
      t = 0.18,
      C = o.color ?? COL.wall;
    let k = 0;
    const sol = (u, v) => {
      if (v - u > 0.05) {
        const A = this.W(...p.P(u, 0)),
          Z = this.W(...p.P(v, 0));
        this.ctx.wall(...A, ...Z, t, this.y, this.y + 3.6);
      }
    };
    let from = 0;
    const full = (u, v) => {
      if (v - u > 0.01) {
        p.box(C, (u + v) / 2, 0, 0, v - u, top, t);
        p.box('#7d8482', (u + v) / 2, 0, 0, v - u, 0.1, t + 0.03);
      }
    };
    for (const [kind, u, v] of [...open].sort((q, w) => q[1] - w[1])) {
      full(k, u);
      const m = (u + v) / 2,
        w = v - u;
      if (kind === 'door') {
        p.box(C, m, 2.3, 0, w, top - 2.3, t);
        for (const e of [u, v]) p.box('#9ba1a3', e, 0, 0, 0.09, 2.34, t + 0.05);
        p.box('#9ba1a3', m, 2.27, 0, w, 0.07, t + 0.05);
        sol(from, u);
        from = v;
      } else if (kind === 'shut') {
        full(u, v);
        p.box('#c9cdcc', m, 0.02, 0, w, 2.2, t + 0.04);
        for (const y of [0, 2.2]) p.box('#9ba1a3', m, y, 0, w + 0.12, 0.08, t + 0.07);
        for (const e of [u, m, v]) p.box('#9ba1a3', e, 0, 0, e === m ? 0.02 : 0.08, 2.25, t + 0.07);
        p.box('#e9dfae', m - w * 0.25, 1.1, 0, 0.2, 0.75, t + 0.05)
          .box('#e9dfae', m + w * 0.25, 1.1, 0, 0.2, 0.75, t + 0.05)
          .box('#5c6265', m + 0.1, 0.95, 0, 0.04, 0.16, t + 0.12)
          .pic('exit', m, 2.52, t / 2 + 0.02, 0.42, 0.17)
          .pic('exit', m, 2.52, -t / 2 - 0.02, 0.42, 0.17, PI);
      } else {
        p.box(C, m, 0, 0, w, 1, t);
        p.box('#7d8482', m, 0, 0, w, 0.1, t + 0.03);
        p.box(C, m, 2.15, 0, w, top - 2.15, t);
        for (const e of [u + 0.03, v - 0.03]) p.box('#4a5053', e, 1, 0, 0.09, 1.15, t + 0.06);
        for (const y of [1, 2.07]) p.box('#4a5053', m, y, 0, w, 0.09, t + 0.06);
        p.glass(m, 1.05, 0, w - 0.1, 1.05);
      }
      k = v;
    }
    full(k, len);
    sol(from, len);
    p.box(COL.dark, len / 2, top, 0, len, H - top, t - 0.02);
    return p;
  }
  /** Floor to ceiling glass with dark frames. */
  glazing(a, b, doors = [], o = {}) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      len = Math.hypot(dx, dz),
      p = this.at(a[0], a[1], Math.atan2(-dz, dx)),
      C = '#3c4144';
    let k = 0;
    const run = (u, v) => {
      if (v - u < 0.1) return;
      const n = Math.max(1, Math.round((v - u) / 1.6));
      for (let i = 0; i <= n; i++) p.box(C, u + ((v - u) * i) / n, 0, 0, 0.07, 3.05, 0.12);
      for (const y of [0, 2.3, 2.98]) p.box(C, (u + v) / 2, y, 0, v - u, 0.08, 0.1);
      p.glass((u + v) / 2, 0.06, 0, v - u, 2.95);
      this.ctx.wall(...this.W(...p.P(u, 0)), ...this.W(...p.P(v, 0)), 0.14, this.y, this.y + 3.4);
    };
    for (const [u, v] of doors) {
      run(k, u);
      p.box(C, (u + v) / 2, 2.3, 0, v - u, 0.12, 0.12);
      p.glass((u + v) / 2, 2.42, 0, v - u, 0.6);
      p.pic('exit', (u + v) / 2, 2.58, -0.12, 0.42, 0.17, PI).pic('exit', (u + v) / 2, 2.58, 0.12, 0.42, 0.17);
      for (const [e, q] of [
        [u, 1],
        [v, -1],
      ]) {
        const d = p.sub(e, -0.06, q > 0 ? PI / 2 : PI / 2);
        d.box(C, 0.55, 0.03, 0, 1.1, 0.09, 0.05)
          .box(C, 0.55, 2.2, 0, 1.1, 0.07, 0.05)
          .box(C, 1.07, 0.03, 0, 0.07, 2.2, 0.05)
          .box(C, 0.03, 0.03, 0, 0.07, 2.2, 0.05)
          .glass(0.55, 0.1, 0, 1, 2.1)
          .box('#c9ced0', 0.95, 0.8, q * 0.06, 0.03, 0.7, 0.03);
      }
      k = v;
    }
    run(k, len);
    p.box(COL.dark, len / 2, 3.05, 0, len, (o.h ?? 4.1) - 3.05, 0.1);
    return p;
  }
  tape(pts) {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        l = Math.hypot(dx, dz),
        n = Math.max(1, Math.round(l / 1.6));
      for (let j = 0; j < n; j++)
        this.Q.add(
          'tape',
          a[0] + (dx * (j + 0.5)) / n,
          0.032 + this.e,
          a[1] + (dz * (j + 0.5)) / n,
          l / n,
          0.1,
          Math.atan2(-dz, dx),
          -PI / 2,
        );
    }
  }
  column(x, z, r = 0.52, notice) {
    this.B.cyl('#efede4', x, 0, z, r, 3.35, r, 22);
    this.B.add(new T.CylinderGeometry(r, r, 0.8, 12, 1, true), COL.dark, x, 3.75, z);
    this.S.add('', x, 0.04 + this.e, z, r * 3.4, r * 3.4, 0, -PI / 2);
    const [X, Z] = this.W(x, z);
    this.ctx.disc(X, Z, r, this.y, this.y + 3.6, true);
    if (notice !== undefined) {
      const p = this.at(x, z, notice);
      p.pic('codes', 0, 1.75, r + 0.03, 0.62, 0.46);
      p.cyl('#d9dcdc', 0, 2.62, 0.72, 0.04, 0.1).box('#d9dcdc', 0, 2.5, 0.6, 0.08, 0.2, 0.25);
      const [a, b] = p.P(0, 0.86);
      this.B.add(new T.TorusGeometry(0.23, 0.012, 3, 14), '#e6e8e8', a, 2.62, b, notice);
      this.B.add(new T.TorusGeometry(0.13, 0.008, 3, 10), '#e6e8e8', a, 2.62, b, notice);
      for (let i = 0; i < 6; i++) p.box('#e6e8e8', 0, 2.616, 0.86, 0.45, 0.008, 0.008, 0, 0, (i * PI) / 6);
      p.box('#cfd6d8', 0, 2.52, 0.83, 0.3, 0.2, 0.01, 0, 0, 0.4);
    }
  }
  /** Black open ceiling, ducts, perforated panels in bands, lines of light. xr(z) = [from, to]. */
  ceiling(shape, H, bands, xr) {
    const g = new T.ShapeGeometry(shape);
    g.rotateX(PI / 2);
    this.B.add(g, '#17191b', 0, H, 0);
    for (const [z, w, y, lit] of bands) {
      const [a, b] = xr(z);
      if (b - a < 3) continue;
      const p = this.M.p.length;
      for (let x = a; x < b - 0.5; x += 4.8) {
        const l = Math.min(4.7, b - x);
        this.M.add('', x + l / 2, y, z, l, w, 0, PI / 2);
        for (let i = this.M.t.length - 12; i < this.M.t.length; i += 2) {
          this.M.t[i] *= l * 3.2;
          this.M.t[i + 1] *= w * 3.2;
        }
      }
      for (const e of [-1, 1]) this.B.box('#9a9fa0', (a + b) / 2, y - 0.02, z + (e * w) / 2, b - a, 0.05, 0.03);
      if (lit) {
        const q = z + w / 2 + 0.2;
        this.B.box('#c3c6c4', (a + b) / 2, y - 0.02, q, b - a - 0.4, 0.05, 0.3);
        for (let x = a + 1.2; x < b - 1.6; x += 4.4) {
          this.L.box('#fff', x + 0.8, y - 0.05, q, 1.7, 0.03, 0.22);
          for (let k = -1; k < 2; k++) this.B.box('#2a2d2f', x + 2.9, y - 0.035, q + k * 0.075, 1.3, 0.02, 0.03);
        }
      }
    }
  }
  finish(cast = false) {
    const g = new T.Group(),
      add = (m, c = false) => {
        m.castShadow = c;
        m.receiveShadow = true;
        g.add(m);
        return m;
      };
    add(this.B.mesh(MAT.main, cast), cast);
    if (this.F.p.length) add(this.F.mesh(MAT.floor, false));
    add(this.Q.mesh(MAT.pic));
    if (this.S.p.length) add(this.S.mesh(MAT.blob)).renderOrder = 1;
    if (this.M.p.length) add(this.M.mesh(MAT.mesh)).renderOrder = 2;
    if (this.L.p.length) {
      this.light = new T.MeshBasicMaterial({ color: '#f8fbff', vertexColors: true, toneMapped: false });
      add(this.L.mesh(this.light, false)).receiveShadow = false;
    }
    if (this.G.p.length) add(this.G.mesh(MAT.glass, false)).renderOrder = 3;
    g.rotation.y = this.r0;
    const [x, z] = this.W(0, 0);
    g.position.set(x, this.y, z);
    return g;
  }
}

// ---- furniture and machines. p = pencil, front = +z
export const kit = {
  bench(p, w = 2, o = {}) {
    const P = COL.purple,
      d = 0.9;
    p.box('#8d9497', 0, 0.84, 0, w - 0.06, 0.05, d - 0.06)
      .box('#b98f56', 0, 0.8, 0, w, 0.07, d)
      .box('#e3e4e2', 0, 0.76, 0, w, 0.04, d + 0.02)
      .box(P, 0, 0.12, 0, w - 0.1, 0.62, d - 0.24)
      .box(COL.purpleD, 0, 0.66, 0, w - 0.06, 0.1, d - 0.08);
    for (const a of [-1, 1]) for (const b of [-1, 1]) p.box(P, a * (w / 2 - 0.05), 0, b * (d / 2 - 0.06), 0.08, 0.78, 0.08);
    for (let i = 0; i < 5; i++)
      p.box('#3d6cb5', w / 2 - 0.42, 0.14 + i * 0.102, d / 2 - 0.11, 0.6, 0.09, 0.03).box(
        '#cfd6dc',
        w / 2 - 0.42,
        0.2 + i * 0.102,
        d / 2 - 0.09,
        0.42,
        0.014,
        0.02,
      );
    p.pic(o.paper ?? 'a4c', -w / 2 - 0.005 - 0.0, 0.45, 0, 0.3, 0.42, -PI / 2)
      .box(COL.blue, -w / 2 - 0.05, 0.18, 0.26, 0.05, 0.16, 0.24)
      .cyl(COL.blue, -w / 2 - 0.05, 0.34, 0.26, 0.014, 0.18);
    if (o.stn) p.pic('stn' + o.stn, 0, 0.71, d / 2 + 0.012, 0.3, 0.11);
    p.solid(0, 0, w, d, 1.2);
    return p;
  },
  drill(p, x = 0, z = -0.1) {
    const q = p.sub(x, z),
      b = '#2a78bd';
    q.box(b, 0, 0.89, 0, 0.3, 0.05, 0.42)
      .cyl('#b9bfc2', 0, 0.94, -0.1, 0.035, 0.85, 0.035, 10)
      .box('#4d5356', 0, 1.2, 0.07, 0.28, 0.03, 0.26)
      .box(b, 0, 1.52, 0.02, 0.2, 0.26, 0.36)
      .box('#246aa8', 0, 1.77, -0.02, 0.24, 0.1, 0.56)
      .box('#e6e8e8', 0, 1.6, 0.205, 0.13, 0.1, 0.01)
      .cyl('#3a3e40', 0, 1.36, 0.1, 0.03, 0.17, 0.045, 8)
      .cyl('#c9ced0', 0, 1.27, 0.1, 0.006, 0.1, 0.006, 5);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.09 + 0.4;
      q.bar('#2b2d2f', [0.11, 1.58, 0.06], [0.16, 1.58 + Math.cos(a) * 0.17, 0.06 + Math.sin(a) * 0.17], 0.009);
    }
    return p;
  },
  sander(p, x = 0, z = 0) {
    const q = p.sub(x, z);
    q.box(COL.cream, 0, 0.89, 0, 0.5, 0.2, 0.26)
      .box('#26282a', -0.02, 1.1, -0.03, 0.62, 0.1, 0.15)
      .box('#8c5a3c', -0.02, 1.2, -0.03, 0.5, 0.008, 0.13)
      .box('#3b3f41', 0.33, 1.08, -0.03, 0.08, 0.14, 0.17)
      .rod('#7a3b32', 0.12, 1.02, 0.16, 0.115, 0.03, 'z', 16)
      .box('#b9bfc2', 0.12, 0.98, 0.25, 0.28, 0.02, 0.16)
      .box(COL.red, -0.18, 0.98, 0.135, 0.05, 0.05, 0.02)
      .hose(
        '#2b2d2e',
        [
          [-0.25, 0.98, -0.05],
          [-0.7, 0.9, -0.1],
          [-1, 0.35, -0.2],
          [-0.95, 0.05, 0.35],
          [-0.6, 0.05, 0.6],
        ],
        0.045,
      );
    return p;
  },
  vice(p, x, z) {
    p.sub(x, z)
      .box('#34468f', 0, 0.89, 0, 0.16, 0.12, 0.3)
      .box('#34468f', 0, 1, 0.12, 0.2, 0.1, 0.06)
      .box('#34468f', 0, 1, -0.02, 0.2, 0.1, 0.08)
      .rod('#c9ced0', 0, 0.98, 0.26, 0.015, 0.24, 'z', 6)
      .rod('#c9ced0', 0, 0.98, 0.38, 0.009, 0.2, 'x', 5);
    return p;
  },
  bandsaw(p, s = 1, c = '#dfe3de') {
    p.box('#3a4042', 0, 0, 0, 0.6 * s, 0.4, 0.45 * s)
      .box(c, -0.02, 0.4, 0, 0.6 * s, 0.56, 0.3)
      .box('#8f9699', 0, 0.68, 0.152, 0.5 * s, 0.01, 0.005)
      .box('#8f9699', 0, 0.98, 0.03, 0.62 * s, 0.05, 0.58 * s)
      .box(c, -0.27 * s, 0.98, 0, 0.13, 0.75, 0.2)
      .box(c, 0, 1.42, 0, 0.6 * s, 0.42, 0.22)
      .rod(c, 0, 1.78, 0, 0.3 * s, 0.22, 'z', 20)
      .rod('#8f9699', 0, 1.7, 0.115, 0.045, 0.03, 'z', 8)
      .box('#2f6db4', 0, 1.62, 0.125, 0.3 * s, 0.1, 0.012)
      .cyl('#c9ced0', 0.14 * s, 1, 0.02, 0.006, 0.4, 0.006, 4)
      .box('#2c2f31', 0.14 * s, 1.24, 0.02, 0.06, 0.2, 0.08)
      .box(COL.red, -0.27 * s, 1.35, 0.11, 0.05, 0.05, 0.03)
      .pic('hand', 0.1, 1.68, 0.126, 0.13, 0.17);
    p.solid(0, 0, 0.7 * s, 0.6 * s, 1.9);
    return p;
  },
  tablesaw(p) {
    p.box('#d7dbd8', 0, 0.08, 0, 0.9, 0.72, 0.7)
      .box('#3a4042', 0, 0, 0, 0.8, 0.1, 0.6)
      .box('#a4abae', 0.1, 0.8, 0, 1.9, 0.05, 0.9)
      .box('#c9a26b', 0, 0.8, -1.1, 1.9, 0.045, 1.2)
      .box('#2a2c2e', 0.5, 0.86, 0, 0.07, 0.06, 0.95)
      .box('#e8b22a', 0, 0.86, 0, 0.05, 0.13, 0.42)
      .cyl('#c9ced0', 0, 0.85, 0.02, 0.012, 0.01)
      .rod('#3a4042', -0.05, 0.5, 0.38, 0.13, 0.03, 'z', 14)
      .box(COL.red, 0.35, 0.55, 0.36, 0.09, 0.12, 0.05)
      .box(COL.mdf, -0.45, 0.855, -0.5, 0.7, 0.018, 1.1)
      .box('#3a4042', -0.8, 0, -1.6, 0.06, 0.8, 0.06)
      .box('#3a4042', 0.8, 0, -1.6, 0.06, 0.8, 0.06)
      .pic('hand', -0.28, 0.58, 0.352, 0.16, 0.21);
    p.solid(0.05, -0.55, 1.95, 2.1, 1);
    return p;
  },
  lathe(p) {
    p.box('#5f7f78', -0.7, 0, 0, 0.5, 0.75, 0.5)
      .box('#5f7f78', 0.7, 0, 0, 0.4, 0.75, 0.5)
      .box('#8b9693', 0, 0.75, 0, 2, 0.12, 0.42)
      .box('#6d8f87', -0.68, 0.87, 0, 0.6, 0.45, 0.46)
      .rod('#c1c6c8', -0.3, 1.12, 0, 0.12, 0.16, 'x', 16)
      .box('#6d8f87', 0.75, 0.87, 0, 0.25, 0.3, 0.26)
      .rod('#c1c6c8', 0.55, 1.12, 0, 0.03, 0.2)
      .box('#6b7275', 0.15, 0.87, 0.05, 0.34, 0.14, 0.44)
      .rod('#d8b25a', 0.05, 1.12, 0, 0.022, 0.55)
      .rod('#2b2e30', 0.15, 0.93, 0.33, 0.09, 0.03, 'z', 12)
      .box(COL.red, -0.82, 1.12, 0.235, 0.06, 0.06, 0.02)
      .box('#cfd4d2', 0, 0.6, -0.26, 2.1, 1, 0.03)
      .pic('stn1', -0.68, 0.55, 0.256, 0.3, 0.12); // hand wheels, levers, chip tray, lamp
    for (const [x, y, r] of [
      [0.15, 1.0, 0.055],
      [0.02, 0.93, 0.03],
    ])
      p.rod('#c9ced0', x, y, 0.3, r, 0.02, 'z', 10);
    p.rod('#c9ced0', 0.9, 1.12, 0, 0.075, 0.02, 'x', 12)
      .bar('#2b2d2f', [-0.55, 1.2, 0.235], [-0.5, 1.33, 0.3], 0.01, 4)
      .bar('#2b2d2f', [-0.75, 1.2, 0.235], [-0.8, 1.32, 0.3], 0.01, 4)
      .box('#3a4042', 0.02, 0.5, 0.02, 0.96, 0.05, 0.5)
      .box('#aab2b4', 0.02, 0.551, 0.02, 0.9, 0.004, 0.44)
      .box('#4d5759', -0.68, 0.1, 0.253, 0.38, 0.36, 0.008)
      .box('#1f2224', -0.68, 0.98, 0.234, 0.4, 0.05, 0.008)
      .hose(
        '#2b2d2f',
        [
          [0.4, 1.0, -0.2],
          [0.45, 1.5, -0.18],
          [0.2, 1.62, 0],
        ],
        0.012,
        6,
        4,
      )
      .cyl('#e6e8e8', 0.18, 1.55, 0.01, 0.06, 0.1, 0.03, 8);
    for (let i = 0; i < 12; i++)
      p.box(i % 2 ? '#c9ced0' : '#d8b25a', -0.4 + (i % 6) * 0.17, 0.556, 0.05 + ((i * 5) % 7) * 0.03 - 0.1, 0.05, 0.012, 0.015, i, 0, 0.3);
    p.solid(0, 0, 2.1, 0.75, 1.4);
    return p;
  },
  mill(p) {
    p.box('#5f7f78', 0, 0, -0.1, 0.6, 0.9, 0.7)
      .box('#6d8f87', 0, 0.9, -0.3, 0.34, 1.1, 0.34)
      .box('#8b9693', 0, 0.98, 0.12, 1.15, 0.09, 0.28)
      .box('#6d8f87', 0, 1.55, 0.06, 0.26, 0.42, 0.46)
      .cyl('#4b5154', 0, 1.97, 0.1, 0.12, 0.26, 0.12, 12)
      .cyl('#c1c6c8', 0, 1.32, 0.16, 0.035, 0.24, 0.05, 10)
      .rod('#2b2e30', 0.62, 1.02, 0.12, 0.09, 0.03, 'x', 12)
      .pic('hand', 0, 0.5, 0.256, 0.2, 0.26);
    p.solid(0, 0, 1.1, 0.95, 2);
    return p;
  },
  laser(p, i) {
    p.box('#d5d9d9', 0, 0.12, 0, 1.5, 0.62, 1)
      .box('#343a3e', 0, 0, 0, 1.4, 0.12, 0.9)
      .box('#b4babb', 0, 0.72, 0.49, 1.5, 0.12, 0.03)
      .box('#b4babb', 0, 0.72, -0.47, 1.5, 0.34, 0.08)
      .box('#d5d9d9', 0.65, 0.72, 0, 0.2, 0.28, 1)
      .box('#d5d9d9', -0.72, 0.72, 0, 0.06, 0.28, 1)
      .box('#23272a', -0.08, 0.73, 0, 1.24, 0.02, 0.86)
      .box(['#c9a26b', '#e8e4d8', '#c9a26b', '#a9835a', '#7fb4c9', '#23272a'][i % 6], -0.12, 0.752, 0, 0.98, 0.006, 0.62)
      .box('#343a3e', -0.12, 0.78, 0.507, 1.1, 0.12, 0.01)
      .box('#a9343a', 0, 0.66, 0.502, 1.5, 0.03, 0.01)
      .pic('panel', 0.65, 1.005, 0.2, 0.17, 0.12, 0, -PI / 2)
      .box(COL.red, 0.65, 1, 0.4, 0.05, 0.03, 0.05)
      .pic('beam', -0.45, 0.45, 0.503, 0.2, 0.26)
      .pic('stn' + (i + 1), 0.2, 0.55, 0.503, 0.3, 0.12)
      .hose(
        '#b9bfc2',
        [
          [-0.2, 0.55, -0.5],
          [-0.2, 0.6, -0.72],
          [-0.2, 1.1, -0.74],
          [-0.2, 2.2, -0.74],
          [-0.2, 2.95, -0.66],
        ],
        0.085,
        10,
        8,
      );
    p.solid(0, 0, 1.55, 1.05, 1.15);
    return p;
  },
  table(p, w = 2.4, d = 1.1, c = '#cfb184', h = 0.86) {
    p.box(c, 0, h - 0.05, 0, w, 0.05, d)
      .box('#9ea5a8', 0, h - 0.12, 0, w - 0.14, 0.07, d - 0.14)
      .box('#9ea5a8', 0, 0.2, 0, w - 0.2, 0.04, 0.05);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        p.box('#9ea5a8', a * (w / 2 - 0.1), 0.07, b * (d / 2 - 0.1), 0.06, h - 0.12, 0.06).box(
          '#2b2d2f',
          a * (w / 2 - 0.1),
          0,
          b * (d / 2 - 0.1),
          0.045,
          0.07,
          0.07,
        );
    p.solid(0, 0, w, d, h);
    return p;
  },
  rack(p, w = 2, d = 0.6, ys = [0.15, 0.85, 1.55], h = 1.9) {
    for (const a of [-1, 1]) for (const b of [-1, 1]) p.cyl('#c4cacc', (a * w) / 2, 0.06, (b * d) / 2, 0.014, h, 0.014, 5);
    for (const y of ys) {
      p.box('#b6bcbe', 0, y, d / 2, w, 0.03, 0.02).box('#b6bcbe', 0, y, -d / 2, w, 0.03, 0.02);
      for (let i = 0, n = LOW ? 4 : 16; i <= n; i++) p.box('#c9cfd1', (i / n - 0.5) * w, y + 0.01, 0, 0.012, 0.012, d);
      for (let i = 0; i < (LOW ? 3 : 9); i++)
        p.box('#c9cfd1', 0, y + 0.018, (i / (LOW ? 2 : 8) - 0.5) * d * (LOW ? 0.6 : 0.92), w, LOW ? 0.008 : 0.005, LOW ? 0.012 : 0.005);
      p.solid(0, 0, w, d, y + 0.03, false, y);
    }
    return p;
  },
  laptop(p, x, y, z, r = 0, id = 'cad') {
    const q = p.sub(x, z, r);
    q.box('#8f9598', 0, y, 0, 0.34, 0.018, 0.23)
      .box('#2b2d2f', 0, y + 0.02, 0.02, 0.29, 0.003, 0.11)
      .box('#8f9598', 0, y + 0.015, 0.125, 0.34, 0.22, 0.012, 0, 0.22)
      .pic(id, 0, y + 0.125, 0.139, 0.31, 0.19, PI, -0.22);
    return p;
  },
  cabinet(p, c = COL.red, w = 0.7, h = 0.95) {
    p.box(c, 0, 0.1, 0, w, h - 0.1, 0.48).box('#2b2d2f', 0, h, 0, w + 0.02, 0.03, 0.5);
    for (let i = 0; i < 6; i++)
      p.box('#d4d8da', 0, 0.2 + i * 0.125, 0.245, w * 0.8, 0.014, 0.02).box('#1f2123', 0, 0.255 + i * 0.125, 0.242, w * 0.94, 0.008, 0.005);
    for (const a of [-1, 1]) p.cyl('#2b2d2f', a * (w / 2 - 0.08), 0, 0, 0.05, 0.1, 0.05, 6);
    p.solid(0, 0, w, 0.5, h);
    return p;
  },
  sofa(p, w = 2.1, c = '#3f7f8c') {
    p.box(c, 0, 0.14, 0.02, w, 0.28, 0.8).box(c, 0, 0.3, -0.33, w, 0.5, 0.2, 0, -0.1);
    for (const a of [-1, 1]) p.box(c, a * (w / 2 - 0.08), 0.14, 0, 0.17, 0.46, 0.84);
    for (let i = 0; i < 2; i++) p.box('#56969f', (i - 0.5) * (w / 2 - 0.12), 0.42, 0.06, w / 2 - 0.2, 0.08, 0.66);
    for (const a of [-1, 1]) p.box('#2b2d2f', a * (w / 2 - 0.15), 0, 0, 0.06, 0.14, 0.6);
    p.solid(0, 0, w, 0.85, 0.45);
    return p;
  },
};
{
  const m = { ...mach };
  if (LOW) delete m.sofa;
  Object.assign(kit, m);
}
/** A pencil on paper of its own, for parts that move: draw as with Level.at, then .mesh(). */
export function pen(cells) {
  const K = Object.assign(Object.create(Level.prototype), {
      ctx: null,
      y: 0,
      e: 0,
      B: new Build(),
      G: new Build(),
      L: new Build(),
      Q: new Quads(cells),
      S: new Quads(),
    }),
    p = K.at(0, 0, 0);
  p.mesh = (mat = MAT.main, shadow = !LOW) => {
    let m = null;
    const put = (q) => {
      if (m) m.add(q);
      else m = q;
    };
    const any = (b) => b.vn > 0 || (b.soup && b.soup.p.length > 0);
    if (any(K.B)) put(K.B.mesh(mat, shadow));
    if (K.Q.p.length) put(K.Q.mesh(MAT.pic));
    if (any(K.L)) {
      const g = K.L.mesh((MAT.glow ??= new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })), false);
      put(g);
    }
    if (any(K.G)) {
      const g = K.G.mesh(MAT.glass, false);
      g.renderOrder = 3;
      put(g);
    }
    return m;
  };
  return p;
}

// ---- what makes a workshop look used
export const clutter = {
  /** Rail with F-clamps, on a wall. */
  clamps(p, n = 9) {
    p.box('#8a5f33', 0, 1.85, 0.04, n * 0.2 + 0.1, 0.1, 0.05);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.2,
        h = 0.55 + ((i * 5) % 4) * 0.12;
      p.box('#8d989c', x, 1.92 - h, 0.09, 0.025, h, 0.012)
        .box('#2b2d2f', x, 1.9 - 0.02, 0.13, 0.03, 0.035, 0.1)
        .box('#2b2d2f', x, 1.92 - h * 0.7, 0.14, 0.03, 0.035, 0.12)
        .cyl(i % 3 ? '#c2352b' : '#e0a52c', x, 1.9 - h * 0.7 - 0.16, 0.18, 0.018, 0.11, 0.018, 5);
    }
    return p;
  },
  /** Closed milling centre with a lit window. */
  vmc(p) {
    for (const [x, y, w, h] of [
      [-0.565, 0.12, 0.87, 1.95],
      [0.745, 0.12, 0.51, 1.95],
      [0.18, 0.12, 0.62, 0.5],
      [0.18, 1.62, 0.62, 0.45],
    ])
      p.rb('#d9dcda', x, y, -0.05, w, h, 1.3, 0.02);
    p.rb('#d9dcda', 0.18, 0.6, -0.4, 0.62, 1.05, 0.6, 0.01)
      .box('#3a4042', 0, 0, -0.05, 1.9, 0.12, 1.2)
      .box('#5a4ba6', 0, 1.72, 0.605, 2.0, 0.16, 0.02)
      .rod('#8f9699', 0.4, 0.63, 0.65, 0.012, 1.3, 'x', 14)
      .rod('#8f9699', 0.4, 1.65, 0.65, 0.012, 1.3, 'x', 14)
      .glow('#cfe6ea', 0.18, 1.55, 0.35, 0.6, 0.02, 0.1)
      .box('#2b2f31', -0.78, 1.02, 0.66, 0.36, 0.52, 0.12)
      .pic('panel', -0.78, 1.38, 0.723, 0.3, 0.2)
      .box(COL.red, -0.68, 1.1, 0.73, 0.06, 0.06, 0.04);
    for (let i = 0; i < 8; i++) p.box('#c9ced0', -0.9 + (i % 4) * 0.065, 1.12 + (i >> 2) * 0.08, 0.722, 0.045, 0.045, 0.01);
    p.box('#4a5053', 0.18, 0.2, 0.64, 1.3, 0.24, 0.14)
      .pic('hand', -0.78, 0.75, 0.606, 0.24, 0.31)
      .pic('ear', 0.9, 0.75, 0.606, 0.17, 0.22)
      .cyl('#c9ced0', 0.85, 2.07, 0.3, 0.025, 0.12, 0.025, 6);
    ['#38c172', '#e0a52c', '#c2352b'].forEach((c, i) => p.cyl(c, 0.85, 2.19 + i * 0.08, 0.3, 0.04, 0.075, 0.04, 8));
    p.box('#b4babb', -0.5, 2.07, -0.3, 0.7, 0.3, 0.6).box('#1f2224', 0.2, 0.0, 1.0, 1.7, 0.025, 0.7);
    p.solid(0, 0, 2.05, 1.4, 2.2);
    return p;
  },
  /** Trolley with standing sheets. */
  sheets(p, cs) {
    p.box('#3a62ad', 0, 0.16, 0, 1.9, 0.05, 0.75);
    for (const a of [-0.9, 0.9])
      p.bar('#3a62ad', [a, 0.2, -0.3], [a, 1.35, 0], 0.022, 5)
        .bar('#3a62ad', [a, 0.2, 0.3], [a, 1.35, 0], 0.022, 5)
        .box('#1f2123', a * 0.8, 0, 0.28, 0.05, 0.16, 0.14)
        .box('#1f2123', a * 0.8, 0, -0.28, 0.05, 0.16, 0.14);
    p.bar('#3a62ad', [-0.9, 1.35, 0], [0.9, 1.35, 0], 0.022, 5);
    cs.forEach((c, i) => {
      const s = i % 2 ? 1 : -1,
        k = i >> 1;
      p.box(c, (((i * 3) % 5) - 2) * 0.05, 0.22, s * (0.2 + k * 0.028), 1.62 - (i % 3) * 0.2, 1.05 - (i % 4) * 0.1, 0.018, 0, s * -0.2);
    });
    p.solid(0, 0, 1.95, 0.8, 1.35);
    return p;
  },
  /** Cable drum under the ceiling with a socket hanging down. */
  reel(p, y = 3.4, drop = 1.15) {
    p.box('#2b2d2f', 0, y - 0.05, 0, 0.1, 0.6, 0.06)
      .rod('#e0a52c', 0, y - 0.2, 0, 0.16, 0.12, 'x', 12)
      .bar('#1f2123', [0.02, y - 0.35, 0.1], [0.04, y - drop, 0.12], 0.009, 4)
      .box('#1f2123', 0.04, y - drop - 0.16, 0.12, 0.09, 0.16, 0.07)
      .box('#e6e8e8', 0.04, y - drop - 0.12, 0.157, 0.06, 0.06, 0.004);
    return p;
  },
  boxes(p, list) {
    let y = 0;
    list.forEach(([w, h, d, r, c], i) => {
      p.box(c ?? '#b98f5c', 0, y, 0, w, h, d, r).box('#d9c79a', 0, y + h - 0.004, 0, w * 0.98, 0.006, 0.06, r);
      y += h;
    });
    p.solid(0, 0, list[0][0], list[0][2], y);
    return p;
  },
  bin(p, c = '#1f2123') {
    p.box(c, 0, 0.05, 0, 0.42, 0.62, 0.36, 0, 0, 0)
      .box('#17181a', 0, 0.6, 0, 0.5, 0.1, 0.44)
      .box('#e9e6da', 0.05, 0.62, 0.02, 0.05, 0.45, 0.02, 0.3, 0.2, 0.4)
      .box('#c9a26b', -0.08, 0.62, -0.05, 0.28, 0.2, 0.012, 0.6, 0.3);
    p.solid(0, 0, 0.46, 0.4, 0.75);
    return p;
  },
  dust(p, n, w, d, c = '#c9ab78') {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = Math.sqrt((i + 0.5) / n);
      p.box(c, Math.cos(a) * r * w, 0.04, Math.sin(a) * r * d, 0.05 + (i % 4) * 0.05, 0.006, 0.025 + (i % 3) * 0.03, i);
    }
    return p;
  },
};
/** Fills the floors that were left empty: wood workshop, CNC room, the middle of level 2, Makerspace 2. */
export function furnish(G, U) {
  const K = kit,
    C = clutter;
  // wood workshop: a joiner's bench in the middle, clamps, off-cuts, sawdust
  {
    const b = G.at(26.8, -15.2, PI / 2);
    b.box('#b98a50', 0, 0.78, 0, 2.0, 0.1, 0.8).box('#a07438', 0, 0.2, 0, 1.7, 0.05, 0.55);
    for (const a of [-1, 1]) for (const c of [-1, 1]) b.box('#a07438', a * 0.85, 0, c * 0.3, 0.1, 0.78, 0.1);
    K.vice(b.sub(-0.75, 0), 0, 0.28);
    for (let i = 0; i < 9; i++) b.cyl('#6b4a26', -0.8 + i * 0.2, 0.881, -0.3, 0.012, 0.003, 0.012, 5);
    b.box('#d8b98a', 0.2, 0.88, 0.05, 0.9, 0.05, 0.09, 0.1)
      .box('#d8b98a', 0.35, 0.93, 0.05, 0.09, 0.05, 0.6, 0.1)
      .box('#7a4a2f', -0.35, 0.88, -0.12, 0.26, 0.06, 0.07, 0.6)
      .box('#c9ced0', -0.3, 0.94, -0.12, 0.02, 0.05, 0.05, 0.6)
      .box('#c9ced0', 0.75, 0.88, -0.2, 0.42, 0.004, 0.11, 0.3)
      .box('#8a4a26', 0.96, 0.88, -0.27, 0.12, 0.03, 0.1, 0.3)
      .box('#f1ede3', 0.6, 0.88, 0.24, 0.3, 0.002, 0.21, -0.2);
    for (let i = 0; i < 6; i++) b.box('#c9a26b', -0.6 + i * 0.22, 0.25, 0, 0.12, 0.05 + (i % 3) * 0.05, 0.5, i * 0.1);
    b.solid(0, 0, 2.0, 0.8, 1);
    C.clamps(G.at(25.1, -19.08), 10);
    C.bin(G.at(18.6, -15.6, 0.2));
    const o = G.at(18.55, -12.45);
    for (let i = 0; i < 7; i++)
      o.box(
        i % 2 ? '#b98f56' : '#d0a870',
        -0.2 + (i % 4) * 0.12,
        0,
        -0.12 + (i >> 2) * 0.12,
        0.07,
        1.1 + ((i * 5) % 4) * 0.25,
        0.04,
        0,
        -0.08 + (i % 3) * 0.05,
        0.05 - (i % 3) * 0.05,
      );
    o.solid(0, 0, 0.7, 0.5, 1.4);
    G.at(27.9, -12.09).pic('hand', 0, 1.9, -0.02, 0.34, 0.44, PI).pic('noslip', 0.45, 1.9, -0.02, 0.34, 0.44, PI);
  }
  // CNC room: the router gets skirts, a hose, a drag chain and a controller; a closed mill, sheets, foam blocks
  {
    const p = G.at(39.6, -15.7);
    for (const f of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        p.box('#c3c9c8', -1.02 + i * 1.02, 0.16, f * 0.956, 0.94, 0.48, 0.012).box(
          '#4a5053',
          -1.02 + i * 1.02 + 0.36,
          0.38,
          f * 0.968,
          0.1,
          0.03,
          0.012,
        );
      p.box('#e8b22a', 0, 0.665, f * 0.962, 3.2, 0.03, 0.012);
    }
    p.pic('hand', -0.92, 0.42, 0.966, 0.22, 0.28).pic('eye', 0.1, 0.42, 0.966, 0.22, 0.28).pic('ear', 1.1, 0.42, 0.966, 0.22, 0.28);
    for (const a of [-1.55, 1.55])
      for (const b of [-0.9, 0.9]) p.cyl('#2b2d2f', a, 0.7, b, 0.03, 0.12, 0.03, 6).cyl(COL.red, a, 0.82, b, 0.045, 0.05, 0.045, 8);
    for (let i = 0; i < 40; i++) p.rb('#1f2123', -1.42 + i * 0.072, 0.87, -0.99, 0.062, 0.07, 0.08, 0.008);
    p.box('#c3c9cb', 1.4, 3.05, -0.9, 0.3, 0.5, 0.3);
    {
      const c = p.sub(2.4, -1.3);
      c.box('#b4babb', 0, 0.1, 0.004, 0.72, 1.75, 0.012)
        .box('#d5d9d9', 0, 0.12, 0.012, 0.68, 1.71, 0.012)
        .box('#2b2d2f', 0.27, 0.9, 0.03, 0.04, 0.16, 0.03)
        .pic('a4c', -0.12, 1.0, 0.022, 0.18, 0.25)
        .pic('hand', -0.12, 0.72, 0.022, 0.18, 0.23);
      for (let i = 0; i < 6; i++) c.box('#4a5053', 0, 0.2 + i * 0.05, 0.02, 0.44, 0.02, 0.006);
    }
    G.tape([
      [37.4, -14.1],
      [42, -14.1],
      [42, -16.6],
    ]);
    G.tape([
      [37.4, -14.1],
      [37.4, -17.4],
    ]);
    C.vmc(G.at(44.6, -18.3));
    K.cabinet(G.at(46.4, -18.85), COL.blue, 0.8, 1.1);
    G.at(46.4, -18.85).cyl('#e6e6e0', -0.2, 1.14, 0, 0.045, 0.2).box('#c9ced0', 0.15, 1.13, 0.05, 0.26, 0.08, 0.16, 0.3);
    C.sheets(G.at(36.9, -13.0), [COL.mdf, COL.ply, COL.mdf, '#d8b98a', '#e9e5da', COL.mdf, '#7fb4c9', COL.ply]);
    const f = G.at(52.1, -17.3);
    f.box('#b9935f', 0, 0, 0, 1.1, 0.12, 1.2);
    ['#7fb4d8', '#8fc0de', '#7fb4d8', '#e7a0b0'].forEach((c, i) =>
      f.box(c, (i % 2) * 0.05 - 0.02, 0.12 + i * 0.2, 0, 0.95 - i * 0.12, 0.19, 1.05 - i * 0.16, i * 0.05),
    );
    f.solid(0, 0, 1.1, 1.2, 1);
    C.bin(G.at(48.0, -12.5));
    const v = G.at(42.9, -13.0, 0.5);
    v.cyl('#2f6db4', 0, 0.12, 0, 0.22, 0.4, 0.22, 12)
      .cyl('#1f2123', 0, 0.52, 0, 0.23, 0.14, 0.17, 12)
      .box('#1f2123', 0, 0.03, 0, 0.42, 0.09, 0.42)
      .hose(
        '#2b2d2f',
        [
          [0.2, 0.35, 0],
          [0.55, 0.3, 0.1],
          [0.6, 0.06, 0.5],
          [0.1, 0.06, 0.75],
          [-0.4, 0.06, 0.6],
        ],
        0.03,
        10,
        5,
      )
      .solid(0, 0, 0.5, 0.5, 0.7);
    const w = G.at(42.9, -12.1);
    w.box('#9ba1a3', 0, 1.0, -0.01, 1.5, 0.8, 0.02).pic('wb1', 0, 1.4, -0.025, 1.44, 0.74, PI);
    const pr = G.at(52.2, -15.2);
    pr.box('#e9e9e4', 0, 0, 0, 0.6, 0.8, 1.2).box('#d8bf95', 0, 0.8, 0, 0.5, 0.03, 1);
    for (let i = 0; i < 9; i++) pr.box('#d8bf95', 0, 0.83, -0.42 + i * 0.105, 0.44, 0.08 + 0.12 * Math.abs(Math.sin(i * 0.7)), 0.1);
    pr.pic('a4b', -0.305, 0.5, 0, 0.24, 0.33, -PI / 2).solid(0, 0, 0.6, 1.2, 1);
  }
  {
    const s = G.at(43.4, -15.4, 0.04);
    for (const e of [-0.45, 0, 0.45]) s.box('#a07c4b', 0, 0, e, 1.9, 0.12, 0.1);
    for (let i = 0; i < 13; i++)
      s.box([COL.mdf, COL.mdf, '#b08a60'][i % 3], (((i * 3) % 5) - 2) * 0.006, 0.12 + i * 0.03, 0, 1.9, 0.027, 1.15);
    s.box('#f1ede3', 0.3, 0.512, 0.1, 0.42, 0.002, 0.3, 0.3)
      .box('#e0a52c', -0.5, 0.51, 0.2, 0.09, 0.05, 0.12, 0.6)
      .box('#2b2d2f', -0.2, 0.51, -0.25, 0.7, 0.012, 0.05, 0.2)
      .solid(0, 0, 1.95, 1.2, 0.5);
    G.tape([
      [44.6, -12.2],
      [44.7, -16.6],
      [48.6, -18.9],
    ]);
    G.tape([
      [47.4, -12.2],
      [47.4, -15.4],
      [51.2, -18.9],
    ]);
  }
  // level 2, by the stair: a plywood lattice shell on its base, the kind every batch builds once
  {
    const p = U.at(4.3, -18.7),
      R0 = 1.55,
      n = 12,
      m = 5,
      q = (i, j) => {
        const a = ((i + (j % 2) * 0.5) / n) * 2 * PI,
          f = (j / m) * 1.25,
          r = R0 * Math.cos(f * 0.92);
        return [Math.cos(a) * r, 0.14 + Math.sin(f) * 1.75, Math.sin(a) * r];
      };
    p.cyl('#e9e9e4', 0, 0, 0, R0 + 0.25, 0.1, R0 + 0.25, 24).cyl('#51489a', 0, 0.1, 0, R0 + 0.1, 0.015, R0 + 0.1, 24);
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++)
        if (!(j < 3 && (i === 2 || i === 3)))
          p.bar(i % 2 ? '#d8b98a' : '#c99f63', q(i, j), q(i, j + 1), 0.022, 3).bar(
            '#c99f63',
            q(i, j),
            q(i + (j % 2 ? 1 : -1), j + 1),
            0.022,
            3,
          );
    for (let i = 0; i < n; i++) p.bar('#8a5f33', q(i, m), q(i + 1, m), 0.03, 3);
    p.pic('a4b', 0, 0.75, R0 + 0.42, 0.26, 0.36, 0, -0.25)
      .cyl('#9ba1a3', 0, 0, R0 + 0.42, 0.015, 0.62, 0.015, 5)
      .cyl('#9ba1a3', 0, 0, R0 + 0.42, 0.14, 0.02, 0.14, 10)
      .solid(0, 0, 2.5, 2.5, 1.2);
    const d = U.at(10.6, -19.9, -0.7);
    d.box('#e6e3da', 0, 0.35, 0, 2.2, 1.6, 0.06);
    for (const e of [-1, 1]) d.box('#6d7376', e * 1.05, 0, 0, 0.05, 1.98, 0.05).box('#6d7376', e * 1.05, 0, 0, 0.06, 0.05, 0.5);
    d.pic('poster', -0.52, 1.35, 0.034, 0.95, 0.63)
      .pic('a4a', 0.25, 1.4, 0.034, 0.3, 0.42)
      .pic('a4c', 0.62, 1.38, 0.034, 0.3, 0.42)
      .pic('a4b', -0.75, 0.78, 0.034, 0.26, 0.36)
      .pic('wb1', 0.35, 0.75, 0.034, 1.1, 0.55)
      .pic('wb2', 0, 1.2, -0.034, 1.9, 0.95, PI);
    d.solid(0, 0, 2.2, 0.2, 1.9);
    C.boxes(U.at(12.3, -11.4, 0.3), [
      [0.7, 0.4, 0.5, 0],
      [0.5, 0.32, 0.4, 0.3],
    ]);
  }
  // Makerspace 2: drums of cable, a shared bench, a store of half-made robots, boxes, somebody's bed
  {
    for (const [x, z] of [
      [21.8, -27],
      [25.6, -30],
      [29.2, -29.8],
      [31, -33.4],
      [43.6, -26.2],
    ])
      C.reel(U.at(x, z));
    const b = K.bench(U.at(43.6, -26.4), 2.4, { paper: 'a4a' });
    K.drill(b, -0.75);
    K.vice(b, 0.95, 0.1);
    b.box('#e8762c', 0.05, 0.89, 0.05, 0.3, 0.12, 0.2, 0.3)
      .box('#2b2d2f', 0.3, 0.89, -0.2, 0.24, 0.2, 0.12)
      .box('#c9ced0', 0.45, 0.89, 0.25, 0.2, 0.03, 0.04, 0.5);
    {
      const s = K.rack(U.at(31.9, -24.4, PI / 2), 2.4, 0.5, [0.15, 0.8, 1.45], 1.9);
      for (let i = 0; i < 9; i++) {
        const c = ['#5a4ba6', '#e8762c', '#dfe3e3', '#2f6db4', '#86b94a', '#c2352b'][(i * 5) % 6],
          a = -0.85 + (i % 3) * 0.85,
          y = [0.17, 0.82, 1.47][Math.floor(i / 3)];
        if (i % 2) {
          s.box('#1f2123', a, y + 0.06, 0, 0.4, 0.1, 0.3).box(c, a, y + 0.16, 0, 0.3, 0.12, 0.24);
          for (const u of [-1, 1]) for (const v of [-0.12, 0.12]) s.rod('#2b2d2f', a + v, y + 0.07, u * 0.17, 0.07, 0.04, 'z', 8);
        } else s.box(c, a, y, 0, 0.56, 0.26, 0.38).box('#fbfaf5', a, y + 0.09, 0.193, 0.2, 0.09, 0.004);
      }
    }
    C.boxes(U.at(38.2, -29.9, 0.5), [
      [0.9, 0.5, 0.6, 0],
      [0.6, 0.4, 0.5, 0.25],
      [0.4, 0.25, 0.35, -0.2],
    ]);
    C.boxes(U.at(39.3, -29.2, -0.2), [[0.6, 0.45, 0.6, 0.1]]);
    C.bin(U.at(19.6, -29));
    C.bin(U.at(33.6, -23.2, 0.4), '#2f6db4');
    const m = U.at(24.9, -35.6, 0.25);
    m.box('#33506e', 0, 0.03, 0, 1.9, 0.07, 0.66)
      .box('#c9582a', 0.3, 0.1, 0, 1.25, 0.06, 0.6, 0.04)
      .box('#e9e6dc', -0.72, 0.1, 0, 0.32, 0.1, 0.46, 0.15)
      .box('#1f2123', -0.9, 0, 0.5, 0.3, 0.4, 0.18, 0.4);
    m.solid(0, 0, 1.9, 0.7, 0.3);
    // under the window: tool drawers. In front: a tube-frame electric cart without its floor
    [
      [25.7, '#5a4ba6'],
      [26.5, '#c2352b'],
      [27.3, '#5a4ba6'],
      [28.1, '#3a4042'],
    ].forEach(([x, c], i) => {
      const q = U.at(x, -22.82, PI);
      q.box(c, 0, 0.08, 0, 0.78, 0.8, 0.5).box('#2b2d2f', 0, 0, 0, 0.7, 0.08, 0.42).box('#c9a26b', 0, 0.88, 0, 0.8, 0.03, 0.54);
      for (let k = 0; k < 4; k++) q.box('#d4d8da', 0, 0.2 + k * 0.18, 0.255, 0.5, 0.016, 0.015);
      if (i % 2) q.cyl('#e6e6e0', 0.1, 0.91, 0, 0.06, 0.16).cyl('#c2352b', -0.15, 0.91, 0.05, 0.04, 0.12);
      else q.box('#e0a52c', 0, 0.91, 0, 0.34, 0.12, 0.2, 0.2).box('#2b2d2f', 0, 1.03, 0, 0.2, 0.05, 0.03, 0.2);
    });
    U.at(26.9, -22.82, PI).solid(0, 0, 3.3, 0.55, 0.95);
    {
      const k = U.at(27.3, -26.2, 1.1),
        t = '#3a62ad',
        bar = (a, c) => k.bar(t, a, c, 0.022, 5);
      for (const e of [-0.36, 0.36]) {
        bar([e, 0.24, -0.95], [e, 0.24, 0.95]);
        bar([e, 0.24, -0.5], [e, 0.85, -0.62]);
        bar([e, 0.24, 0.35], [e, 0.62, 0.5]);
      }
      for (const z of [-0.95, -0.3, 0.35, 0.95]) bar([-0.36, 0.24, z], [0.36, 0.24, z]);
      bar([-0.36, 0.85, -0.62], [0.36, 0.85, -0.62]);
      bar([-0.36, 0.62, 0.5], [0.36, 0.62, 0.5]);
      k.box('#1f2123', 0, 0.28, -0.42, 0.44, 0.05, 0.4)
        .box('#1f2123', 0, 0.3, -0.6, 0.44, 0.5, 0.05, 0, -0.18)
        .box('#e0762c', 0, 0.26, -0.8, 0.4, 0.16, 0.24)
        .bar('#c9ced0', [0, 0.45, 0.75], [0, 0.72, 0.36], 0.015, 5)
        .rod('#1f2123', 0, 0.73, 0.34, 0.13, 0.025, 'z', 12);
      for (const a of [-1, 1])
        for (const z of [-0.7, 0.72])
          k.rod('#1f2123', a * 0.5, 0.19, z, 0.19, 0.08, 'x', 14).rod('#c9ced0', a * 0.545, 0.19, z, 0.1, 0.01, 'x', 8);
      k.box('#2f7a4f', 0.2, 0.28, 0.1, 0.16, 0.03, 0.12)
        .hose(
          '#c2352b',
          [
            [0.2, 0.3, 0.1],
            [0.05, 0.4, -0.2],
            [0.1, 0.42, -0.7],
          ],
          0.008,
          6,
          3,
        )
        .solid(0, 0, 1.1, 2, 0.6);
    }
    // a rocket on trestles and a drone on a table top
    const r = U.at(18.3, -28.2, 1.25);
    for (const a of [-0.85, 0.85]) {
      r.box('#c9a26b', a, 0.72, 0, 0.07, 0.06, 0.6);
      for (const u of [-1, 1]) for (const v of [-1, 1]) r.bar('#c9a26b', [a, 0.74, u * 0.22], [a + v * 0.2, 0, u * 0.3], 0.02, 4);
    }
    r.rod('#f0f0ec', 0, 0.9, 0, 0.1, 2.4, 'x', 14)
      .rod('#c2352b', -0.75, 0.9, 0, 0.103, 0.3, 'x', 14)
      .rod('#5a4ba6', 0.55, 0.9, 0, 0.103, 0.12, 'x', 14)
      .bar('#c2352b', [1.2, 0.9, 0], [1.38, 0.9, 0], 0.085, 10)
      .bar('#c2352b', [1.38, 0.9, 0], [1.5, 0.9, 0], 0.05, 10);
    for (const a of [0, 2.09, 4.19]) r.box('#2b2d2f', -1.05, 0.9 + Math.cos(a) * 0.17 - 0.09, Math.sin(a) * 0.17, 0.26, 0.18, 0.012, 0, a);
    r.solid(0, 0, 2.7, 0.65, 1);
    const cord = [
      [21, 0.05, -28.6],
      [21.8, 0.05, -29.2],
      [22.6, 0.05, -28.6],
      [24.4, 0.05, -28.7],
      [26, 0.05, -28.4],
      [27.6, 0.05, -28.9],
      [28.4, 0.05, -28.2],
      [29.4, 0.05, -26.3],
    ];
    U.at(0, 0)
      .hose('#e0762c', cord, 0.012, 34, 3)
      .box('#f0f0ec', 21, 0.04, -28.6, 0.42, 0.05, 0.08, 0.4)
      .box('#1f2123', 21.1, 0.09, -28.6, 0.06, 0.05, 0.06, 0.4);
  }
}
