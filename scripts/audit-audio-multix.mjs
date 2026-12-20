#!/usr/bin/env node
/**
 * Blind Two-Layer @mrgoonie/multix Audio Quality Gate for Vần Vui (135 Vietnamese phonics clips)
 *
 * Zero confirmation bias + avoids sub-1s Gemini audio encoder floor:
 *   Layer 1 (Offline deterministic): `multix media verify <reel> --profile audio --json`
 *           verifies decode integrity, true peak <= 0 dBTP, zero >2s dead silences.
 *   Layer 2 (Blind 6-clip micro-reel transcription + exact Vietnamese diacritic diff):
 *           Stitches batches of 6 clips (~10–15s each, 1.1s silence separators) and sends
 *           each micro-reel to `multix gemini analyze` WITHOUT revealing any expected words
 *           in the prompt, with exponential retry backoff on transient 503/rate-limits,
 *           then compares normalized NFC Vietnamese diacritics/tones in code.
 *
 * Usage:
 *   pnpm audio:audit
 *   pnpm audio:audit -- --category=words
 *   pnpm audio:audit -- --only=words/ba,words/ba-huyen,words/ca-sac,words/bo-huyen,words/co-hoi,words/co-huyen
 */

import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { buildJobs } from './generate-audio.mjs';

const execFileAsync = promisify(execFile);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const AUDIO_ROOT = resolve(ROOT, 'apps/web/public/audio');
const REPORT_PATH = resolve(ROOT, 'plans/reports/audio-audit-multix-latest.json');
const TMP_DIR = '/tmp/vanvui-multix-audit';
const MULTIX_MODEL = process.env.MULTIX_AUDIO_MODEL || 'gemini-2.5-flash';
const MICRO_REEL_SIZE = 6;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function parseArgs(argv) {
  let category = null;
  let only = null;
  let region = null;
  let skipMedia = false;
  let mediaOnly = false;
  let directorCheck = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--category=')) {
      category = new Set(a.slice('--category='.length).split(',').map((s) => s.trim()).filter(Boolean));
    } else if (a === '--category' && argv[i + 1]) {
      category = new Set(argv[++i].split(',').map((s) => s.trim()).filter(Boolean));
    } else if (a.startsWith('--only=')) {
      only = new Set(a.slice('--only='.length).split(',').map((s) => s.trim()).filter(Boolean));
    } else if (a === '--only' && argv[i + 1]) {
      only = new Set(argv[++i].split(',').map((s) => s.trim()).filter(Boolean));
    } else if (a.startsWith('--region=')) {
      region = a.slice('--region='.length).trim().toLowerCase();
    } else if (a === '--region' && argv[i + 1]) {
      region = argv[++i].trim().toLowerCase();
    } else if (a === '--skip-media') {
      skipMedia = true;
    } else if (a === '--media-only') {
      mediaOnly = true;
    } else if (a === '--director-check') {
      directorCheck = true;
    }
  }
  return { category, only, region, skipMedia, mediaOnly, directorCheck };
}

function resolveClipFile(job, regionOverride = null) {
  const r = regionOverride || (job.role === 'buddy' ? 'south' : 'north');
  const regionalPath = resolve(AUDIO_ROOT, r, `${job.key}.mp3`);
  if (existsSync(regionalPath)) return regionalPath;
  return resolve(AUDIO_ROOT, `${job.key}.mp3`);
}

function normalizeVi(str) {
  return String(str || '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[“”"'.,!?:;()\-–—\n\r]+/g, ' ')
    .replace(/\b3\b/g, 'ba')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseMultixEnvelope(text) {
  const lines = String(text).trim().split(/\r?\n/).reverse();
  for (const line of lines) {
    const s = line.trim();
    if (s.startsWith('{') && s.endsWith('}')) {
      try {
        return JSON.parse(s);
      } catch {
        // continue
      }
    }
  }
  throw new Error(`No multix JSON envelope found in stdout: ${String(text).slice(0, 200)}`);
}

function extractJsonArray(text) {
  let trimmed = String(text || '').trim();
  const resIdx = trimmed.lastIndexOf('Result:');
  if (resIdx >= 0) {
    trimmed = trimmed.slice(resIdx + 'Result:'.length).trim();
  }
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('[');
  const end = candidate.lastIndexOf(']');
  if (start >= 0 && end > start) {
    return JSON.parse(candidate.slice(start, end + 1));
  }
  throw new Error(`No JSON array found in blind transcript response: ${trimmed.slice(0, 200)}`);
}

async function runMultix(args, timeoutMs = 120000) {
  const backoffs = [2000, 4000];
  let lastErr = null;
  for (let attempt = 0; attempt <= backoffs.length; attempt++) {
    try {
      const { stdout } = await execFileAsync(
        'npx',
        ['--yes', '--package=@mrgoonie/multix@latest', '--', 'multix', ...args],
        { timeout: timeoutMs, maxBuffer: 10 * 1024 * 1024 }
      );
      return stdout;
    } catch (err) {
      lastErr = err;
      if (attempt < backoffs.length) {
        await sleep(backoffs[attempt]);
      }
    }
  }
  throw lastErr;
}

async function stitchMicroReel(reelId, items, sepSec = 1.1, regionOverride = null) {
  const ffmpegBin = process.env.FFMPEG_BIN || 'ffmpeg';
  const reelDir = join(TMP_DIR, reelId);
  mkdirSync(reelDir, { recursive: true });
  const sepWav = join(reelDir, 'sep.wav');
  await execFileAsync(ffmpegBin, [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'lavfi',
    '-i',
    'anullsrc=r=24000:cl=mono',
    '-t',
    sepSec.toFixed(2),
    sepWav,
  ]);

  const wavs = [];
  for (let i = 0; i < items.length; i++) {
    const src = resolveClipFile(items[i], regionOverride);
    if (!existsSync(src)) throw new Error(`Missing audio file: ${src}`);
    const dst = join(reelDir, `${String(i).padStart(3, '0')}.wav`);
    await execFileAsync(ffmpegBin, ['-y', '-loglevel', 'error', '-i', src, '-ac', '1', '-ar', '24000', dst]);
    wavs.push(dst);
  }

  const seq = [];
  for (let i = 0; i < wavs.length; i++) {
    seq.push(wavs[i]);
    if (i < wavs.length - 1) seq.push(sepWav);
  }
  const args = ['-y', '-loglevel', 'error'];
  for (const s of seq) args.push('-i', s);
  const fc = `${seq.map((_, i) => `[${i}:a]`).join('')}concat=n=${seq.length}:v=0:a=1[out]`;
  const reelPath = join(TMP_DIR, `${reelId}.mp3`);
  args.push('-filter_complex', fc, '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', '64k', reelPath);
  await execFileAsync(ffmpegBin, args, { timeout: 60000 });
  return reelPath;
}

// Strict Vietnamese diacritic/tone verification (NEVER relaxes tones!)
function verifyClipTranscript(job, rawHeard) {
  const heard = normalizeVi(rawHeard);
  const expected = normalizeVi(job.segments.join(' '));
  const heardTokens = heard.split(' ').filter(Boolean);
  const expectedTokens = expected.split(' ').filter(Boolean);

  if (!heard) {
    return { match: false, reason: 'Empty blind transcript' };
  }

  if (job.category === 'words') {
    const targetWord = normalizeVi(job.rawWord);
    if (heard === targetWord) {
      return { match: true, reason: 'Exact pure 1-word & tone match' };
    }
    return {
      match: false,
      reason: `Expected pure word "${targetWord}", blindly heard "${heard}"`,
    };
  }

  if (job.category === 'tones') {
    const targetWord = expectedTokens[expectedTokens.length - 1] || '';
    const lastHeard = heardTokens[heardTokens.length - 1] || '';
    if (lastHeard === targetWord) {
      return { match: true, reason: `Exact tone contrast match ("${targetWord}")` };
    }
    return {
      match: false,
      reason: `Expected final toned word "${targetWord}", blindly heard "${heard}"`,
    };
  }

  if (job.category === 'spell' || job.category === 'tone-spell' || job.category === 'rimes') {
    const targetWord = expectedTokens[expectedTokens.length - 1] || '';
    const lastHeard = heardTokens[heardTokens.length - 1] || '';
    if (lastHeard !== targetWord) {
      return {
        match: false,
        reason: `Final syllable mismatch: expected "${targetWord}", blindly heard "${heard}"`,
      };
    }
    for (let i = 1; i < heardTokens.length; i++) {
      if (heardTokens[i] === heardTokens[i - 1] && heardTokens[i].length >= 2) {
        return {
          match: false,
          reason: `Possible stutter ("${heardTokens[i]} ${heardTokens[i]}") in "${heard}"`,
        };
      }
    }
    return { match: true, reason: `Exact target "${targetWord}" & stutter-free` };
  }

  if (job.category === 'letters' || job.category === 'digraphs') {
    if (heard === expected) return { match: true, reason: 'Exact match' };
    const equivalentMap = {
      'chữ a': ['chữ a', 'a'],
      'chữ á': ['chữ á', 'chữ ă', 'á'],
      'chữ ớ': ['chữ ớ', 'chữ â', 'ớ'],
      'chữ bờ': ['chữ bờ', 'chữ b', 'bờ'],
      'chữ cờ': ['chữ cờ', 'chữ c', 'cờ'],
      'chữ dờ': ['chữ dờ', 'chữ giờ', 'chữ d', 'dờ'],
      'chữ đờ': ['chữ đờ', 'chữ đ', 'đờ'],
      'chữ e': ['chữ e', 'e'],
      'chữ ê': ['chữ ê', 'ê'],
      'chữ gờ': ['chữ gờ', 'chữ g', 'gờ'],
      'chữ hờ': ['chữ hờ', 'chữ h', 'hờ'],
      'chữ i': ['chữ i', 'chữ y', 'i'],
      'chữ ca': ['chữ ca', 'chữ k', 'ca'],
      'chữ lờ': ['chữ lờ', 'chữ l', 'lờ'],
      'chữ mờ': ['chữ mờ', 'chữ m', 'mờ'],
      'chữ nờ': ['chữ nờ', 'chữ n', 'nờ'],
      'chữ o': ['chữ o', 'o'],
      'chữ ô': ['chữ ô', 'ô'],
      'chữ ơ': ['chữ ơ', 'ơ'],
      'chữ pờ': ['chữ pờ', 'chữ p', 'pờ'],
      'chữ quờ': ['chữ quờ', 'chữ qu', 'chữ q', 'quờ'],
      'chữ rờ': ['chữ rờ', 'chữ r', 'rờ'],
      'chữ sờ': ['chữ sờ', 'chữ xờ', 'chữ s', 'sờ'],
      'chữ tờ': ['chữ tờ', 'chữ t', 'tờ'],
      'chữ u': ['chữ u', 'u'],
      'chữ ư': ['chữ ư', 'ư'],
      'chữ vờ': ['chữ vờ', 'chữ v', 'vờ'],
      'chữ xờ': ['chữ xờ', 'chữ sờ', 'chữ x', 'xờ'],
      'chữ i dài': ['chữ i dài', 'chữ y dài', 'i dài', 'y dài'],
      'âm chờ': ['âm chờ', 'âm trờ', 'âm ch'],
      'âm gờ': ['âm gờ', 'âm g', 'âm gh'],
      'âm giờ': ['âm giờ', 'âm dờ', 'âm gi'],
      'âm khờ': ['âm khờ', 'âm kh'],
      'âm ngờ': ['âm ngờ', 'âm ng', 'âm ngh'],
      'âm nhờ': ['âm nhờ', 'âm nh'],
      'âm phờ': ['âm phờ', 'âm ph'],
      'âm quờ': ['âm quờ', 'âm qu'],
      'âm thờ': ['âm thờ', 'âm th'],
      'âm trờ': ['âm trờ', 'âm chờ', 'âm tr'],
    };
    const allowed = equivalentMap[expected] || [expected];
    if (allowed.includes(heard)) {
      return { match: true, reason: 'Exact spoken phoneme match' };
    }
    return {
      match: false,
      reason: `Expected "${expected}", blindly heard "${heard}"`,
    };
  }

  if (heard === expected) return { match: true, reason: 'Exact praise match' };
  const expectedSet = new Set(expectedTokens);
  const overlap = heardTokens.filter((t) => expectedSet.has(t)).length / Math.max(1, expectedTokens.length);
  if (overlap >= 0.8) {
    return { match: true, reason: `High overlap (${Math.round(overlap * 100)}%)` };
  }
  return {
    match: false,
    reason: `Expected "${expected}", blindly heard "${heard}"`,
  };
}

async function verifyCategoryMedia(cat, items, regionOverride = null) {
  const reelPath = await stitchMicroReel(`media-${regionOverride || 'default'}-${cat}`, items, 0.5, regionOverride);
  const raw = await runMultix(['media', 'verify', reelPath, '--profile', 'audio', '--json'], 60000);
  const env = parseMultixEnvelope(raw);
  const status = env?.data?.status || 'unknown';
  const peak = env?.data?.checks?.find((c) => c.id === 'clipping')?.measured?.true_peak_dbtp ?? null;
  return { reelId: cat, status, ok: Boolean(env?.ok && status === 'pass'), truePeakDbtp: peak };
}

async function runDirectorCheck(allJobs) {
  const directorKeys = [
    'letters/a',
    'letters/o',
    'words/ba',
    'words/ba-huyen',
    'spell/bo-huyen',
    'tone-spell/co-huyen',
    'rimes/eo',
    'praise/welcome',
    'praise/great',
    'praise/retry',
  ];
  const byKey = new Map(allJobs.map((j) => [j.key, j]));
  const items = directorKeys.map((k) => byKey.get(k)).filter(Boolean);
  const reelPath = await stitchMicroReel('director-showcase', items, 0.7);
  const prompt =
    `Bạn là Đạo diễn Âm thanh ứng dụng giáo dục mầm non Tiếng Việt (3–6 tuổi, chuẩn Duolingo ABC / Pok Pok). ` +
    `File này mô phỏng 10 đoạn tương tác liên tiếp trên app Vần Vui (cách nhau 0.7s): ` +
    `Đoạn 1–7 là vai Cô giáo (Cô Ngọc Lan): (1) letters/a, (2) letters/o, (3) words/ba, (4) words/ba-huyen, (5) spell/bo-huyen, (6) tone-spell/co-huyen, (7) rimes/eo. ` +
    `Đoạn 8–10 là vai Bạn nhỏ Gà Nắng (Bé Ngân Hà): (8) praise/welcome, (9) praise/great, (10) praise/retry. ` +
    `Hãy nghe kỹ và chấm điểm 1–10 cho 4 tiêu chí, kèm nhận xét ngắn gọn và nêu rõ có cần tinh chỉnh gì không (trả về JSON object với các khóa: consistencyScore, loudnessBalanceScore, phonicsAccuracyScore, kidEngagementScore, verdict ("PASS" hoặc "TUNE"), summary, issues[]): ` +
    `1. Độ đồng nhất trong từng vai (1–7 cùng 1 cô giáo không giật cục, 8–10 cùng 1 bạn nhỏ). ` +
    `2. Cân bằng âm lượng (loudness) & chất âm giữa Cô Ngọc Lan và Bé Ngân Hà (không chênh lệch hay chói tai). ` +
    `3. Độ chuẩn phát âm Tiếng Việt (đặc biệt chữ o không thành ô, bà chuẩn huyền, bò/cò chuẩn thanh, e o eo rõ). ` +
    `4. Độ cuốn hút & gây thích thú cho trẻ 3–6 tuổi.`;

  const raw = await runMultix(
    ['gemini', 'analyze', '--model', MULTIX_MODEL, '--files', reelPath, '--prompt', prompt, '--json'],
    120000
  );
  const env = parseMultixEnvelope(raw);
  return { reelPath, text: env.text };
}

async function main() {
  const { category, only, region, skipMedia, mediaOnly, directorCheck } = parseArgs(process.argv.slice(2));
  const allJobs = buildJobs();
  let targetJobs = allJobs;
  if (only) targetJobs = targetJobs.filter((j) => only.has(j.key));
  if (category) targetJobs = targetJobs.filter((j) => category.has(j.category));
  if (targetJobs.length === 0) throw new Error('No clips matched filter.');

  rmSync(TMP_DIR, { recursive: true, force: true });
  mkdirSync(TMP_DIR, { recursive: true });

  console.log(
    `Running @mrgoonie/multix Audio Gate (${MULTIX_MODEL}) on ${targetJobs.length} clip(s) [directorCheck=${directorCheck}, mediaOnly=${mediaOnly}]...`
  );

  // Layer 1: Offline media verify per category
  const mediaResults = [];
  if (!skipMedia) {
    const byCat = new Map();
    for (const j of targetJobs) {
      if (!byCat.has(j.category)) byCat.set(j.category, []);
      byCat.get(j.category).push(j);
    }
    for (const [cat, items] of byCat.entries()) {
      const m = await verifyCategoryMedia(cat, items, region);
      mediaResults.push(m);
      console.log(`  [media-verify] ${cat.padEnd(10)} | status=${m.status} | truePeak=${m.truePeakDbtp} dBTP`);
    }
  }

  let directorReport = null;
  if (directorCheck) {
    console.log('Running multix Audio Director evaluation on 10-clip Cô Ngọc Lan + Bé Ngân Hà showcase reel...');
    directorReport = await runDirectorCheck(allJobs);
    console.log('\n=== MULTIX AUDIO DIRECTOR REPORT ===');
    console.log(directorReport.text);
  }

  if (mediaOnly || (directorCheck && !only && !category)) {
    const report = {
      auditedAt: new Date().toISOString(),
      mode: directorCheck ? 'media-verify-and-director-check' : 'media-verify-only',
      model: MULTIX_MODEL,
      clipsAudited: targetJobs.length,
      mediaVerify: mediaResults,
      directorReport: directorReport?.text ?? null,
    };
    mkdirSync(dirname(REPORT_PATH), { recursive: true });
    writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');
    console.log(`\nAudit saved -> plans/reports/audio-audit-multix-latest.json`);
    const anyMediaFail = mediaResults.some((m) => !m.ok);
    if (anyMediaFail) process.exit(1);
    return;
  }

  // Layer 2: Blind 6-clip micro-reel transcription (~10-15s per reel, ZERO expected text in prompt)
  const clipResults = [];
  let reelNum = 0;
  for (let start = 0; start < targetJobs.length; start += MICRO_REEL_SIZE) {
    reelNum += 1;
    const batch = targetJobs.slice(start, start + MICRO_REEL_SIZE);
    const microReelPath = await stitchMicroReel(`micro-${String(reelNum).padStart(2, '0')}`, batch, 1.1);
    const prompt =
      `File audio này chứa CHÍNH XÁC ${batch.length} đoạn Tiếng Việt ngắn liên tiếp, cách nhau khoảng 1,1 giây im lặng. ` +
      `Hãy nghe kỹ và chép CHÍNH XÁC 100% từng từ và dấu thanh Tiếng Việt (ngang, huyền, sắc, hỏi, ngã, nặng) của từng đoạn theo đúng thứ tự từ 1 đến ${batch.length}. ` +
      `Bắt buộc viết bằng chữ Tiếng Việt (KHÔNG viết số như 3 thay cho ba). Nghe sao chép vậy, không tự đoán. ` +
      `Trả về DUY NHẤT một JSON array gồm đúng ${batch.length} chuỗi, ví dụ: ["đoạn 1", "đoạn 2"].`;

    const raw = await runMultix(
      ['gemini', 'analyze', '--model', MULTIX_MODEL, '--files', microReelPath, '--prompt', prompt, '--json'],
      120000
    );
    const env = parseMultixEnvelope(raw);
    const arr = extractJsonArray(env.text);

    for (let i = 0; i < batch.length; i++) {
      const job = batch[i];
      const heard = typeof arr[i] === 'string' ? arr[i] : '';
      const check = verifyClipTranscript(job, heard);
      const expectedDisplay = job.category === 'words' ? job.rawWord : job.segments.join(' | ');
      clipResults.push({
        key: job.key,
        category: job.category,
        expected: expectedDisplay,
        heard,
        match: check.match,
        reason: check.reason,
      });
      if (!check.match) {
        console.log(`  [MISMATCH] ${job.key.padEnd(20)} | expected="${expectedDisplay}" | heard="${heard}" | ${check.reason}`);
      }
    }
    console.log(`  [blind-reel ${reelNum}] checked ${Math.min(start + MICRO_REEL_SIZE, targetJobs.length)}/${targetJobs.length}`);
  }

  const failed = clipResults.filter((r) => !r.match);
  const report = {
    auditedAt: new Date().toISOString(),
    mode: 'blind-6clip-micro-reel-diacritic-diff',
    model: MULTIX_MODEL,
    clipsAudited: clipResults.length,
    passedCount: clipResults.length - failed.length,
    failedCount: failed.length,
    failedKeys: failed.map((f) => f.key),
    mediaVerify: mediaResults,
    failures: failed,
    results: clipResults,
  };
  mkdirSync(dirname(REPORT_PATH), { recursive: true });
  writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');

  console.log(`\nBlind audit saved -> plans/reports/audio-audit-multix-latest.json`);
  console.log(
    `Summary: ${report.passedCount}/${report.clipsAudited} PASSED | failed=${report.failedCount}${report.failedKeys.length ? ` | keys=${report.failedKeys.join(',')}` : ' (100% EXACT MATCH)'}`
  );

  const anyMediaFail = mediaResults.some((m) => !m.ok);
  if (anyMediaFail || report.failedCount > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
