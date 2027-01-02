// For browser.mjs: node tools/browser.mjs tools/frames.mjs [--tier low]. Walks around from the title on while the rooms are still being built and says how long frames and blocks took.
export default async ({ js, wait, key, log }) => {
  await js(() => {
    window.__F = [];
    window.__L = [];
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) __L.push([Math.round(e.startTime), Math.round(e.duration)]);
    }).observe({ type: 'longtask' });
    let t = performance.now();
    const f = (n) => {
      __F.push(n - t);
      t = n;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
    __leme.begin();
  });
  const say = async (what) =>
    log(
      what.padEnd(34),
      await js(() => {
        const a = __F
            .splice(0)
            .slice(1)
            .sort((p, q) => p - q),
          l = __L
            .splice(0)
            .map((q) => q[1])
            .sort((p, q) => q - p),
          sum = a.reduce((p, q) => p + q, 0);
        return `${((1000 * a.length) / sum).toFixed(0)} fps, worst frames ${a
          .slice(-4)
          .reverse()
          .map((x) => x.toFixed(0))
          .join(' ')} ms, blocks over 50 ms: ${l.length} (${l.slice(0, 8).join(' ')})`;
      }),
    );
  await wait(300);
  await js(() => void __F.splice(0));
  for (let i = 0; i < 6; i++) {
    await key.press('w', 700);
    await key.press('a', 300);
  }
  await js(() => __leme.rest);
  await say('while rooms are being built');
  for (const [n, p] of [
    ['studio, first sight', [-45.5, 18.82, -48, 0]],
    ['Fab Lab, first sight', [-25.3, 5, -95, 0]],
    ['canteen, first sight', [-81.8, 5, -40, 0]],
    ['lecture theatre, first sight', [-121.1, 0.61, 51, 0]],
    ['library, first sight', [-37.5, 0.05, 43.3, 0]],
  ]) {
    await js((q) => __leme.go(...q), p);
    await wait(300);
    await key.press('w', 1500);
    await wait(700);
    await say(n);
  }
  await js(() => __leme.go(0, 0, 14, 3));
  await wait(1500);
  await js(() => void (__F.splice(0), __L.splice(0)));
  for (let i = 0; i < 12; i++) {
    await key.press('w', 1200);
    await key.press('d', 200);
  }
  await say('walking outside, 17 s');
};
