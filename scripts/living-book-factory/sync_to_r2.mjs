#!/usr/bin/env node
/**
 * Vần Vui — Cloudflare R2 Free (10 GB / Zero Egress) Static Media Sync CLI
 * Scans `apps/web/public/3d` & `apps/web/public/audio` and uploads with
 * `Cache-Control: public, max-age=31536000, immutable` via Wrangler R2.
 *
 * Usage:
 *   node scripts/living-book-factory/sync_to_r2.mjs --dry-run
 *   node scripts/living-book-factory/sync_to_r2.mjs --bucket vanvui-media --apply
 */

import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PUBLIC_DIR = join(ROOT, 'apps/web/public');
const MEDIA_FOLDERS = ['3d', 'audio', 'illustrations'];

const MIME = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.glb': 'model/gltf-binary',
  '.mp3': 'audio/mpeg',
  '.json': 'application/json',
};

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (st.isFile() && !name.startsWith('.')) out.push({ full, size: st.size });
  }
  return out;
}

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const bucketIdx = args.indexOf('--bucket');
const bucket = bucketIdx >= 0 ? args[bucketIdx + 1] : 'vanvui-media';

const files = [];
const byFolder = {};
for (const folder of MEDIA_FOLDERS) {
  const dir = join(PUBLIC_DIR, folder);
  try {
    const found = walk(dir);
    byFolder[folder] = {
      count: found.length,
      mb: +(found.reduce((s, f) => s + f.size, 0) / (1024 * 1024)).toFixed(2),
    };
    files.push(...found);
  } catch {
    byFolder[folder] = { count: 0, mb: 0 };
  }
}

const totalBytes = files.reduce((s, f) => s + f.size, 0);
const totalMb = +(totalBytes / (1024 * 1024)).toFixed(2);
const maxFileMb = +(Math.max(0, ...files.map((f) => f.size)) / (1024 * 1024)).toFixed(2);
const r2FreePct = +((totalBytes / (10 * 1024 * 1024 * 1024)) * 100).toFixed(3);

console.log(
  JSON.stringify(
    {
      mode: apply ? 'apply' : 'dry-run',
      bucket,
      totalFiles: files.length,
      totalMb,
      maxFileMb,
      cloudflarePages25MiBSafe: maxFileMb < 25 && files.length < 20000,
      cloudflareR2Free10GBUsagePct: r2FreePct,
      byFolder,
    },
    null,
    2
  )
);

if (!apply) {
  console.log('\nDry-run complete. Re-run with `--bucket <name> --apply` to upload to Cloudflare R2 Free.');
  process.exit(0);
}

for (const f of files) {
  const key = relative(PUBLIC_DIR, f.full).replace(/\\/g, '/');
  const contentType = MIME[extname(f.full).toLowerCase()] ?? 'application/octet-stream';
  execFileSync(
    'npx',
    [
      'wrangler',
      'r2',
      'object',
      'put',
      `${bucket}/${key}`,
      '--file',
      f.full,
      '--content-type',
      contentType,
      '--cache-control',
      'public, max-age=31536000, immutable',
    ],
    { stdio: 'inherit', cwd: ROOT }
  );
}
console.log(`\nUploaded ${files.length} immutable assets (${totalMb} MB) to R2 bucket "${bucket}".`);
