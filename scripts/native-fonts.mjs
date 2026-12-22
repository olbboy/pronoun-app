#!/usr/bin/env node
/**
 * Builds the TrueType fonts the native iOS app bundles, from the same @fontsource packages the web
 * app uses: the Latin, Latin Extended and Vietnamese subsets of each weight are merged into one file.
 * Needs python3 with fonttools and brotli.   node scripts/native-fonts.mjs
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fromWeb = createRequire(path.join(root, 'apps/web/package.json'));
const outDir = path.join(root, 'apps/native-ios/VanVui/Resources/Fonts');
mkdirSync(outDir, { recursive: true });

const fonts = [
  { pkg: '@fontsource/playpen-sans', slug: 'playpen-sans', weights: [500, 600, 700, 800], family: 'PlaypenSans' },
  { pkg: '@fontsource/andika', slug: 'andika', weights: [400, 700], family: 'Andika' },
];
const merge = path.join(root, 'scripts/native-fonts-merge.py');

for (const font of fonts) {
  const filesDir = path.join(path.dirname(fromWeb.resolve(`${font.pkg}/package.json`)), 'files');
  for (const weight of font.weights) {
    const inputs = ['latin', 'latin-ext', 'vietnamese'].map((subset) =>
      path.join(filesDir, `${font.slug}-${subset}-${weight}-normal.woff2`),
    );
    const out = path.join(outDir, `${font.family}-${weight}.ttf`);
    execFileSync('python3', [merge, out, `${font.family}-${weight}`, ...inputs], { stdio: 'inherit' });
  }
}
