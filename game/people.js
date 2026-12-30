// Who is on campus. The real bodies are in people_new.js (people_base.js, people_clothes.js, people_hair.js); if their data cannot be read, everybody is drawn by people_old.js as before.
// person(look): see people_new.js. ?people=old or ?people=new in the address chooses by hand.
import * as OLD from './people_old.js';
export { cat, paperModel, CARD, OUTFITS, setFace } from './people_old.js';
const DEFAULT = 'old', wish = new URLSearchParams(globalThis.location?.search ?? '').get('people') ?? DEFAULT; let NEW = null;
if (wish !== 'old') try { const m = await import('./people_new.js'); if (await m.ready) NEW = m; } catch (e) { console.error('people_new:', e.stack ?? e); }
export const person = (look) => { if (NEW) try { return NEW.person(look); } catch (e) { console.error('person', e.stack ?? e); } return OLD.person(look); };
/** Builds patterns for these looks in the background, a little at a time. */
export const prepare = (looks) => NEW?.prepare(looks);
/** Finishes everybody who is still being made (pictures). */
export const flush = () => NEW?.flush();
