#!/usr/bin/env node
/**
 * Multi-engine Vietnamese phonics audio generator for Vần Vui (apps/web/public/audio/)
 * Supports:
 *   - vbee   : Vbee v1 REST API (VBEE_APP_ID, VBEE_API_TOKEN, VBEE_VOICE_CODE, VBEE_SPEED)
 *   - vieneu : Local VieNeu-TTS via VIENEU_PYTHON (single-process batch worker; presets & voice cloning)
 *   - edge   : Microsoft Neural vi-VN-HoaiMyNeural via `uvx edge-tts` (fallback macOS `say -v Linh`)
 *
 * Uses SHA-1 disk cache in `cache/tts-cache/` (gitignored) so re-runs cost 0 API credits / compute.
 * Normalizes output to compact mono 24kHz 64kbps MP3 and verifies all 135 clips with `ffprobe`.
 *
 * Usage:
 *   pnpm audio:gen -- --force
 *   pnpm audio:gen -- --engine=vbee --voice=hn_female_hermer_stor_48k-fhg --speed=0.9 --force
 *   pnpm audio:gen -- --engine=vieneu --voice="Ngọc Huyền" --force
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
  ['q', 'chữ cu'],
  ['r', 'chữ rờ'],
  ['s', 'chữ sờ'],
  ['t', 'chữ tờ'],
  ['u', 'chữ u'],
  ['uw', 'chữ ư'],
  ['v', 'chữ vờ'],
  ['x', 'chữ xờ'],
  ['y', 'i dài'],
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

const TONES = [
  ['ngang', 'thanh ngang. ba.'],
  ['huyen', 'dấu huyền. bà.'],
  ['sac', 'dấu sắc. bá.'],
  ['hoi', 'dấu hỏi. bả.'],
  ['nga', 'dấu ngã. bã.'],
  ['nang', 'dấu nặng. bạ.'],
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
  ['welcome', 'Chào mừng bé đến với Ngôi Làng Đánh Vần Vần Vui!'],
];

function buildJobs() {
  const jobs = [];
  for (const [id, text] of LETTERS) jobs.push({ key: `letters/${id}`, text });
  for (const [id, text] of DIGRAPHS) jobs.push({ key: `digraphs/${id}`, text });
  for (const [id, text] of TONES) jobs.push({ key: `tones/${id}`, text });
  for (const [slug, word, spellTts] of CORE_WORDS) {
    jobs.push({ key: `words/${slug}`, text: word });
    jobs.push({ key: `spell/${slug}`, text: spellTts });
  }
  for (const [id, text] of PRAISE) jobs.push({ key: `praise/${id}`, text });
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
    force: false,
    verifyOnly: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--force') {
      opts.force = true;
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

function cachePathFor(engine, voice, speed, refAudio, text) {
  const key = [engine, voice || '', Number(speed).toFixed(3), refAudio || '', text.trim()].join('|');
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

async function transcodeToMp3(inputPath, outPath, speedAtempo = null) {
  const ffmpegBin = process.env.FFMPEG_BIN || 'ffmpeg';
  const args = ['-y', '-loglevel', 'error', '-i', inputPath];
  if (
    speedAtempo !== null &&
    Number.isFinite(speedAtempo) &&
    speedAtempo >= 0.75 &&
    speedAtempo <= 1.25 &&
    Math.abs(speedAtempo - 1.0) > 0.005
  ) {
    args.push('-filter:a', `atempo=${speedAtempo.toFixed(3)}`);
  }
  args.push('-ac', '1', '-ar', '24000', '-b:a', '64k', outPath);
  await execFileAsync(ffmpegBin, args, { timeout: 30000 });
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

async function synthVbeeOnce(text, { appId, token, voice, speed }, cacheFile) {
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
    await sleep(1000);
    const poll = await vbeeFetchJson(`${VBEE_API}/${reqId}`, token);
    const result = poll?.result || {};
    if (result.status === 'SUCCESS' && result.audio_link) {
      const audioResp = await fetch(result.audio_link);
      if (!audioResp.ok) {
        throw new Error(`Vbee audio download HTTP ${audioResp.status}`);
      }
      const buf = Buffer.from(await audioResp.arrayBuffer());
      const tmpRaw = join(tmpdir(), `vanvui-vbee-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`);
      try {
        writeFileSync(tmpRaw, buf);
        mkdirSync(dirname(cacheFile), { recursive: true });
        await transcodeToMp3(tmpRaw, cacheFile);
      } finally {
        if (existsSync(tmpRaw)) rmSync(tmpRaw, { force: true });
      }
      return;
    }
    if (result.status === 'FAILURE') {
      throw new Error(`Vbee synthesis FAILURE for text "${text.slice(0, 40)}"`);
    }
  }
  throw new Error(`Vbee poll timeout for text "${text.slice(0, 40)}"`);
}

async function synthVbeeWithRetry(text, cfg, cacheFile) {
  const backoffs = [1500, 3000, 6000];
  let lastErr = null;
  for (let attempt = 0; attempt <= backoffs.length; attempt++) {
    try {
      await synthVbeeOnce(text, cfg, cacheFile);
      const info = await probeAudio(cacheFile);
      if (info.duration < 0.18 && !text.trim().endsWith('.')) {
        await synthVbeeOnce(`${text.trim()}.`, cfg, cacheFile);
      }
      return;
    } catch (err) {
      lastErr = err;
      if (err instanceof VbeeRejectionError) throw err;
      if (attempt < backoffs.length) {
        await sleep(backoffs[attempt]);
      }
    }
  }
  throw lastErr;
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
voice_id = cfg.get("voice") or "Ngọc Huyền"
if not ref_audio and voice_id and voice_id != "default":
    voice = tts.get_preset_voice(voice_id)

jobs = cfg["jobs"]
total = len(jobs)
for i, job in enumerate(jobs, 1):
    text = job["text"]
    wav_path = job["wavPath"]
    Path(wav_path).parent.mkdir(parents=True, exist_ok=True)
    if ref_audio:
        audio = tts.infer(text=text, ref_audio=ref_audio, denoise=True, temperature=0.5, silence_p=0.20)
    elif voice is not None:
        audio = tts.infer(text=text, voice=voice, temperature=0.5, silence_p=0.20)
    else:
        audio = tts.infer(text=text, temperature=0.5, silence_p=0.20)
    arr = np.asarray(audio)
    if arr.size == 0 or not np.isfinite(arr).all():
        raise RuntimeError(f"VieNeu produced invalid audio for {job['key']}")
    tts.save(arr, wav_path)
    if i % 15 == 0 or i == total:
        print(f"[vieneu] synthesized {i}/{total}", flush=True)
`;

async function synthVieNeuBatch(uncachedJobs, { pythonBin, voice, speed, refAudio }) {
  if (uncachedJobs.length === 0) return;
  const runId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const tmpDir = join(tmpdir(), `vanvui-vieneu-${runId}`);
  const specPath = join(tmpDir, 'jobs.json');
  mkdirSync(tmpDir, { recursive: true });

  let resolvedRef = refAudio || '';
  if (resolvedRef && !isAbsolute(resolvedRef)) {
    resolvedRef = resolve(ROOT, resolvedRef);
  }
  if (resolvedRef && !existsSync(resolvedRef)) {
    throw new Error(`VIENEU_REF_AUDIO not found: ${resolvedRef}`);
  }

  const pyJobs = uncachedJobs.map((j, idx) => ({
    key: j.key,
    text: j.text,
    wavPath: join(tmpDir, `${String(idx).padStart(4, '0')}.wav`),
    cachePath: j.cachePath,
  }));

  writeFileSync(
    specPath,
    JSON.stringify({ voice, ref_audio: resolvedRef, jobs: pyJobs }, null, 2),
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

    mkdirSync(CACHE_ROOT, { recursive: true });
    await runPool(pyJobs, 4, async (item) => {
      await transcodeToMp3(item.wavPath, item.cachePath, speed);
    });
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function canUseEdgeTts() {
  try {
    const testOut = join(tmpdir(), `vanvui-edge-test-${Date.now()}.mp3`);
    await execFileAsync(
      'uvx',
      ['edge-tts', '--voice', 'vi-VN-HoaiMyNeural', '--rate=-10%', '--text', 'chữ a', '--write-media', testOut],
      { timeout: 15000 }
    );
    const ok = existsSync(testOut) && statSync(testOut).size > 500;
    if (existsSync(testOut)) rmSync(testOut, { force: true });
    return ok;
  } catch {
    return false;
  }
}

async function synthEdge(text, outPath) {
  await execFileAsync(
    'uvx',
    ['edge-tts', '--voice', 'vi-VN-HoaiMyNeural', '--rate=-10%', '--text', text, '--write-media', outPath],
    { timeout: 25000 }
  );
}

async function synthMacSay(text, outPath) {
  const tmpAiff = join(tmpdir(), `vanvui-${Date.now()}-${Math.random().toString(36).slice(2)}.aiff`);
  try {
    await execFileAsync('say', ['-v', 'Linh', '-r', '155', '-o', tmpAiff, text], { timeout: 15000 });
    await transcodeToMp3(tmpAiff, outPath);
  } finally {
    if (existsSync(tmpAiff)) rmSync(tmpAiff, { force: true });
  }
}

async function verifyAllClips(jobs) {
  const failures = [];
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
      if (info.codec !== 'mp3') {
        failures.push(`${job.key}: unexpected codec "${info.codec}"`);
      } else if (info.size < 800) {
        failures.push(`${job.key}: file too small (${info.size} bytes)`);
      } else if (!Number.isFinite(info.duration) || info.duration < 0.2 || info.duration > 15.0) {
        failures.push(`${job.key}: out-of-range duration (${info.duration.toFixed(2)}s)`);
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
  if (failures.length > 0) {
    console.error(`[verify] FAILED (${failures.length}):\n  - ${failures.join('\n  - ')}`);
    return false;
  }
  return true;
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

async function runVbeeEngine(jobs, env, cli) {
  const appId = env.VBEE_APP_ID;
  const token = env.VBEE_API_TOKEN;
  if (!appId || !token) {
    throw new VbeeRejectionError('Missing VBEE_APP_ID or VBEE_API_TOKEN in .env');
  }
  const voice = cli.voice || env.VBEE_VOICE_CODE || 'hn_female_hermer_stor_48k-fhg';
  const speed = Number.isFinite(cli.speed) ? cli.speed : Number(env.VBEE_SPEED || 0.9);
  const cfg = { appId, token, voice, speed };

  mkdirSync(CACHE_ROOT, { recursive: true });
  let cachedCount = 0;
  let synthCount = 0;
  let completed = 0;

  // Preflight probe on clip #1 before fanning out
  const firstJob = jobs[0];
  const firstCache = cachePathFor('vbee', voice, speed, '', firstJob.text);
  if (existsSync(firstCache) && statSync(firstCache).size >= 800) {
    cachedCount += 1;
  } else {
    console.log(`[vbee] Preflight probe clip 1/${jobs.length} (${firstJob.key}) using voice=${voice} speed=${speed}...`);
    await synthVbeeWithRetry(firstJob.text, cfg, firstCache);
    synthCount += 1;
  }
  const firstOut = resolve(AUDIO_ROOT, `${firstJob.key}.mp3`);
  mkdirSync(dirname(firstOut), { recursive: true });
  copyFileSync(firstCache, firstOut);
  completed = 1;

  const remaining = jobs.slice(1);
  await runPool(remaining, 3, async (job) => {
    const cacheFile = cachePathFor('vbee', voice, speed, '', job.text);
    if (existsSync(cacheFile) && statSync(cacheFile).size >= 800) {
      cachedCount += 1;
    } else {
      await synthVbeeWithRetry(job.text, cfg, cacheFile);
      synthCount += 1;
    }
    const outPath = resolve(AUDIO_ROOT, `${job.key}.mp3`);
    mkdirSync(dirname(outPath), { recursive: true });
    copyFileSync(cacheFile, outPath);
    completed += 1;
    if (completed % 15 === 0 || completed === jobs.length) {
      console.log(`[vbee] progress ${completed}/${jobs.length} (synthesized=${synthCount}, cached=${cachedCount})`);
    }
  });

  return {
    engineLabel: `vbee (${voice})`,
    voice,
    speed,
    synthCount,
    cachedCount,
  };
}

async function runVieNeuEngine(jobs, env, cli) {
  const pythonBin = env.VIENEU_PYTHON || 'python3';
  const voice = cli.voice || env.VIENEU_VOICE || 'Ngọc Huyền';
  const speed = Number.isFinite(cli.speed) ? cli.speed : 1.0;
  const refAudio = cli.refAudio ?? env.VIENEU_REF_AUDIO ?? '';

  mkdirSync(CACHE_ROOT, { recursive: true });
  const uncached = [];
  let cachedCount = 0;

  for (const job of jobs) {
    const cachePath = cachePathFor('vieneu', voice, speed, refAudio, job.text);
    if (existsSync(cachePath) && statSync(cachePath).size >= 800) {
      cachedCount += 1;
    } else {
      uncached.push({ ...job, cachePath });
    }
  }

  console.log(
    `[vieneu] voice="${refAudio ? `clone:${refAudio}` : voice}" speed=${speed} | to synthesize=${uncached.length}, cached=${cachedCount}`
  );
  await synthVieNeuBatch(uncached, { pythonBin, voice, speed, refAudio });

  for (const job of jobs) {
    const cachePath = cachePathFor('vieneu', voice, speed, refAudio, job.text);
    const outPath = resolve(AUDIO_ROOT, `${job.key}.mp3`);
    mkdirSync(dirname(outPath), { recursive: true });
    copyFileSync(cachePath, outPath);
  }

  return {
    engineLabel: refAudio ? `vieneu (clone)` : `vieneu (${voice})`,
    voice: refAudio ? `clone:${refAudio}` : voice,
    speed,
    synthCount: uncached.length,
    cachedCount,
  };
}

async function runEdgeEngine(jobs) {
  const useEdge = await canUseEdgeTts();
  const voice = useEdge ? 'vi-VN-HoaiMyNeural' : 'Linh';
  const engineLabel = useEdge ? 'edge-tts (vi-VN-HoaiMyNeural)' : 'macOS say (Linh vi_VN) + ffmpeg';
  const speed = 0.9;

  mkdirSync(CACHE_ROOT, { recursive: true });
  let cachedCount = 0;
  let synthCount = 0;

  await runPool(jobs, useEdge ? 5 : 4, async (job) => {
    const cacheFile = cachePathFor('edge', voice, speed, '', job.text);
    if (existsSync(cacheFile) && statSync(cacheFile).size >= 800) {
      cachedCount += 1;
    } else {
      if (useEdge) {
        try {
          await synthEdge(job.text, cacheFile);
        } catch {
          await synthMacSay(job.text, cacheFile);
        }
      } else {
        await synthMacSay(job.text, cacheFile);
      }
      synthCount += 1;
    }
    const outPath = resolve(AUDIO_ROOT, `${job.key}.mp3`);
    mkdirSync(dirname(outPath), { recursive: true });
    copyFileSync(cacheFile, outPath);
  });

  return { engineLabel, voice, speed, synthCount, cachedCount };
}

async function main() {
  const jobs = buildJobs();
  const cli = parseCliArgs(process.argv.slice(2));
  const env = loadDotenv(ROOT);

  if (cli.verifyOnly) {
    const ok = await verifyAllClips(jobs);
    process.exit(ok ? 0 : 1);
  }

  let engine = resolveInitialEngine(cli, env);
  const manifestPath = resolve(AUDIO_ROOT, 'manifest.json');

  // If not --force, check if manifest already matches active engine+voice and all files exist
  if (!cli.force && existsSync(manifestPath)) {
    try {
      const existing = JSON.parse(readFileSync(manifestPath, 'utf8'));
      const desiredVoice =
        engine === 'vbee'
          ? cli.voice || env.VBEE_VOICE_CODE || 'hn_female_hermer_stor_48k-fhg'
          : engine === 'vieneu'
            ? cli.voice || env.VIENEU_VOICE || 'Ngọc Huyền'
            : 'vi-VN-HoaiMyNeural';
      if (
        existing.voice === desiredVoice &&
        String(existing.engine || '').startsWith(engine) &&
        Object.keys(existing.clips || {}).length === jobs.length
      ) {
        console.log(`Audio already up-to-date (${existing.engine}). Pass --force to rewrite.`);
        const ok = await verifyAllClips(jobs);
        process.exit(ok ? 0 : 1);
      }
    } catch {
      // Proceed to regenerate
    }
  }

  console.log(`Generating ${jobs.length} Vietnamese phonics clips (selected engine=${engine})...`);

  let result;
  if (engine === 'vbee') {
    try {
      result = await runVbeeEngine(jobs, env, cli);
    } catch (err) {
      if (err instanceof VbeeRejectionError && !cli.engineExplicit) {
        console.warn(`[vbee] Unavailable (${err.message}). Falling back automatically...`);
        if (env.VIENEU_PYTHON && existsSync(env.VIENEU_PYTHON)) {
          engine = 'vieneu';
          result = await runVieNeuEngine(jobs, env, { ...cli, voice: null, speed: null });
        } else {
          engine = 'edge';
          result = await runEdgeEngine(jobs);
        }
      } else {
        throw err;
      }
    }
  } else if (engine === 'vieneu') {
    result = await runVieNeuEngine(jobs, env, cli);
  } else {
    result = await runEdgeEngine(jobs);
  }

  const generatedAt = new Date().toISOString();
  const version = sha1Hex(`${result.engineLabel}|${result.voice}|${result.speed}|${generatedAt}`).slice(0, 8);
  const manifest = {
    generatedAt,
    engine: result.engineLabel,
    voice: result.voice,
    speed: result.speed,
    version,
    clips: {},
  };
  for (const job of jobs) {
    manifest.clips[job.key] = `/audio/${job.key}.mp3?v=${version}`;
  }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

  console.log(
    `Manifest updated -> apps/web/public/audio/manifest.json | engine="${result.engineLabel}" | version=${version} | synthesized=${result.synthCount}, cached=${result.cachedCount}`
  );

  const ok = await verifyAllClips(jobs);
  if (!ok) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
