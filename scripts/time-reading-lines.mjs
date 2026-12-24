#!/usr/bin/env node
/**
 * Finds where each line of a reading passage or a poem starts and ends in its recording.
 *
 * `generate-audio.mjs` joins the lines of a passage with a fixed silence, so the silences of the
 * finished clip are the line breaks. A clip whose silences do not match its lines gets no timings:
 * the app then estimates by length instead of highlighting the wrong line.
 *
 * Usage: node scripts/time-reading-lines.mjs   (updates `timings` in the audio manifest; no network)
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const audioDir = resolve(root, 'apps/web/public/audio');
/** Clips the apps follow line by line with the voice. */
export const READ_BY_LINE = new Set(['readings', 'poems']);
const round = (value) => Math.round(value * 1000) / 1000;

export function lineTimings(mp3Path, lineCount, duration) {
  if (!existsSync(mp3Path)) return null;
  const script = '"$0" -hide_banner -i "$1" -af silencedetect=noise=-50dB:d=0.12 -f null - 2>&1';
  const log = execFileSync('sh', ['-c', script, process.env.FFMPEG_BIN || 'ffmpeg', mp3Path], { encoding: 'utf8' });
  const starts = [...log.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  const gaps = starts
    .map((start, i) => ({ start, end: ends[i] ?? duration }))
    .filter((gap) => gap.start > 0.1 && gap.end < duration - 0.1);
  if (gaps.length !== lineCount - 1) return null;
  return Array.from({ length: lineCount }, (_, i) => ({
    kind: 'line',
    number: i + 1,
    start: round(i === 0 ? 0 : gaps[i - 1].end),
    end: round(i === lineCount - 1 ? duration : gaps[i].start),
  }));
}

/** Adds the line timings of every passage to `regions`, and returns the clips that did not match. */
export function addLineTimings(regions, passages) {
  const unmatched = [];
  for (const [region, data] of Object.entries(regions)) {
    for (const { key, segments } of passages) {
      const timings = lineTimings(resolve(audioDir, region, `${key}.mp3`), segments.length, data.durations[key]);
      if (timings) data.timings[key] = timings;
      else {
        delete data.timings[key];
        unmatched.push(`${region}/${key}`);
      }
    }
  }
  return unmatched;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const manifestPath = resolve(audioDir, 'manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const catalog = JSON.parse(readFileSync(resolve(audioDir, 'catalog.json'), 'utf8'));
  const passages = catalog.items.filter((item) => READ_BY_LINE.has(item.category));
  const unmatched = addLineTimings(manifest.regions, passages);
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`Timed ${passages.length * 2 - unmatched.length} of ${passages.length * 2} readings. Not matched: ${unmatched.join(', ') || 'none'}`);
}
