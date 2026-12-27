import { build } from 'esbuild';
import { cp, mkdir, rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
await cp('ui/index.html', 'dist/index.html');
await build({
  entryPoints: { app: 'ui/src/main.js', style: 'ui/style.css' },
  outdir: 'dist',
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'chrome120',
  loader: { '.woff2': 'file' },
  logLevel: 'info',
});
