// Plays by itself, the same way every time, and writes down what happened.
import * as clock from './clock.mjs';
import { createHash } from 'node:crypto';
const r2 = (v) => Math.round(v * 100) / 100;
export function player(G, { dice = 1, log = [] } = {}) {
  let s = dice * 7919 + 1;
  const P = G.P,
    rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const mode = () => document.documentElement.dataset.mode;
  const press = (code, type = 'down') => dispatchEvent(new KeyboardEvent('key' + type, { code, key: code, bubbles: true }));
  const tap = (code) => (press(code), press(code, 'up'));
  const problems = [],
    note = (t) =>
      problems.length < 40 &&
      problems.push(
        `${t} at ${[P.x, P.y, P.z].map(r2)} (${log
          .slice(-6)
          .map((q) => q.slice(0, 60))
          .join(' > ')})`,
      );
  let said = '';
  const step = async (sec) => {
    for (let i = 0; i < sec * 30; i++) {
      await clock.advance(1000 / 30);
      try {
        G.tick(clock.clock.now);
      } catch (e) {
        note('THROWS ' + (e.stack ?? e));
      }
      if (![P.x, P.y, P.z, P.h].every(Number.isFinite) || P.y < -0.5) {
        note('LOST');
        G.go(0, 0, 14, 0);
      }
    }
    const t = [...document.querySelectorAll('.u-toast')].map((q) => q.textContent).join('|');
    if (t && t !== said) log.push('says ' + t);
    said = t;
  };
  const buttons = () =>
    [...document.querySelectorAll('button')].filter(
      (x) =>
        x.offsetParent &&
        !x.disabled &&
        !x.closest('.hud') &&
        !x.closest('#title') &&
        !/restart|new week|start again|new game|load the campus|reload|^graphics/i.test(x.textContent),
    );
  const mark = (why) =>
    log.push(
      `${why} | ${mode()} ${[P.x, P.y, P.z, P.h].map(r2)} | ${G.act?.id ?? '-'} ${G.act?.t ?? ''} | ${createHash('sha1').update(JSON.stringify(G.S)).digest('hex').slice(0, 8)} $${G.S.cash} e${r2(G.S.energy)} s${r2(G.S.sanity)} m${r2(G.S.min)}`,
    );
  /** Answers whatever is open until one walks again. */
  const answer = async (max = 60) => {
    let n = 0;
    while (mode() !== 'walk' && n++ < max) {
      const B = buttons();
      if (B.length) {
        const b = B[Math.floor(rnd() * B.length)];
        log.push('click ' + b.textContent.trim().slice(0, 40));
        b.click();
      }
      if (n > max * 0.7) tap('Escape');
      await step(0.4);
    }
    if (mode() !== 'walk') {
      note('STUCK in ' + mode() + ': ' + document.body.textContent.replace(/\s+/g, ' ').slice(0, 120));
      return false;
    }
    return true;
  };
  const act = async (why) => {
    mark(why);
    tap('KeyE');
    await step(0.5);
    const ok = await answer();
    mark('after');
    return ok;
  };
  return { G, P, rnd, press, tap, step, mode, buttons, mark, answer, act, log, problems, note };
}
/** Every place and everything that can be pressed, once. */
export async function tour(p, { every = 1, from = 0 } = {}) {
  const { G } = p,
    spots = G.ctx.spots
      .map((o) => [o.id ?? o.text, o.at])
      .concat(Object.entries(G.ctx.places).map(([k, q]) => [k, [q.x, q.y, q.z]]))
      .filter(([, a]) => a[1] > -5 && a[0] < 900);
  for (let i = from; i < spots.length; i += every) {
    const [n, a] = spots[i];
    G.S.energy = 90;
    G.S.cash = 60;
    G.S.min = 600 + (i % 8) * 60;
    G.go(a[0], a[1], a[2], 0);
    await p.step(0.4);
    if (!(await p.act('tour ' + n))) return;
  }
}
/** Walks about and tries things. */
export async function monkey(p, seconds) {
  const { rnd, press, tap, step, G, P } = p;
  for (let t = 0; t < seconds;) {
    const q = rnd();
    if (p.mode() !== 'walk') {
      if (!(await p.answer())) return;
      continue;
    }
    if (q < 0.5) {
      const d = 1 + rnd() * 3;
      press('KeyW');
      if (rnd() < 0.5) press('ShiftLeft');
      G.look(P.h + (rnd() - 0.5) * 2.5, 0.1);
      await step(d);
      if (rnd() < 0.4) tap('Space');
      await step(0.6);
      press('KeyW', 'up');
      press('ShiftLeft', 'up');
      t += d + 0.6;
    } else if (q < 0.72) {
      await p.act('press');
      t += 1;
    } else if (q < 0.88) {
      const k = ['KeyB', 'KeyR', 'KeyF', 'KeyC', 'KeyV', 'KeyG', 'KeyX', 'KeyM', 'KeyZ', 'KeyO', 'Escape'][Math.floor(rnd() * 11)];
      p.mark('key ' + k);
      tap(k);
      await step(0.5);
      t += 0.5;
    } else if (q < 0.94) {
      const L = G.ctx.lifts.flatMap((l) => l.stops),
        z = L[Math.floor(rnd() * L.length)];
      if (z) G.go(z.x, z.y, z.z, z.h ?? 0);
      await step(0.3);
      t += 0.3;
    } else {
      G.wear(['studio', 'polo', 'dhs', 'scout', 'vest'][Math.floor(rnd() * 5)]);
      await step(0.2);
    }
    p.mark('at');
  }
}
