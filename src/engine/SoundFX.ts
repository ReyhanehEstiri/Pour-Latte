// Synthesized Web Audio sound effects for pouring milk, porcelain cup reset, and dusting

class CoffeeSoundEngine {
  private ctx: AudioContext | null = null;
  private pourGain: GainNode | null = null;
  private pourFilter: BiquadFilterNode | null = null;
  private isPouring = false;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public startPour(height: number, flow: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.pourGain) {
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = output[i];
        output[i] *= 2.4;
      }

      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.6;
      filter.frequency.value = 520 + height * 480;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.pourFilter = filter;
      this.pourGain = gain;
    }

    this.isPouring = true;
    this.updatePour(height, flow);
  }

  public updatePour(height: number, flow: number) {
    if (!this.ctx || !this.pourGain || !this.pourFilter || !this.isPouring) return;
    if (!this.enabled) {
      this.stopPour();
      return;
    }
    const now = this.ctx.currentTime;
    const targetFreq = 460 + height * 620 + flow * 180;
    const targetVol = 0.025 + flow * 0.045 + height * 0.02;
    this.pourFilter.frequency.setTargetAtTime(targetFreq, now, 0.05);
    this.pourGain.gain.setTargetAtTime(targetVol, now, 0.04);
  }

  public stopPour() {
    this.isPouring = false;
    if (!this.ctx || !this.pourGain) return;
    const now = this.ctx.currentTime;
    this.pourGain.gain.setTargetAtTime(0.0001, now, 0.06);
  }

  public playCeramicChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.14);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playDustPuff() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }
}

export const coffeeSound = new CoffeeSoundEngine();
