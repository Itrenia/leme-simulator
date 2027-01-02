// Badminton against somebody who has played since primary school. The feet run by themselves; when and where one hits is up to the hand.
import { Build, painted, V, clamp } from '../../engine/kit.js';
import { hub, pill, act, say, reach, ARM, inHand, joy, pick, rand, wrap, tame, ease, me as who, ui } from './sports_kit.js';
const G8 = 0.04,
  HC = 2.15;
export function badminton(ctx, Q) {
  const { T, g, d, L, pr, FY, H } = Q,
    { spot, person } = tame(ctx),
    [cx, cz] = H.bad[0],
    low = ctx.low;
  // nets on posts
  for (const [bx, bz] of H.bad) {
    for (const s of [-1, 1]) {
      d.cyl('#2b2f33', bx + s * 3.05, FY, bz, 0.03, 1.55, 0.03, 16).rbox('#2b2f33', bx + s * 3.05, FY, bz, 0.4, 0.09, 0.55, 0.03);
      Q.solid(bx + s * 3.05, bz, 0.12, 0.2, 0, 1.5);
    }
    d.box('#f4f2ec', bx, 1.5, bz, 6.1, 0.055, 0.02);
    const n = new Build(),
      k = low ? 40 : 110;
    for (let i = 0; i <= k; i++) n.bar('#4c3a2c', V(bx - 3.05 + (i / k) * 6.1, 0.8, bz), V(bx - 3.05 + (i / k) * 6.1, 1.5, bz), 0.0025, 3);
    for (let i = 0; i <= (low ? 7 : 14); i++)
      n.bar('#4c3a2c', V(bx - 3.05, 0.8 + (i * 0.7) / (low ? 7 : 14), bz), V(bx + 3.05, 0.8 + (i * 0.7) / (low ? 7 : 14), bz), 0.0025, 3);
    g.add(n.mesh(painted({}, 0), false));
    Q.solid(bx, bz, 6.1, 0.06, 0.5, 1.5);
  }
  const racket = (c) => {
    const b = new Build();
    b.cyl('#26292c', 0, -0.17, 0, 0.014, 0.17, 0.015, 16).cyl(c, 0, -0.42, 0, 0.0045, 0.26, 0.0045, 10);
    b.add(new T.TorusGeometry(0.115, 0.0055, 8, 40).scale(0.86, 1.12, 1), c, 0, -0.545, 0);
    for (let i = -4; i <= 4; i++) {
      const h = Math.sqrt(1 - (i / 5) ** 2) * 0.125;
      b.bar('#e8e6dc', V(i * 0.021, -0.545 - h, 0), V(i * 0.021, -0.545 + h, 0), 0.0009, 3);
    }
    for (let i = -5; i <= 5; i++) {
      const h = Math.sqrt(1 - (i / 6) ** 2) * 0.097;
      b.bar('#e8e6dc', V(-h, -0.545 + i * 0.022, 0), V(h, -0.545 + i * 0.022, 0), 0.0009, 3);
    }
    const m = b.mesh(painted({ roughness: 0.35 }, 0));
    m.position.set(0, -0.07, 0.02);
    m.userData.live = true;
    return m;
  };
  const mine = racket('#c6df3a'),
    hers = racket('#d8604c'),
    sh = new T.Group(),
    sb = new Build();
  sb.ball('#f3efe4', 0, 0, 0, 0.0135);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    sb.bar(
      '#faf8f1',
      V(Math.cos(a) * 0.012, 0.01, Math.sin(a) * 0.012),
      V(Math.cos(a) * 0.033, 0.075, Math.sin(a) * 0.033),
      0.0045,
      4,
      0.0075,
    );
  }
  const shM = sb.mesh(painted({ roughness: 0.8 }, 0));
  shM.scale.setScalar(low ? 2 : 1.55);
  sh.add(shM);
  sh.visible = false;
  sh.userData.live = true;
  g.add(sh);
  const mark = new T.Mesh(
      new T.RingGeometry(0.2, 0.26, 40).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: '#c6df3a', transparent: true, opacity: 0.8, depthWrite: false }),
    ),
    cue = new T.Mesh(
      new T.RingGeometry(0.93, 1, 48),
      new T.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: 0.9, depthWrite: false, depthTest: false }),
    ),
    core = new T.Mesh(
      new T.RingGeometry(0.9, 1, 40),
      new T.MeshBasicMaterial({ color: '#c6df3a', transparent: true, opacity: 0.9, depthWrite: false, depthTest: false }),
    );
  for (const m of [mark, cue, core]) {
    m.visible = false;
    m.userData.live = true;
    m.renderOrder = 7;
    g.add(m);
  }
  // the court: s to the right for the player, d away from her: her half d < 0, the other d > 0. The player stands on the lobby side (z larger)
  const C = (s, e, y = 0) => [cx - s * -1, FY + y, cz - e],
    W = (s, e) => L(cx + s, cz - e),
    my = { s: 0, e: -3.6 },
    op = { s: 0, e: 3.6 };
  let S = null;
  const bar = pill();
  const o0 = W(0, 3.6),
    her = person({
      at: [o0[0], FY, o0[1]],
      h: pr,
      look: {
        like: 63,
        sex: 'f',
        hair: 'pony',
        top: 'tee',
        topC: '#e9e5db',
        bottom: 'shorts',
        shoe: 'sneaker',
        bag: null,
        hands: 'hang',
        glasses: null,
      },
      name: 'Siew Ling, ESD',
      hours: [9, 22.6],
      lines: [
        'Need one more. Always need one more.',
        'I go easy the first three. After that it is personal.',
        'Your wrist is very good. Penknife, right?',
      ],
    });
  her.steer = (f, dt) => {
    if (!S) {
      const p = W(0, 3.6),
        x = p[0] - f.x,
        z = p[1] - f.z,
        q = Math.hypot(x, z);
      if (q > 0.15) {
        f.x += (x / q) * dt * 1.4;
        f.z += (z / q) * dt * 1.4;
        return 1.4;
      }
      f.h += wrap(pr - f.h) * dt * 4;
      return 0;
    }
    const p = W(op.s, op.e),
      v = Math.hypot(p[0] - f.x, p[1] - f.z) / Math.max(dt, 1e-3);
    f.x = p[0];
    f.z = p[1];
    f.h += wrap(pr + 0 - f.h) * Math.min(1, dt * 8);
    return v > 0.4 ? Math.min(v, 4.4) : 0;
  };
  // ---- the way of a shuttle: fast at first, then it falls steeply
  const at = (q, u) => {
    const k = 1 - (1 - Math.min(1, u)) ** 1.6;
    return [q.a[0] + (q.b[0] - q.a[0]) * k, q.a[1] + (q.b[1] - q.a[1]) * k, Math.max(0.03, q.a[2] * (1 - u) + 4 * q.H * u * (1 - u))];
  };
  const make = (a, b, T1, Hh, by) => {
      const q = { a, b, T: T1, H: Hh, by, t: 0 };
      let u = 0.35,
        best = 0.35;
      for (; u < 1; u += 0.004) {
        const y = at(q, u)[2];
        if (y <= HC) {
          best = u;
          break;
        }
        best = u;
      }
      q.uc = best;
      q.c = at(q, best);
      q.done = false;
      return q;
    },
    ny = (q) => {
      for (let u = 0; u < 1; u += 0.02) {
        const p = at(q, u),
          r = at(q, u + 0.02);
        if (p[1] < 0 !== r[1] < 0) return p[2];
      }
      return 9;
    };
  const point = (you, text) => {
    const A = S.api;
    S[you ? 'you' : 'her']++;
    S.cur = null;
    S.wait = 1.5;
    S.serve = you;
    A.sfx(you ? 'good' : 'drop');
    if (S.rally > (A.flag('rally') ?? 0)) {
      A.flag('rally', S.rally);
      if (S.rally > 7) text += ` ${S.rally} shots, your longest.`;
    }
    if (text) A.toast(text, 2);
    const f = her.body;
    if (f?.p && Math.random() < 0.6)
      say(
        ctx,
        f,
        you ? pick(['Wah.', 'Okay, okay.', 'That was in? Fine, in.']) : pick(['Sorry! Not sorry.', 'One more!', 'Watch the shoulder.']),
        you ? 'angry' : 'laugh',
        1.2,
      );
    S.best = Math.max(S.best, S.rally);
    S.rally = 0;
    if (S.you >= 7 || S.her >= 7) setTimeout(() => S && over(), 1300);
  };
  const over = () => {
    const A = S.api,
      w = S.you > S.her;
    joy(A, 'badminton', { sanity: w ? 11 : 8, energy: -7 });
    A.pass(12, false);
    A.sfx(w ? 'perfect' : 'ok');
    A.toast(w ? `${S.you} to ${S.her}. You win. Your shirt lost.` : `${S.you} to ${S.her}. She says same time tomorrow.`, 4.5);
    if (w) A.flag('badwins', (A.flag('badwins') ?? 0) + 1);
    stop();
  };
  const stop = () => {
    if (!S) return;
    S = null;
    ctx.game = null;
    bar.off();
    mine.removeFromParent();
    for (const m of [sh, mark, cue, core]) m.visible = false;
  };
  const opp = () => {
    // she answers
    const q = S.cur,
      fast = q.T * q.uc,
      need = Math.hypot(q.c[0] - op.s, q.c[1] - op.e - 0.2) / Math.max(0.12, fast - 0.12),
      p = clamp(1.12 - Math.max(0, need - 2.6) * 0.24 - (q.smash ? 0.2 * q.q : 0) - S.rally * 0.006, 0.05, 0.985);
    S.opOk = Math.random() < p;
    S.opV = S.opOk ? Math.max(3, need * 1.08) : Math.min(need * 0.75, 5);
  };
  const swing = (fx = 0, fy = 0) => {
    // the player's stroke
    if (!S || S.arm > 0) return;
    S.arm = 0.34;
    ctx.hands.sound('whoosh', null, 0.35, 1.3);
    S.t2 = 0;
    const q = S.cur;
    if (!q) {
      if (S.serve && S.wait <= 0) serve(true, fx);
      return;
    }
    if (q.by === 'you' || q.done) return;
    const dtm = (q.t / q.T - q.uc) * q.T,
      reachD = Math.hypot(q.c[0] - my.s, q.c[1] - my.e);
    if (dtm < -0.3 || reachD > 1.35) return;
    const now = at(q, clamp(q.t / q.T, 0, 1));
    if (now[2] < 0.3) return;
    const err = Math.abs(dtm),
      qq = clamp(1.12 - err / 0.24, 0.05, 1),
      high = now[2] > 1.75;
    q.done = true;
    S.rally++;
    const amp = clamp(Math.hypot(fx, fy) / 900, 0, 1),
      ts = clamp(fx / 420, -1, 1) * 2.4 || rand(-0.9, 0.9),
      slop = (1 - qq) * 1.5;
    let b,
      T1,
      h,
      smash = false;
    if (fy > 260 && high) {
      smash = true;
      b = [ts, rand(3.2, 4.8), 0];
      T1 = 0.72 - amp * 0.14;
      h = 0.06;
    } else if (fy > 260) {
      b = [ts * 0.8, rand(1.1, 1.9), 0];
      T1 = 1;
      h = 0.85;
    } else if (fy < -260) {
      b = [ts, rand(5.3, 6.1), 0];
      T1 = 1.5;
      h = 3.4;
    } else {
      b = [ts, rand(3.6, 5), 0];
      T1 = 1.12;
      h = high ? 0.9 : 1.6;
    }
    b[0] += rand(-slop, slop);
    b[1] += rand(-slop, slop) * 0.9;
    const n = make([now[0], now[1], now[2]], b, T1, h, 'you');
    n.q = qq;
    n.smash = smash;
    n.t = 0;
    S.cur = n;
    S.last = qq;
    const perfect = err < 0.07;
    ctx.hands.sound(smash ? 'spark' : 'latch', null, smash ? 0.9 : 0.55, smash ? 0.7 : 1.5);
    ctx.hands.sound('kick', null, smash ? 0.8 : 0.35, 1.7);
    if (perfect) S.flash = 0.3;
    if (ny(n) < 1.52) {
      n.net = true;
    }
    opp();
  };
  const serve = (you, fx = 0) => {
    S.wait = 0;
    S.rally = you ? 1 : 0;
    if (you) {
      my.s = 0.3;
      const n = make([my.s + 0.2, my.e + 0.4, 1.1], [clamp(fx / 420, -1, 1) * 2 || rand(-1.2, 1.2), 5.4, 0], 1.6, 3.6, 'you');
      n.q = 0.6;
      S.cur = n;
      ctx.hands.sound('latch', null, 0.5, 1.4);
      opp();
    } else hit(true);
  };
  const hit = (first) => {
    const lv = S.rally,
      away = my.s > 0 ? -1 : 1,
      hard = clamp(0.25 + lv * 0.045 + S.you * 0.05, 0, 0.85),
      smash = !first && S.cur && S.cur.c[2] >= HC - 0.05 && Math.random() < hard * 0.45,
      a = first ? [op.s, op.e - 0.4, 1.1] : [S.cur.c[0], S.cur.c[1], S.cur.c[2]],
      b = first
        ? [rand(-1, 1), -4.6, 0]
        : [
            Math.random() < hard ? away * rand(1, 2.2) : rand(-1.6, 1.6),
            smash ? -rand(2.8, 4.2) : -(Math.random() < 0.3 * hard ? rand(1.4, 2) : rand(3.4, 5.4)),
            0,
          ];
    const T1 = first ? 1.7 : smash ? 0.92 : b[1] > -2.2 ? 1.15 : rand(1.25, 1.65) - hard * 0.25;
    S.cur = make(a, b, T1, first ? 3.4 : smash ? 0.12 : b[1] > -2.2 ? 0.8 : rand(1.6, 3), 'her');
    S.cur.smash = smash;
    const f = her.body;
    if (f?.p) {
      S.herArm = 0.34;
      ctx.hands.sound('latch', [f.x, 1.6, f.z], smash ? 0.8 : 0.4, 1.45);
    }
    S.rally += first ? 0 : 1;
  };
  const start = async (api) => {
    if (!her.body?.p) {
      api.toast('Nobody to play with now. Siew Ling comes at nine.');
      return;
    }
    if (ctx.hands?.held) ctx.hands.putDown();
    S = { api, you: 0, her: 0, rally: 0, best: 0, serve: false, wait: 1.6, cur: null, arm: 0, herArm: 0, keys: new Set() };
    Object.assign(my, { s: 0, e: -3.6 });
    Object.assign(op, { s: 0, e: 3.6 });
    if (!api.flag('badHow')) {
      api.flag('badHow', 1);
      api.toast(
        ui.touch
          ? 'Tap when the ring closes. Flick to aim: down smashes, up goes deep.'
          : 'Click or Space when the ring closes. Flick to aim: down smashes, up goes deep.',
        6,
      );
    }
    ctx.game = {
      still: true,
      float: true,
      act: 'Stop playing',
      press: () => {
        joy(S.api, 'badminton', { sanity: Math.min(6, S.best / 2), energy: -3 });
        stop();
      },
      jump: () => {
        const k = S.keys,
          x = (k.has('KeyD') || k.has('ArrowRight') ? 500 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 500 : 0),
          y = (k.has('KeyS') || k.has('ArrowDown') ? 500 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 500 : 0);
        swing(x, y);
      },
      figure(l) {
        const s = Math.sin(pr + Math.PI),
          c = Math.cos(pr + Math.PI),
          w = W(my.s, my.e),
          P = { x: w[0], y: FY, z: w[1] },
          G = l.g;
        G.position.set(P.x, P.y + 0.03, P.z);
        G.rotation.y = pr + Math.PI;
        inHand(G, mine);
        const u = S ? (S.arm > 0 ? 1 - S.arm / 0.34 : -1) : -1,
          p = u < 0 ? [-0.3, 1.25, 0.36] : u < 0.3 ? [-0.24, 1.86, -0.12] : u < 0.55 ? [-0.2, 2.06, 0.26] : [-0.05, 1.3, 0.48];
        for (const q of [0]) reach(G, ARM[q], V(P.x + s * p[2] - c * p[0] * -1, P.y + p[1], P.z + c * p[2] + s * p[0] * -1), 1);
        reach(G, ARM[1], V(P.x + s * 0.34 + c * 0.24, P.y + (S?.cur?.by === 'her' ? 1.62 : 1.2), P.z + c * 0.34 - s * 0.24), 0.8);
      },
      view(cam) {
        const port = innerHeight > innerWidth,
          p = L(cx + my.s * 0.45, cz + (port ? 9.6 : 8.8)),
          t = L(cx + my.s * 0.2, cz - 1.6);
        cam.position.set(p[0], port ? 3.5 : 2.9, p[1]);
        cam.lookAt(t[0], port ? 1.7 : 1.45, t[1]);
      },
    };
  };
  {
    const p = W(0, -4.6);
    spot({
      id: 'badminton',
      at: [p[0], FY, p[1]],
      r: 3,
      text: 'Play badminton',
      when: (h) => (h >= 9 && h < 22.6 ? true : 'Nobody to play with. Come between 9 am and 10.30 pm.'),
      act: start,
    });
  }
  hub(ctx).claim(
    (e) =>
      S
        ? {
            move() {},
            up(_tap, _e, q) {
              swing(q.far < 14 ? 0 : (q.x - q.x0) * 4 + q.vx * 0.3, q.far < 14 ? 0 : (q.y - q.y0) * 4 + q.vy * 0.3);
            },
            cancel() {},
          }
        : null,
    true,
  );
  addEventListener('keydown', (e) => S?.keys.add(e.code));
  addEventListener('keyup', (e) => S?.keys.delete(e.code));
  addEventListener('blur', () => S?.keys.clear());
  ctx.update((dt, t, P) => {
    const f = her.body;
    if (f?.p) {
      inHand(f.p.g, hers);
      if (S) {
        const s = Math.sin(f.h),
          c = Math.cos(f.h);
        S.herArm = Math.max(0, S.herArm - dt);
        const u = S.herArm > 0 ? 1 - S.herArm / 0.34 : -1,
          p = u < 0 ? [0.28, 1.25, 0.34] : u < 0.5 ? [0.18, 2.0, 0.2] : [0.05, 1.3, 0.46];
        reach(f.p.g, ARM[0], V(f.x + s * p[2] - c * p[0], f.y + p[1], f.z + c * p[2] + s * p[0]), 1);
      }
    }
    if (!S) return;
    S.arm = Math.max(0, S.arm - dt);
    if (S.wait > 0) {
      S.wait -= dt;
      if (S.wait <= 0) {
        if (S.serve) S.api.toast(ui.touch ? 'Your serve. Tap.' : 'Your serve.', 1.6);
        else serve(false);
      }
    }
    const q = S.cur;
    let ts = 0,
      te = -3.6,
      os = 0,
      oe = 3.6;
    if (q) {
      q.t += dt;
      const u = q.t / q.T,
        p = at(q, clamp(u, 0, 1)),
        nx = at(q, clamp(u + 0.02, 0, 1));
      sh.visible = true;
      const c = C(p[0], p[1], p[2]);
      sh.position.set(cx + p[0], c[1], cz - p[1]);
      {
        const dx = nx[0] - p[0],
          dy = nx[2] - p[2],
          dz = -(nx[1] - p[1]),
          v = V(-dx, -dy, -dz);
        if (v.lengthSq() > 1e-8) sh.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
      }
      if (q.net && Math.abs(p[1]) < 0.12) {
        point(false, pick(['Into the net.', 'The net wins that one.']));
        return;
      }
      if (q.by === 'her') {
        ts = q.c[0] - 0.25;
        te = q.c[1] - 0.2;
        const left = (q.uc - u) * q.T;
        mark.visible = true;
        mark.position.set(cx + q.b[0], FY + 0.012, cz - q.b[1]);
        const k = clamp(left / 0.7, 0, 1);
        cue.visible = core.visible = left < 0.7 && left > -0.25;
        for (const m of [cue, core]) {
          m.position.set(cx + q.c[0], FY + q.c[2], cz - q.c[1]);
          m.quaternion.copy(g.quaternion).invert().multiply(globalThis.__leme.camera.quaternion);
        }
        core.scale.setScalar(0.16);
        cue.scale.setScalar(0.16 + k * 0.75);
        cue.material.color.set(Math.abs(left) < 0.1 ? '#c6df3a' : '#fff3d6');
        if (u >= 1) {
          const inn = Math.abs(q.b[0]) < 2.62 && q.b[1] > -6.75;
          ctx.hands.sound('foam', null, 0.6);
          point(!inn, inn ? pick(['On the floor. Yours to pick up.', 'Late.', 'Between your feet and your plans.']) : 'Out! Lucky.');
          return;
        }
      } else {
        mark.visible = cue.visible = core.visible = false;
        os = q.c[0];
        oe = q.c[1] + 0.25;
        if (S.opOk && u >= q.uc) {
          const inn = Math.abs(q.b[0]) < 2.62 && q.b[1] < 6.75;
          if (!inn && Math.random() < 0.75) {
            S.opOk = false;
          } else {
            hit(false);
            return;
          }
        }
        if (u >= 1) {
          const inn = Math.abs(q.b[0]) < 2.62 && q.b[1] < 6.75 && q.b[1] > 0;
          ctx.hands.sound('foam', null, 0.5);
          point(
            inn,
            inn
              ? q.smash
                ? pick(['Smash! It bounces, and it should not.', 'Straight down.'])
                : pick(['She looks at it. It is in.', 'Nice placing.'])
              : 'Out by a hand.',
          );
          return;
        }
      }
    } else {
      sh.visible = !!S.serve;
      if (S.serve) sh.position.set(cx + my.s + 0.2, FY + 1.2, cz - my.e - 0.35);
      mark.visible = cue.visible = core.visible = false;
    }
    const go = (o, s, e, v) => {
      const x = s - o.s,
        z = e - o.e,
        D = Math.hypot(x, z);
      if (D < 0.02) return;
      const k = Math.min(1, (v * dt) / D);
      o.s += x * k;
      o.e += z * k;
    };
    go(my, clamp(ts, -3.4, 3.4), clamp(te, -7, -0.7), q?.by === 'her' ? 4.7 : 3.1);
    go(op, clamp(os, -3.4, 3.4), clamp(oe, 0.8, 7), q?.by === 'you' ? (S.opV ?? 4) : 3);
    const w = W(my.s, my.e),
      v = Math.hypot(w[0] - P.x, w[1] - P.z) / Math.max(dt, 1e-3);
    P.x = w[0];
    P.z = w[1];
    P.y = FY;
    P.h = pr + Math.PI;
    P.v = clamp(v, 0, 4.4);
    S.flash = Math.max(0, (S.flash ?? 0) - dt);
    bar.set(`You ${S.you}, Siew Ling ${S.her}${S.rally > 3 ? `. Rally ${S.rally}` : ''}${S.flash > 0 ? '. Perfect' : ''}`, 'hand');
  });
  void act;
  void ease;
  void who;
  void G8;
}
