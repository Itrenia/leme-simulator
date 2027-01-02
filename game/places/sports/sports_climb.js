// The climbing wall (take the holds one after the other), the rowing machines and the pull-up bar.
import { Build, painted, V, clamp } from '../../engine/kit.js';
import { hub, pill, reach, ARM, LEG, joy, tame, pick, rand, ease, ui } from './sports_kit.js';
export function climbing(ctx, Q) {
  const { T, g, L, pr, FY, H, solid } = Q,
    { spot, person } = tame(ctx),
    X = H.wall.x,
    z0 = H.wall.z0,
    Z = H.wall.z1 - z0,
    TOP = 6.75,
    low = ctx.low;
  let sd = 77;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647,
    R = (a, b) => a + rnd() * (b - a);
  // plywood panels that lean and fold. off(a, y): how far the wall stands out at a (along) and y
  const kx = [0, 2.4, 4.6, 7, 9.4, 11.6, 14],
    ky = [0, 1.8, 3.6, 5.4, 7.2],
    D0 = kx.map((_, i) =>
      ky.map((_y, j) => (i === 0 || i === 6 ? 0.12 : 0.18 + 0.34 * Math.abs(Math.sin(i * 2.1 + j * 1.3)) * (j ? 1 : 0.35))),
    ),
    off = (a, y) => {
      let i = kx.findIndex((k) => k > a) - 1,
        j = ky.findIndex((k) => k > y) - 1;
      if (i < 0) i = a <= 0 ? 0 : 5;
      if (j < 0) j = y <= 0 ? 0 : 3;
      const u = clamp((a - kx[i]) / (kx[i + 1] - kx[i]), 0, 1),
        v = clamp((y - ky[j]) / (ky[j + 1] - ky[j]), 0, 1),
        q = (m, n) => D0[i + m][j + n];
      return (i + j) % 2
        ? u + v < 1
          ? q(0, 0) + (q(1, 0) - q(0, 0)) * u + (q(0, 1) - q(0, 0)) * v
          : q(1, 1) + (q(0, 1) - q(1, 1)) * (1 - u) + (q(1, 0) - q(1, 1)) * (1 - v)
        : u > v
          ? q(0, 0) + (q(1, 0) - q(0, 0)) * u + (q(1, 1) - q(1, 0)) * v
          : q(0, 0) + (q(0, 1) - q(0, 0)) * v + (q(1, 1) - q(0, 1)) * u;
    };
  const w = new Build(),
    cols = ['#d9b98c', '#d3b182', '#e0c398', '#4b5054', '#c9a676'];
  {
    const P = (i, j) => V(X - D0[i][j], FY + ky[j], z0 + kx[i]),
      tri = (a, b, c, col) => {
        const n = b.clone().sub(a).cross(c.clone().sub(a));
        if (n.x > 0) [b, c] = [c, b];
        n.normalize();
        if (n.x > 0) n.negate();
        const G = new T.BufferGeometry();
        G.setAttribute(
          'position',
          new T.Float32BufferAttribute(
            [a, b, c].flatMap((v) => v.toArray()),
            3,
          ),
        );
        G.setAttribute(
          'normal',
          new T.Float32BufferAttribute(
            [n, n, n].flatMap((v) => v.toArray()),
            3,
          ),
        );
        w.surface('plywood').add(G, col).surface();
      };
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        const k = (i * 3 + j * 5) % 5,
          a = P(i, j),
          b = P(i + 1, j),
          c = P(i + 1, j + 1),
          d = P(i, j + 1);
        if ((i + j) % 2) {
          tri(a, b, d, cols[k]);
          tri(b, c, d, cols[(k + 1) % 4 === 3 ? 0 : (k + 1) % 4]);
        } else {
          tri(a, b, c, cols[k]);
          tri(a, c, d, cols[(k + 2) % 3]);
        }
      }
    for (let i = 0; i < 6; i++) {
      const a = P(i, 4),
        b = P(i + 1, 4);
      w.box('#4b5054', X - 0.2, FY + 7.2, (a.z + b.z) / 2, 0.5, 0.12, b.z - a.z);
    }
  }
  // bolt holes in a grid, mats on the floor, ropes
  if (!low) {
    const bh = new T.InstancedMesh(
        new T.CircleGeometry(0.012, 8).rotateY(-Math.PI / 2),
        new T.MeshBasicMaterial({ color: '#5a4a36' }),
        1100,
      ),
      m = new T.Matrix4();
    let n = 0;
    for (let a = 0.2; a < 13.9; a += 0.37)
      for (let y = 0.3; y < 7.1; y += 0.245) {
        if (n >= 1100) break;
        m.setPosition(X - off(a, y) - 0.004, FY + y, z0 + a);
        bh.setMatrixAt(n++, m);
      }
    bh.count = n;
    g.add(bh);
  }
  for (let i = 0; i < 4; i++)
    w.surface('fabric')
      .rbox(i % 2 ? '#3a4a5c' : '#46586c', X - 1.5, FY, z0 + 1.75 + i * 3.5, 2.5, 0.22, 3.46, 0.06)
      .surface();
  solid(X - 1.5, z0 + 7, 2.5, 14, 0, FY + 0.22);
  Q.floor(X - 2.75, X - 0.2, z0, z0 + 14, FY + 0.22, H.h, 'mats');
  solid(X - 0.2, z0 + 7, 0.45, 14, 0.3, 7.3);
  // holds: big ones rest the arms, small and round ones cost more
  const KIND = [
      ['jug', '#8fc93a', 0.075, 0.35],
      ['edge', '#f08a2e', 0.05, 1],
      ['round', '#d8408a', 0.085, 1.35],
    ],
    holds = [];
  for (let r = 0; r < 3; r++) {
    let a = 2.6 + r * 4.2,
      y = 1.25;
    while (y < TOP) {
      holds.push({ a, y, k: r });
      if (rnd() < 0.55)
        holds.push({ a: a + (rnd() < 0.5 ? 1 : -1) * R(0.45, 0.7), y: y + R(-0.15, 0.2), k: rnd() < 0.5 ? r : (r + 1) % 3 });
      y += R(0.42, 0.62) + r * 0.05;
      a = clamp(a + R(-0.55, 0.55), 1 + r * 4.2, 4.6 + r * 4.2);
    }
  }
  for (let i = 0; i < 46; i++) holds.push({ a: R(0.5, 13.5), y: R(0.35, 6.4), k: Math.floor(R(0, 3)) });
  for (let i = holds.length; i--;)
    if (holds.some((q, j) => j < i && Math.hypot(q.a - holds[i].a, q.y - holds[i].y) < 0.2)) holds.splice(i, 1);
  KIND.forEach(([, c, r], k) => {
    const geo = new T.IcosahedronGeometry(r, low ? 2 : 4),
      p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        n = 1 + 0.16 * Math.sin(x * 40 + k) + 0.12 * Math.sin(z * 46 + y * 20),
        up = k === 0 && y > r * 0.35 ? 0.55 : 1;
      p.setXYZ(i, x * n * (k === 1 ? 0.8 : 1), y * n * up * (k === 1 ? 0.6 : 1), z * n * (k === 1 ? 1.5 : 1.2));
    }
    geo.computeVertexNormals();
    const L2 = holds.filter((h) => h.k === k),
      m = new T.InstancedMesh(geo, painted({ roughness: 0.85 }, 0.25), L2.length),
      mt = new T.Matrix4(),
      q = new T.Quaternion();
    L2.forEach((h, i) => {
      h.o = off(h.a, h.y);
      h.p = V(X - h.o - r * 0.35, FY + h.y, z0 + h.a);
      q.setFromAxisAngle(V(1, 0, 0), R(-0.5, 0.5));
      m.setMatrixAt(i, mt.compose(h.p, q, V(1, 1, 1)));
      m.setColorAt(i, new T.Color(c));
      const u = L(h.p.x, h.p.z);
      h.w = V(u[0], h.p.y, u[1]);
    });
    m.computeBoundingSphere();
    g.add(m);
  });
  for (const a of [2.6, 7, 11.4]) {
    w.tube('#c8372d', [V(X - 0.5, FY + 7.35, z0 + a), V(X - 0.62, FY + 4, z0 + a), V(X - 0.7, FY + 0.6, z0 + a)], 0.006);
    w.cyl('#3b4044', X - 0.45, FY + 7.05, z0 + a, 0.14, 0.32, 0.12, 24);
  }
  g.add(w.mesh(painted({ roughness: 0.8 }, 0.3)));
  // the bell
  const bell = new Build();
  bell
    .lathe(
      '#c9a33a',
      [
        [0.13, 0],
        [0.12, 0.03],
        [0.09, 0.1],
        [0.07, 0.15],
        [0.02, 0.17],
        [0, 0.17],
      ],
      0,
      -0.17,
      0,
    )
    .ball('#8a6d1e', 0, -0.17, 0, 0.025);
  const bells = [2.6, 7, 11.4].map((a) => {
    const m = bell.mesh(painted({ metalness: 0.6, roughness: 0.3 }, 0));
    m.position.set(X - 0.85, FY + 7.0, z0 + a + 0.35);
    m.userData.live = true;
    g.add(m);
    return { m, a, t: 0 };
  });
  // ---- up
  let S = null;
  const bar = pill(),
    ring = new T.Mesh(
      new T.RingGeometry(0.105, 0.13, 40),
      new T.MeshBasicMaterial({ color: '#c6df3a', transparent: true, opacity: 0.95, depthWrite: false, depthTest: false }),
    );
  ring.visible = false;
  ring.renderOrder = 8;
  ring.userData.live = true;
  ring.rotation.y = -Math.PI / 2;
  g.add(ring);
  const HX = pr + Math.PI / 2,
    body = V(0, 0, 0),
    hv = [V(0, 0, 0), V(0, 0, 0)],
    fv = [V(0, 0, 0), V(0, 0, 0)],
    wp = (a, y, o = 0) => {
      const p = L(X - off(a, y) - o, z0 + a);
      return V(p[0], FY + y, p[1]);
    };
  const goal = () => {
      const m = S.h.map((i) => holds[i]),
        a = (m[0].a + m[1].a) / 2,
        y = Math.max(0.12, Math.min(m[0].y, m[1].y) * 0.55 + Math.max(m[0].y, m[1].y) * 0.45 - 1.62);
      return [a, y];
    },
    can = (i, j) => {
      const h = holds[i],
        o = holds[S.h[1 - j]];
      return (
        i !== S.h[0] && i !== S.h[1] && Math.hypot(h.a - o.a, h.y - o.y) < 1.42 && Math.hypot(h.a - S.b[0], h.y - S.b[1] - 1.45) < 1.12
      );
    };
  const grab = (i) => {
    if (!S || S.fall) return;
    const h = holds[i];
    let j =
      h.a < holds[S.h[0]].a && h.a < holds[S.h[1]].a
        ? 0
        : h.a > holds[S.h[0]].a && h.a > holds[S.h[1]].a
          ? 1
          : holds[S.h[0]].y < holds[S.h[1]].y
            ? 0
            : 1;
    if (S.flip) j = j;
    if (!can(i, j)) j = 1 - j;
    if (!can(i, j)) {
      S.api.sfx('tick');
      if (!S.far) {
        S.far = 1;
        S.api.toast('Too far. Go by the ones in between.', 2);
      }
      return;
    }
    const beat = Math.abs(((S.breath / 1.5) % 1) - 0.5) * 2,
      nice = beat > 0.55;
    S.h[j] = i;
    S.mv[j] = 0;
    S.from[j].copy(hv[j]);
    S.moves++;
    S.pump = clamp(S.pump + (h.k === 0 ? 1 : h.k === 1 ? 4.5 : 6.5) * (nice ? 0.55 : 1), 0, 100);
    ctx.hands.sound('latch', h.w, 0.5, 0.8 + S.b[1] * 0.05);
    ctx.hands.vibrate?.(8);
    if (h.y > TOP - 0.55) S.top = true;
  };
  const done = (text, won) => {
    const s = S;
    S = null;
    ring.visible = false;
    bar.off();
    ctx.game = null;
    const p = L(X - 1.5, z0 + clamp(s.b[0], 0.6, 13.4)),
      P = ctx.hands.ear();
    P.x = p[0];
    P.z = p[1];
    P.y = FY + 0.22;
    P.v = 0;
    joy(s.api, 'climb', won ? { sanity: 13, energy: -7 } : { sanity: Math.min(6, s.max), energy: -3 });
    if (text) s.api.toast(text, 4);
  };
  const start = (api) => {
    const P = ctx.hands.ear(),
      dx = P.x - L(0, 0)[0],
      dz = P.z - L(0, 0)[1],
      a0 = clamp(Math.sin(pr) * dx + Math.cos(pr) * dz - z0, 1.2, 12.8);
    if (ctx.hands.held) ctx.hands.putDown();
    const L2 = holds
        .map((h, i) => [i, Math.abs(h.a - a0) + Math.abs(h.y - 1.4) * 0.8])
        .sort((x, y) => x[1] - y[1])
        .map((q) => q[0]),
      i0 = L2[0],
      i1 = L2.find((i) => i !== i0 && Math.hypot(holds[i].a - holds[i0].a, holds[i].y - holds[i0].y) < 1.1) ?? L2[1],
      two = holds[i0].a < holds[i1].a ? [i0, i1] : [i1, i0];
    S = {
      api,
      h: two,
      mv: [0, 0],
      from: [V(P.x, 1.2, P.z), V(P.x, 1.2, P.z)],
      b: [a0, 0.12],
      pump: 0,
      moves: 0,
      t: 0,
      breath: 0,
      max: 0,
      sel: null,
    };
    hv[0].copy(S.from[0]);
    hv[1].copy(S.from[1]);
    if (!api.flag('climbHow')) {
      api.flag('climbHow', 1);
      api.toast(
        ui.touch
          ? 'Tap the next hold. Green ones rest your arms. Ring the bell.'
          : 'Click the next hold, or W A S D and Space. Green ones rest your arms. Ring the bell.',
        6,
      );
    }
    ctx.game = {
      still: true,
      float: true,
      pose: 'stand',
      act: 'Let go',
      press: () => (S.fall = S.fall ?? 0.001),
      jump: () => S.sel !== null && grab(S.sel),
      figure(l) {
        const G = l.g,
          p = wp(S.b[0], S.b[1] + 1.1, 0.5),
          sw = Math.sin(S.t * 1.3) * 0.03 + (S.pump > 75 ? Math.sin(S.t * 30) * 0.006 : 0);
        G.rotation.y = HX;
        G.position.set(p.x + Math.cos(HX) * sw, FY + S.b[1] + (S.fall ? 0 : 0), p.z - Math.sin(HX) * sw);
        if (S.fall) {
          for (const j of [0, 1]) reach(G, ARM[j], V(p.x + Math.sin(HX) * 0.3, FY + S.b[1] + 1.75, p.z + Math.cos(HX) * 0.3), 1);
          return;
        }
        const right = V(-Math.cos(HX), 0, Math.sin(HX));
        for (const j of [0, 1]) {
          const J = 1 - j;
          reach(G, ARM[J], hv[j], 1, V(right.x * (J ? -0.6 : 0.6), -1, right.z * (J ? -0.6 : 0.6)));
        }
        for (const j of [0, 1])
          reach(
            G,
            LEG[1 - j],
            fv[j],
            1,
            V(Math.sin(HX) * 0.4 + right.x * (j ? 0.9 : -0.9), 0.5, Math.cos(HX) * 0.4 + right.z * (j ? 0.9 : -0.9)),
          );
      },
      view(cam) {
        const port = innerHeight > innerWidth,
          p = L(X - (port ? 4.7 : 4.6), z0 + clamp(S.b[0] + 0.7, 1, 13.6)),
          t = wp(S.b[0], S.b[1] + 1.75);
        cam.position.lerp(V(p[0], FY + Math.max(1.3, S.b[1] + 1.1), p[1]), 1);
        cam.lookAt(t.x, FY + S.b[1] + 1.75, t.z);
      },
    };
  };
  {
    const p = L(X - 2.1, z0 + 7);
    for (const a of [2.6, 7, 11.4]) {
      const q = L(X - 1.6, z0 + a);
      spot({ id: 'climb' + Math.round(a), at: [q[0], FY + 0.22, q[1]], r: 2.1, text: 'Climb the wall', act: async (api) => start(api) });
    }
    void p;
  }
  hub(ctx).claim((e) => {
    if (!S) return null;
    return {
      up(_t, _e, q) {
        let b = null,
          bd = 64;
        const px = hub(ctx).px;
        holds.forEach((h, i) => {
          if (Math.abs(h.y - S.b[1] - 1.4) > 1.9 || Math.abs(h.a - S.b[0]) > 1.9) return;
          const s = px(h.w),
            d = Math.hypot(s[0] - q.x, s[1] - q.y);
          if (d < bd) {
            bd = d;
            b = i;
          }
        });
        if (b !== null) grab(b);
      },
    };
  }, true);
  addEventListener('keydown', (e) => {
    if (!S || S.fall) return;
    const d = {
      KeyW: [0, 1],
      ArrowUp: [0, 1],
      KeyS: [0, -1],
      ArrowDown: [0, -1],
      KeyA: [-1, 0.25],
      ArrowLeft: [-1, 0.25],
      KeyD: [1, 0.25],
      ArrowRight: [1, 0.25],
    }[e.code];
    if (!d) return;
    const o = [S.b[0], S.b[1] + 1.55];
    let b = null,
      bs = 1e9;
    holds.forEach((h, i) => {
      if (!can(i, 0) && !can(i, 1)) return;
      const x = h.a - o[0],
        y = h.y - o[1],
        l = Math.hypot(x, y) || 1,
        c = (x * d[0] + y * d[1]) / l;
      if (c < 0.35) return;
      const s = Math.abs(l - 0.6) + (1 - c);
      if (s < bs) {
        bs = s;
        b = i;
      }
    });
    S.sel = b;
  });
  ctx.update((dt, t, P) => {
    for (const b of bells)
      if (b.t > 0) {
        b.t -= dt;
        b.m.rotation.x = Math.sin(b.t * 14) * 0.5 * b.t;
      }
    if (!S) return;
    S.t += dt;
    S.breath += dt;
    if (S.fall) {
      S.fall += dt;
      S.b[1] -= Math.min(2.6, S.fall * 4) * dt;
      if (S.b[1] <= 0.24)
        return void done(
          S.pump >= 100
            ? pick(['Arms gone. The rope lets you down like a parcel.', 'Fingers open by themselves. Everybody looks away kindly.'])
            : 'Down again. Chalk on your trousers.',
          false,
        );
    } else {
      const [a, y] = goal(),
        k = ease(5, dt);
      S.b[0] += (a - S.b[0]) * k;
      S.b[1] += (y - S.b[1]) * k;
      S.max = Math.max(S.max, S.b[1]);
      for (const j of [0, 1]) {
        S.mv[j] = Math.min(1, S.mv[j] + dt / 0.26);
        const u = S.mv[j],
          e = u * u * (3 - 2 * u);
        hv[j].lerpVectors(S.from[j], holds[S.h[j]].w, e);
        hv[j].x -= Math.sin(HX) * 0.14 * Math.sin(u * Math.PI);
        hv[j].z -= Math.cos(HX) * 0.14 * Math.sin(u * Math.PI);
      } // feet look for something below by themselves
      for (const j of [0, 1]) {
        const wa = S.b[0] + (j ? 0.2 : -0.2),
          wy = S.b[1] + 0.32 + (j ? 0.18 : 0) * Math.sin(S.b[1] * 3);
        let b = null,
          bd = 0.42;
        for (const h of holds) {
          const q = Math.hypot(h.a - wa, h.y - wy);
          if (q < bd) {
            bd = q;
            b = h;
          }
        }
        const q = b ? b.w : wp(wa, Math.max(0.1, wy), 0.02);
        fv[j].lerp(q, ease(9, dt));
        if (fv[j].distanceTo(q) > 2) fv[j].copy(q);
      }
      const rest = (holds[S.h[0]].k === 0 ? 1 : 0) + (holds[S.h[1]].k === 0 ? 1 : 0);
      S.pump = clamp(S.pump + (rest === 2 ? -9 : rest === 1 ? 0.6 : 3.4) * dt, 0, 100);
      if (S.pump >= 100) {
        S.fall = 0.001;
        S.api.sfx('bad');
      }
      if (S.top && Math.min(...S.mv) >= 1 && !S.won) {
        S.won = true;
        const b = bells.reduce((m, q) => (Math.abs(q.a - S.b[0]) < Math.abs(m.a - S.b[0]) ? q : m));
        b.t = 1.6;
        S.api.sfx('perfect');
        setTimeout(() => S?.api.sfx('perfect'), 180);
        const sec = S.t,
          bt = S.api.flag('climbBest');
        if (!bt || sec < bt) S.api.flag('climbBest', +sec.toFixed(1));
        S.api.toast(`Ding. ${sec.toFixed(1)} s, ${S.moves} moves.${bt && sec < bt ? ' Your best.' : bt ? ` Best: ${bt} s.` : ''}`, 4);
        setTimeout(() => {
          if (S) {
            S.fall = 0.001;
            S.pump = 0;
            S.back = true;
          }
        }, 1500);
      }
    }
    if (S.back && S.b[1] < 0.3) {
      done('Seven metres. From up there the court looks like a site plan.', true);
      return;
    }
    const c = wp(S.b[0], S.b[1] + 1, 0.55);
    P.x = c.x;
    P.z = c.z;
    P.y = FY + S.b[1];
    P.h = HX;
    P.v = 0;
    ring.visible = S.sel !== null && !S.fall;
    if (ring.visible) {
      const h = holds[S.sel];
      ring.position.set(h.p.x - 0.09, h.p.y, h.p.z);
    }
    bar.set(`${Math.max(0, S.b[1]).toFixed(1)} m up. Arms ${Math.round(100 - S.pump)}%${S.pump > 70 ? '. Find a green one' : ''}`, 'hand');
  });
  {
    const p = L(X - 3.6, z0 + 9.4);
    person({
      at: [p[0], FY, p[1]],
      h: HX,
      look: { like: 29, sex: 'f', top: 'tee', topC: '#6a7fb0', bottom: 'cargo', bag: null, hair: 'short', hands: 'back' },
      name: 'Devi, belay',
      hours: [9, 22.6],
      lines: [
        'Legs! You have legs also!',
        'Straight arms. You hang, you do not hold. Like a cantilever, right?',
        'Rope is fine. I have tested it with bigger egos.',
      ],
    });
  }
  void rand;
}

/** A rowing machine: pull (drag towards you), let it run back, keep the rhythm. */
export function rowing(ctx, Q) {
  const { T, g, L, pr, solid, x, z, d, second } = Q,
    FY = 0.05;
  d.rbox('#3a3e42', x, FY + 0.28, z, 0.09, 0.07, 2.3, 0.03)
    .rbox('#2b2e32', x, FY, z + 1.05, 0.52, 0.05, 0.1, 0.02)
    .rbox('#2b2e32', x, FY, z - 0.95, 0.6, 0.05, 0.16, 0.02)
    .box('#3a3e42', x, FY + 0.03, z + 1.05, 0.05, 0.27, 0.05)
    .cyl('#1d1f22', x, FY + 0.02, z - 0.95, 0.08, 0.3, 0.08, 20);
  d.add(new T.CylinderGeometry(0.27, 0.27, 0.16, 40).rotateZ(Math.PI / 2), '#1d1f22', x, FY + 0.36, z - 1.05).add(
    new T.CylinderGeometry(0.2, 0.2, 0.17, 40).rotateZ(Math.PI / 2),
    '#c6df3a',
    x,
    FY + 0.36,
    z - 1.05,
  );
  for (const s of [-0.16, 0.16]) d.rbox('#26282b', x + s, FY + 0.24, z - 0.6, 0.12, 0.3, 0.05, 0.02, 0, 0.7);
  d.bar('#3a3e42', V(x, FY + 0.5, z - 1.0), V(x, FY + 1.02, z - 0.92), 0.02, 12);
  d.rbox('#26282b', x, FY + 1.0, z - 0.9, 0.2, 0.15, 0.03, 0.012, 0, -0.3);
  solid(x, z, 0.6, 2.4, 0, 0.42);
  const sb = new Build();
  sb.rbox('#2b2e32', 0, 0, 0, 0.34, 0.07, 0.26, 0.03);
  const seat = sb.mesh(painted({ roughness: 0.6 }, 0)),
    hb = new Build();
  hb.bar('#26282b', V(-0.24, 0, 0), V(0.24, 0, 0), 0.014, 14);
  const bar2 = hb.mesh(painted({}, 0)),
    chain = new T.Mesh(
      new T.CylinderGeometry(0.004, 0.004, 1, 6).rotateX(Math.PI / 2),
      new T.MeshStandardMaterial({ color: '#9aa0a3', metalness: 0.7, roughness: 0.4 }),
    );
  for (const m of [seat, bar2, chain]) {
    m.userData.live = true;
    g.add(m);
  }
  let k = 0,
    S = null;
  const show = () => {
    const sz = z - 0.28 + k * 0.62,
      bz = z - 0.72 + k * 1.05;
    seat.position.set(x, FY + 0.35, sz);
    bar2.position.set(x, FY + 0.6 + k * 0.16, bz);
    const a = z - 0.93;
    chain.position.set(x, FY + 0.58 + k * 0.08, (a + bz) / 2);
    chain.scale.z = bz - a;
  };
  show();
  const pillB = pill();
  if (second) return;
  const stop = () => {
    const s = S;
    S = null;
    ctx.game = null;
    pillB.off();
    const p = L(x + 0.75, z + 0.4),
      P = ctx.hands.ear();
    P.x = p[0];
    P.z = p[1];
    P.y = FY;
    if (s.m > 60) {
      joy(s.api, 'row', { sanity: Math.min(9, s.m / 50), energy: -Math.min(9, s.m / 45) });
      s.api.toast(
        s.m >= 500
          ? `500 m in ${Math.floor(s.t / 60)}:${String(Math.floor(s.t % 60)).padStart(2, '0')}. The fan keeps turning. You do not.`
          : `${Math.round(s.m)} m, going nowhere, quite fast.`,
        4,
      );
    }
  };
  const p0 = L(x + 0.6, z);
  ctx.seat &&
    ctx.spot({
      id: 'row',
      at: [p0[0], FY, p0[1]],
      r: 1.4,
      text: 'Row 500 metres',
      act: async (api) => {
        if (api.S.energy < 10) {
          api.toast('Your arms vote against it. Eat first.');
          return;
        }
        S = { api, t: 0, m: 0, v: 0, n: 0, pull: false, want: 0, last: 0, beat: 0 };
        if (!api.flag('rowHow')) {
          api.flag('rowHow', 1);
          api.toast(
            ui.touch
              ? 'Pull your thumb down hard, let it go back slowly. Long strokes win.'
              : 'Drag down hard, go back slowly. Or hold and release Space.',
            6,
          );
        }
        const WX = L(x, z);
        ctx.game = {
          still: true,
          float: true,
          pose: 'stand',
          act: 'Stop rowing',
          press: stop,
          jump: () => {
            S.auto = 0.55;
          },
          figure(l) {
            const G = l.g;
            G.rotation.y = pr + Math.PI;
            const sz = z - 0.28 + k * 0.62,
              w = L(x, sz),
              F = V(Math.sin(pr + Math.PI), 0, Math.cos(pr + Math.PI)),
              rt = V(-Math.cos(pr + Math.PI), 0, Math.sin(pr + Math.PI));
            G.position.set(w[0], FY + 0.42 - 0.8, w[1]);
            const lean = -0.32 + k * 0.62;
            const b = G.getObjectByName('spine');
            if (b) {
              b.rotation.x = -lean;
              b.updateMatrixWorld(true);
            }
            const hp = L(x, z - 0.72 + k * 1.05),
              fp = L(x, z - 0.64);
            for (const j of [0, 1]) {
              const s = j ? -1 : 1;
              reach(
                G,
                LEG[j],
                V(fp[0] + rt.x * 0.14 * s, FY + 0.38, fp[1] + rt.z * 0.14 * s),
                1,
                V(F.x * 0.3 + rt.x * 0.25 * s, 1, F.z * 0.3 + rt.z * 0.25 * s),
              );
              reach(G, ARM[j], V(hp[0] + rt.x * 0.17 * s, FY + 0.6 + k * 0.16, hp[1] + rt.z * 0.17 * s), 1, V(rt.x * s, -0.7, rt.z * s));
            }
          },
          view(cam) {
            const port = innerHeight > innerWidth,
              c = L(x - (port ? 2.7 : 2.6), z + (port ? 0.9 : 0.6));
            cam.position.set(c[0], 1.45, c[1]);
            cam.lookAt(WX[0], port ? 0.55 : 0.75, WX[1]);
          },
        };
      },
    });
  hub(ctx).claim(
    () =>
      S
        ? {
            move(_dx, _dy, _e, q) {
              S.want = clamp((q.y - q.y0) / (Math.min(innerHeight, 700) * 0.28), 0, 1);
            },
            up() {
              S && (S.want = 0);
            },
            cancel() {
              S && (S.want = 0);
            },
          }
        : null,
    true,
  );
  ctx.update((dt, _t, P) => {
    if (!S) {
      if (k > 0.001) {
        k += (0 - k) * ease(3, dt);
        show();
      }
      return;
    }
    S.t += dt;
    if (S.auto > 0) {
      S.auto -= dt;
      S.want = S.auto > 0 ? 1 : 0;
    }
    const k0 = k;
    k += clamp(S.want - k, -1.5 * dt, 3.4 * dt);
    const v = (k - k0) / Math.max(dt, 1e-3);
    if (v > 0.2) {
      S.v += v * dt * 2.3 * (1 + k * 0.4);
      if (!S.pull) {
        S.pull = true;
        S.k0 = k0;
        ctx.hands.sound('whoosh', null, 0.4, 0.7);
      }
    } else if (v < -0.1 && S.pull) {
      S.pull = false;
      const len = k0 - S.k0,
        gap = S.t - S.last;
      S.last = S.t;
      S.n++;
      S.nice = len > 0.75 && gap > 1.5 && gap < 3.4;
      if (S.nice) S.v += 0.35;
      ctx.hands.sound('roll', null, 0.3);
      S.api.S.energy = Math.max(0, S.api.S.energy - 0.1);
    }
    S.v = Math.max(0, S.v - S.v * S.v * 0.045 * dt - 0.12 * dt);
    S.m += S.v * dt;
    show();
    const w = L(x, z);
    P.x = w[0];
    P.z = w[1];
    P.y = FY;
    P.h = pr + Math.PI;
    P.v = 0;
    const split = S.v > 0.8 ? 500 / S.v : 0;
    pillB.set(
      `${Math.min(500, Math.round(S.m))} m. ${split ? `${Math.floor(split / 60)}:${String(Math.floor(split % 60)).padStart(2, '0')} per 500 m` : 'Pull'}${S.nice ? '. Good rhythm' : ''}`,
      'hand',
    );
    if (S.m >= 500) stop();
  });
}

/** Hang from a bar and pull: tap when the body hangs still, too fast and the arms give up. b = { at: [x, y, z] middle of the bar, h: which way one looks }. */
export function pullups(ctx, { at, h, floor = 0 }) {
  const { spot } = tame(ctx),
    bar = pill();
  let S = null;
  const s = Math.sin(h),
    c = Math.cos(h);
  const stop = () => {
      const q = S;
      S = null;
      ctx.game = null;
      bar.off();
      const P = ctx.hands.ear();
      P.y = floor;
      const best = q.api.flag('pullups') ?? 0;
      if (q.n) {
        joy(q.api, 'pullups', { sanity: 3 + Math.min(5, q.n / 2), energy: -q.n * 0.35 });
        if (q.n > best) q.api.flag('pullups', q.n);
        q.api.toast(
          q.n > best && best
            ? `${q.n}. Your best.`
            : q.n < 3
              ? `${q.n}. The bar is not impressed.`
              : `${q.n} pull-ups. Something clicks between your shoulders. It has been there since Term 3.`,
          3.6,
        );
      }
    },
    tug = () => {
      if (!S || S.v > 0.4) return;
      const good = S.y < 0.12 && Math.abs(S.sw) < 0.2;
      S.v = good ? 2.5 - S.tired * 0.007 : 1.4 - S.tired * 0.01;
      S.tired += good ? 5 : 9;
      ctx.hands.sound('cloth', null, 0.5);
      S.up = false;
    };
  spot({
    id: 'pullups',
    at: [at[0], floor, at[2]],
    r: 1.7,
    text: 'Hang from the high bar',
    act: async (api) => {
      if (ctx.hands.held) ctx.hands.putDown();
      S = { api, n: 0, y: 0, v: 0, tired: 0, sw: 0.5, t: 0 };
      if (!api.flag('pullHow')) {
        api.flag('pullHow', 1);
        api.toast(
          ui.touch ? 'Tap to pull up. Wait until you hang still again.' : 'Click or Space to pull up. Wait until you hang still again.',
          5,
        );
      }
      ctx.game = {
        still: true,
        float: true,
        pose: 'stand',
        act: 'Let go',
        press: stop,
        jump: tug,
        figure(l) {
          const G = l.g;
          G.rotation.y = h;
          const sw = Math.sin(S.t * 2.4) * S.sw * 0.12,
            y = at[1] - 2.02 + S.y;
          G.position.set(at[0] - s * 0.1 + s * sw, y, at[2] - c * 0.1 + c * sw);
          for (const j of [0, 1]) {
            const o = j ? 0.26 : -0.26;
            reach(G, ARM[j], V(at[0] + c * o, at[1], at[2] - s * o), 1, V(c * o * 2, -1, -s * o * 2));
            reach(G, LEG[j], V(G.position.x + c * o * 0.35 - s * 0.22, y + 0.16, G.position.z - s * o * 0.35 - c * 0.22), 1, V(s, 0.1, c));
          }
        },
        view(cam) {
          const port = innerHeight > innerWidth,
            D = port ? 3.6 : 3.4;
          cam.position.set(at[0] + s * D * 0.75 + c * D * 0.6, at[1] - 0.5, at[2] + c * D * 0.75 - s * D * 0.6);
          cam.lookAt(at[0], at[1] - 0.75, at[2]);
        },
      };
    },
  });
  hub(ctx).claim(() => (S ? { up: () => tug() } : null), true);
  ctx.update((dt, _t, P) => {
    if (!S) return;
    S.t += dt;
    S.sw *= 1 - dt * 0.9;
    S.v -= 4.6 * dt;
    S.y += S.v * dt;
    if (S.y > 0.5) {
      S.y = 0.5;
      S.v = Math.min(S.v, 0);
    }
    if (S.y > 0.42) {
      if (!S.up) {
        S.up = true;
        S.n++;
        S.api.sfx('ok');
      }
    }
    if (S.y < 0) {
      if (S.v < -1.6) S.sw = Math.min(1, S.sw + 0.25);
      S.y = 0;
      S.v = 0;
    }
    S.tired = Math.max(0, S.tired - dt * 1.1);
    P.x = at[0] - s * 0.1;
    P.z = at[2] - c * 0.1;
    P.y = Math.max(floor, at[1] - 2.02);
    P.h = h;
    P.v = 0;
    bar.set(`${S.n} ${S.n === 1 ? 'pull-up' : 'pull-ups'}. ${S.sw > 0.3 ? 'You swing' : S.tired > 45 ? 'Arms shake' : 'Steady'}`, 'hand');
    if (S.tired > 80) {
      S.api.sfx('bad');
      stop();
    }
  });
}
