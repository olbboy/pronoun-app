import { TONE_CATALOG, type ToneId } from '@vanvui/phonics-engine';
import type { VoiceRegion } from '@vanvui/shared-contracts';

export interface VoiceRoleMeta {
  code: string;
  label: string;
  role: string;
}

export interface RegionManifestPack {
  id: VoiceRegion;
  label: string;
  voiceName: string;
  voiceCode: string;
  durations: Record<string, number>;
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

interface CachedAudioNode {
  el: HTMLAudioElement;
  gain: GainNode | null;
}

/**
 * Deep Module: Multi-tier Bi-Regional Vietnamese Phonics Audio Engine
 * Tier 1: Gain-balanced 96kbps studio MP3 packs for BOTH Miền Bắc (Cô Ngọc Huyền 2.0)
 *         and Miền Nam (Cô Thanh Mai Pro) with independent Web Audio GainNode volume (20%–150%)
 * Tier 2: Warm Web Speech API (`vi-VN`) fallback ONLY for custom parent words or unseen blends
 * Tier 3: Zero-latency Web Audio API Montessori wooden marimba, sparkle pops & 6-tone pitch glide
 */
class PhonicsAudioEngine {
  private manifest: AudioManifest | null = null;
  private manifestPromise: Promise<AudioManifest | null> | null = null;
  private audioCache = new Map<string, CachedAudioNode>();
  private activeNode: CachedAudioNode | null = null;
  private activeRole: 'teacher' | 'buddy' = 'teacher';
  private audioCtx: AudioContext | null = null;
  private masterLimiter: DynamicsCompressorNode | null = null;
  private muted = false;
  private rate = 1.0;
  private teacherRegion: VoiceRegion = 'north';
  private praiseRegion: VoiceRegion = 'south';
  private teacherVolume = 1.0;
  private praiseVolume = 1.0;
  private playToken = 0;
  private pendingTimer: number | null = null;
  private lastPraiseIdx = new Map<PraiseKind, number>();

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) this.stopAll();
  }

  isMuted(): boolean {
    return this.muted;
  }

  setRate(rate: number) {
    this.rate = Math.max(0.65, Math.min(1.15, rate));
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
    // Apply live volume immediately if audio is currently playing
    if (this.activeNode) {
      const targetVol = this.activeRole === 'buddy' ? this.praiseVolume : this.teacherVolume;
      this.applyNodeVolume(this.activeNode, targetVol);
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

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) this.audioCtx = new Ctx();
    }
    if (this.audioCtx && !this.masterLimiter) {
      const limiter = this.audioCtx.createDynamicsCompressor();
      limiter.threshold.value = -1.0;
      limiter.knee.value = 4.0;
      limiter.ratio.value = 12.0;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.05;
      limiter.connect(this.audioCtx.destination);
      this.masterLimiter = limiter;
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  private applyNodeVolume(node: CachedAudioNode, vol: number) {
    const clamped = Math.max(0.2, Math.min(1.5, vol));
    if (node.gain && this.audioCtx) {
      node.el.volume = 1.0;
      node.gain.gain.setTargetAtTime(clamped, this.audioCtx.currentTime, 0.01);
    } else {
      node.el.volume = Math.min(1.0, clamped);
    }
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
        .catch(() => null);
    }
    return this.manifestPromise;
  }

  stopAll() {
    this.playToken += 1;
    if (this.pendingTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
    if (this.activeNode) {
      this.activeNode.el.pause();
      this.activeNode.el.currentTime = 0;
      this.activeNode = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  /** Soft wooden Montessori tap sound */
  playWoodTap(pitchHz = 440) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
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

  /** Bright rising 2-note wooden glockenspiel pop for joyful tile interactions */
  playSparklePop() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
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

  /** Soft playful marimba nudge (gentle Montessori retry cue, never harsh) */
  playGentleBoing() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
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

  /** Joyful bamboo-marimba celebration arpeggio */
  playCelebrationChime() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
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
      osc.stop(start + 0.30);
    });
  }

  /** Acoustic pitch glide tracing the exact contour of any of the 6 Vietnamese tones */
  playToneContour(toneId: ToneId) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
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

  /** Returns real playback duration (seconds) of a pre-rendered clip for the active region & rate */
  async getClipDuration(clipKey: string | null): Promise<number | null> {
    if (!clipKey) return null;
    const manifest = await this.loadManifest();
    const role = this.roleForClipKey(clipKey);
    const region = this.regionForRole(role);
    const rawSec =
      manifest?.regions?.[region]?.durations?.[clipKey] ?? manifest?.durations?.[clipKey];
    if (typeof rawSec !== 'number' || !Number.isFinite(rawSec) || rawSec <= 0) return null;
    const playbackRate = Math.max(0.75, Math.min(1.15, this.rate));
    return rawSec / playbackRate;
  }

  /** Plays a varied praise/encouragement clip in the active praiseRegion & praiseVolume */
  async playPraise(kind: PraiseKind, opts?: { delayMs?: number }): Promise<void> {
    if (this.muted) return;
    const pool = PRAISE_POOLS[kind];
    if (!pool || pool.length === 0) return;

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
      await new Promise<void>((resolve) => {
        this.pendingTimer = window.setTimeout(() => {
          this.pendingTimer = null;
          resolve();
        }, delayMs);
      });
      if (this.muted || token !== this.playToken) return;
      await this.playClipInternal(picked.key, picked.fallback, token);
      return;
    }

    await this.playClipOrSpeak(picked.key, picked.fallback);
  }

  /** Plays pre-rendered MP3 clip in the selected region & role volume; falls back to Web Speech ONLY when absent/broken */
  async playClipOrSpeak(clipKey: string | null, fallbackText: string): Promise<void> {
    if (this.muted) return;
    this.stopAll();
    const token = this.playToken;
    await this.playClipInternal(clipKey, fallbackText, token);
  }

  private async playClipInternal(
    clipKey: string | null,
    fallbackText: string,
    token: number
  ): Promise<void> {
    if (this.muted || token !== this.playToken) return;
    const role = this.roleForClipKey(clipKey);

    if (clipKey) {
      const manifest = await this.loadManifest();
      if (this.muted || token !== this.playToken) return;
      const region = this.regionForRole(role);
      const url = manifest?.regions?.[region]?.clips?.[clipKey] ?? manifest?.clips[clipKey];
      if (url) {
        try {
          await this.playAudioUrl(url, role, token);
          return;
        } catch (err) {
          const name = err instanceof Error ? err.name : '';
          if (name === 'AbortError' || name === 'NotAllowedError' || token !== this.playToken) {
            return;
          }
        }
      }
    }

    if (this.muted || token !== this.playToken) return;
    await this.speakVietnamese(fallbackText, token, role);
  }

  private getOrCreateAudioNode(url: string): CachedAudioNode {
    let cached = this.audioCache.get(url);
    if (cached) return cached;

    const el = new Audio(url);
    el.preload = 'auto';
    let gain: GainNode | null = null;
    const ctx = this.ensureContext();
    if (ctx && this.masterLimiter) {
      try {
        const src = ctx.createMediaElementSource(el);
        gain = ctx.createGain();
        src.connect(gain);
        gain.connect(this.masterLimiter);
      } catch {
        gain = null;
      }
    }
    cached = { el, gain };
    this.audioCache.set(url, cached);
    return cached;
  }

  private playAudioUrl(url: string, role: 'teacher' | 'buddy', token: number): Promise<void> {
    return new Promise((resolve, reject) => {
      if (token !== this.playToken) {
        const abort = new Error('Playback superseded');
        abort.name = 'AbortError';
        reject(abort);
        return;
      }

      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }

      const node = this.getOrCreateAudioNode(url);
      const { el } = node;
      el.currentTime = 0;
      el.playbackRate = Math.max(0.75, Math.min(1.15, this.rate));
      this.applyNodeVolume(node, this.volumeForRole(role));
      this.activeNode = node;
      this.activeRole = role;

      const cleanup = () => {
        el.removeEventListener('ended', onEnd);
        el.removeEventListener('error', onErr);
      };
      const onEnd = () => {
        cleanup();
        if (this.activeNode === node) this.activeNode = null;
        resolve();
      };
      const onErr = () => {
        cleanup();
        if (this.activeNode === node) this.activeNode = null;
        reject(new Error(`Audio failed: ${url}`));
      };
      el.addEventListener('ended', onEnd, { once: true });
      el.addEventListener('error', onErr, { once: true });
      el.play().catch((err) => {
        cleanup();
        if (this.activeNode === node) this.activeNode = null;
        reject(err);
      });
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
        utter.rate = this.rate;
        utter.pitch = 1.06;
        utter.volume = Math.min(1.0, this.volumeForRole(role));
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
