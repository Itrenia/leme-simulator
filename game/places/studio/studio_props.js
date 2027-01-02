import * as T from '../../engine/three.module.min.js';
// Things a studio is full of, as Builds. Origin: middle of the underside. Used twice: copied into the still picture, or as a mesh of its own that one can take.
import { Build, LOW } from '../../engine/kit.js';
const PI = Math.PI,
  memo = new Map(),
  sm = (t) => t * t * (3 - 2 * t);
/** P.mug('#c00') builds it once and keeps it. */
const kept =
  (name, f) =>
  (...a) => {
    const k = name + a.join();
    let v = memo.get(k);
    if (!v) {
      memo.set(k, (v = f(new Build(), ...a) ?? null));
      if (v instanceof Build) v.lent = true; /* used again by other rooms, minutes later on a slow phone */
    }
    return v;
  };
const keys = (b, x, y, z, w, d, nx, nz, c = '#1b1d20', h = 0.003) => {
  if (LOW) return b.box(c, x, y, z, w, h, d);
  const a = w / nx,
    e = d / nz;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      if (j === nz - 1 && i > 2 && i < nx - 3) {
        if (i === 3) b.box(c, x, y, z + (j - (nz - 1) / 2) * e, a * (nx - 6) - 0.002, h, e - 0.002, 0, 0, 0, 0);
        continue;
      }
      b.box(c, x + (i - (nx - 1) / 2) * a, y, z + (j - (nz - 1) / 2) * e, a - 0.002, h, e - 0.002, 0, 0, 0, 0);
    }
  return b;
};
export const P = {
  can: kept('can', (b, c = '#3c79b5') =>
    b
      .surface('metal')
      .lathe(
        c,
        [
          [0, 0],
          [0.03, 0],
          [0.0325, 0.003],
          [0.033, 0.006],
          [0.033, 0.146],
          [0.0315, 0.15],
          [0.027, 0.163],
          [0.021, 0.169],
          [0.0205, 0.173],
          [0, 0.173],
        ],
        0,
        0,
        0,
      )
      .surface('paper')
      .lathe(
        '#f1efe8',
        [
          [0.0332, 0.04],
          [0.0334, 0.041],
          [0.0334, 0.085],
          [0.0332, 0.086],
        ],
        0,
        0,
        0,
      )
      .surface('plastic')
      .lathe(
        '#e9e9e6',
        [
          [0.02, 0.172],
          [0.0225, 0.173],
          [0.0225, 0.2],
          [0.021, 0.203],
          [0, 0.203],
        ],
        0,
        0,
        0,
      ),
  ),
  mug: kept('mug', (b, c = '#efefe9') =>
    b
      .surface('glass')
      .lathe(
        c,
        [
          [0, 0.002],
          [0.03, 0],
          [0.037, 0.004],
          [0.039, 0.012],
          [0.039, 0.09],
          [0.038, 0.092],
          [0.036, 0.09],
          [0.0355, 0.012],
          [0.03, 0.008],
          [0, 0.007],
        ],
        0,
        0,
        0,
      )
      .tube(
        c,
        [
          [0.037, 0.074, 0],
          [0.058, 0.074, 0],
          [0.066, 0.05, 0],
          [0.056, 0.024, 0],
          [0.037, 0.02, 0],
        ],
        0.0052,
        { seg: -7, steps: LOW ? 5 : 11 },
      ),
  ),
  noodle: kept('noodle', (b, c = '#d9402e') =>
    b
      .surface('paper')
      .lathe(
        c,
        [
          [0, 0],
          [0.034, 0],
          [0.036, 0.003],
          [0.047, 0.1],
          [0.045, 0.1],
          [0.034, 0.006],
          [0, 0.005],
        ],
        0,
        0,
        0,
      )
      .lathe(
        '#f7f2e2',
        [
          [0.0462, 0.09],
          [0.0495, 0.094],
          [0.0505, 0.0985],
          [0.049, 0.1015],
          [0.0452, 0.101],
        ],
        0,
        0,
        0,
      )
      .lathe(
        '#f7f2e2',
        [
          [0.0388, 0.028],
          [0.0392, 0.028],
          [0.0432, 0.062],
          [0.0428, 0.062],
        ],
        0,
        0,
        0,
      ),
  ),
  lid: kept('lid', (b) =>
    b
      .surface('paper')
      .cyl('#f7f2e2', 0, 0, 0, 0.0505, 0.0016, 0.0505, 16)
      .box('#d9402e', 0, 0.0016, 0.012, 0.05, 0.0006, 0.02, 0, 0, 0, 0)
      .box('#f7f2e2', 0, 0.0004, -0.052, 0.016, 0.0012, 0.016, 0, 0, 0, 0),
  ),
  sticks: kept('sticks', (b) => {
    b.surface('timber');
    for (const s of [0, 1]) b.box('#d9b98a', s * 0.009 - 0.005, 0, 0, 0.0055, 0.005, 0.205);
    return b;
  }),
  boba: kept('boba', (b, c = '#c99a6b') =>
    b
      .surface('plastic')
      .lathe(
        c,
        [
          [0, 0],
          [0.034, 0],
          [0.036, 0.004],
          [0.0455, 0.13],
          [0, 0.13],
        ],
        0,
        0,
        0,
      )
      .lathe(
        '#24150e',
        [
          [0.0355, 0.001],
          [0.0372, 0.004],
          [0.0395, 0.034],
          [0.037, 0.034],
        ],
        0,
        0,
        0,
      )
      .lathe(
        '#f4f0ea',
        [
          [0.046, 0.128],
          [0.0485, 0.13],
          [0.0485, 0.138],
          [0.046, 0.141],
          [0, 0.141],
        ],
        0,
        0,
        0,
      )
      .cyl('#e76f8a', 0.008, 0.12, 0, 0.0055, 0.12, 0.0055, 8, 0, 0, -0.12),
  ),
  kopi: kept('kopi', (b, c = '#6b4022') =>
    b
      .surface('plastic')
      .lathe(
        c,
        [
          [0, 0],
          [0.024, 0.001],
          [0.033, 0.012],
          [0.041, 0.05],
          [0.043, 0.09],
          [0.034, 0.105],
          [0, 0.106],
        ],
        0,
        0,
        0,
      )
      .lathe(
        '#e9e4da',
        [
          [0.034, 0.104],
          [0.026, 0.116],
          [0.01, 0.13],
          [0.018, 0.142],
          [0.0165, 0.142],
          [0.008, 0.131],
        ],
        0,
        0,
        0,
      )
      .tube(
        '#d23a2c',
        [
          [0, 0.128, 0],
          [0.014, 0.15, 0.006],
          [0.006, 0.18, 0.004],
          [-0.006, 0.152, -0.004],
          [0, 0.128, 0],
        ],
        0.0018,
        { seg: 4, steps: LOW ? 5 : 12 },
      )
      .cyl('#f2f2f2', 0.004, 0.1, 0, 0.0035, 0.12, 0.0035, 8, 0, 0, 0.18),
  ),
  bottle: kept('bottle', (b, c = '#3f7f8f') =>
    b
      .surface('metal')
      .lathe(
        c,
        [
          [0, 0],
          [0.032, 0],
          [0.0355, 0.004],
          [0.036, 0.01],
          [0.036, 0.165],
          [0.034, 0.18],
          [0.027, 0.194],
          [0.025, 0.2],
          [0, 0.2],
        ],
        0,
        0,
        0,
      )
      .surface('plastic')
      .lathe(
        '#33363a',
        [
          [0.026, 0.198],
          [0.0275, 0.2],
          [0.0275, 0.226],
          [0.025, 0.231],
          [0, 0.231],
        ],
        0,
        0,
        0,
      )
      .tube(
        '#33363a',
        [
          [-0.02, 0.229, 0],
          [-0.016, 0.249, 0],
          [0, 0.257, 0],
          [0.016, 0.249, 0],
          [0.02, 0.229, 0],
        ],
        0.0035,
        { seg: -5, steps: LOW ? 4 : 9 },
      ),
  ),
  glue: kept('glue', (b) =>
    b
      .surface('plastic')
      .lathe(
        '#f5f4ef',
        [
          [0, 0],
          [0.025, 0],
          [0.028, 0.004],
          [0.028, 0.082],
          [0.024, 0.094],
          [0.013, 0.102],
          [0.013, 0.107],
          [0, 0.107],
        ],
        0,
        0,
        0,
      )
      .lathe(
        '#f08a24',
        [
          [0.0145, 0.104],
          [0.0145, 0.112],
          [0.012, 0.116],
          [0.0045, 0.146],
          [0.0035, 0.148],
          [0, 0.148],
        ],
        0,
        0,
        0,
      )
      .lathe(
        '#2f6fb0',
        [
          [0.0282, 0.02],
          [0.0285, 0.021],
          [0.0285, 0.066],
          [0.0282, 0.067],
        ],
        0,
        0,
        0,
      ),
  ),
  superg: kept('superg', (b) =>
    b
      .surface('plastic')
      .lathe(
        '#f4e04a',
        [
          [0, 0],
          [0.012, 0],
          [0.013, 0.003],
          [0.013, 0.044],
          [0.009, 0.05],
          [0, 0.05],
        ],
        0,
        0,
        0,
      )
      .lathe(
        '#d23a2c',
        [
          [0.01, 0.048],
          [0.01, 0.056],
          [0.0035, 0.078],
          [0, 0.079],
        ],
        0,
        0,
        0,
      ),
  ),
  pen: kept('pen', (b, c = '#d8352a') =>
    b
      .surface('plastic')
      .cyl(c, 0, 0.0055, -0.0725, 0.0052, 0.004, 0.0052, 10)
      .bar(c, [0, 0.0058, -0.066], [0, 0.0058, 0.05], 0.0055, 10)
      .bar('#22262a', [0, 0.0058, 0.05], [0, 0.0058, 0.066], 0.0055, 10, 0.0014)
      .bar('#22262a', [0, 0.0058, -0.072], [0, 0.0058, -0.034], 0.0062, 10)
      .box('#c9ced2', 0.0055, 0.004, -0.05, 0.0014, 0.004, 0.034),
  ),
  marker: kept('marker', (b, c = '#1f4fa0') =>
    b
      .surface('plastic')
      .bar('#f4f4f1', [0, 0.0095, -0.05], [0, 0.0095, 0.022], 0.009, 14)
      .bar(c, [0, 0.0095, 0.02], [0, 0.0095, 0.062], 0.0095, 14, 0.0088)
      .cyl(c, 0, 0.0095 - 0.0015, 0.062, 0.0088, 0.003, 0.0085, 14, 0, PI / 2)
      .cyl(c, 0, 0.0095 - 0.004, -0.053, 0.0088, 0.008, 0.0088, 14, 0, PI / 2)
      .bar('#33363a', [0, 0.0097, -0.03], [0, 0.0097, 0.01], 0.0092, 14),
  ),
  eraser: kept('eraser', (b) =>
    b
      .surface('plastic')
      .rbox('#2b4d8c', 0, 0.018, 0, 0.12, 0.022, 0.05, 0.008)
      .surface('fabric')
      .box('#8f9397', 0, 0, 0, 0.116, 0.02, 0.046),
  ),
  knife: kept('knife', (b, c = '#e9b32e') => {
    b.surface('plastic')
      .rbox(c, 0, 0, -0.01, 0.022, 0.013, 0.128, 0.005)
      .surface('metal')
      .box('#aab0b4', 0, 0.0122, 0, 0.009, 0.0016, 0.112, 0, 0, 0, 0)
      .box('#d5dadd', 0, 0.0055, 0.068, 0.0092, 0.0011, 0.034, 0, 0, 0, 0)
      .surface('plastic')
      .rbox('#22262a', 0, 0.0125, 0.012, 0.012, 0.006, 0.02, 0.002);
    b.surface('metal').add(blade(), '#d5dadd', 0, 0.0055, 0.085);
    for (let i = 0; i < 4; i++) b.box('#8f969a', 0, 0.0067, 0.056 + i * 0.008, 0.009, 0.0003, 0.0007, 0.5, 0, 0, 0);
    return b;
  }),
  bit: kept('bit', (b) => b.surface('metal').box('#cfd5d9', 0, 0, 0, 0.009, 0.0012, 0.008, 0.4)),
  ruler: kept('ruler', (b, l = 0.6, c = '#dfe4e7') => {
    b.surface('brushed').box(c, 0, 0, 0, 0.032, 0.0022, l, 0, 0, 0, 0.0006);
    b.surface('plastic');
    if (!LOW)
      for (let i = 1; i < l * 100; i++)
        b.box(
          '#30363a',
          0.016 - (i % 10 ? (i % 5 ? 0.0025 : 0.004) : 0.006),
          0.0022,
          i / 100 - l / 2,
          i % 10 ? (i % 5 ? 0.005 : 0.008) : 0.012,
          0.0002,
          0.0006,
          0,
          0,
          0,
          0,
        );
    return b.cyl('#4a5054', 0, 0.0022, l / 2 - 0.013, 0.005, 0.0003, 0.005, 12);
  }),
  gripruler: kept('gripruler', (b, l = 0.46, c = '#dfe4e7') => {
    b.copy(P.ruler(l, c));
    b.surface('rubber').rbox('#22262a', -0.006, 0.002, 0, 0.012, 0.016, l * 0.5, 0.005);
    return b;
  }),
  tape: kept('tape', (b, c = '#e0c98f') =>
    b
      .surface('paper')
      .lathe(
        c,
        [
          [0.026, 0],
          [0.043, 0],
          [0.044, 0.001],
          [0.044, 0.021],
          [0.043, 0.022],
          [0.026, 0.022],
        ],
        0,
        0,
        0,
      )
      .lathe(
        '#cdbd9c',
        [
          [0.026, 0.022],
          [0.0235, 0.022],
          [0.0235, 0],
          [0.026, 0],
        ],
        0,
        0,
        0,
      ),
  ),
  tin: kept('tin', (b, c = '#5fae9a') =>
    b.surface('metal').lathe(
      c,
      [
        [0, 0],
        [0.034, 0],
        [0.036, 0.003],
        [0.036, 0.03],
        [0.0345, 0.03],
        [0.034, 0.005],
        [0, 0.004],
      ],
      0,
      0,
      0,
    ),
  ),
  cup: kept('cup', (b, c = '#4b4f54') =>
    b.surface('metal').lathe(
      c,
      [
        [0, 0],
        [0.036, 0],
        [0.038, 0.003],
        [0.038, 0.095],
        [0.0365, 0.097],
        [0.035, 0.095],
        [0.035, 0.006],
        [0, 0.005],
      ],
      0,
      0,
      0,
    ),
  ),
  phones: kept('phones', (b, c = '#2a2c30') => {
    for (const s of [-1, 1])
      b.surface('plastic')
        .lathe(
          c,
          [
            [0, 0.03],
            [0.026, 0.029],
            [0.036, 0.022],
            [0.038, 0.012],
          ],
          s * 0.075,
          0,
          0,
        )
        .surface('fabric')
        .lathe(
          '#16181a',
          [
            [0.038, 0.014],
            [0.039, 0.007],
            [0.034, 0.001],
            [0.022, 0.001],
            [0.018, 0.007],
            [0, 0.009],
          ].reverse(),
          s * 0.075,
          0,
          0,
        );
    return b.surface('plastic').tube(
      c,
      [
        [-0.078, 0.02, -0.03],
        [-0.072, 0.02, -0.075],
        [-0.035, 0.021, -0.112],
        [0, 0.021, -0.122],
        [0.035, 0.021, -0.112],
        [0.072, 0.02, -0.075],
        [0.078, 0.02, -0.03],
      ],
      0.0075,
      { seg: -8, steps: LOW ? 7 : 16 },
    );
  }),
  keyboard: kept('keyboard', (b, c = '#35383c') =>
    keys(
      b.surface('plastic').rbox(c, 0, 0, 0, 0.4, 0.014, 0.13, 0.005, 0, 0.03),
      0,
      0.0135,
      0,
      0.385,
      0.115,
      15,
      5,
      c === '#35383c' ? '#1d1f22' : '#f6f6f3',
      0.0045,
    ),
  ),
  mouse: kept('mouse', (b, c = '#35383c') =>
    b.surface('plastic').ball(c, 0, 0.008, 0, [0.03, 0.026, 0.052]).box('#15171a', 0, 0.0325, -0.022, 0.003, 0.003, 0.02),
  ),
  laptop: kept(
    'laptop',
    (b, c = '#b9bcc0') => {
      b.surface('metal').rbox(c, 0, 0.002, 0, 0.34, 0.013, 0.235, 0.006).surface('plastic');
      keys(b, 0, 0.0145, -0.03, 0.3, 0.1, 14, 5);
      b.box('#8d9195', 0, 0.0149, 0.068, 0.11, 0.0006, 0.066, 0, 0, 0, 0);
      b.surface('metal').rbox(c, 0, 0.012, -0.155, 0.34, 0.225, 0.008, 0.0035, 0, -0.32);
      b.surface('plastic')
        .box('#0c0d0f', 0, 0.0165, -0.1493, 0.332, 0.213, 0.0016, 0, -0.32, 0, 0)
        .cyl('#33363a', 0, 0.007, -0.117, 0.0055, 0.26, 0.0055, 10, 0, 0, PI / 2);
      return b;
    },
    0,
  ),
  monitor: kept('monitor', (b, w = 0.6) =>
    b
      .surface('metal')
      .rbox('#2a2c2f', 0, 0, -0.03, 0.24, 0.011, 0.19, 0.0045)
      .tube(
        '#2a2c2f',
        [
          [0, 0.01, -0.06],
          [0, 0.16, -0.062],
          [0, 0.28, -0.03],
        ],
        0.017,
        { seg: 12 },
      )
      .surface('plastic')
      .rbox('#1f2124', 0, 0.13, 0, w, w * 0.6, 0.026, 0.008)
      .rbox('#26282b', 0, 0.13 + w * 0.15, -0.022, w * 0.55, w * 0.32, 0.03, 0.012)
      .cyl('#6fe0a0', w / 2 - 0.02, 0.1365, 0.0135, 0.0018, 0.0014, 0.0018, 8, 0, PI / 2),
  ),
  slipper: kept('slipper', (b, c = '#3e6fa8') => {
    const o = Array.from({ length: LOW ? 12 : 26 }, (_, i) => {
      const t = (i / (LOW ? 12 : 26)) * 2 * PI,
        z = Math.cos(t),
        x = Math.sin(t);
      return [x * (0.043 + 0.008 * z) * (1 - 0.16 * (1 - z * z) * (z > 0 ? 0 : 1)), z * 0.128];
    });
    b.surface('rubber').prism(c, o, 0, 0, 0, 0.022, { bevel: 0.005 });
    return b.sheet(
      '#1f2124',
      Build.at(0, 0.02, 0.035),
      LOW ? 6 : 12,
      LOW ? 2 : 4,
      (u, v, q) => {
        const a = PI * u;
        q.set(-Math.cos(a) * 0.05, Math.sin(a) * 0.042, (v - 0.5) * (0.05 + 0.02 * Math.sin(a)));
      },
      { both: true },
    );
  }),
  bag: kept('bag', (b, c = '#2c3036') => {
    const d = '#17191c';
    b.surface('fabric')
      .rbox(c, 0, 0.005, 0, 0.3, 0.33, 0.17, 0.075)
      .pillow(c, 0, 0.26, -0.005, 0.27, 0.17, 0.17, { square: 3 })
      .rbox(c, 0, 0.03, 0.095, 0.23, 0.19, 0.07, 0.032)
      .surface('plastic');
    b.tube(
      d,
      [
        [-0.105, 0.195, 0.131],
        [0, 0.206, 0.134],
        [0.105, 0.195, 0.131],
      ],
      0.003,
      { seg: 4, steps: 6 },
    )
      .tube(
        d,
        [
          [-0.14, 0.2, 0.05],
          [-0.125, 0.34, 0.052],
          [-0.06, 0.403, 0.045],
          [0.06, 0.403, 0.045],
          [0.125, 0.34, 0.052],
          [0.14, 0.2, 0.05],
        ],
        0.0035,
        { seg: 4, steps: LOW ? 6 : 14 },
      )
      .tube(
        d,
        [
          [-0.035, 0.405, -0.02],
          [-0.026, 0.446, -0.03],
          [0.026, 0.446, -0.03],
          [0.035, 0.405, -0.02],
        ],
        0.007,
        { seg: -6, steps: LOW ? 4 : 9 },
      );
    b.surface('fabric');
    for (const s of [-1, 1])
      b.tube(
        d,
        [
          [s * 0.07, 0.38, -0.075],
          [s * 0.09, 0.32, -0.125],
          [s * 0.1, 0.2, -0.14],
          [s * 0.115, 0.07, -0.1],
        ],
        0.012,
        { seg: -7, steps: LOW ? 4 : 9 },
      );
    return b.box('#c9ced2', 0.05, 0.188, 0.138, 0.004, 0.018, 0.004);
  }),
  plushie: kept('plushie', (b, c = '#f0b8c4') => {
    b.surface('fabric')
      .ball(c, 0, 0.05, 0, [0.055, 0.052, 0.048], LOW ? 10 : -20)
      .ball(c, 0, 0.125, 0.006, [0.045, 0.041, 0.041], LOW ? 10 : -20);
    for (const s of [-1, 1])
      b.ball(c, s * 0.032, 0.16, 0, [0.014, 0.022, 0.009], -10, 0, 0, -s * 0.3)
        .ball(c, s * 0.05, 0.062, 0.018, [0.014, 0.028, 0.014], -10, 0, 0.4, s * 0.6)
        .ball(c, s * 0.028, 0.012, 0.035, [0.018, 0.015, 0.026], -10);
    b.surface('plastic');
    for (const s of [-1, 1]) b.ball('#22262a', s * 0.016, 0.13, 0.044, 0.004, -8);
    return b.ball('#c4707c', 0, 0.12, 0.0475, [0.005, 0.0035, 0.003], -8);
  }),
  stool: kept('stool', (b, c = '#d8d5cc') => {
    b.surface('timber')
      .lathe(
        c,
        [
          [0, 0.422],
          [0.145, 0.422],
          [0.158, 0.427],
          [0.163, 0.437],
          [0.16, 0.449],
          [0.145, 0.455],
          [0.09, 0.452],
          [0, 0.449],
        ],
        0,
        0,
        0,
      )
      .surface('metal');
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4,
        s = Math.sin(a),
        k = Math.cos(a);
      b.tube(
        '#7a7d80',
        [
          [s * 0.1, 0.424, k * 0.1],
          [s * 0.135, 0.405, k * 0.135],
          [s * 0.195, 0.012, k * 0.195],
        ],
        0.0095,
        { seg: -7, steps: LOW ? 3 : 7 },
      ).cyl('#22262a', s * 0.196, 0, k * 0.196, 0.0125, 0.014, 0.0125, 10);
    }
    return b.add(ringGeo(0.168, 0.006), '#7a7d80', 0, 0.16, 0, 0, PI / 2);
  }),
  bin: kept('bin', (b, c = '#3a3d41') =>
    b.surface('plastic').lathe(
      c,
      [
        [0, 0],
        [0.155, 0],
        [0.16, 0.005],
        [0.197, 0.4],
        [0.203, 0.404],
        [0.205, 0.412],
        [0.2, 0.42],
        [0.192, 0.416],
        [0.155, 0.012],
        [0, 0.01],
      ],
      0,
      0,
      0,
    ),
  ),
  ball: kept('ball', (b, c = '#f6f4ec', s = 3) => {
    const g = crumple(s);
    return b.surface('paper').add(g, c, 0, 0.034, 0);
  }),
  chair: kept('chair', (b) => {
    const k = '#212326',
      w = '#e2e2dd',
      n = LOW ? 5 : 8,
      sg = LOW ? 4 : -6; // slatted back, bent round the back of whoever sits in it; a seat with a soft front edge
    b.surface('fabric')
      .sheet(
        k,
        Build.at(0, 0, 0),
        n,
        LOW ? 4 : 7,
        (u, v, o) => {
          const x = (u - 0.5) * 0.46,
            t = v * 0.45 - 0.215,
            f = Math.max(0, -t - 0.13) / 0.085;
          o.set(x * (1 - 0.06 * v), 0.462 + 0.022 * (u - 0.5) ** 2 * 4 - 0.012 * Math.sin(v * PI) - 0.034 * f * f, t);
        },
        { flip: true },
      )
      .sheet(k, Build.at(0, 0, 0), LOW ? 3 : 6, LOW ? 3 : 6, (u, v, o) => {
        const x = (u - 0.5) * 0.46,
          t = v * 0.45 - 0.215,
          f = Math.max(0, -t - 0.13) / 0.085;
        o.set(x * (1 - 0.06 * v), 0.43 + 0.022 * (u - 0.5) ** 2 * 4 - 0.02 * f * f, t);
      });
    b.surface('plastic').sweep(
      k,
      [
        [-0.004, -0.02],
        [0.006, -0.02],
        [0.006, 0.012],
        [-0.004, 0.012],
      ],
      [
        [-0.228, 0.455, -0.2],
        [0.228, 0.455, -0.2],
        [0.217, 0.462, 0.232],
        [-0.217, 0.462, 0.232],
      ],
      { closed: true },
    );
    for (const s of [-1, 1])
      b.surface('metal')
        .tube(
          k,
          [
            [s * 0.2, 0.43, 0.12],
            [s * 0.215, 0.5, 0.235],
            [s * 0.218, 0.7, 0.262],
            [s * 0.212, 0.93, 0.302],
          ],
          0.011,
          { seg: sg, steps: LOW ? 3 : 7 },
        )
        .tube(
          k,
          [
            [s * 0.2, 0.435, -0.13],
            [s * 0.215, 0.4, -0.165],
            [s * 0.225, 0.02, -0.225],
          ],
          0.0105,
          { seg: sg, steps: LOW ? 2 : 4 },
        )
        .tube(
          k,
          [
            [s * 0.2, 0.435, 0.13],
            [s * 0.215, 0.4, 0.165],
            [s * 0.225, 0.02, 0.235],
          ],
          0.0105,
          { seg: sg, steps: LOW ? 2 : 4 },
        )
        .bar(k, [s * 0.215, 0.42, -0.14], [s * 0.215, 0.42, 0.15], 0.009, -6)
        .surface('rubber')
        .cyl('#121416', s * 0.2255, 0, -0.226, 0.013, 0.022, 0.012, -7)
        .cyl('#121416', s * 0.2255, 0, 0.236, 0.013, 0.022, 0.012, -7);
    b.surface('plastic');
    for (let i = 0; i < 7; i++) {
      const y = 0.545 + i * 0.054,
        z = 0.243 + i * 0.0085;
      b.sheet(
        i === 6 ? k : w,
        Build.at(0, y, z),
        LOW ? 3 : 7,
        1,
        (u, v, o) => {
          const x = (u - 0.5) * 0.42,
            d = 0.032 * (1 - (2 * u - 1) ** 2);
          o.set(x, (v - 0.5) * 0.036, d + (v - 0.5) * 0.006);
        },
        { both: true },
      );
    }
    return b;
  }),
  roll: kept('roll', (b, l = 0.8, c = '#efe8cb', r = 0.03) => {
    const m = (o) => ({ rz: PI / 2, seg: LOW ? 7 : -18, ...o });
    b.surface('paper')
      .lathe(
        c,
        [
          [r * 0.72, 0],
          [r * 0.97, 0],
          [r, 0.002],
          [r, l - 0.002],
          [r * 0.97, l],
          [r * 0.72, l],
        ],
        l / 2,
        r,
        0,
        m(),
      )
      .lathe(
        '#cbbf9d',
        [
          [r * 0.72, l],
          [r * 0.7, l - 0.12],
          [0, l - 0.12],
        ],
        l / 2,
        r,
        0,
        m(),
      )
      .lathe(
        '#cbbf9d',
        [
          [0, 0.12],
          [r * 0.7, 0.12],
          [r * 0.72, 0],
        ],
        l / 2,
        r,
        0,
        m(),
      );
    return b.surface('rubber').lathe(
      '#c4532d',
      [
        [r + 0.0004, l * 0.5 - 0.004],
        [r + 0.002, l * 0.5 - 0.003],
        [r + 0.002, l * 0.5 + 0.003],
        [r + 0.0004, l * 0.5 + 0.004],
      ],
      l / 2,
      r,
      0,
      m(),
    );
  }),
  kettle: kept('kettle', (b) =>
    b
      .surface('metal')
      .lathe(
        '#d8dadc',
        [
          [0, 0],
          [0.082, 0],
          [0.086, 0.004],
          [0.084, 0.06],
          [0.074, 0.15],
          [0.064, 0.188],
          [0.06, 0.19],
        ],
        0,
        0,
        0,
      )
      .surface('plastic')
      .lathe(
        '#26282b',
        [
          [0.06, 0.188],
          [0.058, 0.2],
          [0.03, 0.21],
          [0.012, 0.212],
          [0.013, 0.226],
          [0.008, 0.231],
          [0, 0.231],
        ],
        0,
        0,
        0,
      )
      .tube(
        '#26282b',
        [
          [-0.066, 0.186, 0],
          [-0.105, 0.19, 0],
          [-0.13, 0.165, 0],
          [-0.128, 0.09, 0],
          [-0.112, 0.04, 0],
          [-0.08, 0.034, 0],
        ],
        0.0105,
        { seg: 10 },
      )
      .surface('metal')
      .sheet(
        '#d8dadc',
        Build.at(0, 0, 0),
        LOW ? 6 : 14,
        LOW ? 2 : 5,
        (u, v, o) => {
          const a = (u - 0.5) * PI * 1.1,
            r = 0.026 * (0.55 + 0.45 * v),
            x = 0.05 + 0.045 * v;
          o.set(x + Math.cos(a) * r * 0.6, 0.15 + v * 0.045 - Math.cos(a) * 0.012 * (1 - v), Math.sin(a) * r);
        },
        { both: true },
      )
      .surface('plastic')
      .box('#7fb0bd', 0.012, 0.05, 0.0815, 0.012, 0.08, 0.003),
  ),
  kettlebase: kept('kettlebase', (b) =>
    b
      .surface('plastic')
      .lathe(
        '#26282b',
        [
          [0, 0],
          [0.088, 0],
          [0.092, 0.004],
          [0.09, 0.014],
          [0.08, 0.018],
          [0, 0.018],
        ],
        0,
        0,
        0,
      )
      .tube(
        '#26282b',
        [
          [-0.088, 0.008, -0.01],
          [-0.15, 0.006, -0.05],
          [-0.2, 0.006, -0.03],
          [-0.24, 0.05, -0.12],
        ],
        0.0035,
      ),
  ),
  plane: kept('plane', (b, c = '#f8f6ee') => {
    b.surface('paper');
    const m = Build.at(0, 0.02, 0),
      tri = (a, d, e) =>
        b.sheet(
          c,
          m,
          1,
          1,
          (u, v, o) => o.set(...(u < 0.5 ? (v < 0.5 ? a : d) : v < 0.5 ? e : [(d[0] + e[0]) / 2, (d[1] + e[1]) / 2, (d[2] + e[2]) / 2])),
          { both: true },
        );
    for (const s of [-1, 1]) {
      tri([0, 0.004, 0.15], [0, 0.006, -0.1], [s * 0.085, 0.02, -0.1]);
      tri([0, 0.004, 0.15], [0, -0.028, -0.1], [s * 0.002, 0.006, -0.1]);
    }
    return b;
  }),
  puff: kept('puff', (b, c = '#d99a4a') => {
    b.surface('fabric').sheet(
      c,
      Build.at(0, 0, 0),
      LOW ? 10 : 28,
      LOW ? 6 : 16,
      (u, v, o) => {
        const a = u * PI,
          r = 0.052 * v,
          crimp = v > 0.86 ? 0.004 * Math.sin(u * 60) : 0;
        o.set(
          -Math.cos(a) * r,
          0.006 + 0.022 * Math.sqrt(Math.max(0, 1 - v * v)) * (0.3 + 0.7 * Math.sin(a)) + crimp + 0.006 * (1 - v),
          Math.sin(a) * r * 1.05 - 0.02,
        );
      },
      { both: true },
    );
    return b;
  }),
  papercup: kept('papercup', (b, c = '#fbfaf5') =>
    b.surface('paper').lathe(
      c,
      [
        [0, 0.004],
        [0.027, 0.003],
        [0.028, 0],
        [0.038, 0.088],
        [0.0395, 0.09],
        [0.038, 0.092],
        [0.0365, 0.089],
        [0.0275, 0.008],
        [0, 0.007],
      ],
      0,
      0,
      0,
    ),
  ),
  switch3: null,
  jar: kept('jar', (b, c = '#c4532d') =>
    b
      .surface('plastic')
      .lathe(
        c,
        [
          [0, 0],
          [0.05, 0],
          [0.054, 0.004],
          [0.054, 0.12],
          [0.05, 0.126],
          [0, 0.127],
        ],
        0,
        0,
        0,
      )
      .lathe(
        '#f3efe4',
        [
          [0.0545, 0.03],
          [0.055, 0.031],
          [0.055, 0.09],
          [0.0545, 0.091],
        ],
        0,
        0,
        0,
      )
      .lathe(
        '#26282b',
        [
          [0.05, 0.124],
          [0.056, 0.126],
          [0.056, 0.146],
          [0.052, 0.15],
          [0, 0.15],
        ],
        0,
        0,
        0,
      ),
  ),
  can330: kept('can330', (b, c = '#c4322a') =>
    b
      .surface('metal')
      .lathe(
        c,
        [
          [0, 0.004],
          [0.022, 0],
          [0.026, 0.002],
          [0.033, 0.012],
          [0.033, 0.104],
          [0.027, 0.117],
          [0.026, 0.119],
        ],
        0,
        0,
        0,
      )
      .lathe(
        '#cfd4d6',
        [
          [0.0265, 0.118],
          [0.027, 0.121],
          [0.025, 0.121],
          [0.024, 0.118],
          [0, 0.118],
        ],
        0,
        0,
        0,
      )
      .box('#dfe3e5', 0, 0.1185, 0.006, 0.013, 0.0016, 0.022),
  ),
  lunch: kept('lunch', (b, c = '#e78fa5') =>
    b.surface('plastic').rbox(c, 0, 0, 0, 0.17, 0.058, 0.115, 0.014).rbox('#f7f2ea', 0, 0.052, 0, 0.176, 0.018, 0.121, 0.007),
  ),
  umbrella: kept('umbrella', (b, c = '#2f4a6e') =>
    b
      .surface('fabric')
      .lathe(
        c,
        [
          [0.006, 0],
          [0.012, 0.03],
          [0.03, 0.4],
          [0.026, 0.48],
          [0.02, 0.5],
          [0.009, 0.52],
        ],
        0,
        0.05,
        0,
      )
      .surface('metal')
      .cyl('#c9ced2', 0, 0, 0, 0.004, 0.06, 0.005, 8)
      .cyl('#2a2422', 0, 0.55, 0, 0.007, 0.13, 0.007, 10)
      .surface('timber')
      .tube(
        '#5a3a22',
        [
          [0, 0.66, 0],
          [0, 0.72, 0],
          [0.022, 0.755, 0],
          [0.05, 0.745, 0],
          [0.056, 0.71, 0],
        ],
        0.011,
        { seg: 10 },
      ),
  ),
  jumper: kept('jumper', (b, c = '#8f7fa5') =>
    b
      .surface('fabric')
      .rbox(c, 0, 0, 0, 0.27, 0.05, 0.22, 0.024)
      .pillow(c, 0, 0.032, 0.01, 0.26, 0.05, 0.2, { square: 5, wrinkle: 0.05 })
      .tube(
        c,
        [
          [-0.1, 0.072, 0.03],
          [0, 0.078, 0.06],
          [0.1, 0.072, 0.04],
        ],
        0.018,
        { seg: 8 },
      ),
  ),
  shoes: kept('shoes', (b, c = '#d8573c') => {
    for (const s of [-1, 1])
      b.surface('rubber')
        .ball('#f2f0e8', s * 0.055, 0.014, 0, [0.042, 0.016, 0.135])
        .surface('fabric')
        .ball(c, s * 0.055, 0.035, 0.02, [0.037, 0.035, 0.11])
        .ball(c, s * 0.055, 0.06, -0.06, [0.034, 0.042, 0.06])
        .ball('#26282b', s * 0.055, 0.096, -0.062, [0.022, 0.008, 0.035]);
    return b;
  }),
  parcel: kept('parcel', (b, w = 0.2, h = 0.14, d = 0.15) =>
    b
      .surface('paper')
      .box('#b78a56', 0, 0, 0, w, h, d)
      .box('#d9c08e', 0, h, 0, w + 0.001, 0.0008, 0.045, 0, 0, 0, 0)
      .box('#d9c08e', 0, h * 0.7, d / 2, 0.045, h * 0.3, 0.001, 0, 0, 0, 0)
      .box('#f3efe4', w * 0.2, h * 0.25, d / 2, w * 0.3, h * 0.35, 0.001, 0, 0, 0, 0),
  ),
};
const blade = () => tapered(0.0092, 0.0011, 0.012);
/** The slanted tip of a snap-off blade. */
function tapered(w, h, l) {
  const s = new T.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, -l);
  s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
  g.rotateX(-PI / 2);
  return g;
}
function ringGeo(r, t) {
  return new T.TorusGeometry(r, t, LOW ? 6 : 8, LOW ? 16 : 40);
}
/** A crumpled sheet of paper. */
function crumple(seed) {
  const g = new T.IcosahedronGeometry(0.034, LOW ? 1 : 3),
    p = g.attributes.position,
    v = new T.Vector3(),
    D = Array.from({ length: 14 }, (_, i) =>
      new T.Vector3(Math.sin(i * 12.9 + seed * 3.1), Math.sin(i * 7.3 + seed * 5.7), Math.sin(i * 4.1 + seed * 9.2)).normalize(),
    );
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let k = 1;
    for (let j = 0; j < 14; j++) {
      const d = v.dot(D[j]);
      if (d > 0.72) k -= (d - 0.72) * (0.5 + 0.35 * Math.sin(j * 5));
    }
    k += 0.05 * Math.sin(v.x * 19 + seed) * Math.sin(v.y * 23) * Math.sin(v.z * 17);
    v.multiplyScalar(0.036 * k);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Thin walls in a ring: a basket, a tray with a rim, an umbrella stand. */
export function ringSolid(ctx, x, z, r, y0, y1, n = 8) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI;
    ctx.rbox(x + Math.cos(a) * r, z + Math.sin(a) * r, 0.012, 2 * r * Math.tan(PI / n) + 0.01, -a, y0, y1);
  }
}
/** A bin one can really throw into: walls all round, and whatever falls inside goes to its slot. */
export function hollow(ctx, slot, x, z, r, y, h) {
  ringSolid(ctx, x, z, r, y, y + h);
  ctx.disc(x, z, r * 0.8, y, y + 0.03);
  ctx.update(() => {
    const A = ctx.hands?.awake;
    if (!A?.size || !slot.ready) return;
    for (const t of A) {
      if (t.held || t.slot || t.mode) continue;
      const p = t.body.p;
      if (p.y < y + h && p.y > y && Math.hypot(p.x - x, p.z - z) < r * 0.92) {
        const a = slot.o.accepts;
        if (typeof a !== 'function' || a(t)) {
          t.putIn(slot);
          return;
        }
      }
    }
  });
}
/** Loose equal things in one draw call each: add() as often as you like, done() makes the InstancedMeshes and hands every one to the hands system. */
export class Lots {
  constructor(ctx, group, mat) {
    Object.assign(this, { ctx, group, mat, L: new Map() });
  }
  /** at in the space of the group. o: options for ctx[type]; tint multiplies the colours. Returns a holder, .h is the handle after done(). */
  add(key, build, [x, y, z], r = 0, o = {}, { tint = '#fff', type = 'thing', rx = 0, rz = 0, mat } = {}) {
    let l = this.L.get(key);
    if (!l) this.L.set(key, (l = { build, mat: mat ?? this.mat, list: [] }));
    const q = { x, y, z, r, rx, rz, o, tint, type, h: null };
    l.list.push(q);
    return q;
  }
  /** Far away nothing of this is drawn: small things are gone long before the eye misses them. */
  cull(c) {
    for (const l of this.L.values())
      if (l.mesh) {
        const b = l.mesh.boundingSphere,
          q = this.group.position;
        l.mesh.visible =
          Math.hypot(b.center.x + q.x - c.x, b.center.z + q.z - c.z) - b.radius < (l.far ?? (LOW ? 11 : 45)) &&
          Math.abs(b.center.y + q.y - c.y - 1) < 8;
      }
  }
  done() {
    const M = new T.Matrix4(),
      Q = new T.Quaternion(),
      E = new T.Euler(0, 0, 0, 'YXZ'),
      S = new T.Vector3(1, 1, 1),
      V = new T.Vector3(),
      C = new T.Color();
    for (const l of this.L.values()) {
      if (l.done) continue;
      l.done = true;
      const m = new T.InstancedMesh(l.build.geo(true), l.mat, l.list.length);
      m.receiveShadow = m.castShadow = true;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      l.list.forEach((q, i) => {
        m.setMatrixAt(i, M.compose(V.set(q.x, q.y, q.z), Q.setFromEuler(E.set(q.rx, q.r, q.rz)), S));
        m.setColorAt(i, C.set(q.tint));
      });
      m.computeBoundingSphere();
      this.group.add(m);
      l.mesh = m;
      m.geometry.computeBoundingBox();
      const tall = m.geometry.boundingBox.max.y - m.geometry.boundingBox.min.y;
      l.list.forEach((q, i) => {
        if (q.type === 'thing' && q.o.size) q.o.size = [q.o.size[0], tall, q.o.size[2]];
        if (q.type) q.h = this.ctx[q.type]({ mesh: m, index: i, ...q.o });
      });
    }
  }
}
