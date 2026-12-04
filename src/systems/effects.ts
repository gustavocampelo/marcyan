import Phaser from 'phaser';
import { ASCII, WORLD } from '../config/game';
interface Particle {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  ttl: number;
  max: number;
}
export class BattleEffects {
  private gap: number | null = null;
  markGap(y: number) {
    this.gap = y;
  }
  readonly particles: Particle[] = [];
  private graphics: Phaser.GameObjects.Graphics;
  private engineTime = 0;
  private averageDt = 1 / 60;
  private cursor = 0;
  emitted = 0;
  budget = ASCII.cap;
  sampleFrame(dt: number) {
    this.averageDt += (Math.min(dt, 0.1) - this.averageDt) * 0.04;
    this.budget = this.averageDt > ASCII.slowFrame ? ASCII.lowCap : ASCII.cap;
  }
  constructor(scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setDepth(2);
    for (let i = 0; i < ASCII.cap; i++)
      this.particles.push({
        sprite: scene.add.image(0, 0, 'ascii', 0).setDepth(7).setVisible(false).setActive(false),
        vx: 0,
        vy: 0,
        ttl: 0,
        max: 0,
      });
  }
  get activeCount() {
    return this.particles.reduce((count, p) => count + Number(p.ttl > 0), 0);
  }
  spark(x: number, y: number, color: number, vx: number, vy: number, ttl: number, glyph = 3) {
    if (this.activeCount >= this.budget) return;
    let p: Particle | undefined;
    for (let i = 0; i < this.particles.length; i++) {
      const candidate = this.particles[this.cursor++ % this.particles.length];
      if (candidate.ttl <= 0) {
        p = candidate;
        break;
      }
    }
    if (!p) return;
    Object.assign(p, { vx, vy, ttl, max: ttl });
    p.sprite
      .setPosition(x, y)
      .setFrame(glyph)
      .setScale(1)
      .setTint(color)
      .setAlpha(1)
      .setVisible(true)
      .setActive(true);
    this.emitted++;
  }
  trail(x: number, y: number) {
    this.spark(x, y, 0x7bd6bd, -8, 0, ASCII.life, [0, 1, 4, 5, 6][this.emitted % 5]);
  }
  explode(x: number, y: number, color: number, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = i * 2.39996,
        speed = 30 + (i % 7) * 18;
      this.spark(
        x,
        y,
        color,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        0.3 + (i % 5) * 0.11,
        [10, 2, 3, 7, 8][i % 5],
      );
    }
  }
  collect(x: number, y: number) {
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      this.spark(x, y, 0x7bd6bd, Math.cos(angle) * 60, Math.sin(angle) * 60, 0.5, i % 2 ? 3 : 2);
    }
  }
  entry(x: number, y: number) {
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      this.spark(
        x + Math.cos(a) * 90,
        y + Math.sin(a) * 90,
        0xf5ca68,
        -Math.cos(a) * 100,
        -Math.sin(a) * 100,
        0.7,
        10,
      );
    }
  }
  update(
    dt: number,
    player: Phaser.GameObjects.Image,
    color: string,
    laser: number,
    thrust: boolean,
  ) {
    const g = this.graphics;
    g.clear();
    this.engineTime += dt;
    if (this.gap !== null) {
      g.lineStyle(2, 0x7bd6bd, 0.65);
      g.strokeRect(25, this.gap - 68, WORLD.width - 50, 136);
      this.gap = null;
    }
    if (thrust && this.engineTime >= 0.055) {
      this.engineTime %= 0.055;
      this.spark(
        player.x - 28,
        player.y,
        Phaser.Display.Color.HexStringToColor(color).color,
        -65,
        0,
        0.24,
        0,
      );
    }
    if (laser > 0) {
      g.lineStyle(15, 0xff6655, 0.25);
      g.lineBetween(player.x + 25, player.y, WORLD.width, player.y);
      g.lineStyle(5, 0xedf4d2, 1);
      g.lineBetween(player.x + 25, player.y, WORLD.width, player.y);
      if (this.engineTime < 0.02) this.spark(player.x + 35, player.y, 0xf5ca68, 120, 0, 0.18, 5);
    }
    for (const p of this.particles) {
      if (p.ttl <= 0) continue;
      p.ttl -= dt;
      if (p.ttl <= 0) {
        p.sprite.setVisible(false).setActive(false);
        continue;
      }
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      p.sprite.setAlpha(p.ttl / p.max);
    }
  }
}
