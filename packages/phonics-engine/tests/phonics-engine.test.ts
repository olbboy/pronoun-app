import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  MORAL_LESSONS,
  READING_PASSAGES,
  SGK_125_LESSONS,
  SGK_SECTIONS,
  SPELLING_DRILLS,
  STORY_TALES,
  SYNTHESIS_MATRICES,
  TAP_DOC_36_PASSAGES,
  TONE_PLAYGROUND_BASES,
  WORD_BANK,
  applyToneToSyllable,
  blendSyllable,
  buildMoralLessonAudioScript,
  buildStoryTaleAudioScript,
  computeNextMastery,
  findLessonById,
  findSgkLessonByNumber,
  generateLessonExercises,
  getCurriculumStages,
  getDigraphCatalog,
  getLetterCatalog,
  getRimeAudioKey,
  getRimeCatalog,
  getSpellAudioKeyForWord,
  getToneCatalog,
  getTonePlaygroundExtraSyllables,
  searchSgkLessons,
  spellRime,
  spellSyllable,
  toRimeAudioSlug,
  tokenizeVietnameseLine,
} from '../src/index.ts';

describe('@vanvui/phonics-engine — SGK Tiếng Việt 1 GDPT 2018 Seam', () => {
  it('exposes exactly 29 letters, 11 digraphs, 6 tones, and 115+ rimes', () => {
    const letters = getLetterCatalog();
    expect(letters).toHaveLength(29);
    expect(getDigraphCatalog()).toHaveLength(11);
    expect(getToneCatalog()).toHaveLength(6);
    expect(getRimeCatalog().length).toBeGreaterThanOrEqual(115);

    const q = letters.find((l) => l.id === 'q');
    const y = letters.find((l) => l.id === 'y');
    expect(q?.phoneme).toBe('quờ');
    expect(q?.isolatedSpeech).toBe('chữ quờ');
    expect(y?.phoneme).toBe('i');
    expect(y?.isolatedSpeech).toBe('chữ i dài');
  });

  it('spells simple syllables and tones using pedagogical phonemes (not letter names)', () => {
    expect(spellSyllable('dê').ttsText).toBe('dờ ê dê.');
    expect(spellSyllable('bò').ttsText).toBe('bờ o bo. huyền bò.');
    expect(spellSyllable('cá').ttsText).toBe('cờ a ca. sắc cá.');
    expect(spellSyllable('chó').ttsText).toBe('chờ o cho. sắc chó.');
  });

  it('spells compound rimes and checked syllables with sắc on rime and toneless base', () => {
    expect(spellSyllable('mướp').ttsText).toBe('ư ơ pờ ướp. mờ ướp mướp. sắc mướp.');
    expect(spellSyllable('bước').ttsText).toBe('ư ơ cờ ước. bờ ước bước. sắc bước.');
    expect(spellSyllable('cặp').ttsText).toBe('á pờ ắp. cờ ắp cắp. nặng cặp.');
    expect(spellSyllable('hồng').ttsText).toBe('ô ngờ ông. hờ ông hông. huyền hồng.');
    expect(spellSyllable('chuông').ttsText).toBe('u ô ngờ uông. chờ uông chuông.');
  });

  it('handles mandatory gi + i / iê orthographic elision rules', () => {
    expect(spellSyllable('giếng').ttsText).toBe('i ê ngờ iêng. giờ iêng giêng. sắc giếng.');
    expect(spellSyllable('giết').ttsText).toBe('i ê tờ iết. giờ iết giết. sắc giết.');
    expect(spellSyllable('giếc').ttsText).toBe('i ê cờ iếc. giờ iếc giếc. sắc giếc.');
    expect(spellSyllable('gì').ttsText).toBe('giờ i gi. huyền gì.');
    expect(spellSyllable('gìn').ttsText).toBe('i nờ in. giờ in gin. huyền gìn.');
    expect(spellSyllable('giữ').ttsText).toBe('giờ ư giư. ngã giữ.');
  });

  it('handles qu, k, gh, ngh orthographic rules accurately', () => {
    expect(spellSyllable('quạt').ttsText).toBe('a tờ át. quờ át quát. nặng quạt.');
    expect(spellSyllable('quê').ttsText).toBe('quờ ê quê.');
    expect(spellSyllable('quyển').ttsText).toBe('u i ê nờ uyên. quờ uyên quyên. hỏi quyển.');
    expect(spellSyllable('kiến').ttsText).toBe('i ê nờ iên. ca iên kiên. sắc kiến.');
    expect(spellSyllable('ghế').ttsText).toBe('gờ ê ghê. sắc ghế.');
    expect(spellSyllable('nghệ').ttsText).toBe('ngờ ê nghê. nặng nghệ.');
  });

  it('handles onsetless syllables and rime spelling directly', () => {
    expect(spellSyllable('yên').ttsText).toBe('i ê nờ yên.');
    expect(spellSyllable('áo').ttsText).toBe('a o ao. sắc áo.');
    expect(spellRime('ươp').ttsText).toBe('ư ơ pờ ướp.');
    expect(spellRime('ong').ttsText).toBe('o ngờ ong.');
    expect(spellRime('uyêt').ttsText).toBe('u i ê tờ uyết.');
    expect(spellRime('ach').ttsText).toBe('a chờ ách.');
  });

  it('places modern SGK tones accurately on diphthongs and glides (kiểu mới) and parses both old/new spellings', () => {
    expect(applyToneToSyllable('hoa', 'huyen')).toBe('hoà');
    expect(applyToneToSyllable('khoe', 'hoi')).toBe('khoẻ');
    expect(applyToneToSyllable('thuy', 'hoi')).toBe('thuỷ');
    expect(applyToneToSyllable('bươi', 'hoi')).toBe('bưởi');
    expect(applyToneToSyllable('chuôi', 'sac')).toBe('chuối');
    expect(applyToneToSyllable('quyên', 'hoi')).toBe('quyển');
    // Both old and new spelling inputs decompose identically for parents
    expect(spellSyllable('hòa').rime).toBe('oa');
    expect(spellSyllable('hoà').rime).toBe('oa');
    expect(spellSyllable('hòa').tone).toBe('huyen');
  });

  it('blends syllables and provides warm magic orthography auto-fixes for c/k, g/gh, ng/ngh', () => {
    const ce = blendSyllable('c', 'e', 'hoi');
    expect(ce.valid).toBe(true);
    if (ce.valid) {
      expect(ce.word).toBe('kẻ');
      expect(ce.autoFixed?.ruleCode).toBe('c_to_k');
      expect(ce.autoFixed?.kidExplanation).toContain('k');
    }

    const ge = blendSyllable('g', 'ê', 'sac');
    expect(ge.valid).toBe(true);
    if (ge.valid) {
      expect(ge.word).toBe('ghế');
      expect(ge.autoFixed?.ruleCode).toBe('g_to_gh');
    }

    const ngi = blendSyllable('ng', 'i', 'hoi');
    expect(ngi.valid).toBe(true);
    if (ngi.valid) {
      expect(ngi.word).toBe('nghỉ');
      expect(ngi.autoFixed?.ruleCode).toBe('ng_to_ngh');
    }

    const gieng = blendSyllable('gi', 'iêng', 'sac');
    expect(gieng.valid).toBe(true);
    if (gieng.valid) {
      expect(gieng.word).toBe('giếng');
      expect(gieng.spelling.ttsText).toBe('i ê ngờ iêng. giờ iêng giêng. sắc giếng.');
    }
  });

  it('writes the /k/ sound as "qu" before a rounded glide, so no blend comes out as "coa" or "quoa"', () => {
    const cases: Array<[string, string, Parameters<typeof blendSyllable>[2], string]> = [
      ['c', 'oa', 'ngang', 'qua'],
      ['k', 'oa', 'hoi', 'quả'],
      ['qu', 'oa', 'ngang', 'qua'],
      ['q', 'oe', 'ngang', 'que'],
      ['c', 'oan', 'ngang', 'quan'],
      ['c', 'oăng', 'ngang', 'quăng'],
      ['c', 'uê', 'ngang', 'quê'],
      ['c', 'uy', 'sac', 'quý'],
      ['c', 'uân', 'ngang', 'quân'],
    ];
    for (const [onset, rime, tone, word] of cases) {
      const result = blendSyllable(onset, rime, tone);
      expect(result.valid, `${onset} + ${rime}`).toBe(true);
      if (result.valid) {
        expect(result.word, `${onset} + ${rime}`).toBe(word);
        expect(result.autoFixed?.kidExplanation, `${onset} + ${rime}`).toContain('qu');
      }
    }
    const coa = blendSyllable('c', 'oa', 'ngang');
    if (coa.valid) expect(coa.autoFixed?.ruleCode).toBe('c_to_qu');

    // Rimes where o/u is the main vowel, not a glide, keep "c".
    for (const [rime, word] of [['ua', 'cua'], ['uôi', 'cuôi'], ['oi', 'coi'], ['ong', 'cong'], ['ung', 'cung']] as const) {
      const result = blendSyllable('c', rime, 'ngang');
      expect(result.valid && result.word, `c + ${rime}`).toBe(word);
    }
    // Other onsets keep the glide.
    const hoa = blendSyllable('h', 'oa', 'ngang');
    expect(hoa.valid && hoa.word).toBe('hoa');
  });

  it('spells "qu" words whose rime starts with the glide u: quýt is uyt, quỳnh is uynh', () => {
    expect(spellSyllable('quýt').rime).toBe('uyt');
    expect(spellSyllable('quỳnh').rime).toBe('uynh');
    expect(spellSyllable('quỵch').rime).toBe('uych');
    expect(spellSyllable('quy').rime).toBe('uy');
    const blended = blendSyllable('c', 'uynh', 'huyen');
    expect(blended.valid && blended.word).toBe('quỳnh');
    if (blended.valid) expect(blended.spelling.rime).toBe('uynh');
    expect(blendSyllable('qu', 'um', 'ngang').valid).toBe(false);
    expect(blendSyllable('qu', 'oong', 'ngang').valid).toBe(false);
    expect(blendSyllable('qu', 'uyên', 'ngang')).toMatchObject({ valid: true, word: 'quyên' });
  });

  it('rejects non-sắc/nặng tones on checked rimes with a helpful kid hint', () => {
    const invalid = blendSyllable('c', 'ăp', 'huyen');
    expect(invalid.valid).toBe(false);
    if (!invalid.valid) {
      expect(invalid.reason).toBe('checked_rime_invalid_tone');
      expect(invalid.suggestedTone).toBe('sac');
      expect(invalid.kidHint).toContain('sắc');
    }
  });

  it('generates multi-sensory exercises for standard, review, and reading lessons across 2 volumes (6 stages, 23 lessons)', () => {
    const stages = getCurriculumStages();
    expect(stages).toHaveLength(6);
    expect(stages.filter((s) => s.volume === 1)).toHaveLength(4);
    expect(stages.filter((s) => s.volume === 2)).toHaveLength(2);

    const allLessons = stages.flatMap((s) => s.lessons);
    expect(allLessons).toHaveLength(23);
    expect(WORD_BANK).toHaveLength(54);

    // Backwards compatibility: all original 15 lesson IDs still resolve
    for (const legacyId of [
      'stage-1-1', 'stage-1-2', 'stage-1-3',
      'stage-2-1', 'stage-2-2', 'stage-2-3',
      'stage-3-1', 'stage-3-2', 'stage-3-3',
      'stage-4-1', 'stage-4-2', 'stage-4-3',
      'stage-5-1', 'stage-5-2', 'stage-5-3',
    ]) {
      expect(findLessonById(legacyId)).toBeDefined();
    }

    // Standard lesson now opens with SGK Visual Anchor Ladder + 5 interactive steps
    const stdExercises = generateLessonExercises('stage-1-1', '3-4');
    expect(stdExercises.map((e) => e.kind)).toEqual([
      'sgk_anchor',
      'listen_pick',
      'blend_build',
      'tone_match',
      'trace_letter',
      'word_story',
    ]);

    // SGK Tập 2 #p=19 (Bài 96 iêu/yêu) includes twin ladders + Em yêu cô giáo poem excerpt
    const p19Exercises = generateLessonExercises('stage-5-4', '5-6');
    expect(p19Exercises[0]?.kind).toBe('sgk_anchor');
    if (p19Exercises[0]?.kind === 'sgk_anchor') {
      expect(p19Exercises[0].ladders.map((l) => l.targetToken)).toEqual(['iêu', 'yêu']);
      expect(p19Exercises[0].poemExcerpt?.audioKey).toBe('readings/em-yeu-co-giao');
    }

    // Review lesson opens with interactive Synthesis Matrix
    const reviewExercises = generateLessonExercises('stage-1-review', '4-5');
    expect(reviewExercises.map((e) => e.kind)).toEqual([
      'matrix_review',
      'listen_pick',
      'blend_build',
      'tone_match',
      'word_story',
    ]);

    // Reading lesson opens with interactive Poem Reading & Comprehension
    const readingExercises = generateLessonExercises('stage-6-1', '5-6');
    expect(readingExercises.map((e) => e.kind)).toEqual([
      'poem_reading',
      'blend_build',
      'tone_match',
      'word_story',
    ]);

    const now = '2026-12-20T02:00:00.000Z';
    const box2 = computeNextMastery(undefined, 'a', 'letter', true, now);
    expect(box2.box).toBe(2);
    expect(box2.correctCount).toBe(1);

    const dropped = computeNextMastery(box2, 'a', 'letter', false, now);
    expect(dropped.box).toBe(1);
    expect(dropped.attemptCount).toBe(2);
  });

  it('supports SGK 1996 Tập 2 (#p=19) iê <-> yê orthography magic, qu+u elision, and all 9 newly added Tập 2 rimes', () => {
    // Onsetless iêu -> yêu
    const ieToYe = blendSyllable(null, 'iêu', 'ngang');
    expect(ieToYe.valid).toBe(true);
    if (ieToYe.valid) {
      expect(ieToYe.word).toBe('yêu');
      expect(ieToYe.autoFixed?.ruleCode).toBe('ie_to_ye');
    }

    // Onset + yêu -> diều
    const yeToIe = blendSyllable('d', 'yêu', 'huyen');
    expect(yeToIe.valid).toBe(true);
    if (yeToIe.valid) {
      expect(yeToIe.word).toBe('diều');
      expect(yeToIe.autoFixed?.ruleCode).toBe('ye_to_ie');
    }

    // qu + uân -> quân, qu + uây + sac -> quấy
    const quan = blendSyllable('qu', 'uân', 'ngang');
    expect(quan.valid).toBe(true);
    if (quan.valid) expect(quan.word).toBe('quân');

    const quay = blendSyllable('qu', 'uây', 'sac');
    expect(quay.valid).toBe(true);
    if (quay.valid) expect(quay.word).toBe('quấy');

    // New Tập 2 glide rimes: oac, oanh, oăng
    const khoac = blendSyllable('kh', 'oac', 'sac');
    expect(khoac.valid).toBe(true);
    if (khoac.valid) expect(khoac.word).toBe('khoác');

    const hoang = blendSyllable('h', 'oăng', 'nga');
    expect(hoang.valid).toBe(true);
    if (hoang.valid) expect(hoang.word).toBe('hoẵng');
  });

  it('tokenizes SGK poems accurately and includes all 36 Tập đọc + 8 riddles + 2 rime poems (46 total) & 6 Chính tả drills', () => {
    expect(TAP_DOC_36_PASSAGES).toHaveLength(36);
    expect(READING_PASSAGES).toHaveLength(46);
    expect(READING_PASSAGES.filter((p) => p.kind === 'riddle')).toHaveLength(8);
    expect(SYNTHESIS_MATRICES).toHaveLength(4);
    expect(SPELLING_DRILLS).toHaveLength(6);

    // Every single reading passage has unique audioKey, non-empty lines, and >=1 interactive question
    const audioKeys = new Set<string>();
    for (const p of READING_PASSAGES) {
      expect(p.lines.length).toBeGreaterThan(0);
      expect(p.questions.length).toBeGreaterThanOrEqual(1);
      expect(audioKeys.has(p.audioKey)).toBe(false);
      audioKeys.add(p.audioKey);
    }

    const eycg = READING_PASSAGES.find((p) => p.id === 'em-yeu-co-giao')!;
    const matchedWords = eycg.lines
      .flatMap((line) => tokenizeVietnameseLine(line, eycg.targetRimes))
      .filter((t) => t.kind === 'word' && t.matchedRime)
      .map((t) => t.cleanWord);
    expect(matchedWords).toEqual(['yêu', 'chiều', 'điều']);

    const cb = READING_PASSAGES.find((p) => p.id === 'cai-bong')!;
    const cbMatched = cb.lines
      .flatMap((line) => tokenizeVietnameseLine(line, cb.targetRimes))
      .filter((t) => t.kind === 'word' && t.matchedRime)
      .map((t) => t.cleanWord);
    expect(cbMatched).toContain('bống');
    expect(cbMatched).toContain('ròng');
    expect(cbMatched).toContain('khéo');
    expect(cbMatched).toContain('trơn');
  });

  it('exposes complete 125-lesson SGK 1990–1996 Full Edition (80 Tập 1 + 45 Tập 2) across 8 sections with valid exercises for every lesson', () => {
    expect(SGK_SECTIONS).toHaveLength(8);
    expect(SGK_125_LESSONS).toHaveLength(125);
    expect(SGK_125_LESSONS.filter((l) => l.volume === 1)).toHaveLength(80);
    expect(SGK_125_LESSONS.filter((l) => l.volume === 2)).toHaveLength(45);

    // Continuous numbering 1..125 and every lesson generates >= 4 valid exercises without throwing
    for (let n = 1; n <= 125; n++) {
      const lesson = findSgkLessonByNumber(n);
      expect(lesson).toBeDefined();
      expect(lesson?.id).toBe(`sgk-${String(n).padStart(3, '0')}`);
      expect(findLessonById(lesson!.id)).toBeDefined();
      const exercises = generateLessonExercises(lesson!.id, '5-6');
      expect(exercises.length).toBeGreaterThanOrEqual(4);
    }

    // Spot-check #p=19 (Bài 96) and rare rimes (Bài 121-122)
    expect(searchSgkLessons('cánh diều').some((l) => l.lessonNumber === 96)).toBe(true);
    expect(searchSgkLessons('oay').some((l) => l.lessonNumber === 121)).toBe(true);
    expect(searchSgkLessons('uynh').some((l) => l.lessonNumber === 122)).toBe(true);
  });

  it('maps all 153 rimes (Tập 1 + Tập 2 + 17 rare Bài 121-122) and 42 Tone Playground syllables to unique ASCII audio keys without collisions', () => {
    const rimes = getRimeCatalog();
    expect(rimes).toHaveLength(153);
    for (const tap2Rime of ['eng', 'yêm', 'yêt', 'yêng', 'oac', 'oanh', 'oăng', 'uơ', 'uây']) {
      expect(rimes.find((r) => r.rime === tap2Rime)?.volume).toBe(2);
    }

    // Rare rimes (Bài 121–122) and collision-free oo -> o2 slug rule
    expect(toRimeAudioSlug('ông')).toBe('oong');
    expect(toRimeAudioSlug('ôc')).toBe('ooc');
    expect(toRimeAudioSlug('oong')).toBe('o2ng');
    expect(toRimeAudioSlug('ooc')).toBe('o2c');

    const rareCheck: Array<[string, string, 'ngang' | 'huyen' | 'sac' | 'hoi' | 'nga' | 'nang', string]> = [
      ['oay', 'ng', 'sac', 'ngoáy'],
      ['oong', 'g', 'huyen', 'goòng'],
      ['ooc', 's', 'sac', 'soóc'],
      ['uyu', 'kh', 'hoi', 'khuỷu'],
      ['uynh', 'h', 'ngang', 'huynh'],
      ['uêch', 'ng', 'nang', 'nguệch'],
    ];
    for (const [r, on, tone, expected] of rareCheck) {
      expect(rimes.find((item) => item.rime === r)?.isRare).toBe(true);
      const bl = blendSyllable(on, r, tone);
      expect(bl.valid).toBe(true);
      if (bl.valid) expect(bl.word).toBe(expected);
    }

    const keys = new Set<string>();
    let letterCount = 0;
    let rimeCount = 0;
    for (const r of rimes) {
      const key = getRimeAudioKey(r.rime);
      expect(key).toMatch(/^[a-z0-9/_-]+$/);
      expect(keys.has(key)).toBe(false);
      keys.add(key);
      if (key.startsWith('letters/')) letterCount++;
      else if (key.startsWith('rimes/')) rimeCount++;
    }
    expect(letterCount).toBe(9);
    expect(rimeCount).toBe(144);
    expect(toRimeAudioSlug('ươp')).toBe('uwowp');
    expect(toRimeAudioSlug('oăng')).toBe('oawng');

    const extras = getTonePlaygroundExtraSyllables();
    expect(extras).toHaveLength(32);

    for (const base of TONE_PLAYGROUND_BASES) {
      for (const tone of getToneCatalog()) {
        const word = applyToneToSyllable(base, tone.id);
        const key = getSpellAudioKeyForWord(word);
        expect(key).not.toBeNull();
        expect(key).toMatch(/^(spell|tone-spell)\/[a-z0-9-]+$/);
      }
    }

    // Distinct keys for cờ (c+ơ+huyền) vs cò (c+o+huyền)
    expect(getSpellAudioKeyForWord('cờ')).toBe('spell/co-huyen');
    expect(getSpellAudioKeyForWord('cò')).toBe('tone-spell/co-huyen');
  });

  it('contains zero external textbook/source attributions across all user-facing curriculum, reading, matrix, and drill strings', () => {
    const forbidden = /\b(SGK|GDPT|1990|1996|2018|#p=19|thuongmaitruongxua|Kết nối tri thức|Bộ GD)\b|tr\.\s*\d+/i;
    const stringsToCheck: string[] = [];

    for (const s of getCurriculumStages()) {
      stringsToCheck.push(s.sgkReference, s.title, s.subtitle, s.ageHint, s.guidebookSummary, ...s.guidebookTips);
      for (const l of s.lessons) {
        stringsToCheck.push(l.title, l.subtitle, l.sgkBadge ?? '');
      }
    }
    for (const sec of SGK_SECTIONS) {
      stringsToCheck.push(sec.title, sec.subtitle, sec.description);
    }
    for (const l of SGK_125_LESSONS) {
      stringsToCheck.push(l.title, l.subtitle, l.pageRange);
    }
    for (const p of READING_PASSAGES) {
      stringsToCheck.push(p.title, p.sgkSource, p.author ?? '');
      for (const q of p.questions) {
        stringsToCheck.push(q.prompt, q.hint ?? '');
        for (const o of q.options ?? []) stringsToCheck.push(o.label, o.explanation);
      }
    }
    for (const m of SYNTHESIS_MATRICES) {
      stringsToCheck.push(m.title, m.subtitle, m.sgkSource);
      for (const c of m.columns) stringsToCheck.push(c.label);
      for (const r of m.rows) stringsToCheck.push(r.label, r.note ?? '');
    }
    for (const d of SPELLING_DRILLS) {
      stringsToCheck.push(d.title, d.sgkSource, d.ruleHint);
      for (const item of d.items) stringsToCheck.push(item.prompt, item.explanation);
    }
    for (const m of MORAL_LESSONS) {
      stringsToCheck.push(m.title, m.subtitle, m.themeLabel, m.takeaway);
      for (const panel of m.panels) stringsToCheck.push(panel.heading ?? '', ...panel.lines);
      for (const sc of m.scenarios) stringsToCheck.push(sc.situation, sc.feedback);
    }
    for (const st of STORY_TALES) {
      stringsToCheck.push(st.title, st.subtitle, st.themeLabel, st.moral);
      for (const ch of st.chapters) stringsToCheck.push(...ch.paragraphs);
      for (const g of st.glossary) stringsToCheck.push(g.word, g.meaning);
      for (const q of st.questions) {
        stringsToCheck.push(q.prompt, q.hint ?? '');
        for (const o of q.options ?? []) stringsToCheck.push(o.label, o.explanation);
      }
    }

    const leaks = stringsToCheck.filter((str) => forbidden.test(str));
    expect(leaks).toEqual([]);
  });

  it('exposes complete 15 Moral Lessons (dd-01..dd-15), 34 Story Tales (tr-01..tr-34), 46 Reading Passages, and 54 Word Bank items with 100% unique on-disk WebP illustrations (zero reuse)', () => {
    const illusDir = resolve(
      dirname(fileURLToPath(import.meta.url)),
      '../../../apps/web/public/illustrations'
    );
    const validIllustrations = new Set(
      readdirSync(illusDir)
        .filter((f) => f.endsWith('.webp') && statSync(resolve(illusDir, f)).size >= 4000)
        .map((f) => f.replace(/\.webp$/, ''))
    );

    expect(MORAL_LESSONS).toHaveLength(15);
    const moralKeys = new Set<string>();
    const moralIllus = new Set<string>();
    MORAL_LESSONS.forEach((m, idx) => {
      expect(m.id).toBe(`dd-${String(idx + 1).padStart(2, '0')}`);
      expect(m.lessonNumber).toBe(idx + 1);
      expect(m.panels.length).toBeGreaterThanOrEqual(2);
      expect(m.scenarios.length).toBeGreaterThanOrEqual(2);
      expect(m.takeaway.length).toBeGreaterThan(10);
      expect(validIllustrations.has(m.illustrationKey)).toBe(true);
      expect(moralIllus.has(m.illustrationKey)).toBe(false);
      moralIllus.add(m.illustrationKey);
      expect(moralKeys.has(m.audioKey)).toBe(false);
      moralKeys.add(m.audioKey);
    });

    expect(STORY_TALES).toHaveLength(34);
    const storyKeys = new Set<string>();
    const storyIllus = new Set<string>();
    STORY_TALES.forEach((s, idx) => {
      expect(s.id).toBe(`tr-${String(idx + 1).padStart(2, '0')}`);
      expect(s.storyNumber).toBe(idx + 1);
      expect(s.chapters.length).toBeGreaterThanOrEqual(1);
      expect(s.moral.length).toBeGreaterThan(10);
      expect(s.questions.length).toBeGreaterThanOrEqual(1);
      expect(validIllustrations.has(s.illustrationKey)).toBe(true);
      expect(storyIllus.has(s.illustrationKey)).toBe(false);
      storyIllus.add(s.illustrationKey);
      expect(storyKeys.has(s.audioKey)).toBe(false);
      storyKeys.add(s.audioKey);
    });

    // 46/46 Reading Passages: unique bespoke on-disk WebP per passage
    const readingIllus = new Set<string>();
    for (const p of READING_PASSAGES) {
      expect(p.illustrationKey).toBeTruthy();
      expect(validIllustrations.has(p.illustrationKey!)).toBe(true);
      expect(readingIllus.has(p.illustrationKey!)).toBe(false);
      readingIllus.add(p.illustrationKey!);
    }

    // Every riddle also has its own hint cover (never the answer): do-em-<x> -> riddle-<x>.webp
    const missingHints = READING_PASSAGES.filter((p) => p.kind === 'riddle')
      .map((p) => p.id.replace('do-em-', 'riddle-'))
      .filter((key) => !validIllustrations.has(key));
    expect(missingHints).toEqual([]);

    // 54/54 Word Bank items: unique bespoke on-disk WebP per word
    const wordIllus = new Set<string>();
    for (const w of WORD_BANK) {
      expect(w.illustrationKey).toBeTruthy();
      expect(validIllustrations.has(w.illustrationKey!)).toBe(true);
      expect(wordIllus.has(w.illustrationKey!)).toBe(false);
      wordIllus.add(w.illustrationKey!);
    }

    // World Destination bespoke landmarks on disk
    for (const landmark of ['world-reading', 'world-tones', 'world-workshop']) {
      expect(existsSync(resolve(illusDir, `${landmark}.webp`))).toBe(true);
    }
  });

  it('builds structured stanza-paused audio scripts for every MoralLesson and StoryTale without merging across panels or chapters', () => {
    for (const lesson of MORAL_LESSONS) {
      const segs = buildMoralLessonAudioScript(lesson);
      expect(segs[0]?.sectionKind).toBe('title');
      expect(segs[0]?.pauseAfterMs).toBeGreaterThanOrEqual(700);

      // Every panel has individual line segments and ends with a clear >= 900ms stanza break
      for (const panel of lesson.panels) {
        const panelSegs = segs.filter(
          (s) => s.sectionKind === 'panel' && s.sectionNumber === panel.step
        );
        const expectedLines = panel.lines.map((l) => l.replace(/^[-–—]\s*/, '').trim()).filter(Boolean);
        expect(panelSegs.length).toBe(expectedLines.length);
        for (let i = 0; i < panelSegs.length - 1; i++) {
          expect(panelSegs[i]!.pauseAfterMs).toBeGreaterThanOrEqual(380);
          expect(panelSegs[i]!.pauseAfterMs).toBeLessThan(900);
        }
        expect(panelSegs[panelSegs.length - 1]!.pauseAfterMs).toBeGreaterThanOrEqual(900);
      }

      const takeawaySegs = segs.filter((s) => s.sectionKind === 'takeaway');
      expect(takeawaySegs.length).toBe(2);
      expect(takeawaySegs[0]?.text).toBe('Lời dặn bé ngoan.');
      expect(takeawaySegs[0]?.pauseAfterMs).toBeGreaterThanOrEqual(400);
      expect(takeawaySegs[1]?.text).toBe(lesson.takeaway);
    }

    for (const story of STORY_TALES) {
      const segs = buildStoryTaleAudioScript(story);
      expect(segs[0]?.sectionKind).toBe('title');
      expect(segs[0]?.pauseAfterMs).toBeGreaterThanOrEqual(700);

      for (const ch of story.chapters) {
        const chSegs = segs.filter(
          (s) => s.sectionKind === 'chapter' && s.sectionNumber === ch.number
        );
        expect(chSegs.length).toBeGreaterThanOrEqual(1);
        expect(chSegs[chSegs.length - 1]!.pauseAfterMs).toBeGreaterThanOrEqual(900);
      }

      const moralSegs = segs.filter((s) => s.sectionKind === 'moral');
      expect(moralSegs.length).toBe(2);
      expect(moralSegs[0]?.text).toBe('Ý nghĩa câu chuyện.');
      expect(moralSegs[1]?.text).toBe(story.moral);
    }
  });
});
