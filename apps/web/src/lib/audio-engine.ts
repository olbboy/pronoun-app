import { TONE_CATALOG, type PoemInstrument, type ToneId } from '@vanvui/phonics-engine';
import type { VoiceRegion } from '@vanvui/shared-contracts';
import { haptics, onAppLifecycle } from './platform';

export interface VoiceRoleMeta {
  code: string;
  label: string;
  role: string;
}

export interface AudioSectionTiming {
  kind: 'title' | 'panel' | 'chapter' | 'takeaway' | 'moral' | 'line';
  number: number;
  start: number;
  end: number;
}

export interface PlayClipOptions {
  startSec?: number;
  endSec?: number;
  onTimeUpdate?: (currentSec: number, durationSec: number) => void;
}

export interface RegionManifestPack {
  id: VoiceRegion;
  label: string;
  voiceName: string;
  voiceCode: string;
  durations: Record<string, number>;
  timings?: Record<string, AudioSectionTiming[]>;
  clips: Record<string, string>;
}

export interface AudioManifest {
  pipeline?: string;
  engine: string;
  voice?: string;
  voices?: {
    teacher: VoiceRoleMeta;
    buddy: VoiceRoleMeta;
  };
  regions?: Record<VoiceRegion, RegionManifestPack>;
  clipCount?: number;
  version?: string;
  durations?: Record<string, number>;
  clips: Record<string, string>;
}

export type PraiseKind = 'correct' | 'retry' | 'finish' | 'welcome' | 'onboard';

export interface VoicePreferences {
  teacherRegion?: VoiceRegion;
  praiseRegion?: VoiceRegion;
  teacherVolume?: number;
  praiseVolume?: number;
}

const PRAISE_POOLS: Record<PraiseKind, readonly { key: string; fallback: string }[]> = {
  correct: [
    { key: 'praise/great', fallback: 'Oa! Giỏi quá bé ơi!' },
    { key: 'praise/correct', fallback: 'Hoan hô! Đúng rồi nè bé ơi!' },
    { key: 'praise/cheer-star', fallback: 'Tuyệt cú mèo! Tặng bé một ngôi sao lấp lánh nè!' },
    { key: 'praise/cheer-clap', fallback: 'Vỗ tay hoan hô! Bé nghe tinh quá đi thôi!' },
    { key: 'praise/cheer-yay', fallback: 'A ha! Bé giỏi quá chừng luôn nè!' },
    { key: 'praise/cheer-super', fallback: 'Xuất sắc quá bé yêu ơi! Mình chơi tiếp nha!' },
  ],
  retry: [
    { key: 'praise/retry', fallback: 'Gần đúng rồi nè! Bé nghe lại cùng Gà Nắng nhé!' },
    { key: 'praise/retry-2', fallback: 'Ồ, suýt nữa thì đúng rồi! Mình bấm loa nghe lại một chút nha!' },
    { key: 'praise/retry-3', fallback: 'Không sao đâu bé ơi! Mình thử lại lần nữa nào, bé làm được mà!' },
  ],
  finish: [
    { key: 'praise/awesome', fallback: 'Tuyệt vời lắm! Bé đã hoàn thành bài học rồi! Hoan hô bé!' },
    { key: 'praise/finish-2', fallback: 'Oa, bé siêu quá đi! Hôm nay bé học giỏi lắm luôn!' },
    { key: 'praise/finish-3', fallback: 'Chúc mừng bé yêu! Gà Nắng tự hào về bé quá đi thôi!' },
  ],
  welcome: [
    {
      key: 'praise/welcome',
      fallback: 'Xin chào bé yêu! Chào mừng bé đến với ngôi làng Vần Vui cùng Gà Nắng nhé!',
    },
  ],
  onboard: [
    {
      key: 'praise/onboard-done',
      fallback: 'A ha! Chúng mình là bạn thân rồi nhé! Cùng khám phá thế giới chữ cái nào!',
    },
  ],
};

/** Textbook standard 1ms 44.1kHz 16-bit mono PCM silent WAV for unlocking singleton HTMLAudioElement on iPadOS Safari */
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRnwAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

/**
 * Deep Module: iOS/iPadOS-Native Multi-Tier Bi-Regional Vietnamese Phonics Audio Engine
 * Tier 1: Singleton plain native `HTMLAudioElement` (`<audio>`) with eager manifest preloading,
 *         synchronous user-gesture `.play()`, HTTP 206 Range streaming, and 1.0x default rate.
 *         - Always uses iPadOS `playback` audio session (audible even when Silent Mode is ON).
 *         - NEVER routes through `createMediaElementSource()` or `AudioBufferSourceNode`
 *           (eliminating both WebKit crackling/stuttering and iPad Silent Mode muting).
 * Tier 2: Warm Web Speech API (`vi-VN`) fallback ONLY for custom parent words or unseen blends.
 * Tier 3: Zero-latency Web Audio API Montessori wooden taps, sparkle pops & 6-tone pitch glide
 *         (guarded so oscillators never queue onto a suspended Safari AudioContext).
 */
class PhonicsAudioEngine {
  private manifest: AudioManifest | null = null;
  private manifestPromise: Promise<AudioManifest | null> | null = null;
  private voiceEl: HTMLAudioElement | null = null;
  private currentVoiceSrc: string | null = null;
  private isPlayingVoice = false;
  private activeCleanup: (() => void) | null = null;
  private activeRole: 'teacher' | 'buddy' = 'teacher';
  private audioCtx: AudioContext | null = null;
  private unlockBound = false;
  private unlockHandler: (() => void) | null = null;
  private voiceElUnlocked = false;
  private ctxUnlocked = false;
  private muted = false;
  private rate = 1.0;
  private teacherRegion: VoiceRegion = 'north';
  private praiseRegion: VoiceRegion = 'south';
  private teacherVolume = 1.0;
  private praiseVolume = 1.0;
  private playToken = 0;
  private pendingTimer: number | null = null;
  private pendingTimerResolve: (() => void) | null = null;
  private lastPraiseIdx = new Map<PraiseKind, number>();

  constructor() {
    if (typeof window !== 'undefined') {
      this.activatePlaybackAudioSession();
      this.ensureVoiceElement();
      void this.loadManifest();
      this.bindIosUnlockGesture();
      onAppLifecycle((event) => (event === 'pause' ? this.stopAll() : this.handleAppResume()));
    }
  }

  /**
   * Returning from the Home Screen, a phone call or Siri: iOS may have reset the audio session and
   * suspended the AudioContext. Re-arm both; if the resume needs a gesture, the next tap's SFX call
   * resumes it.
   */
  private handleAppResume() {
    this.activatePlaybackAudioSession();
    const ctx = this.audioCtx;
    if (ctx && ctx.state !== 'running') {
      void ctx.resume().catch(() => {});
    }
  }

  /** Requests iOS/iPadOS 17+ `playback` audio session so Web Audio SFX also bypass Silent Mode */
  private activatePlaybackAudioSession() {
    if (typeof navigator === 'undefined') return;
    try {
      if ('audioSession' in navigator) {
        const nav = navigator as unknown as { audioSession?: { type: string } };
        if (nav.audioSession && nav.audioSession.type !== 'playback') {
          nav.audioSession.type = 'playback';
        }
      }
    } catch {
      // Unsupported browser or restricted context — non-fatal
    }
  }

  /** Creates ONE persistent plain native HTMLAudioElement (NEVER connected to createMediaElementSource) */
  private ensureVoiceElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.voiceEl) {
      const el = new Audio();
      el.preload = 'auto';
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', '');
      this.voiceEl = el;
    }
    return this.voiceEl;
  }

  /**
   * Synchronously primes the singleton HTMLAudioElement inside a user tap gesture.
   * NEVER pauses the element inside `.then()` (avoids racing with real playback started right after).
   */
  private primeVoiceElementSync() {
    if (this.voiceElUnlocked || this.isPlayingVoice) return;
    const el = this.ensureVoiceElement();
    if (!el) return;
    try {
      this.currentVoiceSrc = SILENT_WAV_DATA_URI;
      el.src = SILENT_WAV_DATA_URI;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            this.voiceElUnlocked = true;
            this.maybeRemoveUnlockListeners();
          })
          .catch(() => {
            // Retry on next gesture
          });
      } else {
        this.voiceElUnlocked = true;
        this.maybeRemoveUnlockListeners();
      }
    } catch {
      // Retry on next gesture
    }
  }

  private maybeRemoveUnlockListeners() {
    if (typeof window === 'undefined' || !this.unlockHandler) return;
    if (this.voiceElUnlocked && this.ctxUnlocked) {
      window.removeEventListener('touchend', this.unlockHandler, false);
      window.removeEventListener('click', this.unlockHandler, false);
      window.removeEventListener('keydown', this.unlockHandler, false);
      this.unlockHandler = null;
    }
  }

  /**
   * Bubble-phase unlock listener (runs AFTER React button onClick so real speaker clicks play directly).
   * Keeps listening until BOTH singleton HTMLAudioElement and AudioContext are genuinely unlocked.
   */
  private bindIosUnlockGesture() {
    if (typeof window === 'undefined' || this.unlockBound) return;
    this.unlockBound = true;

    const unlock = () => {
      this.activatePlaybackAudioSession();

      if (!this.voiceElUnlocked && !this.isPlayingVoice) {
        this.primeVoiceElementSync();
      }

      if (!this.ctxUnlocked) {
        const ctx = this.ensureContext();
        if (ctx) {
          try {
            if (ctx.state === 'suspended') {
              void ctx
                .resume()
                .then(() => {
                  if (ctx.state === 'running') {
                    this.ctxUnlocked = true;
                    this.maybeRemoveUnlockListeners();
                  }
                })
                .catch(() => {});
            }
            const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
            const src = ctx.createBufferSource();
            src.buffer = silent;
            src.connect(ctx.destination);
            src.start(0);
            if (ctx.state === 'running') {
              this.ctxUnlocked = true;
            }
          } catch {
            // Retry on next gesture
          }
        }
      }

      this.maybeRemoveUnlockListeners();
    };

    this.unlockHandler = unlock;
    window.addEventListener('touchend', unlock, { capture: false, passive: true });
    window.addEventListener('click', unlock, { capture: false, passive: true });
    window.addEventListener('keydown', unlock, { capture: false, passive: true });
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) this.stopAll();
  }

  isMuted(): boolean {
    return this.muted;
  }

  setRate(rate: number) {
    this.rate = Math.max(0.85, Math.min(1.15, rate));
  }

  getRate(): number {
    return this.rate;
  }

  setVoicePreferences(prefs: VoicePreferences) {
    if (prefs.teacherRegion === 'north' || prefs.teacherRegion === 'south') {
      this.teacherRegion = prefs.teacherRegion;
    }
    if (prefs.praiseRegion === 'north' || prefs.praiseRegion === 'south') {
      this.praiseRegion = prefs.praiseRegion;
    }
    if (typeof prefs.teacherVolume === 'number' && Number.isFinite(prefs.teacherVolume)) {
      this.teacherVolume = Math.max(0.2, Math.min(1.5, prefs.teacherVolume));
    }
    if (typeof prefs.praiseVolume === 'number' && Number.isFinite(prefs.praiseVolume)) {
      this.praiseVolume = Math.max(0.2, Math.min(1.5, prefs.praiseVolume));
    }
    if (this.voiceEl && this.isPlayingVoice) {
      const targetVol = this.volumeForRole(this.activeRole);
      this.voiceEl.volume = Math.max(0, Math.min(1.0, targetVol));
    }
  }

  private roleForClipKey(clipKey: string | null): 'teacher' | 'buddy' {
    return clipKey?.startsWith('praise/') ? 'buddy' : 'teacher';
  }

  private volumeForRole(role: 'teacher' | 'buddy'): number {
    return role === 'buddy' ? this.praiseVolume : this.teacherVolume;
  }

  private regionForRole(role: 'teacher' | 'buddy'): VoiceRegion {
    return role === 'buddy' ? this.praiseRegion : this.teacherRegion;
  }

  private getEffectiveRate(): number {
    // Snap near-1.0 values to exact 1.0 so native CoreAudio bypasses WSOLA time-stretching completely
    return Math.abs(this.rate - 1.0) < 0.015 ? 1.0 : this.rate;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) this.audioCtx = new Ctx();
    }
    return this.audioCtx;
  }

  async loadManifest(): Promise<AudioManifest | null> {
    if (this.manifest) return this.manifest;
    if (!this.manifestPromise) {
      this.manifestPromise = fetch('/audio/manifest.json', { cache: 'no-cache' })
        .then((res) => (res.ok ? (res.json() as Promise<AudioManifest>) : null))
        .then((data) => {
          this.manifest = data;
          return data;
        })
        .catch(() => {
          this.manifestPromise = null;
          return null;
        });
    }
    return this.manifestPromise;
  }

  private resolveClipUrlSync(clipKey: string | null, role: 'teacher' | 'buddy'): string | null {
    if (!clipKey || !this.manifest) return null;
    const region = this.regionForRole(role);
    const rawUrl =
      this.manifest.regions?.[region]?.clips?.[clipKey] ?? this.manifest.clips[clipKey] ?? null;
    if (!rawUrl) return null;
    // Bust pre-Worker edge/Safari cache entries that lacked HTTP 206 Partial Content headers
    return rawUrl.includes('?') ? `${rawUrl}&r=206` : `${rawUrl}?r=206`;
  }

  /** Synchronous duration lookup from preloaded manifest (0 awaits — preserves Safari tap gesture stack) */
  getClipDurationSync(clipKey: string | null): number | null {
    if (!clipKey || !this.manifest) return null;
    const role = this.roleForClipKey(clipKey);
    const region = this.regionForRole(role);
    const rawSec =
      this.manifest.regions?.[region]?.durations?.[clipKey] ?? this.manifest.durations?.[clipKey];
    if (typeof rawSec !== 'number' || !Number.isFinite(rawSec) || rawSec <= 0) return null;
    return rawSec / this.getEffectiveRate();
  }

  /** Returns real playback duration (seconds) of a pre-rendered clip for the active region & rate */
  async getClipDuration(clipKey: string | null): Promise<number | null> {
    if (!clipKey) return null;
    await this.loadManifest();
    return this.getClipDurationSync(clipKey);
  }

  /** Names what is playing now. It changes when anything else speaks or everything is stopped. */
  getVoiceTurn(): number {
    return this.playToken;
  }

  stopAll() {
    this.playToken += 1;
    if (this.pendingTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
    if (this.pendingTimerResolve) {
      const resolvePending = this.pendingTimerResolve;
      this.pendingTimerResolve = null;
      resolvePending();
    }
    if (this.activeCleanup) {
      const cleanup = this.activeCleanup;
      this.activeCleanup = null;
      cleanup();
    } else if (this.voiceEl && this.isPlayingVoice) {
      try {
        this.voiceEl.pause();
      } catch {
        // Ignore pause error
      }
      this.isPlayingVoice = false;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  /** Soft wooden Montessori tap sound (only schedules when AudioContext is running) */
  playWoodTap(pitchHz = 440) {
    // Touch feedback is independent of the sound switch.
    haptics.tap();
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state !== 'running') {
      void ctx.resume().catch(() => {});
      return;
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitchHz, now);
    osc.frequency.exponentialRampToValueAtTime(pitchHz * 0.65, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /**
   * The three instruments of "Gõ nhịp": a drum skin that falls in pitch, a dry wood block, and a small gong
   * whose uneven overtones ring on. `strong` is the first beat of a line.
   */
  playInstrument(kind: PoemInstrument, strong = false) {
    haptics.tap();
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state !== 'running') {
      void ctx.resume().catch(() => {});
      return;
    }
    // One sine each: pitch at the hit, pitch it settles on, loudness, seconds it rings.
    const partials: Record<PoemInstrument, ReadonlyArray<readonly [from: number, to: number, level: number, length: number]>> = {
      trong: [
        [strong ? 168 : 208, strong ? 84 : 112, strong ? 0.42 : 0.28, 0.34],
        [strong ? 430 : 540, 190, 0.07, 0.07],
      ],
      mo: [
        [760, 640, 0.3, 0.11],
        [1890, 1700, 0.08, 0.05],
      ],
      'thanh-la': [
        [523, 517, 0.16, 1.3],
        [789, 786, 0.1, 1],
        [1278, 1275, 0.07, 0.7],
        [2010, 2005, 0.04, 0.35],
      ],
    };
    const now = ctx.currentTime;
    for (const [from, to, level, length] of partials[kind]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(to, now + length * 0.5);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(level, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + length);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + length + 0.02);
    }
  }

  /** Bright rising 2-note wooden glockenspiel pop for joyful tile interactions */
  playSparklePop() {
    // Touch feedback is independent of the sound switch. A light tick: the stronger patterns are
    // kept for a right answer and a finished lesson.
    haptics.select();
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state !== 'running') {
      void ctx.resume().catch(() => {});
      return;
    }
    const now = ctx.currentTime;
    const notes = [659.25, 987.77];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.042;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.085);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.09);
    });
  }

  /** Soft playful retry nudge (gentle cue, never harsh) */
  playGentleBoing() {
    // Touch feedback is independent of the sound switch.
    haptics.retry();
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state !== 'running') {
      void ctx.resume().catch(() => {});
      return;
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(330, now);
    osc.frequency.linearRampToValueAtTime(285, now + 0.065);
    osc.frequency.linearRampToValueAtTime(315, now + 0.135);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  /** Joyful celebration arpeggio */
  playCelebrationChime() {
    // Touch feedback is independent of the sound switch.
    haptics.celebrate();
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state !== 'running') {
      void ctx.resume().catch(() => {});
      return;
    }
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.075;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  /** Acoustic pitch glide tracing the exact contour of any of the 6 Vietnamese tones */
  playToneContour(toneId: ToneId) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state !== 'running') {
      void ctx.resume().catch(() => {});
      return;
    }
    const tone = TONE_CATALOG.find((t) => t.id === toneId);
    if (!tone) return;
    const [f1, f2, f3] = tone.pitchHz;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f1, now);
    osc.frequency.linearRampToValueAtTime(f2, now + 0.19);
    osc.frequency.linearRampToValueAtTime(f3, now + 0.38);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.02);
    gain.gain.setValueAtTime(0.13, now + 0.32);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  /** Plays a varied praise/encouragement clip in the active praiseRegion & praiseVolume */
  playPraise(kind: PraiseKind, opts?: { delayMs?: number }): Promise<void> {
    if (this.muted) return Promise.resolve();
    const pool = PRAISE_POOLS[kind];
    if (!pool || pool.length === 0) return Promise.resolve();

    const prevIdx = this.lastPraiseIdx.get(kind) ?? -1;
    let nextIdx = 0;
    if (pool.length > 1) {
      const candidates = pool.map((_, i) => i).filter((i) => i !== prevIdx);
      nextIdx = candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
    }
    this.lastPraiseIdx.set(kind, nextIdx);
    const picked = pool[nextIdx]!;

    const delayMs = opts?.delayMs ?? 0;
    if (delayMs > 0 && typeof window !== 'undefined') {
      this.stopAll();
      const token = this.playToken;
      this.activatePlaybackAudioSession();
      // Prime singleton element synchronously inside this tap BEFORE setTimeout so Safari allows delayed playback
      if (!this.voiceElUnlocked && !this.isPlayingVoice) {
        this.primeVoiceElementSync();
      }
      return new Promise<void>((resolve) => {
        this.pendingTimerResolve = resolve;
        this.pendingTimer = window.setTimeout(() => {
          this.pendingTimer = null;
          this.pendingTimerResolve = null;
          if (this.muted || token !== this.playToken) {
            resolve();
            return;
          }
          void this.playClipWithToken(picked.key, picked.fallback, token).then(resolve);
        }, delayMs);
      });
    }

    // Direct synchronous call stack (0 awaits)
    return this.playClipOrSpeak(picked.key, picked.fallback);
  }

  /** Returns precomputed section start/end timestamps (seconds) for stanza/chapter sync */
  getClipTimings(clipKey: string | null): AudioSectionTiming[] {
    if (!clipKey || !this.manifest?.regions) return [];
    const role = this.roleForClipKey(clipKey);
    const region = this.regionForRole(role);
    return this.manifest.regions[region]?.timings?.[clipKey] ?? [];
  }

  /**
   * Plays pre-rendered MP3 clip in the selected region & role volume; falls back to Web Speech ONLY when absent/broken.
   * Executes `.play()` SYNCHRONOUSLY inside the user tap call stack whenever manifest is already loaded (99.9% of taps).
   */
  playClipOrSpeak(
    clipKey: string | null,
    fallbackText: string,
    opts?: PlayClipOptions
  ): Promise<void> {
    if (this.muted) return Promise.resolve();
    this.stopAll();
    const token = this.playToken;
    this.activatePlaybackAudioSession();
    return this.playClipWithToken(clipKey, fallbackText, token, opts);
  }

  private playClipWithToken(
    clipKey: string | null,
    fallbackText: string,
    token: number,
    opts?: PlayClipOptions
  ): Promise<void> {
    if (this.muted || token !== this.playToken) return Promise.resolve();
    const role = this.roleForClipKey(clipKey);

    if (clipKey) {
      // Fast synchronous path: manifest is already preloaded at boot (ZERO await before el.play()!)
      const syncUrl = this.resolveClipUrlSync(clipKey, role);
      if (syncUrl) {
        return this.playSingletonVoiceUrl(syncUrl, role, token, clipKey, fallbackText, opts);
      }

      // First-tap race protection: if manifest is still fetching, prime singleton element synchronously first
      if (!this.manifest) {
        this.primeVoiceElementSync();
        return this.loadManifest().then(() => {
          if (this.muted || token !== this.playToken) return;
          const loadedUrl = this.resolveClipUrlSync(clipKey, role);
          if (loadedUrl) {
            return this.playSingletonVoiceUrl(loadedUrl, role, token, clipKey, fallbackText, opts);
          }
          return this.speakVietnamese(fallbackText, token, role);
        });
      }
    }

    return this.speakVietnamese(fallbackText, token, role);
  }

  /** Plays a studio MP3 URL directly on the unlocked singleton plain HTMLAudioElement */
  private playSingletonVoiceUrl(
    url: string,
    role: 'teacher' | 'buddy',
    token: number,
    clipKey: string | null,
    fallbackText: string,
    opts?: PlayClipOptions
  ): Promise<void> {
    if (this.muted || token !== this.playToken) return Promise.resolve();
    const el = this.ensureVoiceElement();
    if (!el) {
      return this.speakVietnamese(fallbackText, token, role);
    }

    const effectiveRate = this.getEffectiveRate();
    el.volume = Math.max(0, Math.min(1.0, this.volumeForRole(role)));
    el.defaultPlaybackRate = effectiveRate;
    el.playbackRate = effectiveRate;

    const startSec =
      opts?.startSec !== undefined && Number.isFinite(opts.startSec) && opts.startSec > 0
        ? opts.startSec
        : 0;
    const endSec =
      opts?.endSec !== undefined && Number.isFinite(opts.endSec) && opts.endSec > startSec
        ? opts.endSec
        : null;

    let seekApplied = false;
    if (this.currentVoiceSrc === url && el.readyState >= 1) {
      try {
        el.currentTime = startSec;
        seekApplied = true;
      } catch {
        this.currentVoiceSrc = url;
        el.src = url;
      }
    } else {
      this.currentVoiceSrc = url;
      el.src = url;
    }

    this.isPlayingVoice = true;
    this.activeRole = role;

    return new Promise<void>((resolve) => {
      let settled = false;
      let safetyTimer: number | null = null;

      const settle = () => {
        if (settled) return;
        settled = true;
        resolve();
      };

      const onLoadedMetadata = () => {
        if (settled || seekApplied || startSec <= 0) return;
        try {
          el.currentTime = startSec;
          seekApplied = true;
        } catch {
          // ignore
        }
      };

      const onTimeUpdate = () => {
        if (settled) return;
        const dur =
          Number.isFinite(el.duration) && el.duration > 0
            ? el.duration
            : this.getClipDurationSync(clipKey) ?? 0;
        if (opts?.onTimeUpdate) {
          opts.onTimeUpdate(el.currentTime, dur);
        }
        if (endSec !== null && el.currentTime >= endSec - 0.05) {
          cleanup(true);
          settle();
        }
      };

      const cleanup = (pauseEl: boolean) => {
        el.removeEventListener('ended', onEnded);
        el.removeEventListener('error', onError);
        el.removeEventListener('loadedmetadata', onLoadedMetadata);
        el.removeEventListener('timeupdate', onTimeUpdate);
        if (safetyTimer !== null && typeof window !== 'undefined') {
          window.clearTimeout(safetyTimer);
          safetyTimer = null;
        }
        if (pauseEl) {
          try {
            el.pause();
          } catch {
            // ignore
          }
        }
        if (this.activeCleanup === stopHandler) {
          this.activeCleanup = null;
        }
        this.isPlayingVoice = false;
      };

      const stopHandler = () => {
        cleanup(true);
        settle();
      };

      const onEnded = () => {
        cleanup(false);
        settle();
      };

      const onError = () => {
        cleanup(false);
        if (this.muted || token !== this.playToken) {
          settle();
          return;
        }
        void this.speakVietnamese(fallbackText, token, role).then(settle);
      };

      this.activeCleanup = stopHandler;
      el.addEventListener('ended', onEnded, { once: true });
      el.addEventListener('error', onError, { once: true });
      if (startSec > 0 && !seekApplied) {
        el.addEventListener('loadedmetadata', onLoadedMetadata, { once: true });
      }
      if (opts?.onTimeUpdate || endSec !== null) {
        el.addEventListener('timeupdate', onTimeUpdate);
      }

      if (typeof window !== 'undefined') {
        const durSec = this.getClipDurationSync(clipKey);
        const spanSec = endSec !== null ? Math.max(4, endSec - startSec + 4) : (durSec ?? 15);
        const timeoutMs = Math.max(18000, Math.round(spanSec * 1000 + 8000));
        safetyTimer = window.setTimeout(() => {
          cleanup(true);
          settle();
        }, timeoutMs);
      }

      try {
        const playPromise = el.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              this.voiceElUnlocked = true;
              this.maybeRemoveUnlockListeners();
            })
            .catch((err: unknown) => {
              cleanup(false);
              if (this.muted || token !== this.playToken) {
                settle();
                return;
              }
              const name = err instanceof Error ? err.name : '';
              if (name === 'AbortError' || name === 'NotAllowedError') {
                settle();
                return;
              }
              void this.speakVietnamese(fallbackText, token, role).then(settle);
            });
        } else {
          this.voiceElUnlocked = true;
          this.maybeRemoveUnlockListeners();
        }
      } catch (err) {
        cleanup(false);
        const name = err instanceof Error ? err.name : '';
        if (this.muted || token !== this.playToken || name === 'NotAllowedError') {
          settle();
          return;
        }
        void this.speakVietnamese(fallbackText, token, role).then(settle);
      }
    });
  }

  speakVietnamese(
    text: string,
    token?: number,
    role: 'teacher' | 'buddy' = 'teacher'
  ): Promise<void> {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return Promise.resolve();
    }
    const activeToken = token ?? ++this.playToken;
    return new Promise((resolve) => {
      try {
        if (activeToken !== this.playToken) {
          resolve();
          return;
        }
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'vi-VN';
        utter.rate = Math.max(0.85, Math.min(1.1, this.rate * 0.92));
        utter.pitch = 1.04;
        utter.volume = Math.max(0, Math.min(1.0, this.volumeForRole(role)));
        const voices = window.speechSynthesis.getVoices();
        const viVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('vi'));
        const preferred =
          viVoices.find((v) => /hoaimy|linh|google|an|female/i.test(v.name)) ?? viVoices[0];
        if (preferred) utter.voice = preferred;
        utter.onend = () => resolve();
        utter.onerror = () => resolve();
        window.speechSynthesis.speak(utter);
      } catch {
        resolve();
      }
    });
  }
}

export const audioEngine = new PhonicsAudioEngine();
