import type { BossAttack, StageConfig, InputMode } from '../config/game';
import { DIFFICULTY, COMBAT } from '../config/game';
export class BossBrain {
  state: 'arrival' | 'telegraph' | 'attack' | 'recover' = 'arrival';
  timer = 2;
  cycle = 0;
  attack: BossAttack = 'aim';
  phase = 0;
  constructor(
    private config: StageConfig,
    private mode: InputMode,
  ) {}
  update(dt: number, ratio: number): BossAttack | null {
    this.phase = ratio < 0.3 && this.config.id >= 11 ? 2 : ratio < 0.55 ? 1 : 0;
    this.timer -= dt;
    if (this.timer > 0) return null;
    if (this.state === 'arrival' || this.state === 'recover') {
      this.state = 'telegraph';
      const attacks = this.config.attacks;
      this.attack = attacks[(this.cycle + this.phase) % attacks.length];
      this.timer = COMBAT.bossTelegraph;
      return null;
    }
    if (this.state === 'telegraph') {
      this.state = 'attack';
      this.timer = 0.35;
      return this.attack;
    }
    this.state = 'recover';
    this.cycle++;
    this.timer = Math.max(
      1.05,
      (this.config.bossRecovery - this.phase * 0.22) * DIFFICULTY[this.mode].attackInterval,
    );
    return null;
  }
}
