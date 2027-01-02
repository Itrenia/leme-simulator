// Where the crowd walks. Ways are lines in metres; each is laid once so that it goes round every solid thing (a cheap search over side steps), and knows how much room there is left and right.
// { id, y, p: [[x, z], ...], w: how popular, inside: it runs under or through a building, loop, run: for runners, tag: 'out' | 'roof' }
export function lines(PLAN) {
  const { W, LEVEL: L, TRACK: K } = PLAN,
    w = (...p) => W(p),
    sq = Math.SQRT1_2,
    oval = (r) => {
      const pt = (s, a) => {
          const c = Math.cos(a) * r,
            d = Math.sin(a) * r,
            u = (s * K.straight) / 2 + d * s;
          return [K.c[0] + u * sq + c * sq, K.c[1] - u * sq + c * sq];
        },
        q = [];
      for (const s of [1, -1]) for (let i = 0; i <= 10; i++) q.push(pt(s, s > 0 ? (Math.PI * i) / 10 : Math.PI - (Math.PI * i) / 10));
      q.push(q[0]);
      return q;
    };
  return [
    { id: 'covered', w: 5, roof: 1, p: w([421, 410], [441, 380], [464, 350], [492, 312], [520, 285], [540, 268], [556, 253]) },
    { id: 'coveredL', w: 2.5, p: w([447, 384], [460, 362], [478, 342], [497, 317], [524, 291], [545, 274], [560, 262]) },
    { id: 'sport', w: 2.5, p: w([556, 254], [580, 276], [600, 296], [624, 303]) },
    { id: 'north', w: 2.5, p: w([600, 292], [640, 252], [660, 232], [690, 204]) },
    { id: 'spineW', w: 6, p: w([95, 453], [160, 461], [258, 463], [355, 464]) },
    { id: 'spineW2', w: 2.5, p: w([110, 457.5], [160, 466], [258, 468], [345, 469]) },
    { id: 'spineE', w: 4, p: w([446, 466], [530, 470], [655, 478]) },
    { id: 'spineE2', w: 2, p: w([452, 459], [530, 463.5], [650, 470]) },
    { id: 'fab', w: 3, p: w([405, 412], [405, 370], [404, 336], [412, 316], [430, 309]) },
    { id: 'fab2', w: 3, p: w([404, 350], [398, 325], [340, 332], [300, 340], [282, 345]) },
    { id: 'mrt', w: 3, p: w([55, 519], [90, 500], [140, 475], [160, 462], [250, 462]) },
    { id: 'drop', w: 2, p: w([387, 512], [382.5, 530], [379, 560], [375.5, 590], [380, 606]) },
    { id: 'drop2', w: 2, p: w([425, 506], [430, 530], [430, 570], [424, 600]) },
    {
      id: 'south',
      w: 1.5,
      p: [
        [-150, 98],
        [-110, 104],
        [-60, 104.5],
        [-14, 103],
        [14, 102],
        [60, 101],
        [105, 100],
      ],
    },
    { id: 'hall', w: 4, roof: 1, inside: 1, p: w([374, 462], [386, 474], [400, 476], [416, 472], [428, 462]) },
    {
      id: 'hall2',
      w: 2,
      roof: 1,
      inside: 1,
      p: [
        [-20, 12],
        [-9, 6],
        [-5, -6],
        [6, -11],
        [12, -14],
      ],
    },
    {
      id: 'hall3',
      w: 2,
      roof: 1,
      inside: 1,
      p: [
        [0, 40],
        [0, 28],
        [8, 16],
        [12, 4],
        [10, -10],
      ],
    },
    {
      id: 'gap',
      w: 4,
      roof: 1,
      inside: 1,
      p: [
        [-80, -64],
        [-80, -30],
        [-80, 8],
        [-80, 34],
        [-80, 70],
        [-80, 98],
      ],
    },
    // the lawns: people cut across, as they do everywhere
    {
      id: 'lawnW',
      w: 2.2,
      p: [
        [-66, -64],
        [-98, -76],
        [-138, -72],
        [-160, -40],
        [-166, 6],
      ],
    },
    {
      id: 'lawnW2',
      w: 1.6,
      p: [
        [-160, 8],
        [-150, -30],
        [-152, -64],
        [-120, -100],
        [-82, -92],
      ],
    },
    {
      id: 'lawnN',
      w: 2,
      p: [
        [22, -86],
        [24, -120],
        [4, -136],
        [-30, -146],
        [-62, -128],
        [-82, -92],
        [-80, -66],
      ],
    },
    {
      id: 'lawnE',
      w: 2.4,
      p: [
        [14, 44],
        [44, 58],
        [84, 62],
        [122, 46],
        [152, 26],
      ],
    },
    {
      id: 'lawnE2',
      w: 1.8,
      p: [
        [16, 98],
        [50, 80],
        [92, 70],
        [140, 66],
        [158, 30],
      ],
    },
    {
      id: 'lawnM',
      w: 2.2,
      p: [
        [92, 24],
        [88, 0],
        [96, -30],
        [104, -66],
      ],
    },
    {
      id: 'lawnM2',
      w: 1.6,
      p: [
        [60, 12],
        [88, -10],
        [124, -30],
        [150, -34],
      ],
    },
    {
      id: 'southW',
      w: 1.8,
      p: [
        [-168, 14],
        [-176, 40],
        [-152, 84],
        [-110, 104],
      ],
    },
    {
      id: 'roadE',
      w: 1.8,
      p: [
        [108, -68],
        [130, -61],
        [153, -38],
        [157, 0],
        [157, 22],
      ],
    },
    // round the hostels and the pond
    {
      id: 'behind59',
      w: 2,
      p: [
        [44, -132],
        [66, -128],
        [92, -120],
        [100, -128],
        [122, -112],
        [134, -100],
        [118, -88],
      ],
    },
    {
      id: 'between',
      w: 2,
      p: [
        [60, -152],
        [86, -150],
        [104, -138],
        [124, -122],
        [142, -108],
      ],
    },
    {
      id: 'pond',
      w: 1.8,
      p: [
        [28, -152],
        [54, -156],
        [84, -164],
        [96, -178],
        [112, -192],
        [118, -206],
      ],
    },
    {
      id: 'side55',
      w: 1.6,
      p: [
        [112, -192],
        [130, -172],
        [150, -150],
        [166, -136],
      ],
    },
    { id: 'track', w: 2.6, loop: 1, p: oval(49.5) },
    { id: 'lane', w: 0, run: 1, loop: 1, p: oval(40) },
    {
      id: 'trackIn',
      w: 1.4,
      p: [
        [166, 10],
        [182, -4],
        [190, -20],
        [186, -46],
      ],
    },
    // upstairs: past the lifts, round the courtyards, over the bridge, across the roof garden
    {
      id: 'u2',
      y: L[2],
      w: 2.4,
      roof: 1,
      p: [
        [-79, -44],
        [-79, -20],
        [-79, 0],
      ],
    },
    {
      id: 'u2b',
      y: L[2],
      w: 1.6,
      roof: 1,
      p: [
        [-80, 28],
        [-80, 50],
        [-80, 82],
      ],
    },
    {
      id: 'u3',
      y: L[3],
      w: 2.4,
      roof: 1,
      p: [
        [-80, -48],
        [-80, -10],
        [-80, 14],
        [-80, 40],
        [-80, 82],
      ],
    },
    {
      id: 'u3b',
      y: L[3],
      w: 1.6,
      roof: 1,
      p: [
        [-78, -40],
        [-70, -46],
        [-24, -46],
        [-23, -14],
        [-70, -10],
        [-78, -10],
      ],
    },
    {
      id: 'garden',
      y: L[3],
      w: 2,
      p: [
        [-20, 2],
        [-10, 10],
        [-6, 24],
        [-12, 37],
      ],
    },
    {
      id: 'garden2',
      y: L[3],
      w: 1.4,
      p: [
        [-10, -4],
        [-2, -9],
        [10, -2],
        [12, 8],
        [2, 20],
        [-6, 26],
      ],
    },
    {
      id: 'u5',
      y: L[5],
      w: 2.6,
      roof: 1,
      p: [
        [-78, -26],
        [-79, -6],
        [-81, 12],
        [-80, 40],
        [-80, 82],
      ],
    },
    {
      id: 'u5b',
      y: L[5],
      w: 2,
      roof: 1,
      p: [
        [-76, -26],
        [-70, -39],
        [-28, -45],
        [-23, -38],
        [-24, -11],
        [-70, -9.5],
        [-78, -12],
      ],
    },
    {
      id: 'u5c',
      y: L[5],
      w: 1.6,
      roof: 1,
      p: [
        [-78, 42],
        [-32, 45],
        [-31, 76],
        [-70, 73],
        [-78, 70],
      ],
    },
  ];
}
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export async function lay(D, breath) {
  const { ctx, PLAN } = D,
    { inside, inset } = PLAN,
    hot = [PLAN.B1, PLAN.B2, PLAN.B3, PLAN.B5, PLAN.SRC, ...Object.values(PLAN.HOSTEL)].map((b) => inset(b.outer, -0.8)),
    o = { x: 0, z: 0 },
    STEP = 1.8,
    SIDE = 0.6,
    N = 7;
  const road = (x, z) =>
    PLAN.ROADS.some((r) => {
      for (let i = 1; i < r.p.length; i++) {
        const [a, b] = r.p[i - 1],
          [c, d] = r.p[i],
          l = (c - a) ** 2 + (d - b) ** 2,
          t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l));
        if (Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) < r.w / 2 + 0.3) return true;
      }
      return false;
    });
  /** Can one stand here? */
  const ok = (x, z, y, inn, r = 0.42) => {
    if (x > 372 || x < -258 || z > 200 || z < -280) return false;
    if (y < 1) {
      if (inside(PLAN.POND, x, z)) return false;
      if (!inn && hot.some((p) => inside(p, x, z))) return false;
    } else if (Math.abs(ctx.heightAt(x, z, y + 0.2) - y) > 0.25) return false;
    o.x = x;
    o.z = z;
    ctx.pushOut(o, y, r);
    return Math.hypot(o.x - x, o.z - z) < 0.02;
  };
  const out = [],
    lost = [];
  for (const q of lines(PLAN)) {
    const y = q.y ?? 0,
      P = [];
    for (let i = 1; i < q.p.length; i++) {
      const a = q.p[i - 1],
        b = q.p[i],
        n = Math.max(1, Math.round(far(a, b) / STEP));
      for (let j = i > 1 ? 1 : 0; j <= n; j++) P.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
    }
    // round the corners before looking for room
    for (let k = 0; k < 3; k++)
      for (let i = 1; i + 1 < P.length; i++) {
        P[i] = [(P[i - 1][0] + P[i][0] * 2 + P[i + 1][0]) / 4, (P[i - 1][1] + P[i][1] * 2 + P[i + 1][1]) / 4];
      }
    const nrm = P.map((p, i) => {
        const a = P[Math.max(0, i - 1)],
          b = P[Math.min(P.length - 1, i + 1)],
          l = far(a, b) || 1;
        return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      }),
      can = P.map((p, i) => {
        const r = new Uint8Array(2 * N + 1);
        for (let k = -N; k <= N; k++) {
          const x = p[0] + nrm[i][0] * k * SIDE,
            z = p[1] + nrm[i][1] * k * SIDE;
          r[k + N] = ok(x, z, y, q.inside) ? (y < 1 && !q.inside && road(x, z) ? 2 : 1) : 0;
        }
        return r;
      });
    await breath();
    // the cheapest line through what is free; where nothing is, the way ends and another begins
    let cost = null,
      from = [],
      start = 0;
    const runs = [],
      close = (end) => {
        if (cost && end - start > 5) {
          let k = 0;
          for (let j = 1; j < cost.length; j++) if (cost[j] < cost[k]) k = j;
          const r = [];
          for (let i = end - 1; i >= start; i--) {
            r.push(k - N);
            k = from[i - start][k];
          }
          runs.push([start, r.reverse()]);
        }
        cost = null;
        from = [];
      };
    for (let i = 0; i < P.length; i++) {
      const c = new Float64Array(2 * N + 1).fill(1e9),
        f = new Int8Array(2 * N + 1);
      let any = false;
      for (let k = 0; k <= 2 * N; k++) {
        if (!can[i][k]) continue;
        const own =
          Math.abs(k - N) * 0.12 +
          (can[i][k] === 2 ? 1.2 : 0) +
          (k > 0 && !can[i][k - 1] ? 0.5 : 0) +
          (k < 2 * N && !can[i][k + 1] ? 0.5 : 0);
        if (!cost) {
          c[k] = own;
          f[k] = k;
          any = true;
          continue;
        }
        for (let j = Math.max(0, k - 2); j <= Math.min(2 * N, k + 2); j++) {
          if (cost[j] >= 1e9) continue;
          const v = cost[j] + own + Math.abs(j - k) * 0.7;
          if (v < c[k]) {
            c[k] = v;
            f[k] = j;
            any = true;
          }
        }
      }
      if (!any) {
        close(i);
        start = i + 1;
        continue;
      }
      if (!cost) start = i;
      from.push(f);
      cost = c;
    }
    close(P.length);
    if (!runs.length) lost.push(q.id);
    runs.forEach(([s, ks], n) => {
      const pts = [],
        L = [],
        R = [],
        ys = [];
      ks.forEach((k, i) => {
        const p = P[s + i],
          m = nrm[s + i],
          a = ks[Math.max(0, i - 1)],
          b = ks[Math.min(ks.length - 1, i + 1)],
          kk = (a + 2 * k + b) / 4;
        pts.push([p[0] + m[0] * kk * SIDE, p[1] + m[1] * kk * SIDE]);
        let l = 0,
          r = 0;
        while (l < 3 && can[s + i][k + N - l - 1]) l++;
        while (r < 3 && can[s + i][k + N + r + 1]) r++;
        L.push(l * SIDE);
        R.push(r * SIDE);
        ys.push(y < 1 ? Math.min(0.4, ctx.heightAt(pts[i][0], pts[i][1], 0.3)) : y);
      });
      const at = [0];
      for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + far(pts[i], pts[i - 1]));
      out.push({
        id: q.id + (n || ''),
        y,
        p: pts,
        L,
        R,
        ys,
        at,
        len: at.at(-1),
        w: q.w,
        loop: q.loop && runs.length === 1 && far(pts[0], pts.at(-1)) < 4,
        run: q.run,
        roof: q.roof,
        inside: q.inside,
        ends: [[], []],
      });
    });
    await breath();
  }
  // where a way ends another one is near: people go on there
  const clear = (a, b, y, inn) => {
    const n = Math.ceil(far(a, b) / 0.7);
    for (let i = 0; i <= n; i++) if (!ok(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, y, inn, 0.3)) return false;
    return true;
  };
  for (const a of out)
    if (!a.loop && !a.run)
      for (const e of [0, 1]) {
        const p = a.p[e ? a.p.length - 1 : 0];
        for (const b of out) {
          if (b === a || b.run || Math.abs(b.y - a.y) > 0.5) continue;
          let k = -1,
            bd = 9;
          b.p.forEach((q, i) => {
            const d = far(p, q);
            if (d < bd) {
              bd = d;
              k = i;
            }
          });
          if (k >= 0 && clear(p, b.p[k], a.y, 1)) a.ends[e].push([b, b.at[k]]);
        }
      }
  return { ways: out, lost, ok, road };
}
/** The place at s metres along a way, side metres to its right (seen from its start): writes x, z, y, the direction and the room to the left and right into q. loose: side may leave that room. */
export function place(W, s, side, q, loose) {
  const A = W.at,
    n = A.length - 1;
  let lo = 0,
    hi = n;
  s = Math.max(0, Math.min(W.len, s));
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (A[m] <= s) lo = m;
    else hi = m;
  }
  const t = (s - A[lo]) / (A[hi] - A[lo] || 1),
    a = W.p[lo],
    b = W.p[hi],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    dx = (b[0] - a[0]) / l,
    dz = (b[1] - a[1]) / l,
    L = W.L[lo] + (W.L[hi] - W.L[lo]) * t,
    R = W.R[lo] + (W.R[hi] - W.R[lo]) * t,
    k = loose ? side : Math.max(-L, Math.min(R, side));
  q.x = a[0] + (b[0] - a[0]) * t - dz * k;
  q.z = a[1] + (b[1] - a[1]) * t + dx * k;
  q.y = W.ys[lo] + (W.ys[hi] - W.ys[lo]) * t;
  q.dx = dx;
  q.dz = dz;
  q.L = L;
  q.R = R;
  return q;
}
