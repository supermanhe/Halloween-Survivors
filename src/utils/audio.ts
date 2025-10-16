/* Web Audio engine for BGM and SFX */
class AudioEngine {
  public ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private lpf: BiquadFilterNode | null = null;
  private unlocked = false;
  private bgmTimer: number | null = null;
  private bgmStepTime = 0.25; // default, will be updated by startBGM
  private _muted = false;
  private _bgmNote = 0;

  get muted() { return this._muted; }

  unlock = async () => {
    if (!this.ctx) {
      const Ctx = (window.AudioContext || (window as any).webkitAudioContext);
      if (!Ctx) return;
      this.ctx = new Ctx();
    }
    if (this.ctx!.state === 'suspended') {
      try { await this.ctx!.resume(); } catch {}
    }
    if (!this.masterGain) {
      this.masterGain = this.ctx!.createGain();
      this.masterGain.gain.value = this._muted ? 0 : 1;
      this.masterGain.connect(this.ctx!.destination);
    }
    if (!this.bgmGain) {
      this.bgmGain = this.ctx!.createGain();
      this.bgmGain.gain.value = 0.8;
      this.bgmGain.connect(this.masterGain!);
    }
    if (!this.lpf) {
      this.lpf = this.ctx!.createBiquadFilter();
      this.lpf.type = 'lowpass';
      this.lpf.frequency.value = 600;
      this.lpf.Q.value = 5;
      this.lpf.connect(this.bgmGain!);
    }
    this.unlocked = true;
  };

  setMuted = (m: boolean) => {
    this._muted = m;
    if (this.masterGain) this.masterGain.gain.value = m ? 0 : 1;
  };
  toggleMute = () => this.setMuted(!this._muted);

  private env = (gain: GainNode, attack: number, decay: number, sustainLevel: number, sustainTime: number, release: number, t: number) => {
    const g = gain.gain;
    const ctx = this.ctx!;
    g.cancelScheduledValues(t);
    g.setValueAtTime(0.0001, t);
    g.exponentialRampToValueAtTime(1.0, t + Math.max(attack, 0.001));
    g.exponentialRampToValueAtTime(Math.max(sustainLevel, 0.0001), t + attack + decay);
    g.setValueAtTime(Math.max(sustainLevel, 0.0001), t + attack + decay + sustainTime);
    g.exponentialRampToValueAtTime(0.0001, t + attack + decay + sustainTime + Math.max(release, 0.001));
  };

  private osc = (freq: number, type: OscillatorType, out: AudioNode, t: number) => {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.connect(gain);
    gain.connect(out);
    return { osc, gain };
  };

  startBGM = () => {
    if (!this.unlocked || !this.ctx || !this.bgmGain || !this.lpf) return;
    if (this.bgmTimer) return;

    const bassLine = [55, 55, 55, 55, 65.41, 65.41, 73.42, 49];
    const arp = [220, 261.63, 329.63, 261.63];
    const tempo = 110;
    this.bgmStepTime = 60 / tempo / 2; // 8th

    const scheduler = () => {
      if (!this.ctx || this._muted) return;
      const t = this.ctx.currentTime;
      const step = this._bgmNote % 8;
      const bar = Math.floor(this._bgmNote / 8) % 4;

      // Bass
      const bassFreq = bassLine[step];
      {
        const { osc, gain } = this.osc(bassFreq, 'sawtooth', this.lpf!, t);
        this.env(gain, 0.01, 0.2, 0.3, 0.1, 0.1, t);
        osc.start(t);
        osc.stop(t + this.bgmStepTime);
      }

      // Arp sparsely
      if (bar % 2 === 0 && step % 2 === 0) {
        const root = step < 4 ? 0 : (step < 6 ? 3 : (step < 7 ? 5 : -2));
        const freq = arp[(step / 2) % 4] * Math.pow(2, root / 12);
        const { osc, gain } = this.osc(freq, 'square', this.bgmGain!, t);
        this.env(gain, 0.02, 0.2, 0.0, 0.0, 0.15, t);
        osc.start(t);
        osc.stop(t + this.bgmStepTime);
      }

      // Filter sweep
      this.lpf.frequency.setValueAtTime(400 + Math.sin(t * 0.5) * 200, t);

      this._bgmNote++;
    };

    this.bgmTimer = window.setInterval(scheduler, this.bgmStepTime * 1000);
  };

  stopBGM = () => {
    if (this.bgmTimer) { window.clearInterval(this.bgmTimer); this.bgmTimer = null; }
  };
}

export const audio = new AudioEngine();
