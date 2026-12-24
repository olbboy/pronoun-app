import { audioEngine } from '@/lib/audio-engine';
import { followVoice } from '@/lib/poem-progress';
import type { PoemClip } from '@vanvui/phonics-engine';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface VoiceCursor {
  line: number;
  word: number;
}

const SILENT_PACE_MS = 380;
const SPOKEN_PACE_MS = 230;

const countWords = (line: string) => line.trim().split(/\s+/).length;
const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * Reads a clip aloud and says which line and tiếng the voice has reached. Works three ways: with the
 * studio recording and its line times, with the device's own voice line by line when the recording is
 * missing, and silently at reading pace when the sound is off.
 */
export function useLineVoice() {
  const [cursor, setCursor] = useState<VoiceCursor | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const runRef = useRef(0);
  /** The turn of the last thing this hook said, so it never silences somebody else's. */
  const turnRef = useRef(-1);

  const stop = useCallback(() => {
    runRef.current += 1;
    audioEngine.stopAll();
    setCursor(null);
    setSpeaking(false);
  }, []);

  useEffect(
    () => () => {
      runRef.current += 1;
      if (turnRef.current === audioEngine.getVoiceTurn()) audioEngine.stopAll();
    },
    []
  );

  /** Resolves true when the voice reached the end, false when it was stopped or something else spoke over it. */
  const say = useCallback(async (clip: PoemClip, from = 0, to = clip.lines.length - 1): Promise<boolean> => {
    const run = ++runRef.current;
    const alive = () => run === runRef.current;
    const move = (next: VoiceCursor) =>
      setCursor((now) => (now?.line === next.line && now.word === next.word ? now : next));
    setSpeaking(true);
    setCursor({ line: from, word: 0 });

    const muted = audioEngine.isMuted();
    if (!muted) await audioEngine.loadManifest();
    if (!alive()) return false;
    const timings = muted ? [] : audioEngine.getClipTimings(clip.key).filter((t) => t.kind === 'line');
    const speak = (...args: Parameters<typeof audioEngine.playClipOrSpeak>) => {
      const voice = audioEngine.playClipOrSpeak(...args);
      turnRef.current = audioEngine.getVoiceTurn();
      return voice;
    };
    const undisturbed = () => alive() && (muted || turnRef.current === audioEngine.getVoiceTurn());

    if (timings.length === clip.lines.length) {
      const counts = clip.lines.map(countWords);
      const end = timings[to]!.end;
      // The audio element reports its position about four times a second; frames in between are counted.
      let heard = timings[from]!.start;
      let heardAt = performance.now();
      let frame = 0;
      const tick = () => {
        if (!undisturbed()) return;
        const second = Math.min(end, heard + (Math.min(400, performance.now() - heardAt) / 1000) * audioEngine.getRate());
        const at = followVoice(timings, counts, second);
        if (at) move({ line: Math.min(to, Math.max(from, at.line)), word: at.line < from ? 0 : at.word });
        frame = requestAnimationFrame(tick);
      };
      const voice = speak(clip.key, clip.lines.slice(from, to + 1).join(' '), {
        startSec: from === 0 ? undefined : timings[from]!.start,
        endSec: to === clip.lines.length - 1 ? undefined : end,
        onTimeUpdate: (second) => {
          heard = second;
          heardAt = performance.now();
        },
      });
      frame = requestAnimationFrame(tick);
      await voice;
      cancelAnimationFrame(frame);
    } else {
      for (let line = from; line <= to && (line === from ? alive() : undisturbed()); line += 1) {
        const words = countWords(clip.lines[line]!);
        const pace = muted ? SILENT_PACE_MS : SPOKEN_PACE_MS;
        let word = 0;
        move({ line, word });
        const timer = window.setInterval(() => {
          word = Math.min(words - 1, word + 1);
          if (undisturbed()) move({ line, word });
        }, pace);
        // A device without a Vietnamese voice may never report the end, so the wait is bounded.
        const voice = muted ? undefined : speak(null, clip.lines[line]!);
        await Promise.all([wait(words * pace + 160), Promise.race([voice, wait(words * 900 + 1500)])]);
        window.clearInterval(timer);
      }
    }

    if (!alive()) return false;
    setCursor(null);
    setSpeaking(false);
    return undisturbed();
  }, []);

  return { cursor, speaking, say, stop };
}
