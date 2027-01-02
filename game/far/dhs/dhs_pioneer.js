// Pioneering at Dunman High: Leme leads sixteen scouts and builds real wooden structures with them (four designs, one after the other), and small patrols at work around the grounds want his judgement.
// Shapes and lashings: dhs_pioneer_build.js. Boys: K.squad (dhs_scouts.js). Without them the spars still move and nothing breaks.
import { Build, canvas, painted, clamp } from '../../engine/kit.js';
import { figs, reach, ARM, LEG, joy } from '../../places/sports/sports_kit.js';
import { plan, ORDER, make, cloths, spar, lash, strands, near, ends, LEN, ROPE, cap } from './dhs_pioneer_build.js';
import { home as inside } from './dhs_scouts_nav.js';
const PATROL = ['Eagle', 'Lion', 'Owl', 'Rayfish'],
  TINT = ['#3f7a45', '#d99a26', '#69488a', '#2a62a8'],
  JOB = { carry: 'Carry', lash: 'Lash', haul: 'Haul', check: 'Check', rest: 'Rest' },
  COST = { carry: 40, haul: 44, lash: 26, check: 14 },
  QUIT = Symbol('left');
const PADS = { gateway: [-128.8, -105.4, 0.707], flagpole: [-141.5, -96, 0.9], bridge: [-121, -116.4, 0], tower: [-141, -112, 1.0] },
  PILE = [-133.2, -117.6],
  BOARD = [-133, -99.6],
  MUSTER = [-136, -104.6];
const MINS = { gateway: 3, flagpole: 3, bridge: 4, tower: 5 },
  ABOUT = {
    gateway: 'Two towers, two long beams, four flags',
    flagpole: 'Eight metres, held by a star of three legs',
    bridge: 'Four crosses, three ropes, six metres of air',
    tower: 'A deck at three metres, a ladder, a roof',
  };
// how each frame goes up. p: the edge it turns on, d: where the pullers stand, at: where the two ropes hold, w: half the width between them
const UP = {
  gateway: {
    0: {
      ax: 'x',
      p: [-2.15, 0.05, -0.56],
      d: [0, 1],
      at: [
        [-2.65, 3.9, 0.55],
        [-1.65, 3.9, 0.55],
      ],
      far: 5,
      w: 1.3,
    },
    1: {
      ax: 'x',
      p: [2.15, 0.05, -0.56],
      d: [0, 1],
      at: [
        [1.65, 3.9, 0.55],
        [2.65, 3.9, 0.55],
      ],
      far: 5,
      w: 1.3,
    },
    2: {
      ax: 'y',
      lift: 2.84,
      p: [0, 3.4, 0],
      d: [0, 1],
      at: [
        [-2.4, 3.8, 0.62],
        [2.4, 3.8, 0.62],
      ],
      far: 5.2,
      w: 2.4,
    },
  },
  flagpole: {
    0: {
      ax: 'x',
      p: [0, 0.05, -0.06],
      d: [0, 1],
      at: [
        [-0.05, 5.7, 0.1],
        [0.05, 5.7, 0.1],
      ],
      far: 6.4,
      w: 1.7,
    },
  },
  bridge: {
    0: {
      ax: 'z',
      p: [-3.95, 0.06, 0],
      d: [1, 0],
      at: [
        [-2.75, 2.3, -0.85],
        [-2.75, 2.3, 0.85],
      ],
      far: 3.2,
      w: 1.25,
    },
    1: {
      ax: 'z',
      p: [3.95, 0.06, 0],
      d: [-1, 0],
      at: [
        [2.75, 2.3, 0.85],
        [2.75, 2.3, -0.85],
      ],
      far: 3.2,
      w: 1.25,
    },
  },
  tower: {
    0: {
      ax: 'z',
      p: [-1.42, 0.12, 0],
      d: [1, 0],
      at: [
        [-0.95, 4.8, -0.95],
        [-0.95, 4.8, 0.95],
      ],
      far: 6,
      w: 1.5,
    },
    1: {
      ax: 'z',
      p: [1.42, 0.12, 0],
      d: [-1, 0],
      at: [
        [0.95, 4.8, 0.95],
        [0.95, 4.8, -0.95],
      ],
      far: 6,
      w: 1.5,
    },
    4: {
      ax: 'y',
      lift: 3.1,
      p: [0, 3.2, 2.7],
      d: [0, 1],
      at: [
        [-0.7, 3.25, 2.7],
        [0.7, 3.25, 2.7],
      ],
      far: 3.4,
      w: 1.4,
      bundle: 1,
    },
  },
};
const KNOTS = [
    ['Square', 'square'],
    ['Diagonal', 'diagonal'],
    ['Shear', 'shear'],
    ['Tripod', 'tripod'],
  ],
  CLUE = {
    square: 'Two spars cross at a right angle.',
    diagonal: 'Two braces cross in an X and want to spring apart.',
    shear: 'Two poles lie side by side.',
    tripod: 'Three legs meet in one place.',
  };

export default function pioneer(ctx, T, K) {
  const { low } = K,
    V = (x, y, z) => new T.Vector3(x, y, z),
    pick = (a) => a[Math.floor(Math.random() * a.length)],
    rnd = (a, b) => a + Math.random() * (b - a),
    wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    ease = (t) => t * t * (3 - 2 * t),
    env = () => ctx.env,
    api = () => ctx.env?.api ?? globalThis.__leme?.api,
    me = () => ctx.env?.P ?? globalThis.__leme?.P ?? { x: 0, y: 0, z: 0, h: 0 };
  const snd = (n, p, l = 1, k = 1) => ctx.hands?.sound?.(n, Array.isArray(p) ? p : [p.x, p.y, p.z], l, k),
    wood = K.mats.wall,
    ropeM = painted({ roughness: 0.95 }, 0.05),
    clothM = painted({ roughness: 0.9 }, 0.1);
  const mem = () => {
      const m = api()?.flag('dhsPio') ?? {};
      m.done ??= {};
      m.knew ??= {};
      return m;
    },
    keep = (m) => api()?.flag('dhsPio', m),
    tells = []; // tells: what runs every frame
  const respect = (d = 0) => {
    const n = Math.max(0, (api()?.flag('dhsRespect') ?? 0) + d);
    if (d) api()?.flag('dhsRespect', n);
    return n;
  };

  // ---------------------------------------------------------------- one place with one structure on it
  class Pad {
    constructor(id, u, v, h) {
      this.id = id;
      this.P = plan(id);
      this.u = u;
      this.v = v;
      this.h = h;
      this.g = new T.Group();
      K.set(this.g, u, 0, v, h);
      this.g.userData.live = true;
      this.body = new T.Group();
      this.body.matrixAutoUpdate = false;
      this.g.add(this.body);
      this.k = 0;
      this.to = 0;
      this.ropes = [];
      this.solids = [];
      this.g.updateMatrixWorld(true);
    }
    uv(x, z) {
      const c = Math.cos(this.h),
        s = Math.sin(this.h);
      return [this.u + x * c + z * s, this.v - x * s + z * c];
    }
    w(x, y, z) {
      return this.g.localToWorld(V(x, y, z));
    }
    clear() {
      for (const m of [...this.body.children]) {
        this.body.remove(m);
        m.traverse((o) => {
          o.geometry?.dispose();
        });
      }
      this.ropes = [];
      this.kit = null;
      this.live = null;
    }
    /** Lean: everything shears together, so what touches keeps touching and the feet stay where they are. */
    lean(k) {
      this.k = k;
      const e = this.body.matrix.identity().elements;
      e[4] = k;
      e[6] = k * 0.45;
      e[5] = 1 - k * k * 0.9;
      this.body.matrixWorldNeedsUpdate = true;
    }
    q(r = []) {
      const P = this.P;
      return (i) => {
        const s = Math.floor(P.joints[i].st),
          o = r[s] ?? {};
        return r.fix?.includes(i) ? 0.95 : i === this.key(s) ? (o.k ?? o.l ?? 0.9) : (o.l ?? 0.9);
      };
    }
    /** The joint of stage s that Leme ties himself: of the wanted kind, not too high. */
    key(s) {
      const P = this.P,
        S = P.stages?.[s];
      if (!S?.kind) return -1;
      let best = -1,
        b = 1e9;
      P.joints.forEach((j, i) => {
        if (Math.floor(j.st) !== s || j.kind !== S.kind || P.spars[j.ids[1]].plain) return;
        const y = j.p ? j.p[1] : near(P.spars[j.ids[0]], P.spars[j.ids[1]]).p.y,
          d = Math.abs(y - 1.3) + (P.spars[j.ids[1]].leg ? 0 : 0.01 * i);
        if (d < b) {
          b = d;
          best = i;
        }
      });
      return best;
    }
    paint(r = []) {
      return (i) => {
        const s = Math.floor(this.P.spars[i].st);
        return r[s]?.s < 0.6 && this.P.spars.findIndex((q) => Math.floor(q.st) === s) === i ? '#7c7466' : null;
      };
    }
    add(b, m = wood, to = this.body, shadow = true) {
      if (!b.vn && !b.soup) return null;
      const q = b.mesh(m, shadow && !(low && m !== wood));
      to.add(q);
      return q;
    }
    /** Stages 0 to n - 1, finished and merged. */
    show(n, r = []) {
      this.clear();
      if (!n) return this.block(0);
      const P = this.P,
        a = new Build(),
        b = new Build(),
        c = new Build();
      for (let s = 0; s < n; s++) {
        make(a, P, s, { low, rope: false, paint: this.paint(r) });
        make(b, P, s, { low, wood: false, q: this.q(r) });
        cloths(c, P, s, low);
      }
      this.add(a);
      const t = this.add(b, ropeM);
      t && this.ropes.push(t);
      this.add(c, clothM);
      if (P.sign && n > P.sign.st) {
        this.sign();
        this.boards();
      }
      if (P.hoist && n > P.hoist.st) this.flag(1);
      this.block(n);
    }
    sign() {
      const S = this.P.sign,
        t = canvas(1024, 236, (g, w, h) => {
          g.fillStyle = '#8a6238';
          g.fillRect(0, 0, w, h);
          g.strokeStyle = '#6d4b28';
          g.lineWidth = 3;
          for (let i = 0; i < 9; i++) {
            g.beginPath();
            g.moveTo(0, 20 + i * 26);
            g.bezierCurveTo(w * 0.3, 8 + i * 27, w * 0.6, 34 + i * 25, w, 18 + i * 26);
            g.stroke();
          }
          g.fillStyle = '#f5ecd2';
          g.font = '800 124px Archivo, Arial';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(S.text, w / 2, h / 2 + 6, w - 70);
        }),
        b = new Build().surface('timber').box('#8a6238', 0, -S.h / 2, 0, S.w, S.h, 0.035),
        m = b.mesh(wood),
        f = new T.Mesh(new T.PlaneGeometry(S.w - 0.03, S.h - 0.03), new T.MeshStandardMaterial({ map: t, roughness: 0.8 }));
      m.position.set(...S.at);
      f.position.z = 0.0195;
      m.add(f);
      this.body.add(m);
      return m;
    }
    boards() {
      const L = this.P.boards ?? [],
        b = new Build().surface('timber');
      for (const o of L) b.bar('#7d5a36', [o.at[0], o.at[1], o.at[2] - 0.011], [o.at[0], o.at[1], o.at[2] + 0.011], o.r, low ? 16 : 40);
      this.add(b);
      L.forEach((o, i) => {
        const t = canvas(256, 256, (g) => {
            g.fillStyle = '#f0e8d2';
            g.beginPath();
            g.arc(128, 128, 126, 0, 7);
            g.fill();
            g.strokeStyle = TINT[i];
            g.lineWidth = 18;
            g.beginPath();
            g.arc(128, 128, 112, 0, 7);
            g.stroke();
            g.fillStyle = '#25443a';
            g.font = '800 58px Archivo, Arial';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(PATROL[i], 128, 132, 190);
          }),
          m = new T.Mesh(new T.CircleGeometry(o.r - 0.004, low ? 20 : 40), new T.MeshStandardMaterial({ map: t, roughness: 0.8 }));
        m.position.set(o.at[0], o.at[1], o.at[2] + 0.0125);
        this.body.add(m);
      });
    }
    flag(k) {
      const H = this.P.hoist;
      if (!this.fl) {
        const g = new T.PlaneGeometry(1.5, 0.95, low ? 8 : 24, low ? 4 : 12).translate(0.76, 0, 0),
          t = canvas(384, 256, (c, w, h) => {
            c.fillStyle = '#2e7d57';
            c.fillRect(0, 0, w, h);
            c.fillStyle = '#e2a92c';
            c.fillRect(0, h * 0.78, w, h * 0.22);
            c.strokeStyle = '#f5ecd2';
            c.lineWidth = 17;
            c.lineCap = 'round';
            for (const e of [-1, 1]) {
              c.beginPath();
              c.moveTo(w / 2 - e * 96, 58);
              c.bezierCurveTo(w / 2 + e * 30, 48, w / 2 + e * 74, 138, w / 2, 138);
              c.bezierCurveTo(w / 2 - e * 74, 138, w / 2 - e * 30, 48, w / 2 + e * 96, 148);
              c.stroke();
            }
          });
        this.fl = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: 0.85 }));
        this.fl.castShadow = true;
        this.fl.userData.z = Float32Array.from(g.attributes.position.array);
      }
      this.body.add(this.fl);
      this.fl.position.set(H.at[0], H.low + (H.at[1] - 0.55 - H.low) * k, H.at[2]);
      this.hung = k;
    }
    /** What one bumps into, from the first standing stage on. */
    block(n) {
      for (const s of this.solids) ctx.moveSolid(s, []);
      this.solids = [];
      const P = this.P;
      if (!n) return;
      const at = (p) => p.map(([x, z]) => this.uv(x, z));
      for (const [i, [a, b, c, d]] of (P.solids ?? []).entries())
        if (n > i || P.solids.length === 1)
          this.solids.push(
            K.solid(
              at([
                [a, c],
                [b, c],
                [b, d],
                [a, d],
              ]),
              0,
              4,
              false,
            ),
          );
      if (n > 1 || P.small) for (const [x, z, r] of P.discs ?? []) this.solids.push(K.disc(...this.uv(x, z), r, 0, 1.0));
    }
    /** Stage s, still loose: spars and lashings can be shown one after the other. */
    begin(s, r = []) {
      const P = this.P,
        L = { s, k: 1, rise: new T.Group(), we: [], je: [] },
        a = new Build(),
        up = UP[this.id]?.[s];
      make(a, P, s, { low, rope: false, paint: this.paint(r), we: L.we });
      L.spars = P.spars.filter((q) => Math.floor(q.st) === s);
      L.pin = new T.Group();
      if (up) {
        L.pin.position.set(...up.p);
        L.rise.position.set(...up.p.map((q) => -q));
      }
      L.pin.add(L.rise);
      this.body.add(L.pin);
      L.wood = this.add(a, wood, L.rise);
      if (L.wood) L.wood.geometry.setDrawRange(0, 0);
      L.up = up;
      this.live = L;
      this.wind(r, true);
      return L;
    }
    /** (Re)draws the lashings of the loose stage. */
    wind(r, hide, not) {
      const L = this.live;
      L.rope && (L.rise.remove(L.rope), L.rope.geometry.dispose());
      L.je = [];
      const b = new Build();
      make(b, this.P, L.s, { low, wood: false, lines: false, q: this.q(r), je: L.je, not });
      L.rope = this.add(b, ropeM, L.rise);
      if (hide && L.rope) L.rope.geometry.setDrawRange(0, 0);
    }
    /** k: 0 lying, 1 standing. t: -1..1 how far it hangs to one side. */
    raise(k, t = 0) {
      const L = this.live,
        U = L?.up;
      if (!U) return;
      const a = (1 - ease(clamp(k, 0, 1))) * 1.5;
      if (U.ax === 'x') L.pin.rotation.set(-a, 0, t * 0.13 * (0.3 + k), 'YXZ');
      else if (U.ax === 'z') L.pin.rotation.set(t * 0.13 * (0.3 + k), 0, a * U.d[0]);
      else {
        L.pin.position.y = U.p[1] - U.lift * (1 - k);
        L.pin.rotation.z = t * 0.12;
      }
      L.k = k;
    }
  }
  const big = Object.fromEntries(ORDER.map((id) => [id, new Pad(id, ...PADS[id])]));

  // ---------------------------------------------------------------- the camp yard: spar rack, ropes, plan board
  {
    const b = new Build(),
      [u, v] = PILE;
    b.surface('timber');
    for (const x of [-1.7, 1.7])
      for (const z of [-0.62, 0.62])
        (b.bar('#7f6040', [u + x, -0.05, v + z], [u + x, 0.95, v + z], 0.05, low ? 7 : 16),
          cap(b, '#b8966a', V(u + x, 0.95, v + z), V(0, 1, 0), 0.05, low ? 7 : 16));
    for (const x of [-1.7, 1.7])
      (b.bar('#7f6040', [u + x + 0.1, 0.22, v - 0.8], [u + x + 0.1, 0.22, v + 0.8], 0.05, low ? 7 : 16),
        [-1, 1].forEach((s) => cap(b, '#b8966a', V(u + x + 0.1, 0.22, v + s * 0.8), V(0, 0, s), 0.05, low ? 7 : 16)));
    let n = 0;
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 9 - (j % 2); i++) {
        const r = 0.056,
          z = v - 0.5 + i * 0.117 + (j % 2) * 0.0585,
          y = 0.22 + 0.05 + r + j * 0.1,
          l = [2.5, 2.48, 2.4, 2.36, 1.8][j] + ((n * 37) % 10) * 0.005;
        spar(b, { a: V(u - l, y, z), b: V(u + l, y, z), r: r - 0.002, plain: 1, band: 1 }, n++, true);
      }
    b.surface('fabric');
    for (const [x, z, c] of [
      [-3.2, 0.5, '#d9c391'],
      [-3.75, 0.1, '#cdb784'],
      [-3.3, -0.4, '#d9c391'],
    ])
      for (let k = 0; k < 5; k++)
        b.add(
          new T.TorusGeometry(0.2 - (k % 2) * 0.02, 0.022, low ? 5 : 9, low ? 14 : 30),
          c,
          u + x,
          0.022 + k * 0.034,
          v + z,
          0,
          Math.PI / 2,
        );
    b.surface();
    for (let i = 0; i < 3; i++) {
      const x = u + 3.1 + i * 0.28;
      b.surface('timber')
        .bar('#a98253', [x, 0, v + 0.3], [x - 0.05, 0.85, v + 0.05], 0.018, low ? 6 : 12)
        .surface();
      b.surface('metal')
        .box('#8f979b', x - 0.05, 0.82, v + 0.05, 0.1, 0.12, 0.2)
        .surface();
    }
    K.put(b);
    K.box(u - 2.6, u + 2.5, v - 0.75, v + 0.75, 0, 0.8);
  }
  {
    const [u, v] = BOARD,
      b = new Build().surface('timber');
    for (const x of [-0.75, 0.75])
      b.bar('#8d6a45', [u + x, -0.05, v], [u + x, 2.1, v], 0.04, low ? 7 : 16).bar(
        '#8d6a45',
        [u + x, 1.6, v - 0.04],
        [u + x * 0.9, 0, v - 0.8],
        0.03,
        low ? 7 : 14,
      );
    b.box('#7f6040', u, 0.92, v + 0.05, 1.7, 1.08, 0.04).box('#b9aa88', u, 0.88, v + 0.1, 1.7, 0.04, 0.12);
    K.put(b);
    const t = canvas(768, 480, (g, w, h) => {
        g.fillStyle = '#efe8d4';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#9fb3a3';
        g.lineWidth = 1;
        for (let i = 0; i < w; i += 24) {
          g.beginPath();
          g.moveTo(i, 0);
          g.lineTo(i, h);
          g.stroke();
        }
        for (let i = 0; i < h; i += 24) {
          g.beginPath();
          g.moveTo(0, i);
          g.lineTo(w, i);
          g.stroke();
        }
        g.fillStyle = '#25443a';
        g.font = '800 44px Archivo, Arial';
        g.fillText('Pioneering plan', 28, 56);
        g.lineCap = 'round';
        g.strokeStyle = '#6b4a2a';
        const L = (c, q) => {
          g.lineWidth = 7;
          for (const [x0, y0, x1, y1] of q) {
            g.beginPath();
            g.moveTo(c + x0, 390 - y0);
            g.lineTo(c + x1, 390 - y1);
            g.stroke();
          }
        };
        L(110, [
          [-60, 0, -60, 170],
          [-30, 0, -30, 170],
          [30, 0, 30, 170],
          [60, 0, 60, 170],
          [-75, 120, 75, 120],
          [-75, 155, 75, 155],
          [-60, 20, -30, 90],
          [-30, 20, -60, 90],
          [30, 20, 60, 90],
          [60, 20, 30, 90],
        ]);
        L(290, [
          [0, 0, 0, 250],
          [-55, 0, 14, 105],
          [55, 0, -14, 105],
          [-36, 30, 36, 30],
        ]);
        L(480, [
          [-90, 0, -55, 90],
          [-55, 0, -90, 90],
          [90, 0, 55, 90],
          [55, 0, 90, 90],
        ]);
        g.lineWidth = 3;
        for (const y of [48, 92]) {
          g.beginPath();
          g.moveTo(480 - 72, 390 - y);
          g.quadraticCurveTo(480, 390 - y + 26, 480 + 72, 390 - y);
          g.stroke();
        }
        L(670, [
          [-45, 0, -32, 210],
          [45, 0, 32, 210],
          [-52, 110, 52, 110],
          [-48, 150, 48, 150],
          [-42, 20, 38, 100],
          [42, 20, -38, 100],
          [-52, 205, 0, 250],
          [52, 205, 0, 250],
        ]);
        g.fillStyle = '#25443a';
        g.font = '700 27px Archivo, Arial';
        g.textAlign = 'center';
        ['Gateway', 'Flagpole', 'Bridge', 'Tower'].forEach((n, i) => g.fillText(n, [110, 290, 480, 670][i], 440));
      }),
      m = new T.Mesh(new T.PlaneGeometry(1.62, 1.012), new T.MeshStandardMaterial({ map: t, roughness: 0.85 }));
    K.set(m, u, 1.46, v + 0.071, 0);
    m.receiveShadow = true;
    K.box(u - 0.85, u + 0.85, v - 0.5, v + 0.15, 0, 2, false);
  }

  // ---------------------------------------------------------------- the boys, or ghosts when there are none
  const SQ = () => (K.squad?.kids?.length ? K.squad : null),
    ghosts = Array.from({ length: 16 }, (_, i) => ({ ghost: true, i, x: 0, y: 0, z: 0 })),
    taken = new Set();
  const send = (k, u, v, h, pose, o = {}) => {
    if (!k.ghost && SQ())
      return Promise.race([
        Promise.resolve(K.squad.send(k, { u, v, y: 0, h, pose, bow: false, run: true, ...o })).catch(() => false),
        wait(15000),
      ]);
    const [x, z] = K.W(u, v),
      x0 = k.x,
      z0 = k.z,
      n = {};
    k.n = n;
    if (!x0) {
      k.x = x;
      k.z = z;
      return Promise.resolve(true);
    }
    const s = Math.hypot(x - x0, z - z0) / (o.run === false ? 1.3 : 3);
    return new Promise((r) => {
      let t = 0;
      const f = (dt) => {
        if (k.n !== n) {
          r(false);
          return true;
        }
        t += dt;
        const q = Math.min(1, t / (s || 0.01));
        k.x = x0 + (x - x0) * q;
        k.z = z0 + (z - z0) * q;
        if (q >= 1) {
          r(true);
          return true;
        }
      };
      tells.push(f);
    });
  };
  const pose = (k, p, s = 2, lag = 0) => {
      if (!k.ghost) K.squad?.act?.(k, p, s, lag);
    },
    say = (k, t, s) => {
      if (k && !k.ghost) K.squad?.say?.(k, t, s);
    };
  /** World back to the school's own u, y, v. */
  const UV = (p) => {
      const o = K.at(0, 0, 0),
        h = K.H(0),
        a = p.x - o[0],
        b = p.z - o[2];
      return [a * Math.cos(h) - b * Math.sin(h), p.y, a * Math.sin(h) + b * Math.cos(h)];
    },
    send0 = send;
  /** x, z on the pad, looking at lx, lz. */
  const put = (pad, k, x, z, lx, lz, p, o) => {
    const [u, v] = pad.uv(x, z);
    return send(k, u, v, pad.h + Math.atan2(lx - x, lz - z), p, o);
  };

  // ---------------------------------------------------------------- the building game
  let game = null;
  const ropeLine = () => {
      const m = new T.Mesh(new T.CylinderGeometry(1, 1, 1, low ? 5 : 9).translate(0, 0.5, 0), ropeM2);
      m.castShadow = !low;
      m.userData.live = true;
      ctx.scene.add(m);
      m.visible = false;
      return {
        m,
        set(a, b, r = 0.013) {
          m.visible = true;
          const d = b.clone().sub(a),
            l = d.length();
          m.position.copy(a);
          m.quaternion.setFromUnitVectors(V(0, 1, 0), d.divideScalar(l || 1));
          m.scale.set(r, l, r);
        },
        off() {
          m.visible = false;
        },
      };
    },
    ropeM2 = new T.MeshStandardMaterial({ color: '#cbb684', roughness: 0.95 });
  async function build(id, fresh) {
    const E = env(),
      A = api();
    if (!E || !A || game || !['walk', 'talk'].includes(E.mode)) return;
    const pad = big[id],
      P = pad.P,
      ui = E.ui,
      m = mem();
    if (fresh || m.cur?.id !== id) {
      m.cur = { id, s: 0, b: 0, r: [{}], fix: [], en: [85, 85, 85, 85], job: ['carry', 'haul', 'lash', 'lash'] };
      delete m.done[id];
      keep(m);
    }
    const c = m.cur;
    c.r.fix = c.fix;
    pad.to = 0;
    pad.lean(0);
    const crew = SQ() ? K.squad.kids.filter((k) => !taken.has(k)).slice(0, 16) : ghosts,
      team = (p) => crew.filter((_, i) => i % 4 === p),
      names = P.stages.length,
      busyRopes = [ropeLine(), ropeLine(), ropeLine()];
    const f = ui.frame({ title: P.name, see: true }),
      H = f.el.parentElement,
      G = (game = { pad, id, crew }),
      held = new Set();
    let taps = 0;
    const click = new Set(),
      quit = f.left.then(() => {
        G.over = true;
        throw QUIT;
      });
    quit.catch(() => {});
    const W = (p) => Promise.race([p, quit]),
      nap = (s) => W(wait(s * 1000));
    const PO = V(0, 0, 0),
      TO = V(0, 0, 0),
      cam = { p: V(0, 0, 0), t: V(0, 0, 0), f: 45, snap: true, k: 3 };
    /** Camera on the pad: from a to b, both in the frame of the pad. Upright phones stand further back; the panel below hides a part, so it aims a little lower. */
    const look = (a, b, fov = 46, o = {}) => {
      const q = innerHeight > innerWidth,
        flat = innerHeight < 481 && !q,
        p = V(...a),
        t = V(...b),
        d = p.clone().sub(t);
      if (!o.near) d.multiplyScalar(q ? 1.42 : flat ? 1.3 : 1.06);
      else if (q) d.multiplyScalar(1.12);
      p.copy(t).add(d);
      const drop = d.length() * (o.drop !== undefined && flat ? o.drop : q ? 0.13 : flat && !o.near ? 0.14 : 0.1);
      t.y -= drop;
      p.y = Math.max(0.35, p.y - drop * 0.4);
      PO.copy(pad.g.localToWorld(p));
      TO.copy(pad.g.localToWorld(t));
      cam.f = fov;
      cam.k = o.k ?? 3;
      if (cam.snap || o.snap) {
        cam.p.copy(PO);
        cam.t.copy(TO);
        cam.snap = false;
      }
    };
    let tick = null,
      spin = 0;
    const step = (dt) => {
      cam.p.lerp(PO, 1 - Math.exp(-cam.k * dt));
      cam.t.lerp(TO, 1 - Math.exp(-cam.k * 1.2 * dt));
      try {
        tick?.(dt);
      } catch (e) {
        console.error('pioneer:', e);
        tick = null;
      }
      return G.dead;
    };
    ctx.game = {
      still: true,
      id: 'pioneer',
      view: (cm) => {
        cm.position.copy(cam.p);
        if (spin) {
          const d = cam.p.clone().sub(cam.t),
            a = spin;
          cm.position.set(cam.t.x + d.x * Math.cos(a) + d.z * Math.sin(a), cam.p.y, cam.t.z - d.x * Math.sin(a) + d.z * Math.cos(a));
        }
        cm.lookAt(cam.t);
        cm.fov += (cam.f - cm.fov) * 0.12;
      },
    };
    E.mode = 'talk';
    document.documentElement.dataset.mode = 'game';
    tells.push(step);
    // keys: only what the open step asks for
    const KEYS = new Map(),
      laid = [],
      kd = (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const h = KEYS.get(e.code);
        if (!h) return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) h(true);
      },
      ku = (e) => {
        const h = KEYS.get(e.code);
        if (h) {
          e.preventDefault();
          h(false);
        }
      },
      let0 = () => {
        held.clear();
        for (const n of click) n();
      };
    addEventListener('keydown', kd, true);
    addEventListener('keyup', ku, true);
    addEventListener('blur', let0);
    document.addEventListener('visibilitychange', let0);
    const dock = (text, ...kids) => {
        KEYS.clear();
        held.clear();
        click.clear();
        for (const [c, h, off] of laid.splice(0)) {
          for (const k of c) KEYS.set(k, h);
          click.add(off);
        }
        f.ft.replaceChildren(ui.el('div', { class: 'u-dock' }, text ? ui.el('p', { class: 'u-say' }, text) : null, ...kids));
      },
      bare = () => {
        KEYS.clear();
        held.clear();
        click.clear();
        f.ft.replaceChildren();
      };
    const hold = (label, icon, name, codes, half) => {
      const b = ui.button(label, { icon });
      b.classList.add('u-hold', half ? 'half' : 'any');
      if (codes[1] && !ui.touch) b.prepend(ui.key(codes[1]));
      const set = (v) => {
        if (v && !held.has(name)) taps++;
        v ? held.add(name) : held.delete(name);
        v ? (b.dataset.down = 1) : b.removeAttribute('data-down');
      };
      b.onpointerdown = (e) => {
        e.preventDefault();
        b.setPointerCapture?.(e.pointerId);
        set(true);
      };
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => set(false));
      laid.push([codes[0], set, () => set(false)]);
      return b;
    };
    const order = (t) => {
        snd('whistle', me(), 0.01);
        f.how(t);
      },
      boys = () => crew.filter((k) => !k.ghost),
      shout = (t, p, s = 1.6) => {
        const k = pick(boys());
        if (t) f.how(t);
        for (const b of p ? boys() : []) pose(b, p, s, Math.random() * 0.3);
        void k;
      };
    const prog = (b = 0, n = 1) => f.progress((c.s + b / n) / names, `Stage ${c.s + 1} of ${names}: ${P.stages[c.s].name}`),
      R = () => (c.r[c.s] ??= {});
    const at = (job) => [0, 1, 2, 3].filter((p) => c.job[p] === job),
      force = (job) => {
        const L = at(job);
        return (
          (L.length ? Math.min(1, 0.6 + L.length * 0.2) : 0.3) *
          (0.5 + 0.5 * Math.min(1, L.reduce((s, p) => s + c.en[p], 0) / (L.length || 1) / 45))
        );
      };

    // ---- where each patrol stands. Nobody under anything that moves
    // middle and half sizes of what lies or stands on the ground now: a frame that is still down lies beyond its feet
    // round what lies or stands, never through it: corners of the boxes, shortest way
    const boxes = () => {
      const L = [],
        n = c.s,
        S = P.spars.filter((s) => Math.floor(s.st) < n),
        m = (o) => S.flatMap((s) => [s.a[o], s.b[o]]);
      if (S.length) {
        const x = m('x'),
          z = m('z'),
          a = Math.min(...x),
          b = Math.max(...x),
          e = Math.min(...z),
          g = Math.max(...z);
        L.push([(a + b) / 2, (e + g) / 2, (b - a) / 2, (g - e) / 2]);
      }
      const U = UP[id]?.[n];
      if (U && U.ax !== 'y' && pad.live && pad.live.k < 0.5) L.push(floorAt(U));
      return L;
    };
    const route = (k, u, v) => {
      if (k.ghost || !Number.isFinite(k.x)) return;
      const w = K.at(u, 0, v),
        l = (x, z) => {
          const p = pad.g.worldToLocal(V(x, 0, z));
          return [p.x, p.z];
        },
        A = l(k.x, k.z),
        B = l(w[0], w[2]),
        far = (q, [x, z, a, b]) => Math.max(Math.abs(q[0] - x) - a, Math.abs(q[1] - z) - b),
        R4 = boxes()
          .map((q) => [q, Math.min(0.5, far(A, q) - 0.02, far(B, q) - 0.02)])
          .filter((q) => q[1] > 0),
        hit = (p, q) =>
          R4.some(([[x, z, a, b], m]) => {
            let lo = 0,
              hi = 1;
            for (const [o, c0, h] of [
              [0, x, a + m],
              [1, z, b + m],
            ]) {
              const d = q[o] - p[o];
              if (Math.abs(d) < 1e-6) {
                if (Math.abs(p[o] - c0) > h) return false;
                continue;
              }
              const s = (c0 - h - p[o]) / d,
                e = (c0 + h - p[o]) / d;
              lo = Math.max(lo, Math.min(s, e));
              hi = Math.min(hi, Math.max(s, e));
            }
            return lo < hi;
          });
      if (!R4.length || !hit(A, B)) return;
      const N = [
          A,
          B,
          ...R4.flatMap(([[x, z, a, b]]) =>
            [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ].map(([i, j]) => [x + i * (a + 0.62), z + j * (b + 0.62)]),
          ),
        ],
        D = N.map((_, i) => (i ? 1e9 : 0)),
        F = [];
      for (let n = 0; n < 5; n++)
        for (let i = 0; i < N.length; i++)
          if (D[i] < 1e9)
            for (let j = 1; j < N.length; j++) {
              const d = D[i] + Math.hypot(N[i][0] - N[j][0], N[i][1] - N[j][1]);
              if (d < D[j] - 1e-6 && !hit(N[i], N[j])) {
                D[j] = d;
                F[j] = i;
              }
            }
      if (D[1] > 1e8) return;
      const out = [];
      for (let i = F[1]; i; i = F[i]) {
        const p = pad.w(N[i][0], 0, N[i][1]);
        out.unshift([p.x, p.z]);
      }
      return out;
    };
    const send = (k, u, v, h, p, o = {}) => send0(k, u, v, h, p, { ...o, via: route(k, u, v) }),
      put = (_, k, x, z, lx, lz, p, o) => {
        const [u, v] = pad.uv(x, z);
        return send(k, u, v, pad.h + Math.atan2(lx - x, lz - z), p, o);
      };
    // where the two ropes hold the frame just now; the boys' own ropes lead there
    const PT = [
        [0, 0, 0],
        [0, 0, 0],
      ],
      hung = (U) => {
        const L = pad.live;
        if (!L || !U) return;
        L.pin.updateWorldMatrix(true, true);
        U.at.forEach((q, e) => {
          const p = UV(L.rise.localToWorld(V(...q)));
          PT[e][0] = p[0];
          PT[e][1] = p[1];
          PT[e][2] = p[2];
        });
      };
    /** On the way of the carriers, or between them and the camera beside them. */
    const lane = (x, z, m = 2) => {
      if (!P.stages[c.s]?.do.includes('carry')) return false;
      const l = (q) => pad.g.worldToLocal(V(...K.at(q[0], 0, q[1]))),
        a = l(PILE),
        b = l(BOARD),
        n = Math.hypot(a.x, a.z),
        dx = -a.x / n,
        dz = -a.z / n,
        ws = pad.w(0, 0, 0),
        wp = pad.w(-dz, 0, dx),
        s0 = K.at(PILE[0], 0, PILE[1]),
        bd = K.at(BOARD[0], 0, BOARD[1]),
        e = (bd[0] - s0[0]) * (wp.x - ws.x) + (bd[2] - s0[2]) * (wp.z - ws.z) > 0 ? -1 : 1,
        t = (x - a.x) * dx + (z - a.z) * dz,
        s = (-(x - a.x) * dz + (z - a.z) * dx) * e;
      void b;
      return t > -1 && t < n + 0.5 && s > -m && s < 6.5;
    };
    /** Free places in two rings, off the way of the carriers and of the ropes. */
    const ring = (n, U) => {
        const [cx, cz, hx, hz] = floorAt(U),
          solid = boxes(),
          D = U?.d ?? [0, 1],
          L = [];
        for (const f of [2.7, 3.8])
          for (let i = 0; i < 16; i++) {
            const t = ((i + 0.5) / 16) * 6.283,
              x = cx + Math.cos(t) * (hx + f),
              z = cz + Math.sin(t) * (hz + f),
              w = pad.uv(x, z),
              g = K.at(w[0], 0, w[1]);
            if (
              lane(x, z) ||
              !inside(g[0], g[2], 0.6) ||
              solid.some((q) => Math.abs(x - q[0]) < q[2] + 0.7 && Math.abs(z - q[1]) < q[3] + 0.7)
            )
              continue;
            if (D[0] ? x * D[0] > 0 && Math.abs(z) < 2.6 : z > 0 && Math.abs(x - (U?.p[0] ?? 0)) < 2.8) continue;
            L.push([x, z, cx, cz]);
          }
        if (L.length) {
          const q = L[n % L.length],
            w = Math.floor(n / L.length) * 0.6;
          return [q[0] + w, q[1], q[2], q[3]];
        }
        return [cx + (n % 4) - 2, cz + hz + 4 + Math.floor(n / 4) * 0.8, cx, cz];
      },
      inWay = (x, z) => lane(x, z, 1.6),
      idle = (p) => place(p, c.job[p] ?? 'rest', c.job[p] === 'lash' ? 'watch' : undefined);
    const S2 = [P.size[0] / 2, P.size[2] / 2],
      floorAt = (U) => {
        if (!U || U.ax === 'y' || (pad.live?.k ?? 1) > 0.5) return [0, 0, S2[0], S2[1]];
        const L = pad.live.spars,
          l = Math.max(...L.map((s) => Math.max(s.a.y, s.b.y))),
          z = (o) => L.map((s) => [s.a[o], s.b[o]]).flat(),
          o = U.ax === 'x' ? 'x' : 'z',
          w = z(o),
          a = Math.min(...w),
          b = Math.max(...w);
        return U.ax === 'x'
          ? [(a + b) / 2, U.p[2] - l / 2, (b - a) / 2, l / 2]
          : [U.p[0] - (U.d[0] * l) / 2, (a + b) / 2, l / 2, (b - a) / 2];
      },
      place = (p, job, now) => {
        const T4 = team(p),
          U = UP[id]?.[c.s];
        return Promise.all(
          T4.map((k, i) => {
            const e = i % 2 ? 1 : -1;
            if (job === 'carry') {
              const [u, v] = [PILE[0] - 1.8 + i * 0.95, PILE[1] + 1.35 + (p % 2) * 0.8];
              return send(k, u, v, 0, 'stand');
            } else if (job === 'haul') {
              const D = U?.d ?? [0, 1],
                a = U ? Math.abs(D[0] ? U.at[0][0] : U.at[0][2]) : 1,
                far = (U?.far ?? S2[D[0] ? 0 : 1] + 2.6) + (now ? 0 : 0.4),
                rank = at('haul').indexOf(p),
                s = e,
                row = Math.floor(i / 2) + Math.max(0, rank) * 2,
                base = U ? (D[0] ? U.at[0][0] : 0) : 0,
                x = D[0] ? base + D[0] * (far + row * 0.75) : (U?.p[0] ?? 0) + s * (U?.w ?? 1.1),
                z = D[0] ? s * U.w : (U?.at[0][2] ?? 0) + far + row * 0.75;
              void a;
              if (!now && inWay(x, z)) {
                const q = ring((at('lash').length + Math.max(0, rank)) * 4 + i, U);
                return put(pad, k, q[0], q[1], q[2], q[3], 'attention');
              }
              const nx = far + row * 0.75 - 1,
                e2 = D[0] && U ? (Math.sign(U.at[0][2]) === s ? 0 : 1) : i % 2,
                to = !U
                  ? undefined
                  : row
                    ? (([u, v]) => [u, 0.98, v])(D[0] ? pad.uv(base + D[0] * nx, z) : pad.uv(x, U.at[0][2] + nx))
                    : PT[e2];
              return put(pad, k, x, z, D[0] ? base : x, D[0] ? z : 0, now ? 'haul' : 'attention', { to });
            } else if (job === 'lash') {
              const n = i + (at('lash').indexOf(p) % 2) * 4,
                a = (n / 8) * 6.283 + 0.4,
                far = 0.65,
                [cx, cz, hx, hz] = floorAt(U);
              if (now === 'watch') {
                const q = ring(Math.max(0, at('lash').indexOf(p)) * 4 + i, U);
                return put(pad, k, q[0], q[1], q[2], q[3], 'atease');
              }
              return put(pad, k, cx + Math.cos(a) * (hx + far), cz + Math.sin(a) * (hz + far), cx, cz, 'lash', { low: true });
            } else if (job === 'check') {
              const sx = id === 'gateway' ? 1 : -1,
                sz = sx > 0 || (U?.d?.[0] && pad.live) ? -1 : 1;
              return put(
                pad,
                k,
                sx * (S2[0] + 1.8 + (i % 2) * 0.7 + (p % 2) * 1.6),
                sz * (S2[1] + 0.4 + Math.floor(i / 2) * 0.8 + (p > 1 ? 1.8 : 0)),
                0,
                0,
                'stand',
              );
            } else {
              const [u, v] = [MUSTER[0] + (i - 1.5) * 0.85, MUSTER[1] + p * 0.75 - 1];
              return send(k, u, v, Math.PI, 'atease');
            }
          }),
        );
      };
    const wide = (k = 1, o) => {
      const h = P.size[1],
        r = Math.max(P.size[0] * (id === 'bridge' ? (innerHeight > innerWidth ? 0.75 : 0.52) : 1.1), P.size[2], h * 1.5);
      look([r * 0.52 * k, h * 0.42 + 1.4, r * 1.02 * k + 2.2], [0, h * 0.47, 0], 48, o);
    };

    /** Camera as near as it can be with all these points between the header and the panel. a: from which side, seen from above in the frame of the pad. */
    const eye = new T.PerspectiveCamera(46, 1, 0.1, 100),
      fit = (pts, a, el, k) => {
        const q = innerHeight > innerWidth,
          flat = innerHeight < 481 && !q,
          lo = flat ? -0.12 : q ? -0.3 : -0.36,
          hi = flat ? 0.56 : 0.62,
          dir = pad.w(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)).sub(pad.g.position),
          t = new T.Box3().setFromPoints(pts).getCenter(V(0, 0, 0)),
          X = V(0, 0, 0),
          Y = V(0, 0, 0),
          p = V(0, 0, 0),
          tn = Math.tan((23 * Math.PI) / 180);
        let d = 14;
        eye.aspect = innerWidth / innerHeight;
        eye.updateProjectionMatrix();
        for (let n = 0; n < 14; n++) {
          eye.position.copy(t).addScaledVector(dir, d);
          eye.lookAt(t);
          eye.updateMatrixWorld(true);
          let x0 = 9,
            x1 = -9,
            y0 = 9,
            y1 = -9;
          for (const o of pts) {
            p.copy(o).project(eye);
            x0 = Math.min(x0, p.x);
            x1 = Math.max(x1, p.x);
            y0 = Math.min(y0, p.y);
            y1 = Math.max(y1, p.y);
          }
          X.setFromMatrixColumn(eye.matrixWorld, 0);
          Y.setFromMatrixColumn(eye.matrixWorld, 1);
          t.addScaledVector(X, ((x0 + x1) / 2) * d * tn * eye.aspect).addScaledVector(Y, ((y0 + y1) / 2 - (lo + hi) / 2) * d * tn);
          d = clamp(d * clamp(Math.max((x1 - x0) / 1.8, (y1 - y0) / (hi - lo)), 0.7, 1.5), 4, 26);
        }
        PO.copy(t).addScaledVector(dir, d);
        PO.y = Math.max(0.5, PO.y);
        TO.copy(t);
        cam.f = 46;
        cam.k = k ?? 3;
      };

    // ---- 1. orders
    const orders = async () => {
      const st = P.stages[c.s],
        need = [
          ...new Set(st.do.map((b) => ({ spar: null, guy: 'haul' })[b] === undefined ? b : { spar: null, guy: 'haul' }[b]).filter(Boolean)),
        ],
        L = [...new Set([...need, 'check', 'rest'])];
      for (let p = 0; p < 4; p++) if (!L.includes(c.job[p])) c.job[p] = need[p % need.length];
      for (const q of need)
        if (!at(q).length) {
          const p = [0, 1, 2, 3]
            .filter((p) => (c.job[p] === 'rest' ? false : at(c.job[p]).length > 1 || !need.includes(c.job[p])))
            .sort((a, b) => c.en[b] - c.en[a])[0];
          if (p !== undefined) c.job[p] = q;
        }
      G.jobs = L;
      wide(1.15);
      const text = (p) => `${PATROL[p]}: ${JOB[c.job[p]]}, ${Math.round(c.en[p])}%`;
      const B = PATROL.map((n, p) => {
          const b = ui.button(text(p), { icon: c.en[p] < 35 ? 'battery' : null, on: () => turn(p) });
          if (!ui.touch) b.prepend(ui.key(p + 1));
          return b;
        }),
        turn = (p) => {
          c.job[p] = L[(L.indexOf(c.job[p]) + 1) % L.length];
          B[p].querySelector('span').textContent = text(p);
          E.sfx('tick');
          idle(p);
          pose(team(p)[0], 'salute', 1);
        };
      f.how(
        c.s
          ? `Next: ${st.name.toLowerCase()}. Tired patrols work badly, let them rest.`
          : 'Four patrols of four. Tap one to change its order.',
      );
      dock(
        `Needed now: ${need.map((q) => JOB[q].toLowerCase()).join(', ')}.`,
        ui.el('div', { class: 'u-list', data: { cols: 2 } }, B),
        ui.button('Carry on', { kind: 'main', icon: 'check' }),
      );
      const go = f.ft.querySelector('[data-kind=main]');
      go.querySelector('span').textContent = c.s ? 'Go' : 'Start work';
      for (let p = 0; p < 4; p++) {
        KEYS.set('Digit' + (p + 1), (d) => d && turn(p));
        idle(p);
      }
      await W(
        new Promise((r) => {
          go.onclick = r;
          KEYS.set('Enter', (d) => d && r());
          KEYS.set('Space', (d) => d && r());
          if (!ui.touch) go.focus({ preventScroll: true });
        }),
      );
      const missing = need.filter((q) => !at(q).length && q !== 'check');
      bare();
      if (missing.length) {
        shout(`Nobody was told to ${missing[0]}, sir. The others help, slowly.`);
        await nap(1.5);
      } else pose(team(0)[0], 'salute', 1.2);
      R().w = {};
      for (const q of ['carry', 'haul', 'lash', 'check']) R().w[q] = +force(q).toFixed(2);
      for (let p = 0; p < 4; p++) {
        const q = c.job[p];
        c.en[p] =
          q === 'rest' || !need.includes(q)
            ? Math.min(100, c.en[p] + (q === 'rest' ? 42 : q === 'check' ? -8 : 20))
            : Math.max(4, c.en[p] - COST[q] / at(q).length);
      }
      return 1;
    };

    // ---- 2. the right spar: three lie in front of the rack
    const sparPick = async () => {
      const [len, dia, name] = P.stages[c.s].spar,
        r = dia / 200,
        L0 = len,
        W3 = [
          { ok: 1 },
          ...[
            { thin: 1, t: 'That one bends when a pigeon lands on it.' },
            { short: 1, t: `${ends(len * 0.58)} ends. That is the short length, it would lash fine, to nothing.` },
            { crack: 1, t: 'You hear it tick. There is a crack right through the middle.' },
          ]
            .sort(() => Math.random() - 0.5)
            .slice(0, 2),
        ].sort(() => Math.random() - 0.5),
        g = new T.Group();
      K.set(g, PILE[0] - 0.2, 0, PILE[1] + 2.1, 0);
      g.userData.live = true;
      const rest = new Build().surface('timber');
      for (const x of [-L0 * 0.32, L0 * 0.32])
        (rest.bar('#6f5336', [x, 0.09, -0.2], [x, 0.09, 1.8], 0.09, low ? 8 : 18),
          [
            [-0.2, -1],
            [1.8, 1],
          ].forEach(([z, s]) => cap(rest, '#b8966a', V(x, 0.09, z), V(0, 0, s), 0.09, low ? 8 : 18)));
      g.add(rest.mesh(wood));
      const M = W3.map((q, i) => {
        const b = new Build(),
          l = q.short ? L0 * 0.58 : L0,
          rr = q.thin ? r * 0.5 : r,
          n = 6;
        b.surface('timber');
        if (q.crack) {
          for (let k = 0; k < n; k++) {
            const y = (x) => -0.05 * Math.sin((x / l + 0.5) * Math.PI) * 0.6;
            const a = -l / 2 + (l * k) / n,
              z = -l / 2 + (l * (k + 1)) / n;
            b.bar('#a98455', [a, y(a), 0], [z + 0.01, y(z), 0], rr, low ? 8 : 20);
          }
          {
            const col = LEN.find((q) => l <= q[0])[2];
            for (const s of [-1, 1]) b.bar(col, [(s * l) / 2, 0, 0], [s * (l / 2 - 0.12), -0.006, 0], rr * 1.03, 20);
          }
          for (let k = 0; k < 9; k++)
            b.bar(
              '#3a2716',
              [-0.34 + k * 0.08, rr * 0.93 - 0.028 + (k % 2) * 0.012, rr * (0.12 + (k % 2) * 0.2)],
              [-0.26 + k * 0.08, rr * 0.93 - 0.028 + ((k + 1) % 2) * 0.012, rr * (0.12 + ((k + 1) % 2) * 0.2)],
              0.011,
              5,
            );
          for (const s of [-1, 1]) cap(b, '#dcc294', V((s * l) / 2, 0, 0), V(s, 0, 0), rr * 1.03, 16);
        } else spar(b, { a: V(-l / 2, 0, 0), b: V(l / 2, 0, 0), r: rr, band: 1 }, i + 2, low);
        const m = b.mesh(wood);
        m.position.set(q.short ? -L0 * 0.12 : 0, 0.18 + rr, 0.1 + i * 0.7);
        g.add(m);
        q.m = m;
        return m;
      });
      ctx.scene.add(g);
      const O = g.position,
        sc = (x, y, z) => pad.g.worldToLocal(g.localToWorld(V(x, y, z))).toArray();
      g.updateMatrixWorld(true);
      const fit = Math.max(0.72, (L0 * 1.12) / (4.4 * Math.min(1.5, innerWidth / innerHeight) * (innerHeight > innerWidth ? 1.42 : 1)));
      look(sc(0, 2.6 * fit, 0.75 + 3.9 * fit), sc(0, 0.1, 0.75), 46, { drop: -0.03 });
      void O;
      G.right = W3.findIndex((q) => q.ok);
      let done;
      const got = new Promise((q) => (done = q)),
        ch = ui.choices(
          [
            ['Back', 0],
            ['Middle', 1],
            ['Front', 2],
          ],
          { cols: 2 },
        );
      f.how(`Pick the ${name}: ${ends(len).toLowerCase()} ends, ${dia} cm thick, no cracks.`);
      dock('', ch.el);
      ch.picked.then(done);
      const tap = (e) => {
        if (e.target.closest('.u-dock,.u-head')) return;
        let b = -1,
          bd = 70;
        for (let i = 0; i < 3; i++)
          for (let k = -4; k <= 4; k++) {
            const p = g.localToWorld(V((k / 8) * (W3[i].short ? L0 * 0.58 : L0) + M[i].position.x, 0.2, M[i].position.z)).project(E.camera),
              d = Math.hypot((p.x / 2 + 0.5) * innerWidth - e.clientX, (0.5 - p.y / 2) * innerHeight - e.clientY);
            if (d < bd) {
              bd = d;
              b = i;
            }
          }
        if (b >= 0) done(b);
      };
      H.addEventListener('pointerdown', tap);
      try {
        let i = await W(got);
        const lift = (i) => {
          let t = 0;
          tick = (dt) => {
            t = Math.min(1, t + dt * 2.4);
            M[i].position.y = 0.18 + r + Math.sin(t * Math.PI * 0.5) * 0.4;
            M[i].rotation.y = Math.sin(t * Math.PI) * 0.12;
          };
          snd('wood', g.position, 1, 0.8);
        };
        H.removeEventListener('pointerdown', tap);
        lift(i);
        let q = W3[i];
        if (q.ok) {
          E.sfx('good');
          shout(pick(['Solid, straight, heavy. That is the one.', 'You knock on it. It knocks back. Good.']));
          R().s = 1;
          await nap(1.3);
        } else {
          E.sfx('bad');
          if (R().w?.check > 0.45 && at('check').length) {
            shout(`${PATROL[at('check')[0]]} patrol: Sir, permission to check. ${q.t}`);
            await nap(2.2);
            const L = W3.map((w, k) => [['Back', 'Middle', 'Front'][k], k]).filter(([, k]) => k !== i),
              c2 = ui.choices(L, { cols: 2 });
            M[i].position.y = 0.18 + r;
            tick = null;
            dock('Your patrol caught it. One more look.', c2.el);
            i = await W(c2.picked);
            q = W3[i];
            lift(i);
            R().s = q.ok ? 0.85 : 0.25;
            shout(q.ok ? 'Better. Good eyes, that patrol.' : q.t);
            E.sfx(q.ok ? 'good' : 'bad');
            await nap(1.6);
          } else {
            shout(q.t + ' Too late, they are carrying it.');
            R().s = q.thin ? 0.35 : 0.2;
            await nap(2);
          }
        }
      } finally {
        H.removeEventListener('pointerdown', tap);
        tick = null;
        ctx.scene.remove(g);
        g.traverse((o) => o.geometry?.dispose());
        bare();
      }
      return R().s;
    };

    // ---- flying spars: from where they were laid down into their places, one by one
    const fly = async (from, L = pad.live, secs = 0.42, gap = 0.16) => {
      if (!L.wood || !L.spars.length) return;
      const S = L.spars,
        N = S.length || 0,
        all = [],
        q0 = new T.Quaternion(),
        Y = V(0, 1, 0);
      gap = Math.min(gap, 3.2 / N);
      let shown = 0;
      for (let i = 0; i < N; i++) {
        const s = S[i],
          mid = s.a.clone().add(s.b).multiplyScalar(0.5),
          d = s.b.clone().sub(s.a),
          l = d.length(),
          m = new T.Mesh(new T.CylinderGeometry(s.r * 0.97, s.r, l, low ? 7 : 14), flyM);
        m.visible = false;
        m.castShadow = true;
        L.rise.add(m);
        all.push({ m, mid, q: q0.clone().setFromUnitVectors(Y, d.divideScalar(l)), t: -i * gap });
      }
      L.rise.updateWorldMatrix(true, false);
      const f0 = L.rise.worldToLocal(from.clone()),
        lay = q0.clone().setFromUnitVectors(Y, V(0, 0, 1).applyQuaternion(L.rise.getWorldQuaternion(new T.Quaternion()).invert()));
      let end;
      const done = new Promise((r) => (end = r));
      tick = (dt) => {
        for (const [i, o] of all.entries()) {
          if (o.done) continue;
          o.t += dt;
          if (o.t < 0) continue;
          const k = ease(Math.min(1, o.t / secs));
          o.m.visible = true;
          o.m.position.lerpVectors(f0, o.mid, k);
          o.m.quaternion.slerpQuaternions(lay, o.q, k);
          if (o.t >= secs) {
            o.done = true;
            L.rise.remove(o.m);
            o.m.geometry.dispose();
            shown = i + 1;
            L.wood.geometry.setDrawRange(0, L.we[i]);
            if (i % 2 === 0 || N < 9) snd('wood', pad.g.position, 0.5, 0.8 + Math.random() * 0.5);
            if (shown === N) end();
          }
        }
      };
      try {
        await W(done);
      } finally {
        tick = null;
        for (const o of all)
          if (!o.done) {
            L.rise.remove(o.m);
            o.m.geometry.dispose();
          }
        L.wood.geometry.setDrawRange(0, Infinity);
      }
    };
    const flyM = new T.MeshStandardMaterial({ color: '#a98556', roughness: 0.8 });

    // ---- 3. carry: call the step
    const carry = async () => {
      const L = pad.live,
        w = R().w?.carry ?? 0.5,
        crews = (at('carry').length ? at('carry') : [3]).slice(0, 2),
        [pu, pv] = PILE,
        C = pad.g.position,
        s0 = K.at(pu, 0, pv),
        dir = V(C.x - s0[0], 0, C.z - s0[2]),
        dist = dir.length();
      dir.normalize();
      const lift = (q, a, b) => ease(clamp((q - a) / (b - a), 0, 1)),
        side = V(-dir.z, 0, dir.x),
        len = Math.min(
          5.2,
          L.spars.reduce((a, s) => Math.max(a, s.a.distanceTo(s.b)), 0),
        ),
        stop = Math.max(1.2, dist - Math.max(...S2) - 1.4),
        logs = [],
        uv = (p) => {
          const q = UV(p);
          return [q[0], q[2]];
        },
        H0 = K.H(0);
      const start = 1.7,
        spot = (c0, i, k) =>
          V(s0[0], 0, s0[2])
            .addScaledVector(dir, start + 2 + k - i * 0.95)
            .addScaledVector(side, (c0 - (crews.length - 1) / 2) * 1.7),
        hd = Math.atan2(dir.x, dir.z) - H0;
      look([-1.2, 3, S2[1] + 6.4], [0, 0.9, 0], 48);
      f.how('Get under it. Shoulders ready.');
      const mid = pad.g.worldToLocal(V(s0[0], 0, s0[2]).addScaledVector(dir, start + 1)),
        bd = K.at(BOARD[0], 0, BOARD[1]),
        away = (bd[0] - s0[0]) * side.x + (bd[2] - s0[2]) * side.z > 0 ? -1 : 1,
        sd = pad.g.worldToLocal(
          V(s0[0], 0, s0[2])
            .addScaledVector(dir, start + 2.6)
            .addScaledVector(side, away * 5.5),
        );
      look([sd.x, 2.5, sd.z], [mid.x, 0.7, mid.z], 48);
      const laid2 = (o) => {
        const p = spot(o.j, 1.5, 0);
        o.m.position.set(p.x + side.x * 0.17, 0.06, p.z + side.z * 0.17);
        o.m.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
      };
      for (const [j, p] of crews.entries()) {
        const m = new T.Mesh(new T.CylinderGeometry(0.052, 0.056, len, low ? 8 : 18), flyM);
        m.castShadow = true;
        m.userData.live = true;
        ctx.scene.add(m);
        logs.push({ m, T4: team(p), j, q: 0 });
        laid2(logs[j]);
      }
      const gone = () => {
        tick = null;
        for (const o of logs) {
          ctx.scene.remove(o.m);
          o.m.geometry.dispose();
        }
      };
      try {
        await W(
          Promise.race([
            Promise.all(
              crews.flatMap((p, j) =>
                team(p).map((k, i) => {
                  const [u, v] = uv(spot(j, i, 0));
                  return send(k, u, v, hd, 'stand', { prop: false });
                }),
              ),
            ),
            wait(9000),
          ]),
        );
        for (const p of crews) for (const k of team(p)) pose(k, 'lift', 1.5);
        let u = 0;
        tick = (dt) => {
          u += dt;
          for (const o of logs) o.m.position.y = 0.06 + 1.02 * (o.q = lift(u, 0.6, 1.4));
        };
        await nap(0.6);
        snd('wood', s0, 1, 0.7);
        await nap(0.85);
      } catch (e) {
        gone();
        throw e;
      }
      G.logs = logs;
      const run = Math.max(2, stop - 3.7),
        secs = run / 1.18 + 0.8;
      let t = 0,
        hit = [],
        beat = 0;
      const N = Math.max(5, Math.min(9, Math.round(secs / 0.85))),
        BT = 0.85,
        wd = 0.13 + 0.13 * w,
        gg = ui.gauge(['Too early', 'Too late']),
        b = hold('Left', 'here', 'step', [['Space', 'Enter', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'], 'Space'], false);
      f.how('Call the step when the needle is in the green.');
      dock('', gg, b);
      const shoulder = (o, dt) => {
        const a = o.T4[0],
          z = o.T4[3],
          p = V((a.x + z.x) / 2, 0, (a.z + z.z) / 2),
          d = V(a.x - z.x, 0, a.z - z.z);
        if (d.lengthSq() < 0.2) d.copy(dir);
        d.normalize();
        const wob = 1 - (hit.length ? hit.reduce((q, r) => q + r, 0) / hit.length : 0.7);
        void dt;
        d.y = Math.sin(t * 7 + o.j) * 0.05 * wob * (o.down ? 0 : 1);
        o.m.position.set(
          p.x + side.x * 0.17,
          0.06 + 1.02 * o.q + (o.down ? 0 : Math.abs(Math.sin((t * Math.PI) / BT)) * 0.03),
          p.z + side.z * 0.17,
        );
        o.m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
      };
      const follow = () => {
        const p = V(0, 0, 0);
        for (const o of logs) p.add(o.m.position);
        p.divideScalar(logs.length);
        const a = pad.g.worldToLocal(
            p
              .clone()
              .addScaledVector(side, away * 4.6)
              .addScaledVector(dir, 1.6),
          ),
          b = pad.g.worldToLocal(p.clone().addScaledVector(dir, 0.3));
        look([a.x, 1.9, a.z], [b.x, 0.75, b.z], 48);
      };
      const all = Promise.all(
        crews.flatMap((p, j) =>
          team(p).map((k, i) => {
            const [u, v] = uv(spot(j, i, run));
            return send(k, u, v, hd, 'carry', { prop: false, run: false, speed: 1.2 });
          }),
        ),
      );
      let seen = taps,
        used = false,
        end;
      const fin = new Promise((r) => (end = r));
      let lt = 0;
      all.then(() => {
        lt = t;
      });
      tick = (dt) => {
        t += dt;
        for (const o of logs) shoulder(o, dt);
        follow();
        const ph = (t / BT) % 1,
          n = Math.floor(t / BT);
        if (n > beat) {
          if (!used) hit.push(0.25);
          used = false;
          beat = n;
          b.querySelector('span').textContent = beat % 2 ? 'Right' : 'Left';
          prog(0.2 + (0.1 * beat) / N, 1);
        }
        gg.set(ph, 0.5 - wd, 0.5 + wd);
        const d = taps !== seen;
        seen = taps;
        if (d && !used) {
          used = true;
          const e = Math.abs(ph - 0.5),
            s = e < wd ? 1 : Math.max(0, 1 - (e - wd) * 5);
          hit.push(s);
          snd('step', logs[0].m.position, 1.2, s > 0.6 ? 0.8 : 1.3);
          if (s < 0.3) snd('wood', logs[0].m.position, 0.6, 1.5);
          f.how(s > 0.9 ? (beat % 2 ? 'Right!' : 'Left!') : s > 0.4 ? 'Nearly together.' : 'Somebody steps on somebody.');
        }
        if (beat >= N || t > secs + 6) end();
      };
      try {
        await W(fin);
        await W(Promise.race([all, wait(2500)]));
        const s = clamp(hit.reduce((a, q) => a + q, 0) / Math.max(1, hit.length), 0, 1);
        R().c = +s.toFixed(2);
        bare();
        let td = 0;
        for (const p of crews) for (const k of team(p)) pose(k, 'lower', 2);
        tick = (dt) => {
          t += dt;
          td += dt;
          for (const o of logs) {
            o.down = true;
            o.q = 1 - lift(td, 0.05, 0.85);
            shoulder(o, dt);
          }
          follow();
        };
        await nap(0.85);
        snd('thud', logs[0].m.position, 1, 0.8);
        shout(
          s > 0.8
            ? 'Down together. One sound. Beautiful.'
            : s > 0.5
              ? 'Down. Mostly at the same time.'
              : 'Down, in four parts. Mind your toes, all of you.',
        );
        const from = logs[0].m.position.clone();
        await nap(1.05);
        for (const o of logs) o.m.visible = false;
        UP[id]?.[c.s] && !UP[id][c.s].bundle && pad.raise(0);
        wide(1.05);
        for (const p of crews) team(p).forEach((k) => pose(k, 'stand', 8));
        if (!UP[id]?.[c.s]?.bundle) await fly(from);
        for (const p of crews) place(p, at('lash').length ? 'check' : 'lash');
      } finally {
        tick = null;
        for (const o of logs) {
          ctx.scene.remove(o.m);
          o.m.geometry.dispose();
        }
      }
      return R().c;
    };

    // ---- 4. the lashing: choose it, wind it, pull it tight
    const lashing = async () => {
      const L = pad.live,
        i = pad.key(c.s),
        j = P.joints[i],
        S = j.ids.map((q) => P.spars[q]),
        J = near(S[0], S[1]),
        ctr = j.p ? V(...j.p) : J.p.clone().add(J.q).multiplyScalar(0.5),
        st = P.stages[c.s];
      if (L.wood) L.wood.geometry.setDrawRange(0, Infinity);
      for (const p of at('lash')) place(p, 'lash', 'watch');
      L.rise.updateWorldMatrix(true, true);
      // the camera goes to the side of the joint one can see best: away from the middle, never into the ground
      const cw = L.rise.localToWorld(ctr.clone()),
        rot = L.rise.getWorldQuaternion(new T.Quaternion()),
        axis = S[0].b.clone().sub(S[0].a).normalize().applyQuaternion(rot),
        n0 = (j.p ? S[1].a.clone().add(S[1].b).sub(S[0].a).sub(S[0].b) : J.q.clone().sub(J.p)).applyQuaternion(rot);
      n0.addScaledVector(axis, -n0.dot(axis));
      if (n0.lengthSq() < 1e-5) n0.set(axis.z, 0, -axis.x);
      n0.normalize();
      if (j.p) n0.cross(axis).normalize();
      const mid = V(0, 0, 0);
      for (const s of L.spars) mid.add(s.a).add(s.b);
      mid.divideScalar(L.spars.length * 2);
      const mw = L.rise.localToWorld(mid),
        cand = [n0.clone(), n0.clone().negate()]
          .map((d) => {
            if (d.y < 0.25) d.y = 0.25;
            d.normalize();
            const q = cw.clone().addScaledVector(d, 1.2);
            return [q.distanceTo(mw) + (q.y < 0.5 ? -4 : 0) + d.y * 0.6, d];
          })
          .sort((a, b) => b[0] - a[0])[0][1],
        D = innerHeight > innerWidth ? 1.5 : 1.25,
        big2 = Math.max(...S.map((s) => s.r)) / 0.05,
        cl = (v) => pad.g.worldToLocal(v).toArray(),
        eye = cw.clone().addScaledVector(cand, D * Math.sqrt(big2));
      look(cl(eye), cl(cw.clone()), 40, { near: true, k: 4 });
      const u0 = ROPE,
        tie = V(0, 0, 0);
      void u0;
      let keyM = null;
      const drawn = (part, q) => {
        if (keyM) {
          L.rise.remove(keyM);
          keyM.geometry.dispose();
          keyM = null;
        }
        if (part <= 0) return;
        const b = new Build().surface('fabric');
        lash(b, P, j, q, low, i + 3, part, '#e6d3a2');
        keyM = pad.add(b, ropeM, L.rise);
      };
      const n = strands(P, j, 1, true, i + 3).length,
        knew = m.knew[st.kind];
      f.how(knew ? 'Which lashing goes here?' : CLUE[st.kind]);
      G.right = KNOTS.findIndex((k) => k[1] === st.kind);
      const ch = ui.choices(KNOTS, { cols: 2 });
      dock('', ch.el);
      const v = await W(ch.picked);
      let q0 = 1;
      if (v !== st.kind) {
        q0 = 0.6;
        E.sfx('bad');
        shout(
          `${{ square: 'Square', diagonal: 'Diagonal', shear: 'Shear', tripod: 'Tripod' }[v]}? It slips off twice. ${KNOTS.find((k) => k[1] === st.kind)[0]} lashing, everybody saw that.`,
        );
        await nap(2);
      } else {
        E.sfx('good');
        m.knew[st.kind] = 1;
      }
      const rl = busyRopes[0],
        turns = Math.min(n, 6),
        pr = V(0, 0, 0),
        sp = () => {
          pr.copy(cw).project(E.camera);
          return [(pr.x / 2 + 0.5) * innerWidth, (0.5 - pr.y / 2) * innerHeight];
        },
        right = V(0, 0, 0),
        up = V(0, 0, 0);
      let ang = 0,
        lastA = null,
        turned = 0,
        wound = 0,
        finger = null,
        tq = [],
        rad = [],
        side = null,
        vis = 0;
      const down = (e) => {
          if (finger !== null || e.target.closest('.u-dock,.u-head')) return;
          finger = e.pointerId;
          lastA = null;
          mv(e);
        },
        mv = (e) => {
          if (e.pointerId !== finger) return;
          const [x, y] = sp(),
            dx = e.clientX - x,
            dy = e.clientY - y,
            r = Math.hypot(dx, dy);
          if (r < 14) {
            lastA = null;
            return;
          }
          const a = Math.atan2(dy, dx);
          if (lastA !== null) {
            const d = Math.atan2(Math.sin(a - lastA), Math.cos(a - lastA));
            turned += Math.abs(d) < 1.6 ? d : 0;
          }
          lastA = a;
          ang = a;
          rad.push(r);
          if (rad.length > 400) rad.shift();
        },
        upp = (e) => {
          if (e.pointerId === finger) {
            finger = null;
            lastA = null;
          }
        };
      H.addEventListener('pointerdown', down);
      H.addEventListener('pointermove', mv);
      for (const t of ['pointerup', 'pointercancel']) H.addEventListener(t, upp);
      const part = async (from, to, say1) => {
        let end;
        const fin = new Promise((r) => (end = r));
        turned = 0;
        const k0 = hold('Wind', 'restart', 'wind', [['KeyR', 'ArrowUp', 'KeyW'], null], false);
        const flip = (s) => (d) => {
          if (d && side !== s) {
            if (side) turned += 1.6;
            else turned += 0.8;
            side = s;
            ang += 1.6;
          }
        };
        f.how(say1);
        dock(`${wound} of ${turns} turns`, k0);
        KEYS.set('ArrowLeft', flip('l'));
        KEYS.set('ArrowRight', flip('r'));
        KEYS.set('KeyA', flip('l'));
        KEYS.set('KeyD', flip('r'));
        const label = f.ft.querySelector('.u-say');
        tick = (dt) => {
          if (held.has('wind')) {
            turned += dt * 4.2;
            ang += dt * 4.2;
          }
          const w = Math.min(to, from + Math.floor(Math.abs(turned) / 5.9));
          if (w !== wound) {
            wound = w;
            drawn(wound / turns, 0.86);
            snd('rub', cw, 0.8, 0.9 + wound * 0.05);
            snd('cloth', cw, 0.5, 1.2);
            label.textContent = `${wound} of ${turns} turns`;
            prog(0.45 + (0.2 * wound) / turns);
          }
          vis += (ang - vis) * Math.min(1, dt * 14);
          right.setFromMatrixColumn(E.camera.matrixWorld, 0);
          up.setFromMatrixColumn(E.camera.matrixWorld, 1);
          const e = cw
            .clone()
            .addScaledVector(right, Math.cos(vis) * 0.34 * Math.sqrt(big2))
            .addScaledVector(up, -Math.sin(vis) * 0.34 * Math.sqrt(big2));
          tie
            .copy(cw)
            .addScaledVector(right, Math.cos(vis) * 0.06)
            .addScaledVector(up, -Math.sin(vis) * 0.06);
          rl.set(tie, e, ROPE);
          G.joint = sp();
          if (wound >= to) end();
        };
        await W(fin);
      };
      const pull = async (say1) => {
        const w = R().w?.lash ?? 0.6,
          lo = rnd(0.6, 0.72),
          wd = 0.13 + 0.07 * w;
        let t = 0,
          end,
          was = false;
        const fin = new Promise((r) => (end = r)),
          g2 = ui.gauge(['Loose', 'Crushed']);
        f.how(say1);
        dock('', g2, hold('Hold to pull', 'hand', 'pull', [['Space', 'Enter'], 'Space'], false));
        tick = (dt) => {
          const d = held.has('pull');
          if (d) t = Math.min(1, t + dt * (0.34 + t * 0.5));
          g2.set(t, lo, lo + wd);
          right.setFromMatrixColumn(E.camera.matrixWorld, 0);
          up.setFromMatrixColumn(E.camera.matrixWorld, 1);
          rl.set(
            cw.clone().addScaledVector(right, 0.05),
            cw
              .clone()
              .addScaledVector(right, 0.3 + t * 0.16)
              .addScaledVector(up, -0.24 - t * 0.05),
            ROPE * (1 - t * 0.2),
          );
          if (d && Math.random() < dt * 5) snd('rub', cw, 0.4 + t * 0.6, 0.7 + t);
          if ((was && !d && t > 0.12) || t >= 1) end();
          was = d;
        };
        await W(fin);
        const q = t < lo ? clamp(1 - (lo - t) * 2.6, 0.05, 1) : t > lo + wd ? clamp(1 - (t - lo - wd) * 3, 0.2, 1) : 1;
        E.sfx(q > 0.9 ? 'perfect' : q > 0.55 ? 'ok' : 'bad');
        snd(q > 0.55 ? 'clack' : 'cloth', cw, 0.8, 0.7);
        f.how(
          q > 0.9
            ? 'Tight. It sings a little.'
            : t < lo
              ? 'Still loose. You can see daylight.'
              : 'Too hard. The rope bites into the wood and slips.',
        );
        tq.push(q);
      };
      try {
        const h = Math.ceil(turns / 2),
          how = ui.touch
            ? 'Circle the joint with your finger, or hold Wind.'
            : 'Hold the mouse and circle the joint, or press left and right in turn.';
        await part(0, h, how);
        await pull('First pull. Let go in the green.');
        drawn(h / turns, 0.5 + tq[0] * 0.5);
        await nap(0.5);
        await part(h, turns, 'Now between the spars. This is what makes it bite.');
        await pull('Last pull, then the knot.');
        const mr = rad.reduce((a, b) => a + b, 0) / (rad.length || 1),
          dev = rad.length > 20 ? Math.sqrt(rad.reduce((a, b) => a + (b - mr) ** 2, 0) / rad.length) / mr : 0.25,
          neat = clamp(1.25 - dev, 0.6, 1),
          k = clamp((tq[0] * 0.42 + tq[1] * 0.42 + neat * 0.16) * q0, 0, 1);
        R().k = +k.toFixed(2);
        R().l = +clamp((R().w?.lash ?? 0.5) * (0.78 + 0.22 * k) + rnd(-0.05, 0.05), 0.05, 1).toFixed(2);
        rl.off();
        drawn(1, k);
        bare();
        await nap(0.6);
        shout(
          k > 0.85
            ? 'They look at it closely. Then at theirs. Then they redo theirs.'
            : k > 0.5
              ? 'It holds. The others copy it.'
              : 'It moves a little. Nobody says anything.',
          null,
        );
        pad.wind(c.r, true);
        drawn(0);
        wide(1.02);
        for (const p of at('lash')) place(p, 'lash');
        const J2 = L.je.length;
        let t = 0,
          dn,
          e2 = new Promise((r) => (dn = r));
        let was = 0;
        tick = (dt) => {
          t += dt / Math.min(2.6, 0.6 + J2 * 0.12);
          const z = Math.min(J2, Math.floor(t * J2));
          if (z !== was) {
            was = z;
            L.rope?.geometry.setDrawRange(0, L.je[z - 1] ?? 0);
            if (z % 3 === 0) snd('rub', pad.g.position, 0.4, 0.8 + Math.random() * 0.5);
          }
          if (t >= 1) dn();
        };
        await W(e2);
        L.rope?.geometry.setDrawRange(0, Infinity);
      } finally {
        tick = null;
        rl.off();
        drawn(0);
        H.removeEventListener('pointerdown', down);
        H.removeEventListener('pointermove', mv);
        for (const t of ['pointerup', 'pointercancel']) H.removeEventListener(t, upp);
      }
      return R().k;
    };

    // ---- 5. up it goes: two ropes, keep it level
    const haul = async () => {
      const L = pad.live,
        U = L.up,
        w = R().w?.haul ?? 0.5,
        hp = at('haul').length ? at('haul') : [3];
      let bun = null;
      if (U.bundle) {
        const b = new Build();
        for (let i = 0; i < 12; i++)
          spar(
            b,
            {
              a: V(-1.15, (i % 4) * 0.085, Math.floor(i / 4) * 0.085),
              b: V(1.15, (i % 4) * 0.085, Math.floor(i / 4) * 0.085),
              r: 0.042,
              plain: 1,
            },
            i,
            true,
          );
        bun = b.mesh(wood);
        bun.position.set(...U.p);
        L.rise.add(bun);
        if (L.wood) L.wood.visible = false;
      } else {
        L.wood?.geometry.setDrawRange(0, Infinity);
        L.rope?.geometry.setDrawRange(0, Infinity);
      }
      pad.raise(0);
      hung(U);
      if (!at('haul').length) c.job[3] = 'haul';
      const clear = [];
      for (let p = 0; p < 4; p++)
        if (hp.includes(p)) clear.push(place(p, 'haul', 1));
        else if (c.job[p] !== 'rest') clear.push(place(p, 'check'));
      const top = Math.max(...U.at.map((q) => q[1])),
        sideX = U.d[0] ? 0 : 1;
      const aim = (k) => {
        const D = U.d,
          F = U.bundle
            ? [pad.w(-1.3, 0, U.p[2]), pad.w(1.3, 3.6, U.p[2])]
            : L.spars.flatMap((s) => [L.rise.localToWorld(s.a.clone()), L.rise.localToWorld(s.b.clone())]),
          B = D[0]
            ? [-1, 1].flatMap((s) => [0.6, U.far + 0.9].map((f) => [U.at[0][0] + D[0] * f, s * U.w]))
            : [-1, 1].flatMap((s) => [0.6, U.far + 0.9].map((f) => [U.p[0] + s * U.w, U.at[0][2] + f]));
        for (const [x, z] of B.slice(0)) F.push(pad.w(x, 0, z), pad.w(x, 1.55, z));
        fit(
          F,
          D[0] ? (Math.PI / 2) * D[0] - D[0] * (innerHeight > innerWidth ? 0.4 : 1.15) : innerHeight > innerWidth ? 0.4 : 1.15,
          0.2,
          k,
        );
      };
      aim(2.5);
      void top;
      void sideX;
      f.how('Ropes on. Everybody else, stand clear.');
      await W(Promise.race([wait(5500), Promise.all([...clear, wait(1200)])]));
      if (!at('haul').length || hp.length === 1) f.how('One patrol on two ropes. This will be heavy.');
      const HL = [0, 1].map((e) => hp.flatMap((p) => team(p).filter((_, i) => i % 2 === e))),
        hands = U.at.map((q, e) => {
          const s = e ? 1 : -1,
            x = U.d[0] ? U.at[0][0] + U.d[0] * U.far : U.p[0] + s * U.w,
            z = U.d[0] ? (q[2] > 0 ? 1 : -1) * U.w : q[2] + U.far;
          return pad.g.localToWorld(V(x, 0.92, z));
        });
      let k = 0,
        t = 0,
        err = 0,
        tm = 0,
        slips = 0,
        end,
        vL = 0,
        vR = 0;
      const e4 = (p) => c.en[p],
        bias =
          hp.length === 1
            ? rnd(-0.25, 0.25)
            : clamp((e4(hp[1]) - e4(hp[0])) / 100 + (hp.length === 3 ? -0.45 : 0) + rnd(-0.12, 0.12), -0.8, 0.8),
        fin = new Promise((r) => (end = r)),
        gg = ui.gauge(['Leans left', 'Leans right']),
        row = ui.el(
          'div',
          { class: 'u-list', data: { cols: 2 } },
          hold('Left rope', 'left', 'L', [['ArrowLeft', 'KeyA'], 'A'], true),
          hold('Right rope', 'right', 'R', [['ArrowRight', 'KeyD'], 'D'], true),
        );
      KEYS.set('Space', (d) => {
        for (const n of ['L', 'R']) d ? held.add(n) : held.delete(n);
      });
      f.how(
        Math.abs(bias) > 0.3
          ? 'One rope has more muscle than the other. Hold both, ease off to level it.'
          : 'Hold both ropes. Ease off one when it leans.',
      );
      dock('', gg, row);
      let cry = 0,
        look2 = 0;
      void HL;
      tick = (dt) => {
        tm += dt;
        const l = held.has('L') ? 1 : 0,
          r = held.has('R') ? 1 : 0;
        vL += (l - vL) * Math.min(1, dt * 6);
        vR += (r - vR) * Math.min(1, dt * 6);
        const pw = (vL + vR) * 0.5;
        k = clamp(k + (pw * (0.1 + 0.1 * w) * (1 - Math.abs(t) * 0.55) - (pw < 0.1 ? 0.03 : 0)) * dt, 0, 1);
        t += ((vR - vL) * 0.62 + bias * 0.42 * pw * 2 + Math.sin(tm * 1.7) * 0.1 * pw) * dt;
        if (pw < 0.1) t *= 1 - dt * 0.4;
        t = clamp(t, -1, 1);
        if (pw > 0.1) err += Math.abs(t) * dt;
        if (Math.abs(t) > 0.96) {
          slips++;
          k = Math.max(0, k - 0.12);
          t *= 0.35;
          snd('wood', pad.g.position, 1.2, 0.6);
          E.sfx('bad');
          f.how('Slipping! Hold it. Again, level this time.');
        }
        pad.raise(k, t);
        gg.set(t / 2 + 0.5, 0.34, 0.66);
        prog(0.7 + 0.25 * k);
        L.pin.updateMatrixWorld(true);
        U.at.forEach((q, e) => {
          const p = L.rise.localToWorld(V(...q));
          if (SQ()) return;
          busyRopes[e].set(p, hands[e]);
        });
        hung(U);
        if ((look2 -= dt) < 0) {
          look2 = 0.5;
          aim(1.6);
        }
        if (pw > 0.3 && (cry += dt) > 1.1) {
          cry = 0;
          snd('rub', hands[0], 0.8, 0.6);
          snd('step', hands[1], 0.8, 0.7);
        }
        if (k >= 1 || slips > 4 || tm > 60) {
          if (k < 1) {
            f.how('They take the ropes out of your hands. Politely.');
            slips = 5;
          }
          end();
        }
      };
      try {
        await W(fin);
        pad.raise(1, 0);
        const s = clamp(1.12 - (err / Math.max(3, tm)) * 1.7 - slips * 0.14 - (w < 0.45 ? 0.1 : 0), 0.1, 1);
        R().h = +s.toFixed(2);
        snd('thud', pad.g.position, 1.4, 0.7);
        bare();
        if (bun) {
          f.how('On deck. Side by side, no gaps.');
          L.rise.remove(bun);
          bun.geometry.dispose();
          bun = null;
          L.wood.visible = true;
          L.wood.geometry.setDrawRange(0, 0);
          L.pin.position.set(...U.p);
          await fly(pad.w(0, 3.2, 2.7), L, 0.3, 0.12);
          R().l ??= +((c.r[c.s - 1]?.l ?? 0.7) * 0.5 + (R().w?.lash ?? 0.6) * 0.5).toFixed(2);
          pad.wind(c.r);
        }
        shout(
          s > 0.8
            ? 'Up. Straight as a ruler. Hold, hold, and ease.'
            : s > 0.5
              ? 'It is up. It thought about it first.'
              : 'It is up. The ground disagrees.',
          s > 0.6 ? 'cheer' : null,
        );
        await nap(1.1);
      } finally {
        tick = null;
        for (const r of busyRopes) r.off();
        if (bun) {
          L.rise.remove(bun);
          bun.geometry.dispose();
        }
      }
      return R().h;
    };

    // ---- 6. guylines: heave, and stop in time
    const guy = async () => {
      const w = R().w?.haul ?? 0.5,
        bridge = id === 'bridge',
        names2 = bridge
          ? c.s < 3
            ? ['Foot rope, west end', 'Foot rope, east end']
            : ['Left hand rope', 'Right hand rope']
          : ['Front guylines', 'Back guylines', 'One last pull'],
        got = [];
      const hp = at('haul').length ? at('haul') : [3];
      for (const p of hp)
        team(p).forEach((k, i) => {
          const s = i % 2 ? 1 : -1,
            x = bridge ? s * 7.6 : s * (S2[0] + 2.4),
            z = bridge ? (i < 2 ? -0.5 : 0.5) : (i < 2 ? 1 : -1) * (S2[1] + 1.4) + hp.indexOf(p) * 0.6,
            g = bridge
              ? V(s * 6.72, 0.14, 0)
              : P.ropes
                  .filter((r) => r.guy)
                  .flatMap((r) => [r.pts[0], r.pts.at(-1)])
                  .filter((q) => q.y > 1)
                  .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
          put(pad, k, x, z, 0, 0, 'haul', g && { to: UV(pad.w(g.x, g.y, g.z)) });
        });
      for (let p = 0; p < 4; p++) if (!hp.includes(p) && c.job[p] !== 'rest') place(p, 'check');
      wide(1.1);
      f.how(
        bridge
          ? c.s < 3
            ? 'The foot rope carries everybody. Tight, but it must still hang.'
            : 'Two ropes for the hands, and ties down to the foot rope.'
          : 'Four guylines hold it when the wind comes.',
      );
      await nap(2);
      if (pad.live.wood && pad.live.spars.length) {
        await fly(pad.w(-S2[0] - 1.5, 0.3, S2[1] + 1));
        pad.live.rope?.geometry.setDrawRange(0, Infinity);
      }
      const lines = new Build();
      make(lines, P, c.s, { low, wood: false, joints: false });
      const lm = pad.add(lines, ropeM, pad.live.rise);
      if (pad.live.wood) {
        pad.live.wood.geometry.setDrawRange(0, Infinity);
      }
      const pegs = new Build();
      make(pegs, P, c.s, { low, rope: false, spars: false });
      pad.add(pegs, wood, pad.live.rise);
      snd('wood', pad.g.position, 1, 1.2);
      try {
        for (const [n, nm] of names2.entries()) {
          let t = 0,
            end,
            was = false,
            tm = 0;
          const lo = rnd(0.5, 0.74),
            wd = 0.1 + 0.09 * w,
            fin = new Promise((r) => (end = r)),
            gg = ui.gauge(['Slack', 'Snaps']);
          f.how(`${nm}. Hold to heave, let go in the green.`);
          dock('', gg, hold('Heave', 'hand', 'pull', [['Space', 'Enter'], 'Space'], false));
          spin = 0;
          tick = (dt) => {
            tm += dt;
            const d = held.has('pull');
            if (d) t = Math.min(1, t + dt * (0.32 + 0.22 * Math.max(0, Math.sin(tm * 6))));
            gg.set(t, lo, lo + wd);
            pad.lean(Math.sin(tm * 2.2) * 0.02 * (1 - t) * (1 - n / names2.length));
            if (lm) lm.position.y = -(1 - t) * 0.03 * (n === 0 ? 1 : 0);
            if (d && Math.random() < dt * 4) snd('rub', pad.g.position, 0.6, 0.6 + t * 0.6);
            if ((was && !d && t > 0.1) || t >= 1) end();
            was = d;
          };
          await W(fin);
          const q = t < lo ? clamp(1 - (lo - t) * 2.4, 0.05, 1) : t > lo + wd ? clamp(1 - (t - lo - wd) * 3.2, 0.15, 1) : 1;
          got.push(q);
          E.sfx(q > 0.9 ? 'perfect' : q > 0.5 ? 'ok' : 'bad');
          f.how(
            q > 0.9
              ? 'Pluck it. That is a note.'
              : t < lo
                ? 'Still slack. A bird could swing on it.'
                : 'Too tight. You ease it off and lose half.',
          );
          prog(0.3 + (0.4 * (n + 1)) / names2.length);
          bare();
          await nap(0.9);
        }
      } finally {
        tick = null;
        pad.lean(0);
        if (lm) lm.position.y = 0;
      }
      R().g = +(got.reduce((a, b) => a + b, 0) / got.length).toFixed(2);
      return R().g;
    };

    // ---- 7. inspection: one of four is loose
    const tag = (n) => {
      const t = canvas(96, 96, (g) => {
          g.fillStyle = '#ec7432';
          g.beginPath();
          g.arc(48, 48, 44, 0, 7);
          g.fill();
          g.fillStyle = '#fff';
          g.font = '800 60px Archivo, Arial';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(n, 48, 52);
        }),
        s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false }));
      s.renderOrder = 9;
      s.userData.live = true;
      return s;
    };
    const check = async () => {
      if (c.s === names - 1) {
        wide(1.15);
        f.how('Everybody back. Nobody near it now.');
        await W(Promise.race([Promise.all([0, 1, 2, 3].filter((p) => c.job[p] !== 'rest').map((p) => place(p, 'check'))), wait(7000)]));
      }
      const fr = V(0.52, 0, 1.02).normalize(),
        jc = P.joints
          .map((j, i) => {
            const q = j.p ? V(...j.p) : near(P.spars[j.ids[0]], P.spars[j.ids[1]]).p.clone();
            return { i, q, f: q.dot(fr) };
          })
          .filter((o) => o.q.y > 0.25 && o.q.y < 3.4 && !P.spars[P.joints[o.i].ids[1]].plain)
          .sort((a, b) => b.f - a.f),
        got = [],
        used = new Set(),
        tags = [1, 2, 3, 4].map((n) => tag(String(n)));
      f.how('Inspection. Walk round it with your eyes.');
      for (const s of tags) {
        s.scale.setScalar(0.2);
        s.visible = false;
        pad.g.add(s);
      }
      let extra = null;
      const old = c.r.map((o) => ({ ...o }));
      try {
        for (let n = 0; n < 2; n++) {
          let four = [],
            seen = -1;
          const flat = innerHeight < 481 && innerWidth > innerHeight,
            tall = innerHeight > innerWidth,
            frame4 = (F) => {
              const cx = F.reduce((a, o) => a.add(o.q), V(0, 0, 0)).divideScalar(F.length),
                rr = Math.max(...F.map((o) => o.q.distanceTo(cx))),
                hy = Math.max(...F.map((o) => Math.abs(o.q.y - cx.y))),
                far = flat ? Math.max(2.3, hy * 4 + 1, rr * 1.2) : Math.max(rr * 1.5 + 2.1, hy * 4 + 2.2),
                aim = flat ? cx : cx.clone().add(V(0, far * 0.16, 0));
              look(
                aim
                  .clone()
                  .addScaledVector(fr, far)
                  .add(V(0, 0.5, 0))
                  .toArray(),
                aim.toArray(),
                46,
                flat ? { drop: -0.07 } : undefined,
              );
            },
            shown = (F) => {
              frame4(F);
              eye.fov = 46;
              eye.aspect = innerWidth / innerHeight;
              eye.position.copy(PO);
              eye.lookAt(TO);
              eye.updateProjectionMatrix();
              eye.updateMatrixWorld(true);
              return F.filter((o) => {
                const p = pad.g
                  .localToWorld(
                    o.q
                      .clone()
                      .addScaledVector(fr, 0.2)
                      .add(V(0, 0.27, 0)),
                  )
                  .project(eye);
                return Math.abs(p.x) < 0.92 && p.y < (flat ? 0.44 : tall ? 0.6 : 0.58) && p.y > (flat ? -0.3 : -0.45);
              }).length;
            };
          // four that can all be seen between the header and the panel
          for (let t = 0; t < 60 && seen < 4; t++) {
            const F = [];
            for (const o of jc
              .filter((o) => !used.has(o.i))
              .map((o) => ({ ...o, w: o.f + (Math.random() - 0.5) * (0.7 + t * 0.06) }))
              .sort((a, b) => b.w - a.w))
              if (F.every((p) => p.q.distanceTo(o.q) > 0.75 && Math.abs(p.q.y - o.q.y) < (flat ? 0.8 : 1.7)) && F.length < 4) F.push(o);
            if (F.length < 3) continue;
            const n = shown(F);
            if (n > seen) {
              seen = n;
              four = F;
            }
          }
          if (four.length < 3) break;
          const bad = pick(four);
          used.add(bad.i);
          four.sort((a, b) => a.q.x - b.q.x);
          frame4(four);
          // all lashings of the four are drawn new: three good, one hopeless
          if (extra) {
            pad.body.remove(extra);
            extra.geometry.dispose();
          }
          const qf = pad.q(c.r),
            nb = new Build();
          for (let s = 0; s <= c.s; s++)
            make(nb, P, s, {
              low,
              wood: false,
              q: (i) => (i === bad.i ? 0.02 : four.some((o) => o.i === i) ? Math.max(0.9, qf(i)) : Math.max(0.55, qf(i))),
            });
          extra = pad.add(nb, ropeM);
          for (const r of pad.ropes) r.visible = false;
          if (pad.live?.rope) pad.live.rope.visible = false;
          pad.live?.rise.children.forEach((o) => {
            if (o.material === ropeM) o.visible = false;
          });
          four.forEach((o, k) => {
            const s = tags[k];
            s.visible = true;
            s.position
              .copy(o.q)
              .addScaledVector(fr, 0.2)
              .add(V(0, 0.27, 0));
          });
          tags.slice(four.length).forEach((s) => (s.visible = false));
          const ck = at('check').length,
            hint =
              ck && Math.random() < 0.75
                ? `${PATROL[at('check')[0]]} patrol: not number ${four.indexOf(pick(four.filter((o) => o !== bad))) + 1}, sir. We pulled that one.`
                : 'One of these is loose. Which?';
          f.how(hint);
          G.right = four.indexOf(bad);
          let done;
          const g2 = new Promise((r) => (done = r)),
            ch = ui.choices(
              four.map((_, k) => [`Number ${k + 1}`, k]),
              { cols: 2 },
            );
          dock('', ch.el);
          ch.picked.then(done);
          const tp = (e) => {
            if (e.target.closest('.u-dock,.u-head')) return;
            let b = -1,
              bd = 60;
            four.forEach((o, k) => {
              for (const y of [0, 0.27]) {
                const p = pad.body.localToWorld(o.q.clone().add(V(0, y, 0))).project(E.camera),
                  d = Math.hypot((p.x / 2 + 0.5) * innerWidth - e.clientX, (0.5 - p.y / 2) * innerHeight - e.clientY);
                if (d < bd) {
                  bd = d;
                  b = k;
                }
              }
            });
            if (b >= 0) done(b);
          };
          H.addEventListener('pointerdown', tp);
          let v;
          try {
            v = await W(g2);
          } finally {
            H.removeEventListener('pointerdown', tp);
          }
          bare();
          const ok = four[v] === bad;
          got.push(ok ? 1 : 0);
          E.sfx(ok ? 'good' : 'bad');
          if (ok) c.fix.push(bad.i);
          snd('rub', pad.g.position, 0.8);
          f.how(
            ok
              ? 'That one. They tie it again before you finish the sentence.'
              : `Number ${v + 1} is fine. It was number ${four.indexOf(bad) + 1}. Everybody pretends not to know.`,
          );
          prog(0.75 + 0.12 * (n + 1));
          await nap(1.7);
        }
      } finally {
        void old;
        for (const s of tags) {
          pad.g.remove(s);
          s.material.map.dispose();
          s.material.dispose();
        }
        if (extra) {
          pad.body.remove(extra);
          extra.geometry.dispose();
        }
      }
      R().ck = got.length ? got.reduce((a, b) => a + b, 0) / got.length : 0.7;
      return R().ck;
    };

    const stageQ = (o) => {
      const L = [
        [o.s, 1],
        [o.c, 0.6],
        [o.k, 1.5],
        [o.l, 1],
        [o.h, 1.1],
        [o.g, 1.1],
        [o.ck, 0.9],
      ].filter((q) => q[0] !== undefined);
      return L.length ? L.reduce((a, [v, w]) => a + v * w, 0) / L.reduce((a, q) => a + q[1], 0) : 0.6;
    };
    let result = null;
    const DO = { spar: sparPick, carry, lash: lashing, haul, guy, check };
    try {
      // everybody comes; Leme stands in front, out of the way
      {
        const [u, v] = pad.uv(S2[0] + 2.8, S2[1] + 2.9),
          w = K.at(u, 0, v),
          h = pad.g.rotation.y + Math.atan2(-S2[0] - 2.8, -S2[1] - 2.9);
        if (ctx.hands?.held) ctx.hands.putDown?.();
        ctx.warp({ x: w[0], y: 0, z: w[2], h });
      }
      pad.show(c.s, c.r);
      prog();
      wide(1.3);
      f.how(c.s || c.b ? 'Back to it. They kept your place.' : `Sixteen scouts, one plan: ${P.name.toLowerCase()}.`);
      for (let p = 0; p < 4; p++) idle(p);
      await nap(1.4);
      while (c.s < names) {
        const st = P.stages[c.s];
        prog();
        pad.begin(c.s, c.r);
        if (pad.live.up && !pad.live.up.bundle) pad.raise(0);
        if (!c.b) {
          await orders();
          c.b = 1;
          keep(m);
        } else {
          const L = pad.live,
            doneB = st.do.slice(0, c.b - 1);
          if (doneB.includes('carry') || !st.do.includes('carry')) L.wood?.geometry.setDrawRange(0, Infinity);
          if (doneB.includes('lash')) {
            pad.wind(c.r);
          }
          if (doneB.includes('haul')) {
            pad.raise(1);
          }
          G.jobs = Object.keys(JOB);
        }
        while (c.b <= st.do.length) {
          const b = st.do[c.b - 1];
          if (b === 'lash' && !st.do.includes('carry') && pad.live.wood) {
            if (st.do.includes('spar') || c.b === 1) await fly(K.squad ? pad.w(-S2[0] - 1.5, 0.3, S2[1] + 1) : pad.w(0, 0.3, 3));
          }
          prog(c.b / (st.do.length + 1));
          await DO[b]();
          c.b++;
          keep(m);
        }
        const o = R();
        o.l ??= +(
          st.do.includes('lash') || !c.s ? (o.w?.lash ?? 0.7) : c.r.slice(0, c.s).reduce((a, q) => a + (q.l ?? 0.7), 0) / c.s
        ).toFixed(2);
        c.s++;
        c.b = 0;
        if (c.s < names) c.r[c.s] = {};
        keep(m);
        A.pass(12, false);
        A.fx({ energy: -1 });
        pad.show(c.s, c.r);
        if (c.s < names) {
          wide(1.15);
          const q = stageQ(o);
          f.how(
            `${st.name}: ${q > 0.85 ? 'solid as a wall.' : q > 0.6 ? 'good enough to stand under.' : q > 0.3 ? 'it holds, if nobody sneezes.' : 'you would not hang a towel on it.'}`,
          );
          await nap(1.5);
        }
      }
      // the end: it stands, leans or sags
      const Q = clamp(c.r.reduce((a, o) => a + stageQ(o), 0) / names, 0, 1),
        first = !m.best?.[id],
        better = Q > (m.best?.[id] ?? 0) + 0.02;
      m.best = { ...m.best, [id]: Math.max(+Q.toFixed(3), m.best?.[id] ?? 0) };
      m.done[id] = { q: +Q.toFixed(3), r: c.r.map(({ s, k, l }) => ({ s, k, l })), fix: c.fix };
      m.n = (m.n ?? 0) + 1;
      m.cur = null;
      keep(m);
      result = Q;
      if (P.hoist) {
        f.how('Flag up.');
        let t = 0,
          e;
        const fi = new Promise((r) => (e = r));
        tick = (dt) => {
          t += dt / 3;
          pad.flag(ease(Math.min(1, t)));
          if (t >= 1) e();
        };
        look([3.4, 1.7, 9.5], [0, 3.9, 0], 52);
        for (const k of boys()) pose(k, 'salute', 3.4, Math.random() * 0.2);
        await W(fi);
        tick = null;
      }
      settle(id);
      wide(1.12);
      let a = -0.5,
        tl = 0,
        cr = 0;
      tick = (dt) => {
        a += dt * 0.17;
        spin = a;
        if (pad.to) {
          tl += dt;
          const q = clamp((tl - 0.3) / 2.1, 0, 1);
          pad.lean(pad.to * ease(q) + Math.sin(tl * 9) * 0.006 * (1 - q));
          if (q < 1 && (cr -= dt) < 0) {
            cr = 0.42;
            snd('wood', pad.g.position, 1, 0.5 + q * 0.2);
          }
        }
      };
      for (const k of boys()) pose(k, Q > 0.6 ? 'cheer' : Q > 0.3 ? 'atease' : 'ashamed', 4, Math.random() * 0.5);
      E.sfx(Q > 0.6 ? 'perfect' : Q > 0.3 ? 'ok' : 'bad');
      f.how(
        Q > 0.85
          ? 'Nobody talks for a second. Then everybody does.'
          : Q > 0.6
            ? 'You push it. It pushes back.'
            : Q > 0.3
              ? 'You step back. It steps sideways.'
              : 'It makes a long, tired sound.',
      );
      await nap(3.1);
      const day = A.S.week * 10 + A.S.day,
        paid = m.paid === day,
        cash = Q > 0.3 && !paid ? Math.round((first ? 8 : 4) + Q * 6) : 0;
      if (cash) m.paid = day;
      keep(m);
      if (Q > 0.3) A.fx({ sanity: Q > 0.6 ? (first ? 12 : better ? 8 : 5) : 3, energy: -5, cash });
      else A.fx({ sanity: -2, energy: -5 });
      respect(Q > 0.85 ? 4 : Q > 0.6 ? 3 : Q > 0.3 ? 1 : 0);
      const hero = PATROL[c.en.indexOf(Math.min(...c.en))],
        nx = ORDER[ORDER.indexOf(id) + 1],
        open = first && Q > 0.3 && nx ? ` New plan: ${plan(nx).name.toLowerCase()}.` : '',
        pay = cash ? ` $${cash} from the camp fund.` : '';
      await ui.result(f, Q, [
        `It sags. This structure looks L. Try again.`,
        `It leans, but it stands.${pay}${open}`,
        `It stands. This one is a W, and ${hero} patrol did most of it.${pay}${open}`,
        `Straight, tight, proud. ${hero} patrol sweats, everybody bows.${pay}${open}`,
      ]);
      for (const k of boys()) pose(k, Q > 0.6 ? 'bow' : 'salute', 1.8, Math.random() * 0.4);
    } catch (e) {
      if (e !== QUIT) {
        console.error('pioneer:', e.stack ?? e);
        A.toast('The plan got wet. Start this stage again.', 3);
      } else if (result === null) A.toast(`${P.name} waits as it is. The board has the plan.`, 3.4);
    } finally {
      G.dead = true;
      G.over = true;
      spin = 0;
      game = null;
      ctx.game = null;
      f.close();
      removeEventListener('keydown', kd, true);
      removeEventListener('keyup', ku, true);
      removeEventListener('blur', let0);
      document.removeEventListener('visibilitychange', let0);
      for (const r of busyRopes) {
        ctx.scene.remove(r.m);
        r.m.geometry.dispose();
      }
      E.mode = 'walk';
      const q = mem();
      if (result === null) {
        pad.show(q.cur?.s ?? 0, q.cur?.r ? Object.assign(q.cur.r, { fix: q.cur.fix }) : []);
        keep(q);
      }
      setTimeout(
        () => {
          if (!game) for (const k of boys()) if (!taken.has(k)) K.squad?.free?.(k);
        },
        result === null ? 200 : 2600,
      );
      A.save();
    }
  }
  /** The state a finished structure keeps: straight, leaning, or slowly sagging away from the yard. */
  function settle(id, now) {
    const d = mem().done[id],
      pad = big[id];
    if (!d) return;
    const r = d.r.map((q) => ({ ...q }));
    r.fix = d.fix;
    pad.show(pad.P.stages.length, r);
    pad.to = d.q > 0.6 ? 0 : d.q > 0.3 ? 0.07 + (0.6 - d.q) * 0.3 : 0.24;
    pad.rate = 0.1;
    pad.lean(now ? pad.to : 0);
    deck(id, d.q);
  }

  // ---------------------------------------------------------------- what one can do with them afterwards
  const T0 = big.tower,
    TP = T0.P,
    B0 = big.bridge,
    BP = B0.P,
    off = -60;
  let climb = null,
    across = null,
    dip = 0,
    walkers = [];
  const deckF = (() => {
      const D = TP.deck,
        z = D.z,
        x = D.x - 0.2;
      K.floor(
        [
          [-x, -z],
          [x, -z],
          [x, z],
          [-x, z],
        ].map(([a, b]) => T0.uv(a, b)),
        off,
        { name: 'Lookout deck' },
      );
      return ctx.floors.at(-1);
    })(),
    rails = [],
    ramps = [],
    RX = [-6.7, -5.7, -4.7, -3.85, -2.75, -1.9, -1, 0, 1, 1.9, 2.75, 3.85, 4.7, 5.7, 6.7];
  for (let i = 1; i < RX.length; i++) {
    const a = B0.uv(RX[i - 1], 0),
      b = B0.uv(RX[i], 0);
    K.ramp([a[0], off, a[1]], [b[0], off, b[1]], 0.62);
    ramps.push(ctx.ramps.at(-1));
  }
  function deck(id, q) {
    const m = mem().done;
    if (id === 'tower' || !id) {
      const ok = m.tower?.q > 0.6,
        D = TP.deck;
      deckF.y = ok ? D.y : off;
      for (const s of rails.splice(0)) ctx.moveSolid(s, []);
      if (ok) {
        const x = D.x - 0.24,
          z = D.z - 0.02,
          w = 0.12,
          s = (a, b, c, d) =>
            rails.push(
              K.solid(
                [
                  [a, c],
                  [b, c],
                  [b, d],
                  [a, d],
                ].map(([p, o]) => T0.uv(p, o)),
                D.y + 0.1,
                D.y + 1.15,
                false,
              ),
            );
        s(-x - w, -x, -z, z);
        s(x, x + w, -z, z);
        s(-x, x, -z - w, -z);
        s(-x, -0.36, z, z + w);
        s(0.36, x, z, z + w);
      }
    }
    void q;
  }
  const bridgeOK = () => mem().done.bridge?.q > 0.6 && game?.id !== 'bridge';
  const foot = (x) => BP.footY(x) + BP.foot.r,
    ropeAt = (x, px) => {
      const s = Math.abs(x) > 3.85 ? 0.3 : 1;
      return dip * 0.17 * s * Math.exp(-(((x - px) / 1.3) ** 2));
    };
  tells.push(() => {
    const P = me();
    if (P.x < 900) return;
    const ok = bridgeOK();
    if (ok !== ramps.on) {
      ramps.on = ok;
      if (!ok) for (const r of ramps) r.a[1] = r.b[1] = off;
    }
    if (!ok) return;
    const l = B0.g.worldToLocal(V(P.x, P.y, P.z)),
      on = Math.abs(l.z) < 0.4 && Math.abs(l.x) < 6.6 && l.y > 0.15 && Math.abs(l.y - foot(l.x)) < 0.5 && !P.air;
    dip += ((on ? 1 : 0) - dip) * 0.12;
    ramps.forEach((r, i) => {
      r.a[1] = foot(RX[i]) - ropeAt(RX[i], l.x);
      r.b[1] = foot(RX[i + 1]) - ropeAt(RX[i + 1], l.x);
    });
    if (on && !across) across = { from: Math.sign(l.x) || 1, far: Math.abs(l.x) > 4 };
    if (across && !on && l.y < 0.4) {
      const a = api(),
        end = Math.abs(l.x) > 5.4 && Math.sign(l.x) !== across.from;
      if (across.far && end) {
        a?.sfx('good');
        joy(a, 'bridge', { sanity: 4 });
        a?.toast('Across. The rope remembers every step.', 2.6);
      } else if (across.mid) a?.toast(pick(['Down you go. One metre, mostly pride.', 'The rope wins this round.']), 2.2);
      across = null;
    }
    if (across && Math.abs(l.x) < 3) across.mid = 1;
    across && (across.x = l.x);
    // the foot rope and the ties give way under him
    const m = B0.ropes[0];
    if (m && (dip > 0.01 || m.bent)) {
      const p = m.geometry.attributes.position;
      m.base ??= Float32Array.from(p.array);
      m.bent = dip > 0.01;
      for (let i = 0; i < p.count; i++) {
        const x = m.base[i * 3],
          y = m.base[i * 3 + 1];
        if (Math.abs(x) > 6.75) continue;
        const f0 = BP.footY(x),
          hand = BP.hand[1](x)[1],
          w = clamp(1 - (y - f0 - 0.03) / Math.max(0.2, hand - f0), 0, 1);
        if (y < f0 - 0.06) continue;
        p.setY(i, y - ropeAt(x, l.x) * w);
      }
      p.needsUpdate = true;
    }
  });
  figs(ctx).push((l) => {
    if (climb) return climb.figure(l);
    if (!across || dip < 0.3 || across.x === undefined || Math.abs(across.x) > 4.6) return;
    for (const j of [0, 1]) {
      const w = l.g,
        h = w.rotation.y - B0.g.rotation.y,
        fx = Math.sin(h) >= 0 ? 1 : -1,
        right = j === 0 ? 1 : -1,
        e = right * fx > 0 ? 1 : -1,
        x = across.x + fx * 0.12,
        H = BP.hand[e](x),
        p = B0.g.localToWorld(V(x, H[1] + 0.01, H[2]));
      if (Math.abs(Math.sin(h)) > 0.45) reach(w, ARM[j], p, Math.min(1, dip * 1.2));
    }
  });
  const goUp = async (up) => {
    if (climb) return;
    const P = me(),
      D = TP.deck,
      LA = TP.ladder,
      W3 = (x, y, z) => T0.g.localToWorld(V(x, y, z)),
      hy = T0.g.rotation.y + Math.PI;
    let y = up ? 0 : D.y,
      st = 0,
      t = 0;
    const from = V(P.x, P.y, P.z),
      zl = (q) => LA.at(q) + 0.42,
      end = up ? W3(0, D.y, D.z - 0.5) : W3(0, 0, LA.at(0) + 0.85),
      foot0 = W3(0, 0, zl(0)),
      top0 = W3(0, D.y, zl(D.y));
    if (ctx.hands?.held) ctx.hands.putDown?.();
    await new Promise((done) => {
      climb = {
        figure(l) {
          const G = l.g;
          G.rotation.y = hy;
          if (st !== 1) return;
          for (const j of [0, 1]) {
            const s = j ? -1 : 1,
              ph = (y * 1.61 + (j ? 0.5 : 0)) % 1,
              rung = (q) => TP.rungs.reduce((a, r) => (Math.abs(r[0] - q) < Math.abs(a[0] - q) ? r : a)),
              hr = rung(y + 1.42 + (j ? 0.31 : 0) - (ph > 0.7 ? 0 : 0)),
              fr = rung(y + 0.12 + (j ? 0 : 0.31));
            reach(
              G,
              ARM[j],
              hr[0] < y + 1.1 ? W3(s * -0.24, y + 1.25, LA.at(y + 1.25) + 0.03) : W3(s * -0.17, hr[0] + 0.02, hr[1] + 0.03),
              1,
            );
            const f = W3(s * -0.12, Math.max(fr[0] + 0.05, 0.06), fr[1] + 0.03),
              b = V(Math.sin(hy), 0.6, Math.cos(hy));
            reach(G, LEG[j], f, 1, b);
          }
        },
      };
      ctx.game = { still: true, float: true, pose: 'stand', id: 'climb' };
      let last = 0;
      tells.push((dt) => {
        const set = (a, b, k) => {
          P.x = a.x + (b.x - a.x) * k;
          P.y = a.y + (b.y - a.y) * k;
          P.z = a.z + (b.z - a.z) * k;
        };
        P.h = hy;
        P.v = 0;
        t += dt;
        if (!st) {
          const k = Math.min(1, t / 0.4);
          set(from, up ? foot0 : top0, ease(k));
          if (k >= 1) {
            st = 1;
            t = 0;
          }
        } else if (st === 1) {
          y = clamp(y + (up ? 1 : -1) * dt * 1.15, 0, D.y);
          const q = W3(0, y, zl(y));
          P.x = q.x;
          P.y = q.y;
          P.z = q.z;
          if (Math.abs(y - last) > 0.31) {
            last = y;
            snd('wood', q, 0.5, 1.1);
          }
          if (up ? y >= D.y : y <= 0) {
            st = 2;
            t = 0;
            from.copy(q);
          }
        } else {
          const k = Math.min(1, t / 0.5);
          set(from, end, ease(k));
          if (k >= 1) {
            climb = null;
            ctx.game = null;
            done();
            return true;
          }
        }
      });
    });
    const a = api();
    if (up) {
      a?.sfx('good');
      joy(a, 'tower', { sanity: 5 });
      a?.toast(
        pick([
          'From here you can see the track, the train and three generations of condominiums.',
          'Three metres up. The troop looks very small and very straight.',
        ]),
        3.4,
      );
    }
  };
  tells.push(() => {
    const P = me();
    if (climb || deckF.y < 0 || P.x < 900 || P.y < 2.5) return;
    const l = T0.g.worldToLocal(V(P.x, P.y, P.z));
    if (Math.abs(l.x) < 0.5 && l.z > TP.deck.z - 0.12 && l.z < TP.deck.z + 1 && l.y > 2.5 && ctx.env?.mode === 'walk' && !ctx.game)
      goUp(false);
  });
  {
    const [u, v] = T0.uv(0, 2.75),
      why = () => {
        const d = mem().done.tower;
        return !d || game ? false : d.q > 0.6 ? true : 'It leans. Not safe to climb';
      };
    K.spot({ id: 'dhs-tower-up', at: [u, 0, v], r: 1.3, text: 'Climb the lookout tower', when: why, act: () => goUp(true) });
    const [a, b] = T0.uv(0, 0.3);
    K.spot({ id: 'dhs-tower-down', at: [a, TP.deck.y, b], r: 1.1, text: 'Climb down', when: () => deckF.y > 0, act: () => goUp(false) });
    for (const s of [-1, 1]) {
      const [p, q] = B0.uv(s * 7.3, 0);
      K.spot({
        id: 'dhs-bridge' + s,
        at: [p, 0, q],
        r: 1.1,
        text: 'Try the bridge',
        when: () => {
          const d = mem().done.bridge;
          return !d || game ? false : d.q > 0.6 ? false : 'The ropes are loose. Not safe to cross';
        },
      });
    }
  }

  // ---------------------------------------------------------------- the plan board
  /** 'Take it down': the boys shout, then it comes apart from the top, last stage first. */
  const demolish = async (id) => {
    const pad = big[id],
      m = mem(),
      n = m.cur?.id === id ? m.cur.s : pad.P.stages.length,
      r = m.cur?.id === id ? m.cur.r : (m.done[id]?.r ?? []),
      near =
        SQ()
          ?.kids.filter((k) => !taken.has(k))
          .sort((a, b) => Math.hypot(a.x - me().x, a.z - me().z) - Math.hypot(b.x - me().x, b.z - me().z))
          .slice(0, 3) ?? [];
    say(near[0], '拆掉! Take it down!', 2);
    near.slice(1).forEach((k) => pose(k, 'cheer', 1.4, 0.3));
    if (!near[0]) api()?.toast('拆掉! Take it down!', 1.8);
    pad.to = 0;
    pad.lean(0);
    for (let s = n - 1; s >= 0; s--) {
      pad.show(s, r);
      snd('wood', pad.g.position, 1.1, 0.7 + s * 0.08);
      await wait(260);
    }
    snd('thud', pad.g.position, 1, 0.8);
    if (pad.fl) {
      pad.fl.removeFromParent();
      pad.hung = undefined;
    }
  };
  async function board(a) {
    const E = env(),
      m = mem(),
      ui = E.ui;
    let s;
    const rows = ORDER.map((id, i) => {
      const P = plan(id),
        prev = ORDER[i - 1],
        open = !i || (m.best?.[prev] ?? 0) > 0.3,
        cur = m.cur?.id === id,
        b = m.best?.[id],
        d = m.done[id];
      return ui.row(P.name, {
        lead: ui.tile(String(i + 1)),
        sub: !open
          ? `First build the ${plan(prev).name.toLowerCase()} so that it stands`
          : cur
            ? `Half built: stage ${m.cur.s + 1} of ${P.stages.length}. Go on`
            : `${ABOUT[id]}. About ${MINS[id]} minutes${b ? `, best ${Math.round(b * 100)}` : ''}`,
        disabled: !open,
        current: cur,
        done: d?.q > 0.6,
        end: open ? 'next' : null,
        on: () => s.close(id),
      });
    });
    const id = await a.play(async () => {
      s = ui.sheet({
        title: 'Pioneering plan',
        sub: `Respect among the scouts: ${respect()}`,
        text: 'Sixteen scouts, sixty spars, a lot of rope. You give the orders and tie the important joints.',
        body: ui.list(rows),
        place: 'board',
      });
      return s.done;
    });
    if (!id) return;
    if (m.cur && m.cur.id !== id && m.cur.s > 0) {
      const y = await a.ask('Scout leader on duty', `The ${plan(m.cur.id).name.toLowerCase()} is half built. Take it apart?`, [
        ['Yes, new plan', 1],
        ['No, finish that first', 0],
      ]);
      if (!y) return;
      const old = m.cur.id;
      await demolish(old);
      m.cur = null;
      keep(m);
    } else if (m.done[id]) {
      const y = await a.ask('Scout leader on duty', `One is standing already. Take it down and build it again?`, [
        ['Take it down', 1],
        ['Leave it', 0],
      ]);
      if (!y) return;
    }
    if (m.done[id]) await demolish(id);
    if (id === 'tower') deckF.y = off;
    await build(id);
    if (id === 'tower') deck('tower');
  }
  K.spot({ id: 'dhs-pioneer', at: [BOARD[0], 0, BOARD[1] + 1], r: 2, text: 'Plan a pioneering build', when: () => !game, act: board });
  ctx.placeName?.('dhsPioneer', 'Pioneering ground');
  ctx.place('dhsPioneer', ...K.at(MUSTER[0], 0, MUSTER[1]), K.H(Math.PI));
  /** "Build" among the orders of the squad. */
  const onBuild = async () => {
    const P = me(),
      b = K.at(BOARD[0], 0, BOARD[1]),
      a = api();
    if (game || !a) return;
    if (Math.hypot(P.x - b[0], P.z - b[2]) < 32) {
      await wait(60);
      if (env().mode === 'walk' && !env().busy) board(a);
    } else {
      K.squad?.order?.('follow');
      env()?.setPin?.({ x: b[0], y: 0, z: b[2], name: 'Pioneering ground' });
      a.toast('They follow you. The pioneering ground is behind the canteen, by the track.', 3.4);
    }
  };
  if (K.squad) K.squad.onBuild = onBuild;
  ctx.pioneer = K.pioneer = {
    order: (n) => n === 'build' && onBuild(),
    build,
    big,
    groups: [],
    get game() {
      return game;
    },
  };

  // ---------------------------------------------------------------- small patrols at work
  const GR = [
      { at: [-163, 37.5, 0.5], who: 'Seahorse' },
      { at: [-10, -3, 0.9], who: 'Tiger' },
      { at: [6, 9.5, -0.6], who: 'Lion' },
    ],
    KIND = ['shelter', 'table', 'rack', 'stand'],
    n4 = low ? 2 : 4,
    groups = K.pioneer.groups;
  const LOOKS = {
    good: {
      shelter: 'Ridge level, canvas tight, eight pegs. Rain would give up.',
      stand: 'Three legs, one lashing, nothing moves.',
      table: 'Flat top. A cup would stay where you put it.',
      rack: 'Straight posts, tight corners.',
    },
    bad: {
      shelter: 'The ridge slopes and the canvas goes with it. Rope ends everywhere.',
      stand: 'Three legs that disagree. A rope end hangs loose.',
      table: 'The top slopes. A cup would leave by itself.',
      rack: 'One side leans. Rope hangs from every corner.',
    },
  };
  const extras = (g, on) => {
    const P = g.pad.P;
    for (const k of ['ex', 'cl'])
      if (g[k]) {
        g.pad.body.remove(g[k]);
        g[k].geometry.dispose();
        g[k] = null;
      }
    if (!on) return;
    const b = new Build();
    if (P.cloth.length) {
      const c = new Build();
      cloths(c, P, 1, low);
      g.cl = g.pad.add(c, clothM);
    }
    if (P.basin)
      b.lathe(
        '#e9ecec',
        [
          [0.02, 0],
          [0.12, 0.005],
          [0.18, 0.06],
          [0.205, 0.125],
          [0.215, 0.13],
          [0.2, 0.128],
          [0.172, 0.066],
          [0.11, 0.016],
          [0.02, 0.012],
        ],
        0,
        P.basin.y - 0.02,
        0,
        { seg: low ? 16 : 36 },
      ).lathe(
        '#8fb9c4',
        [
          [0.001, 0.07],
          [0.176, 0.07],
        ],
        0,
        P.basin.y - 0.02,
        0,
        { seg: low ? 16 : 36 },
      );
    if (P.packs)
      for (const [i, x] of [-0.72, -0.2, 0.34].entries()) {
        const q = P.spars.find((s) => Math.floor(s.st) === 1 && s.a.y < 0.6),
          y = q.a.y + q.r;
        b.pillow(['#5c6f4a', '#7a5a3c', '#46606b'][i], x, y - 0.01, 0, 0.36, 0.5, 0.24, { square: 6 }).pillow(
          ['#4c5d3d', '#68492f', '#3a515b'][i],
          x,
          y + 0.07,
          0.13,
          0.24,
          0.24,
          0.1,
        );
      }
    if (P.id === 'table')
      for (const [x, z, c] of [
        [-0.5, 0.1, '#e8e4d8'],
        [0.1, -0.12, '#3f7f9f'],
        [0.62, 0.08, '#e8e4d8'],
      ]) {
        const q = P.spars.at(-1);
        b.lathe(
          c,
          [
            [0.001, 0],
            [0.036, 0],
            [0.04, 0.085],
            [0.036, 0.085],
            [0.033, 0.01],
            [0.001, 0.008],
          ],
          x,
          q.a.y + q.r,
          z,
          { seg: low ? 12 : 28 },
        );
      }
    g.ex = b.vn || b.soup ? g.pad.add(b) : null;
  };
  /** Draws a small structure: q 1 straight .. 0 hopeless. The lean and the ropes tell the truth, nothing else does. */
  const draw = (g) => {
      const pad = g.pad,
        a = new Build(),
        b = new Build();
      pad.clear();
      g.we = [];
      g.je = [];
      for (const s of [0, 1]) {
        make(a, pad.P, s, { low, rope: false, we: g.we });
        make(b, pad.P, s, { low, wood: false, q: () => g.q, je: g.je });
      }
      g.wood = pad.add(a);
      g.rope = pad.add(b, ropeM);
      pad.ropes = [g.rope];
      g.ex = g.cl = null;
      extras(g, g.t >= 1);
      pad.lean(slope(g));
      show(g);
    },
    slope = (g) => (g.q > 0.6 ? 0.004 : (0.15 + (0.6 - g.q) * 0.2) * g.side),
    show = (g) => {
      const k = clamp(g.t, 0, 1),
        n = g.we.length,
        i = Math.min(n, Math.ceil(k * 1.0001 * n)),
        j = Math.floor(clamp(k * 1.08 - 0.08, 0, 1) * g.je.length);
      g.wood.geometry.setDrawRange(0, k >= 1 ? Infinity : (g.we[i - 1] ?? 0));
      g.rope?.geometry.setDrawRange(0, k >= 1 ? Infinity : (g.je[j - 1] ?? 0));
    };
  const saveG = () =>
    api()?.flag(
      'dhsGrp',
      groups.map((g) => [g.kind, +g.q.toFixed(2), g.told ? 1 : 0, +Math.min(1, g.t).toFixed(2)]),
    );
  const next = (g, i, first) => {
      const o = KIND.filter((k) => k !== g.kind && (k !== 'shelter' || i < 2));
      g.kind = first ? KIND[i % 3] : pick(o);
      if (g.pad) {
        ctx.scene.remove(g.pad.g);
        g.pad.clear();
        g.pad.block(0);
      }
      g.pad = new Pad(g.kind, ...g.at);
      g.q = first ? [0.15, 0.95, 0.25][i] : Math.random() < 0.5 ? rnd(0.05, 0.35) : rnd(0.8, 1);
      g.side = Math.random() < 0.5 ? -1 : 1;
      g.t = first ? [1, 0.72, 1][i] : 0.12;
      g.told = false;
      g.speed = 1;
      g.idle = 0;
      draw(g);
      wall(g);
    },
    wall = (g) => {
      const [w, , d] = g.pad.P.size;
      for (const s of g.pad.solids) ctx.moveSolid(s, []);
      const at = [
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [w / 2, d / 2],
        [-w / 2, d / 2],
      ].map(([x, z]) => g.pad.uv(x * 0.72, z * 0.72));
      g.pad.solids = [K.solid(at, 0, 0.9, false)];
    };
  const crewG = (g) => (g.kids ?? []).filter(Boolean),
    workG = (g, p) => {
      const w = g.pad.P.size,
        k = crewG(g);
      k.forEach((b, i) => {
        const a = ((i + 0.5) / k.length) * 6.283 + 0.4,
          x = Math.cos(a) * (w[0] / 2 + 0.42),
          z = Math.sin(a) * (w[2] / 2 + 0.42);
        put(g.pad, b, x, z, 0, 0, p ?? ['lash', 'hammer', 'lash', 'stand'][i % 4], { bow: undefined, run: false, low: i % 2 === 0 });
      });
    };
  const judge = async (g, a) => {
    const good = g.q > 0.6,
      P = g.pad.P,
      nm = `${g.who} patrol`,
      K1 = crewG(g)[0],
      see = LOOKS[good ? 'good' : 'bad'][g.kind],
      half = g.t < 1 ? ' Not finished yet.' : '';
    let pushed = false;
    g.wait = true;
    try {
      for (;;) {
        const v = await a.ask(
          nm,
          pushed
            ? (good ? 'You push. It pushes back. ' : 'You push with one finger. It waves at you. ') + 'What do you say, sir?'
            : g.told
              ? `The ${P.name.toLowerCase()} again, sir?`
              : `Sir! ${P.name}, sir.${half} Permission to be inspected?`,
          [
            ['Give it a push', 'push'],
            ['This one is a W. Steady.', 'praise'],
            ['This structure looks L.', 'scold'],
            ['Carry on', null],
          ],
        );
        if (!v) return;
        if (v === 'push') {
          pushed = true;
          snd('wood', g.pad.g.position, 1, good ? 0.8 : 1.5);
          g.shake = good ? 0.03 : 0.16;
          a.toast(see, 3);
          await wait(900);
          continue;
        }
        const d = a.S.week * 10 + a.S.day,
          fair = (v === 'praise') === good;
        if (g.told) {
          say(K1, v === 'praise' ? 'Thank you, sir. Again, sir.' : 'You said, sir. We heard, sir.', 2.2);
          return;
        }
        g.told = true;
        a.flag('dhsFair', { d, n: (a.flag('dhsFair')?.n ?? 0) + (fair ? 1 : 0) });
        if (v === 'praise' && good) {
          for (const k of crewG(g)) pose(k, 'cheer', 2.4, Math.random() * 0.3);
          say(K1, pick(['Thank you, sir!', 'You heard him. A W!', 'Yes, sir! Faster, everybody!']), 2.4);
          g.speed = 2.4;
          respect(1);
          a.sfx('good');
          joy(a, 'fair', { sanity: 3 });
          a.toast(`Fair. Respect ${respect()}.`, 2.4);
        }
        if (v === 'praise' && !good) {
          crewG(g).forEach((k) => pose(k, 'stand', 2));
          say(K1, pick(['Sir... it is leaning, sir.', 'Thank you, sir. Should we tell him?']), 2.6);
          g.told = false;
          g.fool = (g.fool ?? 0) + 1;
          respect(-1);
          a.sfx('ok');
          a.toast('They look at the lean. Then at you. Then at the lean.', 3);
        }
        if (v === 'scold' && good) {
          crewG(g).forEach((k) => pose(k, 'attention', 2.4));
          say(K1, pick(['Sir, we measured it, sir. Twice.', 'With respect, sir: which part, sir?']), 2.8);
          respect(-1);
          a.sfx('ok');
          a.toast('You look again. It is straight. You study a cloud.', 3);
          g.told = false;
        }
        if (v === 'scold' && !good) {
          a.toast(
            pick([
              'Loose lashings. A rope end is not decoration.',
              'That spar is crooked. Even the pigeons lean.',
              'Looks L. Take it apart where it moves, tie it again.',
            ]),
            3,
          );
          for (const k of crewG(g)) pose(k, 'ashamed', 2.4, Math.random() * 0.25);
          say(K1, 'Sorry sir!', 2.4);
          a.sfx('bad');
          respect(1);
          g.fix = 0.001;
        }
        saveG();
        return;
      }
    } finally {
      g.wait = false;
    }
  };
  for (const [i, o] of GR.entries()) {
    const g = { ...o };
    groups.push(g);
    next(g, i, true);
    K.spot({
      id: 'dhs-patrol' + i,
      at: [o.at[0], 0, o.at[1]],
      r: 2,
      text: 'Praise or scold this patrol',
      when: () => (g.fix ? 'They are tying it again' : !game),
      act: (a) => judge(g, a),
    });
    g.spot = ctx.spots.at(-1);
  }
  const recruit = () => {
    const S = SQ();
    if (!S) return;
    const free = [...S.kids].reverse(),
      spare = Math.max(0, S.kids.length - 16);
    let left = spare;
    for (const g of groups) {
      g.kids = [];
      for (let i = 0; i < n4 && left > 0; i++) {
        const k = free.shift();
        if (!k) break;
        left--;
        g.kids.push(k);
        taken.add(k);
      }
      workG(g);
    }
  };

  // ---------------------------------------------------------------- every frame
  let loaded = false,
    slow = 0,
    recT = 1.5;
  const restore = () => {
    loaded = true;
    const m = mem();
    for (const id of ORDER) {
      if (m.done[id]) settle(id, true);
      else if (m.cur?.id === id && m.cur.s > 0) big[id].show(m.cur.s, Object.assign(m.cur.r, { fix: m.cur.fix }));
    }
    deck();
    const q = api().flag('dhsGrp');
    if (Array.isArray(q))
      q.forEach(([k, v, t, d], i) => {
        const g = groups[i];
        if (!g || !KIND.includes(k)) return;
        if (k !== g.kind) {
          ctx.scene.remove(g.pad.g);
          g.pad.clear();
          for (const s of g.pad.solids) ctx.moveSolid(s, []);
          g.kind = k;
          g.pad = new Pad(k, ...g.at);
          wall(g);
        }
        g.q = v;
        g.told = !!t;
        g.t = d ?? 1;
        draw(g);
        if (t && v <= 0.6) {
          g.fix = 0.3;
          g.k0 = g.pad.k;
        }
      });
  };
  ctx.update((dt, t, P) => {
    if (!(dt > 0)) return;
    if (!loaded && api()) restore();
    for (let i = tells.length; i--;) {
      let r = true;
      try {
        r = tells[i](dt);
      } catch (e) {
        console.error('pioneer:', e.stack ?? e);
      }
      if (r) tells.splice(i, 1);
    }
    if (P.x < 900) return;
    if (recT > 0 && (recT -= dt) <= 0) recruit();
    if ((slow -= dt) < 0) {
      slow = 0.35;
      for (const p of [...Object.values(big), ...groups.map((g) => g.pad)]) {
        const d = Math.hypot(P.x - p.g.position.x, P.z - p.g.position.z);
        p.g.visible = d < (low ? 90 : 170);
        const cs = d < (low ? 24 : 50);
        if (cs !== p.cs) {
          p.cs = cs;
          p.g.traverse((m) => {
            if (m.isMesh) {
              m.userData.cs ??= m.castShadow;
              m.castShadow = cs && m.userData.cs;
            }
          });
        }
        for (const r of p.ropes) if (r) r.visible = !(game?.pad === p && game.hide) && d < (low ? 24 : 60);
      }
    }
    for (const p of Object.values(big)) {
      if (Math.abs(p.k - p.to) > 0.0005 && game?.pad !== p) p.lean(p.k + clamp(p.to - p.k, -p.rate * dt, p.rate * dt));
      if (p.fl?.parent && p.hung !== undefined && p.g.visible) {
        const a = p.fl.geometry.attributes.position,
          z = p.fl.userData.z;
        for (let i = 0; i < a.count; i++) {
          const x = z[i * 3];
          a.setZ(i, Math.sin(x * 3.6 - t * 5 + z[i * 3 + 1]) * 0.12 * Math.min(1, x));
          a.setY(i, z[i * 3 + 1] - x * 0.1 - Math.sin(x * 2 - t * 3) * 0.03 * x);
        }
        a.needsUpdate = true;
        if (!low) p.fl.geometry.computeVertexNormals();
      }
    }
    for (const [i, g] of groups.entries()) {
      const near2 = Math.hypot(P.x - g.pad.g.position.x, P.z - g.pad.g.position.z);
      if (near2 < 7 && g.spot) {
        const c = g.pad.g.position,
          k = Math.min(1, (Math.max(g.pad.P.size[0], g.pad.P.size[2]) / 2 + 0.5) / (near2 || 1));
        g.spot.at[0] = c.x + (P.x - c.x) * k;
        g.spot.at[2] = c.z + (P.z - c.z) * k;
      }
      if (g.shake) {
        g.shake *= 1 - dt * 2.2;
        g.sh = (g.sh ?? 0) + dt * 13;
        g.pad.lean(slope(g) + Math.sin(g.sh) * g.shake);
        if (g.shake < 0.004) {
          g.shake = 0;
          g.pad.lean(slope(g));
        }
      }
      if (g.wait) continue;
      if (g.fix) {
        const was = g.fix;
        g.fix += dt / 9;
        if (was < 0.28 && g.fix >= 0.28) {
          workG(g, 'lash');
          g.k0 = g.pad.k;
          g.q0 = g.q;
        }
        if (g.fix > 0.28 && near2 < 70) g.pad.lean(g.k0 * (1 - ease(clamp((g.fix - 0.3) / 0.65, 0, 1))));
        if (g.fix > 0.3 && Math.random() < dt * 1.6 && near2 < 30) snd('rub', g.pad.g.position, 0.5, 0.8 + Math.random() * 0.4);
        if (g.fix >= 0.62 && !g.re) {
          g.re = true;
          g.q = 0.96;
          g.t = 1;
          const k = g.pad.k;
          draw(g);
          g.pad.lean(k);
        }
        if (g.fix >= 1) {
          g.fix = 0;
          g.re = false;
          g.pad.lean(slope(g));
          g.told = true;
          if (near2 < 25) {
            for (const k of crewG(g)) pose(k, 'salute', 2, Math.random() * 0.2);
            say(crewG(g)[0], pick(['Straight now, sir!', 'Done again, sir. It is better, sir.']), 2.4);
          }
          saveG();
        }
        continue;
      }
      if (g.t < 1) {
        const was = g.t;
        g.t = Math.min(1, g.t + (dt / 80) * g.speed);
        if (Math.floor(was * 24) !== Math.floor(g.t * 24) || g.t >= 1) {
          show(g);
          if (near2 < 30) snd('wood', g.pad.g.position, 0.5, 0.9 + Math.random() * 0.4);
        }
        if (g.t >= 1) {
          extras(g, true);
          workG(g, 'atease');
          saveG();
        }
      } else if (g.told) {
        g.idle += dt;
        if (g.idle > 150 && near2 > 12) {
          next(g, i);
          workG(g);
          saveG();
        }
      }
    }
  });
}
