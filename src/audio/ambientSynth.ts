/**
 * 100% Original Procedural Web Audio Ambient Soundscape Synthesizer
 * Dynamically shifts harmonic timbre across 62 orders of magnitude:
 * - Quantum / Molecular (-35.. -8): Crystalline pure sine/triangle upper harmonics
 * - Cellular / Everyday (-8.. +7): Warm serene museum pad (A2/E3/B3/C#4)
 * - Solar / Galactic / Cosmic (+7.. +27): Deep resonant sub-bass cosmic drone
 */
class AmbientAudioSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private oscs: OscillatorNode[] = [];
  private isPlaying = false;

  public start(): void {
    if (this.isPlaying || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.11, now + 2.2);

    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.setValueAtTime(620, now);
    this.filter.Q.setValueAtTime(1.4, now);

    this.filter.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Lydian cosmic chord intervals (Root, Fifth, Ninth, Sharp-11th shimmer)
    const baseRatios = [1.0, 1.498, 2.0, 2.245, 2.996];
    const baseFreq = 110; // A2

    this.oscs = baseRatios.map((ratio, idx) => {
      const osc = this.ctx!.createOscillator();
      const subGain = this.ctx!.createGain();
      osc.type = idx < 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);
      osc.detune.setValueAtTime((idx - 2) * 4.5, now);

      subGain.gain.setValueAtTime(idx === 0 ? 0.36 : 0.16 / (idx * 0.6 + 1), now);
      osc.connect(subGain);
      subGain.connect(this.filter!);
      osc.start(now);
      return osc;
    });

    this.isPlaying = true;
  }

  public updateScaleAtmosphere(logScale: number): void {
    if (!this.isPlaying || !this.ctx || !this.filter || this.oscs.length === 0) return;

    // Normalize [-35.5, 27.2] -> [0, 1] where 0 = quantum high crystalline, 1 = cosmic deep bass
    const norm = Math.max(0, Math.min(1, (logScale + 35.5) / 62.7));
    // Root glides smoothly from 196 Hz (quantum) down to 55 Hz (observable universe)
    const rootHz = 196 * Math.pow(55 / 196, norm);
    const cutoffHz = 1650 * Math.pow(240 / 1650, norm);

    const now = this.ctx.currentTime;
    const ratios = [1.0, 1.498, 2.0, 2.245, 2.996];
    this.oscs.forEach((osc, i) => {
      osc.frequency.setTargetAtTime(rootHz * ratios[i], now, 0.25);
    });
    this.filter.frequency.setTargetAtTime(cutoffHz, now, 0.25);
  }

  public stop(): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

    const oldOscs = this.oscs;
    this.oscs = [];
    this.isPlaying = false;

    setTimeout(() => {
      oldOscs.forEach((o) => {
        try {
          o.stop();
          o.disconnect();
        } catch {
          // ignore already stopped
        }
      });
    }, 650);
  }
}

export const ambientAudioEngine = new AmbientAudioSynth();
