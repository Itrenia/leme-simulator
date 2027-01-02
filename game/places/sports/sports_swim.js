// Fifty metres with real strokes, people who really swim, and the lap clock of the running track with a ghost of the best lap.
import { V, clamp } from '../../engine/kit.js';
import { hub, pill, reach, ARM, LEG, joy, tame, pick, rand, ease, spray, say, act, ui, wrap } from './sports_kit.js';
/** One swimmer at u, v going dir (1 or -1) with the arms at phase w. */
export function crawl(T, G, p, h, w, o = {}) {
  const { deep = 0.05, roll = 0.35, kick = 1, reachK = 1 } = o,
    F = V(Math.sin(h), 0, Math.cos(h)),
    Rr = V(-F.z, 0, F.x),
    q = new T.Quaternion(),
    e = new T.Quaternion(),
    r = Math.sin(w) * roll;
  q.setFromAxisAngle(V(0, 1, 0), h)
    .multiply(e.setFromAxisAngle(V(1, 0, 0), Math.PI / 2 - 0.05))
    .multiply(e.setFromAxisAngle(V(0, 1, 0), r));
  G.quaternion.copy(q);
  G.position.set(p.x - F.x * 0.92, p.y - deep, p.z - F.z * 0.92);
  G.updateMatrixWorld(true);
  for (const j of [0, 1]) {
    const a = w + (j ? Math.PI : 0),
      s = j ? -1 : 1,
      c = Math.cos(a),
      n = Math.sin(a),
      y = n > 0 ? n * 0.42 : n * 0.5;
    reach(
      G,
      ARM[j],
      V(
        p.x + F.x * (0.46 + c * 0.62 * reachK) + Rr.x * s * (0.2 + Math.max(0, n) * 0.18),
        p.y - deep + y,
        p.z + F.z * (0.46 + c * 0.62 * reachK) + Rr.z * s * (0.2 + Math.max(0, n) * 0.18),
      ),
      1,
      V(Rr.x * s, n > 0 ? 1.2 : -0.3, Rr.z * s),
    );
    const k = Math.sin(w * 3 + j * Math.PI) * 0.13 * kick;
    reach(G, LEG[j], V(p.x - F.x * 0.88 + Rr.x * s * 0.09, p.y - deep + 0.02 + k, p.z - F.z * 0.88 + Rr.z * s * 0.09), 1, V(0, -1, 0));
  }
}
export function swimming(ctx, { T, pw, pr, W0, W1, WU, DY, dip }) {
  const { spot, person } = tame(ctx),
    wy = DY - 0.09,
    HU = Math.atan2(pw(1, 0)[0] - pw(0, 0)[0], pw(1, 0)[1] - pw(0, 0)[1]),
    at = (u, v, y = wy) => {
      const p = pw(u, v);
      return V(p[0], y, p[1]);
    },
    open = (h) => (h % 24 >= 7 && h % 24 < 21.5 ? true : 'Pool is closed. Opens 7 am.');
  // the others in the water are whole people now
  const L2 = WU * 2 - 2.4,
    folk = [
      [0, 1.25, 0, { like: 71, sex: 'm' }],
      [2, 1.42, 40, { like: 72, sex: 'f' }],
      [5, 1.12, 71, { like: 73, sex: 'm' }],
    ]
      .slice(0, ctx.low ? 2 : 3)
      .map(([k, sp, off, look]) => {
        const v = W0 + (k + 0.5) * 2.3,
          p = at(-20, v),
          o = person({
            at: [p.x, DY - 0.05, p.z],
            look: {
              hair: 'crop',
              top: 'tee',
              topC: k === 2 ? '#23456b' : '#22252a',
              bottom: 'shorts',
              shoe: 'none',
              bag: null,
              glasses: null,
              ...look,
            },
            pose: 'stand',
            name: 'Swimmer',
            hours: [7, 21],
            lines: [],
          });
        let q = off,
          w = off,
          last = 0;
        o.solid = true;
        o.steer = (f, dt) => {
          q = (q + dt * sp) % (L2 * 2);
          w += dt * 3.3 * sp;
          const fw = q < L2,
            u = -WU + 1.2 + (fw ? q : L2 * 2 - q),
            s = at(u, v);
          f.x = s.x;
          f.z = s.z;
          f.h = fw ? HU : HU + Math.PI;
          f.w = w;
          f.u = u;
          return 0;
        };
        ctx.update((_dt, t, P) => {
          const f = o.body;
          if (!f?.p || f.w === undefined) return;
          crawl(T, f.p.g, V(f.x, wy, f.z), f.h, f.w);
          if (t - last > 0.45 && Math.hypot(P.x - f.x, P.z - f.z) < 22) {
            last = t;
            dip(f.u, v, 0.4);
            if (!ctx.low)
              spray(ctx, [f.x + Math.sin(f.h) * 0.7, wy + 0.02, f.z + Math.cos(f.h) * 0.7], 4, { up: 1.2, out: 0.7, size: 0.8 });
          }
        });
        return o;
      });
  void folk;
  // ---- the player
  let S = null;
  const bar = pill(),
    LV = W0 + 3.5 * 2.3,
    side = (e) => (e.clientX > innerWidth / 2 ? 0 : 1);
  const stroke = (j) => {
    if (!S) return;
    if (S.st === 'set') {
      if (S.go) {
        const r = performance.now() - S.go;
        S.react = r;
        S.st = 'dive';
        S.t = 0;
        S.clock = 0;
        S.api.toast(`${(r / 1000).toFixed(2)} s off the block.${r < 260 ? ' Coach writes something down.' : ''}`, 2);
      } else if (S.t > 0.4) {
        S.st = 'false';
        S.t = 0;
        S.api.sfx('bad');
        S.api.toast('False start. The coach looks at the sky.', 2.4);
      }
      return;
    }
    if (S.st !== 'swim') return;
    const gap = S.t - S.lastS,
      same = S.arm === j,
      q = same ? 0.3 : clamp(1.15 - Math.abs(gap - 0.66) / 0.4, 0.15, 1);
    S.q = q;
    S.good = !same && gap > 0.5 && gap < 0.86;
    S.v += 0.62 * q * (S.air > 0 ? 1 : 0.6);
    S.air = Math.max(0, S.air - 5);
    S.arm = j;
    S.lastS = S.t;
    S.n++;
    S.goal = S.n * Math.PI + (j ? 0 : 0);
    S.api.S.energy = Math.max(0, S.api.S.energy - 0.12);
    const p = at(S.u, LV);
    dip(S.u, LV, 0.7);
    ctx.hands.sound('splash', [p.x, wy, p.z], 0.25 + q * 0.3, 0.9 + Math.random() * 0.3);
    spray(ctx, [p.x + Math.sin(HU) * 0.9, wy + 0.03, p.z + Math.cos(HU) * 0.9], S.good ? 6 : 14, {
      up: S.good ? 1.2 : 2.4,
      out: S.good ? 0.7 : 1.4,
    });
  };
  const out = (text) => {
    const s = S;
    S = null;
    ctx.game = null;
    bar.off();
    const P = ctx.hands.ear(),
      p = pw(s.done ? WU + 1.2 : clamp(s.u, -WU + 1, WU - 1), s.done ? LV : W0 - 1);
    P.x = p[0];
    P.z = p[1];
    P.y = DY;
    P.v = 0;
    if (s.G) s.G.rotation.set(0, P.h, 0);
    spray(ctx, [p[0], DY + 1, p[1]], 16, { up: 0.6, out: 0.8 });
    if (text) s.api.toast(text, 4.5);
  };
  spot({
    id: 'swim',
    at: [pw(-WU - 1.7, LV)[0], DY, pw(-WU - 1.7, LV)[1]],
    r: 2.2,
    text: 'Swim 50 metres',
    when: open,
    act: async (api) => {
      if (api.S.energy < 12) {
        api.sfx('bad');
        api.toast('Coach looks at your face and shakes her head. Rest first.');
        return;
      }
      if (ctx.hands.held) ctx.hands.putDown();
      S = {
        api,
        st: 'set',
        t: 0,
        u: -WU - 0.75,
        v: 0,
        n: 0,
        w: 0,
        goal: 0,
        arm: -1,
        lastS: 0,
        air: 100,
        beep: 0,
        wait: rand(2.6, 4.2),
        clock: 0,
      };
      if (!api.flag('swimHow')) {
        api.flag('swimHow', 1);
        api.toast(
          ui.touch
            ? 'Tap at the long beep to dive. Then left, right, left, right, not too fast.'
            : 'Click at the long beep to dive. Then A, D, A, D, not too fast.',
          6,
        );
      }
      ctx.game = {
        still: true,
        float: true,
        get pose() {
          return S?.st === 'dive' ? 'jump' : 'stand';
        },
        act: 'Get out',
        press: () => {
          joy(S.api, 'swim', { sanity: 3 });
          out(null);
        },
        jump: () => stroke(S.arm === 0 ? 1 : 0),
        figure(l) {
          const G = (S.G = l.g);
          if (S.st === 'set' || S.st === 'false') {
            const p = at(S.u, LV, DY + 0.55);
            G.rotation.set(0, HU, 0);
            G.position.copy(p);
            const F = V(Math.sin(HU), 0, Math.cos(HU)),
              b = G.getObjectByName('spine');
            if (b) {
              b.rotation.x = 1.15;
              b.updateMatrixWorld(true);
            }
            for (const j of [0, 1]) {
              const s = j ? -1 : 1;
              reach(G, ARM[j], V(p.x + F.x * 0.36 - F.z * 0.16 * s, p.y + 0.06, p.z + F.z * 0.36 + F.x * 0.16 * s), 1);
            }
            return;
          }
          if (S.st === 'dive') {
            const k = Math.min(1, S.t / 0.75),
              p = at(S.u + k * 3.4, LV, DY + 0.7 + Math.sin(k * 2.6) * 0.75 - k * k * 1.35),
              a = 0.5 + k * 1.75,
              q = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), HU).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), a));
            G.quaternion.copy(q);
            G.position.copy(p);
            G.updateMatrixWorld(true);
            const u2 = V(0, 1, 0).applyQuaternion(q);
            for (const j of [0, 1]) reach(G, ARM[j], p.clone().addScaledVector(u2, 2.05), 1, V(0, 1, 0));
            return;
          }
          const glide = S.v < 0.5 && S.n === 0 ? 0.35 : 0;
          crawl(T, G, at(S.u, LV), HU, S.w, { deep: S.deep ?? 0.05, roll: 0.42, kick: 0.6 + S.v * 0.3, reachK: 1 - glide * 0 });
        },
        view(cam) {
          const port = innerHeight > innerWidth,
            u = S.st === 'dive' ? S.u + Math.min(1, S.t / 0.75) * 3.2 : S.u,
            c = pw(u - (port ? 4.6 : 3.4), LV + (port ? 1.7 : 2.6)),
            t = pw(u + 1.6, LV);
          cam.position.set(c[0], DY + (port ? 2.5 : 1.75), c[1]);
          cam.lookAt(t[0], DY + 0.15, t[1]);
        },
      };
    },
  });
  hub(ctx).claim((e) => {
    if (!S) return null;
    stroke(side(e));
    return { move() {} };
  }, true);
  addEventListener('keydown', (e) => {
    if (!S || e.repeat) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') stroke(1);
    if (e.code === 'KeyD' || e.code === 'ArrowRight') stroke(0);
  });
  ctx.update((dt, t, P) => {
    if (!S) return;
    S.t += dt;
    const A = S.api;
    if (S.st === 'set') {
      const b = Math.floor(S.t / (S.wait / 3));
      if (b > S.beep && b < 3) {
        S.beep = b;
        A.sfx('tick');
      }
      if (S.t > S.wait && !S.go) {
        S.go = performance.now();
        ctx.hands.sound('latch', null, 1, 2);
        A.sfx('perfect');
      }
      if (S.go && performance.now() - S.go > 2500) stroke(0);
    } else if (S.st === 'false') {
      if (S.t > 1.4) Object.assign(S, { st: 'set', t: 0, beep: 0, wait: rand(2.4, 4), go: 0 });
    } else if (S.st === 'dive') {
      S.clock += dt;
      if (S.t > 0.75) {
        S.st = 'swim';
        S.u += 3.4;
        S.v = 3.1 - Math.min(0.8, S.react / 900);
        S.t = 0;
        S.lastS = -0.2;
        S.deep = 0.5;
        const p = at(S.u, LV);
        dip(S.u, LV, 1.6);
        spray(ctx, [p.x, wy + 0.05, p.z], 46, { up: 4.2, out: 1.8, size: 1.3 });
        ctx.hands.sound('splash', [p.x, wy, p.z], 1);
      }
    } else if (S.st === 'swim') {
      S.clock += dt;
      S.deep += (0.05 - S.deep) * ease(1.6, dt);
      S.v = Math.max(0.12, S.v - (S.v * S.v * 0.34 + 0.1) * dt);
      S.u += S.v * dt;
      const go = S.goal - S.w;
      S.w += clamp(go, 0, (go > Math.PI * 1.4 ? 9 : 5.4) * dt);
      if (S.t - S.lastS > 2.2) S.good = false;
      const u = Math.min(100, ((S.u + WU) / (WU * 2)) * 50);
      if (S.u >= WU - 0.75) {
        S.u = WU - 0.75;
        S.done = true;
        const best = A.flag('swimBest'),
          sec = S.clock;
        if (!best || sec < best) A.flag('swimBest', +sec.toFixed(2));
        A.sfx('good');
        joy(A, 'swim', { sanity: 15, energy: -4 });
        A.pass(8, false);
        out(
          `${sec.toFixed(1)} s for 50 m, ${S.n} strokes. ${!best ? 'Your hair will smell of pool until the crit.' : sec < best ? `Your best, ${(best - sec).toFixed(1)} s faster.` : `Your best is ${best.toFixed(1)} s.`}`,
        );
        return;
      }
      bar.set(
        `${Math.max(0, u).toFixed(0)} m, ${S.clock.toFixed(1)} s. ${S.n < 2 ? 'Left, then right' : S.good ? 'Long and smooth' : S.q < 0.4 ? 'Too hasty' : 'Keep going'}`,
        'hand',
      );
    }
    if (!S) return;
    const p = at(S.st === 'swim' ? S.u : S.u + (S.st === 'dive' ? Math.min(1, S.t / 0.75) * 3.4 : 0), LV);
    P.x = p.x;
    P.z = p.z;
    P.y = S.st === 'swim' ? DY : DY + 0.5;
    P.h = HU;
    P.v = 0;
  });
  // feet in the water: one sits on the edge, the rings come by themselves
  for (const u of [-6, 2, 9]) {
    const p = pw(u, W0 - 0.3);
    ctx.seat({
      at: [p[0], DY, p[1]],
      h: Math.atan2(pw(0, 1)[0] - pw(0, 0)[0], pw(0, 1)[1] - pw(0, 0)[1]),
      height: 0.02,
      kind: 'bench',
      name: 'Pool edge',
      when: (h) => open(h) === true,
      on: {
        sit: (_h, api) => {
          dip(u, W0 + 0.3, 1);
          ctx.hands.sound('splash', [p[0], DY, p[1]], 0.4);
          joy(api, 'feet', { sanity: 6, energy: 2 });
          api.toast('Cool. Properly cool. Jump to stand up.', 2.4);
          feet = u;
        },
        up: () => (feet = null),
      },
    });
  }
  let feet = null,
    ft = 0;
  ctx.update((dt) => {
    if (feet === null || (ft -= dt) > 0) return;
    ft = rand(0.7, 1.6);
    const p = at(feet, W0 + 0.35);
    dip(feet, W0 + 0.35, 0.8);
    spray(ctx, [p.x, wy + 0.02, p.z], 5, { up: 1.3, out: 0.5, size: 0.7 });
  });
  void say;
  void act;
  void pr;
  void W1;
  void pick;
}

export function track(ctx, { T, TR, tw, LW, inv }) {
  const h2 = TR.straight / 2,
    r = TR.r0 + LW * 1.5,
    LEN = 2 * Math.PI * r + 4 * h2,
    bar = pill();
  let R = null,
    prev = null,
    ghost = null,
    busy = false,
    show = 0;
  const where = (a, b) => {
    let s, q;
    if (a > h2) {
      q = Math.atan2(a - h2, -b);
      s = q * r;
      q = Math.hypot(a - h2, b);
    } else if (a < -h2) {
      q = Math.atan2(-h2 - a, b);
      s = Math.PI * r + 2 * h2 + q * r;
      q = Math.hypot(a + h2, b);
    } else if (b > 0) {
      s = Math.PI * r + (h2 - a);
      q = b;
    } else {
      s = 2 * Math.PI * r + 2 * h2 + (a + h2);
      q = -b;
    }
    return [((s % LEN) + LEN) % LEN, q];
  };
  const body = async () => {
    if (ghost || busy) return;
    busy = true;
    try {
      const P = await import('../../body/people.js'),
        p = P.person('leme'),
        m = new T.MeshBasicMaterial({ color: '#c6df3a', transparent: true, opacity: 0.32, depthWrite: false });
      p.g.traverse((n) => {
        if (n.isMesh) {
          n.material = m;
          n.castShadow = n.receiveShadow = false;
          n.renderOrder = 5;
        }
      });
      p.g.userData.live = true;
      p.g.visible = false;
      ctx.scene.add(p.g);
      ghost = p;
    } catch {
      /* then without one */
    }
    busy = false;
  };
  const fmt = (s) => (s < 60 ? s.toFixed(1) + ' s' : `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`),
    end = () => {
      R = null;
      if (ghost) ghost.g.visible = false;
      show = 4;
    };
  ctx.update((dt, _t, P) => {
    const api = globalThis.__leme?.api;
    if (!api || P.y > 1) return;
    const d = Math.hypot(P.x - TR.c[0], P.z - TR.c[1]);
    if (d > 110) {
      if (R) end();
      if (show > 0) {
        show = 0;
        bar.off();
      }
      prev = null;
      return;
    }
    const [a, b] = inv(P.x, P.z),
      [s, q] = where(a, b),
      on = q > TR.r0 - 1.2 && q < TR.r1 + 1.2;
    if (show > 0 && !R && (show -= dt) <= 0) bar.off();
    if (prev !== null && on && prev > LEN * 0.9 && s < LEN * 0.1 && P.v > 2.2) {
      if (R && R.q === 7) {
        const sec = R.t,
          best = api.flag('lapBest');
        joy(api, 'lap', { sanity: 14, energy: -3 });
        const n = (api.flag('laps') ?? 0) + 1;
        api.flag('laps', n);
        if (!best || sec < best) {
          api.flag('lapBest', +sec.toFixed(2));
          api.flag('lapGhost', R.rec.slice(0, 1400));
          api.sfx('perfect');
          api.toast(
            best
              ? `${fmt(sec)}. ${(best - sec).toFixed(1)} s faster than your best.`
              : `${fmt(sec)} for 400 m. Next time you run against yourself.`,
            5,
          );
        } else {
          api.sfx('good');
          api.toast(`${fmt(sec)}. Your best is ${fmt(best)}. Lap ${n} in total.`, 4.5);
        }
      } else if (!R) api.sfx('tick');
      R = { t: 0, q: 0, rec: [], n: 0, still: 0, off: 0, g: api.flag('lapGhost'), best: api.flag('lapBest') };
      if (R.g) body();
    }
    prev = on ? s : null;
    if (!R) return;
    R.t += dt;
    if (s > LEN * 0.2 && s < LEN * 0.35) R.q |= 1;
    if (s > LEN * 0.45 && s < LEN * 0.6) R.q |= 2;
    if (s > LEN * 0.7 && s < LEN * 0.85) R.q |= 4;
    if (R.t > R.n * 0.25) {
      R.n++;
      R.rec.push(Math.round(a * 10), Math.round(b * 10));
    }
    R.still = P.v < 0.6 ? R.still + dt : 0;
    R.off = on ? 0 : R.off + dt;
    if (R.still > 7 || R.off > 1.2) {
      if (R.t > 8) api.toast(R.off > 1.2 ? 'You left the track. The clock stops.' : 'The clock gives up on you.', 2.6);
      end();
      return;
    }
    let gap = '';
    if (R.g && ghost) {
      const i = R.t / 0.25,
        k = Math.min(R.g.length / 2 - 2, Math.floor(i)),
        f = Math.min(1, i - k),
        x = (R.g[k * 2] + (R.g[k * 2 + 2] - R.g[k * 2]) * f) / 10,
        z = (R.g[k * 2 + 1] + (R.g[k * 2 + 3] - R.g[k * 2 + 1]) * f) / 10,
        w = tw(x, z),
        G = ghost.g,
        v = Math.hypot(w[0] - G.position.x, w[1] - G.position.z) / Math.max(dt, 1e-3);
      if (v > 0.2 && v < 14) G.rotation.y = Math.atan2(w[0] - G.position.x, w[1] - G.position.z);
      G.position.set(w[0], 0.08, w[1]);
      G.visible = i < R.g.length / 2 && R.t > 0.5;
      ghost.step(dt, v < 14 ? v : 5);
      const df = s - where(x, z)[0];
      if (Math.abs(df) < LEN / 2 && R.t > 1) gap = df > 0 ? `, ${Math.round(df)} m ahead` : `, ${Math.round(-df)} m behind`;
    }
    bar.set(`${fmt(R.t)}, ${Math.round(s)} m${gap}`, 'hand');
  });
  return { LEN, where };
}
