// The camera behind, in front or through the eyes.
import { U, clamp } from '../engine/kit.js';
import * as PLAN from '../engine/plan.js';
import './people.js';
import { M } from './state.js';
import { damp, touch } from './week.js';
import { camera, ctx } from './stage.js';
import { P } from './leme.js';
import { drill } from './emotes.js';

const LEAN = { x: 0, y: 0, z: 0 };
let dine = 0,
  denOn = null;
function view(dt) {
  const port = innerHeight > innerWidth;
  if (M.mode === 'title' || (M.mode === 'menu' && M.titleOn)) {
    const t = U.time.value * 0.045 + 0.55;
    camera.fov = port ? 66 : 50;
    camera.position.set(-10 + Math.sin(t) * 120, 42 + Math.sin(t * 0.7) * 12, 30 + Math.cos(t) * 125);
    camera.lookAt(port ? -20 : -32, port ? 22 : 14, -5);
    return;
  }
  if (M.decor) return M.decor.view(camera);
  if (M.feat?.view(dt)) return;
  camera.fov = damp(camera.fov, (port ? 78 : 56) + (P.v > 4.5 ? 5 : 0) + (M.next?.fast ?? 0) * 10, 4, dt);
  const ceil = ctx.ceilAt(P.x, P.z, P.y),
    roof = ceil < P.y + 6,
    full = roof ? (port ? 3.9 : 3.4) : port ? 6.6 : 5.6,
    tip = M.pitch + (port ? 0.07 : 0),
    meal =
      touch &&
      M.hands?.seat &&
      [...(ctx.meals?.foods ?? [])].some(
        (f) => !f.gone && Math.hypot(f.at.x - P.x, f.at.z - P.z) < 1.1 && Math.abs(f.at.y - P.y - 0.8) < 0.4,
      );
  dine = damp(dine, meal ? 1 : 0, 4, dt);
  const pi = Math.min(tip, roof ? 0.42 : 9, M.next?.tilt ?? 9) + dine * clamp(1.1 - Math.min(tip, roof ? 0.42 : 9), 0, 0.8);
  /* upright phone: wider, higher, further back */ M.hands?.lean(M.yaw, LEAN);
  if (dine > 0.01) {
    LEAN.x += Math.sin(P.h) * 0.5 * dine;
    LEAN.z += Math.cos(P.h) * 0.5 * dine;
  }
  /* on a phone one looks over his shoulder at the plate */ M.at.x = damp(M.at.x, P.x + LEAN.x, 14, dt);
  M.at.z = damp(M.at.z, P.z + LEAN.z, 14, dt);
  M.at.y = damp(M.at.y, P.y + LEAN.y + (roof ? 1.45 : 1.65) - drill.low * 1.05 - (M.next?.low ?? 0), 16, dt);
  const cp = Math.cos(pi),
    dx = -Math.sin(M.yaw) * cp,
    dy = Math.sin(pi),
    dz = -Math.cos(M.yaw) * cp;
  const far = (M.hands?.dist(full) ?? full) * (1 - 0.3 * drill.low);
  let d = 0.4,
    soft = false;
  const den = ctx.dens?.find(
      (q) =>
        Math.abs(q.y - P.y) < 1.2 &&
        PLAN.inside(q.keep, M.at.x, M.at.z) &&
        (q === denOn || PLAN.inside(q.from, M.at.x, M.at.z) || PLAN.inside(q.keep, camera.position.x, camera.position.z)),
    ) /* a small room with an open door (hostelroom.js): from well inside it the camera does not back out into the corridor, and once it is in the room it stays in as long as the player does */,
    door = ceil < P.y + 3.2 ? P.y + 2.05 : 1e9;
  denOn = den ?? null;
  /* small rooms: below the door frames, or one looks at the wall above the door */ for (; d < far; d += 0.22) {
    const sy = Math.min(door, M.at.y + dy * d);
    if (den && !PLAN.inside(den.keep, M.at.x + dx * d, M.at.z + dz * d)) {
      soft = true;
      break;
    }
    if (sy > Math.min(ceil, ctx.ceilAt(M.at.x + dx * d, M.at.z + dz * d, P.y)) - 0.25 || ctx.blocked(M.at.x + dx * d, sy, M.at.z + dz * d))
      break;
  }
  M.dist =
    d < M.dist
      ? soft
        ? damp(M.dist, Math.max(0.3, d - 0.25), 18, dt) /* an open door is no wall: glide in */
        : Math.min(damp(M.dist, Math.max(0.3, d - 0.25), 26, dt), Math.max(0.3, d - 0.22)) /* never a frame behind the wall */
      : damp(M.dist, Math.max(0.3, d < far ? d - 0.25 : far - 0.1), 3, dt);
  camera.position.set(M.at.x + dx * M.dist, Math.max(P.y + 0.35, Math.min(door, M.at.y + dy * M.dist)), M.at.z + dz * M.dist);
  camera.lookAt(M.at.x, M.at.y + 0.05, M.at.z);
  M.hands?.dolly(camera);
  ctx.game?.view?.(camera, dt, M.yaw);
  M.leme.g.visible =
    M.dist > 1.0 &&
    Math.hypot(camera.position.x - P.x, camera.position.y - P.y - 1.55, camera.position.z - P.z) >
      (M.leme.g.visible ? 0.8 : 0.95) /* a head that fills the screen is cut open by the camera */ &&
    !M.hands?.hides &&
    !drill.on;
  ctx.look?.(camera, dt, M.leme.g); /* a machine one stands at may borrow the camera: fablab_work.js */
}

export { view };
