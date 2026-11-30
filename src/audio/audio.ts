/** Sons synthétisés (WebAudio) : aucun fichier à charger, léger sur mobile. */
export class Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private lastPlay = new Map<string, number>();
  private musicTimer: number | null = null;
  private musicStep = 0;
  private mood = 0;
  sfx = 0.8;
  music = 0.6;

  /** Doit être appelé après un geste de l'utilisateur. */
  unlock(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.connect(this.master);
    this.musicGain = this.ctx.createGain();
    this.musicGain.connect(this.master);
    this.setVolumes(this.sfx, this.music);
  }

  /** Appli en arrière-plan : le contexte audio est suspendu, puis repris au retour. */
  veille(active: boolean): void {
    if (!this.ctx) return;
    if (active) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  setVolumes(sfx: number, music: number): void {
    this.sfx = sfx;
    this.music = music;
    if (this.sfxGain) this.sfxGain.gain.value = sfx * 0.5;
    if (this.musicGain) this.musicGain.gain.value = music * 0.22;
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slide = 0, delay = 0, dest?: GainNode | null): void {
    const ctx = this.ctx;
    const out = dest ?? this.sfxGain;
    if (!ctx || !out) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /** Limite la fréquence d'un même son pour éviter la saturation quand la horde explose. */
  play(name: string, pitch = 1): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const gap = name === 'gem' ? 0.03 : name === 'hit' ? 0.05 : 0.08;
    if ((this.lastPlay.get(name) ?? 0) + gap > now) return;
    this.lastPlay.set(name, now);
    switch (name) {
      case 'hit': this.tone(220 * pitch, 0.06, 'square', 0.05, 0.5); break;
      case 'kill': this.tone(300 * pitch, 0.08, 'triangle', 0.06, 0.4); break;
      case 'gem': this.tone(880 * pitch, 0.07, 'sine', 0.07, 1.4); break;
      case 'gold': this.tone(1200, 0.08, 'triangle', 0.08, 1.2); this.tone(1600, 0.1, 'triangle', 0.06, 1, 0.05); break;
      case 'hurt': this.tone(140, 0.18, 'sawtooth', 0.12, 0.5); break;
      case 'levelup': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.1, 1, i * 0.07)); break;
      case 'chest': [392, 523, 659, 784, 988, 1175].forEach((f, i) => this.tone(f, 0.25, 'sine', 0.1, 1, i * 0.09)); break;
      case 'evolve': [262, 392, 523, 784, 1046, 1568].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.1, 1, i * 0.1)); break;
      case 'boss': this.tone(80, 1.2, 'sawtooth', 0.15, 0.6); this.tone(60, 1.4, 'square', 0.08, 0.7, 0.2); break;
      case 'fire': this.tone(660 * pitch, 0.04, 'sine', 0.025, 1.5); break;
      case 'click': this.tone(700, 0.05, 'triangle', 0.06, 1.2); break;
      case 'death': [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.1, 0.9, i * 0.18)); break;
      case 'victory': [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.1, 1, i * 0.14)); break;
    }
  }

  /** Musique procédurale : nappe + arpège, une gamme par terre. */
  startMusic(mood: number): void {
    this.mood = mood;
    this.stopMusic();
    if (!this.ctx) return;
    this.musicStep = 0;
    this.musicTimer = window.setInterval(() => this.musicTick(), 180);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  private musicTick(): void {
    const scales = [
      [220, 247, 277, 330, 370, 440],
      [196, 220, 233, 294, 311, 392],
      [262, 294, 330, 392, 440, 523],
      [174, 196, 207, 261, 277, 349],
    ];
    const sc = scales[this.mood % scales.length] ?? scales[0] ?? [220];
    const s = this.musicStep++;
    const pattern = [0, 2, 4, 2, 5, 4, 2, 1];
    const note = sc[(pattern[s % 8] ?? 0) % sc.length] ?? 220;
    this.tone(note * 2, 0.22, 'triangle', 0.08, 1, 0, this.musicGain);
    if (s % 8 === 0) {
      const root = sc[Math.floor(s / 8) % 2 ? 3 : 0] ?? 220;
      this.tone(root / 2, 1.4, 'sine', 0.14, 1, 0, this.musicGain);
      this.tone(root * 0.75, 1.4, 'sine', 0.06, 1, 0, this.musicGain);
    }
    if (s % 4 === 2) this.tone(90, 0.12, 'sine', 0.1, 0.5, 0, this.musicGain);
  }
}
