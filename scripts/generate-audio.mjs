#!/usr/bin/env node
/**
 * Preschool Pedagogical Multi-Engine Vietnamese Phonics Audio Generator (v3)
 * Built on /deep-research findings (GDPT 2018 MOET standard + 1.6–2.4 syll/s preschool pacing):
 *   - Supports `vieneu` (local VieNeu-TTS V3Turbo, default "Trúc Ly" 9.3/10),
 *     `vbee` (Vbee v1 REST API, default "hn_female_maiphuong_vdts_48k-fhg" 8.7/10),
 *     and `edge` (edge-tts / macOS say fallback).
 *   - Modular phrase-by-phrase synthesis + exact ffmpeg silence splicing (320ms tones, 380–420ms spelling)
 *     + gentle preschool atempo (0.82–0.90x) + true-peak safe alimiter (< -0.5 dBTP)
 *     + compact mono 24kHz 64kbps MP3 for 100% free Cloudflare Workers Static Assets.
 *   - SHA-1 disk cache in `cache/tts-cache/` (gitignored).
 *   - Records exact `durations` in `apps/web/public/audio/manifest.json` for synchronized karaoke UI.
 *
 * Usage:
 *   pnpm audio:gen -- --force
 *   pnpm audio:gen -- --engine=vbee --voice=hn_female_maiphuong_vdts_48k-fhg --force
 *   pnpm audio:gen -- --only=spell/quyen-hoi,words/vit --engine=vbee --force
 *   pnpm audio:gen -- --verify-only
 */

import { execFile } from 'node:child_process';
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

const execFileAsync = promisify(execFile);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const AUDIO_ROOT = resolve(ROOT, 'apps/web/public/audio');
const CACHE_ROOT = resolve(ROOT, 'cache/tts-cache');
const VBEE_API = 'https://vbee.vn/api/v1/tts';
const PIPELINE_REV = 'v4-carrier-blind-verified';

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

const CORE_WORDS = [
  ['ba', 'ba', 'bờ a ba.'],
  ['ba-huyen', 'bà', 'bờ a ba. huyền bà.'],
  ['ca-sac', 'cá', 'cờ a ca. sắc cá.'],
  ['bo-huyen', 'bò', 'bờ o bo. huyền bò.'],
  ['co-hoi', 'cỏ', 'cờ o co. hỏi cỏ.'],
  ['co-huyen', 'cờ', 'cờ ơ cơ. huyền cờ.'],
  ['be-sac', 'bé', 'bờ e be. sắc bé.'],
  ['de-mu', 'dê', 'dờ ê dê.'],
  ['do-hoi', 'đỏ', 'đờ o đo. hỏi đỏ.'],
  ['me-nang', 'mẹ', 'mờ e me. nặng mẹ.'],
  ['ga-huyen', 'gà', 'gờ a ga. huyền gà.'],
  ['la-sac', 'lá', 'lờ a la. sắc lá.'],
  ['ma-ngang', 'ma', 'mờ a ma.'],
  ['ma-sac', 'má', 'mờ a ma. sắc má.'],
  ['ma-nga', 'mã', 'mờ a ma. ngã mã.'],
  ['bi', 'bi', 'bờ i bi.'],
  ['cua', 'cua', 'u a ua. cờ ua cua.'],
  ['vit', 'vịt', 'i tờ ít. vờ ít vít. nặng vịt.'],
  ['nha-huyen', 'nhà', 'nhờ a nha. huyền nhà.'],
  ['tho-hoi', 'thỏ', 'thờ o tho. hỏi thỏ.'],
  ['tre', 'tre', 'trờ e tre.'],
  ['khe-sac', 'khế', 'khờ ê khê. sắc khế.'],
  ['ghe-sac', 'ghế', 'gờ ê ghê. sắc ghế.'],
  ['nghe', 'nghe', 'ngờ e nghe.'],
  ['ke-hoi', 'kẻ', 'ca e ke. hỏi kẻ.'],
  ['qua-huyen', 'quà', 'quờ a qua. huyền quà.'],
  ['cam', 'cam', 'a mờ am. cờ am cam.'],
  ['meo-huyen', 'mèo', 'e o eo. mờ eo meo. huyền mèo.'],
  ['banh-sac', 'bánh', 'a nhờ anh. bờ anh banh. sắc bánh.'],
  ['den-huyen', 'đèn', 'e nờ en. đờ en đen. huyền đèn.'],
  ['cap-nang', 'cặp', 'á pờ ắp. cờ ắp cắp. nặng cặp.'],
  ['hong-huyen', 'hồng', 'ô ngờ ông. hờ ông hông. huyền hồng.'],
  ['sao', 'sao', 'a o ao. sờ ao sao.'],
  ['troi-huyen', 'trời', 'ơ i ơi. trờ ơi trơi. huyền trời.'],
  ['hoa', 'hoa', 'o a oa. hờ oa hoa.'],
  ['chuoi-sac', 'chuối', 'u ô i uôi. chờ uôi chuôi. sắc chuối.'],
  ['buoi-hoi', 'bưởi', 'ư ơ i ươi. bờ ươi bươi. hỏi bưởi.'],
  ['muop-sac', 'mướp', 'ư ơ pờ ướp. mờ ướp mướp. sắc mướp.'],
  ['gieng-sac', 'giếng', 'i ê ngờ iêng. giờ iêng giêng. sắc giếng.'],
  ['quyen-hoi', 'quyển', 'u i ê nờ uyên. quờ uyên quyên. hỏi quyển.'],
  ['chuong', 'chuông', 'u ô ngờ uông. chờ uông chuông.'],
  ['kien-sac', 'kiến', 'i ê nờ iên. ca iên kiên. sắc kiến.'],
];

const PRAISE = [
  ['great', 'Giỏi quá bé ơi!'],
  ['awesome', 'Tuyệt vời lắm!'],
  ['correct', 'Đúng rồi nè!'],
  ['retry', 'Gần đúng rồi, bé nghe lại cùng Gà Nắng nhé!'],
  ['welcome', 'Chào mừng bé đến với ngôi làng Vần Vui!'],
];

const PACING_PROFILES = {
  letters: { vieneuAtempo: 0.82, vbeeSpeed: 0.78, pauseMs: 0, padMs: 80 },
  digraphs: { vieneuAtempo: 0.82, vbeeSpeed: 0.78, pauseMs: 0, padMs: 80 },
  tones: { vieneuAtempo: 0.84, vbeeSpeed: 0.80, pauseMs: 320, padMs: 80 },
  words: { vieneuAtempo: 0.84, vbeeSpeed: 0.80, pauseMs: 0, padMs: 80 },
  spell: { vieneuAtempo: 0.84, vbeeSpeed: 0.78, pauseMs: 380, pauseMs3: 420, padMs: 80 },
  praise: { vieneuAtempo: 0.90, vbeeSpeed: 0.88, pauseMs: 0, padMs: 80 },
};

export function buildJobs() {
  const jobs = [];
  for (const [id, text] of LETTERS) {
    jobs.push({
      key: `letters/${id}`,
      category: 'letters',
      text,
      segments: [text],
      ...PACING_PROFILES.letters,
    });
  }
  for (const [id, text] of DIGRAPHS) {
    jobs.push({
      key: `digraphs/${id}`,
      category: 'digraphs',
      text,
      segments: [text],
      ...PACING_PROFILES.digraphs,
    });
  }
  for (const [id, segments] of TONES) {
    jobs.push({
      key: `tones/${id}`,
      category: 'tones',
      text: segments.join('. ') + '.',
      segments,
      ...PACING_PROFILES.tones,
    });
  }
  for (const [slug, word, spellTts] of CORE_WORDS) {
    const spokenWord = `tiếng ${word}.`;
    jobs.push({
      key: `words/${slug}`,
      category: 'words',
      rawWord: word,
      text: spokenWord,
      segments: [spokenWord],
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
      text: spellTts,
      segments: phrases,
      vieneuAtempo: PACING_PROFILES.spell.vieneuAtempo,
      vbeeSpeed: PACING_PROFILES.spell.vbeeSpeed,
      pauseMs,
      padMs: PACING_PROFILES.spell.padMs,
    });
  }
  for (const [id, text] of PRAISE) {
    jobs.push({
      key: `praise/${id}`,
      category: 'praise',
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
  const key = [
    PIPELINE_REV,
    engine,
    voice || '',
    Number(speedFactor).toFixed(3),
    refAudio || '',
    String(job.pauseMs),
    String(job.padMs),
    String(seedBump),
    job.segments.join(' || '),
  ].join('|');
  return resolve(CACHE_ROOT, `${engine}-${sha1Hex(key)}.mp3`);
}

async function probeAudio(filePath) {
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

/**
 * Normalize & trim a single raw audio segment, then splice multiple segments with exact
 * pedagogical silence (`pauseMs`), lead/tail cushion (`padMs`), and true-peak safe limiter (< -0.5 dBTP).
 */
async function assembleSegmentsToMp3(rawSegmentPaths, outMp3, { atempo = 1.0, pauseMs = 0, padMs = 80 }) {
  const ffmpegBin = process.env.FFMPEG_BIN || 'ffmpeg';
  const workDir = join(tmpdir(), `vanvui-asm-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  mkdirSync(workDir, { recursive: true });
  try {
    const cleanWavs = [];
    for (let i = 0; i < rawSegmentPaths.length; i++) {
      const cleanWav = join(workDir, `seg_${i}.wav`);
      const filters = [
        'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04:stop_periods=-1:stop_threshold=-45dB:stop_silence=0.08',
      ];
      if (Number.isFinite(atempo) && atempo >= 0.72 && atempo <= 1.25 && Math.abs(atempo - 1.0) > 0.005) {
        filters.push(`atempo=${atempo.toFixed(3)}`);
      }
      filters.push('alimiter=limit=0.89:attack=5:release=50');
      await execFileAsync(
        ffmpegBin,
        ['-y', '-loglevel', 'error', '-i', rawSegmentPaths[i], '-af', filters.join(','), '-ac', '1', '-ar', '24000', cleanWav],
        { timeout: 30000 }
      );
      cleanWavs.push(cleanWav);
    }

    const padWav = join(workDir, 'pad.wav');
    await execFileAsync(
      ffmpegBin,
      ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', (padMs / 1000).toFixed(3), padWav],
      { timeout: 15000 }
    );

    let pauseWav = null;
    if (cleanWavs.length > 1 && pauseMs > 0) {
      pauseWav = join(workDir, 'pause.wav');
      await execFileAsync(
        ffmpegBin,
        ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', (pauseMs / 1000).toFixed(3), pauseWav],
        { timeout: 15000 }
      );
    }

    const sequence = [padWav];
    for (let i = 0; i < cleanWavs.length; i++) {
      sequence.push(cleanWavs[i]);
      if (i < cleanWavs.length - 1 && pauseWav) {
        sequence.push(pauseWav);
      }
    }
    sequence.push(padWav);

    const args = ['-y', '-loglevel', 'error'];
    for (const file of sequence) args.push('-i', file);
    const filterComplex = `${sequence.map((_, i) => `[${i}:a]`).join('')}concat=n=${sequence.length}:v=0:a=1[out]`;
    mkdirSync(dirname(outMp3), { recursive: true });
    args.push('-filter_complex', filterComplex, '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', '64k', outMp3);
    await execFileAsync(ffmpegBin, args, { timeout: 30000 });
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

async function runPool(items, concurrency, fn) {
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const current = items[idx++];
      await fn(current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
}

class VbeeRejectionError extends Error {
  constructor(message, code = null) {
    super(message);
    this.name = 'VbeeRejectionError';
    this.code = code;
  }
}

async function vbeeFetchJson(url, token, payload = null) {
  const headers = { Authorization: `Bearer ${token}` };
  const init = { method: payload ? 'POST' : 'GET', headers };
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
  for (let attempt = 0; attempt < 45; attempt++) {
    await sleep(900);
    const poll = await vbeeFetchJson(`${VBEE_API}/${reqId}`, token);
    const result = poll?.result || {};
    if (result.status === 'SUCCESS' && result.audio_link) {
      const audioResp = await fetch(result.audio_link);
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

async function synthVbeeSegmentRetry(text, cfg, rawOutMp3) {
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

async function synthVbeeJob(job, { appId, token, voice, speedOverride }, cacheFile) {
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
    await assembleSegmentsToMp3(segFiles, cacheFile, {
      atempo: 1.0,
      pauseMs: job.pauseMs,
      padMs: job.padMs,
    });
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
        await assembleSegmentsToMp3(plan.segWavs, plan.cachePath, {
          atempo: plan.effectiveAtempo,
          pauseMs: plan.job.pauseMs,
          padMs: plan.job.padMs,
        });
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

async function runVbeeEngine(targetJobs, env, cli) {
  const appId = env.VBEE_APP_ID;
  const token = env.VBEE_API_TOKEN;
  if (!appId || !token) {
    throw new VbeeRejectionError('Missing VBEE_APP_ID or VBEE_API_TOKEN in .env');
  }
  const voice = cli.voice || env.VBEE_VOICE_CODE || 'hn_female_maiphuong_vdts_48k-fhg';
  const speedOverride = Number.isFinite(cli.speed) ? cli.speed : null;

  mkdirSync(CACHE_ROOT, { recursive: true });
  let cachedCount = 0;
  let synthCount = 0;
  let completed = 0;

  // Preflight probe on first job
  const firstJob = targetJobs[0];
  const firstSpeed = speedOverride ?? firstJob.vbeeSpeed;
  const firstCache = cachePathFor('vbee', voice, firstSpeed, '', firstJob, cli.seedBump);
  if (!cli.forceUncached && existsSync(firstCache) && statSync(firstCache).size >= 800) {
    cachedCount += 1;
  } else {
    console.log(`[vbee] Preflight probe clip 1/${targetJobs.length} (${firstJob.key}) voice=${voice} speed=${firstSpeed}...`);
    await synthVbeeJob(firstJob, { appId, token, voice, speedOverride }, firstCache);
    synthCount += 1;
  }
  const firstOut = resolve(AUDIO_ROOT, `${firstJob.key}.mp3`);
  mkdirSync(dirname(firstOut), { recursive: true });
  copyFileSync(firstCache, firstOut);
  completed = 1;

  const remaining = targetJobs.slice(1);
  await runPool(remaining, 3, async (job) => {
    const jobSpeed = speedOverride ?? job.vbeeSpeed;
    const cacheFile = cachePathFor('vbee', voice, jobSpeed, '', job, cli.seedBump);
    if (!cli.forceUncached && existsSync(cacheFile) && statSync(cacheFile).size >= 800) {
      cachedCount += 1;
    } else {
      await synthVbeeJob(job, { appId, token, voice, speedOverride }, cacheFile);
      synthCount += 1;
    }
    const outPath = resolve(AUDIO_ROOT, `${job.key}.mp3`);
    mkdirSync(dirname(outPath), { recursive: true });
    copyFileSync(cacheFile, outPath);
    completed += 1;
    if (completed % 15 === 0 || completed === targetJobs.length) {
      console.log(`[vbee] progress ${completed}/${targetJobs.length} (synthesized=${synthCount}, cached=${cachedCount})`);
    }
  });

  return {
    engineLabel: `vbee (${voice})`,
    voice,
    speed: speedOverride ?? Number(env.VBEE_SPEED || 0.8),
    synthCount,
    cachedCount,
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

async function runEdgeEngine(targetJobs) {
  const useEdge = await canUseEdgeTts();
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
        await assembleSegmentsToMp3(segFiles, cacheFile, { atempo: 1.0, pauseMs: job.pauseMs, padMs: job.padMs });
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

async function verifyAllClips(jobs) {
  const failures = [];
  const durations = {};
  const byCategory = {};
  let minDur = Infinity;
  let maxDur = 0;
  let sumDur = 0;
  let totalBytes = 0;

  await runPool(jobs, 8, async (job) => {
    const filePath = resolve(AUDIO_ROOT, `${job.key}.mp3`);
    if (!existsSync(filePath)) {
      failures.push(`${job.key}: missing file`);
      return;
    }
    try {
      const info = await probeAudio(filePath);
      totalBytes += info.size;
      durations[job.key] = Number(info.duration.toFixed(2));
      const sylls = countSyllables(job.segments.join(' '));
      const sps = info.duration > 0 ? sylls / info.duration : 0;
      if (!byCategory[job.category]) byCategory[job.category] = { count: 0, durSum: 0, spsSum: 0 };
      byCategory[job.category].count += 1;
      byCategory[job.category].durSum += info.duration;
      byCategory[job.category].spsSum += sps;

      if (info.codec !== 'mp3') {
        failures.push(`${job.key}: unexpected codec "${info.codec}"`);
      } else if (info.size < 800) {
        failures.push(`${job.key}: file too small (${info.size} bytes)`);
      } else if (!Number.isFinite(info.duration) || info.duration < 0.45 || info.duration > 12.0) {
        failures.push(`${job.key}: out-of-range duration (${info.duration.toFixed(2)}s, expected 0.45–12.0s)`);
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
    `[verify] ${okCount}/${jobs.length} MP3 clips valid | duration min=${minDur === Infinity ? 0 : minDur.toFixed(2)}s avg=${avgDur.toFixed(2)}s max=${maxDur.toFixed(2)}s | total=${(totalBytes / (1024 * 1024)).toFixed(2)} MB`
  );
  for (const [cat, stats] of Object.entries(byCategory)) {
    console.log(
      `  - ${cat.padEnd(9)} | n=${String(stats.count).padStart(2)} | avgDur=${(stats.durSum / stats.count).toFixed(2)}s | avgRate=${(stats.spsSum / stats.count).toFixed(2)} syll/s`
    );
  }
  if (failures.length > 0) {
    console.error(`[verify] FAILED (${failures.length}):\n  - ${failures.join('\n  - ')}`);
    return { ok: false, durations };
  }
  return { ok: true, durations };
}

function resolveInitialEngine(cli, env) {
  const requested = (cli.engine || env.TTS_ENGINE || 'auto').toLowerCase();
  const hasVieNeu = Boolean(env.VIENEU_PYTHON && existsSync(env.VIENEU_PYTHON));
  const hasVbee = Boolean(env.VBEE_APP_ID && env.VBEE_API_TOKEN);

  if (requested === 'auto') {
    if (hasVieNeu) return 'vieneu';
    if (hasVbee) return 'vbee';
    return 'edge';
  }
  if (['vbee', 'vieneu', 'edge'].includes(requested)) return requested;
  throw new Error(`Unsupported TTS engine: "${requested}". Use: auto | vieneu | vbee | edge`);
}

async function main() {
  const allJobs = buildJobs();
  const cli = parseCliArgs(process.argv.slice(2));
  const env = loadDotenv(ROOT);
  const manifestPath = resolve(AUDIO_ROOT, 'manifest.json');

  if (cli.verifyOnly) {
    const { ok } = await verifyAllClips(allJobs);
    process.exit(ok ? 0 : 1);
  }

  let engine = resolveInitialEngine(cli, env);
  const targetJobs = cli.only ? allJobs.filter((j) => cli.only.has(j.key)) : allJobs;
  if (targetJobs.length === 0) {
    throw new Error(`No clips matched --only=${[...(cli.only || [])].join(',')}`);
  }

  console.log(
    `Generating ${targetJobs.length}/${allJobs.length} preschool-paced Vietnamese phonics clips (engine=${engine})...`
  );

  let result;
  if (engine === 'vieneu') {
    result = await runVieNeuEngine(targetJobs, env, cli);
  } else if (engine === 'vbee') {
    try {
      result = await runVbeeEngine(targetJobs, env, cli);
    } catch (err) {
      if (err instanceof VbeeRejectionError && !cli.engineExplicit && env.VIENEU_PYTHON && existsSync(env.VIENEU_PYTHON)) {
        console.warn(`[vbee] Unavailable (${err.message}). Falling back to vieneu...`);
        engine = 'vieneu';
        result = await runVieNeuEngine(targetJobs, env, { ...cli, voice: null, speed: null });
      } else {
        throw err;
      }
    }
  } else {
    result = await runEdgeEngine(targetJobs);
  }

  const { ok, durations } = await verifyAllClips(allJobs);

  // Preserve primary engine metadata when doing surgical --only overrides
  let existingManifest = null;
  if (existsSync(manifestPath)) {
    try {
      existingManifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    } catch {
      existingManifest = null;
    }
  }

  const generatedAt = new Date().toISOString();
  const primaryEngine = cli.only && existingManifest?.engine ? existingManifest.engine : result.engineLabel;
  const primaryVoice = cli.only && existingManifest?.voice ? existingManifest.voice : result.voice;
  const overrides = cli.only ? { ...(existingManifest?.overrides || {}) } : {};
  if (cli.only) {
    for (const j of targetJobs) overrides[j.key] = result.engineLabel;
  }

  const version = sha1Hex(`${primaryEngine}|${primaryVoice}|${Object.keys(overrides).length}|${generatedAt}`).slice(0, 8);
  const manifest = {
    generatedAt,
    pipeline: PIPELINE_REV,
    engine: primaryEngine,
    voice: primaryVoice,
    speed: cli.only && existingManifest?.speed ? existingManifest.speed : result.speed,
    version,
    ...(Object.keys(overrides).length > 0 ? { overrides } : {}),
    durations,
    clips: {},
  };
  for (const job of allJobs) {
    manifest.clips[job.key] = `/audio/${job.key}.mp3?v=${version}`;
  }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

  console.log(
    `Manifest updated -> apps/web/public/audio/manifest.json | engine="${primaryEngine}" | version=${version} | synthesized=${result.synthCount}, cached=${result.cachedCount}`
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
