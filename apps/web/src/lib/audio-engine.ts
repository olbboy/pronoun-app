import { TONE_CATALOG, type ToneId } from '@vanvui/phonics-engine';

interface AudioManifest {
  engine: string;
  voice?: string;
  version?: string;
  durations?: Record<string, number>;
  clips: Record<string, string>;
}

/**
 * Deep Module: Multi-tier Vietnamese Phonics Audio Engine
 * Tier 1: Pre-rendered neural MP3 clips served free from Cloudflare Workers Static Assets
 * Tier 2: Web Speech API (`vi-VN`) fallback for any custom parent word or free-form blend
 * Tier 3: Zero-latency Web Audio API Montessori wooden marimba & 6-tone pitch glide synth
 */
class PhonicsAudioEngine {
  private manifest: AudioManifest | null = null;
  private manifestPromise: Promise<AudioManifest | null> | null = null;
  private audioCache = new Map<string, HTMLAudioElement>();
  private activeAudio: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private muted = false;
  private rate = 0.88;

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

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) this.audioCtx = new Ctx();
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {});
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
        .catch(() => null);
    }
    return this.manifestPromise;
  }

  stopAll() {
    if (this.activeAudio) {
      this.activeAudio.pause();
      this.activeAudio.currentTime = 0;
      this.activeAudio = null;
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

  /** Joyful bamboo-marimba 3-note celebration chord */
  playCelebrationChime() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.085;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.13, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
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

  /** Returns real playback duration (seconds) of a pre-rendered clip adjusted for current rate */
  async getClipDuration(clipKey: string | null): Promise<number | null> {
    if (!clipKey) return null;
    const manifest = await this.loadManifest();
    const rawSec = manifest?.durations?.[clipKey];
    if (typeof rawSec !== 'number' || !Number.isFinite(rawSec) || rawSec <= 0) return null;
    const playbackRate = Math.max(0.75, Math.min(1.15, this.rate / 0.88));
    return rawSec / playbackRate;
  }

  /** Plays pre-rendered MP3 clip by manifest key; falls back to Web Speech `vi-VN` */
  async playClipOrSpeak(clipKey: string | null, fallbackText: string): Promise<void> {
    if (this.muted) return;
    this.stopAll();

    if (clipKey) {
      const manifest = await this.loadManifest();
      const url = manifest?.clips[clipKey];
      if (url) {
        try {
          await this.playAudioUrl(url);
          return;
        } catch {
          // Fall through cleanly to Web Speech API
        }
      }
    }

    await this.speakVietnamese(fallbackText);
  }

  private playAudioUrl(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      let el = this.audioCache.get(url);
      if (!el) {
        el = new Audio(url);
        el.preload = 'auto';
        this.audioCache.set(url, el);
      }
      el.currentTime = 0;
      el.playbackRate = Math.max(0.75, Math.min(1.15, this.rate / 0.88));
      this.activeAudio = el;

      const cleanup = () => {
        el?.removeEventListener('ended', onEnd);
        el?.removeEventListener('error', onErr);
      };
      const onEnd = () => {
        cleanup();
        resolve();
      };
      const onErr = () => {
        cleanup();
        reject(new Error(`Audio failed: ${url}`));
      };
      el.addEventListener('ended', onEnd, { once: true });
      el.addEventListener('error', onErr, { once: true });
      el.play().catch((err) => {
        cleanup();
        reject(err);
      });
    });
  }

  speakVietnamese(text: string): Promise<void> {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'vi-VN';
        utter.rate = this.rate;
        utter.pitch = 1.04;
        const voices = window.speechSynthesis.getVoices();
        const viVoice = voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
        if (viVoice) utter.voice = viVoice;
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
