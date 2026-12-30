/* Everything the people of the campus wear, sewn for the bodies of people_base.js. Made by people_clothes_kit.js (how cloth is cut and bound), _tops, _legs, _feet, _bags, _uniform (the garments), _data (fallen cloth from tools/clothes_drape.mjs).
 * ONE DRAW CALL: 'top:*' returns one piece with the whole outfit (name 'clothes'), 'bag:*' (or 'x:tube') one piece named 'bag' that can be hidden when somebody sits; all other ids return [] because they are inside the first piece.
 * Plain ids ('tee', 'slacks', 'sneaker' ...) return that garment alone, for tests: sheet('wear', { files: ['/people_clothes.js'], wear: ['tee', 'slacks', 'sneaker'] }).
 * wear(look) -> [clothes, bag?]. clothesReady: true when the cloth is unpacked. Spectacles: registerFace('glasses'). */
import * as PB from './people_base.js';
import { suit, fabric, unpacked, tier } from './people_clothes_kit.js';
import * as A from './people_clothes_tops.js'; import * as B from './people_clothes_legs.js'; import * as F from './people_clothes_feet.js'; import * as G from './people_clothes_bags.js'; import * as U from './people_clothes_uniform.js';
import { Color } from './three.module.min.js';
export { tier }; export const clothesReady = await unpacked;
const once = PB.once, tone = new Color(), tint = (c, k) => { const v = tone.set(c ?? '#888888'); if (k > 1) v.lerp(new Color('#ffffff'), k - 1); else v.multiplyScalar(k); return '#' + v.getHexString(); }, dark = (c) => { const h = {}; tone.set(c ?? '#888888').getHSL(h); return h.l < 0.45; };
/** One garment as { key, make() -> Part | [Part], cols: colour per slot, hide, lift? } */
const part = (key, make, cols, hide = null, o = {}) => ({ key: key + (tier.low ? '-' : ''), make: () => once('cl:part' + key + tier.low, () => [make()].flat().filter(Boolean)), cols, hide, ...o });
const SCOUT = ['#e6d24a', '#2f8a44', '#cfe3df', '#d977a0', '#17181a', '#a9c65a', '#6a3fa0', '#58348a', '#6f9a3a', '#efe2c4', '#2f6f8a']; // slots 9 to 19: colours of the badges
const TUCKED = ['school', 'scout', 'uniform', 'polo2'];
function top(L, sx) {
  const c = L.topC ?? '#888888', id = L.top, sl = !!L.coat, k = sl ? ':slim' : '', btn = dark(c) ? '#e9e6de' : '#f4f2ec', flat = L.hair === 'tudung' || ['long', 'bob', 'bangs'].includes(L.hair), H = (arm, th, v) => A.hideTop(arm, th, false, v);
  if (id === 'tee' || !id) { const big = (L.loose ?? 0.6) > 0.62 && !sl, pr = L.print ? 1 + (L.n ?? 0) % 4 : 0; return part(`tee${sx}${big}${pr}${k}`, () => A.tee(sx, big, pr, sl), [c, tint(c, 0.88), L.print || c, tint(L.print || c, 0.7)], H(big ? 0.34 : 0.28, 0.052), { hem: big ? -0.17 : -0.1 }); }
  if (id === 'polo') return part(`polo${sx}${k}`, () => A.polo(sx, false, sl), [c, tint(c, 0.86), btn, '#2a2a2c'], H(0.26, 0.05, 0.07), { hem: -0.09 });
  if (id === 'polo2') return part(`polo2${sx}${k}`, () => A.polo(sx, true, sl), [c, tint(c, 0.86), '#f1efe9', '#33373f'], H(0.26, 0.05, 0.07));
  if (id === 'school') return part(`school${sx}${k}`, () => A.shirt(sx, { cut: 'tuck', tuck: true, buttons: 'metal', pockets: 1, n: 6, extra: U.school, slim: sl }), [c, tint(c, 1.04), '#d4d9de', '#8a8f96', '#c4252e', '#1f4a9a', '#dfe3e6'], H(0.26, 0.04));
  if (id === 'scout') return part(`scout${sx}${k}`, () => A.shirt(sx, { cut: 'tuck', tuck: true, pockets: 2, flap: true, n: 6, extra: U.scout, slim: sl }), [c, tint(c, 1.02), '#eef2ee', '#7d8c86', '#123b33', '#c8202c', '#f3f1ec', '#5a3420', '#3a2014', ...SCOUT], H(0.26, 0.04));
  if (id === 'uniform') return part(`uniform${sx}${k}`, () => A.shirt(sx, { cut: 'tuck', tuck: true, pockets: 2, flap: true, n: 6, extra: U.guard, slim: sl }), [c, tint(c, 0.99), '#e8e6e0', '#8a8f96', '#1c2230', '#c9a94b'], H(0.26, 0.04));
  if (id === 'shirt' || id === 'linen') { const open = id === 'linen' || (L.n ?? 1) % 2 ? 0.055 : 0; return part(`shirt${sx}${open}${k}`, () => A.shirt(sx, { cut: 'shirt', long: true, open, pockets: 1, n: 7, slim: sl }), [c, tint(c, 1.02), id === 'linen' ? '#b89f7a' : btn, tint(c, 0.55)], H(0.88, 0.045, open && 0.07), { hem: -0.13 }); }
  if (id === 'blouse') return part(`blouse${sx}${k}`, () => A.shirt(sx, { cut: 'tee', open: 0.05, pockets: 0, n: 6, hem: -0.1, arm: 0.33, tip: 0.052, spread: 1.1, r: 0.0065, slim: sl }), [c, tint(c, 0.92), btn, tint(c, 0.5)], H(0.24, 0.045, 0.07), { hem: -0.1 });
  if (id === 'long') { const st = (L.n ?? 0) % 3 === 0; return part(`long${sx}${st}${k}`, () => A.knit(sx, false, st, sl), [c, tint(c, 0.9), dark(c) ? tint(c, 1.55) : tint(c, 0.62)], H(0.88, 0.05), { hem: -0.07 }); }
  if (id === 'turtle') return part(`turtle${sx}${k}`, () => A.knit(sx, true, false, sl), [c, tint(c, 0.94), c], PB.hide({ torso: [-3, 1.0], arm: [-9, 0.88], test: (i) => PB.FIELD.throat[i] > -0.02 && PB.REGION[i] === 'torso' }), { hem: -0.07 });
  if (id === 'hoodie') return part(`hoodie${sx}${flat}`, () => A.hoodie(sx, flat), [c, tint(c, 0.86), dark(c) ? '#dcd8ce' : '#f2efe8', '#b8bcc0', tint(c, 0.8)], H(0.88, 0.05), { hem: -0.13 });
  if (id === 'dress') return part(`dress${sx}`, () => [A.tee(sx, false, 0, false, 0.13), B.skirt(sx, { cut: 'skirt', end: 0.56, waist: 0.4 })], [c, tint(c, 0.86), c, '#222222'], H(0.28, 0.052), { hem: 0.35, dress: true });
  return null;
}
function bottom(L, sx, hem) {
  const c = L.bottomC ?? '#3a3b40', id = L.bottom, belt = L.belt ?? null, cols = [c, tint(c, dark(c) ? 0.35 : 0.42), dark(c) ? tint(c, 0.6) : tint(c, 0.75), belt ?? '#2a2320', '#c9cdd1', tint(belt ?? '#2a2320', 1.12), dark(c) ? '#d8d4ca' : tint(c, 0.5)], under = hem ?? 0, u = under ? ':u' + under : '', b = !under && belt ? (L.top === 'scout' ? 'plate' : 'pin') : null, T = (cut, end, o = {}) => part(`${id}${sx}${u}${b ?? ''}`, () => B.trousers(sx, { cut, end, under, belt: b, ...o }), cols, B.hideLegs(end > 0.9 ? 0.92 : end - 0.09)), jean = ['#2c3340', '#3f4c63', '#6f7683'].includes(c.toLowerCase?.());
  switch (id) {
    case 'wide': return T('wide', 1.012); case 'slacks': return T('straight', 1.008, { crease: true }); case 'straight': return T('straight', 1.005, { jeans: jean }); case 'slim': return T('slim', 0.99, { jeans: L.top !== 'polo' && L.top !== 'turtle' });
    case 'cargo': return T('cargo', 0.955, { cargo: true, gather: true, draw: true }); case 'crop': return T('straight', 0.84, { cuff: 0.034 }); case 'shorts': return T('bermuda', 0.3, { draw: (L.n ?? 0) % 2 === 0 }); case 'bermuda': return T('bermuda', 0.5, { cuff: 0.024 });
    case 'skirt': return part(`skirt${sx}${u}`, () => B.skirt(sx, { cut: 'skirt', end: 0.5, under }), cols, B.hideLegs(0.32)); case 'maxi': return part(`maxi${sx}${u}`, () => B.skirt(sx, { cut: 'maxi', end: 0.95, under }), cols, B.hideLegs(0.8)); }
  return T('straight', 0.99);
}
function shoe(L) {
  const id = L.shoe ?? 'sneaker', c = L.shoeC ?? '#eeeae2', o = { lift: F.LIFT[id] ?? 0.02 }; if (id === 'slipper' || id === 'sandal') return part(id, () => F.open(id), id === 'slipper' ? [L.age > 0.5 ? '#2f4a66' : c, tint(L.age > 0.5 ? '#2f4a66' : c, 0.6), L.age > 0.5 ? '#2f4a66' : c, c, c, c, tint(L.age > 0.5 ? '#2f4a66' : c, 0.92), '#26282b'] : [tint(c, 0.8), tint(c, 0.5), c, c, c, c, tint(c, 0.55), '#1f1b18'], null, o);
  if (id === 'sneaker') { const d = dark(c); return part(id, () => F.shoes(id), [c, d ? tint(c, 0.86) : tint(c, 1.35), c, tint(c, d ? 1.15 : 0.8), d ? '#d9d6ce' : '#f6f4ee', '#b9bdc1', '#f2efe8', '#cbc5b8'], F.hideFeet(), o); } const k = id === 'laced' ? 'laced' : 'dress'; return part(k, () => F.shoes(k), [c, c, c, '#2b2622', '#1c1c1e', '#2a2a2c', '#17171a', '#0e0d0c'], F.hideFeet(), o);
}
const BARE = ['shorts', 'bermuda', 'skirt', 'crop'], thickOf = (L) => (L.coat ? 0.034 : L.top === 'hoodie' ? 0.03 : L.top === 'tee' && (L.loose ?? 0.6) > 0.62 ? 0.02 : 0.014);
/** The list of garments of a look, bag last. */
function closet(L) {
  const sx = L.sex === 'f' ? 'f' : 'm', o = [], t = top(L, sx), over = []; if (t) { o.push(t); over.push(t); } const b = L.top === 'dress' ? null : bottom(L, sx, TUCKED.includes(L.top) ? null : t?.hem ?? null); if (b) { o.push(b); over.push(b); } const s = shoe(L); o.push(s);
  if (!s.key.startsWith('sl') && !s.key.startsWith('sa')) { const bare = BARE.includes(L.bottom) || L.top === 'dress', sc = L.sock || (L.shoe === 'sneaker' ? (dark(L.shoeC ?? '#eee') ? '#3a3c40' : '#efece5') : '#1d1d20'), h = bare ? 0.86 : 0.8; o.push(part(`sock${sx}${h}`, () => F.socks(sx, h), [sc, tint(sc, 0.95)], PB.hide({ leg: [h + 0.04, 9] }))); }
  if (L.coat) { const w = typeof L.coat === 'string' ? L.coat : '#f2f2ef', c = part('coat' + sx, () => B.coat(sx), [w, tint(w, 0.98), '#f4f2ec', '#9a9a98'], A.hideTop(0.88, 0.09)); o.push(c); over.unshift(c); }
  const key = over.map((q) => q.key).join('|'), surf = () => G.surface(key, over.flatMap((q) => q.make())), th = thickOf(L);
  if (L.apron) { const c = L.apron === true ? '#27424c' : L.apron; o.push(part('apron|' + key, () => G.apron(surf()), [c, tint(c, 0.75)])); } if (L.lanyard) { const c = L.lanC ?? '#a5203a'; o.push(part('lanyard|' + key, () => G.lanyard(surf(), th), [c, '#f3f1ec', c, '#b98f74', '#777b80', '#b9bdc2', '#dfe5e8'])); } if (L.watch) o.push(part('watch', () => G.watch(), ['#24252a', '#b9bdc2', dark(L.topC ?? '#888888') ? '#eef0f0' : '#1b1d22'])); if (L.gloves) o.push(part('gloves', () => G.gloves(), [L.gloves === true ? '#d9b23c' : L.gloves], G.hideGloves()));
  let bag = null; const c = L.bagC ?? '#24272c'; if (L.bag === 'tote') bag = part(`tote${!!L.bagLogo}${!!L.tube}|${key}`, () => G.tote(surf(), th, !!L.bagLogo, !!L.tube), [c, L.bagLogo || c, tint(c, 0.72), '#c9a878', '#24262a', '#f3f0e8', tint(c, 0.95)]); else if (L.bag === 'pack') { const bt = (L.n ?? 0) % 3 === 0; bag = part(`pack${bt}${!!L.tube}|${key}`, () => G.rucksack(surf(), th, bt, !!L.tube), [c, tint(c, 0.78), '#17181b', '#33363b', '#202226', '#7fa7b3', tint(c, 0.62), '#c9a878', '#24262a']); } else if (L.bag === 'sling') bag = part('sling|' + key, () => G.sling(surf(), th), [c, tint(c, 0.8), '#1b1c1f', '#a9adb0', c, c, tint(c, 0.7)]); else if (L.tube) bag = part('tube|' + key, () => G.tubeOnly(surf(), th), ['#c9a878', '#e8e2d2', '#222222', '#c9a878', '#24262a', '#222222', '#2a2c30']);
  return { list: o, bag };
}
/** Garments -> one piece. The thinner levels are also given as .mid and .low for the far meshes of people_new.js. */
export function piece(list, name) {
  const key = list.map((q) => q.key).join('+'), ps = () => list.flatMap((q) => q.make()), cols = list.flatMap((q) => q.make().map(() => q.cols)), t = suit(key, ps, cols), lv = once('cl:lv' + key, () => [[], []]), sub = (l, e) => ({ n: t.n, tri: t.lod[l], rest: t.rest, uv: t.uv, col: t.col, fit: t.fit, skin: t.skin, lod: lv[e], get _a() { return (this.__a ??= {}); } }); t.mid = sub(1, 0); t.mid.low = t.low = sub(2, 1); const masks = list.map((q) => q.hide).filter(Boolean);
  return { name, tpl: t, mat: fabric(), hide: masks.length ? PB.unite(masks) : null, lift: Math.max(0, ...list.map((q) => q.lift ?? 0)) };
}
export const wear = (look) => { const { list, bag } = closet(look), o = [piece(list, 'clothes')]; if (bag) o.push(piece([bag], 'bag')); return o; };

// ---------------------------------------------------------------- the register
const TOPS = ['tee', 'hoodie', 'shirt', 'long', 'dress', 'polo', 'polo2', 'turtle', 'linen', 'uniform', 'blouse', 'school', 'scout'], LEGS = ['wide', 'straight', 'slim', 'slacks', 'cargo', 'shorts', 'bermuda', 'skirt', 'crop', 'maxi'], FEET = ['sneaker', 'dress', 'laced', 'slipper', 'sandal'], BAGS = ['tote', 'pack', 'sling'];
if (clothesReady) {
  for (const id of TOPS) PB.registerGarment('top:' + id, function* (L) { const { list } = closet({ ...L, top: id }); for (const q of list) { q.make(); yield 1; for (const p of q.make()) p.skin; yield 1; } return [piece(list, 'clothes')]; }); for (const id of LEGS) PB.registerGarment('bottom:' + id, () => []); for (const id of FEET) PB.registerGarment('shoe:' + id, () => []); for (const id of BAGS) PB.registerGarment('bag:' + id, (L) => { const { bag } = closet({ ...L, bag: id }); return bag ? [piece([bag], 'bag')] : []; });
  for (const k of ['lanyard', 'coat', 'apron', 'gloves', 'watch', 'belt', 'sock']) PB.registerGarment('x:' + k, () => []); PB.registerGarment('x:tube', (L) => { if (L.bag) return []; const { bag } = closet(L); return bag ? [piece([bag], 'bag')] : []; });
  const alone = (f) => (L) => { const sx = L.sex === 'f' ? 'f' : 'm', q = f(L, sx); return q ? [piece([q], q.key)] : []; }; for (const id of TOPS) if (id !== 'dress') PB.registerGarment(id, alone((L, sx) => top({ topC: '#44546a', ...L, top: id }, sx))); for (const id of LEGS) PB.registerGarment(id, alone((L, sx) => bottom({ bottomC: '#8b826f', ...L, bottom: id }, sx, null))); for (const id of FEET) PB.registerGarment(id === 'dress' ? 'dressshoe' : id, alone((L) => shoe({ ...L, shoe: id })));
  PB.registerFace('glasses', (L) => { const r = L.glasses !== 'square'; return [{ ...piece([part('specs' + r, () => G.specs(r), [r ? '#2a2624' : '#17161a', r ? '#c9b9a8' : '#17161a', '#ffffff'])], 'glasses'), hide: null }]; });
}
