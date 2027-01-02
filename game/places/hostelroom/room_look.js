// What a player can change in the hostel room. Saved in S.room. Only data: hostelroom_mine.js builds it, play/room.js is the screen for it.
const PAINT = [
    ['As it was', null],
    ['Sage', '#9fb39a'],
    ['Mint', '#b5d6c6'],
    ['Sky', '#a9c8dc'],
    ['Navy', '#33476b'],
    ['Lilac', '#b9a9cf'],
    ['Pink', '#e3b6bb'],
    ['Peach', '#eec3a0'],
    ['Mustard', '#d9ae4e'],
    ['Brick', '#a9553f'],
    ['Charcoal', '#4a4d52'],
  ],
  FABRIC = [
    ['As it was', null],
    ['White', '#ece9e1'],
    ['Grey', '#8d9094'],
    ['Navy', '#2c4068'],
    ['Blue', '#5b8db5'],
    ['Teal', '#2f7f7a'],
    ['Green', '#5f8a55'],
    ['Yellow', '#e2b23f'],
    ['Orange', '#d9743a'],
    ['Red', '#b3343a'],
    ['Pink', '#dc9aa8'],
    ['Purple', '#75609c'],
  ];
export const ROOM = [
  ['side', 'The free half', 'pick', [['Sofa', 'sofa'], ['Model table', 'table'], ['Games', 'games'], ['Gym', 'gym'], ['Guest bed', 'guest'], ['Empty', 'none']]], // prettier-ignore
  ['wall', 'Walls', 'colour', PAINT],
  ['bed', 'Bed cover', 'colour', FABRIC],
  ['curtain', 'Curtains', 'colour', FABRIC],
  ['rug', 'Rug', 'pick', [['None', 'none'], ['Round', 'round'], ['Square', 'square'], ['Stripes', 'stripes']]], // prettier-ignore
  ['rugC', 'Rug colour', 'colour', FABRIC.slice(1)],
  ['art', 'Picture', 'pick', [['Gig', 'gig'], ['Sunset', 'sun'], ['Blocks', 'blocks'], ['Hills', 'hills'], ['None', 'none']]], // prettier-ignore
  ['plants', 'Plants', 'pick', [['None', 'none'], ['One', 'one'], ['Jungle', 'many']]], // prettier-ignore
  ['light', 'Ceiling light', 'pick', [['Warm', 'warm'], ['White', 'white'], ['Sunset', 'sunset'], ['Pink', 'pink'], ['Blue', 'blue']]], // prettier-ignore
  ['bulbs', 'String lights', 'pick', [['None', 'none'], ['Warm', 'warm'], ['Colours', 'party']]], // prettier-ignore
];
export const ROOM0 = {
  side: 'sofa',
  wall: null,
  bed: null,
  curtain: null,
  rug: 'none',
  rugC: '#2f7f7a',
  art: 'gig',
  plants: 'one',
  light: 'warm',
  bulbs: 'none',
};
/** Only values that are on the lists: a save can come from another phone, as a code. */
export const cleanRoom = (o) =>
  Object.fromEntries(ROOM.map(([k, , , list]) => [k, o && k in o && list.some((q) => q[1] === o[k]) ? o[k] : ROOM0[k]]));
