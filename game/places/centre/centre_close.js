// Shared by the Campus Centre and the library: a close look at real things in the world, gains that count only so often a day,
// loose paper, cables, and people who turn round when something happens.
import * as T from '../../engine/three.module.min.js';
import { Build, painted } from '../../engine/kit.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  sm = (t) => {
    t = Math.min(1, Math.max(0, t));
    return t * t * (3 - 2 * t);
  };
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  game = () => globalThis.__leme;
/** Number of the day in the game: 0 is the first Monday. */
export const today = (api) => {
  const S = game()?.S ?? api.S;
  return ((S.week ?? 1) - 1) * 5 + (S.day ?? 0);
};
/** Energy, sanity, cash: only the first n times a day for this key. Gives back how many times it has counted today, 0 = not this time. */
export function gain(api, key, fx, n = 1) {
  const day = today(api),
    a = api.flag('gain'),
    g = a?.day === day ? a : { day },
    k = g[key] ?? 0;
  if (k >= n) return 0;
  api.flag('gain', { ...g, [key]: k + 1 });
  api.fx(fx);
  return k + 1;
}
/** Has this happened today? With set = true it has, from now on. */
export function once(api, key, set = true) {
  const d = today(api),
    was = api.flag('day:' + key) === d;
  if (!was && set) api.flag('day:' + key, d);
  return !was;
}
/** People with a body within r metres, nearest first. */
export function around(x, y, z, r = 8, f = null) {
  return (game()?.folk ?? [])
    .filter((q) => q.p && Math.abs(q.y - y) < 2 && Math.hypot(q.x - x, q.z - z) < r && (!f || f(q)))
    .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
}
export const say = (f, text, pose = 'talk', t = 2) => f && game()?.react?.(f, pose, text, t);

/** Looks closely at something in the real scene. o = { title, how, eye, at, fov, tall: { eye, at, fov }, me: false, tick(dt, k), down(p, k), move(p, k), up(p, k), key(code, down, k), foot(k) -> [buttons], begin(k), end(k) }.
 *  eye and at in world metres. p = { id, x, y, dx, dy, x0, y0, t } in screen pixels. k = { f, ui, cam, ray(x, y), plane(x, y, point, normal), hit(x, y, meshes), done(value), result(score, lines), sfx, t }. */
export function closeup(ctx, api, o) {
  return api.play(async (c) => {
    const L = game(),
      real = L?.camera,
      f = c.ui.frame({ title: o.title, how: o.how, see: true }),
      H = f.el.parentElement,
      cam = new T.PerspectiveCamera(o.fov ?? 45, innerWidth / innerHeight, 0.03, 500),
      rc = new T.Raycaster(),
      pts = new Map(),
      nd = new T.Vector2(),
      pl = new T.Plane(),
      out = V();
    let res,
      over = false;
    const end = new Promise((r) => (res = r));
    const own = !!o.scene,
      p0 = (!own && real?.position.clone()) || V(...o.eye),
      q0 = (!own && real?.quaternion.clone()) || new T.Quaternion(),
      f0 = (!own && real?.fov) || (o.fov ?? 50),
      p1 = V(),
      look = V(),
      m = new T.Matrix4(),
      q1 = new T.Quaternion();
    const k = {
      c,
      f,
      ui: c.ui,
      cam,
      pts,
      t: 0,
      sfx: c.sfx,
      api,
      done: (v) => res(v),
      eye: o.eye,
      at: o.at,
      get tall() {
        return innerHeight > innerWidth;
      },
      async result(score, lines, word) {
        over = true;
        k.over = true;
        const v = await c.ui.result(f, score, lines, word);
        res(v);
        return v;
      },
      ray(x, y) {
        rc.setFromCamera(nd.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), cam);
        return rc.ray;
      },
      plane(x, y, p, n) {
        pl.setFromNormalAndCoplanarPoint(n, p);
        return k.ray(x, y).intersectPlane(pl, out)?.clone() ?? null;
      },
      hit(x, y, L2) {
        k.ray(x, y);
        return rc.intersectObjects(L2, true)[0] ?? null;
      },
      screen(p) {
        out.copy(p).project(cam);
        return [(out.x / 2 + 0.5) * innerWidth, (0.5 - out.y / 2) * innerHeight];
      },
    };
    const place = () => {
      const s = k.tall && o.tall ? { ...o, ...o.tall } : o,
        e = own ? 1 : sm(k.t / 0.5),
        w = k.lean ?? 0;
      p1.set(...(k.eyeNow ?? s.eye));
      look.set(...(k.atNow ?? s.at));
      m.lookAt(p1, look, Math.abs(p1.x - look.x) + Math.abs(p1.z - look.z) < 0.02 ? V(0, 0, -1) : V(0, 1, 0));
      q1.setFromRotationMatrix(m);
      cam.position.lerpVectors(p0, p1, e);
      cam.quaternion.slerpQuaternions(q0, q1, e);
      if (w) cam.rotateZ(w);
      cam.aspect = innerWidth / innerHeight;
      cam.fov = f0 + ((s.fov ?? 45) - f0) * e;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    };
    const pos = (e) => ({ id: e.pointerId, x: e.clientX, y: e.clientY }),
      mine = (e) => !e.target.closest?.('button, .u-head, .u-foot, .u-slider, input');
    const dn = (e) => {
      if (over || !mine(e) || pts.has(e.pointerId) || e.button > 0) return;
      e.preventDefault();
      try {
        H.setPointerCapture(e.pointerId);
      } catch {
        /* fine */
      }
      const p = {
        ...pos(e),
        dx: 0,
        dy: 0,
        x0: e.clientX,
        y0: e.clientY,
        t: performance.now(),
        vx: 0,
        vy: 0,
        touch: e.pointerType !== 'mouse',
      };
      pts.set(p.id, p);
      o.down?.(p, k);
    };
    const mv = (e) => {
      const p = pts.get(e.pointerId);
      if (!p) {
        if (e.pointerType === 'mouse' && !over) o.hover?.(pos(e), k);
        return;
      }
      const now = performance.now(),
        dt = Math.max(4, now - (p.mt ?? p.t)) / 1000;
      p.mt = now;
      p.dx = e.clientX - p.x;
      p.dy = e.clientY - p.y;
      const s = 1 - Math.exp(-dt / 0.05);
      p.vx += (p.dx / dt - p.vx) * s;
      p.vy += (p.dy / dt - p.vy) * s;
      p.x = e.clientX;
      p.y = e.clientY;
      if (!over) o.move?.(p, k);
    };
    const up = (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      pts.delete(e.pointerId);
      if (p.mt && performance.now() - p.mt > 90) p.vx = p.vy = 0;
      p.held = performance.now() - p.t;
      p.far = Math.hypot(p.x - p.x0, p.y - p.y0);
      o.up?.(p, k);
    };
    const kd = (e) => {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || over) return;
        if (o.key?.(e.code, true, k)) e.preventDefault();
      },
      ku = (e) => {
        if (!over) o.key?.(e.code, false, k);
      };
    H.addEventListener('pointerdown', dn);
    H.addEventListener('pointermove', mv);
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) H.addEventListener(t, up);
    addEventListener('keydown', kd);
    addEventListener('keyup', ku);
    let v = null;
    try {
      if (o.foot) f.ft.append(...o.foot(k));
      await o.begin?.(k);
      place();
      if (L?.leme) L.leme.g.visible = !!o.me;
      const inHand = ctx.hands?.held?.mesh;
      if (inHand?.visible && !o.me) {
        k.inHand = inHand;
        inHand.visible = false;
      }
      c.stage({
        scene: o.scene ?? ctx.scene,
        camera: cam,
        update(dt) {
          k.t += dt;
          if (L?.leme) L.leme.g.visible = !!o.me;
          for (const q of L?.folk ?? [])
            if (q.p && Math.hypot(q.x - o.at[0], q.z - o.at[2]) < 14) {
              q.rt = Math.max(0, (q.rt ?? 0) - dt);
              q.p.pose = q.rt > 0 ? q.rp : q.o.pose;
              q.p.step(dt, 0);
            }
          o.tick?.(dt, k);
          place();
        },
      });
      v = await Promise.race([end, f.left]);
    } finally {
      H.removeEventListener('pointerdown', dn);
      H.removeEventListener('pointermove', mv);
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) H.removeEventListener(t, up);
      removeEventListener('keydown', kd);
      removeEventListener('keyup', ku);
      try {
        o.end?.(k, v);
      } catch (e) {
        console.warn(e);
      }
      if (k.inHand) k.inHand.visible = true;
      c.stage(null);
      f.close();
    }
    return v;
  });
}

/** A quiet table of its own for reading: birch top, soft light from the left, a pencil and an eraser. */
let desk = null;
export function reading(ctx) {
  if (!desk) {
    const s = new T.Scene(),
      b = new Build();
    s.background = new T.Color('#8d7458');
    b.surface('timber')
      .box('#c99f6c', 0, -0.04, 0, 3.2, 0.04, 2.2, 0, 0, 0, 0)
      .surface('timber')
      .cyl('#e2b13c', 0.33, 0.004, 0.02, 0.0038, 0.17, 0.0038, 6, 0.35, Math.PI / 2)
      .surface('plastic')
      .cyl('#efe2c4', 0.393, 0.004, 0.188, 0.0008, 0.014, 0.0038, 8, 0.35, -Math.PI / 2)
      .rbox('#f4f1ea', -0.34, 0, 0.1, 0.055, 0.013, 0.024, 0.005, 0.5)
      .rbox('#2f78b4', -0.352, -0.0002, 0.1065, 0.03, 0.0136, 0.0246, 0.004, 0.5);
    s.add(b.mesh(painted({ roughness: 0.6 }, 0.1)), new T.HemisphereLight('#fff6e8', '#b08a60', 1.35));
    const l = new T.DirectionalLight('#fff0d8', 2.1);
    l.position.set(-0.8, 1.6, -0.5);
    l.castShadow = true;
    l.shadow.mapSize.set(ctx.low ? 512 : 1024, ctx.low ? 512 : 1024);
    Object.assign(l.shadow.camera, { left: -0.5, right: 0.5, top: 0.5, bottom: -0.5, near: 0.4, far: 3 });
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.002;
    l.shadow.radius = 4;
    s.add(l);
    desk = s;
  }
  desk.environment = ctx.scene.environment;
  desk.environmentIntensity = 0.35;
  return desk;
}

/** A sheet of paper that lies, falls slowly and can be read in the hand. o = { at, r, w, h, draw(g, W, H), name, kind, use, useText, ...thing }. h.redraw(fn) prints something else. */
export function sheet(ctx, o) {
  const w = o.w ?? 0.21,
    h = o.h ?? 0.297,
    px = ctx.low ? 256 : 512,
    cv = document.createElement('canvas');
  cv.height = px;
  cv.width = Math.round((px * w) / h);
  const g = cv.getContext('2d'),
    tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const n = ctx.low ? 6 : 14,
    geo = new T.PlaneGeometry(w, h, n, n).rotateX(-Math.PI / 2),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / w,
      b = p.getZ(i) / h;
    p.setY(i, 0.002 + 0.006 * Math.max(0, a + b) ** 3 + 0.003 * Math.max(0, -a * 1.6 - 0.4));
  }
  geo.computeVertexNormals();
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      map: tex,
      roughness: 0.92,
      side: T.DoubleSide,
      emissive: '#fff',
      emissiveMap: tex,
      emissiveIntensity: 0.12,
    }),
  );
  mesh.castShadow = !ctx.low;
  mesh.receiveShadow = true;
  const redraw = (f) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.fillStyle = '#fbfaf5';
    g.fillRect(0, 0, cv.width, cv.height);
    f?.(g, cv.width, cv.height);
    tex.needsUpdate = true;
  };
  redraw(o.draw);
  const t = ctx.thing({
    mesh,
    at: o.at,
    r: o.r ?? 0,
    mass: 0.02,
    kind: o.kind ?? 'paper',
    stuff: 'paper',
    drag: 1.6,
    size: [w, 0.008, h],
    hold: { at: [-0.16, 1.3, 0.4], rot: [0.95, 0, 0] },
    ...o,
    draw: undefined,
    w: undefined,
    h: undefined,
  });
  t.canvas = cv;
  t.redraw = redraw;
  return t;
}
/** A cable between two points that move: k = cable(...); k.set(a, b). */
export function cable(group, { color = '#23282a', r = 0.004, slack = 0.12, low = false } = {}) {
  const m = new T.Mesh(
    new T.TubeGeometry(new T.LineCurve3(V(), V(0, 0.01, 0)), 1, r, 3),
    new T.MeshStandardMaterial({ color, roughness: 0.6 }),
  );
  m.frustumCulled = false;
  m.userData.live = true;
  group.add(m);
  const A = V(1e9),
    B = V(1e9);
  return {
    mesh: m,
    set(a, b, floor = -1e9) {
      if (A.distanceToSquared(a) + B.distanceToSquared(b) < 1e-5) return;
      A.copy(a);
      B.copy(b);
      const d = a.distanceTo(b),
        P = [],
        n = 6,
        sag = slack * Math.min(1, 0.35 + d);
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          q = V().lerpVectors(a, b, t);
        q.y = Math.max(floor, q.y - Math.sin(Math.PI * t) * sag);
        P.push(q);
      }
      m.geometry.dispose();
      m.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(P), low ? 10 : 22, r, low ? 5 : 9);
    },
  };
}
/** Draws rich text blocks for printed things: lines = [[text, size, weight, colour], ...]; gives back the y below them. */
export function type(g, x, y, w, lines, font = 'Archivo, Arial, sans-serif') {
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  for (const [t, s, b = 500, c = '#1f2426', gap = 1.28] of lines) {
    g.font = `${b} ${s}px ${font}`;
    g.fillStyle = c;
    let l = '';
    for (const word of String(t).split(' ')) {
      const n = l ? l + ' ' + word : word;
      if (g.measureText(n).width > w && l) {
        y += s * gap;
        g.fillText(l, x, y);
        l = word;
      } else l = n;
    }
    y += s * gap;
    g.fillText(l, x, y);
  }
  return y;
}
export const seeded = (s) => {
  let q = 7;
  for (const c of String(s)) q = (q * 31 + c.charCodeAt(0)) % 2147483647;
  q ||= 1;
  return () => (q = (q * 16807) % 2147483647) / 2147483647;
};
/** Holds one sheet up to the eyes: o = { title, canvas, w, h, how, buttons: [[label, value, kind]] }. */
export function inspect(ctx, api, o) {
  const at = V(0, 0.09, 0),
    n = V(0, 0.85, 0.53),
    room = reading(ctx),
    h = Math.PI,
    tex = new T.CanvasTexture(o.canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  const w = o.w ?? 0.21,
    hh = o.h ?? 0.297;
  const geo = new T.PlaneGeometry(w, hh, 20, 20),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / w;
    p.setZ(i, 0.03 * a * a * w * 4 + 0.004 * Math.sin(a * 5 + p.getY(i) * 9));
  }
  geo.computeVertexNormals();
  const m = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      map: tex,
      side: T.DoubleSide,
      roughness: 0.95,
      emissive: '#fff',
      emissiveMap: tex,
      emissiveIntensity: 0.06,
    }),
  );
  m.position.copy(at);
  m.rotation.set(-Math.PI / 2 + 0.58, 0, 0);
  const g = new T.Group();
  g.position.copy(at);
  m.position.set(0, 0, 0);
  g.rotation.y = h + Math.PI;
  m.castShadow = true;
  g.add(m);
  const base = m.quaternion.clone(),
    e = new T.Euler(),
    q = new T.Quaternion();
  let tx = 0,
    ty = 0;
  const fit = (k) => {
    const as = innerWidth / innerHeight,
      vf = ((k.tall ? 55 : 42) * Math.PI) / 180,
      d = Math.max((w * 1.25) / (2 * Math.tan(vf / 2) * as), (hh * 1.55) / (2 * Math.tan(vf / 2)));
    k.eyeNow = at.clone().addScaledVector(n, d).toArray();
    k.atNow = at.toArray();
  };
  return closeup(ctx, api, {
    title: o.title,
    how: o.how,
    scene: room,
    eye: at.clone().addScaledVector(n, 0.5).toArray(),
    at: at.toArray(),
    fov: 42,
    tall: { fov: 55 },
    foot: (k) =>
      (o.buttons ?? [['Put it away', null, 'main']]).map(([t, v, kind]) => k.ui.button(t, { kind: kind ?? 'plain', on: () => k.done(v) })),
    begin(k) {
      room.add(g);
      fit(k);
      ctx.hands?.sound?.('paper', null, 0.6);
    },
    end() {
      g.removeFromParent();
      tex.dispose();
      geo.dispose();
      m.material.dispose();
    },
    move(p2) {
      tx = clamp(tx + p2.dx * 0.006, -0.9, 0.9);
      ty = clamp(ty + p2.dy * 0.006, -0.7, 0.7);
    },
    tick(dt, k) {
      fit(k);
      if (!k.pts.size) {
        const f = Math.exp(-4 * dt);
        tx *= f;
        ty *= f;
      }
      m.quaternion.copy(base).multiply(q.setFromEuler(e.set(ty, tx, 0)));
    },
  });
}
/** Runs f(0..1) for s seconds inside ctx.update. const go = runner(ctx); await go(0.8, (k) => {}) */
export function runner(ctx) {
  const L = [];
  ctx.update((dt) => {
    for (let i = L.length - 1; i >= 0; i--) {
      const w = L[i];
      w.t += dt / w.s;
      const k = Math.min(1, w.t);
      try {
        w.f(sm(k), k);
      } catch (e) {
        console.warn(e);
        w.t = 2;
      }
      if (w.t >= 1) {
        L.splice(i, 1);
        w.r();
      }
    }
  });
  return (s, f) => new Promise((r) => L.push({ t: 0, s, f, r }));
}
/** Small things in these groups are not drawn from far away. Uses layers, so what a module hides itself stays hidden. */
export function farCull(ctx, groups, k = 1) {
  let t = Math.random() * 0.4;
  const q = new T.Vector3(),
    s = new T.Vector3();
  ctx.update((dt, tt, P) => {
    if ((t -= dt) > 0) return;
    t = 0.45;
    const cam = game()?.mode === 'shot' ? game().camera.position : P;
    for (const g of groups) {
      if (!g.visible) continue;
      for (const o of g.children) {
        let r = o.userData.farR;
        if (r === undefined) {
          r = 0;
          o.traverse((n) => {
            if (!n.geometry) return;
            n.geometry.boundingSphere ?? n.geometry.computeBoundingSphere();
            r = Math.max(r, n.isInstancedMesh ? 9 : n.geometry.boundingSphere.radius * n.getWorldScale(s).x);
          });
          o.userData.farR = r;
        }
        if (r > 1.6 || !r) continue;
        o.getWorldPosition(q);
        const near = Math.hypot(q.x - cam.x, q.z - cam.z) < clamp(r * (ctx.low ? 30 : 85), ctx.low ? 3.4 : 6, ctx.low ? 15 : 40) * k;
        if (o.userData.far === !near) continue;
        o.userData.far = !near;
        o.traverse((n) => {
          n.layers.mask = near ? 1 : 0;
        });
      }
    }
  });
}
/** A bean bag, 0.95 m wide, 0.68 m high at the back, opening towards +z. */
export function beanbag(b, colour, low, s = 1) {
  const st = (t) => sm(clamp(t, 0, 1));
  return b
    .surface('fabric')
    .sheet(
      colour,
      new T.Matrix4(),
      low ? 18 : 56,
      low ? 11 : 30,
      (u, v, o) => {
        const a = u * Math.PI * 2,
          t = v * Math.PI,
          r = Math.sin(t) ** 0.62,
          y = (1 - Math.cos(t)) / 2,
          fold = Math.sin(t) * (0.011 * Math.sin(a * 7 + Math.sin(v * 9)) + 0.007 * Math.sin(a * 13 - v * 12)),
          R = 0.475 * (1 - 0.16 * y) + fold,
          x = Math.sin(a) * r * R,
          z = Math.cos(a) * r * R,
          H = 0.33 + 0.36 * st((0.1 - z) / 0.46) - 0.05 * Math.exp(-((x * x + (z - 0.12) ** 2) / 0.03));
        o.set(x * s, Math.max(0, y * H + fold * 0.4 * y) * s, (z - 0.06 * y) * s);
      },
      { loop: true },
    )
    .surface()
    .tube(
      '#23282a',
      [
        [-0.05 * s, 0.6 * s, -0.36 * s],
        [0, 0.69 * s, -0.375 * s],
        [0.05 * s, 0.6 * s, -0.36 * s],
      ],
      0.008,
      { seg: 6 },
    );
}
