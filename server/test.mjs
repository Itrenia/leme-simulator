// Talks to a running server as several players: node server/test.mjs [ws://localhost:5195]   Start one with: cd server && npx cf dev
import assert from 'node:assert/strict';
import { RING } from '../game/together/boxing.js';
const base = process.argv[2] ?? 'ws://localhost:5195',
  L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
  code = Array.from({ length: 6 }, () => L[Math.floor(Math.random() * L.length)]).join(''),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  Origin = 'http://localhost:5190';
class Player {
  constructor(name, o = {}) {
    Object.assign(this, { name, got: [], key: o.key ?? crypto.randomUUID(), last: {} });
    this.ws = new WebSocket(`${base}/${o.code ?? code}${o.make ? '?make' : ''}`, { headers: { Origin: o.origin ?? Origin } });
    this.open = new Promise((ok) => {
      this.ws.onopen = () => ok(true);
      this.ws.onerror = () => ok(false);
    });
    this.closed = new Promise((ok) => (this.ws.onclose = (e) => ok(e.reason)));
    this.ws.onmessage = (e) => {
      if (e.data === 'pong') return (this.pong = true);
      const m = JSON.parse(e.data);
      m.at = performance.now();
      this.got.push(m);
      this.last[m.t] = m;
      if (m.t === 'you') this.id = m.id;
    };
  }
  say(m) {
    this.ws.send(typeof m === 'string' ? m : JSON.stringify(m));
  }
  async hi(who = {}) {
    await this.open;
    this.say({ t: 'hi', key: this.key, who: { name: this.name, ...who } });
    return this.until(() => this.id);
  }
  async until(f, ms = 4000) {
    for (const t = performance.now(); performance.now() - t < ms; await wait(5)) if (f()) return true;
    throw new Error(`${this.name} waited for nothing: ${f}`);
  }
  at(x, z, h) {
    this.say({ t: 'p', p: [x, 0, z, h, 0, 'stand', 0, 0, 0], s: 0 });
  }
}
const ok = (t) => console.log('ok  ' + t);
{
  const p = new Player('Lost');
  assert.equal(await p.closed, 'empty');
  const q = new Player('Evil', { make: true, origin: 'https://example.com' });
  assert.equal(await q.open, false);
  ok('a code without anybody, and another website, are turned away');
}
const a = new Player('Ann', { make: true });
await a.hi({ look: { face: { hair: 'bun', skin: 'javascript:1' } }, room: { wall: '#9fb39a', rug: 'lava' }, fit: 'own' });
const b = new Player('<b>Bo</b> shitty');
await b.hi();
await a.until(() => a.last.in);
assert.equal(b.last.you.all[0].who.look.face.hair, 'bun');
assert.equal(b.last.you.all[0].who.look.face.skin, undefined);
assert.equal(b.last.you.all[0].who.room.rug, 'none');
assert.equal(b.last.you.all[0].who.room.wall, '#9fb39a');
assert.equal(a.last.in.who.name, 'Leme');
ok('looks and rooms arrive, and only what is on the lists');
b.say({ t: 'p', p: [1, 2, 3, 0.5, 3.4, 'dance', 0, 0, 'robot'], s: 5 });
await a.until(() => a.last.p);
assert.deepEqual(a.last.p.p, [1, 2, 3, 0.5, 3.4, 'dance', 0, 0, 'robot']);
const n = a.got.length;
b.say({ t: 'p', p: [1, null, 3], s: 5 });
b.say({ t: 'say', n: 99 });
b.say({ t: 'say', n: 4 });
await a.until(() => a.last.say);
assert.equal(a.got.length, n + 1);
ok('positions and phrases arrive, nonsense does not');
a.say('ping');
await a.until(() => a.pong);
{
  // the line breaks and comes back: same number
  const id = b.id,
    key = b.key;
  b.ws.close();
  await a.until(() => a.last.out?.id === id);
  const b2 = new Player('Bo', { key });
  await b2.hi();
  assert.equal(b2.id, id);
  Object.assign(b, { ws: b2.ws, got: b2.got, last: b2.last });
  ok('a lost player comes back with the same number');
}
{
  const t = [];
  for (let i = 0; i < 20; i++) {
    const t0 = performance.now(),
      k = b.got.length;
    a.at(i, 0, 0);
    await b.until(() => b.got.length > k);
    t.push(performance.now() - t0);
  }
  t.sort((x, y) => x - y);
  console.log(`    from one player to the other: ${t[10].toFixed(1)} ms, slowest of 20: ${t[19].toFixed(1)} ms`);
}
// ---- boxing
const c = new Player('Cy');
await c.hi();
for (const p of [a, b, c]) p.say({ t: 'join' });
await a.until(() => a.last.box.in.length === 3);
b.say({ t: 'start' });
await a.until(() => a.last.box.bout);
assert.equal(a.last.box.pairs.filter((q) => q[1] === null).length, 1);
ok('three step up, one goes through without a fight');
const P = { [a.id]: a, [b.id]: b, [c.id]: c },
  box = () => a.last.box.bout;
async function bout() {
  for (const p of [a, b, c]) p.at(RING.x, RING.z, 0);
  const A = P[box().a],
    B = P[box().b];
  A.at(RING.x, RING.z - 0.5, 0);
  B.at(RING.x, RING.z + 0.5, Math.PI);
  A.say({ t: 'act', k: 'jab' });
  await wait(700);
  assert.ok(!a.got.some((m) => m.t === 'hit' && m.at > performance.now() - 690), 'no punches before the bell');
  await a.until(() => box().phase === 'fight', 8000);
  const since = (k, t) => a.got.filter((m) => m.t === k && m.at > t);
  let t = performance.now();
  for (let i = 0; i < 8; i++) A.say({ t: 'act', k: 'jab' });
  await wait(450);
  assert.equal(since('hit', t).length, 1, 'eight jabs at once count as one');
  assert.equal(since('hit', t)[0].dmg, 7);
  await wait(150);
  B.say({ t: 'act', k: 'guard', on: true });
  t = performance.now();
  A.say({ t: 'act', k: 'jab' });
  await wait(450);
  assert.equal(since('hit', t)[0].dmg, 1);
  B.say({ t: 'act', k: 'guard', on: false });
  await wait(150);
  t = performance.now();
  A.say({ t: 'act', k: 'jab' });
  await wait(60);
  B.say({ t: 'act', k: 'dodge' });
  await wait(400);
  assert.equal(since('hit', t)[0].miss, true);
  B.at(RING.x, RING.z + 2.5, Math.PI);
  await wait(100);
  t = performance.now();
  A.say({ t: 'act', k: 'heavy' });
  await wait(700);
  assert.equal(since('hit', t).length, 0, 'too far away');
  B.at(RING.x, RING.z + 0.5, Math.PI);
  for (let r = 0; r < 2; r++) {
    await a.until(() => box()?.phase === 'fight' || box()?.phase === 'over', 9000);
    const w = box().round;
    while (box()?.phase === 'fight' && box().round === w) {
      A.say({ t: 'act', k: 'heavy' });
      await wait(300);
    }
  }
  await a.until(() => a.last.won?.id === A.id);
  return [A, B];
}
await bout();
ok('punch, guard, dodge, distance, knock-out');
await a.until(() => box()?.phase === 'ready', 7000);
{
  const loser = P[box().b],
    left = P[box().a];
  const t = performance.now();
  (loser === a ? left : loser).ws.close();
  await a.until(() => a.last.champ, 18000);
  ok(`who leaves the final loses it after ${((performance.now() - t) / 1000).toFixed(0)} s, and there is a champion`);
}
for (const p of [a, b, c]) p.ws.close();
ok('all done');
process.exit(0);
