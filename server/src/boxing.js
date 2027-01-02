// The championship: who is in, who fights whom, and the referee. Lives in the memory of one campus (index.js).
// io = { all(msg), keep(ids), pos(id) -> { x, z, h } | null, name(id), wait(ms, f) -> cancel() , now() in seconds }
import { MOVE, ROUND, HP, MAX, RING, through, lands, draw, roundTo } from '../../game/together/boxing.js';

export class Championship {
  constructor(io) {
    this.io = io;
    this.in = []; // who stepped up
    this.reset();
  }
  reset() {
    this.bout?.stop?.();
    this.bout = null;
    this.pairs = []; // [a, b, winner] of this stage
    this.stage = 0;
    this.on = false;
  }
  /** What everybody can see on the board. */
  view() {
    const b = this.bout;
    return {
      t: 'box',
      in: this.in,
      on: this.on,
      stage: this.stage,
      pairs: this.pairs,
      bout: b && { a: b.ids[0], b: b.ids[1], round: b.round, phase: b.phase, hp: b.hp, won: b.won, left: Math.max(0, b.until - this.io.now()) },
    };
  }
  tell() {
    this.io.keep?.(this.in);
    this.io.all(this.view());
  }
  join(id) {
    if (this.on || this.in.includes(id) || this.in.length >= MAX) return;
    this.in.push(id);
    this.tell();
  }
  /** Steps down, or is gone. */
  leave(id) {
    const was = this.in.includes(id);
    this.in = this.in.filter((q) => q !== id);
    if (this.bout?.ids.includes(id)) this.end(1 - this.bout.ids.indexOf(id), 'left');
    else if (was) this.tell();
  }
  start(id) {
    if (this.on || this.in.length < 2 || !this.in.includes(id)) return;
    this.on = true;
    this.stage = 1;
    this.pairs = draw(this.in).map(([a, b]) => [a, b, b === null ? a : null]);
    this.next();
  }
  next() {
    const gone = (q) => !this.in.includes(q);
    for (;;) {
      const p = this.pairs.find((q) => q[2] === null);
      if (!p) {
        const W = this.pairs.map((q) => q[2]).filter((q) => q !== null && !gone(q));
        if (W.length < 2) return this.crown(W[0] ?? null);
        this.stage++;
        this.pairs = draw(W).map(([a, b]) => [a, b, b === null ? a : null]);
        continue;
      }
      if (gone(p[0]) || gone(p[1])) {
        p[2] = gone(p[0]) ? p[1] : p[0];
        continue;
      }
      return this.fight(p);
    }
  }
  crown(id) {
    this.reset();
    this.in = [];
    this.io.all({ t: 'champ', id });
    this.tell();
  }
  fight(pair) {
    const { io } = this,
      cuts = new Set(),
      later = (s, f) => {
        const c = io.wait(s * 1000, () => {
          cuts.delete(c);
          f();
        });
        cuts.add(c);
      };
    const b = (this.bout = {
      pair,
      ids: [pair[0], pair[1]],
      round: 0,
      won: [0, 0],
      hp: [HP, HP],
      phase: 'ready',
      until: 0,
      next: [0, 0],
      dodge: [-9, -9],
      dodgeNext: [0, 0],
      guard: [false, false],
      later,
      stop: () => {
        for (const c of cuts) c();
        cuts.clear();
      },
    });
    const phase = (name, secs, f) => {
      b.phase = name;
      b.until = io.now() + secs;
      this.tell();
      later(secs, f);
    };
    const here = (id) => {
      const p = this.io.pos(id);
      return !!p && Math.hypot(p.x - RING.x, p.z - RING.z) < RING.r + 1.5;
    };
    const round = () => {
      // who did not come to the ring loses
      const [x, y] = b.ids.map(here);
      if (x !== y) return this.end(x ? 0 : 1, 'left');
      b.round++;
      b.hp = [HP, HP];
      b.next = [0, 0];
      b.guard = [false, false];
      phase('fight', ROUND.secs, () => bell(roundTo(b.hp)));
    };
    const bell = (b.bell = (w) => {
      b.stop();
      if (w >= 0) b.won[w]++;
      const need = Math.ceil(ROUND.n / 2);
      if (b.won[0] >= need || b.won[1] >= need || b.round >= ROUND.n) {
        // all square after the last round: the one with more left, or the one who is drawn first
        const d = b.won[0] - b.won[1];
        return this.end(d > 0 ? 0 : d < 0 ? 1 : Math.max(0, roundTo(b.hp)), w >= 0 && b.hp[1 - w] <= 0 ? 'ko' : 'points');
      }
      phase('rest', ROUND.rest, round);
    });
    phase('ready', ROUND.ready, round);
  }
  end(w, how) {
    const b = this.bout;
    if (b.phase === 'over') return;
    b.stop();
    b.phase = 'over';
    b.until = this.io.now() + 5;
    b.pair[2] = b.ids[w];
    this.io.all({ t: 'won', id: b.ids[w], over: b.ids[1 - w], how });
    this.tell();
    b.later(5, () => {
      this.bout = null;
      this.next();
    });
  }
  /** A fighter does something: jab, heavy, dodge, or the guard goes up or down. */
  act(id, k, on) {
    const b = this.bout,
      i = b ? b.ids.indexOf(id) : -1,
      t = this.io.now();
    if (i < 0 || b.phase !== 'fight') return;
    if (k === 'guard') {
      b.guard[i] = on === true;
      return;
    }
    const M = MOVE[k];
    if (!M) return;
    if (k === 'dodge') {
      if (t < b.dodgeNext[i]) return;
      b.dodgeNext[i] = t + M.gap - 0.06;
      b.dodge[i] = t;
      this.io.all({ t: 'act', id, k });
      return;
    }
    if (t < b.next[i]) return;
    b.next[i] = t + M.gap - 0.06; // a little early is the line, not a cheat
    b.guard[i] = false;
    this.io.all({ t: 'act', id, k });
    b.later(M.hit, () => {
      const A = this.io.pos(id),
        B = this.io.pos(b.ids[1 - i]);
      if (!A || !B || !lands(k, A, B)) return;
      const d = this.io.now() - b.dodge[1 - i],
        part = through(k, b.guard[1 - i], d >= 0 && d < MOVE.dodge.secs),
        dmg = Math.round(M.dmg * part);
      b.hp[1 - i] = Math.max(0, b.hp[1 - i] - dmg);
      this.io.all({ t: 'hit', id: b.ids[1 - i], by: id, k, dmg, miss: part === 0, guard: part > 0 && part < 1, hp: b.hp });
      if (b.hp[1 - i] <= 0) b.bell(i);
    });
  }
}
