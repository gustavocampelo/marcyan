import { BOOST } from '../config/game';
export class MissileBoost {
  remaining = 0;
  private untilVolley = 0;
  collect() {
    this.remaining = BOOST.duration;
    this.untilVolley = Math.min(this.untilVolley, BOOST.cadence);
  }
  tick(dt: number): number {
    const active = Math.min(dt, this.remaining);
    this.remaining = Math.max(0, this.remaining - dt);
    if (active <= 0) return 0;
    this.untilVolley -= active;
    let volleys = 0;
    while (this.untilVolley <= 0) {
      volleys++;
      this.untilVolley += BOOST.cadence;
    }
    return volleys;
  }
  clear() {
    this.remaining = 0;
    this.untilVolley = 0;
  }
}
