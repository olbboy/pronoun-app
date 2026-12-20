import type { MoralLesson, StoryTale } from './types.ts';

export interface AudioSegmentSpec {
  text: string;
  pauseAfterMs: number;
  sectionKind: 'title' | 'panel' | 'chapter' | 'takeaway' | 'moral';
  /** 0 for title, 1..N for panel/chapter, 99 for takeaway/moral */
  sectionNumber: number;
}

function cleanSpokenLine(raw: string): string {
  return raw.replace(/^[-–—]\s*/, '').trim();
}

function ensureTerminalPunct(text: string): string {
  return /[.!?…]$/.test(text) ? text : `${text}.`;
}

function splitLongParagraph(paragraph: string, maxChars = 420): string[] {
  const clean = cleanSpokenLine(paragraph);
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const sentences = clean
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let buf = '';
  for (const s of sentences) {
    if (s.length > maxChars) {
      if (buf) {
        chunks.push(buf);
        buf = '';
      }
      const clauses = s
        .split(/(?<=[,;:])\s+/)
        .map((c) => c.trim())
        .filter(Boolean);
      let cBuf = '';
      for (const c of clauses) {
        if (cBuf && cBuf.length + c.length + 1 > maxChars) {
          chunks.push(cBuf);
          cBuf = c;
        } else {
          cBuf = cBuf ? `${cBuf} ${c}` : c;
        }
      }
      if (cBuf) chunks.push(cBuf);
    } else if (buf && buf.length + s.length + 1 > maxChars) {
      chunks.push(buf);
      buf = s;
    } else {
      buf = buf ? `${buf} ${s}` : s;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

/**
 * Deep Module: Preschool Stanza-Paced Audio Script Builder for Moral Lessons ("Bé Ngoan").
 * Keeps every verse line distinct (420ms breath between lines) and guarantees a clear
 * 980ms stanza break between panels, 780ms after title, and 460ms after the takeaway cue.
 */
export function buildMoralLessonAudioScript(lesson: MoralLesson): AudioSegmentSpec[] {
  const segments: AudioSegmentSpec[] = [
    {
      text: `Bài ${lesson.lessonNumber}. ${ensureTerminalPunct(lesson.title)}`,
      pauseAfterMs: 780,
      sectionKind: 'title',
      sectionNumber: 0,
    },
  ];

  for (const panel of lesson.panels) {
    const cleanLines = panel.lines.map(cleanSpokenLine).filter(Boolean);
    cleanLines.forEach((line, idx) => {
      const isLastInPanel = idx === cleanLines.length - 1;
      segments.push({
        text: line,
        pauseAfterMs: isLastInPanel ? 980 : 420,
        sectionKind: 'panel',
        sectionNumber: panel.step,
      });
    });
  }

  segments.push({
    text: 'Lời dặn bé ngoan.',
    pauseAfterMs: 460,
    sectionKind: 'takeaway',
    sectionNumber: 99,
  });

  segments.push({
    text: lesson.takeaway.trim(),
    pauseAfterMs: 0,
    sectionKind: 'takeaway',
    sectionNumber: 99,
  });

  return segments;
}

/**
 * Deep Module: Calm Bedtime Storytelling Audio Script Builder for Classic Tales ("Truyện Kể").
 * Never merges text across chapters; places 520ms pauses between paragraphs, 980ms pauses
 * between chapters, and 450ms after the moral cue.
 */
export function buildStoryTaleAudioScript(story: StoryTale): AudioSegmentSpec[] {
  const segments: AudioSegmentSpec[] = [
    {
      text: `Truyện ${story.storyNumber}. ${ensureTerminalPunct(story.title)}`,
      pauseAfterMs: 780,
      sectionKind: 'title',
      sectionNumber: 0,
    },
  ];

  for (const chapter of story.chapters) {
    const chapterChunks = chapter.paragraphs.flatMap((p) => splitLongParagraph(p, 420));
    chapterChunks.forEach((chunk, idx) => {
      const isLastInChapter = idx === chapterChunks.length - 1;
      segments.push({
        text: chunk,
        pauseAfterMs: isLastInChapter ? 980 : 520,
        sectionKind: 'chapter',
        sectionNumber: chapter.number,
      });
    });
  }

  segments.push({
    text: 'Ý nghĩa câu chuyện.',
    pauseAfterMs: 450,
    sectionKind: 'moral',
    sectionNumber: 99,
  });

  segments.push({
    text: story.moral.trim(),
    pauseAfterMs: 0,
    sectionKind: 'moral',
    sectionNumber: 99,
  });

  return segments;
}
