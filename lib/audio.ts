/**
 * Web Audio API synthesizer for tense Christmas slot-machine drumrolls,
 * delicate slow-tick clicks, and festive celebratory fanfare.
 * Zero external audio files required.
 */
export class RaffleAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private drumTimer: number | null = null;
  private drumMasterGain: GainNode | null = null;
  private drumStartTime = 0;
  private drumMode: 'idle' | 'crescendo' | 'sustain' = 'idle';
  private drumDurationMs = 5200;
  private fanfareNodes: AudioNode[] = [];
  private isEnabled = true;

  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    if (!enabled) {
      this.stopAll();
    }
  }

  public unlock(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (!this.noiseBuffer && this.ctx) {
        const length = this.ctx.sampleRate * 1.5;
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playSnareHit(time: number, intensity: number, accent = false): void {
    if (!this.ctx || !this.noiseBuffer || !this.drumMasterGain) return;

    // Noise snare burst
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(accent ? 2200 : 1850, time);
    filter.Q.setValueAtTime(accent ? 1.1 : 1.4, time);

    const noiseGain = this.ctx.createGain();
    const vol = Math.min(0.45, (accent ? 0.36 : 0.22) * intensity);
    noiseGain.gain.setValueAtTime(0.0001, time);
    noiseGain.gain.linearRampToValueAtTime(vol, time + 0.004);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.085);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.drumMasterGain);

    noise.start(time);
    noise.stop(time + 0.1);

    // Subtle drum shell body
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(accent ? 210 : 185, time);
    osc.frequency.exponentialRampToValueAtTime(105, time + 0.055);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.0001, time);
    oscGain.gain.linearRampToValueAtTime(vol * 0.42, time + 0.003);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);

    osc.connect(oscGain);
    oscGain.connect(this.drumMasterGain);

    osc.start(time);
    osc.stop(time + 0.075);
  }

  public startDrumRoll(options: {
    mode: 'crescendo' | 'sustain';
    durationMs?: number;
  }): void {
    this.stopDrumRoll();
    if (!this.isEnabled) return;

    const ctx = this.unlock();
    if (!ctx) return;

    this.drumMode = options.mode;
    this.drumDurationMs = options.durationMs ?? 5200;
    this.drumStartTime = performance.now();

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.68, ctx.currentTime);
    master.connect(ctx.destination);
    this.drumMasterGain = master;

    let hitCount = 0;
    const scheduleNext = () => {
      if (!this.isEnabled || !this.ctx || !this.drumMasterGain) return;
      if (this.drumMode === 'idle') return;

      const elapsed = performance.now() - this.drumStartTime;
      let progress = 0.4;
      let intervalMs = 68;
      let intensity = 0.52;

      if (this.drumMode === 'crescendo') {
        progress = Math.min(1, elapsed / Math.max(1000, this.drumDurationMs));
        // Build tension steadily from a crisp roll into a dramatic climax
        intensity = 0.36 + 0.68 * Math.pow(progress, 1.35);
        intervalMs = Math.max(36, 76 - progress * 34);
      } else {
        // Manual sustain mode: energetic continuous drumroll with subtle wave
        const wave = Math.sin(elapsed / 320) * 0.08;
        intensity = 0.58 + wave;
        intervalMs = 56;
      }

      const accent = hitCount % 4 === 0 || (this.drumMode === 'crescendo' && progress > 0.85);
      this.playSnareHit(this.ctx.currentTime + 0.005, intensity, accent);
      hitCount++;

      this.drumTimer = window.setTimeout(scheduleNext, intervalMs);
    };

    scheduleNext();
  }

  /**
   * Transitions an active manual-mode drumroll into a dramatic 3-second crescendo
   * right when the user presses the stop/draw button.
   */
  public switchDrumToCrescendo(durationMs = 3000): void {
    if (!this.isEnabled) return;
    if (this.drumMode === 'idle' || !this.drumMasterGain) {
      this.startDrumRoll({ mode: 'crescendo', durationMs });
      return;
    }
    this.drumMode = 'crescendo';
    this.drumDurationMs = durationMs;
    this.drumStartTime = performance.now();
  }

  /**
   * Soft brass/wood slot detent tick heard when individual names click past.
   */
  public playSlotTick(intensity = 0.45): void {
    if (!this.isEnabled) return;
    const ctx = this.unlock();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.025);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09 * intensity, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public stopDrumRoll(): void {
    this.drumMode = 'idle';
    if (this.drumTimer !== null) {
      window.clearTimeout(this.drumTimer);
      this.drumTimer = null;
    }
    if (this.drumMasterGain && this.ctx) {
      try {
        const gainNode = this.drumMasterGain;
        const now = this.ctx.currentTime;
        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setValueAtTime(Math.max(0.0001, gainNode.gain.value), now);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
        window.setTimeout(() => {
          try {
            gainNode.disconnect();
          } catch {
            // ignore
          }
        }, 120);
      } catch {
        // ignore
      }
      this.drumMasterGain = null;
    }
  }

  private playBrassNote(
    freq: number,
    startOffset: number,
    duration: number,
    volume: number
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + startOffset;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.003, now); // subtle warm brass chorus

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 2.2, now);
    filter.frequency.linearRampToValueAtTime(freq * 4.5, now + 0.06);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.9, now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(volume * 0.72, now + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);

    this.fanfareNodes.push(osc1, osc2, filter, gain);
  }

  private playBellChime(
    freq: number,
    startOffset: number,
    duration: number,
    volume: number
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + startOffset;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const overtone = this.ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.linearRampToValueAtTime(volume * 0.35, now + 0.006);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.55);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    gain.connect(this.ctx.destination);
    overtoneGain.connect(this.ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.04);
    overtone.stop(now + duration * 0.6 + 0.04);

    this.fanfareNodes.push(osc, overtone, gain, overtoneGain);
  }

  /**
   * Bright, joyous Christmas brass & bell fanfare played right when winner lands.
   */
  public playFanfare(): void {
    this.stopDrumRoll();
    this.stopFanfare();
    if (!this.isEnabled) return;

    const ctx = this.unlock();
    if (!ctx) return;

    // Punchy final cymbal/crash swell
    if (this.noiseBuffer) {
      const crash = ctx.createBufferSource();
      crash.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(4200, ctx.currentTime);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, ctx.currentTime);
      cg.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.015);
      cg.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.15);
      crash.connect(hp);
      hp.connect(cg);
      cg.connect(ctx.destination);
      crash.start(ctx.currentTime);
      crash.stop(ctx.currentTime + 1.2);
      this.fanfareNodes.push(crash, hp, cg);
    }

    // Classic triumphant fanfare motif: C5 -> E5 -> G5 -> C6 chord
    this.playBrassNote(523.25, 0.0, 0.22, 0.13); // C5
    this.playBrassNote(659.25, 0.13, 0.22, 0.13); // E5
    this.playBrassNote(783.99, 0.26, 0.24, 0.14); // G5

    // Grand Christmas resolution chord
    this.playBrassNote(261.63, 0.42, 1.85, 0.11); // C4 bass warmth
    this.playBrassNote(523.25, 0.42, 1.75, 0.12); // C5
    this.playBrassNote(659.25, 0.42, 1.75, 0.11); // E5
    this.playBrassNote(783.99, 0.42, 1.75, 0.12); // G5
    this.playBrassNote(1046.5, 0.42, 1.9, 0.14); // C6

    // Sparkling holiday bells cascading on top
    this.playBellChime(1046.5, 0.44, 1.4, 0.09);
    this.playBellChime(1318.51, 0.56, 1.3, 0.08);
    this.playBellChime(1567.98, 0.68, 1.25, 0.08);
    this.playBellChime(2093.0, 0.82, 1.45, 0.07);
  }

  public stopFanfare(): void {
    for (const node of this.fanfareNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // node may already have stopped
      }
    }
    this.fanfareNodes = [];
  }

  public stopAll(): void {
    this.stopDrumRoll();
    this.stopFanfare();
  }

  public dispose(): void {
    this.stopAll();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
