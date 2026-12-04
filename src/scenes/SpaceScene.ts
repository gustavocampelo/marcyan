import Phaser from 'phaser';
import { runtime } from '../systems/runtime';
import { STAGES, WORLD } from '../config/game';
export class SpaceScene extends Phaser.Scene {
  private stars: { x: number; y: number; s: number; v: number }[] = [];
  private art!: Phaser.GameObjects.Graphics;
  private elapsed = 0;
  constructor() {
    super('space');
  }
  create() {
    this.cameras.main.setBackgroundColor('#070b17');
    this.art = this.add.graphics();
    let seed = 47;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 155; i++)
      this.stars.push({
        x: rand() * WORLD.width,
        y: rand() * WORLD.height,
        s: rand() * 1.6 + 0.4,
        v: rand() * 19 + 5,
      });
  }
  update(_t: number, delta: number) {
    const dt = Math.min(delta / 1000, 0.05);
    if (runtime.paused) return;
    this.elapsed += dt;
    const g = this.art;
    g.clear();
    for (let i = 12; i > 0; i--) {
      g.fillStyle(runtime.battleActive ? STAGES[runtime.campaign.stage].color : 0x253342, 0.012);
      g.fillEllipse(380 + Math.sin(this.elapsed * 0.03) * 45, 440, i * 48, i * 80);
    }
    g.lineStyle(1, 0x95b9c7, 0.06);
    g.strokeCircle(380, 400, 275);
    g.strokeCircle(380, 400, 278);
    g.strokeCircle(380, 400, 370);
    for (const s of this.stars) {
      s.x -= s.v * dt * (runtime.battleActive ? 3 : 1);
      if (s.x < 0) s.x = WORLD.width;
      g.fillStyle(0xc8dce5, 0.3 + s.s * 0.22);
      g.fillRect(s.x, s.y, s.s, s.s);
    }
    runtime.audio.update(dt, runtime.battleActive);
  }
}
