export class Cooldown {
  remaining = 0;
  tick(dt: number) {
    this.remaining = Math.max(0, this.remaining - dt);
  }
  activate(duration: number) {
    if (this.remaining > 0) return false;
    this.remaining = duration;
    return true;
  }
}
export class Vitality {
  health: number;
  protection = 0;
  constructor(
    public max: number,
    public lives = 3,
  ) {
    this.health = max;
  }
  tick(dt: number) {
    this.protection = Math.max(0, this.protection - dt);
  }
  hit(damage: number): 'ignored' | 'hurt' | 'respawn' | 'dead' {
    if (this.protection > 0 || this.lives <= 0) return 'ignored';
    this.health = Math.max(0, this.health - damage);
    this.protection = 1.35;
    if (this.health > 0) return 'hurt';
    this.lives--;
    if (this.lives <= 0) return 'dead';
    this.health = this.max;
    this.protection = 3;
    return 'respawn';
  }
  heal(amount: number) {
    this.health = Math.min(this.max, this.health + amount);
  }
}
export function laserHits(px: number, py: number, x: number, y: number, radius: number) {
  return x > px && Math.abs(py - y) < radius + 10;
}
export function intersects(ax: number, ay: number, ar: number, bx: number, by: number, br: number) {
  return (ax - bx) ** 2 + (ay - by) ** 2 < (ar + br) ** 2;
}
