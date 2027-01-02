// A chess board that is never cleared away. One move, and some time later somebody has answered. The game goes on for days.
import * as T from '../../engine/three.module.min.js';
import { Build } from '../../engine/kit.js';
import { closeup, gain, once, today, clamp, pick } from '../centre/centre_close.js';
const V = (x, y, z) => new T.Vector3(x, y, z),
  START = 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR';
// ---- the rules: squares 0 = a8 .. 63 = h1. Capitals are the player. No castling, no en passant: nobody here remembers them anyway
const mine = (c, w) => c !== '.' && c < 'a' === w,
  D = {
    n: [
      [1, 2],
      [2, 1],
      [-1, 2],
      [-2, 1],
      [1, -2],
      [2, -1],
      [-1, -2],
      [-2, -1],
    ],
    b: [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ],
    r: [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ],
  };
D.q = D.k = [...D.b, ...D.r];
function raw(b, w) {
  const M = [];
  for (let i = 0; i < 64; i++) {
    const c = b[i];
    if (!mine(c, w)) continue;
    const x = i % 8,
      y = i >> 3,
      t = c.toLowerCase(),
      put = (a, d) => {
        if (a < 0 || a > 7 || d < 0 || d > 7) return false;
        const j = d * 8 + a;
        if (mine(b[j], w)) return false;
        M.push([i, j]);
        return b[j] === '.';
      };
    if (t === 'p') {
      const s = w ? -1 : 1,
        f = (y + s) * 8 + x;
      if (b[f] === '.') {
        M.push([i, f]);
        if (y === (w ? 6 : 1) && b[f + s * 8] === '.') M.push([i, f + s * 8]);
      }
      for (const a of [-1, 1]) if (x + a >= 0 && x + a < 8 && mine(b[f + a] ?? '.', !w)) M.push([i, f + a]);
    } else for (const [a, d] of D[t]) for (let n = 1; n < (t === 'n' || t === 'k' ? 2 : 8); n++) if (!put(x + a * n, y + d * n)) break;
  }
  return M;
}
const go = (b, [i, j]) => {
    const a = [...b];
    let c = a[i];
    if (c === 'P' && j < 8) c = 'Q';
    if (c === 'p' && j > 55) c = 'q';
    a[j] = c;
    a[i] = '.';
    return a;
  },
  hit = (b, w) => {
    const k = b.indexOf(w ? 'K' : 'k');
    return raw(b, !w).some((m) => m[1] === k);
  };
export const legal = (b, w) => raw(b, w).filter((m) => !hit(go(b, m), w)),
  check = hit,
  move = go;
const VAL = { p: 1, n: 3, b: 3.1, r: 5, q: 9, k: 90 },
  score = (b) => {
    let s = 0;
    for (let i = 0; i < 64; i++) {
      const c = b[i];
      if (c === '.') continue;
      const v = VAL[c.toLowerCase()] + (3.5 - Math.abs((i % 8) - 3.5) + (3.5 - Math.abs((i >> 3) - 3.5))) * 0.03;
      s += c < 'a' ? -v : v;
    }
    return s;
  };
/** The other one: looks two moves ahead, and is sometimes tired. */
export function answer(b) {
  let best = null,
    bs = -1e9;
  const L = legal(b, false);
  for (const m of L) {
    const a = go(b, m);
    let worst = 1e9;
    const R = legal(a, true);
    if (!R.length) worst = check(a, true) ? 1e6 : 0;
    for (const r of R) worst = Math.min(worst, score(go(a, r)));
    const s = worst + Math.random() * 0.7;
    if (s > bs) {
      bs = s;
      best = m;
    }
  }
  return best;
}

const FORM = {
  p: [
    [0.013, 0],
    [0.013, 0.004],
    [0.0095, 0.008],
    [0.006, 0.018],
    [0.0052, 0.024],
    [0.0085, 0.026],
    [0.005, 0.028],
  ],
  n: [
    [0.0145, 0],
    [0.0145, 0.005],
    [0.011, 0.009],
    [0.0085, 0.015],
    [0.0085, 0.02],
    [0, 0.021],
  ],
  b: [
    [0.0145, 0],
    [0.0145, 0.005],
    [0.01, 0.01],
    [0.0062, 0.026],
    [0.0058, 0.035],
    [0.0095, 0.037],
    [0.006, 0.039],
    [0.0085, 0.046],
    [0.006, 0.055],
    [0.002, 0.06],
    [0.0028, 0.0625],
    [0, 0.065],
  ],
  r: [
    [0.0148, 0],
    [0.0148, 0.005],
    [0.011, 0.01],
    [0.0085, 0.02],
    [0.0085, 0.033],
    [0.012, 0.036],
    [0.012, 0.044],
    [0.0088, 0.044],
    [0.0088, 0.039],
    [0, 0.039],
  ],
  q: [
    [0.0158, 0],
    [0.0158, 0.006],
    [0.011, 0.011],
    [0.0066, 0.03],
    [0.0062, 0.046],
    [0.0105, 0.049],
    [0.0066, 0.051],
    [0.0115, 0.068],
    [0.009, 0.0665],
    [0.004, 0.07],
    [0.0035, 0.074],
    [0, 0.077],
  ],
  k: [
    [0.0162, 0],
    [0.0162, 0.006],
    [0.0115, 0.011],
    [0.007, 0.03],
    [0.0066, 0.05],
    [0.011, 0.053],
    [0.007, 0.055],
    [0.0112, 0.073],
    [0.004, 0.077],
    [0, 0.078],
  ],
};
function piece(t) {
  const b = new Build();
  b.surface('plastic').lathe('#ffffff', FORM[t], 0, 0, 0, { seg: 12 });
  if (t === 'p') b.ball('#ffffff', 0, 0.034, 0, 0.0078, 10);
  if (t === 'n')
    b.rbox('#ffffff', 0, 0.017, 0.001, 0.0115, 0.026, 0.014, 0.005, 0, -0.22)
      .rbox('#ffffff', 0, 0.035, 0.007, 0.0105, 0.011, 0.022, 0.0045, 0, 0.35)
      .box('#ffffff', -0.003, 0.045, -0.002, 0.003, 0.007, 0.003)
      .box('#ffffff', 0.003, 0.045, -0.002, 0.003, 0.007, 0.003);
  if (t === 'k') b.box('#ffffff', 0, 0.077, 0, 0.0035, 0.013, 0.0035).box('#ffffff', 0, 0.082, 0, 0.0105, 0.0035, 0.0035);
  if (t === 'q')
    for (let i = 0; i < 7; i++) b.ball('#ffffff', Math.sin(i * 0.8976) * 0.0098, 0.0685, Math.cos(i * 0.8976) * 0.0098, 0.0021, 6);
  return b.geo();
}

export function chess(ctx, { G, at, F0, mat, warm, snd, seatH = 0 }) {
  const Q = 0.052,
    TOP = F0 + 0.745,
    [X, Z] = at,
    h = seatH,
    c = Math.cos(h),
    s = Math.sin(h),
    low = ctx.low,
    flag = () => globalThis.__leme?.api; // the player sits on the +z side of the board (turned by h)
  const wx = (i) => {
      const a = ((i % 8) - 3.5) * Q,
        d = ((i >> 3) - 3.5) * Q;
      return [X + c * a + s * d, Z - s * a + c * d];
    },
    sq = (p) => {
      const dx = p.x - X,
        dz = p.z - Z,
        a = Math.floor((c * dx - s * dz) / Q + 4),
        d = Math.floor((s * dx + c * dz) / Q + 4);
      return a < 0 || a > 7 || d < 0 || d > 7 ? -1 : d * 8 + a;
    };
  {
    const b = new Build();
    b.lathe(
      '#c99a64',
      [
        [0.4, 0],
        [0.42, 0.012],
        [0.42, 0.024],
        [0.405, 0.034],
        [0, 0.034],
      ],
      0,
      0.68,
      0,
    )
      .cyl('#33383b', 0, 0.02, 0, 0.035, 0.67, 0.035, 20)
      .lathe(
        '#33383b',
        [
          [0.27, 0],
          [0.27, 0.012],
          [0.05, 0.03],
          [0.035, 0.05],
        ],
        0,
        0,
        0,
      );
    for (const q of [-1, 1])
      b.rbox('#c7452f', -0.52 * 0, 0.4, q * 0.72, 0.42, 0.05, 0.4, 0.02)
        .rbox('#c7452f', 0, 0.56, q * 0.93, 0.4, 0.3, 0.03, 0.014, 0, q * 0.12)
        .cyl('#33383b', 0, 0.02, q * 0.72, 0.02, 0.38, 0.02, 14)
        .lathe(
          '#33383b',
          [
            [0.2, 0],
            [0.2, 0.01],
            [0.03, 0.026],
          ],
          0,
          0,
          q * 0.72,
        );
    const m = b.mesh(mat);
    m.position.set(X, F0, Z);
    m.rotation.y = h;
    G.add(m);
    ctx.disc(X, Z, 0.4, 0, F0 + 0.71);
  }
  const bd = new Build();
  bd.rbox('#5b3a24', 0, 0, 0, Q * 8 + 0.05, 0.028, Q * 8 + 0.05, 0.006);
  for (let i = 0; i < 64; i++)
    bd.box(
      (i + (i >> 3)) % 2 ? '#7a4d2e' : '#ead9b4',
      ((i % 8) - 3.5) * Q,
      0.0275,
      ((i >> 3) - 3.5) * Q,
      Q - 0.0006,
      0.0018,
      Q - 0.0006,
      0,
      0,
      0,
      0,
    );
  const board = bd.mesh(mat);
  board.position.set(X, TOP - 0.031, Z);
  board.rotation.y = h;
  G.add(board);
  const y0 = TOP - 0.0015;
  const pm = warm(new T.MeshStandardMaterial({ roughness: 0.34, envMapIntensity: 0.8 })),
    sets = {};
  for (const t of 'pnbrqk') {
    const m = new T.InstancedMesh(piece(t), pm, t === 'p' ? 16 : t === 'q' ? 10 : t === 'k' ? 2 : 4);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false;
    m.castShadow = !low;
    m.count = 0;
    m.userData.live = true;
    G.add(m);
    sets[t] = m;
  }
  const dots = new T.InstancedMesh(
    new T.CircleGeometry(Q * 0.17, 20).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: '#46a06a', transparent: true, opacity: 0.8, depthWrite: false }),
    32,
  );
  dots.count = 0;
  dots.frustumCulled = false;
  dots.renderOrder = 2;
  G.add(dots);
  const note = new T.Mesh(
    new T.RingGeometry(Q * 0.42, Q * 0.48, 4).rotateX(-Math.PI / 2).rotateY(Math.PI / 4),
    new T.MeshBasicMaterial({ color: '#e0782c', transparent: true, opacity: 0.9, depthWrite: false }),
  );
  note.visible = false;
  note.renderOrder = 2;
  G.add(note);
  let S = { b: START, turn: 'w', last: null, t: 0, day: 0, n: 0 },
    read = false,
    lift = null,
    pos = null,
    anim = null;
  const m4 = new T.Matrix4(),
    q4 = new T.Quaternion(),
    col = new T.Color(),
    yq = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), h),
    flip = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), h + Math.PI);
  function show() {
    const n = {};
    for (const t in sets) n[t] = 0;
    for (let i = 0; i < 64; i++) {
      const p = S.b[i];
      if (p === '.') continue;
      const t = p.toLowerCase(),
        w = p < 'a',
        m = sets[t];
      if (n[t] >= m.instanceMatrix.count) continue;
      let [x, z] = wx(i),
        y = y0;
      if (lift === i && pos) {
        x = pos.x;
        z = pos.z;
        y += 0.03;
      }
      if (anim?.to === i) {
        const [a, d] = wx(anim.from),
          k = anim.k;
        x = a + (x - a) * k;
        z = d + (z - d) * k;
        y += Math.sin(k * Math.PI) * 0.045;
      }
      q4.copy(w ? flip : yq);
      m4.compose(V(x + (((i * 7) % 5) - 2) * 0.0009, y, z + (((i * 3) % 5) - 2) * 0.0009), q4, V(1, 1, 1));
      m.setMatrixAt(n[t], m4);
      m.setColorAt(n[t]++, col.set(w ? '#f1e7cf' : '#2b211c'));
    }
    for (const t in sets) {
      sets[t].count = n[t];
      sets[t].instanceMatrix.needsUpdate = true;
      if (sets[t].instanceColor) sets[t].instanceColor.needsUpdate = true;
    }
    note.visible = !!S.last;
    if (S.last) {
      const [x, z] = wx(S.last[1]);
      note.position.set(x, y0 + 0.0012, z);
      note.rotation.y = h;
    }
  }
  const keep = () => flag()?.flag('libChess', S),
    clock = () => {
      const g = globalThis.__leme?.S;
      return g ? today({ S: g }) * 1440 + g.min : 0;
    };
  /** Somebody has been here. */
  function reply(api) {
    if (S.turn !== 'b') return false;
    const m = answer(S.b);
    if (!m) return over(api, true);
    const took = S.b[m[1]];
    S.b = go(S.b, m).join('');
    S.last = m;
    S.turn = 'w';
    S.n++;
    S.fresh = took === '.' ? 1 : 2;
    keep();
    if (!legal(S.b, true).length) return over(api, false);
    return true;
  }
  function over(api, won) {
    const mate = check(S.b, !won);
    if (api) {
      if (won && mate) {
        api.fx({ sanity: 12 });
        api.sfx('good');
        api.toast(`Checkmate in ${S.n} moves. A note under the board: "Again?"`, 6);
      } else api.toast(mate ? 'Checkmate. A note under the board: "Sorry. Exam stress."' : 'Nobody can move. A note: "Kopi?"', 6);
    }
    S = { b: START, turn: 'w', last: null, t: 0, n: 0, wins: (S.wins ?? 0) + (won && mate ? 1 : 0) };
    keep();
    show();
    return true;
  }
  show();
  async function sit(api) {
    reply2(api);
    const eye = (up, back) => [X + s * back, TOP + up, Z + c * back];
    let from = -1,
      L = [],
      fresh = S.fresh,
      waiting = S.turn === 'b';
    S.fresh = 0;
    const word = () =>
      S.turn === 'b'
        ? 'Your move stands. The other one comes when nobody looks.'
        : check(S.b, true)
          ? 'Check. Your king would like to leave.'
          : fresh
            ? fresh === 2
              ? 'Somebody was here. They took something.'
              : 'Somebody was here. The orange square.'
            : 'You are white. Drag a piece.';
    const marks = (on) => {
        dots.count = 0;
        if (on)
          L.forEach(([, j]) => {
            const [x, z] = wx(j);
            m4.makeTranslation(x, y0 + 0.0014, z);
            dots.setMatrixAt(dots.count++, m4);
          });
        dots.instanceMatrix.needsUpdate = true;
      },
      choose = (i) => {
        from = i;
        L = i < 0 ? [] : legal(S.b, true).filter((m) => m[0] === i);
        marks(true);
      };
    const play = (j, k) => {
      const m = L.find((q) => q[1] === j);
      lift = null;
      if (!m) {
        snd('squeak', [X, TOP, Z], 0.3, 1.2);
        show();
        return false;
      }
      const took = S.b[j] !== '.';
      S.b = go(S.b, m).join('');
      S.last = null;
      S.turn = 'b';
      S.t = clock();
      S.n++;
      fresh = 0;
      waiting = true;
      choose(-1);
      snd('wood', [X, TOP, Z], 0.7, 1.7);
      if (took) setTimeout(() => snd('wood', [X, TOP, Z], 0.5, 1.3), 130);
      keep();
      show();
      gain(api, 'libchess', { sanity: 3 });
      if (!legal(S.b, false).length) {
        k.done('over');
        return true;
      }
      k.f.how(word());
      b2.hidden = false;
      return true;
    };
    let b2;
    const r = await closeup(ctx, api, {
      title: 'Chess with nobody',
      how: word(),
      eye: eye(0.5, 0.36),
      at: [X, TOP, Z],
      fov: 44,
      tall: { eye: eye(0.62, 0.3), fov: 52 },
      foot: (k) => {
        b2 = k.ui.button('Look away for half an hour', { on: () => k.done('wait') });
        b2.hidden = !waiting;
        return [b2];
      },
      down(p, k) {
        if (S.turn !== 'w' || anim) return;
        const q = k.plane(p.x, p.y, V(0, y0 + 0.012, 0), V(0, 1, 0));
        if (!q) return;
        const i = sq(q);
        if (i < 0) return;
        if (S.b[i] !== '.' && S.b[i] < 'a') {
          choose(i);
          p.piece = i;
        } else if (from >= 0) {
          p.tap = i;
        }
      },
      move(p, k) {
        if (p.piece === undefined || p.far === 0) return;
        if (Math.hypot(p.x - p.x0, p.y - p.y0) < 5) return;
        const q = k.plane(p.x, p.y - (p.touch ? 26 : 0), V(0, y0 + 0.02, 0), V(0, 1, 0));
        if (q) {
          lift = p.piece;
          pos = q;
          show();
        }
      },
      up(p, k) {
        if (p.piece !== undefined && lift !== null) {
          const j = sq(pos);
          lift = null;
          if (j === p.piece || j < 0) {
            show();
            return;
          }
          play(j, k);
        } else if (p.tap !== undefined) {
          if (!play(p.tap, k)) choose(-1);
        }
      },
      begin() {
        show();
      },
      end() {
        lift = null;
        marks(false);
        L = [];
        show();
      },
    });
    if (r === 'wait') {
      await api.fade(() => {
        api.pass(30, false);
        reply(api);
        show();
      });
      return sit(api);
    }
    if (r === 'over') over(api, true);
  }
  const reply2 = (api) => {
    if (S.turn === 'b' && clock() - S.t > 110) {
      reply(api);
      show();
    }
  };
  ctx.button({
    mesh: board,
    axis: '-y',
    travel: 0,
    sound: 'wood',
    name: 'chess',
    verb: 'play',
    on: {
      release: (hh, api) => {
        sit(api).catch((e) => console.warn(e));
      },
    },
  });
  for (const q of [-1, 1])
    ctx.seat({ at: [X + s * q * 0.72, F0, Z + c * q * 0.72], h: h + (q > 0 ? Math.PI : 0), height: 0.45, kind: 'chair' });
  let t = 0;
  ctx.update((dt, tt, P) => {
    if ((t += dt) < 1) return;
    t = 0;
    const api = flag();
    if (!api) return;
    if (!read) {
      read = true;
      const o = api.flag('libChess');
      if (o?.b?.length === 64) {
        S = o;
        show();
      }
    }
    if (Math.hypot(P.x - X, P.z - Z) > 7) reply2(null);
  });
  void once;
  void clamp;
  void pick;
}
