#!/usr/bin/env node
/**
 * Generates compact Vietnamese phonics MP3 clips for Vần Vui (apps/web/public/audio/)
 * Uses Microsoft Neural Vietnamese voice (`vi-VN-HoaiMyNeural` via `uvx edge-tts`)
 * with automatic fallback to macOS `say -v Linh` + `ffmpeg` (48kbps mono 24kHz MP3).
 *
 * Output:
 *   apps/web/public/audio/{letters,digraphs,tones,words,spell,praise}/*.mp3
 *   apps/web/public/audio/manifest.json
 */

import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const AUDIO_ROOT = resolve(ROOT, 'apps/web/public/audio');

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
    await execFileAsync(
      'ffmpeg',
      ['-y', '-loglevel', 'error', '-i', tmpAiff, '-ac', '1', '-ar', '24000', '-b:a', '48k', outPath],
      { timeout: 15000 }
    );
  } finally {
    if (existsSync(tmpAiff)) rmSync(tmpAiff, { force: true });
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
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
}

async function main() {
  const jobs = [];
  for (const [id, text] of LETTERS) jobs.push({ key: `letters/${id}`, text });
  for (const [id, text] of DIGRAPHS) jobs.push({ key: `digraphs/${id}`, text });
  for (const [id, text] of TONES) jobs.push({ key: `tones/${id}`, text });
  for (const [slug, word, spellTts] of CORE_WORDS) {
    jobs.push({ key: `words/${slug}`, text: word });
    jobs.push({ key: `spell/${slug}`, text: spellTts });
  }
  for (const [id, text] of PRAISE) jobs.push({ key: `praise/${id}`, text });

  const useEdge = await canUseEdgeTts();
  const engineName = useEdge ? 'edge-tts (vi-VN-HoaiMyNeural)' : 'macOS say (Linh vi_VN) + ffmpeg';
  console.log(`Synthesizing ${jobs.length} Vietnamese phonics clips using: ${engineName}`);

  let completed = 0;
  let totalBytes = 0;
  const manifest = {
    generatedAt: new Date().toISOString(),
    engine: engineName,
    clips: {},
  };

  await runPool(jobs, useEdge ? 5 : 4, async (job) => {
    const outPath = resolve(AUDIO_ROOT, `${job.key}.mp3`);
    mkdirSync(dirname(outPath), { recursive: true });
    if (!existsSync(outPath) || statSync(outPath).size < 400) {
      if (useEdge) {
        try {
          await synthEdge(job.text, outPath);
        } catch {
          await synthMacSay(job.text, outPath);
        }
      } else {
        await synthMacSay(job.text, outPath);
      }
    }
    const bytes = statSync(outPath).size;
    totalBytes += bytes;
    manifest.clips[job.key] = `/audio/${job.key}.mp3`;
    completed += 1;
  });

  writeFileSync(resolve(AUDIO_ROOT, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log(
    `Done! Generated ${completed} clips (${(totalBytes / (1024 * 1024)).toFixed(2)} MB total) -> apps/web/public/audio/manifest.json`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
