import { build } from 'esbuild';

await build({
  entryPoints: ['server/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  outfile: 'dist/server/index.js',
  packages: 'external',
  sourcemap: false,
  minify: false,
});

console.log('Built server bundle -> dist/server/index.js');
