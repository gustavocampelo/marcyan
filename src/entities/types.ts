import type Phaser from 'phaser';
import type { Pattern } from '../config/game';
import type { BossBrain } from '../bosses/patterns';
export interface Enemy {
  sprite: Phaser.GameObjects.Image;
  hp: number;
  max: number;
  age: number;
  origin: number;
  pattern: Pattern;
  fire: number;
  radius: number;
  boss: boolean;
  flash?: number;
  brain?: BossBrain;
  aimY?: number;
  telegraph?: number;
}
export interface Bullet {
  sprite: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  damage: number;
  enemy: boolean;
  missile: boolean;
  ttl: number;
  boost: boolean;
  heading: number;
  trailDistance: number;
  target?: Enemy;
}
export interface Pickup {
  sprite: Phaser.GameObjects.Container;
  kind: 'heal' | 'power' | 'boost';
  age: number;
}
