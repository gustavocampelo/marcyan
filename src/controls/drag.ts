import { TOUCH } from '../config/game';
/** Relative screen-X displacement becomes world-Y displacement; no absolute positioning. */
export class RelativeDrag {
  active = false;
  private lastX = 0;
  private jitter = 0;
  private pending = 0;
  private velocity = 0;
  begin(screenX: number) {
    this.clear();
    this.active = true;
    this.lastX = screenX;
  }
  move(screenX: number, screenToWorld: number, sensitivity = 1) {
    if (!this.active) return;
    this.jitter += screenX - this.lastX;
    this.lastX = screenX;
    if (Math.abs(this.jitter) < TOUCH.deadZone) return;
    this.pending += this.jitter * screenToWorld * TOUCH.sensitivity * sensitivity;
    this.jitter = 0;
  }
  step(dt: number, maxSpeed: number) {
    if (!this.active || dt <= 0) return 0;
    const desired = Math.max(-maxSpeed, Math.min(maxSpeed, this.pending / dt));
    this.velocity += (desired - this.velocity) * (1 - Math.exp(-TOUCH.smoothing * dt));
    const distance =
      Math.sign(this.pending) * Math.min(Math.abs(this.pending), Math.abs(this.velocity * dt));
    this.pending -= distance;
    return distance;
  }
  clamp() {
    this.pending = 0;
    this.velocity = 0;
  }
  clear() {
    this.active = false;
    this.jitter = 0;
    this.pending = 0;
    this.velocity = 0;
  }
}
