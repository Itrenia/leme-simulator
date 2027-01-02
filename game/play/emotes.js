// Dances, training, and the emote wheel.
import * as ui from '../engine/ui.js';
import { DANCES, danceOf } from '../body/dances.js';
import { DRILL, create as makeDrill } from '../body/workout_play.js';
import { M, hub } from './state.js';
import { person, pick, save } from './week.js';
import { ctx } from './stage.js';
import { P } from './leme.js';
import { folk } from './nearby.js';
import { wake, tone, noise } from './sound.js';
import { keys } from './input.js';
import { toast, fx } from './hud.js';
import { react } from './falls.js';

/** Emotes. Leme turns to the camera and dances until he walks, jumps or does something; people nearby join in. */
const DANCE = { id: null, beat: 0, n: 0, t: 0, joy: -99 },
  drill = makeDrill({ ctx, P, audio: () => ({ ac: M.ac, out: M.out, mute: M.S.mute }), person, outfit: () => M.S.outfit }); // the 5x30: anim_workout.js, workout_play.js, music_phonk.js
function train() {
  if (M.mode !== 'walk' || P.air || ctx.game || M.hands?.seat) return;
  if (M.hands?.held) return toast('Hands full. Put that down first.');
  DANCE.id = null;
  M.emoteT = 0;
  if (drill.go(M.yaw)) {
    M.S.dance = DRILL.id;
    save();
  } else toast('Not enough flat floor. The 5x30 needs two metres.');
}
async function emotes() {
  if (M.busy || M.mode !== 'walk' || P.air || M.hands?.seat) return;
  if (drill.on) return drill.leave();
  M.busy = true;
  keys.clear();
  wake();
  drill.prepare();
  M.mode = 'game';
  document.documentElement.dataset.mode = M.mode;
  let id = null;
  try {
    const s = ui.sheet({
      title: 'Dance',
      place: 'dock',
      body: ui.list(
        [...DANCES, DRILL, { id: 'limp', name: 'Go limp', note: ui.touch ? 'No bones' : 'No bones. X does it too, also in the air' }].map(
          (d) => ui.row(d.name, { sub: d.note, pressed: d.id === M.S.dance, on: () => s.close(d.id) }),
        ),
        { cols: 2 },
      ),
    });
    id = await s.done;
  } finally {
    M.mode = 'walk';
    document.documentElement.dataset.mode = M.mode;
    M.busy = false;
  }
  if (id) id === 'limp' ? hub.goLimp() : id === DRILL.id ? train() : dance(id);
}
function dance(id) {
  if (!danceOf(id) || M.mode !== 'walk' || P.air) return;
  M.S.dance = id;
  Object.assign(DANCE, { id, beat: 0, n: 0, t: 0 });
  M.leme.dance = id;
  M.emote = 'dance';
  M.emoteT = 1e9;
  P.v = 0;
  P.h = M.yaw + Math.PI + 0.25;
  M.feat?.on('dance', id);
  save();
}
function dancing(dt, moved) {
  if (!DANCE.id) return;
  if (moved || P.air || M.emote !== 'dance' || M.busy || M.hands?.seat) {
    DANCE.id = null;
    if (M.emote === 'dance') M.emoteT = 0;
    return;
  }
  const d = danceOf(DANCE.id);
  DANCE.t += dt;
  DANCE.beat -= (dt * d.bpm) / 60;
  if (DANCE.beat <= 0) {
    DANCE.beat += 1;
    const n = DANCE.n++;
    if (M.ac && !M.S.mute && M.ac.state === 'running') {
      const t = M.ac.currentTime + 0.02,
        b = 60 / d.bpm,
        k = DANCES.indexOf(d),
        root = [110, 98, 123.5, 87.3, 103.8, 116.5, 92.5, 130.8][k % 8],
        st = [0, 0, 3, 5, 7, 5, 3, 10][(n + k) % 8];
      tone(120, t, 0.16, 0.22, 'sine', 42);
      if (n % 2) noise(t, 0.09, 0.09, 1900, 0.8);
      noise(t + b / 2, 0.03, 0.05, 7600, 3);
      tone(root * 2 ** (st / 12), t, b * 0.45, 0.07, 'square');
      tone(root * 4 * 2 ** ([0, 7, 10, 12, 7, 3, 10, 5][(n * 3 + k) % 8] / 12), t + (n % 3 ? 0 : b / 2), b * 0.4, 0.035, 'triangle');
    }
    if (n % 4 === 3) {
      const L = folk.filter(
        (f) => f.p && !f.o.kid && !f.p.sit && !(f.rt > 0) && Math.abs(f.y - P.y) < 1.5 && Math.hypot(f.x - P.x, f.z - P.z) < 6,
      );
      if (L.length) {
        const f = pick(L);
        f.p.dance = Math.random() < 0.7 ? d.id : pick(DANCES).id;
        f.h = Math.atan2(P.x - f.x, P.z - f.z);
        react(
          f,
          Math.random() < 0.65 ? 'dance' : 'laugh',
          pick([
            'Okay, one round only.',
            'Is this for a jury?',
            'Go, Leme!',
            'I am recording this.',
            f.x > 900 ? 'Is this allowed here?' : 'You have a crit tomorrow, right?',
          ]),
          5,
        );
      }
    }
    if (n === 15 && M.S.min - DANCE.joy > 60) {
      DANCE.joy = M.S.min;
      fx({ sanity: 6, energy: -2 });
    }
  }
}

export { DANCE, drill, train, dance, dancing };
Object.assign(hub, { drill, emotes }); // for files that come earlier
