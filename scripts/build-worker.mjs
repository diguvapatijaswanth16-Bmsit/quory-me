import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';

await mkdir('dist/worker', { recursive: true });

await build({
  entryPoints: ['worker/index.ts'],
  outfile: 'dist/worker/index.js',
  bundle: true,
  format: 'esm',
  target: 'es2022',
  platform: 'neutral',
  mainFields: ['module', 'main'],
  conditions: ['worker', 'browser'],
  external: ['cloudflare:workers'],
  loader: { '.sql': 'text' },
  minify: false,
  sourcemap: false,
  logLevel: 'info',
});

const manifest = {
  entrypoint: 'index.js',
  compatibilityDate: '2026-03-01',
  compatibilityFlags: ['nodejs_compat'],
  modules: [{ name: 'index.js', type: 'esm', path: 'worker/index.js' }],
  assetsDirectory: 'client',
  spa: true,
};
await writeFile('dist/manifest.json', JSON.stringify(manifest, null, 2));
console.log('Wrote dist/worker/index.js and dist/manifest.json');
