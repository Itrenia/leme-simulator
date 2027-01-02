// The heart of the campus, dressed: the learning spine between buildings 1 and 2, the ground round the Campus Centre and building 3, the sides of the covered walk.
// dress_plaza_kit.js = the furniture, dress_plaza_live.js = all that is printed or moves in the wind (one mesh), dress_plaza_fair.js = the spine, dress_plaza_centre.js = the rest.
import { live } from './dress_plaza_live.js';
import { exact } from './dress_plaza_kit.js';
import fair from './dress_plaza_fair.js';
import centre from './dress_plaza_centre.js';
export const part = { kind: 'dress', order: 30 };
export default async function (D) {
  const { ctx } = D,
    L = live(ctx),
    miss = [];
  /** Like D.put, but may stand on the edge of a main way, and remembers what found no room. */
  const put = (id, x, z, ry = 0, o = {}) => {
    const ok = D.put(id, x, z, ry, { ok: ['walk'], ...o });
    if (!ok) miss.push(`${id} ${x.toFixed(1)},${z.toFixed(1)}`);
    return ok;
  };
  const tri = {},
    stock0 = D.stock;
  let t0 = 0;
  D.stock = (id, make) => stock0(id, (q) => make(exact(q)));
  exact(D.b);
  const K = {
    L,
    put,
    miss,
    Y0: 0.012,
    /** A drawn Build as stock. */ stock: (id, q) => stock0(id, (t) => t.copy(q)),
    /** How many triangles the last stretch took. */ count(k) {
      tri[k] = Math.round(D.b.in / 3) - t0;
      t0 = Math.round(D.b.in / 3);
    },
  };
  /** Small meshes of our own: seen up to `see` metres from x, z (0 = leave that to the hands), with a shadow up to `shade`. One cheap test a frame for all of them. */
  const lone = [];
  K.far = (m, x, z, see, shade) => {
    lone.push({ m, x, z, see, shade });
    return m;
  };
  D.alive(
    0,
    0,
    1e6,
    (dt, d, t, P) => {
      for (const q of lone) {
        const r = Math.hypot(P.x - q.x, P.z - q.z);
        if (q.see) q.m.visible = r < q.see;
        q.m.castShadow = r < q.shade;
      }
    },
    { dy: 1e6 },
  );
  await fair(D, K);
  await D.breath();
  await centre(D, K);
  await D.breath();
  const made = L.done();
  setTimeout(() => {
    if (ctx.dress?.plaza) Object.assign(ctx.dress.plaza, { live: made.tri, parts: tri, miss });
  }, 0);
}
