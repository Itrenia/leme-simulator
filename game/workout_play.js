// The 5x30 in the game: finds flat floor, takes him down, keeps the repetitions on the beat of the phonk loop, brings him up again as soon as one walks, jumps or does something. main.js calls: go, leave, step, figure.
import { DOWN, UP, BEATS, down, up, rep, blend, band, turnBack, clamp } from './anim_workout.js';
import { measure, apply } from './workout_rig.js';
import * as phonk from './music_phonk.js';
export const DRILL = { id: '5x30', name: '5x30', note: 'Forearm plank body saw. Slow is hard.' };
const { sin, cos, PI, abs, exp } = Math,
  SPB = 60 / phonk.BPM,
  wrap = (a) => Math.atan2(sin(a), cos(a));
/** o: { ctx, P: the player, audio: () => ({ ac, out, mute }), person: from people.js, outfit: () => id of what he wears } */
export function create({ ctx, P, audio, person, outfit }) {
  // nobody trains with a tote and a drawing tube on the shoulder: the same body in the same clothes, without them
  let him = null,
    wears = null;
  const dressed = () => {
    const id = outfit() ?? 'leme';
    if (him && wears === id) return him;
    if (him) {
      ctx.scene.remove(him.g);
      him.g.traverse((m) => m.geometry?.dispose());
    }
    wears = id;
    him = person({ like: /^(leme|studio)$/.test(id) ? 'leme' : 'leme:' + id, bag: null, tube: false, hands: 'side', w: -0.14, vary: 0.35 });
    him.g.userData.live = true;
    him.g.visible = false;
    him.pose = 'stand';
    ctx.scene.add(him.g);
    return him;
  };
  let part = null,
    u = 0,
    phase = 0,
    amp = 0,
    w = 0,
    t = 0,
    from = null,
    last = null,
    since = 0,
    at = null,
    music = false,
    hurry = 1;
  const quiet = (f = 0.7) => {
      if (music) phonk.stop(f);
      music = false;
    },
    sound = (ahead) => {
      const { ac, out, mute } = audio();
      if (!ac || mute || music) return;
      music = true;
      phonk.start(ac, out, { at: ahead, fade: 1.1, level: 0.42 });
    };
  /** Is there a flat, empty strip of floor from the toes to the fingertips, for somebody who looks along h? */
  const fits = (h) => {
    for (let d = -1.05; d <= 0.86; d += 0.19) {
      const q = { x: P.x + sin(h) * d, z: P.z + cos(h) * d },
        x = q.x,
        z = q.z;
      if (abs(ctx.heightAt(x, z, P.y + 0.05) - P.y) > 0.045) return false;
      ctx.pushOut(q, P.y - 0.2, 0.2);
      if (abs(q.x - x) + abs(q.z - z) > 0.004) return false;
    }
    return !(ctx.people ?? []).some((o) => {
      const f = o.body;
      if (!f?.p || abs(f.y - P.y) > 1) return false;
      const dx = f.x - P.x,
        dz = f.z - P.z,
        a = clamp(dx * sin(h) + dz * cos(h), -1, 0.8);
      return Math.hypot(dx - sin(h) * a, dz - cos(h) * a) < 0.42;
    });
  };
  const end = () => {
    quiet(0.3);
    part = null;
    from = last = at = null;
    w = 0;
    if (him) him.g.visible = false;
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) quiet(0.05);
  });
  return {
    get on() {
      return !!part;
    },
    get part() {
      return part;
    },
    get phase() {
      return phase;
    },
    /** The legs belong to the exercise until he stands. */ get still() {
      return !!part && !(part === 'up' && u > UP - 0.12);
    },
    /** 0..1: how far the camera comes down to him. */ get low() {
      return part === 'down' ? band(u, 0.5, 4) : part === 'loop' ? 1 : part === 'up' ? 1 - band(u, 0.6, UP) : 0;
    },
    prepare() {
      const { ac } = audio();
      if (ac) phonk.prepare(ac.sampleRate);
      dressed();
    },
    /** look: the direction of the camera. He lies across the picture, a little turned towards it. False: no room here. */
    go(look) {
      if (part) return true;
      const want = [1, -1].flatMap((s) => [0.32, 0.1, 0.6, -0.15, 0.9, -0.5].map((d) => look + s * (PI / 2 + d))),
        h = want.find(fits);
      if (h === undefined) return false;
      P.h = wrap(h);
      P.v = 0;
      at = { x: P.x, z: P.z, h: P.h };
      part = 'down';
      u = 0;
      amp = 0;
      w = 0;
      phase = 0;
      from = null;
      hurry = 1;
      this.prepare();
      sound(DOWN + 0.05);
      return true;
    },
    /** He gets up. Whoever is still on the way down turns back from where he is. */
    leave(fast = true) {
      if (fast) hurry = 1.3;
      if (!part || part === 'up') return;
      u = part === 'down' ? turnBack(u) : 0;
      from = part === 'down' ? last : null;
      since = 0;
      part = 'up';
      quiet(1.1);
    },
    /** Before the body is moved: keeps the player where he is. moved: somebody pushes the stick. */
    step(moved) {
      if (!part) return;
      if (at && Math.hypot(P.x - at.x, P.z - at.z) > 1.2) return end();
      if (moved || P.air) this.leave();
      if (at && this.still) {
        P.x = at.x;
        P.z = at.z;
        P.h = at.h;
        P.v = 0;
      }
    },
    /** For the walking code: true while the legs are not free. */
    hold(moved) {
      if (!part) return false;
      this.step(moved);
      return this.still;
    },
    /** After person.step(). */
    figure(leme, dt) {
      if (!part) return;
      const me = dressed();
      me.g.position.copy(leme.g.position);
      me.g.rotation.y = leme.g.rotation.y;
      me.g.visible = true;
      me.step(dt, 0);
      const K = measure(me);
      if (!K) return;
      if (at) {
        me.g.position.x = at.x;
        me.g.position.z = at.z;
        me.g.rotation.y = this.still ? at.h : me.g.rotation.y;
      }
      const { G } = K;
      t += dt;
      since += dt;
      let Q;
      if (part === 'down') {
        u += dt;
        w = Math.min(1, w + dt / 0.28);
        Q = down(G, u, t);
        if (u >= DOWN) {
          part = 'loop';
          since = 0;
          const b = phonk.beat();
          phase = b === null ? 0 : b / BEATS;
        }
      } else if (part === 'loop' || amp > 0.01) {
        // one repetition = four beats; the ear leads, the eye follows without jumps
        const b = music ? phonk.beat() : null;
        phase += dt / (SPB * BEATS);
        if (b !== null) {
          const e = b / BEATS - phase;
          phase += abs(e) > 1 ? Math.round(e) : 0;
          const r = e - (abs(e) > 1 ? Math.round(e) : 0);
          phase += r * (1 - exp(-dt * 5));
        }
        if (part === 'loop') {
          amp = band(since, 0, 1.3);
          if (!music && !document.hidden) sound((phase % 1 > 0.7 ? 2 : 1) * SPB * BEATS - (((phase % 1) + 1) % 1) * SPB * BEATS);
        } else amp = Math.max(0, amp - dt / 0.35);
        Q = rep(G, phase, { t, amp: amp * amp * (3 - 2 * amp) });
      }
      if (part === 'up') {
        u += dt * hurry;
        const R = up(G, u, t);
        Q = Q ? blend(Q, R, band(since, 0, 0.35)) : from ? blend(from, R, band(since, 0, 0.3)) : R;
        if (u > UP) {
          w -= dt / 0.25;
          if (w <= 0) return end();
        }
      }
      last = Q;
      apply(me, Q, w * w * (3 - 2 * w));
    },
  };
}
