#!/usr/bin/env node
/**
 * Preschool Pedagogical Multi-Engine Vietnamese Phonics Audio Generator (v5)
 * Built on /deep-research + 135/135 clip ear-by-ear audit:
 *   - Hybrid routing: primary `vieneu` (Trúc Ly 9.3/10, 48kHz local) + automatic deterministic
 *     Vbee (`hn_female_maiphuong_vdts_48k-fhg`) precision routing for `VBEE_PRECISION_KEYS`
 *     (the 18 clips where VieNeu sea-g2p exhibits standalone o->ô, e->ê, or tone/slice drift).
 *   - Pure 1-word carrier slicing for `words/*`: synthesizes `"tiếng <word>."` in one natural
 *     breath to lock exact Vietnamese F0 tone contour, then slices out only the second syllable
 *     (`<word>`) via smoothed RMS energy-valley detection + 80ms lead/tail cushion.
 *   - Modular phrase-by-phrase synthesis + exact ffmpeg silence splicing (320ms tones, 380–420ms
 *     spelling) + gentle preschool atempo + true-peak safe alimiter (< -0.5 dBTP).
 *   - SHA-1 disk cache in `cache/tts-cache/` (gitignored) + `durations` in `manifest.json`.
 *
 * Usage:
 *   pnpm audio:gen -- --force
 *   pnpm audio:gen -- --only=words/ba-huyen,letters/o --force-uncached
 *   pnpm audio:gen -- --verify-only
 */

import { execFile } from 'node:child_process';
import { addLineTimings, READ_BY_LINE } from './time-reading-lines.mjs';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import {
  MORAL_LESSONS,
  POEMS,
  READING_PASSAGES,
  RIME_CATALOG,
  STORY_TALES,
  WORD_BANK,
  buildMoralLessonAudioScript,
  buildStoryTaleAudioScript,
  getTonePlaygroundExtraSyllables,
  poemClips,
  spellSyllable,
  toRimeAudioSlug,
} from '../packages/phonics-engine/src/index.ts';

const execFileAsync = promisify(execFile);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const AUDIO_ROOT = resolve(ROOT, 'apps/web/public/audio');
const CACHE_ROOT = resolve(ROOT, 'cache/tts-cache');
const VBEE_API = 'https://vbee.vn/api/v1/tts';
const PIPELINE_REV = 'v8-biregional-balanced-96k';

const DEFAULT_TEACHER_VOICE = 'hn_female_ngochuyen_full_24k-st';
const DEFAULT_BUDDY_VOICE = 'sg_female_thanhmai_yt_24k-pre';

export const REGIONS = {
  north: {
    id: 'north',
    label: 'Miền Bắc',
    voiceName: 'Cô Ngọc Huyền 2.0',
    voiceCode: 'hn_female_ngochuyen_full_24k-st',
    gainDb: 5.5,
    speedOverrides: { ethics: 0.76, stories: 0.82 },
  },
  south: {
    id: 'south',
    label: 'Miền Nam',
    voiceName: 'Cô Thanh Mai Pro',
    voiceCode: 'sg_female_thanhmai_yt_24k-pre',
    gainDb: 0.0,
    speedOverrides: { ethics: 0.80, stories: 0.86 },
  },
};

/** The northern voice leaves out the rime "ưi" without a tone mark, so the southern one says it. */
export const NORTH_CANNOT_SAY = /(?<!\p{L})\p{L}*ưi(?!\p{L})/iu;

const ROLE_META = {
  teacher: {
    code: DEFAULT_TEACHER_VOICE,
    label: 'Cô Ngọc Huyền 2.0',
    role: 'Giảng bài, đọc chữ & đánh vần chuẩn SGK',
  },
  buddy: {
    code: DEFAULT_BUDDY_VOICE,
    label: 'Cô Thanh Mai Pro',
    role: 'Chào mừng, khen ngợi & cổ vũ bé',
  },
};

/**
 * Legacy precision subset used ONLY if `--engine=vieneu` is explicitly forced offline.
 * Default unified `vbee` mode renders 100% of all 294 clips via the 2-role Vbee cast.
 */
const VBEE_PRECISION_KEYS = new Set([
  'letters/o',
  'tones/hoi',
  'words/ba-huyen',
  'words/ma-ngang',
  'words/quyen-hoi',
  'spell/bo-huyen',
  'spell/co-hoi',
  'spell/do-hoi',
  'spell/tho-hoi',
  'spell/meo-huyen',
  'spell/sao',
  'spell/hoa',
  'spell/be-sac',
  'spell/me-nang',
  'spell/nghe',
  'spell/ke-hoi',
  'spell/qua-huyen',
  'spell/cap-nang',
]);

/** Optional per-word [minRatio, maxRatio] overrides if carrier-syllable slicing is ever enabled for a word */
const SLICE_RATIO_OVERRIDES = {};

/** Escape hatch: words that specifically need "tiếng <word>." carrier slicing instead of native bare "<word>." */
const CARRIER_SLICE_WORD_KEYS = new Set(['words/cua', 'words/chum-huyen']);

// 29 MOET GDPT 2018 letters (Thông tư 17/2009, 28/2016, SGK Kết nối tri thức tr. 12–13)
const LETTERS = [
  ['a', 'chữ a'],
  ['aw', 'chữ á'],
  ['aa', 'chữ ớ'],
  ['b', 'chữ bờ'],
  ['c', 'chữ cờ'],
  ['d', 'chữ dờ'],
  ['dd', 'chữ đờ'],
  ['e', 'chữ e'],
  ['ee', 'chữ ê'],
  ['g', 'chữ gờ'],
  ['h', 'chữ hờ'],
  ['i', 'chữ i'],
  ['k', 'chữ ca'],
  ['l', 'chữ lờ'],
  ['m', 'chữ mờ'],
  ['n', 'chữ nờ'],
  ['o', 'chữ o'],
  ['oo', 'chữ ô'],
  ['ow', 'chữ ơ'],
  ['p', 'chữ pờ'],
  ['q', 'chữ quờ'],
  ['r', 'chữ rờ'],
  ['s', 'chữ sờ'],
  ['t', 'chữ tờ'],
  ['u', 'chữ u'],
  ['uw', 'chữ ư'],
  ['v', 'chữ vờ'],
  ['x', 'chữ xờ'],
  ['y', 'chữ i dài'],
];

const DIGRAPHS = [
  ['ch', 'âm chờ'],
  ['gh', 'âm gờ'],
  ['gi', 'âm giờ'],
  ['kh', 'âm khờ'],
  ['ng', 'âm ngờ'],
  ['ngh', 'âm ngờ'],
  ['nh', 'âm nhờ'],
  ['ph', 'âm phờ'],
  ['qu', 'âm quờ'],
  ['th', 'âm thờ'],
  ['tr', 'âm trờ'],
];

// Contrastive SGK tone pairs (anchors every tone clearly & removes >1s period dead gaps)
const TONES = [
  ['ngang', ['thanh ngang', 'bờ a ba']],
  ['huyen', ['dấu huyền', 'bờ a ba huyền bà']],
  ['sac', ['dấu sắc', 'bờ a ba sắc bá']],
  ['hoi', ['dấu hỏi', 'bờ a ba hỏi bả']],
  ['nga', ['dấu ngã', 'bờ a ba ngã bã']],
  ['nang', ['dấu nặng', 'bờ a ba nặng bạ']],
];

// Single source of truth derived directly from @vanvui/phonics-engine WORD_BANK (54 words)
const CORE_WORDS = WORD_BANK.map((item) => [item.slug, item.word, spellSyllable(item.word).ttsText]);

const PRAISE = [
  ['welcome', 'Xin chào bé yêu! Chào mừng bé đến với ngôi làng Vần Vui cùng Gà Nắng nhé!'],
  ['onboard-done', 'A ha! Chúng mình là bạn thân rồi nhé! Cùng khám phá thế giới chữ cái nào!'],
  ['great', 'Oa! Giỏi quá bé ơi!'],
  ['correct', 'Hoan hô! Đúng rồi nè bé ơi!'],
  ['cheer-star', 'Tuyệt cú mèo! Tặng bé một ngôi sao lấp lánh nè!'],
  ['cheer-clap', 'Vỗ tay hoan hô! Bé nghe tinh quá đi thôi!'],
  ['cheer-yay', 'A ha! Bé giỏi quá chừng luôn nè!'],
  ['cheer-super', 'Xuất sắc quá bé yêu ơi! Mình chơi tiếp nha!'],
  ['retry', 'Gần đúng rồi nè! Bé nghe lại cùng Gà Nắng nhé!'],
  ['retry-2', 'Ồ, suýt nữa thì đúng rồi! Mình bấm loa nghe lại một chút nha!'],
  ['retry-3', 'Không sao đâu bé ơi! Mình thử lại lần nữa nào, bé làm được mà!'],
  ['awesome', 'Tuyệt vời lắm! Bé đã hoàn thành bài học rồi! Hoan hô bé!'],
  ['finish-2', 'Oa, bé siêu quá đi! Hôm nay bé học giỏi lắm luôn!'],
  ['finish-3', 'Chúc mừng bé yêu! Gà Nắng tự hào về bé quá đi thôi!'],
];

/** Spoken instructions for children who cannot read yet; keys match `GuideLine` in the native app. */
const GUIDES = [
  ['home', 'Bé muốn chơi ở đâu nào? Chạm vào một nơi trên bản đồ nhé!'],
  ['rest', 'Hôm nay bé học giỏi lắm! Mình cho mắt nghỉ một chút nhé!'],
  ['anchor', 'Bé chạm vào từng bậc để nghe nhé!'],
  ['listen', 'Bé nghe rồi chạm vào ô đúng nhé!'],
  ['blend', 'Bé chọn âm đầu, rồi chọn vần để ghép thành tiếng nhé!'],
  ['tone', 'Bé nghe thật kỹ, rồi chọn dấu thanh nhé!'],
  ['trace', 'Bé đặt ngón tay vào chấm số một, rồi tô theo nét chữ nhé!'],
  ['word', 'Mình cùng nghe từ mới nhé!'],
  ['matrix', 'Bé chạm vào từng ô để nghe nhé!'],
  ['poem', 'Bé chạm vào nút có hình cái loa để nghe cô đọc nhé!'],
  ['letter-garden', 'Bé chạm vào một chữ để nghe và tô nhé!'],
  ['blend-lab', 'Bé chọn âm đầu, chọn vần, rồi chọn dấu thanh nhé!'],
  ['tone-garden', 'Bé chạm vào cầu trượt để nghe dấu thanh nhé!'],
  ['tone-guess', 'Bé nghe rồi đoán dấu thanh nhé!'],
  ['reading', 'Bé chọn một cuốn sách để đọc cùng cô nhé!'],
  ['toys', 'Bé chạm vào đồ chơi để nghe tên nhé!'],
  ['relight', 'Bé kéo ngọn đèn đi tìm đồ vật nhé!'],
  ['stage', 'Bé kéo bức tranh để nhìn quanh, rồi chạm vào chữ để nghe nhé!'],
  ['poem-field', 'Bé chạm vào một cánh diều để nghe thơ nhé!'],
  ['poem-beat', 'Cô đọc một câu, rồi bé gõ trống theo nhịp câu ấy nhé!'],
  ['poem-recall', 'Có tiếng đang trốn trong bài thơ. Bé nghe rồi tìm nhé!'],
];

const PACING_PROFILES = {
  letters: { vieneuAtempo: 0.88, vbeeSpeed: 0.84, pauseMs: 0, padMs: 80 },
  digraphs: { vieneuAtempo: 0.88, vbeeSpeed: 0.84, pauseMs: 0, padMs: 80 },
  tones: { vieneuAtempo: 0.88, vbeeSpeed: 0.85, pauseMs: 360, padMs: 80 },
  words: { vieneuAtempo: 0.88, vbeeSpeed: 0.85, pauseMs: 0, padMs: 80 },
  spell: { vieneuAtempo: 0.88, vbeeSpeed: 0.86, pauseMs: 360, pauseMs3: 400, padMs: 80 },
  'tone-spell': { vieneuAtempo: 0.88, vbeeSpeed: 0.86, pauseMs: 360, padMs: 80 },
  rimes: { vieneuAtempo: 0.88, vbeeSpeed: 0.86, pauseMs: 0, padMs: 80 },
  readings: { vieneuAtempo: 0.90, vbeeSpeed: 0.88, pauseMs: 280, padMs: 100 },
  poems: { vieneuAtempo: 0.90, vbeeSpeed: 0.88, pauseMs: 320, padMs: 100 },
  ethics: { vieneuAtempo: 0.90, vbeeSpeed: 0.88, pauseMs: 280, padMs: 100 },
  stories: { vieneuAtempo: 0.92, vbeeSpeed: 0.90, pauseMs: 260, padMs: 100 },
  praise: { vieneuAtempo: 0.94, vbeeSpeed: 0.96, pauseMs: 0, padMs: 80 },
  guide: { vieneuAtempo: 0.94, vbeeSpeed: 0.92, pauseMs: 0, padMs: 80 },
};

export function buildJobs() {
  const jobs = [];
  for (const [id, text] of LETTERS) {
    const spoken = text.endsWith('.') ? text : `${text}.`;
    jobs.push({
      key: `letters/${id}`,
      category: 'letters',
      role: 'teacher',
      text,
      segments: [spoken],
      ...PACING_PROFILES.letters,
    });
  }
  for (const [id, text] of DIGRAPHS) {
    const spoken = text.endsWith('.') ? text : `${text}.`;
    jobs.push({
      key: `digraphs/${id}`,
      category: 'digraphs',
      role: 'teacher',
      text,
      segments: [spoken],
      ...PACING_PROFILES.digraphs,
    });
  }
  for (const [id, segments] of TONES) {
    jobs.push({
      key: `tones/${id}`,
      category: 'tones',
      role: 'teacher',
      text: segments.join('. ') + '.',
      segments,
      ...PACING_PROFILES.tones,
    });
  }
  for (const [slug, word, spellTts] of CORE_WORDS) {
    const key = `words/${slug}`;
    const needsCarrier = CARRIER_SLICE_WORD_KEYS.has(key);
    const spoken = needsCarrier ? `tiếng ${word}.` : `${word}.`;
    jobs.push({
      key,
      category: 'words',
      role: 'teacher',
      rawWord: word,
      text: word,
      segments: [spoken],
      sliceLastSyllable: needsCarrier,
      sliceRatios: SLICE_RATIO_OVERRIDES[key] || [0.36, 0.64],
      ...PACING_PROFILES.words,
    });
    const phrases = spellTts
      .split('.')
      .map((s) => s.trim())
      .filter(Boolean);
    const pauseMs = phrases.length >= 3 ? PACING_PROFILES.spell.pauseMs3 : PACING_PROFILES.spell.pauseMs;
    jobs.push({
      key: `spell/${slug}`,
      category: 'spell',
      role: 'teacher',
      text: spellTts,
      segments: phrases,
      vieneuAtempo: PACING_PROFILES.spell.vieneuAtempo,
      vbeeSpeed: PACING_PROFILES.spell.vbeeSpeed,
      pauseMs,
      padMs: PACING_PROFILES.spell.padMs,
    });
  }
  for (const extra of getTonePlaygroundExtraSyllables()) {
    const phrases = extra.ttsText
      .split('.')
      .map((s) => s.trim())
      .filter(Boolean);
    jobs.push({
      key: extra.key,
      category: 'tone-spell',
      role: 'teacher',
      rawWord: extra.word,
      text: extra.ttsText,
      segments: phrases,
      ...PACING_PROFILES['tone-spell'],
    });
  }
  for (const r of RIME_CATALOG) {
    if (r.family === 'simple') continue;
    const slug = toRimeAudioSlug(r.rime);
    jobs.push({
      key: `rimes/${slug}`,
      category: 'rimes',
      role: 'teacher',
      rawRime: r.rime,
      text: r.ttsText,
      segments: [r.ttsText],
      ...PACING_PROFILES.rimes,
    });
  }
function chunkLongSegments(lines, maxChars = 220, mergeShort = false) {
  const pieces = [];
  for (const raw of lines) {
    const clean = raw.replace(/^[-–—]\s*/, '').trim();
    if (!clean) continue;
    if (clean.length <= maxChars) {
      pieces.push(clean);
      continue;
    }
    const sentences = clean
      .split(/(?<=[.!?…])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const s of sentences) {
      if (s.length <= maxChars) {
        pieces.push(s);
      } else {
        const clauses = s.split(/(?<=[,;:])\s+/).map((c) => c.trim()).filter(Boolean);
        let buf = '';
        for (const c of clauses) {
          if (buf && buf.length + c.length + 1 > maxChars) {
            pieces.push(buf);
            buf = c;
          } else {
            buf = buf ? `${buf} ${c}` : c;
          }
        }
        if (buf) pieces.push(buf);
      }
    }
  }
  if (!mergeShort) return pieces;
  const merged = [];
  let acc = '';
  for (const p of pieces) {
    const normalized = /[.!?…]$/.test(p) ? p : `${p}.`;
    if (acc && acc.length + normalized.length + 1 > maxChars) {
      merged.push(acc);
      acc = normalized;
    } else {
      acc = acc ? `${acc} ${normalized}` : normalized;
    }
  }
  if (acc) merged.push(acc);
  return merged;
}

  for (const passage of READING_PASSAGES) {
    const segments = chunkLongSegments(passage.lines, 220);
    jobs.push({
      key: passage.audioKey,
      category: 'readings',
      role: 'teacher',
      text: segments.join(' '),
      segments,
      ...PACING_PROFILES.readings,
    });
  }
  for (const poem of POEMS) {
    for (const { key, lines } of poemClips(poem)) {
      jobs.push({ key, category: 'poems', role: 'teacher', text: lines.join(' '), segments: lines, ...PACING_PROFILES.poems });
    }
  }
  for (const lesson of MORAL_LESSONS) {
    const timedSegments = buildMoralLessonAudioScript(lesson);
    const segments = timedSegments.map((s) => s.text);
    jobs.push({
      key: lesson.audioKey,
      category: 'ethics',
      role: 'teacher',
      text: segments.join(' '),
      segments,
      timedSegments,
      ...PACING_PROFILES.ethics,
    });
  }
  for (const story of STORY_TALES) {
    const timedSegments = buildStoryTaleAudioScript(story);
    const segments = timedSegments.map((s) => s.text);
    jobs.push({
      key: story.audioKey,
      category: 'stories',
      role: 'teacher',
      text: segments.join(' '),
      segments,
      timedSegments,
      ...PACING_PROFILES.stories,
    });
  }
  for (const [id, text] of GUIDES) {
    jobs.push({
      key: `guide/${id}`,
      category: 'guide',
      role: 'teacher',
      text,
      segments: [text],
      ...PACING_PROFILES.guide,
    });
  }
  for (const [id, text] of PRAISE) {
    jobs.push({
      key: `praise/${id}`,
      category: 'praise',
      role: 'buddy',
      text,
      segments: [text],
      ...PACING_PROFILES.praise,
    });
  }
  return jobs;
}

function loadDotenv(rootDir) {
  const env = {};
  const envPath = resolve(rootDir, '.env');
  if (existsSync(envPath)) {
    const raw = readFileSync(envPath, 'utf8');
    for (const lineRaw of raw.split(/\r?\n/)) {
      const line = lineRaw.trim();
      if (!line || line.startsWith('#') || !line.includes('=')) continue;
      const eqIdx = line.indexOf('=');
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      env[key] = val;
    }
  }
  for (const [k, v] of Object.entries(process.env)) {
    if (v !== undefined && v !== '') env[k] = v;
  }
  return env;
}

function parseCliArgs(argv) {
  const opts = {
    engine: null,
    engineExplicit: false,
    voice: null,
    speed: null,
    refAudio: null,
    only: null,
    region: 'all',
    seedBump: 0,
    force: false,
    forceUncached: false,
    verifyOnly: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--force') {
      opts.force = true;
    } else if (arg === '--force-uncached') {
      opts.force = true;
      opts.forceUncached = true;
    } else if (arg === '--verify-only') {
      opts.verifyOnly = true;
    } else if (arg.startsWith('--region=')) {
      opts.region = arg.slice('--region='.length).trim().toLowerCase();
    } else if (arg === '--region' && argv[i + 1]) {
      opts.region = argv[++i].trim().toLowerCase();
    } else if (arg.startsWith('--engine=')) {
      opts.engine = arg.slice('--engine='.length).trim().toLowerCase();
      opts.engineExplicit = true;
    } else if (arg === '--engine' && argv[i + 1]) {
      opts.engine = argv[++i].trim().toLowerCase();
      opts.engineExplicit = true;
    } else if (arg.startsWith('--voice=')) {
      opts.voice = arg.slice('--voice='.length).trim();
    } else if (arg === '--voice' && argv[i + 1]) {
      opts.voice = argv[++i].trim();
    } else if (arg.startsWith('--speed=')) {
      opts.speed = Number(arg.slice('--speed='.length));
    } else if (arg === '--speed' && argv[i + 1]) {
      opts.speed = Number(argv[++i]);
    } else if (arg.startsWith('--ref-audio=')) {
      opts.refAudio = arg.slice('--ref-audio='.length).trim();
    } else if (arg === '--ref-audio' && argv[i + 1]) {
      opts.refAudio = argv[++i].trim();
    } else if (arg.startsWith('--only=')) {
      opts.only = new Set(arg.slice('--only='.length).split(',').map((s) => s.trim()).filter(Boolean));
    } else if (arg === '--only' && argv[i + 1]) {
      opts.only = new Set(argv[++i].split(',').map((s) => s.trim()).filter(Boolean));
    } else if (arg.startsWith('--seed-bump=')) {
      opts.seedBump = Number(arg.slice('--seed-bump='.length)) || 0;
    }
  }
  return opts;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function sha1Hex(str) {
  return createHash('sha1').update(str, 'utf8').digest('hex');
}

function cachePathFor(engine, voice, speedFactor, refAudio, job, seedBump = 0) {
  const sliceKey = job.sliceLastSyllable ? `slice:${(job.sliceRatios || [0.36, 0.64]).join('-')}` : 'noslice';
  const pauseSig = job.timedSegments
    ? `timed:${job.timedSegments.map((s) => s.pauseAfterMs).join(',')}`
    : String(job.pauseMs);
  const key = [
    PIPELINE_REV,
    engine,
    job.role || 'teacher',
    voice || '',
    Number(speedFactor).toFixed(3),
    refAudio || '',
    pauseSig,
    String(job.padMs),
    sliceKey,
    String(seedBump),
    job.segments.join(' || '),
  ].join('|');
  return resolve(CACHE_ROOT, `${engine}-${sha1Hex(key)}.mp3`);
}

function masteringEqForRole(role) {
  return role === 'buddy' ? BUDDY_EQ_CHAIN : TEACHER_EQ_CHAIN;
}

const ACTIVE_RMS_GAIN_PY = `
import math, sys, wave, numpy as np
wav_path, target_dbfs_s = sys.argv[1:3]
target_dbfs = float(target_dbfs_s)
with wave.open(wav_path, "rb") as w:
    sr = w.getframerate()
    x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768.0
if len(x) == 0:
    print("0.00")
    sys.exit(0)
win = max(1, int(0.020 * sr))
hop = max(1, int(0.010 * sr))
frames = [np.sqrt(np.mean(x[i:i+win]**2)) for i in range(0, max(1, len(x) - win + 1), hop)]
arr = np.asarray(frames, dtype=np.float64)
peak_rms = float(arr.max()) if arr.size else 0.0
active = arr[arr > max(1e-4, peak_rms * 0.22)]
if active.size == 0:
    print("0.00")
    sys.exit(0)
cur_rms = float(np.sqrt(np.mean(active**2)))
cur_dbfs = 20.0 * math.log10(max(cur_rms, 1e-6))
gain_db = max(-6.0, min(9.0, target_dbfs - cur_dbfs))
print(f"{gain_db:.2f}")
`;

async function computeActiveRmsGainDb(wavPath, targetDbfs = -17.0, pythonBin = 'python3') {
  try {
    const { stdout } = await execFileAsync(pythonBin, ['-c', ACTIVE_RMS_GAIN_PY, wavPath, String(targetDbfs)], {
      timeout: 15000,
    });
    const val = Number(stdout.trim());
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

export async function probeAudio(filePath) {
  const ffprobeBin = process.env.FFPROBE_BIN || 'ffprobe';
  const { stdout } = await execFileAsync(
    ffprobeBin,
    [
      '-v',
      'error',
      '-select_streams',
      'a:0',
      '-show_entries',
      'stream=codec_name,sample_rate,channels:format=duration,size',
      '-of',
      'json',
      filePath,
    ],
    { timeout: 15000 }
  );
  const info = JSON.parse(stdout);
  const stream = info.streams?.[0] || {};
  const format = info.format || {};
  return {
    codec: stream.codec_name || '',
    sampleRate: Number(stream.sample_rate || 0),
    channels: Number(stream.channels || 0),
    duration: Number(format.duration || 0),
    size: Number(format.size || statSync(filePath).size),
  };
}

const VALLEY_SLICE_PY = `
import subprocess, sys, wave, numpy as np
from pathlib import Path

in_audio, out_mp3, atempo_s, pad_ms_s, min_r_s, max_r_s, gain_db_s, ffmpeg_bin = sys.argv[1:9]
atempo = float(atempo_s)
pad_ms = int(pad_ms_s)
min_r = float(min_r_s)
max_r = float(max_r_s)
gain_db = float(gain_db_s)

tmp_wav = Path(out_mp3).with_suffix(".valley16k.wav")
try:
    subprocess.run(
        [ffmpeg_bin, "-y", "-loglevel", "error", "-i", in_audio, "-ac", "1", "-ar", "16000", str(tmp_wav)],
        check=True
    )
    with wave.open(str(tmp_wav), "rb") as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768.0
    win = int(0.012 * sr)
    hop = int(0.002 * sr)
    rms = np.array([np.sqrt(np.mean(x[i:i+win]**2)) for i in range(0, max(1, len(x) - win), hop)])
    t = np.arange(len(rms)) * hop / sr
    rms_s = np.convolve(rms, np.ones(5) / 5.0, mode="same")
    peak = float(rms_s.max()) if len(rms_s) else 0.0
    active = np.where(rms_s > peak * 0.08)[0] if peak > 0 else np.array([], dtype=int)
    if len(active) >= 2:
        t0, t1 = float(t[active[0]]), float(t[active[-1]])
        span = t1 - t0
        mask = (t >= t0 + span * min_r) & (t <= t0 + span * max_r)
        idxs = np.where(mask)[0]
        cut_t = float(t[idxs[int(np.argmin(rms_s[idxs]))]]) if len(idxs) else (t0 + span * 0.45)
    else:
        cut_t = 0.0

    filters = [
        "afade=t=in:st=0:d=0.010",
        "silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.01:stop_periods=-1:stop_threshold=-48dB:stop_silence=0.08",
    ]
    if 0.72 <= atempo <= 1.25 and abs(atempo - 1.0) > 0.005:
        filters.append(f"atempo={atempo:.3f}")
    if abs(gain_db) > 0.05:
        filters.append(f"volume={gain_db:.1f}dB")
    filters.append(f"adelay={pad_ms}|{pad_ms}")
    filters.append(f"apad=pad_dur={pad_ms / 1000.0:.3f}")
    filters.append("alimiter=limit=0.92:attack=5:release=50")

    Path(out_mp3).parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            ffmpeg_bin, "-y", "-loglevel", "error",
            "-ss", f"{max(0.0, cut_t - 0.005):.3f}",
            "-i", in_audio,
            "-af", ",".join(filters),
            "-ac", "1", "-ar", "24000", "-b:a", "96k",
            out_mp3,
        ],
        check=True
    )
finally:
    if tmp_wav.exists():
        tmp_wav.unlink()
`;

async function slicePureSecondSyllable(
  carrierAudioPath,
  outMp3,
  { atempo = 1.0, padMs = 80, sliceRatios = [0.36, 0.64], gainDb = 0.0, pythonBin = 'python3' }
) {
  const ffmpegBin = process.env.FFMPEG_BIN || 'ffmpeg';
  const [minR, maxR] = sliceRatios;
  await execFileAsync(
    pythonBin,
    [
      '-c',
      VALLEY_SLICE_PY,
      carrierAudioPath,
      outMp3,
      String(atempo),
      String(padMs),
      String(minR),
      String(maxR),
      String(gainDb),
      ffmpegBin,
    ],
    { timeout: 30000 }
  );
}

export async function assembleSegmentsToMp3(
  rawSegmentPaths,
  outMp3,
  { atempo = 1.0, pauseMs = 0, padMs = 80, gainDb = 0.0, timedSegments = null, bitrate = '96k', keepPauses = false }
) {
  const ffmpegBin = process.env.FFMPEG_BIN || 'ffmpeg';
  const workDir = join(tmpdir(), `vanvui-asm-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  mkdirSync(workDir, { recursive: true });
  try {
    const cleanWavs = [];
    const segDurations = [];
    for (let i = 0; i < rawSegmentPaths.length; i++) {
      const cleanWav = join(workDir, `seg_${i}.wav`);
      // `keepPauses` trims the two ends only, so a line of several sentences still breathes.
      const trimStart = 'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.03';
      const filters = [
        keepPauses ? `${trimStart},areverse,${trimStart},areverse` : `${trimStart}:stop_periods=-1:stop_threshold=-48dB:stop_silence=0.08`,
      ];
      if (Number.isFinite(atempo) && atempo >= 0.72 && atempo <= 1.25 && Math.abs(atempo - 1.0) > 0.005) {
        filters.push(`atempo=${atempo.toFixed(3)}`);
      }
      if (Number.isFinite(gainDb) && Math.abs(gainDb) > 0.05) {
        filters.push(`volume=${gainDb.toFixed(1)}dB`);
      }
      filters.push('alimiter=limit=0.92:attack=5:release=50');
      await execFileAsync(
        ffmpegBin,
        ['-y', '-loglevel', 'error', '-i', rawSegmentPaths[i], '-af', filters.join(','), '-ac', '1', '-ar', '24000', cleanWav],
        { timeout: 30000 }
      );
      cleanWavs.push(cleanWav);
      if (timedSegments) {
        const info = await probeAudio(cleanWav);
        segDurations.push(info.duration);
      }
    }

    const padWav = join(workDir, 'pad.wav');
    await execFileAsync(
      ffmpegBin,
      ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', (padMs / 1000).toFixed(3), padWav],
      { timeout: 15000 }
    );

    // Create one reusable silence WAV for each distinct pause duration needed
    const pauseCache = new Map();
    const getPauseWav = async (ms) => {
      if (!ms || ms <= 0) return null;
      if (pauseCache.has(ms)) return pauseCache.get(ms);
      const pWav = join(workDir, `pause_${ms}.wav`);
      await execFileAsync(
        ffmpegBin,
        ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', (ms / 1000).toFixed(3), pWav],
        { timeout: 15000 }
      );
      pauseCache.set(ms, pWav);
      return pWav;
    };

    const sequence = [padWav];
    let cursorSec = padMs / 1000;
    const sectionMap = new Map();

    for (let i = 0; i < cleanWavs.length; i++) {
      sequence.push(cleanWavs[i]);
      const pMs =
        i < cleanWavs.length - 1
          ? timedSegments?.[i]?.pauseAfterMs ?? pauseMs
          : 0;

      if (timedSegments && timedSegments[i]) {
        const spec = timedSegments[i];
        const segStart = cursorSec;
        const segEnd = cursorSec + (segDurations[i] ?? 0);
        const mapKey = `${spec.sectionKind}:${spec.sectionNumber}`;
        const existing = sectionMap.get(mapKey);
        if (!existing) {
          sectionMap.set(mapKey, {
            kind: spec.sectionKind,
            number: spec.sectionNumber,
            start: Number(segStart.toFixed(2)),
            end: Number(segEnd.toFixed(2)),
          });
        } else {
          existing.end = Number(segEnd.toFixed(2));
        }
        cursorSec = segEnd + pMs / 1000;
      }

      if (pMs > 0) {
        const pWav = await getPauseWav(pMs);
        if (pWav) sequence.push(pWav);
      }
    }
    sequence.push(padWav);

    const args = ['-y', '-loglevel', 'error'];
    for (const file of sequence) args.push('-i', file);
    const filterComplex = `${sequence.map((_, i) => `[${i}:a]`).join('')}concat=n=${sequence.length}:v=0:a=1[out]`;
    mkdirSync(dirname(outMp3), { recursive: true });
    args.push('-filter_complex', filterComplex, '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', bitrate, outMp3);
    await execFileAsync(ffmpegBin, args, { timeout: 120000 });

    return timedSegments ? { sections: [...sectionMap.values()] } : null;
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

export async function runPool(items, concurrency, fn) {
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const current = items[idx++];
      await fn(current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
}

export class VbeeRejectionError extends Error {
  constructor(message, code = null) {
    super(message);
    this.name = 'VbeeRejectionError';
    this.code = code;
  }
}

async function vbeeFetchJson(url, token, payload = null) {
  const headers = { Authorization: `Bearer ${token}` };
  const init = {
    method: payload ? 'POST' : 'GET',
    headers,
    signal: AbortSignal.timeout(20000),
  };
  if (payload) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(payload);
  }
  const resp = await fetch(url, init);
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    const err = new Error(`Vbee HTTP ${resp.status}: ${errText.slice(0, 180)}`);
    err.httpStatus = resp.status;
    throw err;
  }
  return resp.json();
}

async function synthVbeeSegment(text, { appId, token, voice, speed }, rawOutMp3) {
  const payload = {
    app_id: appId,
    callback_url: 'https://example.com/vbee-callback',
    input_text: text,
    voice_code: voice,
    audio_type: 'mp3',
    bitrate: 128,
    speed_rate: String(speed),
  };
  const res = await vbeeFetchJson(VBEE_API, token, payload);
  if (res?.status !== 1 || !res?.result?.request_id) {
    const msg = res?.error_message || res?.message || JSON.stringify(res).slice(0, 200);
    throw new VbeeRejectionError(`Vbee rejected request: ${msg}`, res?.error_code ?? null);
  }
  const reqId = res.result.request_id;
  for (let attempt = 0; attempt < 40; attempt++) {
    await sleep(850);
    const poll = await vbeeFetchJson(`${VBEE_API}/${reqId}`, token);
    const result = poll?.result || {};
    if (result.status === 'SUCCESS' && result.audio_link) {
      const audioResp = await fetch(result.audio_link, { signal: AbortSignal.timeout(20000) });
      if (!audioResp.ok) throw new Error(`Vbee download HTTP ${audioResp.status}`);
      const buf = Buffer.from(await audioResp.arrayBuffer());
      writeFileSync(rawOutMp3, buf);
      return;
    }
    if (result.status === 'FAILURE') {
      throw new Error(`Vbee synthesis FAILURE for "${text.slice(0, 40)}"`);
    }
  }
  throw new Error(`Vbee poll timeout for "${text.slice(0, 40)}"`);
}

/**
 * Rimes the southern voice hurries through when it reads the three tiếng in one breath: "ai" came
 * out clipped, "ay" ran into the tiếng before it, "ua" sounded like "oa". These readings were put
 * together from its own tiếng said apart, with even pauses, and are used in place of a new one.
 * "uơ" only comes out as one clear glide in a sentence, so that tiếng is cut whole from "Đọc là
 * uơ." (speed 0.75), the reading the owner of the project picked by ear; Short tiếng said
 * alone lost their end ("voi" took 0.2 s), so they come from "Đọc là …" in the same way.
 */
const SOUTH_READINGS = new Set([
  'a i ai', 'a i ay', 'u nờ un', 'u a ua',
  'u ơ uơ', 'hờ uơ huơ', 'thờ uơ thuơ', 'hỏi thuở',
  'huơ', 'voi', 'khuyên',
  'hươu', 'bênh', 'cánh', 'huynh', 'me', 'kiêu', 'tằm', 'chanh', 'tầng',
  'pô', 'chín', 'tay', 'cân', 'kênh', 'chong', 'cây', 'ta', 'hùm',
]);

/** The prepared reading of `text`, if there is one. Its pauses must survive the assembly. */
export function preparedReading(text, voice) {
  const said = text.replace(/\.$/, '');
  if (voice !== REGIONS.south.voiceCode || !SOUTH_READINGS.has(said)) return undefined;
  return resolve(dirname(fileURLToPath(import.meta.url)), 'voice-fixes', `south-${said.replaceAll(' ', '-')}.mp3`);
}

export async function synthVbeeSegmentRetry(text, cfg, rawOutMp3) {
  const prepared = preparedReading(text, cfg.voice);
  if (prepared) return copyFileSync(prepared, rawOutMp3);
  const backoffs = [1500, 3000, 6000];
  let lastErr = null;
  for (let attempt = 0; attempt <= backoffs.length; attempt++) {
    try {
      await synthVbeeSegment(text, cfg, rawOutMp3);
      const info = await probeAudio(rawOutMp3);
      if (info.duration < 0.16 && !text.trim().endsWith('.')) {
        await synthVbeeSegment(`${text.trim()}.`, cfg, rawOutMp3);
      }
      return;
    } catch (err) {
      lastErr = err;
      if (err instanceof VbeeRejectionError) throw err;
      if (attempt < backoffs.length) await sleep(backoffs[attempt]);
    }
  }
  throw lastErr;
}

async function synthVbeeJob(job, { appId, token, voice, speedOverride, gainDb = 0.0, pythonBin }, cacheFile) {
  const segSpeed = Number.isFinite(speedOverride) ? speedOverride : job.vbeeSpeed;
  const workDir = join(tmpdir(), `vanvui-vbee-job-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  mkdirSync(workDir, { recursive: true });
  try {
    const segFiles = [];
    for (let i = 0; i < job.segments.length; i++) {
      const segMp3 = join(workDir, `seg_${i}.mp3`);
      await synthVbeeSegmentRetry(job.segments[i], { appId, token, voice, speed: segSpeed }, segMp3);
      segFiles.push(segMp3);
    }
    if (job.sliceLastSyllable && segFiles.length === 1) {
      await slicePureSecondSyllable(segFiles[0], cacheFile, {
        atempo: 1.0,
        padMs: job.padMs,
        sliceRatios: job.sliceRatios,
        gainDb,
        pythonBin,
      });
    } else {
      const asmRes = await assembleSegmentsToMp3(segFiles, cacheFile, {
        atempo: 1.0,
        pauseMs: job.pauseMs,
        padMs: job.padMs,
        gainDb,
        timedSegments: job.timedSegments || null,
        keepPauses: job.segments.some((text) => preparedReading(text, voice)),
      });
      if (asmRes?.sections) {
        writeFileSync(`${cacheFile}.timings.json`, JSON.stringify(asmRes.sections), 'utf8');
      }
    }
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

const VIENEU_BATCH_SCRIPT = `
import json, sys, warnings
from pathlib import Path
import numpy as np

warnings.filterwarnings("ignore")

spec_path = Path(sys.argv[1])
cfg = json.loads(spec_path.read_text(encoding="utf-8"))

from vieneu import Vieneu
tts = Vieneu()

voice = None
ref_audio = cfg.get("ref_audio") or ""
voice_id = cfg.get("voice") or "Trúc Ly"
if not ref_audio and voice_id and voice_id != "default":
    voice = tts.get_preset_voice(voice_id)

temp = float(cfg.get("temperature", 0.30))
tasks = cfg["tasks"]
total = len(tasks)
for i, task in enumerate(tasks, 1):
    text = task["text"]
    wav_path = task["wavPath"]
    Path(wav_path).parent.mkdir(parents=True, exist_ok=True)
    if ref_audio:
        audio = tts.infer(
            text=text, ref_audio=ref_audio, denoise=True,
            temperature=temp, top_k=15, repetition_penalty=1.35, silence_p=0.18
        )
    elif voice is not None:
        audio = tts.infer(
            text=text, voice=voice,
            temperature=temp, top_k=15, repetition_penalty=1.35, silence_p=0.18
        )
    else:
        audio = tts.infer(
            text=text,
            temperature=temp, top_k=15, repetition_penalty=1.35, silence_p=0.18
        )
    arr = np.asarray(audio)
    if arr.size == 0 or not np.isfinite(arr).all():
        raise RuntimeError(f"VieNeu produced invalid audio for {task['key']} seg={task['segIdx']}")
    tts.save(arr, wav_path)
    if i % 20 == 0 or i == total:
        print(f"[vieneu] rendered segment {i}/{total}", flush=True)
`;

async function runVieNeuEngine(targetJobs, env, cli) {
  const pythonBin = env.VIENEU_PYTHON || 'python3';
  const voice = cli.voice || env.VIENEU_VOICE || 'Trúc Ly';
  const speedScale = Number.isFinite(cli.speed) ? cli.speed : 1.0;
  const refAudio = cli.refAudio ?? env.VIENEU_REF_AUDIO ?? '';
  const temperature = cli.seedBump > 0 ? Math.min(0.45, 0.30 + cli.seedBump * 0.05) : 0.30;

  mkdirSync(CACHE_ROOT, { recursive: true });
  const uncachedJobs = [];
  let cachedCount = 0;

  for (const job of targetJobs) {
    const effectiveAtempo = Number((job.vieneuAtempo * speedScale).toFixed(3));
    const cachePath = cachePathFor('vieneu', voice, effectiveAtempo, refAudio, job, cli.seedBump);
    if (!cli.forceUncached && existsSync(cachePath) && statSync(cachePath).size >= 800) {
      cachedCount += 1;
    } else {
      uncachedJobs.push({ job, effectiveAtempo, cachePath });
    }
  }

  console.log(
    `[vieneu] voice="${refAudio ? `clone:${refAudio}` : voice}" temp=${temperature} | to synthesize=${uncachedJobs.length}, cached=${cachedCount}`
  );

  if (uncachedJobs.length > 0) {
    const runId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const tmpDir = join(tmpdir(), `vanvui-vieneu-${runId}`);
    const specPath = join(tmpDir, 'spec.json');
    mkdirSync(tmpDir, { recursive: true });

    let resolvedRef = refAudio || '';
    if (resolvedRef && !isAbsolute(resolvedRef)) resolvedRef = resolve(ROOT, resolvedRef);
    if (resolvedRef && !existsSync(resolvedRef)) {
      throw new Error(`VIENEU_REF_AUDIO not found: ${resolvedRef}`);
    }

    const pyTasks = [];
    const jobPlans = [];
    let taskCounter = 0;
    for (const item of uncachedJobs) {
      const segWavs = [];
      for (let s = 0; s < item.job.segments.length; s++) {
        const wavPath = join(tmpDir, `${String(taskCounter++).padStart(4, '0')}.wav`);
        pyTasks.push({ key: item.job.key, segIdx: s, text: item.job.segments[s], wavPath });
        segWavs.push(wavPath);
      }
      jobPlans.push({ ...item, segWavs });
    }

    writeFileSync(
      specPath,
      JSON.stringify({ voice, ref_audio: resolvedRef, temperature, tasks: pyTasks }, null, 2),
      'utf8'
    );

    try {
      const { stdout, stderr } = await execFileAsync(
        pythonBin,
        ['-c', VIENEU_BATCH_SCRIPT, specPath],
        { timeout: 600000, maxBuffer: 10 * 1024 * 1024 }
      );
      if (stdout.trim()) console.log(stdout.trim());
      if (stderr.trim()) {
        const filtered = stderr
          .split('\n')
          .filter((l) => !l.includes('RuntimeWarning') && !l.includes('HF Hub') && l.trim())
          .join('\n');
        if (filtered) console.warn(filtered);
      }

      await runPool(jobPlans, 4, async (plan) => {
        if (plan.job.sliceLastSyllable && plan.segWavs.length === 1) {
          await slicePureSecondSyllable(plan.segWavs[0], plan.cachePath, {
            atempo: plan.effectiveAtempo,
            padMs: plan.job.padMs,
            sliceRatios: plan.job.sliceRatios,
            role: plan.job.role || 'teacher',
            pythonBin,
          });
        } else {
          await assembleSegmentsToMp3(plan.segWavs, plan.cachePath, {
            atempo: plan.effectiveAtempo,
            pauseMs: plan.job.pauseMs,
            padMs: plan.job.padMs,
            role: plan.job.role || 'teacher',
            pythonBin,
          });
        }
      });
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  }

  for (const job of targetJobs) {
    const effectiveAtempo = Number((job.vieneuAtempo * speedScale).toFixed(3));
    const cachePath = cachePathFor('vieneu', voice, effectiveAtempo, refAudio, job, cli.seedBump);
    const outPath = resolve(AUDIO_ROOT, `${job.key}.mp3`);
    mkdirSync(dirname(outPath), { recursive: true });
    copyFileSync(cachePath, outPath);
  }

  return {
    engineLabel: refAudio ? 'vieneu (clone)' : `vieneu (${voice})`,
    voice: refAudio ? `clone:${refAudio}` : voice,
    speed: speedScale,
    synthCount: uncachedJobs.length,
    cachedCount,
  };
}

async function runVbeeRegion(regionCfg, targetJobs, env, cli) {
  const appId = env.VBEE_APP_ID;
  const token = env.VBEE_API_TOKEN;
  if (!appId || !token) {
    throw new VbeeRejectionError('Missing VBEE_APP_ID or VBEE_API_TOKEN in .env');
  }
  const pythonBin = env.VIENEU_PYTHON && existsSync(env.VIENEU_PYTHON) ? env.VIENEU_PYTHON : 'python3';
  const speedOverride = Number.isFinite(cli.speed) ? cli.speed : null;

  mkdirSync(CACHE_ROOT, { recursive: true });
  let cachedCount = 0;
  let synthCount = 0;
  let completed = 0;

  await runPool(targetJobs, 4, async (job) => {
    const outPath = resolve(AUDIO_ROOT, regionCfg.id, `${job.key}.mp3`);
    const speaker = job.segments.some((text) => NORTH_CANNOT_SAY.test(text)) ? REGIONS.south : regionCfg;
    const { voiceCode: voice, gainDb } = speaker;
    const regionalDefaultSpeed = speaker.speedOverrides?.[job.category] ?? job.vbeeSpeed;
    const jobSpeed = speedOverride ?? regionalDefaultSpeed;
    const cacheFile = cachePathFor(`vbee-${speaker.id}`, voice, jobSpeed, String(gainDb), job, cli.seedBump);

    if (!cli.forceUncached && existsSync(outPath) && statSync(outPath).size >= 800) {
      cachedCount += 1;
    } else if (!cli.forceUncached && existsSync(cacheFile) && statSync(cacheFile).size >= 800) {
      mkdirSync(dirname(outPath), { recursive: true });
      copyFileSync(cacheFile, outPath);
      cachedCount += 1;
    } else {
      await synthVbeeJob(job, { appId, token, voice, speedOverride: jobSpeed, gainDb, pythonBin }, cacheFile);
      mkdirSync(dirname(outPath), { recursive: true });
      copyFileSync(cacheFile, outPath);
      synthCount += 1;
    }

    completed += 1;
    if (completed % 20 === 0 || completed === targetJobs.length) {
      console.log(
        `[vbee:${regionCfg.id}] progress ${completed}/${targetJobs.length} (${regionCfg.voiceName} | synthesized=${synthCount}, reused=${cachedCount})`
      );
    }
  });

  return { synthCount, cachedCount };
}

async function runVbeeEngine(targetJobs, env, cli) {
  const regionIds =
    cli.region === 'north' || cli.region === 'south' ? [cli.region] : ['north', 'south'];

  let totalSynth = 0;
  let totalCached = 0;
  for (const rid of regionIds) {
    const cfg = REGIONS[rid];
    console.log(
      `[vbee:${rid}] Ensuring ${targetJobs.length} clips for ${cfg.label} (${cfg.voiceName}, gain=${cfg.gainDb >= 0 ? '+' : ''}${cfg.gainDb}dB)...`
    );
    const res = await runVbeeRegion(cfg, targetJobs, env, cli);
    totalSynth += res.synthCount;
    totalCached += res.cachedCount;
  }

  return {
    engineLabel: 'vbee-biregional-v2',
    voice: `${REGIONS.north.voiceName} (Bắc) + ${REGIONS.south.voiceName} (Nam)`,
    voices: ROLE_META,
    speed: Number(env.VBEE_SPEED || 0.86),
    synthCount: totalSynth,
    cachedCount: totalCached,
  };
}

async function canUseEdgeTts() {
  try {
    const testOut = join(tmpdir(), `vanvui-edge-test-${Date.now()}.mp3`);
    await execFileAsync(
      'uvx',
      ['edge-tts', '--voice', 'vi-VN-HoaiMyNeural', '--rate=-18%', '--text', 'chữ a', '--write-media', testOut],
      { timeout: 15000 }
    );
    const ok = existsSync(testOut) && statSync(testOut).size > 500;
    if (existsSync(testOut)) rmSync(testOut, { force: true });
    return ok;
  } catch {
    return false;
  }
}

async function runEdgeEngine(targetJobs, env) {
  const useEdge = await canUseEdgeTts();
  const pythonBin = env.VIENEU_PYTHON && existsSync(env.VIENEU_PYTHON) ? env.VIENEU_PYTHON : 'python3';
  const voice = useEdge ? 'vi-VN-HoaiMyNeural' : 'Linh';
  const engineLabel = useEdge ? 'edge-tts (vi-VN-HoaiMyNeural)' : 'macOS say (Linh vi_VN)';
  mkdirSync(CACHE_ROOT, { recursive: true });
  let cachedCount = 0;
  let synthCount = 0;

  await runPool(targetJobs, 4, async (job) => {
    const cacheFile = cachePathFor('edge', voice, 0.82, '', job);
    if (existsSync(cacheFile) && statSync(cacheFile).size >= 800) {
      cachedCount += 1;
    } else {
      const workDir = join(tmpdir(), `vanvui-edge-${Date.now()}-${Math.random().toString(36).slice(2)}`);
      mkdirSync(workDir, { recursive: true });
      try {
        const segFiles = [];
        for (let i = 0; i < job.segments.length; i++) {
          const segOut = join(workDir, `seg_${i}.mp3`);
          if (useEdge) {
            await execFileAsync(
              'uvx',
              ['edge-tts', '--voice', 'vi-VN-HoaiMyNeural', '--rate=-18%', '--text', job.segments[i], '--write-media', segOut],
              { timeout: 25000 }
            );
          } else {
            const tmpAiff = join(workDir, `seg_${i}.aiff`);
            await execFileAsync('say', ['-v', 'Linh', '-r', '140', '-o', tmpAiff, job.segments[i]], { timeout: 15000 });
            await execFileAsync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmpAiff, '-ac', '1', '-ar', '24000', '-b:a', '64k', segOut]);
          }
          segFiles.push(segOut);
        }
        if (job.sliceLastSyllable && segFiles.length === 1) {
          await slicePureSecondSyllable(segFiles[0], cacheFile, {
            atempo: 1.0,
            padMs: job.padMs,
            sliceRatios: job.sliceRatios,
            pythonBin,
          });
        } else {
          await assembleSegmentsToMp3(segFiles, cacheFile, { atempo: 1.0, pauseMs: job.pauseMs, padMs: job.padMs });
        }
        synthCount += 1;
      } finally {
        rmSync(workDir, { recursive: true, force: true });
      }
    }
    const outPath = resolve(AUDIO_ROOT, `${job.key}.mp3`);
    mkdirSync(dirname(outPath), { recursive: true });
    copyFileSync(cacheFile, outPath);
  });

  return { engineLabel, voice, speed: 0.82, synthCount, cachedCount };
}

function countSyllables(text) {
  return text
    .trim()
    .split(/[\s.,!?]+/)
    .filter(Boolean).length;
}

async function verifyAllClips(jobs, regionId = null) {
  const failures = [];
  const durations = {};
  const byCategory = {};
  let minDur = Infinity;
  let maxDur = 0;
  let sumDur = 0;
  let totalBytes = 0;
  const label = regionId ? `verify:${regionId}` : 'verify';

  await runPool(jobs, 8, async (job) => {
    const filePath = regionId
      ? resolve(AUDIO_ROOT, regionId, `${job.key}.mp3`)
      : resolve(AUDIO_ROOT, `${job.key}.mp3`);
    if (!existsSync(filePath)) {
      failures.push(`${job.key}: missing file`);
      return;
    }
    try {
      const info = await probeAudio(filePath);
      totalBytes += info.size;
      durations[job.key] = Number(info.duration.toFixed(2));
      const spokenText = job.category === 'words' ? job.rawWord : job.segments.join(' ');
      const sylls = countSyllables(spokenText);
      const sps = info.duration > 0 ? sylls / info.duration : 0;
      if (!byCategory[job.category]) byCategory[job.category] = { count: 0, durSum: 0, spsSum: 0 };
      byCategory[job.category].count += 1;
      byCategory[job.category].durSum += info.duration;
      byCategory[job.category].spsSum += sps;

      const minAllowed =
        job.category === 'words'
          ? 0.32
          : job.category === 'rimes' || job.category === 'letters' || job.category === 'digraphs'
            ? 0.40
            : 0.45;
      const maxAllowed =
        job.category === 'readings' || job.category === 'poems' || job.category === 'ethics' || job.category === 'stories'
          ? 360.0
          : 12.0;
      if (info.codec !== 'mp3') {
        failures.push(`${job.key}: unexpected codec "${info.codec}"`);
      } else if (info.size < 800) {
        failures.push(`${job.key}: file too small (${info.size} bytes)`);
      } else if (!Number.isFinite(info.duration) || info.duration < minAllowed || info.duration > maxAllowed) {
        failures.push(`${job.key}: out-of-range duration (${info.duration.toFixed(2)}s, expected ${minAllowed}–${maxAllowed.toFixed(1)}s)`);
      } else {
        if (info.duration < minDur) minDur = info.duration;
        if (info.duration > maxDur) maxDur = info.duration;
        sumDur += info.duration;
      }
    } catch (err) {
      failures.push(`${job.key}: ffprobe failed (${err.message})`);
    }
  });

  const okCount = jobs.length - failures.length;
  const avgDur = okCount > 0 ? sumDur / okCount : 0;
  console.log(
    `[${label}] ${okCount}/${jobs.length} MP3 clips valid | duration min=${minDur === Infinity ? 0 : minDur.toFixed(2)}s avg=${avgDur.toFixed(2)}s max=${maxDur.toFixed(2)}s | total=${(totalBytes / (1024 * 1024)).toFixed(2)} MB`
  );
  for (const [cat, stats] of Object.entries(byCategory)) {
    console.log(
      `  - ${cat.padEnd(10)} | n=${String(stats.count).padStart(3)} | avgDur=${(stats.durSum / stats.count).toFixed(2)}s | avgRate=${(stats.spsSum / stats.count).toFixed(2)} syll/s`
    );
  }
  if (failures.length > 0) {
    console.error(`[${label}] FAILED (${failures.length}):\n  - ${failures.join('\n  - ')}`);
    return { ok: false, durations };
  }
  return { ok: true, durations };
}

function resolveInitialEngine(cli, env) {
  const requested = (cli.engine || env.TTS_ENGINE || 'auto').toLowerCase();
  const hasVbee = Boolean(env.VBEE_APP_ID && env.VBEE_API_TOKEN);
  const hasVieNeu = Boolean(env.VIENEU_PYTHON && existsSync(env.VIENEU_PYTHON));

  if (requested === 'auto') {
    if (hasVbee) return 'vbee';
    if (hasVieNeu) return 'vieneu';
    return 'edge';
  }
  if (['vbee', 'vieneu', 'edge'].includes(requested)) return requested;
  throw new Error(`Unsupported TTS engine: "${requested}". Use: auto | vbee | vieneu | edge`);
}

async function main() {
  const allJobs = buildJobs();
  const cli = parseCliArgs(process.argv.slice(2));
  const env = loadDotenv(ROOT);
  const manifestPath = resolve(AUDIO_ROOT, 'manifest.json');

  if (cli.verifyOnly) {
    const northVer = await verifyAllClips(allJobs, 'north');
    const southVer = await verifyAllClips(allJobs, 'south');
    process.exit(northVer.ok && southVer.ok ? 0 : 1);
  }

  let engine = resolveInitialEngine(cli, env);
  const targetJobs = cli.only ? allJobs.filter((j) => cli.only.has(j.key)) : allJobs;
  if (targetJobs.length === 0) {
    throw new Error(`No clips matched --only=${[...(cli.only || [])].join(',')}`);
  }

  const hasVbee = Boolean(env.VBEE_APP_ID && env.VBEE_API_TOKEN);
  const useHybrid = engine === 'vieneu' && !cli.engineExplicit && hasVbee;

  console.log(
    `Generating ${targetJobs.length}/${allJobs.length} preschool-paced Vietnamese phonics clips (engine=${useHybrid ? 'vieneu+vbee-precision' : engine})...`
  );

  let primaryResult;
  const runOverrides = {};

  if (useHybrid) {
    const vbeeJobs = targetJobs.filter((j) => VBEE_PRECISION_KEYS.has(j.key));
    const vieneuJobs = targetJobs.filter((j) => !VBEE_PRECISION_KEYS.has(j.key));
    primaryResult =
      vieneuJobs.length > 0
        ? await runVieNeuEngine(vieneuJobs, env, cli)
        : {
            engineLabel: `vieneu (${cli.voice || env.VIENEU_VOICE || 'Trúc Ly'})`,
            voice: cli.voice || env.VIENEU_VOICE || 'Trúc Ly',
            speed: 1,
            synthCount: 0,
            cachedCount: 0,
          };
    if (vbeeJobs.length > 0) {
      const vbeeRes = await runVbeeEngine(vbeeJobs, env, { ...cli, voice: null, speed: null });
      primaryResult.synthCount += vbeeRes.synthCount;
      primaryResult.cachedCount += vbeeRes.cachedCount;
      for (const j of vbeeJobs) runOverrides[j.key] = vbeeRes.engineLabel;
    }
  } else if (engine === 'vieneu') {
    primaryResult = await runVieNeuEngine(targetJobs, env, cli);
  } else if (engine === 'vbee') {
    try {
      primaryResult = await runVbeeEngine(targetJobs, env, cli);
    } catch (err) {
      if (err instanceof VbeeRejectionError && !cli.engineExplicit && env.VIENEU_PYTHON && existsSync(env.VIENEU_PYTHON)) {
        console.warn(`[vbee] Unavailable (${err.message}). Falling back to vieneu...`);
        engine = 'vieneu';
        primaryResult = await runVieNeuEngine(targetJobs, env, { ...cli, voice: null, speed: null });
      } else {
        throw err;
      }
    }
  } else {
    primaryResult = await runEdgeEngine(targetJobs, env);
  }

  const northVer = await verifyAllClips(allJobs, 'north');
  const southVer = await verifyAllClips(allJobs, 'south');
  const ok = northVer.ok && southVer.ok;

  if (ok) {
    for (const legacyDir of ['letters', 'digraphs', 'tones', 'words', 'spell', 'tone-spell', 'rimes', 'praise']) {
      const p = resolve(AUDIO_ROOT, legacyDir);
      if (existsSync(p)) rmSync(p, { recursive: true, force: true });
    }
  }

  const generatedAt = new Date().toISOString();
  const primaryEngine = primaryResult.engineLabel;
  const primaryVoice = primaryResult.voice;
  const voicesMeta = primaryResult.voices || ROLE_META;

  const version = sha1Hex(
    `${PIPELINE_REV}|${primaryEngine}|${primaryVoice}|${allJobs.length}|${generatedAt}`
  ).slice(0, 8);

  let prevManifest = null;
  if (existsSync(manifestPath)) {
    try {
      prevManifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    } catch {
      prevManifest = null;
    }
  }

  const buildRegionManifest = (rid, durs) => {
    const cfg = REGIONS[rid];
    const clips = {};
    const timings = {};
    const prevTimings = prevManifest?.regions?.[rid]?.timings || {};
    for (const job of allJobs) {
      clips[job.key] = `/audio/${rid}/${job.key}.mp3?v=${version}`;
      if (job.timedSegments) {
        const jobSpeed = cfg.speedOverrides?.[job.category] ?? job.vbeeSpeed;
        const cFile = cachePathFor(`vbee-${rid}`, cfg.voiceCode, jobSpeed, String(cfg.gainDb), job, cli.seedBump);
        const sidecar = `${cFile}.timings.json`;
        if (existsSync(sidecar)) {
          try {
            timings[job.key] = JSON.parse(readFileSync(sidecar, 'utf8'));
          } catch {
            if (prevTimings[job.key]) timings[job.key] = prevTimings[job.key];
          }
        } else if (prevTimings[job.key]) {
          timings[job.key] = prevTimings[job.key];
        }
      }
    }
    return {
      id: cfg.id,
      label: cfg.label,
      voiceName: cfg.voiceName,
      voiceCode: cfg.voiceCode,
      durations: durs,
      timings,
      clips,
    };
  };

  const regionsManifest = {
    north: buildRegionManifest('north', northVer.durations),
    south: buildRegionManifest('south', southVer.durations),
  };
  addLineTimings(regionsManifest, allJobs.filter((job) => READ_BY_LINE.has(job.category)));

  // Top-level default mapping (teacher -> north, praise -> south) for backward compatibility
  const defaultClips = {};
  const defaultDurations = {};
  for (const job of allJobs) {
    const rid = job.role === 'buddy' ? 'south' : 'north';
    defaultClips[job.key] = regionsManifest[rid].clips[job.key];
    defaultDurations[job.key] = regionsManifest[rid].durations[job.key];
  }

  const manifest = {
    generatedAt,
    pipeline: PIPELINE_REV,
    engine: primaryEngine,
    voice: primaryVoice,
    voices: voicesMeta,
    clipCount: allJobs.length,
    speed: primaryResult.speed,
    version,
    regions: regionsManifest,
    durations: defaultDurations,
    clips: defaultClips,
  };
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

  console.log(
    `Manifest updated -> apps/web/public/audio/manifest.json | pipeline="${PIPELINE_REV}" | regions=north+south (${allJobs.length}x2=${allJobs.length * 2} clips) | version=${version} | synthesized=${primaryResult.synthCount}, reused=${primaryResult.cachedCount}`
  );

  if (!ok) process.exit(1);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
}
