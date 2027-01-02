// The 5x30 on a friend's body: down, one repetition a beat, up again. The moves are those of body/anim_workout.js.
import { DOWN, UP, BEATS, down, up, rep, blend, band, turnBack } from '../body/anim_workout.js';
import { measure, apply } from '../body/workout_rig.js';
import { BPM } from '../body/music_phonk.js';
/** s: what is kept for this body from frame to frame ({} at first). want: do they train now? beat: repetitions so far in the ear of whoever watches, or null. Call it after person.step(). True while the body is not free. */
export function plank(p, s, want, dt, beat = null) {
  if (!want && !s.part) return false;
  const K = p && measure(p);
  if (!K) {
    s.part = null; // no body yet, or a new one: it starts where the others are
    s.skip = want;
    return false;
  }
  const { G } = K;
  s.t = (s.t ?? 0) + dt;
  s.since = (s.since ?? 0) + dt;
  const go = (part, u = 0) => Object.assign(s, { part, u, since: 0, from: s.last ?? null });
  if (want && (!s.part || s.part === 'up')) {
    s.last = s.part ? s.last : null;
    s.w = s.part ? s.w : 0;
    go(s.skip ? 'loop' : 'down');
    s.phase = 0;
    s.skip = false;
  } else if (!want && s.part !== 'up') go('up', s.part === 'down' ? turnBack(s.u) : 0);
  // everybody in the picture moves on the same beat
  const on = beat ?? performance.now() / (60000 / BPM) / BEATS,
    e = on - s.phase;
  s.phase += (dt * BPM) / 60 / BEATS;
  s.phase += Math.abs(e) > 1 ? Math.round(e) : (e - Math.round(e)) * Math.min(1, dt * 5);
  let Q;
  s.u += dt;
  if (s.part === 'down') {
    Q = down(G, s.u, s.t);
    if (s.u >= DOWN) go('loop');
  } else if (s.part === 'loop') Q = rep(G, s.phase, { t: s.t, amp: band(s.since, 0, 1.3) });
  else Q = up(G, s.u, s.t);
  if (s.from && s.since < 0.35) Q = blend(s.from, Q, band(s.since, 0, 0.35));
  s.last = Q;
  s.w = s.part === 'up' && s.u > UP ? s.w - dt / 0.25 : Math.min(1, s.w + dt / 0.28);
  if (s.w <= 0) {
    Object.assign(s, { part: null, last: null, from: null });
    return false;
  }
  apply(p, Q, s.w * s.w * (3 - 2 * s.w));
  return true;
}
