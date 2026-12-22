#!/usr/bin/env node
/**
 * Records the sentences of `spoken-lines.mjs` with the two Vbee teacher voices, for the native app.
 *
 *   node --env-file=<file> scripts/generate-spoken-lines.mjs            record what is missing
 *   node --env-file=<file> scripts/generate-spoken-lines.mjs --only=line/ab12…  record those again
 *   node scripts/generate-spoken-lines.mjs --check                      no network: all present, index fresh
 *   node scripts/generate-spoken-lines.mjs --index                      no network: write lines.json and blends.json, drop stale clips
 *
 * The clips live in `apps/native-ios/Lines` and not with the lesson clips: only the native app says
 * these lines, so the web app does not carry them.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NORTH_CANNOT_SAY, REGIONS, VbeeRejectionError, assembleSegmentsToMp3, preparedReading, runPool, synthVbeeSegmentRetry } from './generate-audio.mjs';
import { blendsWithVoice, lineRecordings } from './spoken-lines.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const LINES_ROOT = resolve(ROOT, 'apps/native-ios/Lines');
const SEGMENT_CACHE = resolve(ROOT, 'cache/tts-cache/lines');
const INDEX_PATH = join(LINES_ROOT, 'lines.json');
const BLENDS_PATH = join(LINES_ROOT, 'blends.json');

const PACE = {
  sentence: { speed: 0.9, pauseMs: 0, padMs: 80, keepPauses: true },
  syllable: { speed: 0.85, pauseMs: 0, padMs: 80 },
  spelling: { speed: 0.86, pauseMs: 360, padMs: 80 },
};

export const clipPath = (region, key) => join(LINES_ROOT, region, `${key.replace('line/', '')}.mp3`);
const isRecorded = (path) => existsSync(path) && statSync(path).size > 800;

/**
 * The southern voice stays silent when it gets one of these alone. Asked to say it twice, it speaks;
 * the clearer of the two is kept.
 */
const SAID_TWICE = {
  north: [],
  south: ['trống.', 'chôm.', 'sinh.', 'bông.', 'chưng.', 'gương.', 'ếch.', 'Con ong.'],
};

/** The southern voice rushes some spellings and swallows a tiếng. With commas it says each one. */
function isRushed(path, words) {
  const trim = 'silenceremove=start_periods=1:start_threshold=-40dB,areverse';
  const report = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "$0" -af ${trim},${trim},aresample=24000,volumedetect -f null - 2>&1`, path], { encoding: 'utf8' });
  const samples = Number([...report.matchAll(/n_samples: (\d+)/g)].at(-1)?.[1] ?? 0);
  return samples / 24000 / words < 0.25;
}

async function spellingFile(text, region, speed, credentials, fresh) {
  const part = await segmentFile(text, region, speed, credentials, fresh);
  const words = text.split(' ');
  if (region.id !== 'south' || words.length < 2 || !isRushed(part, words.length)) return part;
  return segmentFile(words.join(', '), region, speed, credentials, fresh);
}

function clearerHalf(path, out) {
  const report = execFileSync('sh', ['-c', 'ffmpeg -hide_banner -i "$0" -af silencedetect=n=-32dB:d=0.15 -f null - 2>&1', path], { encoding: 'utf8' });
  const starts = [...report.matchAll(/silence_start: ([-\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...report.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  // The first pause that is not at the very start is the one between the two.
  const pause = starts.findIndex((at) => at > 0.2);
  if (pause < 0 || starts.length < pause + 2) throw new Error('cannot tell the two apart');
  const first = { from: 0, to: starts[pause] + 0.08 };
  const second = { from: ends[pause] - 0.05, to: starts[pause + 1] + 0.08 };
  const kept = second.to - second.from > 0.3 ? second : first;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path, '-ss', String(kept.from), '-to', String(kept.to), '-c:a', 'libmp3lame', '-b:a', '128k', out]);
  return out;
}

/** Vbee now and then answers with a clip that is almost silent. */
function isSilent(path) {
  const report = execFileSync('sh', ['-c', 'ffmpeg -hide_banner -i "$0" -af volumedetect -f null - 2>&1', path], { encoding: 'utf8' });
  return Number(report.match(/mean_volume: ([-\d.]+)/)?.[1] ?? -99) < -30;
}

/** A segment is asked for once: many tiếng share the same vần. */
const pending = new Map();
function segmentFile(text, region, speed, credentials, fresh) {
  const name = createHash('sha1').update([region.voiceCode, speed, text].join('|')).digest('hex');
  const path = join(SEGMENT_CACHE, `${name}.mp3`);
  if (!fresh && isRecorded(path)) return path;
  if (!pending.has(path)) {
    const draft = `${path}.part.mp3`;
    const job = synthVbeeSegmentRetry(text, { ...credentials, voice: region.voiceCode, speed }, draft)
      .then(() => { renameSync(draft, path); return path; })
      .finally(() => pending.delete(path));
    pending.set(path, job);
  }
  return pending.get(path);
}

/** Records the given lines in both regions. Returns the ones that failed; stops early when Vbee refuses. */
export async function record(recordings, credentials, { concurrency = 8, fresh = false, log = console.log } = {}) {
  mkdirSync(SEGMENT_CACHE, { recursive: true });
  const jobs = recordings.flatMap((line) => Object.values(REGIONS).map((region) => ({ line, region })))
    .filter(({ line, region }) => fresh || !isRecorded(clipPath(region.id, line.key)));
  const failures = [];
  let done = 0;
  let refused = null;
  await runPool(jobs, concurrency, async ({ line, region }) => {
    if (refused) return failures.push({ key: line.key, region: region.id, reason: 'not tried' });
    const pace = PACE[line.kind];
    const out = clipPath(region.id, line.key);
    try {
      const parts = [];
      // One line keeps one voice, so a borrowed step borrows the whole line.
      const voice = line.kind === 'spelling' && line.segments.some((text) => NORTH_CANNOT_SAY.test(text)) ? REGIONS.south : region;
      for (const text of line.segments) {
        if (line.kind === 'spelling') {
          parts.push(await spellingFile(text, voice, pace.speed, credentials, fresh));
          continue;
        }
        const twice = SAID_TWICE[region.id].includes(text);
        const part = await segmentFile(twice ? `${text.slice(0, -1)}, ${text.toLowerCase()}` : text, region, pace.speed, credentials, fresh);
        parts.push(twice ? clearerHalf(part, part.replace('.mp3', '.half.mp3')) : part);
      }
      mkdirSync(dirname(out), { recursive: true });
      await assembleSegmentsToMp3(parts, out, {
        ...pace, gainDb: voice.gainDb, bitrate: '48k',
        keepPauses: pace.keepPauses || line.segments.some((text) => preparedReading(text, voice.voiceCode)),
      });
      if (isSilent(out)) {
        for (const part of [...parts, out]) rmSync(part, { force: true });
        throw new Error('the recording is silent');
      }
    } catch (error) {
      if (error instanceof VbeeRejectionError) refused = error.message;
      failures.push({ key: line.key, region: region.id, reason: String(error.message).slice(0, 160) });
    }
    done += 1;
    if (done % 100 === 0 || done === jobs.length) log(`[lines] ${done}/${jobs.length}, failed ${failures.length}`);
  });
  if (refused) log(`[lines] Vbee refused: ${refused}`);
  return failures;
}

/** Index the app reads: the text it is about to say, and the clip that says it. */
function indexOf(recordings) {
  const entries = recordings.flatMap(({ key, texts }) => texts.map((text) => [text, key.replace('line/', '')]));
  return `${JSON.stringify(Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : 1))), null, 0).replace(/","/g, '",\n"')}\n`;
}

/** The tiếng the blending table may offer, by onset and rime: only those with a recording. */
const blendsOf = (recordings) => `${JSON.stringify(blendsWithVoice(recordings)).replace(/\},"/g, '},\n"')}\n`;

const isStale = (path, content) => !existsSync(path) || readFileSync(path, 'utf8') !== content;

export function missing(recordings) {
  return recordings.flatMap(({ key }) => Object.keys(REGIONS).filter((id) => !isRecorded(clipPath(id, key))).map((id) => `${id}/${key}`));
}

export function writeIndex(recordings) {
  mkdirSync(LINES_ROOT, { recursive: true });
  const known = new Set(recordings.map(({ key }) => `${key.replace('line/', '')}.mp3`));
  for (const id of Object.keys(REGIONS)) {
    const folder = join(LINES_ROOT, id);
    if (!existsSync(folder)) continue;
    for (const file of readdirSync(folder)) if (file.endsWith('.mp3') && !known.has(file)) rmSync(join(folder, file));
  }
  writeFileSync(INDEX_PATH, indexOf(recordings));
  writeFileSync(BLENDS_PATH, blendsOf(recordings));
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.find((arg) => arg.startsWith('--only='))?.slice(7).split(',');
  const all = lineRecordings();
  if (args.includes('--check')) {
    const absent = missing(all);
    const stale = isStale(INDEX_PATH, indexOf(all)) || isStale(BLENDS_PATH, blendsOf(all));
    console.log(`[lines] ${all.length} lines x 2 regions, missing ${absent.length}, index ${stale ? 'STALE' : 'fresh'}`);
    if (absent.length || stale) process.exitCode = 1;
    return;
  }
  if (!args.includes('--index')) {
    const credentials = { appId: process.env.VBEE_APP_ID, token: process.env.VBEE_API_TOKEN };
    if (!credentials.appId || !credentials.token) throw new Error('VBEE_APP_ID and VBEE_API_TOKEN are not set');
    const failures = await record(only ? all.filter((line) => only.includes(line.key)) : all, credentials, { fresh: Boolean(only) });
    if (failures.length) {
      console.error(failures.slice(0, 20));
      process.exitCode = 1;
    }
  }
  writeIndex(all);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
