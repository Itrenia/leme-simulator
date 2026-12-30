// Two big friendly thumps on the shoulder blades with both flat hands: reach, wind up, thump, wind up, thump, let go.
// backpat(t) -> { hands: [[outward, height, forward], ...], lean, turn, curl } in metres of an average body; t in seconds since the start.
export const BACKPAT = { secs: 1.5, gap: 0.57, thumps: [0.42, 0.82] };
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
export function backpat(t) {
  const up = ss(0, 0.2, t), off = ss(1.1, BACKPAT.secs, t); let hit = 0; for (const h of BACKPAT.thumps) hit = Math.max(hit, ss(h - 0.1, h, t) * (1 - ss(h + 0.1, h + 0.26, t)));
  const hands = [0, 1].map((j) => [mix(0.2, 0.12, hit), mix(1.0, mix(1.38, 1.27, hit), up) - 0.3 * off, mix(0.2, mix(0.2, 0.4, hit), up) - 0.05 * off + j * 0.012]);
  return { hands, lean: (0.2 * hit - 0.06 * up) * (1 - off), turn: 0, curl: 0.05 };
}
