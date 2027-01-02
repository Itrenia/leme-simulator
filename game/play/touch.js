// Everything between two bodies: back pats, pushing, punching, going limp, getting up again.
import { BACKPAT } from '../body/anim_backpat.js';
import { PUSH, PUNCH } from '../body/anim_brawl.js';
import { limp } from '../body/ragdoll.js';
import { clamp } from '../engine/kit.js';
import { M, hub } from './state.js';
import { damp, wrap, pick, low } from './week.js';
import { ctx } from './stage.js';
import { P } from './leme.js';
import { folk } from './nearby.js';
import { wake, sfx } from './sound.js';
import { fx } from './hud.js';
import { react, FALL, hurt } from './falls.js';
import { DANCE, drill } from './emotes.js';

/** Close behind somebody who stands: the back pat with both hands, which looks like tying a ribbon on their back (anim_backpat.js). */
const PAT = { f: null, t: 0 },
  behind = (f, d) =>
    !PAT.f &&
    d > 0.05 &&
    d < 1.05 &&
    !P.air &&
    !M.hands?.held &&
    !M.hands?.seat &&
    !f.p.sit &&
    !(f.rt > 0) &&
    f.o.pose !== 'sleep' &&
    ((P.x - f.x) * Math.sin(f.h) + (P.z - f.z) * Math.cos(f.h)) / d < -0.7;
function patBack(f) {
  if (!f.p || PAT.f) return;
  DANCE.id = null;
  Object.assign(PAT, { f, t: 0 });
  f.back = 0.3;
  P.v = 0;
  M.emote = 'backpat';
  M.emoteT = BACKPAT.secs;
}
function patting(dt, moved) {
  const f = PAT.f;
  if (!f) return;
  if (moved || P.air || !f.p || M.emote !== 'backpat' || M.hands?.seat) {
    PAT.f = null;
    f.back = 0;
    if (M.emote === 'backpat') M.emoteT = 0;
    return;
  }
  const t0 = PAT.t,
    k = 1 - Math.exp(-12 * dt),
    at = (s) => t0 < s && PAT.t >= s;
  PAT.t += dt;
  f.back = 0.3;
  f.stop = Math.max(f.stop, 0.5);
  P.x += (f.x - Math.sin(f.h) * BACKPAT.gap - P.x) * k;
  P.z += (f.z - Math.cos(f.h) * BACKPAT.gap - P.z) * k;
  P.h += wrap(f.h - P.h) * k;
  if (BACKPAT.thumps.some(at)) {
    sfx('drop');
    navigator.vibrate?.(20);
    if (at(BACKPAT.thumps[0])) react(f, 'startled', '', 0.35);
  }
  if (PAT.t >= BACKPAT.secs) {
    PAT.f = null;
    f.back = 0;
    M.emoteT = 0;
    f.h = Math.atan2(P.x - f.x, P.z - f.z);
    react(
      f,
      'laugh',
      pick([
        'Eh, what are you doing back there?',
        'Is there a bow on my back now?',
        'Thanks? I think?',
        'Very funny lah.',
        'Did you just gift wrap me?',
        'Okay, okay, I am awake!',
      ]),
      2,
    );
    if (!f.patted) {
      f.patted = 1;
      fx({ sanity: 3 });
    }
  }
}
/** Ragdolls (ragdoll.js). Leme lets go of his body: after a fall, or because he feels like it. */
function flop(v, secs = 1.6) {
  if (!M.leme.bones) return;
  if (M.leme.limp) {
    FALL.stun = M.emoteT = Math.max(M.emoteT, secs);
    return;
  }
  M.hands?.fling?.();
  if (M.next?.on) M.next.stand();
  DANCE.id = null;
  PAT.f = null;
  HIT.kind = null;
  M.leme.limp = limp(M.leme, { v }, ctx);
  if (FALL.on) M.leme.limp.top = Math.max(M.leme.limp.top, FALL.top + 0.9);
  M.emote = 'fall';
  FALL.stun = M.emoteT = secs;
  P.v = 0;
}
function goLimp() {
  if (M.mode !== 'walk' || M.busy || drill.on || ctx.game || M.hands?.seat || M.leme.limp || !M.leme.bones) return;
  wake();
  const air = P.air,
    up = air ? M.vy : 1.2;
  flop([Math.sin(P.h) * (P.v + 1), up, Math.cos(P.h) * (P.v + 1)], 1.4);
  sfx('hop');
}
function limping(dt) {
  // before the figure is posed
  const L = M.leme.limp;
  if (!L) return;
  if (M.emote !== 'fall') {
    M.leme.limp = null;
    return;
  }
  if (M.emoteT <= dt * 2) {
    if (L.calm || L.t > 5) {
      M.leme.limp = null;
      M.leme.rise = 0.85;
      M.leme.getup = 1.4;
      FALL.stun = 1.05;
      M.emoteT = 0;
      return;
    }
    M.emoteT = FALL.stun = dt * 3;
  }
  P.v = 0;
}
function limped() {
  const L = M.leme.limp;
  if (!L) return;
  const g = M.leme.g.position;
  P.x = g.x;
  P.z = g.z;
  P.y = Math.max(0, g.y - 0.03);
  P.h = M.leme.g.rotation.y;
  if (L.landed && !L.told) {
    L.told = 1;
    sfx('drop');
    const drop = L.top - 0.9 - P.y;
    if (drop > 1.9 && !L.hurt) {
      L.hurt = 1;
      hurt(drop);
    }
  }
  knock(L, null);
}
/** A flying body takes others with it. */
function knock(L, self) {
  if (L.speed < 2.4 || L.t < 0.08) return;
  const q = L.points[2],
    w = L.points[0];
  for (const f of folk)
    if (
      f !== self &&
      f.p &&
      !f.o.kid &&
      !f.p.limp &&
      !(f.rt > 0 && f.rp === 'fall') &&
      Math.abs(f.y - q.y) < 1.9 &&
      Math.min(Math.hypot(f.x - q.x, f.z - q.z), Math.hypot(f.x - w.x, f.z - w.z)) < 0.5
    ) {
      const d = Math.hypot(f.x - w.x, f.z - w.z) || 1,
        k = Math.min(5, L.speed * 0.9);
      topple(
        f,
        [((f.x - w.x) / d) * k, 1.2, ((f.z - w.z) / d) * k],
        pick(['Why me?!', 'Domino!', 'Eh eh eh!', 'I was just standing here!']),
      );
    }
}
function topple(f, v, text) {
  if (f.o.kid) return;
  f.push = v;
  react(f, 'fall', text, 1.8);
  f.rp = 'fall';
  f.rt = 1.8;
}
/** The people, each frame, while their bodies do what they like. true = nothing else to do for this one. */
function folkLimp(f, dt) {
  if (f.rt > 0 && f.rp === 'fall' && !f.p.limp && f.p.bones && !f.o.solid && folk.filter((q) => q.p?.limp).length < (low ? 3 : 7)) {
    f.from = f.home ?? { x: f.x, y: f.y, z: f.z, h: f.h };
    if (f.o.pose !== 'walk' && (!f.o.steer || f.o.follows?.() === false)) f.home = f.from;
    const d = Math.hypot(f.x - P.x, f.z - P.z) || 1;
    f.p.limp = limp(f.p, { v: f.push ?? [((f.x - P.x) / d) * 3.6, 1.4, ((f.z - P.z) / d) * 3.6] }, ctx);
    f.push = null;
    f.p.sit = false;
    f.back = 0;
  }
  const L = f.p.limp;
  if (!L) return false;
  f.rt -= dt;
  f.stop = 1;
  f.p.talking = false;
  if (
    f.rt <= 0 &&
    (L.t > 5 ||
      (L.calm && !folk.some((q) => q !== f && q.p?.getup > 0.8 && Math.abs(q.y - f.y) < 1 && Math.hypot(q.x - f.x, q.z - f.z) < 0.9)))
  ) {
    f.p.limp = null;
    f.p.rise = 0.85;
    f.p.getup = 1.5;
    f.rt = 0;
    f.stop = 1.7;
    f.lost = 0;
    if (Math.abs(f.y - f.from.y) > 1) f.home = f.from;
    return false;
  }
  f.rt = Math.max(f.rt, 0.01);
  f.p.step(dt, 0);
  const g = f.p.g;
  f.x = g.position.x;
  f.z = g.position.z;
  f.y = Math.max(0, g.position.y - 0.03);
  f.h = g.rotation.y;
  if (L.landed && !L.told) {
    L.told = 1;
    if (Math.hypot(f.x - P.x, f.z - P.z) < 14) sfx('drop');
  }
  knock(L, f);
  return true;
}
/** Back to where he stood or sat. */
function folkHome(f, dt) {
  const H = f.home,
    dx = H.x - f.x,
    dz = H.z - f.z,
    d = Math.hypot(dx, dz);
  f.lost = (f.lost ?? 0) + dt;
  if (f.stop > 0 || f.rt > 0 || f === M.talker) return 0;
  if (d < 0.12 || (f.lost > 14 && Math.hypot(f.x - P.x, f.z - P.z) > 9) || f.lost > 40) {
    f.x = H.x;
    f.y = H.y;
    f.z = H.z;
    f.home = null;
    f.p.sit = ['sit', 'type', 'sleep'].includes(f.o.pose);
    return 0;
  }
  const v = Math.min(1.5, d * 3 + 0.3);
  f.h += wrap(Math.atan2(dx, dz) - f.h) * Math.min(1, dt * 6);
  f.x += (dx / d) * v * dt;
  f.z += (dz / d) * v * dt;
  if (f.lost < 6 && d > 0.8) ctx.pushOut(f, f.y, 0.25);
  f.y = damp(f.y, Math.abs(H.y - f.y) > 0.8 ? f.y : Math.max(ctx.heightAt(f.x, f.z, f.y + 0.1), 0), 12, dt);
  return v;
}
/** Push and punch (anim_brawl.js): the arm goes now, whoever stands there flies when it lands. */
const HIT = { kind: null, t: 0 },
  ahead = (r) =>
    folk
      .filter((f) => f.p && !f.o.kid && !f.p.limp && Math.abs(f.y - P.y) < 1)
      .map((f) => [Math.hypot(f.x - P.x, f.z - P.z), f])
      .filter(([d, f]) => d < r && ((f.x - P.x) * Math.sin(P.h) + (f.z - P.z) * Math.cos(P.h)) / (d || 1) > 0.55)
      .sort((a, b) => a[0] - b[0])[0]?.[1];
function strike(kind) {
  if (M.mode !== 'walk' || M.busy || HIT.kind || P.air || M.leme.limp || FALL.stun > 0 || ctx.game || M.hands?.seat || M.hands?.held)
    return;
  if (drill.on) return drill.leave();
  if (M.next?.on) {
    M.next.stand();
    return;
  }
  wake();
  DANCE.id = null;
  const f = ahead(1.9);
  if (f) P.h = Math.atan2(f.x - P.x, f.z - P.z);
  Object.assign(HIT, { kind, t: 0, f });
  M.emote = kind;
  M.emoteT = (kind === 'push' ? PUSH : PUNCH).secs;
  sfx('hop');
}
function striking(dt) {
  const k = HIT.kind;
  if (!k) return;
  const D = k === 'push' ? PUSH : PUNCH,
    t0 = HIT.t;
  HIT.t += dt;
  if (M.emote !== k) {
    HIT.kind = null;
    return;
  }
  P.v *= Math.exp(-8 * dt);
  if (HIT.f && t0 < D.hit) {
    const f = HIT.f,
      d = Math.hypot(f.x - P.x, f.z - P.z),
      go = clamp(d - 0.97, -2 * dt, 5 * dt);
    if (d > 0.1) {
      P.x += ((f.x - P.x) / d) * go;
      P.z += ((f.z - P.z) / d) * go;
      ctx.pushOut(P, P.y, 0.25);
    }
  }
  if (t0 < D.hit && HIT.t >= D.hit) {
    const f = ahead(D.reach);
    if (f) {
      const s = Math.sin(P.h),
        c = Math.cos(P.h);
      topple(
        f,
        [s * D.v[0], D.v[1], c * D.v[0]],
        f.o.bump ??
          pick(
            k === 'push'
              ? ['WOI!', 'Eh! No pushing!', 'My balance!', 'Aiyoyo!']
              : f.x > 900
                ? ['OW! My glasses!', 'What did I DO?!', 'Is this how you say hello?!']
                : ['OW! My glasses!', 'What did I DO?!', 'Is this about the crit?!', 'I am telling the prof!'],
          ),
      );
      f.angry = (f.angry ?? 0) + 1;
      M.feat?.on('bump', f);
      sfx(k === 'push' ? 'drop' : 'bad');
      if (k === 'punch') sfx('drop');
      navigator.vibrate?.(k === 'push' ? 25 : 50);
    }
  }
  if (HIT.t >= D.secs) {
    HIT.kind = null;
    M.emoteT = 0;
  }
}

export { patBack, patting, flop, limping, limped, folkLimp, folkHome, ahead, striking };
Object.assign(hub, { behind, flop, goLimp, strike }); // for files that come earlier
