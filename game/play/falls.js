// Falling, hurting, jumping.
import { clamp } from '../engine/kit.js';
import * as ui from '../engine/ui.js';
import './find.js';
import { M, hub } from './state.js';
import { $, pick, save } from './week.js';
import { canvas, ctx } from './stage.js';
import { P, home } from './leme.js';
import { folk } from './nearby.js';
import { wake, sfx } from './sound.js';
import { keys } from './input.js';
import { toast, fx, fade } from './hud.js';

M.busy = false; /** Somebody reacts: a pose for a moment and a few words over the head. */
M.talker = null;
function react(f, pose, text, t = 1.6) {
  if (f.rt > 0 && pose !== 'highfive') return;
  f.rt = t;
  f.rp = pose;
  f.stop = Math.max(f.stop, t + 0.4);
  if (text) {
    M.sayer = f;
    M.saidT = Math.max(2.2, t + 0.6);
    M.chatT = 9;
    ui.bubble(text);
  }
}
/** Falling. drop = metres from the highest point. A normal jump (1.1 m) is free, two metres sting, a storey hurts, two storeys end the morning. */
const FALL = { top: 0, on: false, stun: 0, limp: 0 };
function falling(dt) {
  FALL.stun = Math.max(0, FALL.stun - dt);
  FALL.limp = Math.max(0, FALL.limp - dt);
  if (P.air) {
    FALL.top = FALL.on ? Math.max(FALL.top, P.y) : P.y;
    FALL.on = true;
  } else if (FALL.on) {
    FALL.on = false;
    hurt(FALL.top - P.y);
  }
}
function hurt(drop) {
  if (drop < 1.9 || M.busy) return;
  if (drop < (ctx.outfit?.safe?.() ?? 0)) {
    FALL.stun = 0.25;
    sfx('drop');
    toast(pick(['Rolled it off. They teach you that.', 'Knees bent, eyes up. Nothing happened.']), 2.4);
    return;
  }
  M.feat?.on('fall', drop);
  const hit = Math.round(6 + (drop - 1.9) * 9),
    out = drop > 7.5 || M.S.energy - hit <= 2;
  M.S.falls = (M.S.falls ?? 0) + 1;
  P.v = 0;
  keys.clear();
  sfx('drop');
  setTimeout(() => sfx('bad'), 90);
  navigator.vibrate?.(out ? [60, 40, 120] : 60);
  M.emote = 'fall';
  FALL.stun = M.emoteT = out ? 9 : drop > 3.4 ? 2 : 1.3;
  hub.flop([Math.sin(P.h) * 2.4, Math.min(3.4, 1 + drop * 0.35), Math.cos(P.h) * 2.4], M.emoteT);
  const F = $('#flash');
  F.animate(
    [
      { background: '#c8402c', opacity: 0.6 },
      { background: '#c8402c', opacity: 0 },
    ],
    650,
  );
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    canvas.animate(
      [0, 9, -7, 5, -3, 0].map((y) => ({ transform: `translateY(${y}px)` })),
      380,
    );
  for (const f of folk)
    if (f.p && Math.hypot(f.x - P.x, f.z - P.z) < 9 && Math.abs(f.y - P.y) < 2) {
      react(f, 'startled', pick(['WAH. You okay?!', 'Eh! Somebody fell down!', 'Use the stairs lah!']), 2);
      break;
    }
  if (!out) {
    fx({ energy: -hit, sanity: -Math.round(hit / 3) });
    if (drop > 3.4) FALL.limp = 14 + drop * 2;
    toast(
      `${drop.toFixed(1)} m. ${pick(drop > 3.4 ? ['Your ankle files a complaint. Walk it off.', 'You land like a dropped model. Limping now.'] : ['Ow. Knees.', 'That was higher than it looked.'])}`,
      3.5,
    );
    save();
    return;
  }
  M.busy = true;
  setTimeout(async () => {
    try {
      await fade(() => {
        M.S.min += 150;
        M.S.energy = 30;
        fx({ sanity: -12, cash: -Math.min(5, M.S.cash) });
        FALL.stun = M.emoteT = 0;
        FALL.limp = 40;
        home();
        M.at.set(P.x, P.y + 1.6, P.z);
        M.lightT = 0;
      });
      toast(
        `${drop.toFixed(1)} m. You wake up in your bed with a plaster on your nose. Two and a half hours and the clinic fee are gone.`,
        7,
      );
      save();
    } finally {
      M.busy = false;
    }
  }, 1300);
}
function jump() {
  if (M.mode !== 'walk' || M.busy) return;
  if (hub.drill.on) return hub.drill.leave();
  if (M.next?.stand()) return;
  if (ctx.game?.jump) return ctx.game.jump();
  if (ctx.game?.still || P.air || FALL.stun > 0) return;
  if (M.hands?.seat) return M.hands.stand();
  if (M.hands?.held?.mass > 9) return;
  wake();
  M.vy = (M.S.energy < 10 || FALL.limp > 0 ? 3.6 : 5.7) * (ctx.outfit?.jump?.() ?? 1);
  P.air = true;
  M.feat?.on('jump');
  M.S.energy = clamp(M.S.energy - 0.15, 0, 100);
  sfx('hop');
}

export { react, FALL, falling, hurt, jump };
Object.assign(hub, { FALL, jump }); // for files that come earlier
