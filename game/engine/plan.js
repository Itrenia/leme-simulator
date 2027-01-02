// The true plan of the campus, traced from the architects' site plan (north up). Owned by the lead: do not edit.
// px -> metres: the running track gives 0.607 m per pixel. Origin = middle of the Campus Centre. +x east, +z south, y up.
export const S = 0.607,
  w = (x, y) => [(x - 405) * S, (y - 440) * S],
  W = (a) => a.map((p) => w(p[0], p[1]));
/** A point on the architects' GROUND FLOOR plan picture (docs/ref/groundplan.jpg, pixel of the whole 1040 x 992 picture) in metres. */
export const g = (px, py) => w((px - 120) / 1.51 + 162.3, (py - 548) / 1.51 + 446);
/** Floor heights of the academic buildings. LEVEL[1] = ground. Clear height of a room is about 3.4 (level 1: 4.2). */
export const LEVEL = [0, 0, 5, 9.6, 14.2, 18.8, 23.4, 28, 32.6],
  SLAB = 0.4;
export const B1 = {
  outer: W([
    [158.3, 502.7],
    [158.3, 509],
    [175.3, 567.7],
    [179.7, 571.7],
    [360.7, 594.3],
    [366.7, 593.7],
    [370.3, 590.3],
    [381, 512.3],
    [378.7, 504.7],
    [373, 498.3],
    [259, 477],
    [164, 498],
  ]),
  courts: [
    W([
      [255, 511],
      [254, 552],
      [203, 548],
      [196.7, 544.3],
      [191.7, 521.3],
      [193.7, 519.7],
    ]),
    W([
      [288.3, 513.3],
      [349.7, 521.7],
      [346, 563.7],
      [340, 565],
      [289.3, 558],
      [287, 554.7],
    ]),
  ],
  floors: 7,
};
export const B2 = {
  outer: W([
    [396.3, 340.7],
    [392.7, 336.3],
    [387.7, 335.3],
    [179.7, 370.7],
    [175.3, 375.7],
    [162.3, 446],
    [165.3, 450.3],
    [168.7, 451.3],
    [284.3, 447.7],
    [365.7, 449],
    [376.3, 447.7],
    [382, 443.3],
    [385.7, 437],
  ]),
  courts: [
    W([
      [255, 388],
      [254, 418],
      [196.7, 422],
      [194.7, 419.7],
      [200.3, 394.7],
    ]),
    W([
      [364.3, 369],
      [361, 415.3],
      [357.3, 421],
      [290.3, 419],
      [287.7, 416.7],
      [287.7, 381],
    ]),
  ],
  floors: 7,
};
export const B3 = {
  outer: W([
    [483.3, 341.3],
    [425.3, 420.7],
    [421, 430],
    [422, 439.7],
    [426.7, 446],
    [433.7, 449.7],
    [525.7, 457.7],
    [528.3, 454],
    [532.7, 435],
    [531, 428.3],
    [466.3, 424.3],
    [462, 421.3],
    [508.7, 352.3],
    [507, 347],
  ]),
  courts: [],
  floors: 7,
};
export const B5 = {
  outer: W([
    [321, 223],
    [278.3, 316.7],
    [278, 322],
    [280.3, 326.7],
    [289.3, 329],
    [319.3, 323],
    [422.3, 306.3],
    [426, 303.3],
    [435, 284],
    [435.3, 276.7],
    [432, 272.3],
    [362.3, 240.3],
    [356.7, 238],
  ]),
  courts: [],
  floors: 6,
};
/** Campus Centre: levels 1 and 2 of glass under a roof garden on level 3. The hole is an open well. */
export const CC = {
  outer: W([
    [424.7, 417],
    [388.3, 419],
    [386, 437],
    [382.3, 443.3],
    [373.3, 449],
    [363.3, 449.3],
    [363.3, 452],
    [391, 477.7],
    [390.7, 485.3],
    [379.7, 497],
    [376, 498],
    [380, 507.7],
    [386.3, 505.7],
    [439.7, 453.7],
    [439.7, 450.7],
    [429, 448],
    [421.7, 439.7],
    [420.7, 430],
    [425, 421],
  ]),
  well: W([
    [414.7, 432.7],
    [417.3, 454],
    [416.3, 464.3],
    [407.3, 469.7],
    [395.7, 469.3],
    [392, 454],
    [394.7, 441.3],
    [408.7, 432.7],
  ]),
};
/** Bridge between buildings 1 and 2 at levels 3 and 5 (its roof is the level 5 walkway). */
export const BRIDGE12 = W([
  [259, 449.3],
  [260, 476.3],
  [283.3, 480],
  [283.3, 449],
]);
export const HOSTEL = {
  // student blocks are long slabs, staff blocks are cross-shaped towers
  b59: {
    outer: W([
      [474.7, 196],
      [471.7, 210.7],
      [506.7, 219.7],
      [538, 228.3],
      [540.3, 239.7],
      [549.7, 238],
      [597, 285.7],
      [611.7, 274.7],
      [605, 265],
      [572.7, 238],
      [561.3, 228.3],
      [546.3, 213],
      [512.7, 204.7],
      [493.7, 196],
    ]),
    floors: 12,
  },
  b57: {
    outer: W([
      [534, 144.7],
      [540, 151],
      [555.3, 168],
      [563.7, 174.7],
      [634.3, 245.7],
      [645.7, 235],
      [569.7, 159.3],
      [569.7, 154.3],
      [554.3, 140],
      [546.3, 134.3],
      [541.7, 133.7],
    ]),
    floors: 12,
  },
  b55: {
    outer: W([
      [580, 85],
      [585.7, 104],
      [594, 118.3],
      [605, 134.3],
      [616, 151],
      [673, 207.3],
      [683.7, 197],
      [627.7, 140.7],
      [615.7, 117.3],
      [610.7, 103.7],
      [603, 90],
      [593, 81],
    ]),
    floors: 12,
  },
  b53: {
    outer: W([
      [438.3, 151.7],
      [452.3, 190],
      [467.7, 185.7],
      [470.7, 176.7],
      [480.7, 182],
      [491.3, 176.7],
      [485.7, 162.3],
      [477.7, 161.3],
      [480.7, 149],
      [476.3, 137.7],
      [461, 141],
      [464, 158],
      [457.3, 158.3],
      [454.7, 146.5],
    ]),
    floors: 13,
  },
  b51: {
    outer: W([
      [579.7, 25.3],
      [565, 31.7],
      [569, 48],
      [564.3, 48],
      [555, 38],
      [544, 43.7],
      [563.7, 79.7],
      [577.3, 74.7],
      [578, 64.7],
      [585, 69.3],
      [589.3, 70],
      [598.7, 63],
      [593, 50],
      [582.7, 44.7],
      [586, 37],
    ]),
    floors: 13,
  },
};
export const SRC = {
  outer: W([
    [724, 192],
    [680, 232.3],
    [670.7, 255.7],
    [648, 276],
    [630, 297.5],
    [641, 315.7],
    [663.7, 336],
    [675, 354.7],
    [692.3, 366.3],
    [707.7, 365.7],
    [801.3, 271.7],
    [784, 251.3],
    [783.3, 244],
    [757, 222],
    [749, 217.7],
  ]),
  height: 21,
};
export const POOL = W([
  [748, 201],
  [784, 168],
  [833, 220],
  [797, 255],
]); // the pool deck, north-east side of the sports centre
/** Running track: middle, direction of the long axis (radians, atan2(dx, dz) of the axis), straight length, inner and outer radius. */
export const TRACK = { c: w(805.7, 377.3), axis: Math.atan2(1, -1), straight: 84.4, r0: 36.5, r1: 46.2 };
export const POND = W([
  [455, 118],
  [470, 108],
  [476, 78],
  [505, 40],
  [520, 22],
  [545, 8],
  [590, 4],
  [628, 18],
  [634, 38],
  [620, 47],
  [604, 34],
  [598, 26],
  [584, 20],
  [540, 34],
  [536, 80],
  [560, 96],
  [576, 98],
  [585, 118],
  [575, 136],
  [556, 138],
  [544, 128],
  [530, 128],
  [516, 140],
  [530, 160],
  [536, 180],
  [520, 192],
  [500, 182],
  [496, 165],
  [489, 148],
  [478, 128],
  [468, 132],
  [458, 134],
]);
/** Four antique timber houses. c = middle, r = rotation.y, s = [width, depth]. The two on the pond stand on decks. */
export const HOUSES = [
  { c: w(538, 94), r: -0.55, s: [16, 14] },
  { c: w(509.5, 149), r: -0.24, s: [14, 13] },
  { c: w(480, 266), r: 0.1, s: [9, 6.5] },
  { c: w(543, 298), r: -0.24, s: [9, 9] },
];
export const DROPOFF = { c: w(405, 548), len: 58, r: 11 }; // long oval turnaround south of the Campus Centre, open to the south road
/** Roads: centre lines in metres with width. */
export const ROADS = [
  {
    name: 'Upper Changi Road East',
    w: 24,
    p: W([
      [150, -160],
      [98, 150],
      [40, 470],
      [-20, 780],
    ]),
  },
  {
    name: 'Somapah Road',
    w: 9,
    p: W([
      [172, 100],
      [190, 96],
      [405, 96],
      [425, 80],
      [480, 10],
      [500, -60],
    ]),
  },
  {
    name: 'Changi South Avenue 1',
    w: 15,
    p: W([
      [1100, 330],
      [980, 385],
      [900, 450],
      [830, 530],
      [760, 620],
      [700, 690],
      [640, 760],
    ]),
  },
  {
    name: 'campus road north',
    w: 7,
    p: W([
      [424, 100],
      [445, 160],
      [470, 235],
      [455, 300],
      [448, 325],
      [300, 345],
      [180, 352],
    ]),
  },
  {
    name: 'campus road east',
    w: 7,
    p: W([
      [590, 315],
      [625, 325],
      [670, 370],
      [678, 475],
      [760, 545],
      [775, 560],
    ]),
  },
  {
    name: 'campus road mid',
    w: 7,
    p: W([
      [590, 315],
      [660, 255],
      [700, 200],
      [800, 105],
      [840, 60],
      [980, 330],
    ]),
  },
  {
    name: 'south road',
    w: 8,
    p: W([
      [60, 560],
      [120, 605],
      [250, 625],
      [405, 622],
      [560, 612],
      [640, 630],
      [720, 640],
    ]),
  },
];
/** Main walks: centre lines with width. The covered walkway runs from the Campus Centre past the houses to the hostels and the sports centre. */
export const WALKS = [
  {
    name: 'covered walk',
    w: 4.5,
    roof: true,
    p: W([
      [436, 418],
      [452, 385],
      [468, 348],
      [492, 312],
      [520, 285],
      [540, 268],
      [556, 252],
    ]),
  },
  {
    name: 'learning spine west',
    w: 9,
    p: W([
      [90, 452],
      [160, 462],
      [258, 463],
      [365, 466],
    ]),
  },
  {
    name: 'learning spine east',
    w: 8,
    p: W([
      [440, 466],
      [530, 470],
      [660, 478],
    ]),
  },
  {
    name: 'to blocks 57 and 55',
    w: 4,
    p: W([
      [600, 292],
      [640, 252],
      [660, 232],
      [690, 204],
    ]),
  },
  {
    name: 'to sports centre',
    w: 5,
    p: W([
      [556, 252],
      [600, 296],
      [626, 300],
    ]),
  },
  {
    name: 'to Fab Lab',
    w: 6,
    p: W([
      [405, 418],
      [404, 336],
      [392, 318],
      [330, 330],
    ]),
  },
  {
    name: 'from MRT',
    w: 6,
    p: W([
      [52, 520],
      [90, 500],
      [140, 475],
      [160, 462],
    ]),
  },
];
export const MRT = { c: w(38, 540), r: 0.15 }; // Upper Changi station entrance, by the main road
// ---------------------------------------------------------------- rooms: who builds what, where. y = floor height
const L = LEVEL;
export const ROOM = {
  studio: {
    y: L[5],
    poly: W([
      [292, 356],
      [384, 341],
      [381, 365],
      [292, 378],
    ]),
    note: 'Studios 3 and 4, building 2 level 5, north side, windows north to building 5. Door on the south side to the corridor.',
  },
  critwall: {
    y: L[5],
    poly: W([
      [258, 387],
      [286, 383],
      [286, 418],
      [258, 419],
    ]),
    note: 'Open review space between the two courtyards, building 2 level 5: pin-up panels, model plinths, stackable chairs.',
  },
  corridor2: {
    y: L[5],
    poly: W([
      [286, 379],
      [381, 366],
      [383, 371],
      [368, 374],
      [364, 422],
      [290, 424],
      [258, 424],
      [258, 446],
      [284, 446],
      [362, 446],
      [380, 440],
      [384, 380],
      [386, 366],
    ]),
    note: 'Balcony corridor round the east courtyard, level 5. Leads to the bridge.',
  },
  print: {
    y: L[5],
    poly: W([
      [330, 492],
      [370, 499.5],
      [371, 511],
      [330, 508],
    ]),
    note: 'Printing room beside the Pi Lab, building 1 level 5.',
  },
  pilab: {
    y: L[5],
    poly: W([
      [290, 485],
      [329, 492],
      [329, 508],
      [290, 508],
    ]),
    note: 'Pi Lab and Studio 1 side: long tables, open round the clock.',
  },
  canteen: {
    y: L[2],
    poly: W([
      [181, 375],
      [286, 357],
      [286, 379],
      [198, 392],
      [193, 418],
      [170, 420],
    ]),
    note: 'Canteen, building 2 level 2, north-west, with a balcony over the west courtyard and wooden stairs down.',
  },
  shops: {
    y: 0,
    poly: W([
      [290, 422],
      [364, 424],
      [364, 446],
      [290, 445],
    ]),
    note: 'Food row, building 2 level 1 south side, facing the learning spine: sandwich cafe, western place, coffee.',
  },
  auditorium: {
    y: 0,
    poly: W([
      [290, 383],
      [361, 371],
      [357, 419],
      [290, 417],
    ]),
    note: 'Auditorium block, closed: only doors, foyer and posters.',
  },
  library: {
    y: 0,
    poly: W([
      [290, 487],
      [370, 501],
      [377, 514],
      [367, 590],
      [290, 580],
    ]),
    note: 'Library, building 1 level 1 east: triangular void, curved white shelves, orange and teal armchairs, wood floor.',
  },
  lecture: {
    y: 0,
    poly: W([
      [180, 520],
      [256, 506],
      [256, 545],
      [186, 552],
    ]),
    note: 'Lecture theatre, building 1 level 1 west: raked rows, wooden panels, two screens.',
  },
  cohort: {
    y: L[3],
    poly: W([
      [292, 562],
      [346, 569],
      [355, 588],
      [292, 581],
    ]),
    note: 'Cohort classroom, building 1 level 3 south: white tables, black mesh chairs, whiteboards on all walls, two projectors.',
  },
  fablab: {
    y: 0,
    poly: W([
      [296, 318],
      [322, 262],
      [352, 246],
      [428, 281],
      [420, 302],
      [318, 319],
    ]),
    note: 'Fab Lab level 1, building 5: grey floor, yellow walkway tape, purple-blue machine benches, thick round white columns, spiral stairs up.',
  },
  maker: {
    y: L[2],
    poly: W([
      [296, 318],
      [322, 262],
      [352, 246],
      [428, 281],
      [420, 302],
      [318, 319],
    ]),
    note: 'Fab Lab level 2: 3D printers, laser cutters, electronics, Makerspace 2 (open 24 hours), a balcony.',
  },
  centre: {
    y: 0,
    poly: CC.outer,
    note: 'Campus Centre level 1: three round white funnels, piano, one-stop counter, bubble tea, exhibition boards, glass all round.',
  },
  roofgarden: { y: L[3], poly: CC.outer, note: 'Roof garden over the Campus Centre, level 3: links buildings 1, 2 and 3.' },
  hostelroom: {
    y: 3.1 * 6,
    poly: W([
      [575, 262],
      [590, 277],
      [584, 282.5],
      [569, 267.5],
    ]),
    note: 'Your room and corridor in block 59, level 7. One bed, desk, wardrobe, window with a view, and a free half the player furnishes.',
  },
  lounge: {
    y: 0,
    poly: W([
      [588, 194],
      [632, 238],
      [636, 241],
      [644, 234],
      [600, 190],
      [596, 186],
    ]),
    note: 'Hostel lounge, block 57 level 1: sofas, pool table, vending machines, laundry next door.',
  },
  rooftop: {
    y: 3.1 * 12,
    poly: HOSTEL.b59.outer,
    note: 'Viewing deck on the roof of block 59 (level 12): planters, benches, planes landing at Changi.',
  },
};
export const inside = (poly, x, z) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i],
      [d, e] = poly[j];
    if (b > z !== e > z && x < ((d - a) * (z - b)) / (e - b) + a) c = !c;
  }
  return c;
};
export const centre = (poly) => {
  let a = 0,
    x = 0,
    z = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const f = poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
    a += f;
    x += (poly[j][0] + poly[i][0]) * f;
    z += (poly[j][1] + poly[i][1]) * f;
  }
  return [x / (3 * a), z / (3 * a)];
};
/** Moves every edge of a polygon inwards by d (negative = outwards). */
export function inset(poly, d) {
  const n = poly.length;
  let a = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) a += poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
  const s = a > 0 ? 1 : -1;
  return poly.map((p, i) => {
    const q = poly[(i + n - 1) % n],
      r = poly[(i + 1) % n],
      u = [p[0] - q[0], p[1] - q[1]],
      v = [r[0] - p[0], r[1] - p[1]],
      lu = Math.hypot(...u) || 1,
      lv = Math.hypot(...v) || 1,
      n1 = [(-u[1] / lu) * s, (u[0] / lu) * s],
      n2 = [(-v[1] / lv) * s, (v[0] / lv) * s],
      k = 1 + n1[0] * n2[0] + n1[1] * n2[1],
      m = Math.min(3, 1 / Math.max(0.3, k));
    return [p[0] + (n1[0] + n2[0]) * d * m, p[1] + (n1[1] + n2[1]) * d * m];
  });
}
/** Rounds the corners of a polygon. */
export function smooth(poly, r = 4, n = 5) {
  const out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + poly.length - 1) % poly.length],
      s = poly[(i + 1) % poly.length],
      a = [q[0] - p[0], q[1] - p[1]],
      b = [s[0] - p[0], s[1] - p[1]],
      la = Math.hypot(...a),
      lb = Math.hypot(...b),
      k = Math.min(r, la * 0.45, lb * 0.45),
      A = [p[0] + (a[0] / la) * k, p[1] + (a[1] / la) * k],
      B = [p[0] + (b[0] / lb) * k, p[1] + (b[1] / lb) * k];
    for (let t = 0; t <= n; t++) {
      const u = t / n;
      out.push([(1 - u) ** 2 * A[0] + 2 * u * (1 - u) * p[0] + u * u * B[0], (1 - u) ** 2 * A[1] + 2 * u * (1 - u) * p[1] + u * u * B[1]]);
    }
  });
  return out;
}
