import { COMPONENT_PHONETICS, CONSONANT_PHONETICS } from './alphabet.ts';
import { addSacToCheckedToken, applyToneToSyllable, isCheckedToken, stripTone } from './tones.ts';
import type { BlendAutoFix, BlendResult, RimeSpelling, SpellingStep, SyllableSpelling, ToneId } from './types.ts';

const IE_TO_YE_MAP: Readonly<Record<string, string>> = {
  iêu: 'yêu',
  iên: 'yên',
  iêm: 'yêm',
  iêt: 'yêt',
  iêng: 'yêng',
};

const YE_TO_IE_MAP: Readonly<Record<string, string>> = {
  yêu: 'iêu',
  yên: 'iên',
  yêm: 'iêm',
  yêt: 'iêt',
  yêng: 'iêng',
};

const FRONT_VOWEL_TRIGGERS = new Set(['e', 'ê', 'i', 'y']);

function firstVowelLetter(rime: string): string {
  const clean = stripTone(rime).base;
  return clean[0] ?? '';
}

export function spellRime(rime: string): RimeSpelling {
  const { base: clean } = stripTone(rime);
  const components: string[] = [];
  let i = 0;
  while (i < clean.length) {
    const pair = clean.slice(i, i + 2);
    if (pair === 'ch' || pair === 'ng' || pair === 'nh') {
      components.push(COMPONENT_PHONETICS[pair]!);
      i += 2;
    } else {
      const ch = clean[i]!;
      components.push(COMPONENT_PHONETICS[ch] ?? ch);
      i += 1;
    }
  }
  const checked = isCheckedToken(clean);
  const spokenRime = addSacToCheckedToken(clean);
  return {
    rime: clean,
    components,
    spokenRime,
    isChecked: checked,
    displayText: `${components.join(' - ')} - ${spokenRime}`,
    ttsText: `${components.join(' ')} ${spokenRime}.`,
  };
}

export function splitSyllable(word: string): {
  onset: string;
  rime: string;
  tonelessBase: string;
  tone: ToneId;
  orthographyRule?: string;
} {
  const { base, tone } = stripTone(word);

  // Rule 1: `gi` + `i` / `iê...` omits one `i` (gì, gìn, giếng, giết, giếc, giềng)
  if (base.startsWith('gi')) {
    const rest = base.slice(2);
    if (rest === '') {
      return { onset: 'gi', rime: 'i', tonelessBase: 'gi', tone, orthographyRule: 'Lược i sau gi (gi + i → gi)' };
    }
    if (rest.startsWith('ê') || ['n', 'm', 't', 'c', 'p', 'ch', 'nh'].includes(rest)) {
      return {
        onset: 'gi',
        rime: `i${rest}`,
        tonelessBase: base,
        tone,
        orthographyRule: 'Lược i sau gi (gi + iê/i... → giê/gi...)',
      };
    }
    return { onset: 'gi', rime: rest, tonelessBase: base, tone };
  }

  // Rule 2: `qu` is a single compound onset `quờ` (quạt = qu + at, quyển = qu + uyên, quê = qu + ê)
  if (base.startsWith('qu')) {
    const rest = base.slice(2);
    if (['y', 'yên', 'yêt', 'yêu', 'ya', 'yt', 'ynh', 'ych', 'yu'].includes(rest)) {
      return {
        onset: 'qu',
        rime: `u${rest}`,
        tonelessBase: base,
        tone,
        orthographyRule: 'Âm đầu ghép qu đi với vần uy/uyên',
      };
    }
    return { onset: 'qu', rime: rest, tonelessBase: base, tone, orthographyRule: 'Âm đầu ghép qu (quờ)' };
  }

  if (base.startsWith('ngh')) {
    return {
      onset: 'ngh',
      rime: base.slice(3),
      tonelessBase: base,
      tone,
      orthographyRule: 'ngh đi trước e, ê, i',
    };
  }

  for (const di of ['ch', 'gh', 'kh', 'ng', 'nh', 'ph', 'th', 'tr'] as const) {
    if (base.startsWith(di)) {
      const rule = di === 'gh' ? 'gh đi trước e, ê, i' : undefined;
      return { onset: di, rime: base.slice(di.length), tonelessBase: base, tone, orthographyRule: rule };
    }
  }

  const first = base[0];
  if (first && first in CONSONANT_PHONETICS) {
    const rule = first === 'k' ? 'k đi trước e, ê, i' : undefined;
    return { onset: first, rime: base.slice(1), tonelessBase: base, tone, orthographyRule: rule };
  }

  return { onset: '', rime: base, tonelessBase: base, tone };
}

export function spellSyllable(word: string): SyllableSpelling {
  const raw = word.normalize('NFC').trim().toLowerCase();
  const { onset, rime, tonelessBase, tone, orthographyRule } = splitSyllable(raw);
  const onsetPhonetic = onset ? (CONSONANT_PHONETICS[onset] ?? onset) : null;

  const isCompoundRime = rime.length >= 2;
  const rimeInfo = isCompoundRime ? spellRime(rime) : null;
  const rimeParts = rimeInfo ? rimeInfo.components : [COMPONENT_PHONETICS[rime] ?? rime];
  const spokenRime = rimeInfo ? rimeInfo.spokenRime : (COMPONENT_PHONETICS[rime] ?? rime);
  const checked = isCheckedToken(rime);
  const baseSpoken = addSacToCheckedToken(tonelessBase);

  const steps: SpellingStep[] = [];
  const displayParts: string[] = [];
  const ttsSentences: string[] = [];

  if (rimeInfo) {
    for (const part of rimeInfo.components) {
      steps.push({ kind: 'rime_part', text: part, spoken: part, role: 'vowel' });
    }
    steps.push({ kind: 'rime_blend', text: rimeInfo.spokenRime, spoken: rimeInfo.spokenRime, role: 'vowel' });
    displayParts.push(rimeInfo.displayText);
    ttsSentences.push(rimeInfo.ttsText);
  }

  const toneSpokenName = tone === 'ngang' ? '' : tone === 'sac' ? 'sắc' : tone === 'huyen' ? 'huyền' : tone === 'hoi' ? 'hỏi' : tone === 'nga' ? 'ngã' : 'nặng';

  if (onsetPhonetic) {
    steps.push({ kind: 'onset', text: onsetPhonetic, spoken: onsetPhonetic, role: onset.length > 1 ? 'digraph' : 'consonant' });
    if (!rimeInfo) {
      steps.push({ kind: 'rime_blend', text: spokenRime, spoken: spokenRime, role: 'vowel' });
    }
    if (tone === 'ngang') {
      steps.push({ kind: 'final_word', text: raw, spoken: raw, role: 'syllable' });
      displayParts.push(`${onsetPhonetic} - ${spokenRime} - ${raw}`);
      ttsSentences.push(`${onsetPhonetic} ${spokenRime} ${raw}.`);
    } else {
      steps.push({ kind: 'base_blend', text: baseSpoken, spoken: baseSpoken, role: 'syllable' });
      steps.push({ kind: 'tone', text: toneSpokenName, spoken: toneSpokenName, role: 'tone' });
      steps.push({ kind: 'final_word', text: raw, spoken: raw, role: 'syllable' });
      displayParts.push(`${onsetPhonetic} - ${spokenRime} - ${baseSpoken} - ${toneSpokenName} - ${raw}`);
      ttsSentences.push(`${onsetPhonetic} ${spokenRime} ${baseSpoken}. ${toneSpokenName} ${raw}.`);
    }
  } else {
    if (tone === 'ngang') {
      if (!rimeInfo) {
        steps.push({ kind: 'final_word', text: raw, spoken: raw, role: 'syllable' });
        displayParts.push(spokenRime);
        ttsSentences.push(`${spokenRime}.`);
      } else {
        steps.push({ kind: 'final_word', text: raw, spoken: raw, role: 'syllable' });
      }
    } else {
      if (!rimeInfo) {
        steps.push({ kind: 'base_blend', text: baseSpoken, spoken: baseSpoken, role: 'syllable' });
        steps.push({ kind: 'tone', text: toneSpokenName, spoken: toneSpokenName, role: 'tone' });
        steps.push({ kind: 'final_word', text: raw, spoken: raw, role: 'syllable' });
        displayParts.push(`${baseSpoken} - ${toneSpokenName} - ${raw}`);
        ttsSentences.push(`${baseSpoken}. ${toneSpokenName} ${raw}.`);
      } else {
        steps.push({ kind: 'tone', text: toneSpokenName, spoken: toneSpokenName, role: 'tone' });
        steps.push({ kind: 'final_word', text: raw, spoken: raw, role: 'syllable' });
        displayParts.push(`${toneSpokenName} - ${raw}`);
        ttsSentences.push(`${toneSpokenName} ${raw}.`);
      }
    }
  }

  return {
    raw,
    onset: onset || null,
    onsetPhonetic,
    rime,
    rimeParts,
    spokenRime,
    tonelessBase,
    tone,
    isChecked: checked,
    steps,
    displayText: displayParts.join(' / '),
    ttsText: ttsSentences.join(' '),
    orthographyRule,
  };
}

/**
 * Interactive Vietnamese syllable blender used by Bàn Ghép Vần and exercises.
 * Validates checked-rime tone restrictions and gently auto-fixes c/k/q, g/gh, ng/ngh
 * with warm child-friendly Vietnamese explanations!
 */
export function blendSyllable(onset: string | null, rime: string, tone: ToneId): BlendResult {
  const cleanRime = stripTone(rime).base;
  if (!cleanRime) {
    return {
      valid: false,
      reason: 'empty_rime',
      kidHint: 'Bé hãy chọn một ô vần màu đỏ san hô trước nhé!',
    };
  }

  if (isCheckedToken(cleanRime) && tone !== 'sac' && tone !== 'nang') {
    return {
      valid: false,
      reason: 'checked_rime_invalid_tone',
      kidHint: `Vần "${addSacToCheckedToken(cleanRime)}" kết thúc bằng âm bật gọn nên chỉ đi cùng dấu sắc (´) hoặc dấu nặng (.) thôi bé ơi!`,
      suggestedTone: 'sac',
    };
  }

  let effectiveOnset = onset ? onset.normalize('NFC').trim().toLowerCase() : '';
  let autoFixed: BlendAutoFix | undefined;
  const startsFront = FRONT_VOWEL_TRIGGERS.has(firstVowelLetter(cleanRime));
  // A rounded glide (âm đệm) before the main vowel: oa, oă, oe, uâ, uê, uy, uơ. After the /k/ sound
  // it is written "u" and the onset is written "q": quả, quê, quý. Rimes such as ua, uô, oi, ong
  // start with their main vowel and are not affected.
  const startsWithGlide = /^(o[aăe]|u[âêyơ])/.test(cleanRime);

  if ((effectiveOnset === 'c' || effectiveOnset === 'k') && startsWithGlide) {
    autoFixed = {
      originalOnset: effectiveOnset,
      fixedOnset: 'qu',
      ruleCode: 'c_to_qu',
      kidExplanation: `Trước vần "${cleanRime}" ta không viết "${effectiveOnset}" mà viết "qu" (quả, quê, quý) bé nhé!`,
    };
    effectiveOnset = 'qu';
  } else if (effectiveOnset === 'q') {
    effectiveOnset = 'qu';
    autoFixed = {
      originalOnset: 'q',
      fixedOnset: 'qu',
      ruleCode: 'q_to_qu',
      kidExplanation: 'Bạn "q" không bao giờ đi một mình, luôn nắm tay bạn "u" thành "qu" nhé!',
    };
  } else if (effectiveOnset === 'c' && startsFront) {
    effectiveOnset = 'k';
    autoFixed = {
      originalOnset: 'c',
      fixedOnset: 'k',
      ruleCode: 'c_to_k',
      kidExplanation: 'Phép màu chính tả! Trước e, ê, i thì bạn "c" biến hình thành bạn "k"!',
    };
  } else if (effectiveOnset === 'k' && !startsFront) {
    effectiveOnset = 'c';
    autoFixed = {
      originalOnset: 'k',
      fixedOnset: 'c',
      ruleCode: 'k_to_c',
      kidExplanation: 'Bạn "k" chỉ thích đi với e, ê, i thôi — đi với vần này bạn "c" sẽ thay nhé!',
    };
  } else if (effectiveOnset === 'g' && startsFront) {
    effectiveOnset = 'gh';
    autoFixed = {
      originalOnset: 'g',
      fixedOnset: 'gh',
      ruleCode: 'g_to_gh',
      kidExplanation: 'Phép màu chính tả! Trước e, ê, i thì bạn "g" rủ thêm bạn "h" thành "gh"!',
    };
  } else if (effectiveOnset === 'gh' && !startsFront) {
    effectiveOnset = 'g';
    autoFixed = {
      originalOnset: 'gh',
      fixedOnset: 'g',
      ruleCode: 'gh_to_g',
      kidExplanation: 'Trước các vần không phải e, ê, i thì chỉ cần bạn "g" gọn gàng thôi!',
    };
  } else if (effectiveOnset === 'ng' && startsFront) {
    effectiveOnset = 'ngh';
    autoFixed = {
      originalOnset: 'ng',
      fixedOnset: 'ngh',
      ruleCode: 'ng_to_ngh',
      kidExplanation: 'Phép màu chính tả! Trước e, ê, i thì "ng" rủ thêm "h" thành "ngh"!',
    };
  } else if (effectiveOnset === 'ngh' && !startsFront) {
    effectiveOnset = 'ng';
    autoFixed = {
      originalOnset: 'ngh',
      fixedOnset: 'ng',
      ruleCode: 'ngh_to_ng',
      kidExplanation: 'Với vần này ta dùng "ng" thôi nhé, "ngh" chỉ dành cho e, ê, i!',
    };
  }

  // Handle SGK Tập 2 (Bài 95–98, #p=19) iê <-> yê orthography transformation
  let surfaceRime = cleanRime;
  if (!effectiveOnset && surfaceRime in IE_TO_YE_MAP) {
    const fixedRime = IE_TO_YE_MAP[surfaceRime]!;
    autoFixed = autoFixed ?? {
      originalOnset: surfaceRime,
      fixedOnset: fixedRime,
      ruleCode: 'ie_to_ye',
      kidExplanation:
        'Phép màu SGK Tập 2 (Bài 96)! Khi đứng một mình không có âm đầu, "iê" biến hình thành "yê" (yêu, yên, yếm)!',
    };
    surfaceRime = fixedRime;
  } else if (effectiveOnset && effectiveOnset !== 'qu' && surfaceRime in YE_TO_IE_MAP) {
    const fixedRime = YE_TO_IE_MAP[surfaceRime]!;
    autoFixed = autoFixed ?? {
      originalOnset: surfaceRime,
      fixedOnset: fixedRime,
      ruleCode: 'ye_to_ie',
      kidExplanation:
        'Khi đi sau âm đầu, vần "yê" hóa thân thành "iê" gọn gàng (diều, kiến, viết)!',
    };
    surfaceRime = fixedRime;
  }

  // Handle `gi` + `i...` and `qu` + `u...` orthographic elision when combining
  if (effectiveOnset === 'gi' && surfaceRime.startsWith('i')) {
    surfaceRime = surfaceRime.slice(1);
  } else if (effectiveOnset === 'qu' && /^o[aăe]/.test(surfaceRime)) {
    surfaceRime = surfaceRime.slice(1);
    autoFixed = autoFixed ?? {
      originalOnset: `qu + ${cleanRime}`,
      fixedOnset: `qu${surfaceRime}`,
      ruleCode: 'qu_o_elision',
      kidExplanation:
        'Âm đầu "qu" đã có sẵn chữ "u" tròn môi rồi nên không viết thêm chữ "o" nữa bé nhé (qua, que)!',
    };
  } else if (effectiveOnset === 'qu' && /^(u(?![âêyơ])|oo)/.test(surfaceRime)) {
    // "qu" already carries the rounded glide: it never meets a rime whose main vowel is u or oo.
    return {
      valid: false,
      reason: 'invalid_combination',
      kidHint: `Âm "qu" không đi với vần "${cleanRime}" đâu. Bé thử âm "c" xem nhé!`,
    };
  } else if (effectiveOnset === 'qu' && surfaceRime.startsWith('u') && surfaceRime.length > 1) {
    surfaceRime = surfaceRime.slice(1);
    autoFixed = autoFixed ?? {
      originalOnset: `qu + ${cleanRime}`,
      fixedOnset: `qu${surfaceRime}`,
      ruleCode: 'qu_u_elision',
      kidExplanation:
        'Vì âm đầu "qu" đã sẵn chữ "u" rồi nên ghép vào chỉ giữ một chữ "u" thôi bé nhé!',
    };
  }

  const combinedToneless = `${effectiveOnset}${surfaceRime}`;
  const word = applyToneToSyllable(combinedToneless, tone);
  const spelling = spellSyllable(word);

  return {
    valid: true,
    word,
    spelling,
    autoFixed,
  };
}
