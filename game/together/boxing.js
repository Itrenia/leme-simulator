// The rules of boxing: numbers and pure functions. The server (server/src) judges with them, the game draws with them.
/** secs: whole move, hit: when it lands (so long the other one can see it coming), dmg, reach: metres, gap: until the next punch. */
export const MOVE = {
    jab: { secs: 0.52, hit: 0.28, dmg: 7, reach: 1.35, gap: 0.5 },
    heavy: { secs: 1.25, hit: 0.5, dmg: 18, reach: 1.45, gap: 1.15 },
    dodge: { secs: 0.45, gap: 1.1 },
  },
  ROUND = { n: 3, secs: 45, rest: 6, ready: 6 },
  HP = 100,
  /** The ring: middle on the campus, half the width inside the ropes, where the two start. */
  RING = { x: 30, z: 50, r: 2.75, start: 1.5 },
  MAX = 12;
/** How much of a punch gets through. */
export const through = (kind, guard, dodging) => (dodging ? 0 : guard ? (kind === 'heavy' ? 0.45 : 0.15) : 1);
/** a hits b? Positions { x, z, h }. slack: metres given to the one who punches, because his picture of the other is a moment old. */
export function lands(kind, a, b, slack = 0.35) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    d = Math.hypot(dx, dz);
  return d < MOVE[kind].reach + slack && (d < 0.3 || (dx * Math.sin(a.h) + dz * Math.cos(a.h)) / d > 0.45);
}
/** First round of a knock-out: pairs of ids; who has nobody goes through. mix = a shuffled copy is made with this random(). */
export function draw(ids, random = Math.random) {
  const L = [...ids];
  for (let i = L.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [L[i], L[j]] = [L[j], L[i]];
  }
  const size = 2 ** Math.ceil(Math.log2(Math.max(2, L.length))),
    byes = size - L.length,
    out = [];
  for (let i = 0; i < byes; i++) out.push([L.shift(), null]);
  while (L.length) out.push([L.shift(), L.shift()]);
  return out;
}
/** Who won a round: [hp a, hp b] -> 0, 1 or -1 for a draw. */
export const roundTo = ([a, b]) => (a > b ? 0 : b > a ? 1 : -1);
