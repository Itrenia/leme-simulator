// Walking: speed, steps, stairs, walls, sitting.
import { clamp } from '../engine/kit.js';
import './map.js';
import { M } from './state.js';
import { V, damp, wrap, pick } from './week.js';
import { ctx } from './stage.js';
import { P } from './leme.js';
import { folk } from './nearby.js';
import { sfx } from './sound.js';
import { keys, stick, look } from './input.js';
import { toast, fx, pass, fade } from './hud.js';
import { react, FALL, falling } from './falls.js';
import { drill, dancing } from './emotes.js';
import { patting, flop, limping, limped, striking } from './touch.js';
import { night } from './tasks.js';

// ---- walking
let land = 0;
M.emote = 'wave';
M.emoteT = 0;
M.dist = 6;
M.vy = 0;
let foot = 0;
M.at = V(P.x, 1.5, P.z);
M.chatT = 4;
M.saidT = 0;
M.sayer = null;
let frames = 0;
let slow = 0;
M.mapT = 0;
function walk(dt) {
  let x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stick.x,
    y = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) + stick.y;
  const m =
      drill.hold(Math.hypot(x, y) > 0.2) || ctx.game?.still
        ? 0
        : M.hands && !M.hands.legs(dt, x, y, Math.min(1, Math.hypot(x, y)))
          ? 0
          : Math.min(1, Math.hypot(x, y)),
    runs = keys.has('ShiftLeft') || keys.has('ShiftRight') || stick.run,
    top =
      (M.next?.speed(runs, m, dt, M.S, P, stick) ?? (runs ? 6.6 : 3.4)) *
      (FALL.stun > 0 ? 0 : FALL.limp > 0 ? 0.55 : 1) *
      (M.S.energy < 15 ? 0.6 : 1) *
      (M.hands?.slow ?? 1);
  let want = 0;
  if (m > 0.12) {
    const a = Math.atan2(-x, -y) + M.yaw;
    P.h += wrap(a - P.h) * (1 - Math.exp(-(P.v > 4.6 ? 8 : 12) * dt));
    want = top * m * (Math.abs(wrap(a - P.h)) > 1.6 ? 0.35 : 1);
    if (M.dragT > 0.8 && look.id < 0) M.yaw += clamp(wrap(P.h - M.yaw), -0.7, 0.7) * dt * (y > 0.3 ? 0 : Math.abs(x) > 0.92 ? 0.45 : 0.9);
  }
  M.dragT += dt;
  P.v = damp(P.v, want, want > P.v ? 5 : 9, dt);
  const ox = P.x,
    oz = P.z;
  P.x += Math.sin(P.h) * P.v * dt;
  P.z += Math.cos(P.h) * P.v * dt;
  for (const f of folk)
    if (f.p && Math.abs(f.y - P.y) < 1) {
      const dx = P.x - f.x,
        dz = P.z - f.z,
        d = Math.hypot(dx, dz);
      if (d < 0.6 && P.v > 4.6 && !f.o.kid && !(f.rt > 0) && f.o.pose !== 'sleep') {
        const hard = P.v > 6 && !f.p.sit,
          fast = P.v;
        if (hard) f.push = [Math.sin(P.h) * fast * 0.7, 1.8, Math.cos(P.h) * fast * 0.7];
        react(
          f,
          f.p.sit ? 'angry' : hard ? 'fall' : 'startled',
          f.o.bump ??
            pick(
              hard
                ? f.x > 900
                  ? ["Aiyo! Walk, don't run!", 'Oi! No running here!']
                  : ['Oi! My model!', "Aiyo! Walk, don't run!", 'Ow. Crit is not today, right?']
                : f.x > 900
                  ? ['Eh, careful!', 'Sorry sorry.']
                  : ['Eh, careful!', 'Sorry sorry.', 'Watch the tube lah.'],
            ),
          hard ? 2.6 : 1.4,
        );
        f.angry = (f.angry ?? 0) + 1;
        M.feat?.on('bump', f);
        if (hard) {
          fx({ sanity: -3 });
          P.v *= 0.2;
          if (fast > 8.4) flop([Math.sin(P.h) * fast * 0.55, 2.2, Math.cos(P.h) * fast * 0.55], 1.3);
        }
        sfx('bad');
      }
      if (d < 0.55 && d > 0.01) {
        P.x += (dx / d) * (0.55 - d);
        P.z += (dz / d) * (0.55 - d);
      }
    }
  if (!ctx.game?.float && (M.hands?.free ?? true)) {
    M.hands?.body(dt);
    ctx.pushOut(P, P.y, 0.3);
    ctx.pushOut(P, P.y, 0.3);
  }
  if (P.x > 900) {
    P.x = clamp(P.x, 1690, 2150);
    P.z = clamp(P.z, -250, 135);
  } else {
    P.x = clamp(P.x, -262, 380);
    P.z = clamp(P.z, -285, 205);
    ctx.edge?.(P); /* and not up to the painted skyline: city.js */
  }
  {
    const h = ctx.heightAt(P.x, P.z, P.y);
    if (ctx.game?.float || M.leme.limp) {
      M.vy = 0;
      P.air = FALL.on = false;
    } else if (M.vy > 0 || P.air) /* in the air until one lands, also on something higher than the take-off */ {
      M.vy -= 15 * dt;
      P.y += M.vy * dt;
      if (M.vy <= 0 && P.y <= h) {
        P.y = h;
        M.vy = 0;
        P.air = false;
        land = 0.18;
        sfx('step');
        navigator.vibrate?.(12);
        for (const f of folk)
          if (f.p && Math.hypot(f.x - P.x, f.z - P.z) < 1.3 && Math.abs(f.y - P.y) < 1)
            react(f, 'startled', pick(['Wah!', 'Eh, steady!', 'You scared me sia.', 'Is this for a jury?']));
      }
    } else if (h > P.y - 0.7) {
      P.y = damp(P.y, h, 18, dt);
      if (Math.abs(P.y - h) < 0.01) P.y = h;
      M.vy = 0;
      P.air = false;
    } else {
      P.air = true;
      M.vy = Math.min(M.vy, 0) - 14 * dt;
      P.y = Math.max(h, P.y + M.vy * dt);
    }
  }
  falling(dt);
  dancing(dt, m > 0.12);
  patting(dt, m > 0.12);
  striking(dt);
  limping(dt);
  land -= dt;
  M.leme.pose = ctx.game?.pose ? ctx.game.pose : P.air ? 'jump' : M.emoteT > 0 ? M.emote : (M.hands?.pose() ?? 'stand');
  if (M.hands) M.leme.sit = M.hands.sitting;
  M.next?.figure(M.leme, dt, P);
  M.emoteT -= dt;
  const real = Math.hypot(P.x - ox, P.z - oz) / dt;
  M.leme.g.position.set(P.x, P.y + 0.03, P.z);
  M.leme.g.rotation.y = P.h + (M.leme.spin ?? 0);
  M.leme.step(dt, Math.min(P.v, real + 0.3));
  limped();
  if (!M.leme.limp) M.hands?.figure(M.leme, dt);
  M.feat?.figure(M.leme, dt);
  ctx.game?.figure?.(M.leme, dt);
  ctx.figure?.(M.leme, dt);
  drill.figure(M.leme, dt);
  foot += Math.min(real, 8) * dt;
  if (foot > (M.next?.stride || (runs ? 1.5 : 0.95))) {
    foot = 0;
    if (!M.next?.quiet) sfx('step');
  }
  M.S.min += dt * 1.25;
  M.S.energy = clamp(M.S.energy - dt * (ctx.outfit?.night?.() ?? 1) * (0.055 + (runs && m > 0.1 ? 0.1 : 0)), 0, 100);
  if (M.S.sanity <= 3) {
    M.S.sanity = 25;
    fade(() => pass(60, false));
    toast('You lay face down on the grass for an hour. Better now.', 4);
  }
  if (M.S.min >= 26 * 60 && !M.busy && !ctx.game) {
    M.busy = true;
    night(true).finally(() => (M.busy = false));
  }
}

export { walk };
