// Playing together: one Durable Object per code. It passes on who is where, and runs the boxing championship. Nothing is stored.
import { DurableObject } from 'cloudflare:workers';
import { cleanPos, cleanProfile, isCode, SAY } from '../../game/together/words.js';
import { Championship } from './boxing.js';

const FROM = ['https://itrenia.github.io', /^http:\/\/(localhost|127\.0\.0\.1):\d+$/],
  ROOM = 12,
  GRACE = 10_000; // a lost line may come back this long

export default {
  async fetch(req, env) {
    const u = new URL(req.url),
      code = u.pathname.slice(1).toUpperCase(),
      from = req.headers.get('Origin') ?? '';
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Leme Simulator: playing together. Open the game to join.');
    if (!FROM.some((f) => (typeof f === 'string' ? f === from : f.test(from)))) return new Response('not from here', { status: 403 });
    if (!isCode(code)) return new Response('no such code', { status: 404 });
    return env.CAMPUS.getByName(code).fetch(req);
  },
};

export class Campus extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    this.rate = new WeakMap();
    this.gone = new Map(); // key -> { id, cut } of who may still come back
    this.box = new Championship({
      // who stepped up stays known when the server sleeps
      keep: (ids) => {
        for (const [ws, a] of this.who()) if (!!a.box !== ids.includes(a.id)) ws.serializeAttachment({ ...a, box: ids.includes(a.id) });
      },
      all: (m) => this.all(m),
      pos: (id) => {
        const p = this.place.get(id);
        return p ? { x: p[0], z: p[2], h: p[3] } : null;
      },
      wait: (ms, f) => {
        const t = setTimeout(f, ms);
        return () => clearTimeout(t);
      },
      now: () => Date.now() / 1000,
    });
    this.place = new Map(); // id -> last position
    for (const ws of ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a?.p) this.place.set(a.id, a.p);
      if (a?.box) this.box.in.push(a.id);
    }
  }
  who() {
    return this.ctx
      .getWebSockets()
      .filter((ws) => ws.readyState === WebSocket.OPEN)
      .map((ws) => [ws, ws.deserializeAttachment()])
      .filter((q) => q[1]?.id);
  }
  all(m, but) {
    const s = JSON.stringify(m);
    for (const [ws] of this.who())
      if (ws !== but)
        try {
          ws.send(s);
        } catch {
          /* closing */
        }
  }
  async fetch(req) {
    const make = new URL(req.url).searchParams.has('make'),
      [client, ws] = Object.values(new WebSocketPair()),
      n = this.who().length;
    this.ctx.acceptWebSocket(ws);
    const no = !n && !make && !this.gone.size ? 'empty' : n >= ROOM ? 'full' : null;
    if (no) ws.close(4000, no);
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, text) {
    if (typeof text !== 'string' || text.length > 2500) return ws.close(4001, 'too long');
    const now = Date.now(),
      r = this.rate.get(ws) ?? { n: 60, t: now };
    r.n = Math.min(60, r.n + ((now - r.t) / 1000) * 30) - 1;
    r.t = now;
    this.rate.set(ws, r);
    if (r.n < 0) return r.n < -200 ? ws.close(4001, 'too fast') : undefined;
    let m;
    try {
      m = JSON.parse(text);
    } catch {
      return ws.close(4001, 'nonsense');
    }
    const a = ws.deserializeAttachment();
    if (m?.t === 'hi') return this.hello(ws, a, m);
    if (!a?.id) return;
    if (m.t === 'p') {
      const p = cleanPos(m.p),
        s = Number.isFinite(m.s) ? Math.round(m.s) : 0;
      if (!p) return;
      this.place.set(a.id, p);
      if (now - (a.saved ?? 0) > 5000) ws.serializeAttachment({ ...a, p, saved: now });
      this.all({ t: 'p', id: a.id, p, s }, ws);
    } else if (m.t === 'say' && SAY[m.n]) this.all({ t: 'say', id: a.id, n: m.n }, ws);
    else if (m.t === 'join') this.box.join(a.id);
    else if (m.t === 'leave') this.box.leave(a.id);
    else if (m.t === 'start') this.box.start(a.id);
    else if (m.t === 'act') this.box.act(a.id, m.k, m.on);
  }
  /** First word of a player, and again when the clothes or the room change. */
  hello(ws, a, m) {
    const who = cleanProfile(m.who),
      key = /^[\w-]{16,40}$/.test(m.key ?? '') ? m.key : null;
    if (!key) return ws.close(4001, 'no key');
    if (a?.id) {
      ws.serializeAttachment({ ...a, who });
      return this.all({ t: 'who', id: a.id, who }, ws);
    }
    // the same player on a new line: the old one goes, the number stays
    const old = this.who().find((q) => q[1].key === key),
      back = this.gone.get(key);
    let id = old?.[1].id ?? back?.id;
    back?.cut();
    this.gone.delete(key);
    if (old) {
      old[0].serializeAttachment({});
      old[0].close(4002, 'opened somewhere else');
    }
    if (!id) {
      const used = new Set([...this.who().map((q) => q[1].id), ...[...this.gone.values()].map((q) => q.id)]);
      for (id = 1; used.has(id); ) id++;
    }
    ws.serializeAttachment({ id, key, who, box: this.box.in.includes(id) });
    ws.send(
      JSON.stringify({
        t: 'you',
        id,
        all: this.who()
          .filter((q) => q[1].id !== id)
          .map(([, q]) => ({ id: q.id, who: q.who, p: this.place.get(q.id) ?? null })),
      }),
    );
    ws.send(JSON.stringify(this.box.view()));
    this.all({ t: 'in', id, who }, ws);
  }
  webSocketClose(ws) {
    this.lost(ws);
  }
  webSocketError(ws) {
    this.lost(ws);
  }
  lost(ws) {
    const a = ws.deserializeAttachment();
    if (!a?.id) return;
    ws.serializeAttachment({});
    this.all({ t: 'out', id: a.id }, ws);
    const t = setTimeout(() => {
      this.gone.delete(a.key);
      this.place.delete(a.id);
      this.box.leave(a.id);
    }, GRACE);
    this.gone.set(a.key, { id: a.id, cut: () => clearTimeout(t) });
  }
}
