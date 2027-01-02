// What goes over the line between players, kept small and checked on both sides. No typed chat: only these phrases.
import { cleanLook } from '../body/look.js';
import { cleanRoom } from '../places/hostelroom/room_look.js';
export const SAY = [
  'Hello!',
  'Follow me',
  'Wait for me',
  'Over here!',
  'Kopi?',
  'Come to my room',
  'To the ring!',
  'Nice look',
  'Haha',
  'Good game',
  'Sorry!',
  'Got to go. Bye!',
];
export const FITS = ['leme', 'studio', 'polo', 'dhs', 'scout', 'vest', 'santa', 'own'],
  POSES = ['stand', 'jump', 'wave', 'laugh', 'dance', 'highfive', 'startled', 'fall', 'phone', 'push', 'punch', 'box', 'sit', 'talk'],
  LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const isCode = (s) => typeof s === 'string' && s.length === 6 && [...s].every((c) => LETTERS.includes(c));
const RUDE = /f+u+c*k|sh[i1]t|c[uo]nt|n[i1]gg|f[a4]g|b[i1]tch|cheeb|kanina|knn|wh[o0]re|sl[u]t|r[a4]pe|nazi|hitler/i;
/** A name to show over a head: at most 12 letters, digits and simple signs. '' = not allowed. */
export const cleanName = (s) => {
  const t = String(s ?? '')
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N} ._'-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12);
  return RUDE.test(t.replace(/[ ._'-]/g, '')) ? '' : t;
};
/** One player as the others see them. */
export const cleanProfile = (o) => ({
  name: cleanName(o?.name) || 'Leme',
  fit: FITS.includes(o?.fit) ? o.fit : 'leme',
  look: cleanLook(o?.look),
  room: cleanRoom(o?.room),
  belt: o?.belt === true,
  cups: Number.isInteger(o?.cups) ? Math.min(99, Math.max(0, o.cups)) : 0,
});
const num = (v, a, b) => (Number.isFinite(v) && v >= a && v <= b ? Math.round(v * 100) / 100 : null);
/** Where somebody is: [x, y, z, heading, speed, pose, bits, whose room, dance]. null = nonsense. bits: 1 sits, 2 crouches, 4 lies flat, 8 in the room, 16 sprints, 32 guard up. */
export function cleanPos(p) {
  if (!Array.isArray(p)) return null;
  const q = [num(p[0], -400, 2300), num(p[1], -20, 120), num(p[2], -400, 400), num(p[3], -1e4, 1e4), num(p[4], 0, 40)];
  if (q.includes(null)) return null;
  return [
    ...q,
    POSES.includes(p[5]) ? p[5] : 'stand',
    Number.isInteger(p[6]) ? p[6] & 63 : 0,
    Number.isInteger(p[7]) ? p[7] : 0,
    /^[\w-]{1,20}$/.test(p[8] ?? '') ? p[8] : 0,
  ];
}
