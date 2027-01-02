// The pond is wet. Whoever hops over the rail goes in with a splash, treads water for a moment and climbs out on the bank.
import { spray } from '../places/sports/sports_kit.js';
export const part = { kind: 'feature', order: 80 };
export default function (G) {
  const { env, F } = G,
    { ctx, P } = env,
    pick = (a) => a[Math.floor(Math.random() * a.length)];
  let S = null,
    last = [0, 0, 0, 0];
  const L = () => ctx.land,
    wet = (x, z) => x < 900 && !!L()?.wet?.(x, z);
  /** The nearest dry place outside the rail where one can stand, seen from where he went in. */
  const bank = (x, z) => {
    for (let r = 1; r < 26; r += 0.5)
      for (let i = 0; i < 24; i++) {
        const a = i * 0.262,
          q = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r };
        if (wet(q.x, q.z) || L().ringD(L().POND, q.x, q.z) < 0.9) continue;
        const o = { ...q };
        ctx.pushOut(o, 0, 0.3);
        if (
          Math.hypot(o.x - q.x, o.z - q.z) < 0.02 &&
          ctx.heightAt(q.x, q.z, 0.1) < 0.3 &&
          [0.6, -0.6].every((d) => !wet(q.x + d, q.z) && !wet(q.x, q.z + d))
        )
          return q;
      }
    return null;
  };
  const ring = (k) => L().water?.uRip?.value.set(P.x, P.z, ctx.U.time.value, k),
    noise = (k) => {
      const at = [P.x, L().WATER, P.z];
      ctx.hands?.sound?.('splash', at, k);
    };
  function fall() {
    const hard = P.v > 4;
    S = { t: 0, x: P.x, z: P.z, h: P.h, dry: last.slice(), say: hard };
    P.v = 0;
    G.count('pond');
    F().soaked = 1;
    ring(1.6);
    noise(1);
    spray(ctx, [P.x, L().WATER + 0.05, P.z], ctx.low ? 26 : 60, { up: 4.4, out: 2, size: 1.3 });
    navigator.vibrate?.(60);
    S.game = {
      still: true,
      float: true,
      pose: 'jump',
      view: (cam) => {
        const dx = cam.position.x - P.x,
          dz = cam.position.z - P.z,
          d = Math.hypot(dx, dz) || 1,
          k = Math.min(1, 3.3 / d);
        cam.position.set(P.x + dx * k, L().WATER + 3.7, P.z + dz * k);
        cam.lookAt(P.x, L().WATER + 0.3, P.z);
      },
      act: 'Climb out',
      press: () => {
        if (S.t > 0.9) out();
      },
      jump: () => {
        if (S.t > 0.9) out();
      },
    };
    ctx.game = S.game;
    for (const f of env.folk)
      if (f.p && Math.hypot(f.x - P.x, f.z - P.z) < 12 && Math.abs(f.y - P.y) < 2) {
        env.react(f, 'laugh', pick(['He went IN!', 'That is not a pool!', 'The fish have a crit too, you know.']), 2.4);
        break;
      }
  }
  async function out() {
    if (!S || S.done) return;
    S.done = true;
    noise(0.5);
    await env.fade(() => {
      const near = Math.hypot(S.dry[0] - S.x, S.dry[1] - S.z) < 14,
        q = (near && bank(S.dry[0], S.dry[1])) || bank(S.x, S.z) || { x: S.dry[0], z: S.dry[1] };
      if (ctx.game === S.game) ctx.game = null;
      ctx.warp({ x: q.x, y: 0, z: q.z, h: S.h + Math.PI });
      env.pass(6, false);
      env.fx({ sanity: -3, energy: -3 });
      S = null;
    });
    const c = F().carry;
    G.say(
      c.model || c.panels || c.plates
        ? 'You are out. So is the water in your work.'
        : pick([
            'You are out. Something small swam into your shoe.',
            'You are out. Four turtles watched all of it.',
            'You are out, and wet to the bone. Dry off somewhere warm.',
          ]),
      4.5,
    );
    env.save();
  }
  return {
    tick(dt) {
      if (!S) {
        if (!L()?.wet || P.x > 900 || P.y > 0.12 || P.air || ctx.game || ctx.hands?.seat) return;
        if (wet(P.x, P.z) && L().ringD(L().POND, P.x, P.z) > 0.25) fall();
        else if (P.y < 0.1) last = [P.x, P.z];
        return;
      }
      if (S.done) return;
      S.t += dt;
      if (ctx.game !== S.game) {
        S = null;
        return;
      }
      const w = L().WATER,
        dip = S.t < 0.5 ? S.t * 3.6 : 1.8 - Math.min(1, (S.t - 0.5) * 2) * 0.62;
      P.x = S.x;
      P.z = S.z;
      P.v = 0;
      P.y = w - dip + Math.sin(S.t * 3.2) * 0.05;
      P.h = S.h + Math.sin(S.t * 1.3) * 0.3;
      if (Math.floor(S.t * 1.4) !== Math.floor((S.t - dt) * 1.4)) ring(0.7);
      if (S.t > 6) out();
    },
  };
}
