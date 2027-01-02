// Bicycles one can really ride. Racks, riding, falling off, pushing, other riders. The model is in bikes_model.js, the movement in anim_bike.js, the skeleton work in bikes_rig.js.
// Uses ctx.game (the hook for sports and toys in main.js) while somebody rides. Another module can offer more places in racks: (ctx.bikeSlots ??= []).push([x, z, heading, y]) before this one runs.
import { KINDS, shape, parked, makeBike, bikeMaterial, forget, NIGHT } from './bikes_model.js';
import * as A from '../../body/anim_bike.js';
import { put, sizeOf } from './bikes_rig.js';
import { others } from './bikes_folk.js';
import { bikeSound } from './bikes_sound.js';
import * as ui from '../../engine/ui.js';
export const part = { kind: 'place', order: 80, title: 'the bicycle racks', weight: 2, first: true };
const { sin, cos, PI, max, min, abs, hypot, atan2, exp, sign } = Math,
  wrap = (a) => atan2(sin(a), cos(a)),
  clamp = (v, a, b) => min(b, max(a, v)),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)),
  FALLEN = 1.2,
  STOOD = 0.085,
  KN = Object.keys(KINDS);
const COLOURS = [
  ['#c8402c', 'red'],
  ['#2f7a5b', 'green'],
  ['#2f6fb0', 'blue'],
  ['#e0a21e', 'yellow'],
  ['#e9e6dd', 'white'],
  ['#33373c', 'black'],
  ['#e4714e', 'orange'],
  ['#7a5aa6', 'purple'],
];

export default async function (ctx, { T, PLAN }) {
  const { scene, low } = ctx,
    HI = low ? 1 : 2,
    V = (x, y, z) => new T.Vector3(x, y, z),
    sound = bikeSound(() => (S?.mute || document.hidden ? 0 : ui.settings.sound / 120));
  let S = null,
    api = null,
    P = null;
  const list = [],
    add = (o) => {
      const b = { id: list.length, fallen: false, fixed: false, y: 0, lean: 0.045, inRack: true, unlocked: false, ...o };
      b.home = { x: b.x, y: b.y, z: b.z, h: b.h, lean: b.lean };
      list.push(b);
      return b;
    },
    kindAt = (i) => KN[[0, 2, 0, 1, 3, 0, 2, 3, 1, 0, 2][i % 11]],
    colAt = (i) => COLOURS[(i * 5 + (i % 3)) % 8];
  // ---------------------------------------------------------------- where they stand
  const room = (x, z, h, s) => {
    let free = 0;
    for (const d of [1.7, 2.3, 3]) {
      const q = { x: x + sin(h) * d * s, z: z + cos(h) * d * s },
        a = q.x,
        b = q.z;
      ctx.pushOut(q, 0, 0.35);
      if (hypot(q.x - a, q.z - b) < 0.05) free++;
    }
    const w = ctx.land?.onWalk?.(x + sin(h) * 2 * s, z + cos(h) * 2 * s, 0) ? 1.5 : 0;
    return free + w;
  };
  // the racks of landscape.js [x, z, turn, places, painted ones] and the one under the roof at the station (city.js): their painted bicycles are taken out of the meshes, the racks stay
  // the rack by the campus road north stood in the lane: hoops, painted bicycles and solid go onto the verge together
  const RK = PLAN.w(424, 325.5),
    RD = [2, -4.2];
  {
    const c = cos(0.1),
      s = sin(0.1),
      inR = (x, z) => {
        const dx = x - RK[0],
          dz = z - RK[1];
        return Math.abs(c * dx - s * dz) < 3.3 && Math.abs(s * dx + c * dz) < 1.15;
      };
    let moved = 0;
    for (const o of scene.children) {
      const p = o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry?.attributes?.position;
      if (!p || !p.array?.length || !o.geometry.attributes.color || o.matrixWorld.elements[12] || o.rotation.y) continue;
      let top = false;
      for (let i = 0; i < p.count && !top; i++) {
        const y = p.getY(i);
        if (y > 0.78 && y < 0.84 && inR(p.getX(i), p.getZ(i))) top = true;
      }
      if (!top) continue;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        if (y > 1.12 || y < -0.01) continue;
        const x = p.getX(i),
          z = p.getZ(i);
        if (inR(x, z)) {
          p.setXYZ(i, x + RD[0], y, z + RD[1]);
          moved++;
        }
      }
      p.needsUpdate = true;
    }
    if (moved) {
      for (const q of ctx.solids)
        if (q.y1 === 1.05 && Math.abs((q.b[0] + q.b[1]) / 2 - RK[0]) < 0.1 && Math.abs((q.b[2] + q.b[3]) / 2 - RK[1]) < 0.1) {
          ctx.moveSolid(
            q,
            q.poly.map(([x, z]) => [x + RD[0], z + RD[1]]),
          );
          break;
        }
      RK[0] += RD[0];
      RK[1] += RD[1];
    }
  }
  const slots = [...(ctx.bikeSlots ?? [])],
    boxes = [];
  for (const [x, z, r, n, m] of [
    [...RK, 0.1, 8, 5],
    [...PLAN.w(446, 477.6), 0.05, 6, 5],
    [122.3, -99.9, 0.78, 7, 4],
  ])
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 0.75,
        X = x + cos(r) * o,
        Z = z - sin(r) * o;
      slots.push([X + cos(r) * 0.17, Z - sin(r) * 0.17, r + PI]);
      if (i < m) boxes.push({ x: X, z: Z, c: cos(r), s: sin(r), x0: -0.16, x1: 0.5, z0: -0.98, z1: 0.98, a: -0.03, b: 0.03, y: 0.83 });
    }
  {
    const r = -0.5,
      c = cos(r),
      s = sin(r);
    for (let i = 0; i < 15; i++) {
      if ([3, 8, 12].includes(i)) continue;
      const a = -5.7 + i * 0.81,
        X = -199.5 + c * a,
        Z = 30.5 - s * a;
      slots.push([X + s * -0.1, Z + c * -0.1, r + PI, 0.055]);
      boxes.push({ x: X, z: Z, c, s, x0: -0.3, x1: 0.3, z0: -1.05, z1: 0.95, a: -0.235, b: -0.165, y: 0.8 });
    }
  }
  const v0 = V(0, 0, 0),
    wipe = (o) => {
      const g = o.geometry,
        p = g?.attributes?.position,
        ix = g?.index;
      if (!p || !ix || o.isInstancedMesh || o.isSkinnedMesh || !p.array.length || !g.attributes.color) return;
      g.boundingBox ?? g.computeBoundingBox();
      const B = g.boundingBox,
        L = boxes.filter((b) => b.x > B.min.x - 1 && b.x < B.max.x + 1 && b.z > B.min.z - 1 && b.z < B.max.z + 1);
      if (!L.length || o.matrixWorld.elements[12] || o.rotation.y) return;
      const n = p.count,
        in1 = new Int16Array(n),
        hoop = new Uint8Array(n),
        near2 = [
          min(...L.map((b) => b.x)) - 2,
          max(...L.map((b) => b.x)) + 2,
          min(...L.map((b) => b.z)) - 2,
          max(...L.map((b) => b.z)) + 2,
        ];
      let any = 0;
      for (let i = 0; i < n; i++) {
        v0.fromBufferAttribute(p, i);
        if (v0.y > 1.12 || v0.y < 0.004 || v0.x < near2[0] || v0.x > near2[1] || v0.z < near2[2] || v0.z > near2[3]) continue;
        for (let k = 0; k < L.length; k++) {
          const b = L[k],
            dx = v0.x - b.x,
            dz = v0.z - b.z,
            u = b.c * dx - b.s * dz,
            w = b.s * dx + b.c * dz;
          if (u > b.x0 && u < b.x1 && w > b.z0 && w < b.z1) {
            in1[i] = 1;
            any++;
            if (u > b.a && u < b.b && v0.y < b.y) hoop[i] = 1;
            break;
          }
        }
      }
      if (!any) return;
      const a = ix.array;
      let cut = 0;
      for (let i = 0; i + 2 < a.length; i += 3) {
        const A1 = a[i],
          B1 = a[i + 1],
          C1 = a[i + 2];
        if (in1[A1] && in1[B1] && in1[C1] && !(hoop[A1] && hoop[B1] && hoop[C1])) {
          a[i + 1] = a[i + 2] = A1;
          cut++;
        }
      }
      if (cut) ix.needsUpdate = true;
      wiped += cut;
    };
  let wiped = 0;
  for (const o of [...scene.children]) if (o.isMesh) wipe(o);
  ctx.bikesWiped = wiped;
  slots.forEach(([x, z, h, y = 0], i) => {
    if (i % 7 === 5) return;
    const back = room(x, z, h, -1),
      front = room(x, z, h, 1),
      [c, cn] = colAt(i);
    if (front > back) h += PI;
    /* the back wheel looks to the side one walks on */ add({
      x: x + sin(h) * 0.05,
      z: z + cos(h) * 0.05,
      y,
      h: wrap(h + ((i % 3) - 1) * 0.035),
      kind: kindAt(i),
      c,
      cn,
      lean: i % 2 ? 0.05 : -0.04,
    });
  });
  // the two-storey racks at the sports centre: its simple bicycles make room for these
  let old = null,
    OB = -1,
    repair = null,
    teal = null;
  {
    const m0 = new T.Matrix4(),
      p = V(0, 0, 0),
      q = new T.Quaternion(),
      s = V(1, 1, 1),
      e = new T.Euler(),
      C = new T.Color();
    const src = PLAN.centre(PLAN.SRC.outer);
    old =
      scene.children.find((o) => {
        if (!o.isInstancedMesh || !o.instanceColor || o.count < 12 || !o.material.userData.painted) return false;
        o.getMatrixAt(0, m0);
        p.setFromMatrixPosition(m0);
        return hypot(p.x - src[0], p.z - src[1]) < 95;
      }) ?? null;
    if (old) {
      OB = old.count - 2;
      const zero = new T.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < old.count; i++) {
        old.getMatrixAt(i, m0);
        m0.decompose(p, q, s);
        e.setFromQuaternion(q, 'YXZ');
        old.getColorAt(i, C);
        const b = add({
          x: p.x,
          z: p.z,
          y: p.y,
          h: wrap(e.y + PI / 2),
          kind: i === OB ? 'city' : i === OB + 1 ? 'mtb' : kindAt(i + 3),
          c: i === OB ? '#3f9fae' : '#' + C.getHexString(),
          cn: i === OB ? 'teal' : null,
          lean: i === OB ? STOOD : 0.03,
          fixed: p.y > 0.2 || i === OB + 1,
        });
        if (i === OB) {
          teal = b;
          b.inRack = false;
          b.tag = true;
        } else if (i === OB + 1) {
          repair = b;
          b.lean = 0;
        } else {
          const w = colAt(i + 2);
          b.c = w[0];
          b.cn = w[1];
        }
        old.setMatrixAt(i, zero);
      }
      old.instanceMatrix.needsUpdate = true;
    }
  }
  await ctx.breath?.();

  // ---------------------------------------------------------------- drawing those that stand still: near, middle, far
  const mat = bikeMaterial(),
    SETS = [];
  for (const kind of KN)
    for (const [q, most, to] of low
      ? [
          [1, 7, 9],
          [0, 90, 62],
        ]
      : [
          [2, 5, 6.5],
          [1, 40, 30],
          [0, 160, 120],
        ]) {
      const g = parked(kind, q),
        m = new T.InstancedMesh(g, mat, most);
      m.count = 0;
      m.visible = false;
      m.frustumCulled = false;
      m.castShadow = q > 0 && !low;
      m.receiveShadow = q > 0;
      m.userData.live = true;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(most * 3), 3);
      m.name = `bikes ${kind} ${q}`;
      scene.add(m);
      SETS.push({ kind, q, most, to, m, i: 0 });
      await ctx.breath?.();
    }
  const mm = new T.Matrix4(),
    pp = V(0, 0, 0),
    qq = new T.Quaternion(),
    ee = new T.Euler(0, 0, 0, 'YXZ'),
    one = V(1, 1, 1),
    cc = new T.Color(),
    eye = V(0, 0, 0);
  let sortT = 0;
  const solids = new Map();
  function sort(x, y, z) {
    for (const s of SETS) s.i = 0;
    const L = [];
    for (const b of list) {
      if (b.busy) continue;
      const d = hypot(b.x - x, b.z - z, (b.y - y) * 1.5);
      if (d < 125) L.push([d, b]);
    }
    L.sort((a, b) => a[0] - b[0]);
    let near = 0;
    for (const [d, b] of L) {
      for (const s of SETS) {
        if (s.kind !== b.kind || d > s.to || s.i >= s.most || (s.q === HI && ++near > (low ? 7 : 5))) continue;
        mm.compose(pp.set(b.x, b.y, b.z), qq.setFromEuler(ee.set(b.pitch ?? 0, b.h, -b.lean)), one);
        s.m.setMatrixAt(s.i, mm);
        s.m.setColorAt(s.i, cc.set(b.c));
        s.i++;
        break;
      }
    }
    for (const s of SETS) {
      if (s.m.count !== s.i) s.m.count = s.i;
      s.m.visible = s.i > 0;
      if (s.i) {
        s.m.instanceMatrix.needsUpdate = s.m.instanceColor.needsUpdate = true;
      }
    }
  }
  /** Those left standing about can be bumped into. */
  const body = (b) => {
    const s = solids.get(b);
    if (b.inRack || b.busy || b.fallen) {
      if (s) ctx.moveSolid(s, null);
      return;
    }
    const c = cos(b.h),
      n = sin(b.h),
      q = (a, d) => [b.x + c * a + n * d, b.z - n * a + c * d],
      poly = [q(-0.12, -0.85), q(0.16, -0.85), q(0.16, 0.85), q(-0.12, 0.85)];
    if (s) ctx.moveSolid(s, poly);
    else solids.set(b, ctx.solid(poly, b.y, b.y + 0.95, false));
  };
  forget();

  // ---------------------------------------------------------------- the one that is ridden
  let R = null;
  /* { b, m (the moving model), G, phase, u, ... } */ const mat4 = new T.Matrix4(),
    hold = new Map(),
    keys = new Set(),
    wide = { k: 0, fov: 0, roll: 0, at: 0, mine: null, free: 9 },
    inp = { x: 0, y: 0, hard: false, brake: false };
  const stick = () => globalThis.__leme?.stick ?? { x: 0, y: 0, run: false },
    mode = () => document.documentElement.dataset.mode,
    sfx = (n, l = 0.7, p = 1) => ctx.hands?.sound?.(n, P ? [P.x, P.y + 0.6, P.z] : null, l, p) ?? api?.sfx(n),
    out = (b, p) => {
      const c = cos(b.h),
        n = sin(b.h);
      return { x: b.x + c * p[0] + n * p[2], z: b.z - n * p[0] + c * p[2] };
    };
  const model = (b) => {
    const k = b.kind + b.c;
    let m = hold.get(k);
    if (!m) {
      if (hold.size > 2) {
        const [f] = hold.keys();
        hold.get(f).free();
        hold.delete(f);
      }
      m = makeBike(b.kind, b.c, HI);
      hold.set(k, m);
      forget();
    }
    if (!m.g.parent) scene.add(m.g);
    m.g.visible = true;
    return m;
  };
  const NOGO = ['shops', 'auditorium', 'library', 'lecture', 'fablab', 'centre', 'lounge']
      .map((k) => PLAN.ROOM[k])
      .filter((r) => r && r.y < 1)
      .map((r) => (r === PLAN.ROOM.centre ? r.poly : r.poly))
      .concat([PLAN.SRC.outer]),
    indoors = (x, z, y) => y > 3 || NOGO.some((p) => PLAN.inside(p, x, z));
  const label = (b) => `${b.cn ? b.cn + ' ' : ''}${KINDS[b.kind].name}`;

  // what one presses: E or the big button, Space or jump, F or the bell button, the brake
  const game = {
    act: null,
    still: true,
    float: true,
    pose: 'stand',
    press() {
      act();
    },
    jump() {
      hop();
    },
    figure: (me, dt) => step(me, dt),
    view: (cam, dt, yaw) => view(cam, dt, yaw),
  };
  let btn = null,
    was = null;
  function dress(on) {
    const s = document.getElementById('side'),
      w = document.getElementById('waveB'),
      e = document.getElementById('emoteB');
    if (!s || !w) return;
    if (on && !was) {
      was = [w.querySelector('svg'), w.getAttribute('aria-label')];
      was[0]?.replaceWith(ui.icon('bell'));
      w.setAttribute('aria-label', 'Ring the bell');
      if (e) e.hidden = true;
      btn ??= ui.iconButton('brake', 'Brake', {
        round: 1,
        key: 'S',
        down: (ev) => {
          ev.preventDefault();
          inp.brake = true;
          try {
            btn.setPointerCapture(ev.pointerId);
          } catch {
            /* fine */
          }
        },
      });
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) btn['on' + t] = () => (inp.brake = false);
      s.prepend(btn);
    } else if (!on && was) {
      w.querySelector('svg')?.replaceWith(was[0]);
      w.setAttribute('aria-label', was[1]);
      if (e) e.hidden = false;
      btn?.remove();
      inp.brake = false;
      was = null;
    }
  }
  const swallow = (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (R && mode() === 'walk') {
        if (e.code === 'KeyF') {
          swallow(e);
          if (!e.repeat) bell();
          return;
        }
        if (e.code === 'KeyQ') {
          swallow(e);
          if (!e.repeat) other();
          return;
        }
        if (e.code === 'KeyB') return swallow(e);
      }
      keys.add(e.code);
    },
    true,
  );
  addEventListener('keyup', (e) => keys.delete(e.code), true);
  for (const t of ['blur', 'pagehide', 'orientationchange'])
    addEventListener(t, () => {
      keys.clear();
      inp.brake = false;
    });
  document.addEventListener('visibilitychange', () => {
    keys.clear();
    inp.brake = false;
    if (document.hidden) sound.sleep();
    else if (R) sound.wake();
  });
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (R && e.target.closest?.('#waveB')) {
        swallow(e);
        bell();
      }
    },
    true,
  );
  const can = (...k) => k.some((c) => keys.has(c));

  // ---------------------------------------------------------------- phases
  const go = (phase, x = {}) => {
    R.phase = phase;
    R.u = 0;
    Object.assign(R, x);
    game.act = { ride: 'Get off', push: R.inside ? 'Leave the bike here' : 'Get on' }[phase] ?? null;
    game.still = phase !== 'push';
    game.float = phase !== 'push';
    game.pose = phase === 'push' ? null : ['tumble', 'down'].includes(phase) ? 'fall' : 'stand';
  };
  function take(b, a) {
    api = a;
    S = a.S;
    P = a.P;
    if (R || ctx.game || ctx.hands?.held) {
      if (ctx.hands?.held) a.toast('Both hands, please. Put that down first.');
      return;
    }
    sound.wake();
    b.busy = true;
    body(b);
    const m = model(b),
      G = m.G;
    R = {
      b,
      m,
      G,
      v: 0,
      vy: 0,
      w: 0,
      lean: b.lean,
      steer: 0.2,
      crank: 1.15,
      chain: 0,
      front: 0,
      rear: 0,
      foot: 1,
      up: 0,
      power: 0,
      coast: 1,
      brake: 0,
      skid: 0,
      slide: 0,
      look: 0,
      slow: 0,
      bell: null,
      air: false,
      squash: 0,
      pitch: b.pitch ?? 0,
      t: 0,
      x: b.x,
      y: b.y,
      z: b.z,
      h: b.h,
      seat: 0,
      sprint: 0,
      wet: 0,
      from: { x: P.x, z: P.z, h: P.h },
      dry: { x: b.x, z: b.z },
      sent: 0,
      said: 0,
      inside: false,
    };
    b.y0 = b.y;
    ctx.game = game;
    dress(true);
    sort(eye.x, eye.y, eye.z);
    wide.free = 9;
    b.pushIn = indoors(b.x, b.z, b.y) && !b.inRack;
    go('walk', { next: b.fallen ? 'raise' : b.unlocked ? (b.inRack ? 'pull' : b.pushIn ? 'push' : 'mount') : 'unlock' });
    b.flat = b.fallen;
    if (b.inRack) aim(b);
    if (!a.flag('rode')) {
      a.flag('rode', 1);
      a.toast(
        ui.touch
          ? 'Campus bikes: take one, bring it back. Stick to pedal and steer, push it far to go hard.'
          : 'Campus bikes: take one, bring it back. W pedals, Shift goes hard, S brakes, F is the bell.',
        6.5,
      );
    }
  }
  /** Out of the rack: backwards in a bend, to the side with more room and nearer to where one looks. */
  function aim(b) {
    const yaw = ctx.eye?.yaw ?? P.h,
      back = 2.15,
      cx = b.x - sin(b.h) * back,
      cz = b.z - cos(b.h) * back;
    let best = null;
    for (const s of [-0.55, 0.55, -1, 1, -1.5, 1.5, -2.1, 2.1]) {
      const h = b.h + s * 1.25,
        x = cx - sin(h) * 0.35,
        z = cz - cos(h) * 0.35;
      let n = 0;
      for (let d = -0.6; d < 9; d += 0.6) {
        const q = { x: x + sin(h) * d, z: z + cos(h) * d },
          a = q.x,
          c = q.z;
        ctx.pushOut(q, b.y, 0.55);
        if (hypot(q.x - a, q.z - c) > 0.08) break;
        n++;
      }
      const v = n + cos(h - yaw) * 2 - abs(s) * 0.4;
      if (!best || v > best.v) best = { v, x, z, h };
    }
    R.out = best;
  }
  function leave(free = false) {
    const { b } = R,
      r = R;
    b.x = r.x;
    b.y = r.y;
    b.z = r.z;
    b.h = wrap(r.h);
    b.pitch = r.pitch;
    b.lean = free ? FALLEN : STOOD;
    b.fallen = free;
    b.inRack = false;
    b.busy = false;
    r.m.g.visible = false;
    R = null;
    ctx.game = null;
    dress(false);
    sound.quiet();
    setTimeout(() => R || sound.sleep(), 400);
    body(b);
    folkOff();
    wide.mine = null;
    keep();
    sortT = 0;
    P.v = 0;
  }
  const keep = () => {
    if (!S) return;
    const o = {};
    for (const b of list)
      if (!b.inRack || b.unlocked) o[b.id] = [b.x, b.y, b.z, b.h, b.fallen ? 1 : 0, b.inRack ? 1 : 0].map((v) => Math.round(v * 100) / 100);
    S.bikes = { d: S.week * 10 + S.day, o };
    api?.save?.();
  };
  const home = (b) => {
    Object.assign(b, b.home, { fallen: false, inRack: b !== teal, unlocked: b === teal && b.unlocked, pitch: 0 });
    body(b);
  };
  function act() {
    if (!R) return;
    if (R.phase === 'ride') {
      if (R.v < 2.6) go('stop');
      else {
        R.stopping = true;
        api.toast('Slowing down first.', 1.6);
      }
    } else if (R.phase === 'push') {
      if (R.inside) go('park');
      else if (indoors(R.x, R.z, R.y)) {
        R.inside = true;
        go('push');
      } else go('mount', { ease: 1 });
    }
  }
  /** Q, or the brake button while pushing: the other way of doing it. */
  function other() {
    if (R?.phase === 'ride' && R.v < 2.6) go('stop', { then: 'push' });
    else if (R?.phase === 'push') go('park');
  }
  function bell() {
    if (!R || !['ride', 'push'].includes(R.phase)) return;
    if (R.bell === null || R.bell > 0.75) R.bell = 0;
    sound.bell();
    navigator.vibrate?.(10);
    aside();
  }
  function hop() {
    if (R?.phase === 'ride' && !R.air && R.foot < 0.3) {
      R.vy = 3.5;
      R.air = true;
      R.squash = -1;
      sfx('whoosh', 0.35);
      if (S) S.energy = max(0, S.energy - 0.2);
    }
  }

  // ---------------------------------------------------------------- people: they hear the bell, look round and step aside
  const moved = [];
  const folkOff = () => {
    sf.stef.stop();
  };
  function aside() {
    const fx = sin(R.h),
      fz = cos(R.h);
    for (const o of ctx.people) {
      const f = o.body;
      if (!f?.p || f.o.steer || abs(f.y - P.y) > 1.5 || f.p.sit || ['sleep', 'type', 'sit'].includes(f.o.pose)) continue;
      const dx = f.x - P.x,
        dz = f.z - P.z,
        a = dx * fx + dz * fz,
        s = dx * fz - dz * fx;
      if (a < 0.3 || a > 13 || abs(s) > 1.6) continue;
      const d = s >= 0 ? 1 : -1,
        q = { x: f.x + fz * d * (1.55 - abs(s)), z: f.z - fx * d * (1.55 - abs(s)) };
      ctx.pushOut(q, f.y, 0.35);
      const m = { f, x: q.x, z: q.z, x0: f.x, z0: f.z, t: 0 };
      moved.push(m);
      f.o.steer = (g, dt) => {
        m.t += dt;
        const back = m.t > 3.2,
          X = back ? m.x0 : m.x,
          Z = back ? m.z0 : m.z,
          ex = X - g.x,
          ez = Z - g.z,
          l = hypot(ex, ez);
        if (m.t > 0.25 && l > 0.04) {
          const v = min(l * 4, back ? 1.2 : 2);
          g.x += (ex / l) * v * dt;
          g.z += (ez / l) * v * dt;
          g.h += wrap(atan2(ex, ez) - g.h) * min(1, dt * 7);
          return v;
        }
        if (back && (l <= 0.04 || f.o.pose === 'walk')) {
          delete f.o.steer;
          return undefined;
        }
        g.h += wrap(atan2(P.x - g.x, P.z - g.z) - g.h) * min(1, dt * 5);
        return 0;
      };
    }
  }

  // ---------------------------------------------------------------- falling off
  function crash(why, v) {
    const r = R;
    r.v0 = v;
    r.fallH = r.h;
    sound.crash();
    sfx('thud', 1);
    navigator.vibrate?.([50, 30, 90]);
    const far = 0.9 + v * 0.2;
    let k = 1;
    for (let d = 0.4; d <= far; d += 0.25) {
      const q = { x: r.x + sin(r.h) * d, z: r.z + cos(r.h) * d },
        a = q.x,
        b = q.z;
      ctx.pushOut(q, r.y + 0.35, 0.28);
      if (hypot(q.x - a, q.z - b) > 0.12) {
        k = max(0.12, (d - 0.3) / far);
        break;
      }
    }
    r.far = k;
    r.vEnd = v * 0.25;
    r.v = 0;
    r.sway = 0;
    go('tumble');
    const hit = Math.round(3 + v * 0.9);
    api.fx({ energy: -hit, sanity: -2 });
    if (S) S.falls = (S.falls ?? 0) + 1;
    api.pass(3, false);
    api.toast(
      why === 'pond'
        ? 'Straight into the pond. The fish have opinions.'
        : why === 'person'
          ? pick(['You hit a person with a bicycle. Say sorry. Twice.', 'Both of you are on the floor now.'])
          : pick([
              'Over the bars. Very sculptural.',
              'The wall did not move. You did.',
              'Your elbow now has site texture.',
              'Somebody filmed that. For sure.',
            ]),
      4,
    );
    document.getElementById('flash')?.animate?.(
      [
        { background: '#c8402c', opacity: 0.35 },
        { background: '#c8402c', opacity: 0 },
      ],
      500,
    );
    for (const o of ctx.people) {
      const f = o.body;
      if (f?.p && hypot(f.x - P.x, f.z - P.z) < 9 && !(f.rt > 0) && !f.p.sit) {
        f.rt = 1.6;
        f.rp = Math.random() < 0.4 ? 'laugh' : 'startled';
        f.stop = max(f.stop, 2);
      }
    }
  }

  // ---------------------------------------------------------------- every frame while one has it
  const person = (me, pose, w = 1) => {
    mat4.compose(pp.set(R.x, R.y, R.z), qq.setFromEuler(ee.set(R.pitch, R.h, 0)), one);
    put(me, pose, mat4, w);
  };
  const show = (pose, more = {}) => {
    const { m } = R;
    m.g.position.set(R.x, R.y, R.z);
    m.g.rotation.set(R.pitch, R.h, -(pose.lean ?? R.lean));
    m.set({
      steer: pose.steer ?? R.steer,
      front: R.front,
      rear: R.rear,
      crank: R.crank,
      chain: R.chain,
      feet: pose.tilt,
      stand: pose.stand ?? 0,
      lock: pose.lock ?? (R.b.unlocked ? 1 : 0),
      brake: [R.brake, R.brake],
      seat: R.seat,
      ...more,
    });
  };
  const stand = (me, p, h) => {
    const q = out(R, p);
    P.x = q.x;
    P.z = q.z;
    P.h = h;
    P.y = R.y;
    me.g.position.set(P.x, P.y + 0.03, P.z);
    me.g.rotation.set(0, h, 0);
  };
  function step(me, dt) {
    if (!R) return;
    const r = R,
      b = r.b;
    r.t += dt;
    dt = min(dt, 0.05);
    if (S && api) S = api.S;
    if (r.phase === 'walk') {
      r.u += dt / 0.4;
      const to = r.next === 'unlock' ? A.AT_LOCK : r.next === 'raise' ? [1.24, 0, -0.1] : A.BESIDE,
        h = r.next === 'unlock' ? r.h - 1.42 : r.next === 'raise' ? r.h - 1.35 : r.h,
        q = out(r, to),
        k = A.ease(r.u);
      if (b.inRack && r.next === 'unlock') {
        const e = out(r, [0.42, 0, -0.62]);
        q.x = e.x;
        q.z = e.z;
      }
      P.x = A.mix(r.from.x, q.x, k);
      P.z = A.mix(r.from.z, q.z, k);
      P.y = damp(P.y, r.y0 ?? P.y, 9, dt);
      P.h = r.from.h + wrap(h - r.from.h) * k;
      P.v = r.u < 1 ? min(2, hypot(q.x - r.from.x, q.z - r.from.z) * 2) : 0;
      me.g.position.set(P.x, P.y + 0.03, P.z);
      me.g.rotation.set(0, P.h, 0);
      show({ lean: b.lean, steer: 0.2, stand: b.fallen ? 0 : 1, tilt: [0, 0] }, { lock: b.unlocked ? 1 : 0 });
      if (r.u >= 1) go(r.next);
      return;
    }
    if (r.phase === 'unlock') {
      const u0 = r.u;
      r.u += dt / 1.15;
      const p = A.unlock(r.G, min(1, r.u));
      p.lean = b.lean;
      if (u0 < 0.44 && r.u >= 0.44) sfx('click', 0.8);
      if (u0 < 0.58 && r.u >= 0.58) {
        sfx('latch', 1);
        b.unlocked = true;
      }
      stand(me, b.inRack ? A.mix([0.42, 0, -0.62], A.AT_LOCK, A.ease(r.u * 3)) : A.AT_LOCK, r.h - 1.42);
      show(p);
      person(me, p, A.ease(r.u / 0.16) * A.ease((1 - r.u) / 0.16));
      if (r.u >= 1) go(b.inRack ? 'pull' : b.pushIn ? 'push' : 'mount');
      return;
    }
    if (r.phase === 'pull') {
      r.u += dt / 1.35;
      const k = A.ease(r.u),
        o = r.out,
        x0 = r.x,
        z0 = r.z,
        t = 1 - k,
        h0 = b.home.h,
        H = b.home,
        cx = H.x - sin(h0) * 1.5,
        cz = H.z - cos(h0) * 1.5;
      r.x = t * t * H.x + 2 * t * k * cx + k * k * o.x;
      r.z = t * t * H.z + 2 * t * k * cz + k * k * o.z;
      r.h = h0 + wrap(o.h - h0) * A.ease((r.u - 0.3) / 0.7);
      r.y = damp(r.y, ctx.heightAt(r.x, r.z, r.y + 0.1), 9, dt);
      const d = hypot(r.x - x0, r.z - z0);
      r.front -= d / r.G.R;
      r.rear -= d / r.G.R;
      r.lean = damp(r.lean, 0.06, 6, dt);
      const p = A.push(r.G, { lean: r.lean, steer: 0.35 * sin(PI * k) * sign(wrap(o.h - h0)), t: r.t, v: 1 });
      stand(me, A.BESIDE, r.h);
      P.v = 1.1 * sin(PI * min(1, r.u));
      show(p);
      person(me, p, A.ease(r.u / 0.18));
      if (r.u >= 1) {
        b.inRack = false;
        go('mount', { ease: 1 });
      }
      return;
    }
    if (r.phase === 'raise') {
      const u0 = r.u;
      r.u += dt / 1.15;
      const p = A.raise(r.G, min(1, r.u));
      p.lean = min(p.lean, FALLEN);
      r.lean = p.lean;
      if (u0 < 0.2 && r.u >= 0.2) sfx('metal', 0.4);
      stand(me, [0.42 + sin(max(0, p.lean - 0.09)) * 0.86, 0, -0.1], r.h + p.rot[1]);
      show(p, { stand: 0 });
      person(me, p, A.ease(r.u / 0.15));
      if (r.u >= 1) {
        b.fallen = false;
        go(indoors(r.x, r.z, r.y) ? 'push' : 'mount', { ease: 1 });
      }
      return;
    }
    if (r.phase === 'mount') {
      const u0 = r.u;
      r.u += dt / 1.55;
      const u = min(1, r.u),
        p = A.mount(r.G, r.ease ? 0.02 + u * 0.98 : u);
      if (r.ease) p.stand = 0;
      if (u0 < 0.17 && r.u >= 0.17 && !r.ease) sfx('clack', 0.7);
      if (u0 < 0.84 && r.u >= 0.84) sfx('creak', 0.35);
      if (r.ease && u < 0.1) p.lean = A.mix(r.lean, p.lean, u / 0.1);
      r.crank += wrap(A.READY - r.crank) * A.ease(u / 0.3);
      fit(me);
      const k = A.ease((u - 0.25) / 0.7);
      stand(
        me,
        A.BESIDE.map((v) => v * (1 - k)),
        r.h,
      );
      r.lean = p.lean;
      show(p);
      person(me, p, r.ease ? 1 : A.ease(u / 0.12));
      if (r.u >= 1) {
        r.lean = 0;
        r.steer = 0;
        r.foot = 1;
        r.ease = 0;
        go('ride');
        sf.stef.start(P);
      }
      return;
    }
    if (r.phase === 'stop') {
      r.v = damp(r.v, 0, 9, dt);
      r.foot = min(1, r.foot + dt / 0.22);
      ride(me, dt, true);
      if (r.v < 0.15 && r.foot >= 1 && abs(wrap(r.crank - A.READY)) < 0.12) {
        r.v = 0;
        go('off', { then: r.then ?? null });
      }
      return;
    }
    if (r.phase === 'off') {
      const u0 = r.u;
      r.u += dt / 1.4;
      const u = min(1, r.u),
        p = A.dismount(r.G, u),
        k = 1 - A.ease((u - 0.1) / 0.6);
      if (r.then === 'push') p.stand = 0;
      else if (u0 < 0.8 && r.u >= 0.8) sfx('clack', 0.8);
      stand(
        me,
        A.BESIDE.map((v) => v * (1 - k)),
        r.h,
      );
      r.lean = p.lean;
      show(p);
      person(me, p, r.then === 'push' ? 1 : A.ease((1 - u) / 0.12));
      if (r.u >= 1) {
        if (r.then === 'push') {
          r.then = null;
          r.inside = indoors(r.x, r.z, r.y);
          go('push');
        } else leave();
      }
      return;
    }
    if (r.phase === 'push') return push(me, dt);
    if (r.phase === 'park') {
      r.u += dt / 0.55;
      const u = min(1, r.u),
        p = A.dismount(r.G, 0.7 + 0.3 * u);
      p.lean = A.mix(r.lean, STOOD, A.ease(u * 2));
      stand(me, A.BESIDE, r.h);
      show(p);
      if (u > 0.4 && !r.clack) {
        r.clack = 1;
        sfx('clack', 0.8);
      }
      person(me, p, A.ease((1 - u) / 0.3));
      if (r.u >= 1) leave();
      return;
    }
    if (r.phase === 'tumble' || r.phase === 'down') {
      r.u += dt;
      const t = r.u,
        k = min(1, t / 0.5);
      if (r.phase === 'tumble') {
        const p = A.tumble(t, r.v0);
        const z = p.hips[2] * r.far,
          dz = z - p.hips[2];
        p.hips = [p.hips[0], p.hips[1], z];
        for (const q of [...p.hands, ...p.feet]) q.p = [q.p[0], q.p[1], q.p[2] + dz];
        const h = r.fallH;
        if (r.vEnd > 0.02) {
          r.vEnd = damp(r.vEnd, 0, 7, dt);
        }
        P.x = r.x0 = (r.cx ??= r.x) + sin(h) * z;
        P.z = (r.cz ??= r.z) + cos(h) * z;
        const f = { x: P.x, z: P.z };
        ctx.pushOut(f, r.y, 0.28);
        P.x = f.x;
        P.z = f.z;
        r.lx = P.x;
        r.lz = P.z;
        P.h = h;
        P.y = damp(P.y, ctx.heightAt(P.x, P.z, r.y + 0.2), 10, dt);
        me.g.position.set(P.x, P.y + 0.03, P.z);
        me.g.rotation.set(0, h, 0);
        mat4.compose(pp.set(r.cx, r.y, r.cz), qq.setFromEuler(ee.set(0, h, 0)), one);
        put(me, p, mat4, 1 - A.ease((t - 0.78) / 0.17));
        if (t > 0.95) {
          go('down');
          r.fell = 1;
        }
      } else {
        P.x = r.lx;
        P.z = r.lz;
        P.v = 0;
        me.g.position.set(P.x, P.y + 0.03, P.z);
        me.g.rotation.set(0, r.fallH, 0);
      }
      if (!r.fell || t < 0.1) r.lean = A.mix(r.lean, FALLEN, A.ease(k));
      r.h += (r.fell ? 0 : 1) * dt * 0.8 * (1 - k);
      r.front += dt * 9 * exp(-t * (r.fell ? 3 : 0.8));
      r.rear += dt * 6 * exp(-t * (r.fell ? 3 : 0.8));
      if (!r.fell && r.vEnd > 0) {
        const q = { x: r.x + sin(r.fallH) * r.vEnd * dt, z: r.z + cos(r.fallH) * r.vEnd * dt };
        ctx.pushOut(q, r.y, 0.3);
        r.x = q.x;
        r.z = q.z;
      }
      r.pitch = damp(r.pitch, 0, 6, dt);
      r.y = max(ctx.heightAt(r.x, r.z, r.y + 0.2), r.y - 5 * dt);
      show({ lean: r.lean, steer: 0.4 * k, tilt: [0, 0], stand: 0 });
      sound.set({});
      if (r.phase === 'down' && r.u > 0.75) {
        if (r.pond) {
          P.x = r.dry.x;
          P.z = r.dry.z;
          r.x = r.dry.x + 0.9;
          r.z = r.dry.z + 0.4;
        }
        leave(true);
      }
      return;
    }
    if (r.phase === 'ride') ride(me, dt, false);
  }
  /** The saddle goes up or down with the length of the legs. */
  const fit = (me) => {
    const k = sizeOf(me);
    R.seat = damp(R.seat, clamp((k - 1) * 0.75, -0.09, 0.08), 4, 1);
  };

  function push(me, dt) {
    const r = R,
      st = min(P.v, 2.05);
    if (P.v > 2.05) P.v = 2.05;
    r.h += wrap(P.h - r.h) * (1 - exp(-6 * dt));
    const q = out({ ...r, x: 0, z: 0 }, A.BESIDE),
      x0 = r.x,
      z0 = r.z,
      n = { x: P.x - q.x, z: P.z - q.z },
      a = n.x,
      c = n.z;
    ctx.pushOut(n, P.y, 0.26);
    const f = { x: n.x + sin(r.h) * 0.6, z: n.z + cos(r.h) * 0.6 },
      fx = f.x,
      fz = f.z;
    ctx.pushOut(f, P.y, 0.24);
    n.x += f.x - fx;
    n.z += f.z - fz;
    P.x += n.x - a;
    P.z += n.z - c;
    if (r.u === 0) {
      r.x = n.x;
      r.z = n.z;
    } else {
      r.x = damp(r.x, n.x, 22, dt);
      r.z = damp(r.z, n.z, 22, dt);
    }
    r.u = 1;
    r.y = damp(r.y, ctx.heightAt(r.x, r.z, P.y + 0.1), 14, dt);
    r.pitch = damp(r.pitch, tiltAt(r.x, r.z, r.h, r.y), 9, dt);
    const d = (r.x - x0) * sin(r.h) + (r.z - z0) * cos(r.h);
    r.front += d / r.G.R;
    r.rear += d / r.G.R;
    r.lean = damp(r.lean, 0.06, 6, dt);
    r.steer = damp(r.steer, clamp(wrap(P.h - r.h) * 1.2, -0.6, 0.6), 9, dt);
    if (r.bell !== null && (r.bell += dt / 0.95) > 1) r.bell = null;
    const p = A.push(r.G, { lean: r.lean, steer: r.steer, t: r.t, v: st, seat: r.seat });
    me.g.position.set(P.x, P.y + 0.03, P.z);
    show(p);
    person(me, p, 1);
    sound.set({ v: st * 0.7, cadence: 0 });
    const inn = indoors(r.x, r.z, r.y);
    if (inn !== r.inside) {
      r.inside = inn;
      game.act = inn ? 'Leave the bike here' : 'Get on';
    }
  }
  const tiltAt = (x, z, h, y) => {
    const k = 0.5,
      a = ctx.heightAt(x + sin(h) * k, z + cos(h) * k, y),
      b = ctx.heightAt(x - sin(h) * k, z - cos(h) * k, y);
    return abs(a - b) > 0.6 ? 0 : -atan2(a - b, 2 * k);
  };

  // ---------------------------------------------------------------- riding
  function ride(me, dt, ending) {
    const r = R,
      k = r.G.k,
      st = stick(),
      g = 9.8;
    let x = (can('KeyD', 'ArrowRight') ? 1 : 0) - (can('KeyA', 'ArrowLeft') ? 1 : 0) + st.x,
      y = (can('KeyW', 'ArrowUp') ? 1 : 0) - (can('KeyS', 'ArrowDown') ? 1 : 0) - st.y;
    const hard = !ending && (can('ShiftLeft', 'ShiftRight') || st.run) && y > 0.3;
    x = clamp(abs(x) < 0.08 ? 0 : x, -1, 1);
    if (mode() !== 'walk') {
      x = 0;
      y = 0;
    }
    const stopAct = r.stopping || ending;
    if (r.stopping && r.v < 2.4) {
      r.stopping = false;
      if (!ending) return go('stop');
    }
    const want = !stopAct && y > 0.16 ? min(1, y * 1.15) : 0,
      brake = stopAct ? 0.75 : inp.brake || y < -0.35 ? min(1, max(inp.brake ? 1 : 0, -y)) : 0;
    r.brake = damp(r.brake, brake, brake > r.brake ? 14 : 18, dt);
    if (y > 0.3) r.stopping = false;
    // somebody was in the way: main.js has already made them fall over
    if (!ending && r.sent > 4.6 && P.v < r.sent * 0.32 && r.phase === 'ride') {
      r.v = r.sent;
      r.sent = 0;
      return crash('person', r.v);
    }
    const grass =
        !r.air && r.y < 0.06 && ctx.land?.hard && ((r.wet += dt) > 0.2 ? ((r.wet = 0), (r.soft = !ctx.land.hard(r.x, r.z, 0.2))) : r.soft),
      tired = S && S.energy < 15 ? 0.7 : 1,
      top = (hard ? k.top : 4.3 * (0.4 + 0.6 * want)) * tired * (grass && r.b.kind !== 'mtb' ? 0.72 : 1),
      slope = -r.pitch;
    let a = 0;
    const pedals = want > 0 && !r.air;
    if (pedals && r.v < top) a += (hard ? 2.7 : 1.75) * want * tired * (1 - (r.v / top) ** 3) * (r.v < 1.2 ? 0.75 : 1);
    if (r.v > 0.02) a -= 0.11 + 0.0105 * r.v * r.v + (grass ? (r.b.kind === 'mtb' ? 0.25 : 0.75) : 0);
    if (pedals && r.v > top) a -= (r.v - top) * 0.3;
    if (!r.air) a -= g * sin(slope) * 0.8;
    // brakes: hard and long enough locks the back wheel
    r.held = brake > 0.6 && r.v > 2.6 && !r.air ? (r.held ?? 0) + dt : 0;
    const lock = r.held > 0.28 && r.v > 1.2;
    r.skid = damp(r.skid, lock ? 1 : 0, lock ? 12 : 16, dt);
    if (r.brake > 0.05 && !r.air) a -= r.brake * (lock ? 6.4 : 5);
    const back = !ending && !stopAct && !inp.brake && y < -0.35 && r.v < 0.06 && r.foot > 0.9;
    r.v = back ? damp(r.v, -0.95, 4, dt) : r.v < 0 ? damp(r.v, 0, 9, dt) : max(r.v + a * dt, 0);
    if (abs(r.v) < 0.03 && !pedals && !back) r.v = 0; // standing still: S walks it backwards
    // steering: the faster, the wider; it follows the lean
    const vv = max(r.v, 0),
      grip = grass ? 3.3 : 5,
      wMax = min(vv / 1.75 + (vv < 1.4 ? 0.95 * (1 - vv / 1.4) * min(1, vv * 3 + (r.foot > 0.5 && x ? 0.55 : 0)) : 0), grip / max(vv, 0.6)),
      aimW = r.v < -0.05 ? x * -r.v * 0.75 : -x * wMax * (1 + r.skid * 0.25);
    if (!r.air) r.w = damp(r.w, aimW, vv > 3 ? 4.6 : 7.5, dt);
    r.slow = clamp((1.75 - vv) / 1.3, 0, 1) * (vv > 0.08 ? 1 : 0) * (1 - r.foot);
    const wob = r.slow * (0.5 * sin(r.t * 5.1) + 0.3 * sin(r.t * 8.3 + 1));
    r.h += (r.w + wob * 0.35) * dt;
    r.slide = damp(r.slide, r.skid * clamp(-r.w * 0.55 || 0.12, -0.42, 0.42), r.skid > 0.3 ? 5 : 7, dt);
    r.lean = damp(r.lean, clamp(atan2(vv * r.w, g) * 1.12, -0.62, 0.62) + wob * 0.035, r.air ? 1.5 : 9, dt);
    r.steer = damp(
      r.steer,
      clamp(Math.atan((r.w * k.wb) / max(vv, 1.1)) + (vv < 0.6 ? -x * 0.45 : 0) + wob * 0.2 - r.slide * 0.9, -0.75, 0.75),
      12,
      dt,
    );
    // move, and what is in the way
    const s = sin(r.h),
      c = cos(r.h);
    r.x += s * r.v * dt;
    r.z += c * r.v * dt;
    let hitN = 0,
      dx = 0,
      dz = 0;
    for (const [o, rad] of [
      [r.G.zf * 0.95, 0.24],
      [0, 0.3],
      [r.G.zr * 0.95, 0.22],
    ]) {
      const q = { x: r.x + s * o, z: r.z + c * o },
        a0 = q.x,
        b0 = q.z;
      ctx.pushOut(q, r.y, rad);
      const ex = q.x - a0,
        ez = q.z - b0,
        l = hypot(ex, ez);
      if (l > 1e-4) {
        const n = -(ex * s + ez * c) / l;
        hitN = max(hitN, n * r.v);
        r.x += ex;
        r.z += ez;
        dx += ex;
        dz += ez;
        if (o > 0 && n < 0.985 && want) {
          const side = ex * c - ez * s;
          r.h += sign(side) * max(0.35, min(1, r.v * 0.5)) * dt * 3;
        }
      }
    }
    for (const o of ctx.people) {
      const f = o.body;
      if (!f?.p || abs(f.y - r.y) > 1) continue;
      const ex = f.x - r.x,
        ez = f.z - r.z,
        a2 = ex * s + ez * c,
        b2 = abs(ex * c - ez * s);
      if (a2 > -0.2 && a2 < 1.05 && b2 < 0.42) {
        if (r.v < 4.4) {
          r.v = min(r.v, max(0, (a2 - 0.8) * 2));
          if (!(f.rt > 0) && r.v > 1) {
            f.rt = 1.2;
            f.rp = 'startled';
          }
        } else {
          f.rt = 2.4;
          f.rp = f.p.sit ? 'angry' : 'fall';
          f.stop = max(f.stop, 2.8);
          f.angry = (f.angry ?? 0) + 1;
          return crash('person', r.v);
        }
      }
    }
    if (hitN > 3.7 && r.phase === 'ride') return crash('wall', hitN);
    if (hitN > 0.25) {
      r.v *= max(0, 1 - hitN / max(r.v, 0.1)) ** 0.5;
      if (hitN > 1.4) {
        sfx('thud', 0.5);
        r.squash = 0.7;
        navigator.vibrate?.(20);
      }
    }
    if (PLAN.inside(PLAN.POND, r.x, r.z) && r.y < 0.05) {
      if (r.v > 1.2 || !r.dry) {
        r.pond = true;
        sfx('splash', 1);
        return crash('pond', max(2, r.v));
      }
    } else if (!r.air) {
      r.dry.x = r.x - s * 1.2;
      r.dry.z = r.z - c * 1.2;
    }
    r.x = clamp(r.x, -262, 380);
    r.z = clamp(r.z, -285, 205);
    ctx.edge?.(r);
    // kerbs, ramps, hops: both wheels feel the ground
    const F = ctx.heightAt(r.x + s * r.G.zf, r.z + c * r.G.zf, r.y + 0.05),
      B = ctx.heightAt(r.x + s * r.G.zr, r.z + c * r.G.zr, r.y + 0.05),
      mid = (F + B) / 2,
      up = F - (r.hf ?? F);
    if (r.air) {
      r.vy -= 12.5 * dt;
      r.y += r.vy * dt;
      r.pitch = damp(r.pitch, clamp(-r.vy * 0.045, -0.2, 0.2), 6, dt);
      if (r.vy < 0 && r.y <= max(mid, min(F, B))) {
        const hard2 = -r.vy;
        r.y = max(mid, min(F, B));
        r.air = false;
        r.vy = 0;
        r.squash = min(1.3, hard2 / 3.4);
        sfx('thud', 0.35 + hard2 * 0.09);
        sfx('metal', 0.18, 0.7);
        navigator.vibrate?.(16);
        if (hard2 > 9) return crash('drop', 6);
        if (abs(r.lean) > 0.55) return crash('lean', r.v);
      }
    } else {
      if (up > 0.33 && r.v > 1) {
        if (r.v > 3.7) return crash('wall', r.v);
        r.x -= s * r.v * dt * 2;
        r.z -= c * r.v * dt * 2;
        r.v = 0;
      } else if (abs(up) > 0.035 && r.v > 0.5) {
        r.squash = min(1, abs(up) * 5 + r.v * 0.05);
        r.v *= up > 0 ? 1 - min(0.35, up * 1.6) : 1;
        sfx('thud', 0.2 + min(0.6, abs(up) * 2.5));
        navigator.vibrate?.(10);
      }
      if (r.y - mid > 0.34) {
        r.air = true;
        r.vy = 0;
      } else {
        r.y = damp(r.y, mid, 20, dt);
        r.pitch = damp(r.pitch, -atan2(clamp(F - B, -0.8, 0.8), k.wb), 14, dt);
      }
    }
    r.hf = F;
    // legs
    const m = clamp(1.7 + vv * 0.56, 2.1, 6.6) * k.gear,
      spin = pedals && vv > 0.05 && r.foot < 0.75 ? (2 * PI * vv) / m : 0;
    r.cad = damp(r.cad ?? 0, spin, 7, dt);
    if (r.v < 0.55 && !pedals) r.foot = min(1, r.foot + dt / 0.26);
    else if (pedals || r.v > 0.7) r.foot = max(0, r.foot - dt / 0.42);
    if (r.foot > 0.5 && !pedals) {
      r.crank += wrap(A.READY - r.crank) * (1 - exp(-9 * dt));
    } else if (spin || r.cad > 0.3) {
      r.crank += r.cad * dt;
      r.chain += r.cad * dt * (r.G.chain?.rc ?? 0.088);
    } else {
      const lv = PI / 2 + Math.round((r.crank - PI / 2) / PI) * PI;
      r.crank += (lv - r.crank) * (1 - exp(-3.2 * dt));
    }
    r.coast = damp(r.coast, r.cad > 0.4 ? 0 : 1, 7, dt);
    r.power = damp(r.power, pedals ? (hard ? 1 : 0.4) : 0, 5, dt);
    r.sprint = hard && pedals ? r.sprint + dt : max(0, r.sprint - dt * 2);
    r.up = damp(r.up, hard && pedals && r.v > 1.4 && (r.v < k.top * 0.86 || slope > 0.05) && r.foot < 0.1 ? 1 : 0, 4.5, dt);
    r.front += (r.v * dt) / k.R;
    if (r.skid < 0.5) r.rear += (r.v * dt) / k.R;
    r.squash = damp(r.squash, 0, 8, dt);
    if (r.bell !== null && (r.bell += dt / 0.95) > 1) r.bell = null;
    r.look = damp(r.look, clamp(r.w * 0.55 - x * 0.12 + (vv < 1 ? -x * 0.4 : 0), -0.75, 0.75), 5, dt);
    if (S && pedals) S.energy = clamp(S.energy - dt * (hard ? 0.13 : 0.02), 0, 100);
    if (S && vv > 2 && !r.joy && r.t > 25) {
      r.joy = 1;
      if (api.flag('bikejoy') !== S.week * 10 + S.day) {
        api.flag('bikejoy', S.week * 10 + S.day);
        api.fx({ sanity: 6 });
      }
    }
    fit(me);
    const pose = A.ride(r.G, {
      crank: r.crank,
      lean: r.lean,
      steer: r.steer,
      power: r.power,
      coast: r.coast,
      up: r.up,
      brake: r.brake,
      foot: r.foot,
      slow: r.slow,
      bell: r.bell,
      look: r.look,
      nod: r.squash * 0.12,
      air: r.air ? clamp(r.vy / 3, -1, 1) * 0.9 : r.squash > 0.15 ? r.squash * 0.5 : 0,
      t: r.t,
      seat: r.seat,
    });
    pose.hips[1] -= max(0, r.squash) * 0.055;
    P.x = r.x;
    P.z = r.z;
    P.y = r.y;
    P.h = r.h;
    P.v = r.sent = max(0, r.v);
    P.air = false;
    const h1 = r.h;
    r.h += r.slide;
    me.g.position.set(P.x, P.y, P.z);
    me.g.rotation.set(0, r.h, 0);
    show(pose);
    person(me, pose, 1);
    r.h = h1;
    mark(dt);
    sound.set({ v: vv, cadence: r.cad / (2 * PI), brake: r.brake, skid: r.skid, soft: !!grass, air: r.air });
    // no riding inside
    if (!ending && r.phase === 'ride') {
      const q = indoors(r.x + s * 0.9, r.z + c * 0.9, r.y);
      if (q) {
        r.v = min(r.v, 1.2);
        r.inside = true;
        go('stop', { then: 'push' });
        if (r.t - r.said > 5) {
          r.said = r.t;
          api.toast(
            pick(['Security: Boy, inside cannot ride. Get off and push.', 'Security: Bicycle walk, not ride, inside here. Thank you ah.']),
            4,
          );
          sfx('bad');
        }
      }
    }
  }

  // ---------------------------------------------------------------- skid marks, the light in front
  const NM = low ? 40 : 120,
    mg = new T.BufferGeometry(),
    mp = new Float32Array(NM * 12),
    mc = new Float32Array(NM * 16);
  mg.setAttribute('position', new T.BufferAttribute(mp, 3).setUsage(T.DynamicDrawUsage));
  mg.setAttribute('color', new T.BufferAttribute(mc, 4).setUsage(T.DynamicDrawUsage));
  mg.setIndex(Array.from({ length: NM }, (_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)).flat());
  const marks = new T.Mesh(
    mg,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      side: T.DoubleSide,
    }),
  );
  marks.frustumCulled = false;
  marks.visible = false;
  marks.userData.live = true;
  marks.renderOrder = 3;
  scene.add(marks);
  let mi = 0,
    last = null,
    fadeT = 0;
  function mark() {
    const r = R;
    if (r.skid < 0.5 || r.air || r.v < 0.6) {
      last = null;
      return;
    }
    const s = sin(r.h + r.slide),
      c = cos(r.h + r.slide),
      x = r.x + s * r.G.zr,
      z = r.z + c * r.G.zr,
      w = r.G.k.tr * 0.8,
      q = [x + c * w, z - s * w, x - c * w, z + s * w, r.y + 0.016];
    if (last && hypot(q[0] - last[0], q[1] - last[1]) < 0.08) return;
    if (last) {
      mp.set([last[0], last[4], last[1], last[2], last[4], last[3], q[2], q[4], q[3], q[0], q[4], q[1]], mi * 12);
      const a = r.soft ? 0.22 : 0.42;
      mc.set([0.02, 0.02, 0.02, a, 0.02, 0.02, 0.02, a, 0.02, 0.02, 0.02, a, 0.02, 0.02, 0.02, a], mi * 16);
      mi = (mi + 1) % NM;
      mg.attributes.position.needsUpdate = mg.attributes.color.needsUpdate = true;
      marks.visible = true;
      fadeT = 14;
    }
    last = q;
  }
  const beam = new T.Mesh(
    new T.PlaneGeometry(4.4, 8, 1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      uniforms: { k: { value: 0 } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 u;uniform float k;void main(){vec2 p=vec2((u.x-.5)*2.,1.-u.y);float w=.16+p.y*.72;float a=exp(-pow(p.x/w,2.)*2.2)*smoothstep(0.,.16,p.y)*pow(1.-p.y,1.3);gl_FragColor=vec4(vec3(1.,.9,.7)*a*k,a);}',
    }),
  );
  beam.rotation.order = 'YXZ';
  beam.visible = false;
  beam.userData.live = true;
  beam.renderOrder = 4;
  scene.add(beam);
  (ctx.onNight ??= []).push((n) => {
    NIGHT.value = 0.1 + 2.6 * n;
  });

  // ---------------------------------------------------------------- the camera: further back, wider at speed, and it leans a little
  function view(cam, dt, yaw) {
    if (!R) return;
    const r = R,
      ridden = r.phase === 'ride' || r.phase === 'stop',
      v = ridden ? r.v : 0,
      port = innerHeight > innerWidth;
    if (wide.mine !== null && abs(wrap(yaw - wide.mine)) > 0.004) wide.free = 0;
    wide.free += dt;
    if (ridden && ctx.eye) {
      const k = wide.free > 1.3 && v > 0.4 ? 1.1 + v * 0.28 : 0;
      ctx.eye.yaw = yaw + wrap(r.h + r.w * 0.22 - yaw) * (1 - exp(-k * dt));
    }
    wide.mine = ctx.eye?.yaw ?? null;
    wide.at = damp(wide.at, ridden ? 0.24 + v * 0.03 : 0.1, 2.2, dt);
    wide.fov = damp(wide.fov, ridden ? clamp(v - 3, 0, 6) * (port ? 1.1 : 1.7) : 0, 2.5, dt);
    wide.roll = damp(wide.roll, ridden ? r.lean * 0.17 : 0, 5, dt);
    const c = cam.position,
      y0 = r.y + (ctx.ceilAt(r.x, r.z, r.y) < r.y + 6 ? 1.45 : 1.65),
      dx = c.x - P.x,
      dy = c.y - y0,
      dz = c.z - P.z,
      ceil = ctx.ceilAt(r.x, r.z, r.y);
    let k = 0;
    for (let t = 0.06; t <= wide.at + 0.001; t += 0.06) {
      if (c.y + dy * t > ceil - 0.25 || ctx.blocked(c.x + dx * t, c.y + dy * t, c.z + dz * t)) break;
      k = t;
    }
    wide.k = damp(wide.k ?? 0, k, k < wide.k ? 18 : 3, dt);
    cam.position.set(c.x + dx * wide.k, max(r.y + 0.35, c.y + dy * wide.k + 0.12 * wide.k), c.z + dz * wide.k);
    if (wide.roll) cam.rotateZ(wide.roll);
    const f = (port ? 78 : 56) + (P.v > 4.5 ? 5 : 0) + wide.fov;
    wide.cam = damp(wide.cam ?? cam.fov, f, 4, dt);
    cam.fov = wide.cam;
    if (r.phase === 'ride' && r.brake > 0.5 && r.v > 3) cam.position.y += 0.004 * sin(r.t * 60) * r.skid;
  }

  // ---------------------------------------------------------------- one thing to do that walks along with the nearest bicycle
  const sf = others(ctx, PLAN, 1, sound);
  let near = null;
  const spot = ctx.spot({
    id: 'ride',
    at: [0, -99, 0],
    r: 2.3,
    text: 'Ride a bike',
    when: () => !!near,
    act: async (a) => {
      const b = near;
      if (!b) return;
      if (b.tag && !b.unlocked && !a.flag('tealbike')) {
        const v = await a.ask(
          'Teal bicycle',
          'Dusty, chained, a paper tag: "Free to use, please return. Code = level of the best studio, level of the canteen, level of the deck on 59."',
          [
            ['5 2 12', 1],
            ['3 2 12', 0],
            ['5 1 11', 0],
            ['Leave it', 2],
          ],
        );
        if (v === 2) return;
        if (!v) {
          a.sfx('bad');
          a.toast('Click. No. The chain does not care about your opinion.');
          return;
        }
        a.flag('tealbike', 1);
        a.fx({ sanity: 6 });
      }
      take(b, a);
    },
  });
  for (const s of ctx.spots) if (['bike', 'bikes', 'sp-bike'].includes(s.id)) s.when = () => false; // these only talked about bicycles
  function look(x, y, z, h) {
    let best = null,
      bd = 9;
    for (const b of list) {
      if (b.fixed || b.busy || abs(b.y - y) > 0.8) continue;
      const dx = b.x - x,
        dz = b.z - z;
      if (abs(dx) + abs(dz) > 4) continue;
      const s = sin(b.h),
        c = cos(b.h),
        t = clamp(-dx * s - dz * c, -0.75, 0.75),
        ex = dx + s * t,
        ez = dz + c * t,
        d = hypot(ex, ez),
        a = abs(wrap(atan2(ex, ez) - h));
      if (d > 2.1) continue;
      const v = d + (d > 0.4 ? a * 0.45 : 0);
      if (v < bd) {
        bd = v;
        best = [b, b.x + s * t, b.z + c * t];
      }
    }
    near = best?.[0] ?? null;
    if (near) {
      spot.at[0] = best[1];
      spot.at[1] = y;
      spot.at[2] = best[2];
      const t = near.fallen
        ? `Pick up the ${label(near)}`
        : indoors(near.x, near.z, near.y) && !near.inRack
          ? `Push the ${label(near)}`
          : `Ride the ${label(near)}`;
      if (spot.text !== t) spot.text = t;
    } else spot.at[1] = -99;
  }

  let day = null,
    lookT = 0;
  ctx.update((dt, t, p, s) => {
    P = p;
    S = s;
    const stamp = s.week * 10 + s.day;
    if (day === null) {
      day = stamp;
      const o = s.bikes;
      if (o?.d === stamp)
        for (const [i, q] of Object.entries(o.o)) {
          const b = list[i];
          if (b && !b.fixed) {
            Object.assign(b, {
              x: q[0],
              y: q[1],
              z: q[2],
              h: q[3],
              fallen: !!q[4],
              inRack: !!q[5],
              unlocked: true,
              lean: q[4] ? FALLEN : q[5] ? b.lean : STOOD,
            });
            body(b);
          }
        }
      if (api?.flag?.('tealbike') && teal) teal.unlocked = true;
    } else if (day !== stamp || (s.min >= 1500 && !R && list.some((b) => !b.inRack && b !== teal))) {
      if (day !== stamp && R) leave();
      day = stamp;
      for (const b of list) if (!b.busy && !b.fixed) home(b);
      s.bikes = null;
      sortT = 0;
    }
    if (R && ctx.game !== game && R.phase) {
      /* something else took over (a lift, the end of the day): let go */ const r = R;
      ctx.game = game;
      void r;
    }
    if (R && hypot(p.x - R.x, p.z - R.z) > 6 && !['tumble', 'down', 'walk'].includes(R.phase)) {
      const q = { x: p.x, z: p.z, y: p.y };
      leave();
      p.x = q.x;
      p.y = q.y;
      p.z = q.z;
    }
    const cam = globalThis.__leme?.camera;
    if (cam && !R) eye.copy(cam.position);
    else eye.set(p.x, p.y + 1.6, p.z);
    if ((sortT -= dt) < 0) {
      sortT = 0.22;
      if (repair && old && hypot(repair.x - p.x, repair.z - p.z) < 14) {
        old.getMatrixAt(OB + 1, mm);
        mm.decompose(pp, qq, one);
        if (one.x > 0.5) {
          ee.setFromQuaternion(qq, 'YXZ');
          repair.h = ee.y + PI / 2;
          repair.lean = ee.x;
        } else one.set(1, 1, 1);
        one.set(1, 1, 1);
      }
      sort(eye.x, eye.y, eye.z);
    }
    if (!R && (lookT -= dt) < 0) {
      lookT = 0.12;
      look(p.x, p.y, p.z, p.h);
    }
    for (const o of sf.list) o.show(dt, p);
    sf.stef.show(dt);
    if (fadeT > 0 && (fadeT -= dt) < 4) {
      for (let i = 3; i < mc.length; i += 4) mc[i] *= exp(-dt * 0.9);
      mg.attributes.color.needsUpdate = true;
      if (fadeT <= 0) {
        mc.fill(0);
        marks.visible = false;
      }
    }
    const lit = R && ctx.night > 0.3 && !['tumble', 'down'].includes(R.phase);
    beam.visible = !!lit;
    if (lit) {
      const d = R.h + R.steer * 0.8;
      beam.material.uniforms.k.value = 0.5 * ctx.night;
      beam.position.set(R.x + sin(d) * 4.9, R.y + 0.03 - Math.tan(R.pitch) * 4.6, R.z + cos(d) * 4.9);
      beam.rotation.set(-PI / 2 + R.pitch, d + PI, 0);
    }
  });
  ctx.bikes = {
    list,
    take,
    get on() {
      return R;
    },
    crash: (v = 6) => R && crash('wall', v),
    home,
    folk: sf,
    keys,
    sets: SETS,
    look,
  };
}
void A.push;
