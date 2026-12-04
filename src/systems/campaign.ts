import type { ShipId, StageId, InputMode } from '../config/game';
export class Campaign {
  stage: StageId = 1;
  ship: ShipId = 1;
  mode: InputMode = 'keyboard';
  finalEquipped = false;
  score = 0;
  lives = 3;
  active = false;
  start(stage: StageId, ship: ShipId) {
    this.stage = stage;
    this.ship = ship;
    this.score = 0;
    this.lives = 3;
    this.active = true;
  }
  next() {
    if (this.stage < 15) this.stage = (this.stage + 1) as StageId;
  }
}
