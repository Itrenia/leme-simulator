// The back pat, with both hands, from close behind: it looks like tying a ribbon on somebody's back. Reach, loop the two ends round each other, pull the bow tight, one pat on it, let go.
// backpat(t) -> { hands: [[outward, height, forward], ...], lean, turn, curl } in metres of an average body; t in seconds since the start.
// thumps: the moments one hears and the other feels (the pull and the pat).
export const BACKPAT = { secs: 2.5, gap: 0.55, thumps: [1.66, 2.04] };
const ss = (a, b, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, k) => a + (b - a) * k;
export function backpat(t) {
  const up = ss(0, 0.26, t),
    tie = ss(0.22, 0.4, t) * (1 - ss(1.42, 1.56, t)),
    pull = ss(1.5, 1.66, t) * (1 - ss(1.78, 1.94, t)),
    pat = ss(1.94, 2.04, t) * (1 - ss(2.08, 2.24, t)),
    off = ss(2.2, BACKPAT.secs, t),
    w = t * 11;
  const hands = [0, 1].map((j) => {
    const a = w + j * Math.PI,
      s = j ? -1 : 1; // the two hands go round each other, half a turn apart, and cross over in the middle
    const out = mix(0.2, 0.07, up) + tie * 0.045 * Math.cos(a) + pull * 0.17 + pat * 0.03,
      high = mix(1.0, 1.17, up) + tie * 0.045 * Math.sin(a) - pull * 0.02 + pat * 0.02 - 0.22 * off,
      fwd = mix(0.2, 0.37, up) + tie * 0.02 * Math.sin(a * 0.5) * s - pull * 0.05 + pat * 0.05 - 0.1 * off;
    return [mix(out, 0.2, off), high, fwd];
  });
  return {
    hands,
    lean: (0.07 * up + 0.05 * tie - 0.05 * pull + 0.06 * pat) * (1 - off),
    turn: 0.05 * tie * Math.sin(w * 0.5),
    curl: mix(0.05, 0.6, Math.max(tie, pull) * (1 - pat)),
  };
}
