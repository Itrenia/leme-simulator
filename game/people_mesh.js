// Mesh tools for the people, plain arrays only (no three.js): normals, a welding and thinning step for LODs, closest point search, binding.
// Used in the browser by people_base.js and offline by tools/people_lod.mjs.

/** Smooth vertex normals (area weighted). pos: Float32Array xyz, tri: index array. weld (optional): vertex -> vertex whose normal it shares. */
export function normalsOf(pos, tri, out = new Float32Array(pos.length), weld = null) {
  out.fill(0);
  for (let i = 0; i < tri.length; i += 3) {
    let a = tri[i], b = tri[i + 1], c = tri[i + 2]; const A = a * 3, B = b * 3, C = c * 3;
    const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], vx = pos[C] - pos[A], vy = pos[C + 1] - pos[A + 1], vz = pos[C + 2] - pos[A + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (weld) { a = weld[a]; b = weld[b]; c = weld[c]; }
    out[a * 3] += x; out[a * 3 + 1] += y; out[a * 3 + 2] += z; out[b * 3] += x; out[b * 3 + 1] += y; out[b * 3 + 2] += z; out[c * 3] += x; out[c * 3 + 1] += y; out[c * 3 + 2] += z;
  }
  for (let i = 0, n = out.length / 3; i < n; i++) { const w = weld ? weld[i] : i; if (w !== i) continue; const k = i * 3, l = 1 / (Math.sqrt(out[k] * out[k] + out[k + 1] * out[k + 1] + out[k + 2] * out[k + 2]) || 1); out[k] *= l; out[k + 1] *= l; out[k + 2] *= l; }
  if (weld) for (let i = 0, n = out.length / 3; i < n; i++) if (weld[i] !== i) { const k = i * 3, q = weld[i] * 3; out[k] = out[q]; out[k + 1] = out[q + 1]; out[k + 2] = out[q + 2]; }
  return out;
}

/** Thins a mesh by collapsing edges onto one of their ends, so the result is only a new index over the SAME vertices.
 *  o: { weight: Float32Array per vertex (more = keep longer), lock: Uint8Array per vertex (1 = never remove) }. Returns a Uint32Array of about `tris` triangles. */
export function simplify(pos, tri, tris, o = {}) {
  const nv = pos.length / 3, nt = tri.length / 3, Q = new Float64Array(nv * 10), T = Uint32Array.from(tri), alive = new Uint8Array(nt).fill(1), W = o.weight, lock = o.lock;
  const at = Array.from({ length: nv }, () => null); for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) (at[T[t * 3 + k]] ??= []).push(t);
  const plane = (v, a, b, c, d, w) => { const q = v * 10; Q[q] += w * a * a; Q[q + 1] += w * a * b; Q[q + 2] += w * a * c; Q[q + 3] += w * a * d; Q[q + 4] += w * b * b; Q[q + 5] += w * b * c; Q[q + 6] += w * b * d; Q[q + 7] += w * c * c; Q[q + 8] += w * c * d; Q[q + 9] += w * d * d; };
  const nrm = (a, b, c) => { a *= 3; b *= 3; c *= 3; const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
  const edges = new Map(), K = (a, b) => (a < b ? a * nv + b : b * nv + a);
  for (let t = 0; t < nt; t++) { const [a, b, c] = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], n = nrm(a, b, c), l = Math.hypot(...n); if (l < 1e-14) { alive[t] = 0; continue; } const x = n[0] / l, y = n[1] / l, z = n[2] / l, d = -(x * pos[a * 3] + y * pos[a * 3 + 1] + z * pos[a * 3 + 2]); for (const v of [a, b, c]) plane(v, x, y, z, d, l); for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = K(p, q); edges.set(k, edges.has(k) ? -1 : t); } }
  for (const [k, t] of edges) if (t >= 0) { const b = k % nv, a = (k - b) / nv, n = nrm(T[t * 3], T[t * 3 + 1], T[t * 3 + 2]), ex = pos[b * 3] - pos[a * 3], ey = pos[b * 3 + 1] - pos[a * 3 + 1], ez = pos[b * 3 + 2] - pos[a * 3 + 2], x = ey * n[2] - ez * n[1], y = ez * n[0] - ex * n[2], z = ex * n[1] - ey * n[0], l = Math.hypot(x, y, z) || 1, L2 = ex * ex + ey * ey + ez * ez; const d = -(x * pos[a * 3] + y * pos[a * 3 + 1] + z * pos[a * 3 + 2]) / l; for (const v of [a, b]) plane(v, x / l, y / l, z / l, d, L2 * 4); }
  const err = (q, v) => { const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; return Q[q] * x * x + 2 * Q[q + 1] * x * y + 2 * Q[q + 2] * x * z + 2 * Q[q + 3] * x + Q[q + 4] * y * y + 2 * Q[q + 5] * y * z + 2 * Q[q + 6] * y + Q[q + 7] * z * z + 2 * Q[q + 8] * z + Q[q + 9]; };
  // a heap of collapses from -> to; old entries are spotted by a counter per vertex
  const H = [], ver = new Uint32Array(nv), push = (e) => { let i = H.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= e[0]) break; H[i] = H[p]; i = p; } H[i] = e; };
  const pop = () => { const r = H[0], e = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; H[i] = H[c]; i = c; } H[i] = e; } return r; };
  const offer = (a, b) => { if (lock?.[a]) return; const dx = pos[a * 3] - pos[b * 3], dy = pos[a * 3 + 1] - pos[b * 3 + 1], dz = pos[a * 3 + 2] - pos[b * 3 + 2], l2 = dx * dx + dy * dy + dz * dz; push([(Math.max(0, err(a * 10, b) + err(b * 10, b) * 0.5) + l2 * l2 * 1e-3) * (W ? W[a] : 1), a, b, ver[a], ver[b]]); };
  for (const k of edges.keys()) { const b = k % nv, a = (k - b) / nv; offer(a, b); offer(b, a); }
  let left = 0; for (let t = 0; t < nt; t++) left += alive[t];
  while (left > tris && H.length) {
    const [, a, b, va, vb] = pop(); if (ver[a] !== va || ver[b] !== vb || !at[a] || !at[b]) continue;
    // no flips, no pinching: the two ends may share at most two neighbours
    let ok = true; const na = new Set(), nb = new Set(); for (const t of at[a]) if (alive[t]) for (let k = 0; k < 3; k++) na.add(T[t * 3 + k]); for (const t of at[b]) if (alive[t]) for (let k = 0; k < 3; k++) nb.add(T[t * 3 + k]); let both = 0; for (const v of na) if (v !== a && v !== b && nb.has(v)) both++; if (both > 2) continue;
    for (const t of at[a]) { if (!alive[t]) continue; const i = t * 3, q = [T[i], T[i + 1], T[i + 2]]; if (q.includes(b)) continue; const n0 = nrm(...q), n1 = nrm(...q.map((v) => (v === a ? b : v))), l0 = Math.hypot(...n0), l1 = Math.hypot(...n1); if (l1 < 1e-12 || (n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2]) / (l0 * l1) < 0.25) { ok = false; break; } }
    if (!ok) continue;
    for (const t of at[a]) { if (!alive[t]) continue; const i = t * 3; if (T[i] === b || T[i + 1] === b || T[i + 2] === b) { alive[t] = 0; left--; continue; } for (let k = 0; k < 3; k++) if (T[i + k] === a) T[i + k] = b; at[b].push(t); }
    at[a] = null; at[b] = at[b].filter((t) => alive[t]); for (let k = 0; k < 10; k++) Q[b * 10 + k] += Q[a * 10 + k]; ver[b]++;
    const near = new Set(); for (const t of at[b]) for (let k = 0; k < 3; k++) near.add(T[t * 3 + k]); near.delete(b); for (const v of near) { offer(b, v); offer(v, b); }
  }
  const out = new Uint32Array(left * 3); let n = 0; for (let t = 0; t < nt; t++) if (alive[t]) { out[n++] = T[t * 3]; out[n++] = T[t * 3 + 1]; out[n++] = T[t * 3 + 2]; } return out;
}

/** Closest point on a triangle a b c (offsets into P) to x y z: returns the share of a, b, c in R[0..2] and the squared distance. */
export function closest(P, a, b, c, x, y, z, R) {
  const ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az, px = x - ax, py = y - ay, pz = z - az;
  const d1 = ux * px + uy * py + uz * pz, d2 = vx * px + vy * py + vz * pz, uu = ux * ux + uy * uy + uz * uz, vv = vx * vx + vy * vy + vz * vz, uv = ux * vx + uy * vy + uz * vz; let s, t; const det = uu * vv - uv * uv;
  s = (vv * d1 - uv * d2) / (det || 1e-20); t = (uu * d2 - uv * d1) / (det || 1e-20);
  if (s < 0 || t < 0 || s + t > 1) { // the closest point of the three edges
    let a1 = d1 / (uu || 1e-20), a2 = d2 / (vv || 1e-20), w = (d2 - d1 + uu - uv) / (uu + vv - 2 * uv || 1e-20); a1 = a1 < 0 ? 0 : a1 > 1 ? 1 : a1; a2 = a2 < 0 ? 0 : a2 > 1 ? 1 : a2; w = w < 0 ? 0 : w > 1 ? 1 : w; const pp = px * px + py * py + pz * pz, e1 = pp - 2 * a1 * d1 + a1 * a1 * uu, e2 = pp - 2 * a2 * d2 + a2 * a2 * vv, r = 1 - w, e3 = pp - 2 * (r * d1 + w * d2) + r * r * uu + 2 * r * w * uv + w * w * vv;
    if (e1 <= e2 && e1 <= e3) { s = a1; t = 0; } else if (e2 <= e3) { s = 0; t = a2; } else { s = r; t = w; } }
  const dx = px - s * ux - t * vx, dy = py - s * uy - t * vy, dz = pz - s * uz - t * vz; R[0] = 1 - s - t; R[1] = s; R[2] = t; return dx * dx + dy * dy + dz * dz;
}

/** A grid over triangles for closest point questions. find(x, y, z, far) -> { t: triangle number, w: [a, b, c], d: distance } or null. */
export function finder(P, tri, cell = 0.02) {
  const nt = tri.length / 3, M = new Float32Array(nt * 4), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < tri.length; i++) for (let k = 0; k < 3; k++) { const v = P[tri[i] * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  const nx = Math.floor((hi[0] - lo[0]) / cell) + 1, ny = Math.floor((hi[1] - lo[1]) / cell) + 1, nz = Math.floor((hi[2] - lo[2]) / cell) + 1, head = new Int32Array(nx * ny * nz + 1), c = [0, 0, 0, 0, 0, 0], span = (t) => { for (let k = 0; k < 3; k++) { const a = P[tri[t * 3] * 3 + k], b = P[tri[t * 3 + 1] * 3 + k], d = P[tri[t * 3 + 2] * 3 + k]; c[k] = Math.floor((Math.min(a, b, d) - lo[k]) / cell); c[k + 3] = Math.floor((Math.max(a, b, d) - lo[k]) / cell); } };
  for (let t = 0; t < nt; t++) { span(t); for (let i = c[0]; i <= c[3]; i++) for (let j = c[1]; j <= c[4]; j++) for (let l = c[2]; l <= c[5]; l++) head[(i * ny + j) * nz + l + 1]++; } for (let i = 1; i < head.length; i++) head[i] += head[i - 1]; const list = new Int32Array(head[head.length - 1]), at = head.slice();
  for (let t = 0; t < nt; t++) { span(t); for (let i = c[0]; i <= c[3]; i++) for (let j = c[1]; j <= c[4]; j++) for (let l = c[2]; l <= c[5]; l++) list[at[(i * ny + j) * nz + l]++] = t; const a = tri[t * 3] * 3, b = tri[t * 3 + 1] * 3, d = tri[t * 3 + 2] * 3, m = t * 4; for (let k = 0; k < 3; k++) M[m + k] = (P[a + k] + P[b + k] + P[d + k]) / 3; let r = 0; for (const v of [a, b, d]) { const x = P[v] - M[m], y = P[v + 1] - M[m + 1], z = P[v + 2] - M[m + 2]; r = Math.max(r, x * x + y * y + z * z); } M[m + 3] = Math.sqrt(r); }
  const R = [0, 0, 0], seen = new Int32Array(nt); let turn = 0, best = 0, root = 0, bt = -1, w0 = 0, w1 = 0, w2 = 0;
  return (x, y, z, far = 0.6, ok = null) => { const ci = Math.floor((x - lo[0]) / cell), cj = Math.floor((y - lo[1]) / cell), cl = Math.floor((z - lo[2]) / cell), n = Math.ceil(far / cell); best = far * far; root = far; bt = -1; turn++; const r0 = Math.max(0, -ci, ci - nx + 1, -cj, cj - ny + 1, -cl, cl - nz + 1);
    for (let r = r0; r <= n; r++) { if (bt >= 0 && (r - 1) * cell > root) break; const i1 = Math.min(nx - 1, ci + r), j1 = Math.min(ny - 1, cj + r); for (let i = Math.max(0, ci - r); i <= i1; i++) for (let j = Math.max(0, cj - r); j <= j1; j++) { const step = i === ci - r || i === ci + r || j === cj - r || j === cj + r || r === 0 ? 1 : 2 * r; for (let l = cl - r; l <= cl + r; l += step) { if (l < 0 || l >= nz) continue; const k = (i * ny + j) * nz + l; for (let e = head[k], e1 = head[k + 1]; e < e1; e++) { const q = list[e]; if (seen[q] === turn) continue; seen[q] = turn; const m = q * 4, ex = x - M[m], ey = y - M[m + 1], ez = z - M[m + 2], reach = root + M[m + 3]; if (ex * ex + ey * ey + ez * ez > reach * reach || (ok && !ok(q * 3))) continue; const d = closest(P, tri[q * 3] * 3, tri[q * 3 + 1] * 3, tri[q * 3 + 2] * 3, x, y, z, R); if (d < best) { best = d; root = Math.sqrt(d); bt = q * 3; w0 = R[0]; w1 = R[1]; w2 = R[2]; } } } } }
    return bt < 0 ? null : { t: bt, w: [w0, w1, w2], d: root }; };
}
