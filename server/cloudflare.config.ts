import { bindings, defineConfig, exports } from 'cf/config';
import * as entrypoint from './src/index.js' with { type: 'cf-worker' };

export default defineConfig({
  worker: {
    name: 'leme-together',
    entrypoint,
    compatibilityDate: '2026-12-01',
    exports: { Campus: exports.durableObject({ storage: 'sqlite' }) },
    env: { CAMPUS: bindings.durableObject({ worker: 'leme-together', exportName: 'Campus' }) },
  },
});
