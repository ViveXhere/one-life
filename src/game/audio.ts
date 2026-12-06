export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private saturatorCurve: Float32Array<ArrayBuffer> | null = null;
  private muted = false;
  private stepToggle = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.buildNoiseBuffer();
      this.buildSaturatorCurve();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private ensureReady(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.8);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private buildSaturatorCurve(): void {
    const samples = 256;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    const drive = 3.6;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * drive);
    }
    this.saturatorCurve = curve;
  }

  public playGunshot(weaponLevel = 1): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Subtle pitch jitter so rapid fire sounds organic like real rounds
    const pitchJitter = 0.94 + Math.random() * 0.12;

    // Master soft-clipper for punchy ballistic snap
    const shaper = ctx.createWaveShaper();
    if (this.saturatorCurve) {
      shaper.curve = this.saturatorCurve;
    }
    shaper.oversample = '2x';
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.88, now);
    shaper.connect(masterGain).connect(ctx.destination);

    // 1. Chest-thump chamber pressure wave (fast sub-punch)
    const punchOsc = ctx.createOscillator();
    const punchGain = ctx.createGain();
    const baseStart = weaponLevel === 3 ? 160 : weaponLevel === 4 ? 210 : 145;
    const baseEnd = weaponLevel === 3 ? 32 : 38;
    punchOsc.type = 'sine';
    punchOsc.frequency.setValueAtTime(baseStart * pitchJitter, now);
    punchOsc.frequency.exponentialRampToValueAtTime(baseEnd, now + 0.065);
    punchGain.gain.setValueAtTime(weaponLevel === 3 ? 0.65 : 0.52, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    punchOsc.connect(punchGain).connect(shaper);
    punchOsc.start(now);
    punchOsc.stop(now + 0.1);

    if (this.noiseBuffer) {
      // 2. Ultra-sharp supersonic muzzle transient crack
      const crack = ctx.createBufferSource();
      crack.buffer = this.noiseBuffer;
      const crackFilter = ctx.createBiquadFilter();
      crackFilter.type = 'highpass';
      crackFilter.frequency.setValueAtTime(weaponLevel === 2 ? 2100 : 1650, now);
      const crackGain = ctx.createGain();
      crackGain.gain.setValueAtTime(0.75, now);
      crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      crack.connect(crackFilter).connect(crackGain).connect(shaper);
      crack.start(now);
      crack.stop(now + 0.036);

      // 3. Gunpowder propellant blast (swept bandpass through soft-clipper)
      const blast = ctx.createBufferSource();
      blast.buffer = this.noiseBuffer;
      const blastFilter = ctx.createBiquadFilter();
      blastFilter.type = 'bandpass';
      const blastPeak =
        weaponLevel === 4 ? 2200 : weaponLevel === 3 ? 1180 : weaponLevel === 2 ? 1520 : 1380;
      blastFilter.frequency.setValueAtTime(blastPeak * pitchJitter, now);
      blastFilter.frequency.exponentialRampToValueAtTime(280, now + 0.14);
      blastFilter.Q.setValueAtTime(0.65, now);

      const blastGain = ctx.createGain();
      blastGain.gain.setValueAtTime(weaponLevel === 3 ? 0.68 : 0.56, now);
      blastGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      blast.connect(blastFilter).connect(blastGain).connect(shaper);
      blast.start(now);
      blast.stop(now + 0.17);

      // 4. Mechanical bolt carrier clack (+30ms)
      const bolt = ctx.createBufferSource();
      bolt.buffer = this.noiseBuffer;
      const boltFilter = ctx.createBiquadFilter();
      boltFilter.type = 'bandpass';
      boltFilter.frequency.setValueAtTime(3100 * pitchJitter, now + 0.028);
      boltFilter.Q.setValueAtTime(3.2, now + 0.028);
      const boltGain = ctx.createGain();
      boltGain.gain.setValueAtTime(0.0001, now);
      boltGain.gain.setValueAtTime(0.16, now + 0.028);
      boltGain.gain.exponentialRampToValueAtTime(0.001, now + 0.056);
      bolt.connect(boltFilter).connect(boltGain).connect(ctx.destination);
      bolt.start(now + 0.026);
      bolt.stop(now + 0.062);

      // 5. Sector hallway acoustic slapback tail
      const tail = ctx.createBufferSource();
      tail.buffer = this.noiseBuffer;
      const tailFilter = ctx.createBiquadFilter();
      tailFilter.type = 'lowpass';
      tailFilter.frequency.setValueAtTime(640, now + 0.04);
      const tailGain = ctx.createGain();
      tailGain.gain.setValueAtTime(0.14, now + 0.03);
      tailGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      tail.connect(tailFilter).connect(tailGain).connect(ctx.destination);
      tail.start(now + 0.02);
      tail.stop(now + 0.36);
    }

    // Tier 4 Rail-Rifle subtle electromagnetic plasma snap
    if (weaponLevel === 4) {
      const arc = ctx.createOscillator();
      const arcGain = ctx.createGain();
      arc.type = 'sawtooth';
      arc.frequency.setValueAtTime(1450 * pitchJitter, now);
      arc.frequency.exponentialRampToValueAtTime(160, now + 0.12);
      arcGain.gain.setValueAtTime(0.22, now);
      arcGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      arc.connect(arcGain).connect(ctx.destination);
      arc.start(now);
      arc.stop(now + 0.14);
    }
  }

  public playEnemyShot(heavy = false): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(heavy ? 220 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 48 : 95, now + (heavy ? 0.2 : 0.13));
    gain.gain.setValueAtTime(heavy ? 0.26 : 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.22 : 0.14));
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);

    if (this.noiseBuffer) {
      const snap = ctx.createBufferSource();
      snap.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(heavy ? 900 : 1400, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(heavy ? 0.2 : 0.12, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      snap.connect(filter).connect(ng).connect(ctx.destination);
      snap.start(now);
      snap.stop(now + 0.11);
    }
  }

  public playReload(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const mechClack = (offset: number, centerFreq: number, thudFreq: number, level = 0.18) => {
      if (this.noiseBuffer) {
        const n = ctx.createBufferSource();
        n.buffer = this.noiseBuffer;
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(centerFreq, now + offset);
        f.Q.setValueAtTime(3.8, now + offset);
        const g = ctx.createGain();
        g.gain.setValueAtTime(level, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.055);
        n.connect(f).connect(g).connect(ctx.destination);
        n.start(now + offset);
        n.stop(now + offset + 0.06);
      }

      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(thudFreq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(thudFreq * 0.42, now + offset + 0.045);
      og.gain.setValueAtTime(level * 0.7, now + offset);
      og.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.05);
      osc.connect(og).connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.055);
    };

    // 1. Mag latch release + mag drop
    mechClack(0.0, 2400, 320, 0.16);
    // 2. Fresh mag seated firmly
    mechClack(0.42, 1650, 210, 0.22);
    // 3. Bolt release / charging handle snap
    mechClack(0.84, 3400, 480, 0.2);
    mechClack(0.92, 3900, 540, 0.18);
  }

  public playEmptyClick(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1120, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.025);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playEnemyHit(isKill: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isKill ? 980 : 660, now);
    osc.frequency.exponentialRampToValueAtTime(isKill ? 220 : 320, now + (isKill ? 0.14 : 0.07));
    g.gain.setValueAtTime(isKill ? 0.24 : 0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isKill ? 0.15 : 0.08));
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playPlayerHit(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.22);
    g.gain.setValueAtTime(0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playFootstep(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    this.stepToggle = !this.stepToggle;
    const gaitPitch = this.stepToggle ? 1.06 : 0.94;

    // 1. Tactical boot heel thud on steel/concrete floor
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime((98 + Math.random() * 14) * gaitPitch, now);
    thud.frequency.exponentialRampToValueAtTime(38, now + 0.065);
    thudGain.gain.setValueAtTime(0.21, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    thud.connect(thudGain).connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.08);

    // 2. Crisp boot sole grit / floor scuff
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime((1150 + Math.random() * 260) * gaitPitch, now);
    filter.Q.setValueAtTime(1.2, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.068);
    noise.connect(filter).connect(g).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.075);
  }

  public playHackTick(progress: number): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520 + progress * 440, now);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playObjectiveComplete(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      g.gain.setValueAtTime(0.14, now + idx * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.22);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.24);
    });
  }

  public playDeathFlatline(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.linearRampToValueAtTime(840, now + 1.1);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.3);
  }

  public playVictoryChord(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    [261.63, 329.63, 392.0, 523.25].forEach((freq) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.1, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.25);
    });
  }
}
