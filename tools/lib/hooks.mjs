// Swaps the graphics card for a stand-in when the game runs in Node. three.js itself stays real.
// Files are read at once (no threads), so that loading never races the made-up clock.
import { registerHooks } from 'node:module';
registerHooks({
  resolve(spec, context, next) {
    if (context.parentURL?.endsWith('?stand-in')) return { url: new URL(spec, context.parentURL).href, shortCircuit: true };
    const r = next(spec, context);
    return /\/three\.module\.min\.js$/.test(r.url) ? { ...r, url: r.url + '?stand-in' } : r;
  },
  load(url, context, next) {
    if (!url.endsWith('?stand-in')) return next(url, context);
    const real = url.replace('?stand-in', '?real-three');
    // a local export wins over the same name from "export *"
    return {
      format: 'module',
      shortCircuit: true,
      source: `export * from '${real}'; export const WebGLRenderer = globalThis.__fake.Renderer; export const PMREMGenerator = globalThis.__fake.PMREM;`,
    };
  },
});
