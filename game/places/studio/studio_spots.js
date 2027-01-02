// What is left to ask in the studio. Everything one can touch is in studio_hands.js.
export function spots({ ctx, Y, at }) {
  const day = (S) => `${S.week}.${S.day}`,
    once = (api, k) => {
      const d = day(api.S);
      if (api.flag(k) === d) return false;
      api.flag(k, d);
      return true;
    };
  let pct = 0,
    T0 = 0,
    boost = 0,
    boostDay = '';
  const prog = (S) => Math.min(1, Math.max(0.02, (S.min / 60 - 7.5) / 17 + boost));
  ctx.updates.push((dt, t, p, S) => {
    if (!S || Math.abs(p.y - Y) > 3 || Math.abs(T0 - t) < 0.4) return;
    T0 = t;
    if (boostDay !== day(S)) {
      boostDay = day(S);
      boost = 0;
    }
    const q = prog(S);
    if (Math.abs(q - pct) > 0.002) {
      pct = q;
      ctx.studioBar(q);
    }
  });
  ctx.spot({
    id: 'studio-render',
    at: at.render.slice(0, 3),
    r: 1.3,
    text: 'Check the render',
    act: async (api) => {
      const p = prog(api.S),
        n = Math.floor(p * 100);
      api.sfx('tick');
      if (p >= 1) {
        if (once(api, 'render')) {
          api.fx({ sanity: 8 });
          if (api.S.best.panels > 0) api.S.best.panels = Math.min(1, api.S.best.panels + 0.05);
          api.sfx('perfect');
          await api.ask('Render machine', '100 percent. It is beautiful. There is a man floating 30 cm above the lawn. He stays.');
        } else api.toast('Done already. You look at the floating man again.');
        return;
      }
      const left = Math.max(0.2, (1 - p) * 17),
        r = await api.ask(
          'Render machine',
          `${n} percent. ${left < 1 ? 'Less than an hour' : 'About ' + Math.round(left) + ' hours'} left, it says. The bar moved one pixel. You saw it.`,
          [
            ['Stare at it', 'stare'],
            ['Lower the samples', 'low'],
            ['Leave it alone', 'no'],
          ],
        );
      if (r === 'stare') {
        api.pass(10, false);
        api.fx({ sanity: -1 });
        api.toast('Ten minutes. It did not go faster. It never does.');
      }
      if (r === 'low') {
        boost += 0.12;
        api.sfx('ok');
        api.toast('Grainier, but the bar jumps. Call it atmosphere.');
        T0 = -9;
      }
    },
  });
}
