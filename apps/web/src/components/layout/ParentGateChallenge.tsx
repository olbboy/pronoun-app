import { audioEngine } from '@/lib/audio-engine';
import { checkGateAnswer, createGateChallenge, GATE_LENGTH, type GateChallenge } from '@/lib/parent-gate';
import { cn } from '@/lib/utils';
import { Delete } from 'lucide-react';
import { useState } from 'react';

const KEYPAD = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

const KEY_CLASS =
  'inline-flex min-h-14 items-center justify-center rounded-2xl border border-border/80 bg-card font-display text-2xl font-extrabold tabular-nums text-foreground shadow-craft-sm transition-[background-color,transform] duration-150 ease-[var(--ease-ui)] hover:bg-muted active:scale-[0.96] cursor-pointer short:min-h-11 short:text-xl';

/** Records, for this browser session only, that an adult has passed the gate. */
export function rememberParentUnlocked() {
  try {
    window.sessionStorage.setItem('vanvui_parent_unlocked', '1');
  } catch {
    // ignore storage restrictions
  }
}

export function isParentUnlocked(): boolean {
  try {
    return window.sessionStorage.getItem('vanvui_parent_unlocked') === '1';
  } catch {
    return false;
  }
}

/**
 * The adult check itself: three digits written as words, answered on a built-in keypad.
 * A child who cannot read yet cannot pass, a parent passes in about two seconds, and the system
 * keyboard never opens (it would cover the challenge on a phone held sideways).
 * Mount it fresh each time the gate opens: it draws a new challenge on mount.
 */
export function ParentGateChallenge({ onPassed }: { onPassed: () => void }) {
  const [challenge, setChallenge] = useState<GateChallenge>(() => createGateChallenge());
  const [entered, setEntered] = useState<number[]>([]);
  const [wrong, setWrong] = useState(false);

  function press(digit: number) {
    if (entered.length >= GATE_LENGTH) return;
    audioEngine.playWoodTap(440 + digit * 18);
    const next = [...entered, digit];
    setWrong(false);
    setEntered(next);

    const result = checkGateAnswer(challenge, next);
    if (result === 'correct') {
      rememberParentUnlocked();
      onPassed();
    } else if (result === 'wrong') {
      // A fresh challenge after every miss, so random tapping never converges on the answer.
      setWrong(true);
      setEntered([]);
      setChallenge(createGateChallenge());
    }
  }

  return (
    <div className="short:grid short:grid-cols-[1fr_1.1fr] short:items-center short:gap-5">
      <div>
        <p className="text-sm font-semibold text-muted-foreground">Ba mẹ bấm ba số sau theo đúng thứ tự:</p>
        <p
          className="mt-2 text-balance font-display text-[1.7rem] font-extrabold leading-snug text-foreground"
          aria-live="polite"
          data-testid="parent-gate-words"
        >
          {challenge.words.join(' · ')}
        </p>

        <div className="mt-3 flex items-center gap-2.5" aria-hidden="true">
          {Array.from({ length: GATE_LENGTH }, (_, i) => (
            <span
              key={i}
              className={cn(
                'h-3.5 w-3.5 rounded-full border-2 transition-[background-color,border-color] duration-150',
                i < entered.length ? 'border-ocean bg-ocean' : 'border-border bg-transparent'
              )}
            />
          ))}
        </div>

        <p
          role="status"
          className={cn('mt-2 min-h-5 text-sm font-semibold text-coral-ink', wrong ? 'visible' : 'invisible')}
        >
          Chưa đúng. Ba mẹ thử với ba số mới nhé.
        </p>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 short:mt-0" role="group" aria-label="Bàn phím số">
        {KEYPAD.map((digit) => (
          <button key={digit} type="button" className={KEY_CLASS} onClick={() => press(digit)}>
            {digit}
          </button>
        ))}
        <span aria-hidden="true" />
        <button type="button" className={KEY_CLASS} onClick={() => press(0)}>
          0
        </button>
        <button
          type="button"
          className={cn(KEY_CLASS, 'text-muted-foreground')}
          onClick={() => {
            setWrong(false);
            setEntered((prev) => prev.slice(0, -1));
          }}
          aria-label="Xoá số vừa bấm"
        >
          <Delete className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}
