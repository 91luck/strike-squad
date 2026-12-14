/** Procedural sound effects (no asset files => loads instantly, fully original, zero licensing). */
export type SfxName =
  | 'fire'
  | 'hit'
  | 'wall'
  | 'explode'
  | 'powerup'
  | 'ability'
  | 'beep'
  | 'go'
  | 'victory'
  | 'defeat'
  | 'astra';

export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  volume = 0.6;
  muted = false;

  /** Browsers only allow audio after a user gesture; call this from a click/tap/key handler. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.apply();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  /** The audio context and the bus everything (music too) goes through, once unlocked. */
  audio(): { ctx: AudioContext; out: AudioNode } | null {
    return this.ctx && this.master ? { ctx: this.ctx, out: this.master } : null;
  }

  setVolume(percent: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, percent / 100));
    this.muted = muted;
    this.apply();
  }

  private apply(): void {
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume * 0.5; // headroom: never painfully loud
  }

  play(name: SfxName): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted || this.volume === 0 || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    switch (name) {
      case 'fire':
        this.noise(t, .085, .12, 4200);
        this.tone(t, 510, 112, .12, 'triangle', .23);
        this.tone(t, 1320, 660, .055, 'sine', .08);
        break;
      case 'hit':
        this.noise(t, .075, .16, 3200);
        this.tone(t, 180, 55, .14, 'sine', .30);
        this.tone(t, 980, 560, .055, 'triangle', .08);
        break;
      case 'wall':
        this.noise(t, 0.09, 0.22, 2200);
        break;
      case 'explode':
        this.noise(t, 0.55, 0.45, 900);
        this.tone(t, 110, 35, 0.5, 'sawtooth', 0.3);
        break;
      case 'powerup':
        [520, 660, 880].forEach((f, i) => this.tone(t + i * 0.07, f, f, 0.09, 'triangle', 0.2));
        break;
      case 'ability':
        this.noise(t, .20, .11, 6000);
        this.tone(t, 105, 230, .27, 'triangle', .20);
        this.tone(t+.035, 293.7, 587.4, .28, 'triangle', .13);
        this.tone(t+.07, 440, 880, .21, 'sine', .10);
        break;
      case 'beep':
        this.tone(t, 440, 440, 0.12, 'square', 0.16);
        break;
      case 'go':
        this.tone(t, 880, 880, 0.3, 'square', 0.18);
        break;
      case 'victory':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(t + i * 0.12, f, f, 0.2, 'triangle', 0.24));
        break;
      case 'astra':
        // a deep swell, a shimmering chord rising over it, and a rush of air
        this.tone(t, 70, 140, 0.9, 'sawtooth', 0.16);
        [293.7, 440, 587.3, 880, 1174.7].forEach((f, i) =>
          this.tone(t + 0.05 + i * 0.06, f, f * 1.01, 0.8, 'triangle', 0.1),
        );
        this.noise(t, 0.7, 0.18, 6000);
        break;
      case 'defeat':
        [392, 330, 262, 196].forEach((f, i) => this.tone(t + i * 0.16, f, f * 0.97, 0.24, 'triangle', 0.24));
        break;
    }
  }

  private tone(start: number, f0: number, f1: number, dur: number, type: OscillatorType, gain: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), start + dur);
    g.gain.setValueAtTime(gain, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g).connect(this.master);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private noise(start: number, dur: number, gain: number, cutoff: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    if (!this.noiseBuffer) {
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, cutoff / 6), start + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(start, Math.random() * Math.max(0, 1 - dur), dur);
  }
}
