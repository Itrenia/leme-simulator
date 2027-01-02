// People near the player: who gets a body, where they walk, what they say in passing.
import { U, clamp } from '../engine/kit.js';
import * as ui from '../engine/ui.js';
import './walk.js';
import { M } from './state.js';
import { person, V, wrap, pick, low } from './week.js';
import { scene, camera, ctx, pic } from './stage.js';
import { P } from './leme.js';
import { folk, CATS } from './nearby.js';
import { folkLimp, folkHome } from './touch.js';

function tick(dt) {
  for (const f of ctx.updates.slice(0, M.upTo ?? undefined))
    // not those of a room that is half built
    try {
      f(dt, U.time.value, P, M.S);
    } catch (e) {
      console.error('update:', e.stack ?? e);
      ctx.updates.splice(ctx.updates.indexOf(f), 1);
      if (M.upTo) M.upTo--;
    }
} // one broken thing must not stop the game
let queue = [];
function others(dt) {
  const h = M.S.min / 60,
    cx = camera.position.x,
    cz = camera.position.z,
    lim = low ? 8 : 16;
  if ((M.folkT -= dt) < 0) {
    M.folkT = 0.5;
    const want = folk
      .filter((f) => h >= f.o.hours[0] && h < f.o.hours[1] && Math.abs(f.y - P.y) < 6)
      .map((f) => [Math.hypot(f.x - P.x, f.z - P.z), f])
      .filter((q) => q[0] < (q[1].p ? 50 : 46))
      .sort((a, b) => a[0] - b[0] + (b[1].p ? 2 : 0) - (a[1].p ? 2 : 0)) // who is there stays a little longer: nobody flickers at the edge
      .filter(
        (
          (n) => (q) =>
            q[1].o.crowd || n++ < lim
        )(0),
      )
      .map((q) => q[1]);
    /* the crowd's own few (dress_crowd.js) do not take a place from the cast */ for (const f of folk) {
      if (!want.includes(f) && f.p) {
        const q = f.home ?? (f.p.limp ? f.from : null);
        if (q) {
          f.x = q.x;
          f.y = q.y;
          f.z = q.z;
          f.h = q.h;
        }
        f.home = f.push = null;
        f.rt = 0;
        scene.remove(f.p.g);
        f.p.g.traverse((m) => m.geometry?.dispose());
        f.p = null;
      }
    }
    queue = want.filter((f) => !f.p);
  }
  // one body a frame, the nearest first: a body takes about 5 ms to make
  const f = queue.shift();
  if (f && !f.p) {
    f.p = person(f.o.look);
    f.p.g.position.set(f.x, f.y + 0.03, f.z);
    f.p.g.rotation.y = f.h;
    f.p.g.userData.live = true;
    if (low) f.p.g.traverse((m) => (m.castShadow = false));
    f.p.pose = f.o.pose;
    f.p.sit = ['sit', 'type', 'sleep'].includes(f.o.pose);
    scene.add(f.p.g);
  }
  for (const f of folk) {
    if (!f.p || folkLimp(f, dt)) continue;
    let v = 0;
    f.back = Math.max(0, (f.back ?? 0) - dt);
    const own = f.home ? folkHome(f, dt) : f.back > 0 ? 0 : f.o.steer?.(f, dt, P);
    if (own !== undefined) v = own;
    else if (f.o.pose === 'walk' && f.o.path?.length > 1) {
      const A = f.o.path,
        b = A[(f.k + 1) % A.length],
        dx = b[0] - f.x,
        dz = b[1] - f.z,
        d = Math.hypot(dx, dz),
        close = Math.hypot(P.x - f.x, P.z - f.z) < 1.1;
      if (d < 0.4) f.k = (f.k + 1) % A.length;
      else if (!close && f.stop <= 0) {
        v = f.o.speed ?? 1.25;
        f.x += (dx / d) * v * dt;
        f.z += (dz / d) * v * dt;
      }
      f.h += wrap((v ? Math.atan2(dx, dz) : Math.atan2(P.x - f.x, P.z - f.z)) - f.h) * Math.min(1, dt * 5);
    } else if (f.stop <= 0 && f !== M.sayer) f.h += wrap((f.o.h ?? 0) - f.h) * Math.min(1, dt * 3);
    f.stop -= dt;
    const seat = f.p.sit ? (f.o.seat ?? 0.45) - 0.78 : 0;
    f.p.g.position.set(f.x, f.y + 0.03 + seat, f.z);
    f.p.g.rotation.y = f.h + (f.p.spin ?? 0);
    f.rt = Math.max(0, (f.rt ?? 0) - dt);
    f.p.pose = f.rt > 0 ? f.rp : f.home ? 'stand' : f.o.pose;
    f.p.talking = f === M.sayer || f === M.talker;
    const pd = Math.hypot(P.x - f.x, P.z - f.z);
    f.p.lookAt = pd < 5 && !(f.back > 0) && f.o.pose !== 'sleep' ? clamp(wrap(Math.atan2(P.x - f.x, P.z - f.z) - f.h), -1.1, 1.1) : 0;
    f.p.step(dt, v);
  }
  const t = U.time.value;
  CATS.forEach((c, i) => {
    if (ctx.stepCat?.(c, i, dt, t, P)) return;
    c.hop = Math.max(0, (c.hop ?? 0) - dt * 1.6);
    c.m.position.y = c.y + 0.05 + Math.abs(Math.sin(c.hop * 6)) * 0.12 * c.hop;
    const d = Math.hypot(P.x - c.x, P.z - c.z),
      h = d < 7 ? Math.atan2(P.x - c.x, P.z - c.z) : Math.sin(t * 0.2 + i * 2) * 1.5;
    c.m.rotation.y += wrap(h - c.m.rotation.y) * dt * 2;
  });
  tick(dt);
  {
    const L = [];
    if (M.leme.g.visible && !P.air) L.push([P.x, P.y, P.z, 0.36]);
    for (const f of folk) if (f.p && L.length < 24) L.push([f.x, f.y, f.z, f.p.sit ? 0.42 : 0.36]);
    for (const q of CATS) if (L.length < 24 && Math.abs(q.x - P.x) + Math.abs(q.z - P.z) < 30) L.push([q.x, q.y, q.z, 0.26]);
    pic.feet(L);
  }
}
function chat(dt) {
  M.chatT -= dt;
  M.saidT -= dt;
  if (M.saidT <= 0 && M.sayer) {
    M.sayer = null;
    ui.bubble(null);
  }
  if (M.chatT <= 0 && !M.sayer) {
    M.chatT = 5;
    const all = folk
      .filter((f) => f.p && f.o.lines.length && f.o.pose !== 'sleep' && Math.abs(f.y - P.y) < 1.5)
      .map((f) => [Math.hypot(P.x - f.x, P.z - f.z), f])
      .filter((q) => q[0] < 7.5)
      .sort((a, b) => a[0] - b[0]);
    if (all.length) {
      M.sayer = all[0][1];
      if (M.sayer.o.pose === 'walk') M.sayer.stop = 2.6;
      M.saidT = 3.6;
      M.chatT = 11;
      ui.bubble(pick(M.sayer.o.lines));
    }
  }
  if (M.sayer) {
    const v = V(M.sayer.x, M.sayer.y + (M.sayer.p?.sit ? 1.5 : 2.0), M.sayer.z).project(camera);
    const on = v.z < 1 && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.9;
    ui.bubble.at(on ? (v.x / 2 + 0.5) * innerWidth : null, (0.5 - v.y / 2) * innerHeight);
  }
}

export { tick, others, chat };
