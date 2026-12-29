export class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        this.ctx = new AudioCtor();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.08
  ): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    const pitchVar = 0.94 + Math.random() * 0.12;
    osc.frequency.setValueAtTime(freq * pitchVar, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq * pitchVar), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public unlock(): void {
    this.ensureCtx();
  }

  public attack(): void {
    this.tone(240, 110, 0.09, 'sawtooth', 0.045);
  }

  public skill(tier: 2 | 3 | 4): void {
    if (tier === 2) {
      this.tone(360, 180, 0.16, 'triangle', 0.065);
    } else if (tier === 3) {
      this.tone(420, 620, 0.18, 'sine', 0.06);
    } else {
      this.tone(180, 65, 0.32, 'sawtooth', 0.09);
      this.tone(540, 220, 0.22, 'triangle', 0.06);
    }
  }

  public hit(crit: boolean, capped: boolean): void {
    if (capped) {
      this.tone(860, 420, 0.16, 'square', 0.065);
      this.tone(190, 90, 0.18, 'sawtooth', 0.05);
      return;
    }
    if (crit) {
      this.tone(580, 260, 0.12, 'triangle', 0.06);
    } else {
      this.tone(170, 95, 0.07, 'square', 0.032);
    }
  }

  public playerHurt(): void {
    this.tone(140, 55, 0.18, 'sawtooth', 0.08);
  }

  public pickup(): void {
    this.tone(580, 880, 0.09, 'sine', 0.045);
  }

  public mobility(kind: 'jet' | 'stride' | 'wings'): void {
    if (kind === 'jet') this.tone(160, 420, 0.22, 'sawtooth', 0.05);
    else if (kind === 'stride') this.tone(260, 520, 0.14, 'triangle', 0.055);
    else this.tone(520, 740, 0.24, 'sine', 0.05);
  }

  public overheat(): void {
    this.tone(440, 120, 0.35, 'sawtooth', 0.08);
  }

  public targetLock(): void {
    this.tone(660, 760, 0.06, 'sine', 0.035);
  }

  public kill(): void {
    this.tone(300, 110, 0.2, 'sawtooth', 0.07);
    this.tone(520, 780, 0.18, 'triangle', 0.05);
  }

  public craft(success: boolean): void {
    if (success) {
      this.tone(440, 660, 0.12, 'triangle', 0.07);
      setTimeout(() => this.tone(660, 990, 0.16, 'sine', 0.07), 90);
    } else {
      this.tone(180, 95, 0.2, 'sawtooth', 0.06);
    }
  }

  public temper(outcome: 'success' | 'stay' | 'downgrade' | 'break' | 'protected'): void {
    if (outcome === 'success') {
      this.tone(523, 784, 0.14, 'triangle', 0.085);
      setTimeout(() => this.tone(784, 1046, 0.24, 'sine', 0.08), 110);
    } else if (outcome === 'protected') {
      this.tone(440, 587, 0.2, 'sine', 0.075);
      setTimeout(() => this.tone(392, 523, 0.2, 'triangle', 0.06), 100);
    } else if (outcome === 'break') {
      this.tone(240, 60, 0.42, 'sawtooth', 0.1);
      setTimeout(() => this.tone(110, 48, 0.32, 'square', 0.07), 80);
    } else {
      this.tone(260, 140, 0.18, 'square', 0.06);
    }
  }

  public victory(): void {
    this.tone(392, 523, 0.18, 'triangle', 0.08);
    setTimeout(() => this.tone(523, 659, 0.2, 'triangle', 0.08), 140);
    setTimeout(() => this.tone(659, 784, 0.34, 'sine', 0.09), 280);
  }
}
