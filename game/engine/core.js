// What every module gets: ctx. Solids, floors, stairs, lifts, lamps, people and things to do. Owned by the lead: do not edit.
import * as T from './three.module.min.js';
import { U, clamp, POTATO } from './kit.js';
import { inside } from './plan.js';
const CELL = 10,
  key = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
export function createCtx(scene, low) {
  const solids = [],
    grid = new Map(),
    floors = [],
    ramps = [],
    rooms = [],
    spots = [],
    people = [],
    lifts = [],
    lamps = [],
    updates = [],
    places = {},
    nav = [];
  const box4 = (x0, x1, z0, z1) => [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ];
  const bounds = (p) =>
    p.reduce((b, [x, z]) => [Math.min(b[0], x), Math.max(b[1], x), Math.min(b[2], z), Math.max(b[3], z)], [1e9, -1e9, 1e9, -1e9]);
  function solid(poly, y0 = 0, y1 = 3, cam = true) {
    const s = { poly, y0, y1, b: bounds(poly), cam };
    solids.push(s);
    enter(s);
    return s;
  }
  function enter(s) {
    s.cells = [];
    for (let x = Math.floor((s.b[0] - 1) / CELL); x <= Math.floor((s.b[1] + 1) / CELL); x++)
      for (let z = Math.floor((s.b[2] - 1) / CELL); z <= Math.floor((s.b[3] + 1) / CELL); z++) {
        const k = x + ',' + z;
        (grid.get(k) ?? grid.set(k, []).get(k)).push(s);
        s.cells.push(k);
      }
  }
  const ctx = {
    scene,
    low,
    U,
    places,
    spots,
    people,
    lifts,
    rooms,
    lamps,
    solids,
    floors,
    ramps,
    updates,
    nav,
    /** Moves a solid to a new outline (null = away for now, [] = away for good). For doors, drawers and trolleys. */
    moveSolid(s, poly) {
      if (!s) return;
      if (!poly || !poly.length) {
        s.b = [1e9, -1e9, 1e9, -1e9];
        s.shape = null;
        if (poly) {
          for (const k of s.cells) {
            const l = grid.get(k),
              i = l?.indexOf(s) ?? -1;
            if (i >= 0) l.splice(i, 1);
          }
          const i = solids.indexOf(s);
          if (i >= 0) solids.splice(i, 1);
        }
        return;
      }
      s.poly = poly;
      s.b = bounds(poly);
      s.shape = null;
      const c = [Math.floor(s.b[0] / CELL), Math.floor(s.b[1] / CELL), Math.floor(s.b[2] / CELL), Math.floor(s.b[3] / CELL)];
      if (![0, 1].every((i) => [2, 3].every((j) => s.cells.includes(c[i] + ',' + c[j])))) {
        for (const k of s.cells) {
          const l = grid.get(k),
            i = l?.indexOf(s) ?? -1;
          if (i >= 0) l.splice(i, 1);
        }
        enter(s);
      }
    },
    solidsAt: (x, z) => grid.get(key(x, z)) ?? [],
    /** Things one cannot walk through, between heights y0 and y1. cam: the camera also stays out (leave true for walls, false for furniture and thin rails). */
    solid,
    box: (x0, x1, z0, z1, y0 = 0, y1 = 3, cam = false) => solid(box4(x0, x1, z0, z1), y0, y1, cam),
    /** Rotated box: middle, full width and depth, rotation.y. */
    rbox(x, z, w, d, r, y0 = 0, y1 = 1, cam = false) {
      const c = Math.cos(r),
        s = Math.sin(r),
        q = (a, b) => [x + c * a + s * b, z - s * a + c * b];
      return solid([q(-w / 2, -d / 2), q(w / 2, -d / 2), q(w / 2, d / 2), q(-w / 2, d / 2)], y0, y1, cam);
    },
    disc: (x, z, r, y0 = 0, y1 = 3, cam = false) =>
      solid(
        Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * 0.785) * r, z + Math.sin(i * 0.785) * r]),
        y0,
        y1,
        cam,
      ),
    wall(ax, az, bx, bz, t = 0.25, y0 = 0, y1 = 3, cam = true) {
      const l = Math.hypot(bx - ax, bz - az) || 1,
        nx = ((-(bz - az) / l) * t) / 2,
        nz = (((bx - ax) / l) * t) / 2;
      return solid(
        [
          [ax + nx, az + nz],
          [bx + nx, bz + nz],
          [bx - nx, bz - nz],
          [ax - nx, az - nz],
        ],
        y0,
        y1,
        cam,
      );
    },
    /** A walkable level. The ground (y = 0) is everywhere already. ceil = height of the ceiling above it, if any: keeps the camera under it. */
    floor(poly, y, o = {}) {
      floors.push({ poly, y, b: bounds(poly), ceil: o.ceil ?? null, name: o.name ?? '' });
    },
    /** Stairs or a slope one walks up: from a [x,y,z] to b [x,y,z], w wide. */
    ramp(a, b, w = 2) {
      ramps.push({ a, b, w });
    },
    /** Lift or stair door: one press asks for the level. stops: [{ level: 'Level 5', y, x, z, h, note }] where x, z is where you step out and h the way you face. */
    lift(id, name, stops) {
      lifts.push({ id, name, stops });
    },
    /** Interior group, hidden unless the player is within `near` metres of its middle and close in height. Put everything of a room in ONE group. */
    room(group, x, y, z, near = 45, dy = 7) {
      rooms.push({ group, x, y, z, near, dy });
      scene.add(group);
      return group;
    },
    /** A lamp: only the nearest few are real lights. day = share of its strength in daytime (indoor 1, street 0). */
    lamp(x, y, z, power = 40, range = 16, color = '#ffe2b8', day = 1) {
      lamps.push({ x, y, z, power, range, color, day });
    },
    /** Something to do: { id, at: [x, y, z], r?, text, when?(hour, S) -> true | 'reason it is closed', act?: async (api) => {}, say?: string | string[], fx?: { energy, sanity, cash }, min?: minutes it takes } */
    spot(o) {
      spots.push({ r: 2.2, ...o });
      return o;
    },
    /** Somebody who stays around: { at: [x, y, z], h, look: number | 'prof' | 'staff' | 'uncle' | 'auntie' | 'guard', pose: 'stand' | 'sit' | 'type' | 'cut' | 'phone' | 'sleep' | 'talk' | 'walk', seat?: seat height, path?: [[x, z], ...], name?, lines: [...], hours?: [from, to], talk?: async (api) => {} } */
    person(o) {
      people.push({ pose: 'stand', look: people.length + 1, lines: [], hours: [0, 30], ...o });
      return o;
    },
    place(id, x, y, z, h = 0) {
      places[id] = { x, y, z, h };
    },
    update: (f) => updates.push(f),
  };
  // ---- handled things: hands.js puts the real ones in. Until then (or if it fails to load) they are simply there. How to use them: docs/HANDS.md
  for (const k of ['thing', 'slot', 'hinge', 'slider', 'knob', 'button', 'surface', 'pushable', 'seat', 'pour'])
    ctx[k] = (o = {}) => {
      try {
        const m = o.mesh;
        if (m && !m.parent) {
          scene.add(m);
          if (Array.isArray(o.at)) m.position.set(...o.at);
          if (typeof o.r === 'number') m.rotation.y = o.r;
        }
      } catch {
        /* never mind */
      }
      return {
        mesh: o.mesh ?? null,
        value: o.value ?? 0,
        set(v) {
          this.value = v;
        },
        remove() {
          o.mesh?.removeFromParent?.();
        },
      };
    };
  // ---- walking
  const near = (x, z) => grid.get(key(x, z)) ?? [];
  ctx.ceilAt = (x, z, y) => {
    let c = Infinity;
    for (const f of floors)
      if (f.ceil !== null && Math.abs(f.y - y) < 1.2 && x > f.b[0] && x < f.b[1] && z > f.b[2] && z < f.b[3] && inside(f.poly, x, z))
        c = Math.min(c, f.ceil);
    return c;
  };
  ctx.heightAt = (x, z, y) => {
    let h = 0;
    for (const f of floors)
      if (f.y > h && f.y <= y + 0.65 && x > f.b[0] && x < f.b[1] && z > f.b[2] && z < f.b[3] && inside(f.poly, x, z)) h = f.y;
    for (const r of ramps) {
      const dx = r.b[0] - r.a[0],
        dz = r.b[2] - r.a[2],
        L = dx * dx + dz * dz,
        t = ((x - r.a[0]) * dx + (z - r.a[2]) * dz) / L;
      if (t < 0 || t > 1) continue;
      if (Math.abs((x - r.a[0]) * dz - (z - r.a[2]) * dx) / Math.sqrt(L) > r.w / 2) continue;
      const q = r.a[1] + (r.b[1] - r.a[1]) * t;
      if (q > h && q <= y + 0.75) h = q;
    }
    return h;
  };
  ctx.pushOut = (o, y, r) => {
    for (const s of near(o.x, o.z)) {
      if (
        s.y1 < y + 0.3 ||
        s.y0 > y + 1.5 ||
        o.x < s.b[0] - r ||
        o.x > s.b[1] + r ||
        o.z < s.b[2] - r ||
        o.z > s.b[3] + r ||
        (ctx.crouch?.on && o === ctx.crouch.P && ctx.crouch.under(s, y))
      )
        continue;
      const P = s.poly;
      let bd = 1e9,
        bx = 0,
        bz = 0;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [ax, az] = P[j],
          [cx, cz] = P[i],
          dx = cx - ax,
          dz = cz - az,
          t = clamp(((o.x - ax) * dx + (o.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1),
          qx = ax + dx * t,
          qz = az + dz * t,
          d = Math.hypot(o.x - qx, o.z - qz);
        if (d < bd) {
          bd = d;
          bx = qx;
          bz = qz;
        }
      }
      const inn = inside(P, o.x, o.z);
      if (!inn && bd >= r) continue;
      const l = bd || 1e-4;
      if (inn) {
        o.x = bx + ((bx - o.x) / l) * r;
        o.z = bz + ((bz - o.z) / l) * r;
      } else {
        o.x = bx + ((o.x - bx) / l) * r;
        o.z = bz + ((o.z - bz) / l) * r;
      }
    }
  };
  ctx.blocked = (x, y, z) => {
    for (const s of near(x, z))
      if (s.cam && y > s.y0 - 0.1 && y < s.y1 + 0.1 && x > s.b[0] - 0.15 && x < s.b[1] + 0.15 && z > s.b[2] - 0.15 && z < s.b[3] + 0.15) {
        if (inside(s.poly, x, z)) return true;
        const P = s.poly;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
          const [ax, az] = P[j],
            [cx, cz] = P[i],
            dx = cx - ax,
            dz = cz - az,
            t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
          if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 0.15) return true;
        }
      }
    return false;
  };
  // ---- real lights for the lamps close by
  const bulbs = Array.from({ length: POTATO ? 2 : low ? 4 : 7 }, () => {
    const l = new T.PointLight('#fff', 0, 16, 1.5);
    scene.add(l);
    return l;
  });
  ctx.light = (x, y, z, day) => {
    const L = lamps.map((l) => [Math.hypot(l.x - x, (l.y - y - 2) * 2.5, l.z - z), l]).sort((a, b) => a[0] - b[0]);
    bulbs.forEach((b, i) => {
      const l = L[i]?.[1];
      if (!l) {
        b.intensity = 0;
        return;
      }
      b.position.set(l.x, l.y, l.z);
      b.color.set(l.color);
      b.distance = l.range;
      b.intensity = l.power * (l.day * day + (1 - day)) * clamp((60 - L[i][0]) / 15, 0, 1);
    });
  };
  ctx.cull = (x, y, z) => {
    for (const r of rooms) r.group.visible = Math.hypot(r.x - x, r.z - z) < r.near && Math.abs(r.y - y) < r.dy;
  };
  return ctx;
}
