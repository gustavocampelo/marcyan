import type { Settings } from './save';
export type Sound =
  | 'shot'
  | 'missile'
  | 'laser'
  | 'explosion'
  | 'damage'
  | 'power'
  | 'boss'
  | 'victory'
  | 'defeat'
  | 'ui';
const tones: Record<Sound, [number, number, OscillatorType, number]> = {
  shot: [680, 150, 'square', 0.07],
  missile: [170, 60, 'sawtooth', 0.3],
  laser: [320, 380, 'sawtooth', 0.22],
  explosion: [110, 25, 'sawtooth', 0.35],
  damage: [200, 65, 'triangle', 0.22],
  power: [500, 1100, 'sine', 0.3],
  boss: [90, 140, 'sawtooth', 0.7],
  victory: [440, 880, 'triangle', 0.8],
  defeat: [240, 55, 'triangle', 1],
  ui: [600, 900, 'sine', 0.08],
};
export class AudioSystem {
  context: AudioContext | null = null;
  master: GainNode | null = null;
  elapsed = 0;
  beat = 0;
  private last = new Map<Sound, number>();
  constructor(public settings: Settings) {}
  async unlock() {
    try {
      this.context ??= new AudioContext();
      if (!this.master) {
        this.master = this.context.createGain();
        this.master.connect(this.context.destination);
      }
      this.apply();
      await this.context.resume();
    } catch {
      /* Sound is optional when browser audio is unavailable. */
    }
  }
  apply() {
    if (this.master && this.context)
      this.master.gain.setTargetAtTime(
        this.settings.muted ? 0 : this.settings.master * 0.38,
        this.context.currentTime,
        0.03,
      );
  }
  suspend() {
    void this.context?.suspend();
  }
  private tone(start: number, end: number, type: OscillatorType, duration: number, volume: number) {
    const c = this.context,
      g = this.master;
    if (!c || !g || c.state !== 'running') return;
    const osc = c.createOscillator(),
      env = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(start, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(end, c.currentTime + duration);
    env.gain.setValueAtTime(0.001, c.currentTime);
    env.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), c.currentTime + 0.012);
    env.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    osc.connect(env);
    env.connect(g);
    osc.start();
    osc.stop(c.currentTime + duration + 0.03);
    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
    };
  }
  play(sound: Sound) {
    const now = this.context?.currentTime ?? 0;
    if (now - (this.last.get(sound) ?? -10) < 0.065) return;
    this.last.set(sound, now);
    const [a, b, type, d] = tones[sound];
    this.tone(a, b, type, d, this.settings.effects * (sound === 'shot' ? 0.12 : 0.4));
  }
  update(dt: number, battle: boolean) {
    this.elapsed += dt;
    if (this.elapsed < (battle ? 0.26 : 0.43)) return;
    this.elapsed = 0;
    const notes = [
      110, 164.81, 220, 164.81, 130.81, 196, 261.63, 196, 98, 146.83, 196, 146.83, 123.47, 185,
      246.94, 185,
    ];
    const note = notes[this.beat++ % notes.length];
    this.tone(note, note, 'triangle', 0.7, this.settings.music * 0.18);
    if (this.beat % 4 === 0) this.tone(note / 2, note / 2, 'sine', 1.2, this.settings.music * 0.35);
  }
}
