import type { ISoundEngine, SoundEffectType } from '@/types';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  try {
    if (!sharedAudioCtx) {
      sharedAudioCtx = new Ctor();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {
        // Ignore autoplay policy rejections before user gesture
      });
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

interface ToneStep {
  freq: number;
  startOffset: number;
  duration: number;
  gain: number;
  type: OscillatorType;
}

const SOUND_PROFILES: Record<SoundEffectType, readonly ToneStep[]> = {
  flip: [{ freq: 420, startOffset: 0, duration: 0.055, gain: 0.04, type: 'sine' }],
  tick: [{ freq: 680, startOffset: 0, duration: 0.035, gain: 0.03, type: 'triangle' }],
  correct: [
    { freq: 523.25, startOffset: 0, duration: 0.09, gain: 0.055, type: 'sine' },
    { freq: 659.25, startOffset: 0.075, duration: 0.13, gain: 0.06, type: 'sine' },
  ],
  wrong: [
    { freq: 290, startOffset: 0, duration: 0.09, gain: 0.05, type: 'triangle' },
    { freq: 220, startOffset: 0.085, duration: 0.14, gain: 0.045, type: 'triangle' },
  ],
  complete: [
    { freq: 523.25, startOffset: 0, duration: 0.09, gain: 0.055, type: 'sine' },
    { freq: 659.25, startOffset: 0.08, duration: 0.09, gain: 0.06, type: 'sine' },
    { freq: 783.99, startOffset: 0.16, duration: 0.18, gain: 0.065, type: 'sine' },
  ],
  pomodoro: [
    { freq: 587.33, startOffset: 0, duration: 0.14, gain: 0.06, type: 'sine' },
    { freq: 880, startOffset: 0.14, duration: 0.24, gain: 0.06, type: 'sine' },
    { freq: 1174.66, startOffset: 0.3, duration: 0.3, gain: 0.05, type: 'sine' },
  ],
};

export function playEffect(type: SoundEffectType, enabled: boolean = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const steps = SOUND_PROFILES[type];
    const now = ctx.currentTime;
    for (const step of steps) {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = step.type;
      osc.frequency.setValueAtTime(step.freq, now + step.startOffset);

      gainNode.gain.setValueAtTime(0.0001, now + step.startOffset);
      gainNode.gain.exponentialRampToValueAtTime(step.gain, now + step.startOffset + 0.012);
      gainNode.gain.exponentialRampToValueAtTime(
        0.0001,
        now + step.startOffset + Math.max(0.025, step.duration),
      );

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(now + step.startOffset);
      osc.stop(now + step.startOffset + step.duration + 0.02);
    }
  } catch {
    // Gracefully stay silent in restricted or headless audio environments
  }
}

export const soundEngine: ISoundEngine = {
  playEffect,
};
