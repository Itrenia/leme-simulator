// Starts the whole game in Node: no browser, no graphics card. const G = await boot({ query: '?only=studio' }) gives back window.__leme.
import './hooks.mjs';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Window } from 'happy-dom';
import * as clock from './clock.mjs';
export const GAME = process.env.GAME ?? fileURLToPath(new URL('../../game', import.meta.url));

const noop = () => {};
/** Anything one asks it for is there and does nothing. */
const deep = (base = {}) =>
  new Proxy(function () {}, {
    get(t, k) {
      if (k in base) return base[k];
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === 'then' || k === Symbol.iterator) return undefined;
      return (base[k] = deep());
    },
    has: (t, k) => k in base,
    set(t, k, v) {
      base[k] = v;
      return true;
    },
    apply: () => undefined,
  });

/** The same dice every time, so that two runs can be compared. */
export function seed(n = 1) {
  let a = n >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function page(query, store) {
  const win = new Window({ url: 'http://localhost/' + query, width: 1280, height: 720 });
  win.document.write(
    fs
      .readFileSync(GAME + '/index.html', 'utf8')
      .replace(/<script[\s\S]*?<\/script>/g, '')
      .replace(/<link[^>]*>/g, ''),
  );
  const grad = { addColorStop: noop };
  const pixels = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(4 * Math.max(1, w | 0) * Math.max(1, h | 0)) });
  const c2d = (cv) =>
    new Proxy(
      { canvas: cv },
      {
        get(t, k) {
          if (k in t) return t[k];
          if (k === 'measureText')
            return (s) => ({
              width: String(s).length * 0.5 * parseFloat(/([\d.]+)px/.exec(String(t.font ?? '10px'))?.[1] ?? 10),
              actualBoundingBoxAscent: 8,
              actualBoundingBoxDescent: 2,
            });
          if (k === 'getImageData') return (x, y, w, h) => pixels(w, h);
          if (k === 'createImageData') return (w, h) => pixels(w, h);
          if (/create(Linear|Radial|Conic)Gradient|createPattern/.test(k)) return () => grad;
          return noop;
        },
      },
    );
  const C = win.HTMLCanvasElement.prototype;
  C.getContext = function (k) {
    return k === '2d' ? (this.__c ??= c2d(this)) : null;
  };
  C.toDataURL = () => 'data:,';
  const E = win.Element.prototype;
  E.animate = () => ({ finished: Promise.resolve(), cancel: noop, onfinish: null, addEventListener: noop });
  E.setPointerCapture = E.scrollIntoView = noop;
  // offsetParent is how the tools see whether a button is on the screen
  Object.defineProperty(win.HTMLElement.prototype, 'offsetParent', {
    configurable: true,
    get() {
      let n = this;
      if (!n.isConnected) return null;
      while (n) {
        if (n.hidden || n.style?.display === 'none') return null;
        n = n.parentElement;
      }
      return win.document.body;
    },
  });
  const keep =
    /^(undefined|NaN|Infinity|globalThis|eval|performance|console|setTimeout|clearTimeout|setInterval|clearInterval|queueMicrotask|process|fetch|URL|URLSearchParams)$/;
  for (const k of Object.getOwnPropertyNames(win))
    if (!keep.test(k) && !(k in globalThis && /^[A-Z]/.test(k) && !/^(Event|KeyboardEvent|CustomEvent|EventTarget|Image|Node|DOM)/.test(k)))
      try {
        Object.defineProperty(globalThis, k, { value: win[k], configurable: true, writable: true });
      } catch {
        /* Node keeps its own */
      }
  for (const k of ['Event', 'KeyboardEvent', 'CustomEvent', 'PointerEvent', 'HTMLElement', 'HTMLCanvasElement', 'Element', 'Node'])
    globalThis[k] = win[k];
  const bind = (k) => win[k].bind(win);
  Object.assign(globalThis, {
    window: globalThis,
    self: globalThis,
    document: win.document,
    innerWidth: 1280,
    innerHeight: 720,
    devicePixelRatio: 1,
    addEventListener: bind('addEventListener'),
    removeEventListener: bind('removeEventListener'),
    dispatchEvent: bind('dispatchEvent'),
    matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }),
  });
  const box = (o = {}) => {
    const m = new Map(Object.entries(o));
    return {
      getItem: (k) => m.get(k) ?? null,
      setItem: (k, v) => m.set(k, String(v)),
      removeItem: (k) => m.delete(k),
      get length() {
        return m.size;
      },
      all: () => Object.fromEntries(m),
    };
  };
  const put = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  put('location', win.location);
  put('navigator', { userAgent: 'node', maxTouchPoints: 0, vibrate: noop, hardwareConcurrency: 4, language: 'en' });
  // sound: silent, but it refuses broken numbers as a browser does
  const check =
    (k) =>
    (...a) => {
      for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) throw new TypeError(`sound: ${k} got ${v}`);
    };
  const param = () =>
    new Proxy(
      { value: 0 },
      {
        get: (t, k) => (k in t ? t[k] : typeof k === 'string' && /(Time|Ramp|Values)/.test(k) ? check(k) : undefined),
        set: (t, k, v) => (check(k)(v), (t[k] = v), true),
      },
    );
  const node = () => {
    const o = {};
    return new Proxy(o, {
      get: (t, k) =>
        k in t
          ? t[k]
          : k === 'connect'
            ? (q) => q
            : /^(start|stop)$/.test(k)
              ? check(k)
              : /^(disconnect|addEventListener|removeEventListener|setPeriodicWave)$/.test(k)
                ? noop
                : typeof k === 'string' && k !== 'then'
                  ? (t[k] = param())
                  : undefined,
    });
  };
  put(
    'Path2D',
    class {
      addPath() {}
      moveTo() {}
      lineTo() {}
      arc() {}
      closePath() {}
      rect() {}
      ellipse() {}
      quadraticCurveTo() {}
      bezierCurveTo() {}
      roundRect() {}
    },
  );
  put(
    'AudioContext',
    class {
      state = 'running';
      sampleRate = 8000;
      destination = node();
      listener = node();
      get currentTime() {
        return performance.now() / 1000;
      }
      resume() {
        return Promise.resolve();
      }
      suspend() {
        return Promise.resolve();
      }
      close() {
        return Promise.resolve();
      }
      createBuffer(c, n, sampleRate) {
        const d = new Float32Array(Math.max(1, n | 0));
        return {
          length: d.length,
          sampleRate,
          duration: d.length / sampleRate,
          numberOfChannels: c,
          getChannelData: () => d,
          copyToChannel: noop,
        };
      }
      decodeAudioData() {
        return Promise.resolve(this.createBuffer(1, 8));
      }
    },
  );
  for (const k of [
    'Oscillator',
    'Gain',
    'BufferSource',
    'BiquadFilter',
    'DynamicsCompressor',
    'StereoPanner',
    'Delay',
    'WaveShaper',
    'Convolver',
    'Analyser',
    'Panner',
    'ChannelMerger',
    'ConstantSource',
    'PeriodicWave',
  ])
    AudioContext.prototype['create' + k] = node;
  put('localStorage', box(store));
  put('sessionStorage', box());
}

const TIMES = {};
export async function boot({ query = '?tier=medium', store, dice = 1, wait = true } = {}) {
  page(query, store);
  const gl = deep({ getParameter: () => 4096, getExtension: () => null, fenceSync: () => null, flush: noop });
  globalThis.__fake = {
    Renderer: function (o) {
      return deep({
        domElement: o.canvas,
        shadowMap: {},
        debug: {},
        info: { render: { calls: 0, triangles: 0 }, memory: {}, programs: [], reset: noop },
        properties: { get: () => ({}) },
        capabilities: { getMaxAnisotropy: () => 1, maxTextureSize: 4096, isWebGL2: true },
        extensions: { has: () => false, get: () => null },
        getContext: () => gl,
        getPixelRatio: () => 1,
        setAnimationLoop: noop,
        compile: () => new Set(),
        getSize: (v) => v.set?.(1280, 720) ?? v,
        getDrawingBufferSize: (v) => v.set?.(1280, 720) ?? v,
        getRenderTarget: () => null,
        toneMappingExposure: 1,
      });
    },
    PMREM: class {
      fromScene() {
        return { texture: null, dispose: noop };
      }
      compileEquirectangularShader() {}
      compileCubemapShader() {}
      dispose() {}
    },
  };
  const errors = (globalThis.__errors = []);
  const say = console.error;
  console.error = (...a) => {
    const t = a.map((x) => String(x?.stack ?? x)).join(' ');
    if (errors.length < 50) errors.push(t);
  };
  process.on('unhandledRejection', (e) => errors.push('unhandled: ' + (e?.stack ?? e)));
  process.on('exit', () => (console.error = say));
  seed(dice);
  // every handled thing (hands) goes into a Set when it is ready: that is the one place to see them all
  const handles = (globalThis.__handles = []),
    add = Set.prototype.add;
  Set.prototype.add = function (h) {
    if (h && typeof h === 'object' && h.type && h.o && h.mw && !h.__seen) {
      h.__seen = true;
      handles.push(h);
    }
    return add.call(this, h);
  };
  clock.install();
  const t0 = clock.realNow();
  await clock.until(import('file://' + GAME + '/main.js'));
  const G = globalThis.__leme;
  TIMES.first = clock.realNow() - t0;
  if (wait) await clock.until(G.rest);
  TIMES.all = clock.realNow() - t0;
  return Object.assign(G, { errors, times: TIMES });
}
