#!/usr/bin/env node
/**
 * Clean 8-Voice A/B Audition Pack & 294-Clip Catalog Generator for Vần Vui
 *
 * Generates clean, un-mangled 96kbps MP3 audition clips (NO aggressive EQ, NO compressor)
 * across 4 local neural VieNeu-TTS voices + 4 Vbee voices + reference link to current v6 audio,
 * so the product owner can directly listen & pick the best voice per category at:
 *   http://localhost:5174/kiem-dinh-am-thanh
 *
 * Also writes `apps/web/public/audio/catalog.json` containing metadata + exact Vietnamese
 * text for all 294 live clips across all 8 categories.
 */

import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { buildJobs } from './generate-audio.mjs';

const execFileAsync = promisify(execFile);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const AUDIO_ROOT = resolve(ROOT, 'apps/web/public/audio');
const AUDITION_ROOT = resolve(ROOT, 'apps/web/public/audio-audition');
const VBEE_API = 'https://vbee.vn/api/v1/tts';

const BENCHMARK_SAMPLES = [
  {
    id: 'letter_a',
    label: 'Chữ cái thường',
    categoryKey: 'letters',
    displayText: 'chữ a',
    segments: ['chữ a'],
    pauseMs: 0,
    sliceLastSyllable: false,
    currentV6Key: 'letters/a',
  },
  {
    id: 'letter_o',
    label: 'Chữ cái o (test lỗi o/ô)',
    categoryKey: 'letters_o',
    displayText: 'chữ o',
    segments: ['chữ o'],
    pauseMs: 0,
    sliceLastSyllable: false,
    currentV6Key: 'letters/o',
  },
  {
    id: 'digraph_nh',
    label: 'Phụ âm ghép',
    categoryKey: 'digraphs',
    displayText: 'âm nhờ',
    segments: ['âm nhờ'],
    pauseMs: 0,
    sliceLastSyllable: false,
    currentV6Key: 'digraphs/nh',
  },
  {
    id: 'tone_hoi',
    label: '6 Thanh điệu (Dấu hỏi)',
    categoryKey: 'tones',
    displayText: 'Dấu hỏi. Bờ a ba hỏi bả.',
    segments: ['Dấu hỏi', 'Bờ a ba hỏi bả'],
    pauseMs: 340,
    sliceLastSyllable: false,
    currentV6Key: 'tones/hoi',
  },
  {
    id: 'word_ba_huyen',
    label: 'Từ đơn thuần ("bà")',
    categoryKey: 'words',
    displayText: 'bà',
    segments: ['tiếng bà.'],
    pauseMs: 0,
    sliceLastSyllable: true,
    currentV6Key: 'words/ba-huyen',
  },
  {
    id: 'spell_bo',
    label: 'Đánh vần bài học ("bò")',
    categoryKey: 'spell',
    displayText: 'Bờ o bo. Huyền bò.',
    segments: ['Bờ o bo', 'Huyền bò'],
    pauseMs: 360,
    sliceLastSyllable: false,
    currentV6Key: 'spell/bo-huyen',
  },
  {
    id: 'praise_great',
    label: 'Lời khen / Cổ vũ bé',
    categoryKey: 'praise',
    displayText: 'Oa! Giỏi quá bé ơi! Hoan hô bé!',
    segments: ['Oa! Giỏi quá bé ơi! Hoan hô bé!'],
    pauseMs: 0,
    sliceLastSyllable: false,
    isPraise: true,
    currentV6Key: 'praise/great',
  },
];

const VIENEU_CANDIDATES = [
  {
    id: 'vieneu-trucly',
    engine: 'vieneu',
    voiceCode: 'Trúc Ly',
    label: 'VieNeu · Trúc Ly',
    badge: 'VieNeu local',
    accent: 'Bắc',
    note: 'Giọng gốc bản cũ v5 — Nữ tự nhiên, không EQ/nén (0.90x)',
    teacherAtempo: 0.9,
    praiseAtempo: 0.96,
  },
  {
    id: 'vieneu-ngoclinh',
    engine: 'vieneu',
    voiceCode: 'Ngọc Linh',
    label: 'VieNeu · Ngọc Linh',
    badge: 'VieNeu local',
    accent: 'Bắc',
    note: 'Nữ Bắc kể chuyện — nhẹ nhàng, tự nhiên (0.90x)',
    teacherAtempo: 0.9,
    praiseAtempo: 0.96,
  },
  {
    id: 'vieneu-quynhanh',
    engine: 'vieneu',
    voiceCode: 'Quỳnh Anh',
    label: 'VieNeu · Quỳnh Anh',
    badge: 'VieNeu local',
    accent: 'Bắc',
    note: 'Nữ Bắc đọc truyện — rõ nét, truyền cảm (0.90x)',
    teacherAtempo: 0.9,
    praiseAtempo: 0.96,
  },
  {
    id: 'vieneu-myduyen',
    engine: 'vieneu',
    voiceCode: 'Mỹ Duyên',
    label: 'VieNeu · Mỹ Duyên',
    badge: 'VieNeu local',
    accent: 'Nam',
    note: 'Nữ Nam đọc truyện — ấm áp, gần gũi (0.90x)',
    teacherAtempo: 0.9,
    praiseAtempo: 0.96,
  },
];

const VBEE_CANDIDATES = [
  {
    id: 'vbee-ngochuyen-2',
    engine: 'vbee',
    voiceCode: 'hn_female_ngochuyen_full_24k-st',
    fallbackCode: 'hn_female_ngochuyen_full_48k-fhg',
    label: 'Vbee 2.0 · Ngọc Huyền 2.0',
    fallbackLabel: 'Vbee · Ngọc Huyền (44.1kHz)',
    badge: 'Vbee 2.0',
    fallbackBadge: 'Vbee 44k',
    accent: 'Bắc',
    note: 'Model Vbee 2.0 nhấn nhá tự nhiên như người thật (0.90x mộc)',
    fallbackNote: 'Vbee 44.1kHz bản chuẩn rõ nét, mộc không EQ/nén (0.90x)',
    teacherSpeed: 0.9,
    praiseSpeed: 0.96,
  },
  {
    id: 'vbee-thanhmai-pro',
    engine: 'vbee',
    voiceCode: 'sg_female_thanhmai_yt_24k-pre',
    fallbackCode: 'sg_female_tuongvy_call_44k-fhg',
    label: 'Vbee Pro · Thanh Mai Pro',
    fallbackLabel: 'Vbee · Tường Vy (SG)',
    badge: 'Vbee Pro',
    fallbackBadge: 'Vbee',
    accent: 'Nam',
    note: 'Model Pro Nữ Miền Nam ấm áp, mượt mà (0.90x mộc)',
    fallbackNote: 'Nữ Miền Nam thân thiện hướng dẫn/kể chuyện (0.90x mộc)',
    teacherSpeed: 0.9,
    praiseSpeed: 0.96,
  },
  {
    id: 'vbee-ngoclan-raw',
    engine: 'vbee',
    voiceCode: 'hn_female_hermer_stor_48k-fhg',
    label: 'Vbee · Ngọc Lan (mộc 0.90x)',
    badge: 'Vbee mộc',
    accent: 'Bắc',
    note: 'Cùng giọng v6 nhưng tốc độ 0.90x và KHÔNG EQ/nén để đối chiếu',
    teacherSpeed: 0.9,
    praiseSpeed: 0.95,
  },
  {
    id: 'vbee-nganha-raw',
    engine: 'vbee',
    voiceCode: 'hn_female_nganha_child_22k-vc',
    label: 'Vbee · Bé Ngân Hà (trẻ em mộc)',
    badge: 'Vbee trẻ em',
    accent: 'Bắc',
    note: 'Giọng bé gái mộc 0.96x KHÔNG EQ/nén để đối chiếu',
    teacherSpeed: 0.92,
    praiseSpeed: 0.96,
  },
];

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

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function probeDuration(filePath) {
  const ffprobeBin = process.env.FFPROBE_BIN || 'ffprobe';
  const { stdout } = await execFileAsync(
    ffprobeBin,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', filePath],
    { timeout: 15000 }
  );
  return Number(Number(stdout.trim() || 0).toFixed(2));
}

const CLEAN_SLICE_PY = `
import subprocess, sys, wave, numpy as np
from pathlib import Path

in_audio, out_mp3, atempo_s, pad_ms_s, ffmpeg_bin = sys.argv[1:6]
atempo = float(atempo_s)
pad_ms = int(pad_ms_s)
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
        mask = (t >= t0 + span * 0.36) & (t <= t0 + span * 0.64)
        idxs = np.where(mask)[0]
        cut_t = float(t[idxs[int(np.argmin(rms_s[idxs]))]]) if len(idxs) else (t0 + span * 0.45)
    else:
        cut_t = 0.0

    filters = [
        "afade=t=in:st=0:d=0.010",
        "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.01:stop_periods=-1:stop_threshold=-45dB:stop_silence=0.08",
    ]
    if 0.72 <= atempo <= 1.25 and abs(atempo - 1.0) > 0.005:
        filters.append(f"atempo={atempo:.3f}")
    filters.append(f"adelay={pad_ms}|{pad_ms}")
    filters.append(f"apad=pad_dur={pad_ms / 1000.0:.3f}")
    filters.append("alimiter=limit=0.89:attack=5:release=50")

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

async function assembleCleanMp3(segPaths, outMp3, { atempo = 1.0, pauseMs = 0, padMs = 80 }) {
  const ffmpegBin = process.env.FFMPEG_BIN || 'ffmpeg';
  const workDir = join(tmpdir(), `vanvui-aud-asm-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  mkdirSync(workDir, { recursive: true });
  try {
    const cleanWavs = [];
    for (let i = 0; i < segPaths.length; i++) {
      const dst = join(workDir, `seg_${i}.wav`);
      const filters = [
        'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.03:stop_periods=-1:stop_threshold=-48dB:stop_silence=0.08',
      ];
      if (Number.isFinite(atempo) && atempo >= 0.72 && atempo <= 1.25 && Math.abs(atempo - 1.0) > 0.005) {
        filters.push(`atempo=${atempo.toFixed(3)}`);
      }
      filters.push('alimiter=limit=0.89:attack=5:release=50');
      await execFileAsync(
        ffmpegBin,
        ['-y', '-loglevel', 'error', '-i', segPaths[i], '-af', filters.join(','), '-ac', '1', '-ar', '24000', dst],
        { timeout: 30000 }
      );
      cleanWavs.push(dst);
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

    const seq = [padWav];
    for (let i = 0; i < cleanWavs.length; i++) {
      seq.push(cleanWavs[i]);
      if (i < cleanWavs.length - 1 && pauseWav) seq.push(pauseWav);
    }
    seq.push(padWav);

    const args = ['-y', '-loglevel', 'error'];
    for (const s of seq) args.push('-i', s);
    const fc = `${seq.map((_, i) => `[${i}:a]`).join('')}concat=n=${seq.length}:v=0:a=1[out]`;
    mkdirSync(dirname(outMp3), { recursive: true });
    args.push('-filter_complex', fc, '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', '96k', outMp3);
    await execFileAsync(ffmpegBin, args, { timeout: 30000 });
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

async function synthVbeeSegment(text, { appId, token, voiceCode, speed }, outPath) {
  const resp = await fetch(VBEE_API, {
    method: 'POST',
    signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      app_id: appId,
      callback_url: 'https://example.com/vbee-callback',
      input_text: text,
      voice_code: voiceCode,
      audio_type: 'mp3',
      bitrate: 128,
      speed_rate: String(speed),
    }),
  });
  const res = await resp.json().catch(() => ({}));
  if (!resp.ok || res?.status !== 1 || !res?.result?.request_id) {
    const msg = res?.error_message || res?.message || `HTTP ${resp.status}`;
    const err = new Error(`Vbee rejected ${voiceCode}: ${msg}`);
    err.vbeeRejected = true;
    throw err;
  }
  const reqId = res.result.request_id;
  for (let i = 0; i < 30; i++) {
    await sleep(800);
    const pr = await fetch(`${VBEE_API}/${reqId}`, {
      signal: AbortSignal.timeout(15000),
      headers: { Authorization: `Bearer ${token}` },
    });
    const pj = await pr.json().catch(() => ({}));
    const r = pj?.result || {};
    if (r.status === 'SUCCESS' && r.audio_link) {
      const ar = await fetch(r.audio_link, { signal: AbortSignal.timeout(15000) });
      if (!ar.ok) throw new Error(`Vbee download HTTP ${ar.status}`);
      writeFileSync(outPath, Buffer.from(await ar.arrayBuffer()));
      return;
    }
    if (r.status === 'FAILURE') throw new Error(`Vbee FAILURE for ${voiceCode}`);
  }
  throw new Error(`Vbee timeout for ${voiceCode}`);
}

const VIENEU_AUDITION_PY = `
import json, sys, warnings
from pathlib import Path
import numpy as np

warnings.filterwarnings("ignore")
spec_path = Path(sys.argv[1])
cfg = json.loads(spec_path.read_text(encoding="utf-8"))

from vieneu import Vieneu
tts = Vieneu()

results = {}
for cand in cfg["candidates"]:
    cid = cand["id"]
    vname = cand["voiceCode"]
    try:
        voice = tts.get_preset_voice(vname)
    except Exception as e:
        print(f"[vieneu] SKIP {cid} ({vname}): {e}", flush=True)
        results[cid] = {"ok": False, "error": str(e)}
        continue
    for task in cand["tasks"]:
        wav_path = task["wavPath"]
        Path(wav_path).parent.mkdir(parents=True, exist_ok=True)
        audio = tts.infer(
            text=task["text"],
            voice=voice,
            temperature=0.30,
            top_k=15,
            repetition_penalty=1.35,
            silence_p=0.18,
        )
        arr = np.asarray(audio)
        if arr.size == 0 or not np.isfinite(arr).all():
            raise RuntimeError(f"Invalid audio for {cid}/{task['sampleId']}")
        tts.save(arr, wav_path)
    print(f"[vieneu] rendered {cid} ({vname})", flush=True)
    results[cid] = {"ok": True}

Path(cfg["resultPath"]).write_text(json.dumps(results), encoding="utf-8")
`;

function writeLiveCatalogJson() {
  const jobs = buildJobs();
  const categoriesOrder = [
    { id: 'letters', label: 'Chữ cái' },
    { id: 'digraphs', label: 'Phụ âm ghép' },
    { id: 'tones', label: '6 Thanh điệu' },
    { id: 'words', label: 'Từ đơn thuần' },
    { id: 'spell', label: 'Đánh vần bài học' },
    { id: 'tone-spell', label: 'Sân chơi thanh điệu' },
    { id: 'rimes', label: 'Vần SGK' },
    { id: 'readings', label: 'Tập đọc, Thơ & Câu đố SGK' },
    { id: 'praise', label: 'Lời khen & Gà Nắng' },
  ];
  const counts = {};
  for (const j of jobs) counts[j.category] = (counts[j.category] || 0) + 1;
  const catalog = {
    generatedAt: new Date().toISOString(),
    total: jobs.length,
    categories: categoriesOrder.map((c) => ({ ...c, count: counts[c.id] || 0 })),
    items: jobs.map((j) => ({
      key: j.key,
      category: j.category,
      role: j.role || 'teacher',
      text: j.category === 'words' ? j.rawWord : j.text,
      rawWord: j.rawWord || null,
      rawRime: j.rawRime || null,
      segments: j.segments,
    })),
  };
  const outPath = resolve(AUDIO_ROOT, 'catalog.json');
  writeFileSync(outPath, JSON.stringify(catalog, null, 2), 'utf8');
  console.log(`[catalog] Wrote ${jobs.length} clip definitions -> apps/web/public/audio/catalog.json`);
}

async function generateVieNeuAuditions(env, pythonBin) {
  if (!pythonBin || !existsSync(pythonBin)) {
    console.warn('[vieneu] VIENEU_PYTHON not found — skipping local VieNeu candidates');
    return [];
  }
  const renderedVoices = [];
  const missingCands = [];
  for (const cand of VIENEU_CANDIDATES) {
    const allPresent = BENCHMARK_SAMPLES.every((s) => {
      const p = resolve(AUDITION_ROOT, cand.id, `${s.id}.mp3`);
      return existsSync(p) && statSync(p).size >= 800;
    });
    if (allPresent) {
      const clips = {};
      const durations = {};
      for (const s of BENCHMARK_SAMPLES) {
        const p = resolve(AUDITION_ROOT, cand.id, `${s.id}.mp3`);
        clips[s.id] = `/audio-audition/${cand.id}/${s.id}.mp3`;
        durations[s.id] = await probeDuration(p);
      }
      renderedVoices.push({
        id: cand.id,
        engine: cand.engine,
        voiceCode: cand.voiceCode,
        label: cand.label,
        badge: cand.badge,
        accent: cand.accent,
        note: cand.note,
        clips,
        durations,
      });
      console.log(`[vieneu] reused cached ${cand.id} (${cand.voiceCode})`);
    } else {
      missingCands.push(cand);
    }
  }
  if (missingCands.length === 0) return renderedVoices;

  const workDir = join(tmpdir(), `vanvui-aud-vn-${Date.now()}`);
  mkdirSync(workDir, { recursive: true });
  const specPath = join(workDir, 'spec.json');
  const resultPath = join(workDir, 'result.json');
  const ffmpegBin = process.env.FFMPEG_BIN || 'ffmpeg';

  const pyCandidates = missingCands.map((cand) => {
    const tasks = [];
    for (const sample of BENCHMARK_SAMPLES) {
      for (let s = 0; s < sample.segments.length; s++) {
        tasks.push({
          sampleId: sample.id,
          segIdx: s,
          text: sample.segments[s],
          wavPath: join(workDir, cand.id, `${sample.id}_s${s}.wav`),
        });
      }
    }
    return { ...cand, tasks };
  });

  writeFileSync(specPath, JSON.stringify({ candidates: pyCandidates, resultPath }, null, 2), 'utf8');

  try {
    const { stdout, stderr } = await execFileAsync(pythonBin, ['-c', VIENEU_AUDITION_PY, specPath], {
      timeout: 300000,
      maxBuffer: 10 * 1024 * 1024,
    });
    if (stdout.trim()) console.log(stdout.trim());
    if (stderr.trim()) {
      const cleanErr = stderr
        .split('\n')
        .filter((l) => !l.includes('RuntimeWarning') && !l.includes('HF Hub') && l.trim())
        .join('\n');
      if (cleanErr) console.warn(cleanErr);
    }

    const resMap = existsSync(resultPath) ? JSON.parse(readFileSync(resultPath, 'utf8')) : {};
    for (const cand of missingCands) {
      if (!resMap[cand.id]?.ok) continue;
      const clips = {};
      const durations = {};
      for (const sample of BENCHMARK_SAMPLES) {
        const segWavs = sample.segments.map((_, s) => join(workDir, cand.id, `${sample.id}_s${s}.wav`));
        const outMp3 = resolve(AUDITION_ROOT, cand.id, `${sample.id}.mp3`);
        const atempo = sample.isPraise ? cand.praiseAtempo : cand.teacherAtempo;
        if (sample.sliceLastSyllable && segWavs.length === 1) {
          await execFileAsync(
            pythonBin,
            ['-c', CLEAN_SLICE_PY, segWavs[0], outMp3, String(atempo), '80', ffmpegBin],
            { timeout: 30000 }
          );
        } else {
          await assembleCleanMp3(segWavs, outMp3, { atempo, pauseMs: sample.pauseMs, padMs: 80 });
        }
        clips[sample.id] = `/audio-audition/${cand.id}/${sample.id}.mp3`;
        durations[sample.id] = await probeDuration(outMp3);
      }
      renderedVoices.push({
        id: cand.id,
        engine: cand.engine,
        voiceCode: cand.voiceCode,
        label: cand.label,
        badge: cand.badge,
        accent: cand.accent,
        note: cand.note,
        clips,
        durations,
      });
    }
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }

  return renderedVoices;
}

async function generateVbeeAuditions(env, pythonBin) {
  const appId = env.VBEE_APP_ID;
  const token = env.VBEE_API_TOKEN;
  if (!appId || !token) {
    console.warn('[vbee] Missing VBEE credentials — skipping Vbee candidates');
    return [];
  }

  const ffmpegBin = process.env.FFMPEG_BIN || 'ffmpeg';
  const renderedVoices = [];

  for (const cand of VBEE_CANDIDATES) {
    const allPresent = BENCHMARK_SAMPLES.every((s) => {
      const p = resolve(AUDITION_ROOT, cand.id, `${s.id}.mp3`);
      return existsSync(p) && statSync(p).size >= 800;
    });
    if (allPresent) {
      const clips = {};
      const durations = {};
      for (const s of BENCHMARK_SAMPLES) {
        const p = resolve(AUDITION_ROOT, cand.id, `${s.id}.mp3`);
        clips[s.id] = `/audio-audition/${cand.id}/${s.id}.mp3`;
        durations[s.id] = await probeDuration(p);
      }
      renderedVoices.push({
        id: cand.id,
        engine: 'vbee',
        voiceCode: cand.voiceCode,
        label: cand.label,
        badge: cand.badge,
        accent: cand.accent,
        note: cand.note,
        clips,
        durations,
      });
      console.log(`[vbee] reused cached ${cand.id} (${cand.voiceCode})`);
      continue;
    }

    let activeCode = cand.voiceCode;
    let activeLabel = cand.label;
    let activeBadge = cand.badge;
    let activeNote = cand.note;
    let succeeded = false;

    for (let tryFallback = 0; tryFallback < 2; tryFallback++) {
      const workDir = join(tmpdir(), `vanvui-aud-vb-${cand.id}-${Date.now()}`);
      mkdirSync(workDir, { recursive: true });
      try {
        const clips = {};
        const durations = {};
        for (const sample of BENCHMARK_SAMPLES) {
          const speed = sample.isPraise ? cand.praiseSpeed : cand.teacherSpeed;
          const segFiles = [];
          for (let s = 0; s < sample.segments.length; s++) {
            const rawMp3 = join(workDir, `${sample.id}_s${s}.mp3`);
            await synthVbeeSegment(sample.segments[s], { appId, token, voiceCode: activeCode, speed }, rawMp3);
            segFiles.push(rawMp3);
          }
          const outMp3 = resolve(AUDITION_ROOT, cand.id, `${sample.id}.mp3`);
          if (sample.sliceLastSyllable && segFiles.length === 1) {
            await execFileAsync(
              pythonBin,
              ['-c', CLEAN_SLICE_PY, segFiles[0], outMp3, '1.0', '80', ffmpegBin],
              { timeout: 30000 }
            );
          } else {
            await assembleCleanMp3(segFiles, outMp3, { atempo: 1.0, pauseMs: sample.pauseMs, padMs: 80 });
          }
          clips[sample.id] = `/audio-audition/${cand.id}/${sample.id}.mp3`;
          durations[sample.id] = await probeDuration(outMp3);
        }
        renderedVoices.push({
          id: cand.id,
          engine: 'vbee',
          voiceCode: activeCode,
          label: activeLabel,
          badge: activeBadge,
          accent: cand.accent,
          note: activeNote,
          clips,
          durations,
        });
        console.log(`[vbee] rendered ${cand.id} (${activeCode})`);
        succeeded = true;
        break;
      } catch (err) {
        if (tryFallback === 0 && cand.fallbackCode) {
          console.warn(`[vbee] ${activeCode} unavailable (${err.message}); falling back to ${cand.fallbackCode}...`);
          activeCode = cand.fallbackCode;
          activeLabel = cand.fallbackLabel || activeLabel;
          activeBadge = cand.fallbackBadge || activeBadge;
          activeNote = cand.fallbackNote || activeNote;
        } else {
          console.warn(`[vbee] SKIP ${cand.id}: ${err.message}`);
          break;
        }
      } finally {
        rmSync(workDir, { recursive: true, force: true });
      }
    }
    if (!succeeded) {
      console.warn(`[vbee] Could not render ${cand.id}`);
    }
  }

  return renderedVoices;
}

async function main() {
  const env = loadDotenv(ROOT);
  const pythonBin = env.VIENEU_PYTHON && existsSync(env.VIENEU_PYTHON) ? env.VIENEU_PYTHON : 'python3';

  mkdirSync(AUDITION_ROOT, { recursive: true });
  writeLiveCatalogJson();

  const [vieneuVoices, vbeeVoices] = await Promise.all([
    generateVieNeuAuditions(env, pythonBin),
    generateVbeeAuditions(env, pythonBin),
  ]);

  let currentManifest = null;
  const liveManifestPath = resolve(AUDIO_ROOT, 'manifest.json');
  if (existsSync(liveManifestPath)) {
    try {
      currentManifest = JSON.parse(readFileSync(liveManifestPath, 'utf8'));
    } catch {
      currentManifest = null;
    }
  }

  const currentV6Clips = {};
  const currentV6Durations = {};
  for (const sample of BENCHMARK_SAMPLES) {
    const key = sample.currentV6Key;
    currentV6Clips[sample.id] = currentManifest?.clips?.[key] || `/audio/${key}.mp3`;
    currentV6Durations[sample.id] = currentManifest?.durations?.[key] || 0;
  }

  const voices = [
    ...vieneuVoices,
    ...vbeeVoices,
    {
      id: 'current-live',
      engine: 'current',
      voiceCode: currentManifest?.voice || 'live-current',
      label: `Bản đang chạy (${currentManifest?.pipeline || 'live'})`,
      badge: 'Đang chạy',
      accent: 'Bắc + Nam',
      note: currentManifest?.voice || 'Bộ giọng đang phát trực tiếp trên ứng dụng',
      clips: currentV6Clips,
      durations: currentV6Durations,
    },
  ];

  const auditionManifest = {
    generatedAt: new Date().toISOString(),
    samples: BENCHMARK_SAMPLES.map(({ id, label, categoryKey, displayText, isPraise }) => ({
      id,
      label,
      categoryKey,
      displayText,
      isPraise: Boolean(isPraise),
    })),
    voices,
  };

  const manifestOut = resolve(AUDITION_ROOT, 'audition-manifest.json');
  writeFileSync(manifestOut, JSON.stringify(auditionManifest, null, 2), 'utf8');

  let fileCount = 0;
  for (const v of voices) {
    if (v.engine === 'current') continue;
    for (const s of BENCHMARK_SAMPLES) {
      const p = resolve(AUDITION_ROOT, v.id, `${s.id}.mp3`);
      if (!existsSync(p) || statSync(p).size < 800) {
        throw new Error(`Invalid audition MP3: ${p}`);
      }
      fileCount += 1;
    }
  }

  console.log(
    `[audition] Ready: ${voices.length} voices (${fileCount} clean 96kbps MP3s + current-v6 ref) -> apps/web/public/audio-audition/audition-manifest.json`
  );
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
