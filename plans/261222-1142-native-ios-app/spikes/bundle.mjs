import { createRequire } from 'node:module';
import path from 'node:path';
const [entry, outfile, webPkg] = process.argv.slice(2);
const req = createRequire(path.resolve(webPkg));
const esbuild = createRequire(req.resolve('vite'))('esbuild');
const r = await esbuild.build({ entryPoints: [entry], bundle: true, format: 'iife', globalName: 'VanVuiEngine', target: 'es2020', outfile, legalComments: 'none' });
console.log('esbuild', esbuild.version, 'warnings', r.warnings.length);
