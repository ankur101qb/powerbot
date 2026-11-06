import { ClueTier } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;

  private getContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Satisfying tactile mechanical arcade "THUNK + BEEP" when pressing the buzzer!
   */
  playBuzzerThunk() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Physical low mechanical thunk
    const oscLow = ctx.createOscillator();
    const gainLow = ctx.createGain();
    oscLow.type = 'triangle';
    oscLow.frequency.setValueAtTime(165, now);
    oscLow.frequency.exponentialRampToValueAtTime(48, now + 0.11);

    gainLow.gain.setValueAtTime(0.45, now);
    gainLow.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

    oscLow.connect(gainLow);
    gainLow.connect(ctx.destination);
    oscLow.start(now);
    oscLow.stop(now + 0.13);

    // 2. Crisp game-show lock-in ping
    const oscHigh = ctx.createOscillator();
    const gainHigh = ctx.createGain();
    oscHigh.type = 'sine';
    oscHigh.frequency.setValueAtTime(660, now + 0.03);
    oscHigh.frequency.setValueAtTime(880, now + 0.09);

    gainHigh.gain.setValueAtTime(0.22, now + 0.03);
    gainHigh.gain.exponentialRampToValueAtTime(0.008, now + 0.25);

    oscHigh.connect(gainHigh);
    gainHigh.connect(ctx.destination);
    oscHigh.start(now + 0.03);
    oscHigh.stop(now + 0.26);
  }

  /**
   * Celebratory chime scaled to Gold (30pt), Silver (20pt), or Bronze (10pt) tier!
   */
  playCorrectChime(tier: ClueTier) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes =
      tier === 'GOLD'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5] // C5 E5 G5 C6 E6 fanfare!
        : tier === 'SILVER'
        ? [523.25, 659.25, 783.99, 1046.5] // C5 E5 G5 C6
        : [523.25, 659.25, 783.99]; // C5 E5 G5

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tier === 'GOLD' ? 'triangle' : 'sine';
      const startTime = now + idx * 0.075;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.25, startTime);
      gain.gain.exponentialRampToValueAtTime(0.008, startTime + 0.32);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.34);
    });
  }

  /**
   * Gentle, non-punishing low double-note for missed questions
   */
  playGentleMiss() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const freqs = [330, 261.63]; // E4 -> C4 gentle descend
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const startTime = now + idx * 0.14;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.18, startTime);
      gain.gain.exponentialRampToValueAtTime(0.008, startTime + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.27);
    });
  }

  /**
   * Alert sound when a Ghost Opponent buzzes in
   */
  playGhostBuzz() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const freqs = [440, 554.37];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const startTime = now + idx * 0.08;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.12, startTime);
      gain.gain.exponentialRampToValueAtTime(0.008, startTime + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.2);
    });
  }

  /**
   * Grand celebration fanfare when capping out at 5 points or unlocking a Lab upgrade!
   */
  playVictoryFanfare() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const chordSeq = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    const delays = [0, 0.09, 0.18, 0.27, 0.42, 0.52, 0.65];

    chordSeq.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const startTime = now + delays[i];
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.28, startTime);
      gain.gain.exponentialRampToValueAtTime(0.008, startTime + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.42);
    });
  }
}

export const soundEngine = new SoundEngine();
