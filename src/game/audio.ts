// Procedural 8-bit/16-bit retro sound effects & cozy garden chiptune music using Web Audio API.

class RetroAudio {
  private ctx: AudioContext | null = null;
  public muted = false;
  public musicEnabled = true;
  private musicTimer: number | null = null;
  private musicStep = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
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

  public unlock(): void {
    this.ensureContext();
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public jump(): void {
    this.playTone(260, 560, 0.11, 'square', 0.065);
  }

  public bounceBoop(): void {
    this.playTone(340, 780, 0.09, 'triangle', 0.11);
    this.playTone(540, 980, 0.11, 'square', 0.065, 0.05);
  }

  public harvest(combo: number, isGolden = false): void {
    const pitchBoost = Math.min(combo, 8) * 42;
    this.playTone(520 + pitchBoost, 680 + pitchBoost, 0.07, 'square', 0.065);
    this.playTone(720 + pitchBoost, 960 + pitchBoost, 0.09, 'triangle', 0.09, 0.05);
    if (isGolden) {
      this.playTone(1046, 1568, 0.14, 'square', 0.07, 0.1);
      this.playTone(1318, 2093, 0.18, 'triangle', 0.08, 0.16);
    }
  }

  public spray(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Short filtered noise burst for refreshing water splash
    const bufferSize = Math.floor(ctx.sampleRate * 0.08);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(3400, ctx.currentTime + 0.08);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public animalScared(animal: string): void {
    if (animal === 'donkey') {
      // Funny retro "I-Ah!" two-tone
      this.playTone(580, 660, 0.09, 'sawtooth', 0.065);
      this.playTone(320, 210, 0.16, 'sawtooth', 0.07, 0.09);
    } else if (animal === 'snail') {
      // Cute tuck-in plop!
      this.playTone(620, 240, 0.12, 'triangle', 0.1);
    } else if (animal === 'crow') {
      // Cheeky retro squawk!
      this.playTone(880, 520, 0.08, 'sawtooth', 0.055);
      this.playTone(940, 610, 0.1, 'sawtooth', 0.055, 0.08);
    } else if (animal === 'boar') {
      // Comical high squeal + victory chord!
      this.playTone(220, 740, 0.14, 'sawtooth', 0.075);
      this.playTone(523.25, 1046.5, 0.18, 'square', 0.065, 0.11);
      this.playTone(659.25, 1318.5, 0.2, 'triangle', 0.08, 0.17);
    } else {
      // High startled cartoon squeak!
      this.playTone(440, 980, 0.08, 'square', 0.06);
      this.playTone(980, 660, 0.09, 'triangle', 0.07, 0.07);
    }
  }

  public hedgehogPoke(): void {
    // Prickly comical bounce-yelp!
    this.playTone(640, 920, 0.06, 'sawtooth', 0.06);
    this.playTone(480, 320, 0.09, 'square', 0.05, 0.05);
  }

  public boarEntrance(): void {
    // Low playful boss oink-oink + brassy retro fanfare
    this.playTone(150, 110, 0.12, 'sawtooth', 0.09);
    this.playTone(165, 105, 0.14, 'sawtooth', 0.09, 0.14);
    this.playTone(220, 293.66, 0.18, 'square', 0.06, 0.28);
  }

  public powerUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.03, 0.09, 'square', 0.055, i * 0.055);
    });
  }

  public animalAnnoyed(): void {
    this.playTone(230, 170, 0.11, 'sawtooth', 0.07);
  }

  public munch(): void {
    this.playTone(170, 115, 0.045, 'triangle', 0.055);
  }

  public veggieLost(): void {
    this.playTone(340, 240, 0.12, 'sawtooth', 0.07);
    this.playTone(240, 140, 0.18, 'sawtooth', 0.07, 0.11);
  }

  public waveClear(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.13, 'square', 0.065, i * 0.09);
      this.playTone(n / 2, n / 2, 0.14, 'triangle', 0.06, i * 0.09);
    });
  }

  public rabbitDash(): void {
    this.playTone(300, 760, 0.11, 'triangle', 0.09);
    this.playTone(540, 1020, 0.08, 'square', 0.04, 0.03);
  }

  public shellBlock(): void {
    this.playTone(680, 420, 0.08, 'triangle', 0.1);
    this.playTone(900, 1180, 0.07, 'square', 0.045, 0.03);
  }

  public animalHit(): void {
    this.playTone(460, 180, 0.14, 'sawtooth', 0.075);
    this.playTone(280, 140, 0.16, 'triangle', 0.08, 0.08);
  }

  public roleSwitch(): void {
    this.playTone(440, 659.25, 0.08, 'square', 0.055);
    this.playTone(587.33, 880, 0.1, 'triangle', 0.075, 0.07);
  }

  public aiAlert(): void {
    this.playTone(740, 980, 0.07, 'square', 0.045);
  }

  public gameOver(): void {
    const notes = [392, 349.23, 329.63, 261.63];
    notes.forEach((n, i) => {
      this.playTone(n, n * 0.96, 0.2, 'sawtooth', 0.06, i * 0.16);
    });
  }

  public startMusic(): void {
    if (this.muted || !this.musicEnabled || this.musicTimer !== null) return;
    // Cheerful, light Stardew/SNES-inspired pentatonic garden melody (C major)
    const melody = [
      523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 523.25,
      440.0, 0, 523.25, 659.25, 587.33, 0, 0, 0,
      523.25, 0, 659.25, 783.99, 880.0, 0, 783.99, 659.25,
      587.33, 659.25, 523.25, 0, 523.25, 0, 0, 0,
    ];
    const bass = [
      261.63, 0, 196.0, 0, 261.63, 0, 196.0, 0,
      220.0, 0, 164.81, 0, 196.0, 0, 146.83, 0,
      261.63, 0, 196.0, 0, 174.61, 0, 220.0, 0,
      196.0, 0, 146.83, 0, 261.63, 0, 196.0, 0,
    ];

    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled) return;
      const idx = this.musicStep % melody.length;
      const m = melody[idx];
      const b = bass[idx];
      if (m > 0) {
        this.playTone(m, m, 0.12, 'triangle', 0.032);
      }
      if (b > 0) {
        this.playTone(b, b, 0.16, 'sine', 0.035);
      }
      this.musicStep++;
    }, 185);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const audio = new RetroAudio();
