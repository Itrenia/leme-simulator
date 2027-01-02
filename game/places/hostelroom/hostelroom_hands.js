// Your half of the twin room, for the hands: curtains, a sash window, sliding wardrobe doors, three drawers with things in them, a lamp, a fan on a cord,
// a bed one lies on, pillows, paper balls and a bin, a guitar with six real strings, a door leaf, a light switch. Drawn in the frame of the block (see hostelroom.js).
import * as T from '../../engine/three.module.min.js';
import { Build, painted, slab } from '../../engine/kit.js';
import { closeup, gain, once, around, say, sheet, inspect, reading, type, clamp, pick } from '../centre/centre_close.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  PI = Math.PI,
  game = () => globalThis.__leme;
const WOOD = '#c89f6c',
  PALE = '#ddc49a',
  STEEL = '#aeb5b8',
  BLACK = '#1c1e20',
  RUST = '#cb5a28',
  DARK = '#363c40';

// ---- one plucked string: noise that runs round and loses its edge (worked out once per pitch)
let ear = null;
function pluck(m, vel = 0.8, late = 0) {
  const G = game(),
    A = G?.audio;
  if (!A?.ac || A.ac.state !== 'running' || G.S?.mute) return;
  const ac = A.ac;
  if (ear?.ac !== ac) ear = { ac, b: {} };
  const sr = 22050;
  let b = ear.b[m];
  if (!b) {
    const f = 440 * 2 ** ((m - 69) / 12),
      n = Math.round(sr / f),
      len = Math.floor(sr * 2.4),
      d = (b = ear.b[m] = ac.createBuffer(1, len, sr)).getChannelData(0),
      r = new Float32Array(n);
    let q = 0;
    for (let i = 0; i < n; i++) {
      q += (Math.random() * 2 - 1 - q) * 0.62;
      r[i] = q;
    }
    const k = 0.9965 - Math.max(0, m - 52) * 0.00012;
    for (let i = 0, p = 0; i < len; i++) {
      const j = (p + 1) % n;
      d[i] = r[p];
      r[p] = (r[p] + r[j]) * 0.5 * k;
      p = j;
    }
    for (let i = 0; i < 900; i++) d[len - 1 - i] *= i / 900;
  }
  const s = ac.createBufferSource(),
    g = ac.createGain(),
    lp = ac.createBiquadFilter(),
    t = ac.currentTime + late;
  s.buffer = b;
  lp.type = 'lowpass';
  lp.frequency.value = 1500 + vel * 3200;
  g.gain.value = 0.5 * vel;
  s.connect(lp);
  lp.connect(g);
  g.connect(A.out);
  s.start(t);
  s.onended = () => g.disconnect();
}
const OPEN = [40, 45, 50, 55, 59, 64],
  CH = { Em: [0, 2, 2, 0, 0, 0], C: [-1, 3, 2, 0, 1, 0], G: [3, 2, 0, 0, 0, 3], D: [-1, -1, 0, 2, 3, 2], Am: [-1, 0, 2, 2, 1, 0] };

export default function (ctx, { h, xl, xr, F, C, wall, parts, roomLamp, balls: BALLS }) {
  const low = ctx.low,
    gloss = painted({ roughness: 0.42 }, 0.1),
    soft = painted({ roughness: 0.8 }, 0.1),
    H = () => ctx.hands,
    snd = (n, at, v = 0.8, p = 1) => ctx.hands?.sound?.(n, at, v, p),
    at = (x, y, v) => {
      const p = h.at(x, v, 0);
      return [p[0], h.y + y, p[2]];
    },
    put = (m, x, y, v, ry = 0) => {
      m.position.set(x, y, -v);
      m.rotation.y = ry;
      h.g.add(m);
      return m;
    },
    mk = (f, mat = gloss) => {
      const b = new Build();
      f(b);
      return b.mesh(mat);
    },
    api = () => game()?.api,
    here = (P) => Math.abs(P.y - h.y) < 1.6;
  const dar = () => around(...at(xl + 1, F, 1.2), 5, (f) => f.o.name === 'Darren')[0];

  // ================================================================ window: the third pane runs over the second
  {
    const p = parts.sash;
    p.position.z = -0.285;
    ctx.slider({
      mesh: p,
      axis: '-x',
      min: 0,
      max: 0.93,
      mass: 6,
      name: 'window',
      verb: 'slide',
      stuff: 'glass',
      on: {
        change: (v, q, a) => {
          const o = v > 0.5;
          if (o === !!p.userData.o) return;
          p.userData.o = o;
          if (!o || !a) return;
          snd('whoosh', at(6.3, 1.7, 0.3), 0.5, 0.6);
          sway = 1;
          if (once(a, 'hrwin')) {
            gain(a, 'hrwin', { sanity: 4 });
            a.toast(
              pick([
                'Warm air, cut grass, and somebody practising the same song again.',
                'You can see the timber houses from here. Four hundred joints, no nails, and yours needs glue.',
                'A plane goes over. The glass agrees with it.',
              ]),
              4,
            );
          }
        },
      },
    });
  }
  let sway = 0;
  // ---- curtains: the leading edge is what one holds, the cloth behind it opens like an accordion
  const drawn = [0, 0];
  for (const s of [0, 1]) {
    const x0 = s ? 8.42 : 4.08,
      d = s ? -1 : 1,
      a0 = s ? 0.47 : 0.47,
      n = low ? 40 : 110,
      cols = ['#5b7f86', '#628892'],
      body = mk(
        (b) =>
          b
            .surface('fabric')
            .sheet(
              cols[s],
              new T.Matrix4(),
              n,
              low ? 4 : 12,
              (u, v, o) => o.set(u, -v * 2.02, Math.sin(u * PI * 18) * 0.034 * (0.55 + 0.45 * v) + Math.sin(u * 23 + v * 3) * 0.006 * v),
              { both: true },
            ),
        soft,
      ),
      lead = mk((b) => {
        b.surface('fabric')
          .sheet(
            '#527680',
            new T.Matrix4(),
            low ? 6 : 14,
            low ? 3 : 10,
            (u, v, o) => o.set((u - 0.5) * 0.11, -v * 2.03, Math.sin(u * PI) * 0.03),
            { both: true },
          )
          .surface('metal');
        b.add(new T.TorusGeometry(0.02, 0.004, 6, 16), STEEL, 0, 0.012, 0, PI / 2);
      }, soft);
    put(body, x0, 2.5, 0.43);
    put(lead, x0 + d * a0, 2.5, 0.43);
    const set = (v) => {
      body.scale.x = d * (a0 + v);
      body.scale.z = 1.25 - 0.55 * (v / 1.7);
      drawn[s] = v;
    };
    set(0);
    ctx.slider({
      mesh: lead,
      axis: s ? '-x' : 'x',
      min: 0,
      max: 1.68,
      mass: 2,
      name: 'curtain',
      verb: 'pull',
      stuff: 'cloth',
      save: 'hr-cur' + s,
      on: {
        change: (v, q, a) => {
          set(v);
          if (a && drawn[0] > 1.5 && drawn[1] > 1.5 && a.hour % 24 > 6 && a.hour % 24 < 19 && once(a, 'hrdark')) {
            gain(a, 'hrdark', { sanity: 2 });
            a.toast('Dark at noon. The architect of this room is asleep.', 2.6);
          }
        },
      },
    });
    ctx.update((dt, t) => {
      if (!h.g.visible) return;
      const k = parts.sash.userData.o ? 1 : 0;
      sway += (k * 0.45 - sway) * Math.min(1, dt * 0.8);
      body.rotation.x = lead.rotation.x = Math.sin(t * 1.7 + s) * 0.03 * sway - sway * 0.05;
    });
  }

  // ================================================================ wardrobe: two doors that slide past each other. Open one and look at what there is to wear
  {
    const WX = xr - 0.592;
    let open = false,
      asked = 0;
    const door = (i) =>
        mk((b) => {
          b.surface('timber')
            .rbox(i ? '#d9bf94' : PALE, 0, 0, 0, 0.018, 1.95, 0.425, 0.004)
            .surface('metal')
            .rbox(STEEL, -0.018, 0.92, i ? -0.15 : 0.15, 0.014, 0.2, 0.022, 0.006);
        }),
      look = async () => {
        const a = api();
        if (!a || game().mode !== 'walk' || performance.now() - asked < 1500) return;
        asked = performance.now();
        ctx.hands?.letGo?.();
        if (once(a, 'hrshirt')) {
          gain(a, 'hrshirt', { sanity: 3 });
          a.toast('Eleven T-shirts. Ten are black. The jury can tell them apart.', 3);
        }
        try {
          await a.wardrobe();
        } finally {
          asked = performance.now();
        }
      };
    const v0 = [4.215, 4.625],
      D = [0, 1].map((i) => {
        const m = put(door(i), WX - i * 0.026, 0.1, v0[i]);
        return ctx.slider({
          mesh: m,
          axis: i ? 'z' : '-z',
          min: 0,
          max: 0.4,
          mass: 9,
          name: 'wardrobe',
          verb: 'open',
          stuff: 'wood',
          on: {
            change: (v) => {
              const o = v > 0.3 || D?.[1 - i]?.value > 0.3;
              if (o && !open) {
                open = true;
                setTimeout(look, 380);
              }
              if (v < 0.12 && !(D?.[1 - i]?.value > 0.12)) open = false;
            },
          },
        });
      });
    const rail = mk((b) => b.surface('metal').box(STEEL, 0, 0, 0, 0.06, 0.016, 0.86).box(STEEL, 0, 1.985, 0, 0.06, 0.02, 0.86));
    put(rail, WX - 0.012, 0.08, 4.42);
    const cloth = new T.Mesh(
      new T.BoxGeometry(0.4, 0.9, 0.78),
      new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
    );
    put(cloth, xr - 0.3, 1.4, 4.42);
    ctx.button({
      mesh: cloth,
      travel: 0,
      sound: 'cloth',
      name: 'clothes',
      verb: 'look through',
      when: () => open,
      on: {
        press: () => {
          look();
        },
      },
    });
  }

  // ================================================================ three drawers under your desk
  {
    const X = xr - 0.03,
      v = 0.62,
      sh = mk((b) => {
        b.surface('timber');
        for (const s of [-1, 1]) b.box(WOOD, -0.22, 0, s * 0.187, 0.44, 0.66, 0.018);
        b.box(WOOD, -0.012, 0, 0, 0.02, 0.66, 0.36).box(WOOD, -0.22, 0, 0, 0.44, 0.02, 0.36);
      });
    put(sh, X, F, v);
    const N = [
      ['drawer', 0.16],
      ['drawer', 0.16],
      ['drawer', 0.19],
    ];
    let y = F + 0.03;
    const Y = [];
    for (let i = 2; i >= 0; i--) {
      Y[i] = y;
      const hh = [0.19, 0.19, 0.22][i],
        m = mk((b) => {
          b.surface('timber')
            .rbox(PALE, 0, 0, 0, 0.02, hh - 0.012, 0.35, 0.004)
            .box('#e6d3ae', 0.2, 0.012, 0, 0.38, 0.008, 0.32)
            .box('#e6d3ae', 0.385, 0.012, 0, 0.01, hh * 0.6, 0.32);
          for (const s of [-1, 1]) b.box('#e6d3ae', 0.2, 0.012, s * 0.158, 0.38, hh * 0.6, 0.01);
          b.surface('metal').rbox(DARK, -0.018, hh - 0.055, 0, 0.018, 0.014, 0.13, 0.005);
        });
      put(m, xr - 0.485, y, v);
      ctx.slider({
        mesh: m,
        axis: '-x',
        min: 0,
        max: 0.32,
        mass: 3 + i,
        name: ['top drawer', 'middle drawer', 'bottom drawer'][i],
        stuff: 'wood',
        save: 'hr-dr' + i,
      });
      void N;
      y += hh;
    }
    const in3 = (i, d, w) => at(xr - 0.485 + d, Y[i] + 0.022, v + w); // d = into the drawer
    // top: a stress ball that was a competition gift, and the letter
    {
      const m = mk(
        (b) =>
          b.ball('#e6b04a', 0, 0.034, 0, 0.034, 24).tube(
            '#1c1e20',
            [
              [-0.012, 0.05, 0.03],
              [0, 0.044, 0.0335],
              [0.012, 0.05, 0.03],
            ],
            0.0016,
            { seg: 5 },
          ),
        soft,
      );
      ctx.thing({
        mesh: m,
        at: in3(0, 0.12, -0.08),
        shape: 'ball',
        mass: 0.08,
        bounce: 0.75,
        kind: 'ball',
        stuff: 'foam',
        name: 'stress ball',
        useText: 'Squeeze',
        use: async (a, t) => {
          snd('foam', null, 1, 1.5);
          t.mesh.scale.set(1.25, 0.6, 1.25);
          setTimeout(() => t.mesh.scale.set(1, 1, 1), 180);
          sq++;
          if (sq === 8 && gain(a, 'squeeze', { sanity: 4 })) a.toast('Eight squeezes. The ball now also has a deadline.', 2.6);
        },
      });
      let sq = 0;
    }
    {
      const t = sheet(ctx, {
        at: in3(0, 0.24, 0.05),
        r: h.r + 0.3,
        w: 0.13,
        h: 0.18,
        kind: 'paper',
        name: 'note from Ma',
        useText: 'Read',
        back: 300,
        draw: (g, w, q) => {
          g.fillStyle = '#fbf6e6';
          g.fillRect(0, 0, w, q);
          g.strokeStyle = '#b9cfe0';
          g.lineWidth = 1.5;
          for (let i = 1; i < 12; i++) {
            g.beginPath();
            g.moveTo(0, (i * q) / 12);
            g.lineTo(w, (i * q) / 12);
            g.stroke();
          }
          type(
            g,
            w * 0.09,
            q * 0.06,
            w * 0.84,
            [
              ['Boy ah,', w * 0.085, 700, '#26459a', 1.3],
              ['I put $5 for emergency. Emergency is rice, not glue.', w * 0.075, 600, '#26459a', 1.35],
              ['Sleep. The building will not run away.', w * 0.075, 600, '#26459a', 1.6],
              ['Ma', w * 0.09, 700, '#26459a', 1.7],
            ],
            '"Segoe Print", "Comic Sans MS", cursive',
          );
        },
        use: async (a, q) => {
          q.mesh.visible = false;
          try {
            await inspect(ctx, a, { title: 'Note from Ma', canvas: q.canvas, w: 0.13, h: 0.18 });
          } finally {
            q.mesh.visible = true;
          }
          if (!a.flag('hrMa')) {
            a.flag('hrMa', 1);
            a.fx({ cash: 5, sanity: 6 });
            a.toast('There is a $5 note stuck to the back.', 3);
          } else gain(a, 'hrma', { sanity: 2 });
        },
      });
      void t;
    }
    // middle: a penknife, a glue stick; bottom: emergency noodles, dry
    {
      const m = mk((b) =>
        b
          .surface('plastic')
          .rbox('#e6b04a', 0, 0, 0, 0.024, 0.014, 0.14, 0.005)
          .surface('metal')
          .box('#d5dadb', 0, 0.006, 0.09, 0.009, 0.0012, 0.05),
      );
      ctx.thing({
        mesh: m,
        at: in3(1, 0.14, 0.02),
        r: h.r + 0.4,
        mass: 0.06,
        kind: 'knife',
        stuff: 'plastic',
        name: 'penknife',
        useText: 'Click',
        use: async () => {
          snd('click', null, 0.9, 1.4);
          setTimeout(() => snd('click', null, 0.7, 1.7), 90);
        },
      });
      const g = mk((b) =>
        b
          .surface('plastic')
          .lathe(
            '#f4f2ea',
            [
              [0, 0],
              [0.013, 0],
              [0.013, 0.062],
              [0, 0.062],
            ],
            0,
            0,
            0,
          )
          .lathe(
            '#c33b2b',
            [
              [0, 0.062],
              [0.0135, 0.062],
              [0.0135, 0.086],
              [0.011, 0.09],
              [0, 0.09],
            ],
            0,
            0,
            0,
          ),
      );
      ctx.thing({ mesh: g, at: in3(1, 0.25, -0.07), shape: 'cyl', mass: 0.04, kind: 'pen', stuff: 'plastic', name: 'glue stick' });
    }
    {
      const m = mk((b) =>
        b
          .surface('paper')
          .lathe(
            '#e9e5da',
            [
              [0, 0],
              [0.036, 0],
              [0.047, 0.098],
              [0.049, 0.1],
            ],
            0,
            0,
            0,
            { seg: 28 },
          )
          .lathe(
            '#c33b2b',
            [
              [0.0385, 0.018],
              [0.0465, 0.082],
            ],
            0,
            0,
            0,
            { seg: 28 },
          )
          .lathe(
            '#f4e7c0',
            [
              [0, 0.101],
              [0.05, 0.101],
              [0.05, 0.103],
              [0, 0.104],
            ],
            0,
            0,
            0,
            { seg: 28 },
          ),
      );
      ctx.thing({
        mesh: m,
        at: in3(2, 0.17, 0),
        shape: 'cyl',
        mass: 0.09,
        kind: 'pack',
        stuff: 'paper',
        name: 'emergency noodles',
        useText: 'Crunch',
        use: async (a) => {
          snd('paper', null, 0.8);
          snd('snap', null, 0.6);
          if (gain(a, 'drynoodle', { energy: 6, sanity: -1 })) a.toast('You eat them dry, with the powder, standing. Nobody saw.', 3);
          else a.toast('That was the last pack for today.', 2);
        },
      });
    }
  }
  // desk: thin top one can put things on
  h.solid(xr - 0.31, 1.15, 0.62, 1.4, 0.7, 0.735);
  h.solid(xr - 0.24, 0.42, 0.44, 0.03, 0, 0.7);
  h.solid(xr - 0.24, 0.82, 0.44, 0.03, 0, 0.7);

  // ================================================================ lamp and light switch
  {
    const base = mk((b) =>
      b
        .surface('metal')
        .cyl(RUST, 0, 0, 0, 0.075, 0.018, 0.07, 28)
        .bar(RUST, [0, 0.015, 0], [-0.07, 0.285, -0.0], 0.008, 10)
        .ball(RUST, -0.07, 0.285, 0, 0.014, 14)
        .bar(RUST, [-0.07, 0.285, 0], [-0.19, 0.41, 0], 0.008, 10),
    );
    put(base, xr - 0.17, 0.735, 1.6);
    const head = mk((b) =>
      b
        .surface('metal')
        .lathe(
          RUST,
          [
            [0.012, 0.075],
            [0.024, 0.07],
            [0.034, 0.045],
            [0.08, -0.04],
            [0.078, -0.04],
            [0.032, 0.042],
            [0, 0.06],
          ],
          0,
          0,
          0,
          { seg: 30 },
        )
        .ball(RUST, 0, 0.07, 0, 0.016, 14),
    );
    put(head, xr - 0.365, 1.115, 1.6);
    head.rotation.z = 0.25;
    head.updateMatrix();
    parts.bulb.position.set(xr - 0.372, 1.085, -1.6);
    parts.bulb.scale.setScalar(0.62);
    const flip = (v) => {
      parts.bulb.visible = !!v;
      parts.deskLamp.power = v ? 5 : 0;
    };
    ctx.button({
      mesh: head,
      axis: '-y',
      travel: 0.008,
      toggle: true,
      sound: 'click',
      name: 'desk lamp',
      verb: 'switch',
      save: 'hr-lamp',
      on: { change: (v) => flip(v) },
    });
  }
  {
    const m = mk((b) => b.surface('plastic').rbox('#f4f4f0', 0, -0.06, 0, 0.12, 0.12, 0.012, 0.005));
    put(m, 7.5, 1.28, 4.842);
    const r = mk((b) => b.surface('plastic').rbox('#ffffff', 0, -0.028, 0, 0.05, 0.056, 0.012, 0.004, 0, 0.12));
    put(r, 7.5, 1.28, 4.832, PI);
    const P0 = roomLamp.power,
      set = (on) => {
        roomLamp.power = on ? P0 : 0;
        parts.tube.material.color.set(on ? '#fff4dd' : '#8f8c84');
      };
    ctx.button({
      mesh: r,
      axis: '-z',
      travel: 0.004,
      toggle: true,
      value: 1,
      sound: 'click',
      name: 'room light',
      verb: 'switch',
      on: {
        change: (v, q, a) => {
          set(v);
          if (!v && a) {
            const f = dar();
            if (f && a.hour < 23) say(f, pick(['Eh. I am still here.', 'Dark mode. Nice.', 'Hello? I exist.']), 'talk', 2.2);
          }
        },
      },
    });
  }

  // ================================================================ fan: pull the cord, four times round
  {
    let s = 1,
      sp = 6;
    const m = mk((b) => b.bar('#e8e8e4', [0, 0.02, 0], [0, 0.42, 0], 0.0022, 5).ball(RUST, 0, 0, 0, 0.022, 16)),
      hit = new T.Mesh(
        new T.BoxGeometry(0.09, 0.34, 0.09),
        new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
      );
    hit.position.y = 0.1;
    m.add(hit);
    put(m, xr - 0.4, 1.62, 1.06);
    ctx.button({
      mesh: m,
      axis: '-y',
      travel: 0.05,
      sound: 'click',
      name: 'fan cord',
      verb: 'pull',
      on: {
        press: (q, a) => {
          s = (s + 1) % 4;
          if (s === 3 && a) {
            for (const b of BL)
              if (!b.held && !b.gone && Math.random() < 0.7) {
                b.wake?.();
                b.throw?.([
                  Math.sin(h.r) * 0.8 - Math.cos(h.r) * (0.5 + Math.random()),
                  0.7,
                  Math.cos(h.r) * 0.6 + Math.sin(h.r) * Math.random(),
                ]);
              }
            if (once(a, 'hrfan')) a.toast('Speed three. Loose paper has opinions about it.', 2.6);
          }
        },
      },
    });
    ctx.update((dt) => {
      if (!h.g.visible) return;
      sp += ([0, 7, 14, 26][s] - sp) * Math.min(1, dt * 1.4);
      parts.fan.rotation.z -= dt * sp;
    });
  }

  // ================================================================ paper balls, a bin, two pillows
  const BL = [];
  {
    const geo = new T.IcosahedronGeometry(0.045, low ? 1 : 3),
      p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = V().fromBufferAttribute(p, i),
        k = 1 + 0.16 * Math.sin(v.x * 170 + v.y * 90) * Math.sin(v.z * 150 - v.y * 60);
      p.setXYZ(i, v.x * k, v.y * k, v.z * k);
    }
    geo.computeVertexNormals();
    const mat = new T.MeshStandardMaterial({ color: '#efe6c4', roughness: 0.9 });
    for (let i = 0; i < BALLS.length; i++) {
      const m = new T.Mesh(geo, mat);
      m.castShadow = !low;
      BL.push(
        ctx.thing({
          mesh: m,
          at: at(BALLS[i][0], F + 0.045, BALLS[i][1]),
          shape: 'ball',
          size: [0.09, 0.09, 0.09],
          mass: 0.03,
          bounce: 0.35,
          kind: 'paperball',
          stuff: 'paper',
          name: 'crumpled trace',
          back: 90,
          on: { person: (f) => say(f, pick(['Eh!', 'Is this a pin-up?', 'I will throw it back. With a rock in it.']), 'startled', 2) },
        }),
      );
    }
    const bx = 5.12,
      bv = 2.2,
      q = mk((b) =>
        b.surface('metal').lathe(
          '#6b7276',
          [
            [0, 0],
            [0.115, 0],
            [0.14, 0.3],
            [0.143, 0.302],
            [0.138, 0.302],
            [0.112, 0.008],
            [0, 0.006],
          ],
          0,
          0,
          0,
          { seg: 30 },
        ),
      );
    put(q, bx, F, bv);
    {
      const o = at(bx, F, bv);
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3,
          x = o[0] + Math.cos(a) * 0.13,
          z = o[2] + Math.sin(a) * 0.13;
        ctx.box(x - 0.014, x + 0.014, z - 0.014, z + 0.014, h.y, h.y + F + 0.29);
      }
      let n = 0,
        last = 0;
      ctx.slot({
        at: [o[0], o[1] + 0.02, o[2]],
        r: 0.2,
        accepts: 'paperball',
        max: 9,
        step: [0, 0.022, 0],
        ring: false,
        name: 'the bin',
        sound: 'paper',
        on: {
          put: (t, a) => {
            const P = game().P,
              d = Math.hypot(P.x - o[0], P.z - o[2]),
              t1 = performance.now();
            if (d < 1.1) return;
            n = t1 - last < 9000 ? n + 1 : 1;
            last = t1;
            snd('metal', o, 0.7, 1.5);
            if (n >= 3) {
              a.sfx('perfect');
              a.toast(`${n} in a row. ${d.toFixed(1)} m.`, 1.8);
              if (gain(a, 'hrbin', { sanity: 5 })) say(dar(), 'Why are you good at this and not at sleeping?', 'laugh', 2.4);
            } else a.toast(`From ${d.toFixed(1)} m.`, 1.4);
          },
        },
      });
    }
  }
  {
    const pil = (c, seed) =>
      mk((b) => b.surface('fabric').pillow(c, 0, 0, 0, 0.56, 0.15, 0.37, { sag: 0.02, wrinkle: 0.02 + seed * 0.004 }), soft);
    for (const [c, x, v, r, i] of [
      ['#cfd0cc', xr - 0.47, 2.27, 0.1, 0],
      ['#b9bfae', xr - 0.42, 2.72, -0.5, 1],
    ])
      ctx.thing({
        mesh: pil(c, i),
        at: at(x, 0.515, v),
        r: h.r + r,
        size: [0.54, 0.14, 0.35],
        mass: 0.5,
        kind: 'pillow',
        stuff: 'cloth',
        name: 'pillow',
        hold: { at: [0, 1.12, 0.36] },
        back: 120,
        on: {
          person: (f) => {
            const a = api();
            say(f, pick(['Pillow?! At this hour?', 'You want war. Okay.', 'I am compiling. The pillow compiles too.']), 'startled', 2.2);
            if (a) gain(a, 'pillow', { sanity: 4 });
          },
        },
      });
  }

  // ================================================================ your bed
  {
    const bx = xr - 0.475,
      bv = 2.98;
    const nap = async (s, a) => {
      const n = a.flag('hrNap')?.d === a.S.week * 5 + a.S.day ? a.flag('hrNap').n : 0,
        late = a.hour >= 19 || a.hour < 6,
        w = await a.ask('Your bed', late ? 'It knows your shape. It is very good at its job.' : 'Just five minutes, you say.', [
          ...(late ? [['Sleep for the night', 'sleep', { lead: 'sleep' }]] : []),
          ['Five minutes', 35],
          ['Be honest: forty', 40],
          ['Only lie here', 0],
          ...(late ? [] : [['Sleep until tomorrow', 'sleep']]),
        ]);
      if (w === 'sleep') {
        ctx.hands.stand();
        setTimeout(() => game()?.act2?.('sleep'), 60);
        return;
      }
      if (!w) {
        if (gain(a, 'lie', { sanity: 2 })) a.toast('The ceiling has one crack. It is shaped like your site.', 2.8);
        return;
      }
      await a.fade(() => {
        a.pass(w, false);
        a.fx(n ? { energy: 5 } : { energy: 11, sanity: 3 });
        a.flag('hrNap', { d: a.S.week * 5 + a.S.day, n: n + 1 });
      });
      a.toast(
        n ? 'This is no longer rest. This is hiding.' : w === 35 ? 'You blink. 35 minutes gone.' : '40 minutes. Honesty pays, slightly.',
        3,
      );
    };
    let busy = false;
    const s = ctx.seat({
      at: at(bx, F, bv),
      h: h.h(PI),
      height: 0.5,
      kind: 'bed',
      name: 'your bed',
      verb: 'lie down',
      on: {
        sit: (q, a) => {
          for (const w of [80, 260]) setTimeout(() => snd('squeak', at(bx, 0.4, bv), 0.4, 0.7), w);
          setTimeout(async () => {
            if (busy || ctx.hands.seat !== q || game().mode !== 'walk') return;
            busy = true;
            try {
              await nap(q, a);
            } finally {
              busy = false;
            }
          }, 1100);
        },
      },
    });
    void s;
    const poly = (d) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) => h.w(bx + i * (0.475 - d), 2.95 + j * (1 - d)));
    ctx.floor(poly(0), h.y + 0.5, { ceil: h.y + C - 0.02 });
    ctx.floor(
      poly(0).map((p, i) => h.w(xl + 0.475 + [-1, 1, 1, -1][i] * 0.475, 2.95 + [-1, -1, 1, 1][i])),
      h.y + 0.5,
      { ceil: h.y + C - 0.02 },
    );
    let air = 0,
      hops = 0;
    ctx.update((dt, t, P) => {
      if (!h.g.visible || !here(P) || P.y < h.y + 0.3) {
        air = 0;
        return;
      }
      if (P.air) {
        air = Math.max(air, P.y);
        return;
      }
      if (air > h.y + 0.9) {
        hops++;
        const o = [P.x, P.y, P.z];
        snd('squeak', o, 0.9, 0.6 + Math.random() * 0.2);
        snd('foam', o, 0.9, 0.5);
        if (hops === 5) {
          const a = api();
          if (a && gain(a, 'bedjump', { sanity: 4 })) {
            const f = dar();
            f
              ? say(f, 'You are twenty-three years old.', 'talk', 2.6)
              : a.toast('Somebody below knocks on their ceiling with a broom.', 2.8);
          }
        }
      }
      air = 0;
    });
  }

  // ================================================================ the right leaf of the door, a chair on castors, the aircon remote
  {
    const m = mk((b) => {
      b.surface('timber').rbox(PALE, 0, 0, 0.5, 0.045, 2.08, 1.0, 0.006).surface('metal');
      for (const s of [-1, 1])
        b.bar(STEEL, [s * 0.022, 0.98, 0.9], [s * 0.065, 0.98, 0.9], 0.009, 8).bar(
          STEEL,
          [s * 0.065, 0.98, 0.9],
          [s * 0.065, 0.98, 0.78],
          0.009,
          8,
        );
    });
    put(m, 7.23, F, 4.86);
    const s = h.solid(7.23, 4.36, 0.05, 1, 0, 2.1, true);
    ctx.hinge({
      mesh: m,
      axis: 'y',
      min: -1.55,
      max: 0,
      value: 0,
      mass: 20,
      solid: s,
      name: 'your door',
      on: { close: () => {}, open: () => {} },
    });
  }
  {
    const m = new T.Group(),
      b = mk((q) => {
        q.surface('fabric')
          .rbox('#2c3134', 0, 0.42, 0, 0.46, 0.065, 0.44, 0.028)
          .sheet(
            '#2c3134',
            new T.Matrix4(),
            low ? 10 : 24,
            low ? 6 : 14,
            (u, v, o) => {
              const a = (u - 0.5) * 1.25;
              o.set(Math.sin(a) * 0.36, 0.56 + v * 0.44, -0.235 + (1 - Math.cos(a)) * 0.24 - v * 0.05);
            },
            { both: true },
          )
          .surface('metal')
          .bar(DARK, [0, 0.44, -0.18], [0, 0.72, -0.245], 0.014, 10)
          .cyl(STEEL, 0, 0.1, 0, 0.022, 0.32, 0.022, 14);
        for (let i = 0; i < 5; i++) {
          const a = i * 1.2566;
          q.bar(DARK, [0, 0.12, 0], [Math.sin(a) * 0.25, 0.075, Math.cos(a) * 0.25], 0.015, 8).ball(
            BLACK,
            Math.sin(a) * 0.25,
            0.028,
            Math.cos(a) * 0.25,
            0.028,
            12,
          );
        }
      });
    m.add(b);
    h.g.add(m);
    const r = h.r - PI / 2 - 0.5 + PI,
      p = at(xr - 1.02, F, 1.28),
      c = ctx.pushable({ mesh: m, at: p, r, size: [0.5, 0.48, 0.5], r2: 0, mass: 8, name: 'desk chair' });
    ctx.seat({ at: p, h: r, height: 0.47, kind: 'chair', rides: c, name: 'desk chair' });
  }
  {
    let deg = 25;
    const m = mk((b) =>
      b
        .surface('plastic')
        .rbox('#f4f4f0', 0, 0, 0, 0.022, 0.13, 0.055, 0.008)
        .rbox('#9fb7ab', 0.0115, 0.08, 0, 0.002, 0.035, 0.04, 0.0009)
        .rbox('#e4532d', 0.0115, 0.035, 0, 0.004, 0.018, 0.018, 0.002),
    );
    put(m, xl + 0.03, 1.3, 3.72);
    ctx.button({
      mesh: m,
      axis: '-x',
      travel: 0.004,
      sound: 'click',
      name: 'aircon remote',
      verb: 'colder',
      on: {
        press: (q, a) => {
          deg = deg <= 16 ? 25 : deg - (deg > 20 ? 1 : 2);
          a.sfx('tick');
          a.toast(`${deg} degrees.`, 1.2);
          if (deg === 16) {
            const f = dar();
            if (f) say(f, 'Sixteen? Are you storing fish?', 'talk', 2.4);
            else if (once(a, 'fish')) a.toast('Sixteen degrees. Suitable for fish.', 2.2);
          }
        },
      },
    });
  }

  // ================================================================ guitar: six strings, five chords, one roommate
  const gb = () => {
      const b = new Build(),
        half = new T.CatmullRomCurve3(
          [
            [0, 0],
            [0.1, 0.006],
            [0.175, 0.07],
            [0.19, 0.16],
            [0.158, 0.25],
            [0.12, 0.31],
            [0.13, 0.375],
            [0.14, 0.42],
            [0.112, 0.475],
            [0.045, 0.492],
            [0, 0.493],
          ].map(([x, y]) => V(x, y, 0)),
          false,
          'centripetal',
        ).getPoints(low ? 14 : 40),
        O = [
          ...half.map((p) => [p.x, -p.y]),
          ...half
            .slice(1, -1)
            .reverse()
            .map((p) => [-p.x, -p.y]),
        ];
      const flat = (c, o, z, t, bev = 0) => b.prism(c, o, 0, 0, z, t, { rx: PI / 2, bevel: bev });
      b.surface('timber');
      flat('#8a5228', O, -0.05, 0.095, 0.006);
      flat(
        '#d79a52',
        O.map(([x, y]) => [x * 0.985, y * 0.985 - 0.004]),
        0.0452,
        0.002,
      );
      b.surface('plastic')
        .add(new T.RingGeometry(0.048, 0.062, low ? 24 : 56), '#2a1a10', 0, 0.335, 0.0482)
        .add(new T.CircleGeometry(0.048, low ? 24 : 56), '#140c07', 0, 0.335, 0.0484);
      b.surface('timber')
        .rbox('#2a1a10', 0, 0.115, 0.05, 0.15, 0.022, 0.01, 0.004)
        .box('#efe9da', 0, 0.127, 0.058, 0.075, 0.003, 0.005)
        .box('#4a2c1a', 0, 0.4, 0.035, 0.05, 0.5, 0.026)
        .box('#24150d', 0, 0.385, 0.05, 0.05, 0.51, 0.007)
        .rbox('#4a2c1a', 0, 0.895, 0.034, 0.068, 0.15, 0.018, 0.006, 0, -0.18);
      b.surface('metal');
      for (let i = 0; i < 15; i++)
        b.box('#cfc9b4', 0, 0.892 - 0.622 * (1 - 2 ** (-(i + 1) / 12)), 0.057, 0.048, 0.0016, 0.0016, 0, 0, 0, 0);
      b.box('#efe9da', 0, 0.892, 0.055, 0.048, 0.004, 0.006);
      for (let i = 0; i < 6; i++) {
        const s = i < 3 ? -1 : 1,
          y = 0.925 + (i % 3) * 0.04;
        b.bar('#d5dadb', [s * 0.03, y, 0.034], [s * 0.052, y, 0.034], 0.003, 6).ball(
          '#efe9da',
          s * 0.058,
          y,
          0.034,
          [0.008, 0.006, 0.004],
          8,
        );
      }
      return b;
    },
    SY = (i) => -0.0225 + i * 0.009; // low E on the left when it stands up
  {
    const g = gb().mesh(gloss),
      sg = new Build().surface('metal');
    for (let i = 0; i < 6; i++)
      sg.bar(i < 3 ? '#c9a24a' : '#e2e6e4', [SY(i) * 1.35, 0.127, 0.0615], [SY(i) * 0.9, 0.892, 0.0585], 0.0011 - i * 0.00012, 4);
    g.add(sg.mesh(gloss, false));
    const p = at(5.42, 0.315, 0.62),
      slot = ctx.slot({
        at: p,
        r: 0.34,
        accepts: 'guitar',
        rot: [-0.16, h.r + PI, 0],
        name: 'guitar stand',
        on: {
          put: (t, a) => {
            const f = dar();
            if (played > 6 && f) say(f, 'Same angle. Good. I would have known.', 'talk', 2.2);
            void a;
          },
        },
      });
    let played = 0;
    const jam = async (a) => {
      const n = await play(a);
      played += n;
      const late = a.hour >= 23 || a.hour < 6;
      if (n > 14) {
        if (gain(a, 'guitar', { sanity: 6, energy: -1 }))
          a.toast(
            late
              ? 'You play very softly. Somebody next door hums along.'
              : pick(['G, C, D. Your entire repertoire. It is enough.', 'Slightly out of tune. It was like that. Definitely.']),
            3,
          );
        const f = dar();
        if (f)
          setTimeout(
            () =>
              say(
                f,
                late
                  ? 'Nice. Now headphones, please.'
                  : pick(['Okay, that one was nice.', 'You learned the fifth chord!', 'Do not lend it to anybody. Except you.']),
                'clap',
                2.4,
              ),
            500,
          );
      }
    };
    ctx.thing({
      mesh: g,
      at: p,
      slot,
      shape: 'box',
      size: [0.4, 1.02, 0.13],
      mass: 1.8,
      kind: 'guitar',
      stuff: 'wood',
      name: 'guitar',
      back: 60,
      hold: { at: [0, 0.95, 0.36], rot: [0, 0, -1.25] },
      useText: 'Play',
      use: (a) => jam(a),
      on: {
        grab: () => {
          [0, 1, 2, 3, 4, 5].forEach((i) => pluck(OPEN[i], 0.18, i * 0.03));
        },
        hit: (v) => {
          if (v > 1.2) [1, 3, 5].forEach((i) => pluck(OPEN[i] - 1, Math.min(0.7, v * 0.14), i * 0.012));
        },
      },
    });
    async function play(a) {
      const room = reading(ctx),
        grp = new T.Group(),
        body = gb().mesh(gloss),
        S = [];
      body.castShadow = true;
      grp.add(body);
      const len = 0.765,
        mid = 0.127 + len / 2;
      for (let i = 0; i < 6; i++) {
        const m = mk((b) =>
            b.surface('metal').cyl(i < 3 ? '#c9a24a' : '#eef1ef', 0, -len / 2, 0, 0.0017 - i * 0.00018, len, 0.0017 - i * 0.00018, 6),
          ),
          dot = new T.Mesh(new T.CircleGeometry(0.0042, 20), new T.MeshBasicMaterial({ color: '#f0953f' }));
        m.position.set(SY(i) * 1.3, mid, 0.0605);
        grp.add(m);
        dot.position.set(SY(i) * 0.98, 0, 0.0625);
        grp.add(dot);
        S.push({ m, dot, a: 0, x: SY(i) * 1.3 });
      }
      // lies on the desk with the neck to the left: screen right = towards the bridge, the thickest string on top
      grp.rotation.set(-PI / 2, 0, PI / 2, 'YXZ');
      grp.position.set(0, 0.055, 0);
      room.add(grp);
      grp.updateMatrixWorld(true);
      let ch = 'Em',
        n = 0,
        over = null;
      const set = (c) => {
        ch = c;
        CH[c].forEach((f, i) => {
          const s = S[i];
          s.dot.visible = f > 0;
          if (f > 0) s.dot.position.y = 0.892 - 0.622 * (1 - 2 ** (-(f - 0.5) / 12));
          s.m.visible = true;
          s.m.material.opacity = 1;
        });
      };
      const hitS = (i, v) => {
        const f = CH[ch][i];
        S[i].a = f < 0 ? 0.15 : 1;
        if (f < 0) {
          snd('click', null, 0.12, 0.6);
          return;
        }
        pluck(OPEN[i] + f, v);
        n++;
      };
      const loc = V(),
        at2 = (p, k) => {
          const q = k.plane(p.x, p.y, V(0, 0.115, 0), V(0, 1, 0));
          if (!q) return null;
          loc.copy(q);
          grp.worldToLocal(loc);
          return loc.x;
        },
        strum = async (dn) => {
          for (let i = 0; i < 6; i++) {
            hitS(dn ? i : 5 - i, 0.75);
            await new Promise((r) => setTimeout(r, 26));
          }
        };
      set('Em');
      const fit = (k) => {
        const as = innerWidth / innerHeight,
          w = k.tall ? 0.36 : Math.min(0.92, 0.3 * as * 1.25),
          vf = ((k.tall ? 55 : 42) * PI) / 180,
          d = w / (2 * Math.tan(vf / 2) * as),
          cx = grp.localToWorld(V(0, k.tall ? 0.4 : 0.5, 0.06));
        k.atNow = cx.toArray();
        k.eyeNow = [cx.x, cx.y + Math.max(0.24, d), cx.z + 0.05];
      };
      try {
        await closeup(ctx, a, {
          title: "Darren's guitar",
          how: ctx.ui?.touch
            ? 'Pick a chord. Slide your finger across the strings.'
            : 'Drag across the strings, or keys 1 to 5 for the chord and space to strum.',
          scene: room,
          eye: [0, 0.6, 0.05],
          at: [0, 0.1, 0],
          fov: 42,
          tall: { fov: 55 },
          foot: (k) => [
            k.ui.segments(
              'Chord',
              Object.keys(CH).map((c) => [c, c]),
              ch,
              (c) => {
                set(c);
                snd('squeak', null, 0.15, 1.8);
              },
            ),
            k.ui.button('Put it down', { kind: 'plain', on: () => k.done(1) }),
          ],
          begin: fit,
          down(p, k) {
            const x = at2(p, k);
            p.sx = x;
            if (x === null) return;
            let b = -1,
              bd = 0.0065;
            S.forEach((s, i) => {
              const e = Math.abs(s.x - x);
              if (e < bd) {
                bd = e;
                b = i;
              }
            });
            if (b >= 0) hitS(b, 0.6);
          },
          move(p, k) {
            const x = at2(p, k);
            if (x === null) return;
            if (p.sx !== null)
              S.forEach((s, i) => {
                if ((p.sx - s.x) * (x - s.x) < 0) hitS(i, clamp(0.35 + Math.abs(x - p.sx) * 26, 0.35, 1));
              });
            p.sx = x;
          },
          key(code, dn, k) {
            const i = +code.replace('Digit', '') - 1,
              c = Object.keys(CH)[i];
            if (code === 'Space' || code === 'ArrowDown' || code === 'ArrowUp') {
              if (dn) strum(code !== 'ArrowUp');
              return true;
            }
            if (code.startsWith('Digit') && c) {
              if (dn) {
                set(c);
                k.f.ft.querySelectorAll('.u-seg button')[i]?.click();
              }
              return true;
            }
            return false;
          },
          tick(dt, k) {
            fit(k);
            for (const s of S) {
              s.a *= Math.exp(-dt * 2.6);
              s.t = (s.t ?? 0) + dt;
              s.m.position.x = s.x + Math.sin(s.t * 95) * 0.0016 * s.a;
              s.m.scale.x = 1 + s.a * 1.6;
            }
          },
          end() {
            grp.removeFromParent();
            grp.traverse((o) => {
              o.geometry?.dispose();
            });
          },
        });
      } finally {
        void over;
      }
      return n;
    }
  }
}
