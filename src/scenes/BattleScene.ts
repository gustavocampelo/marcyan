import Phaser from 'phaser';
import {
  equippedShip,
  STAGES,
  WORLD,
  COMBAT,
  BOOST,
  MISSILE,
  ASCII,
  DIFFICULTY,
  FINAL_UPGRADE,
  type ShipConfig,
  type StageConfig,
  type BossAttack,
} from '../config/game';
import { Vitality, Cooldown, intersects, laserHits } from '../systems/combat';
import { runtime } from '../systems/runtime';
import { BossBrain } from '../bosses/patterns';
import { BattleEffects } from '../systems/effects';
import { updateHud } from '../ui/hud';
import { formationPositions, gateRows } from '../enemies/formations';
import { turnTowards } from '../weapons/homing';
import { MissileBoost } from '../systems/boost';
import type { Enemy, Bullet, Pickup } from '../entities/types';
export class BattleScene extends Phaser.Scene {
  ship!: ShipConfig;
  stage!: StageConfig;
  player!: Phaser.GameObjects.Image;
  vital!: Vitality;
  enemies: Enemy[] = [];
  bullets: Bullet[] = [];
  effects!: BattleEffects;
  pickups: Pickup[] = [];
  shot = new Cooldown();
  missile = new Cooldown();
  laser = new Cooldown();
  laserTick = new Cooldown();
  boost = new MissileBoost();
  profile: (typeof DIFFICULTY)[keyof typeof DIFFICULTY] = DIFFICULTY.keyboard;
  private accumulator = 0;
  private bossGap = 400;
  elapsed = 0;
  wave = 0;
  kills = 0;
  bossSpawned = false;
  ended = false;
  power = 0;
  laserLeft = 0;
  private hudTimer = 0;
  private boss?: Enemy;
  private announcement!: Phaser.GameObjects.Text;
  private stageLabel!: Phaser.GameObjects.Text;
  constructor() {
    super('battle');
  }
  create() {
    this.ship = equippedShip(runtime.campaign.ship, runtime.campaign.finalEquipped);
    this.profile = DIFFICULTY[runtime.campaign.mode];
    this.accumulator = 0;
    this.boost.clear();
    this.stage = STAGES[runtime.campaign.stage];
    this.vital = new Vitality(this.ship.health, runtime.campaign.lives);
    this.vital.protection = COMBAT.respawnProtection;
    this.elapsed = 0;
    this.wave = 0;
    this.kills = 0;
    this.bossSpawned = false;
    this.ended = false;
    this.power = 0;
    this.laserLeft = 0;
    this.boss = undefined;
    this.enemies = [];
    this.bullets = [];
    this.pickups = [];
    this.shot = new Cooldown();
    this.missile = new Cooldown();
    this.laser = new Cooldown();
    this.laserTick = new Cooldown();
    this.effects = new BattleEffects(this);
    this.player = this.add.image(WORLD.playerX, 400, `nave-${this.ship.id}`).setDepth(5);
    this.player.setScale((this.ship.id === 3 ? 70 : 62) / this.player.width);
    this.announcement = this.add
      .text(WORLD.width / 2, WORLD.top - 8, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#efc47b',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(12);
    this.stageLabel = this.add
      .text(
        WORLD.width / 2,
        400,
        `${String(this.stage.id).padStart(2, '0')} / ${this.stage.name.toUpperCase()}`,
        {
          fontFamily: 'monospace',
          fontSize: '18px',
          color: '#dbecf3',
        },
      )
      .setOrigin(0.5)
      .setDepth(12);
    runtime.battle = this;
    runtime.battleActive = true;
    runtime.paused = false;
    runtime.controls.show(true, this.ship.id, runtime.save.settings.touch);
    this.events.once('shutdown', () => {
      runtime.controls.clear();
      runtime.battle = null;
    });
    if (import.meta.env.DEV) {
      window.__MARCYAN__ = { scene: this, runtime };
    }
  }
  update(_time: number, delta: number) {
    if (runtime.paused) return;
    this.effects.sampleFrame(delta / 1000);
    this.accumulator += Math.min(delta / 1000, 0.1);
    while (this.accumulator >= 1 / 60) {
      this.accumulator -= 1 / 60;
      this.step(1 / 60);
    }
  }
  private step(dt: number) {
    if (this.ended) {
      this.effects.update(dt, this.player, this.ship.color, this.laserLeft, !this.ended);
      return;
    }
    this.elapsed += dt;
    this.stageLabel.setAlpha(Math.max(0, 1 - (this.elapsed - 1) / 2));
    for (const c of [this.shot, this.missile, this.laser, this.laserTick]) c.tick(dt);
    this.vital.tick(dt);
    this.power = Math.max(0, this.power - dt);
    this.laserLeft = Math.max(0, this.laserLeft - dt);
    const displacement = runtime.controls.displacement(dt, this.ship.speed);
    this.player.x = WORLD.playerX;
    const targetY = this.player.y + displacement;
    this.player.y = Phaser.Math.Clamp(targetY, WORLD.top + 24, WORLD.bottom - 24);
    if (this.player.y !== targetY) runtime.controls.drag.clamp();
    this.player.setAngle((displacement / (this.ship.speed * dt)) * 6);
    const volleys = this.boost.tick(dt);
    for (let i = 0; i < volleys; i++) this.fireMissiles(true);
    this.player.setAlpha(
      this.vital.protection > 0 ? (Math.sin(this.elapsed * 28) > 0 ? 0.35 : 0.9) : 1,
    );
    if (
      (runtime.controls.autoFire() || runtime.controls.down('fire', 'Space')) &&
      this.shot.activate(this.ship.interval / (this.power > 0 ? 1.65 : 1))
    )
      this.fireMain();
    if (
      this.ship.missiles &&
      runtime.controls.down('missile', 'KeyQ') &&
      this.missile.activate(this.ship.missileCooldown)
    )
      this.fireMissiles();
    if (
      this.ship.laserDuration &&
      runtime.controls.down('laser', 'KeyE') &&
      this.laser.activate(this.ship.laserCooldown)
    ) {
      this.laserLeft = this.ship.laserDuration;
      runtime.audio.play('laser');
    }
    this.spawnWaves();
    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updatePickups(dt);
    this.effects.update(dt, this.player, this.ship.color, this.laserLeft, !this.ended);
    if (this.laserLeft > 0 && this.laserTick.activate(COMBAT.laserTick)) {
      for (const enemy of [...this.enemies])
        if (
          laserHits(this.player.x + 35, this.player.y, enemy.sprite.x, enemy.sprite.y, enemy.radius)
        )
          this.damageEnemy(
            enemy,
            runtime.campaign.finalEquipped && this.ship.id === 3
              ? FINAL_UPGRADE.laserDamage
              : COMBAT.laserDamage,
          );
    }
    for (const enemy of this.enemies)
      if (
        intersects(
          this.player.x,
          this.player.y,
          14,
          enemy.sprite.x,
          enemy.sprite.y,
          enemy.radius * 0.8,
        )
      )
        this.damagePlayer(COMBAT.contactDamage);
    this.hudTimer -= dt;
    if (this.hudTimer <= 0) {
      this.hudTimer = 0.1;
      updateHud(this, this.boss);
    }
  }
  private spawnWaves() {
    const next = this.stage.waves[this.wave];
    if (next && this.elapsed >= next.at) {
      this.wave++;
      const count =
        next.count +
        (this.wave % 2 === 0 ? this.profile.extraEnemies : 0) +
        (next.event === 'escort' ? 1 : 0);
      for (const [i, point] of formationPositions(next, count).entries()) {
        if (this.enemies.length >= WORLD.enemyCap) break;
        const sprite = this.add.image(point.x, point.y, 'npc-enemie').setFlipX(true).setDepth(4);
        sprite.setScale(52 / sprite.width);
        const hp = this.stage.enemyHealth + (next.event === 'escort' ? 14 : 0);
        this.enemies.push({
          sprite,
          hp,
          max: hp,
          age: i * 0.2,
          origin: point.y,
          pattern: next.pattern,
          fire:
            (COMBAT.enemyFirstAttack + i * COMBAT.enemyFirstStagger) * this.profile.attackInterval,
          radius: 16,
          boss: false,
        });
      }
      if (next.event === 'boost' || next.event === 'supply')
        this.drop(
          WORLD.width - 30,
          WORLD.top + 70 + next.lane * (WORLD.bottom - WORLD.top - 140),
          next.event === 'boost' ? 'boost' : 'heal',
        );
    }
    if (
      this.wave === this.stage.waves.length &&
      !this.enemies.length &&
      !this.bossSpawned &&
      this.elapsed > this.stage.waves.at(-1)!.at + 3
    )
      this.spawnBoss();
  }
  private spawnBoss() {
    this.bossSpawned = true;
    const sprite = this.add.image(WORLD.width + 70, 400, 'boss-enemie').setDepth(4);
    sprite.setScale(112 / sprite.width);
    this.boss = {
      sprite,
      hp: this.stage.bossHealth,
      max: this.stage.bossHealth,
      age: 0,
      origin: 400,
      pattern: 'aimed',
      fire: 0,
      radius: 46,
      boss: true,
      brain: new BossBrain(this.stage, runtime.campaign.mode),
    };
    this.enemies.push(this.boss);
    this.effects.entry(WORLD.width - 90, 400);
    runtime.audio.play('boss');
    runtime.onBoss();
  }
  private updateEnemies(dt: number) {
    for (const e of [...this.enemies]) {
      e.age += dt;
      e.flash = Math.max(0, (e.flash ?? 0) - dt);
      if (!e.flash) e.sprite.clearTint();
      else e.sprite.setTintFill(0xffffff);
      if (e.boss) {
        e.sprite.x = Math.max(WORLD.width - 80, e.sprite.x - 90 * dt);
        const oldState = e.brain!.state;
        const attack = e.brain!.update(dt, e.hp / e.max);
        if (e.brain!.state !== 'telegraph' && e.brain!.state !== 'attack') {
          const wave =
            this.stage.bossMotion === 'steps'
              ? Math.round(Math.sin(e.age * 0.5) * 2) / 2
              : Math.sin(e.age * (this.stage.bossMotion === 'orbit' ? 0.72 : 0.46));
          const goal = 400 + wave * 175;
          e.sprite.y += (goal - e.sprite.y) * Math.min(1, dt * 3);
        }
        if (e.brain!.state === 'telegraph') {
          if (oldState !== 'telegraph') {
            e.aimY = this.player.y;
            this.bossGap = Phaser.Math.Clamp(
              this.player.y + (this.player.y < 400 ? 95 : -95),
              WORLD.top + 80,
              WORLD.bottom - 80,
            );
          }
          e.sprite.setTint(0xf5ca68);
          this.announcement.setText(
            e.brain!.attack === 'gate'
              ? 'PORTÃO: PROCURE A ABERTURA'
              : e.brain!.attack === 'ring'
                ? 'ANEL: PREPARE A EVASÃO'
                : e.brain!.attack === 'cross'
                  ? 'CRUZAMENTO: MUDE DE ALTITUDE'
                  : 'ALVO MARCADO: MUDE DE ALTITUDE',
          );
          if (e.brain!.attack === 'gate') this.effects.markGap(this.bossGap);
        } else this.announcement.setText('');
        if (attack) this.bossAttack(e, attack);
      } else {
        if (!(e.pattern === 'stop' && e.sprite.x < WORLD.width - 95 && e.age < 4.5))
          e.sprite.x -= this.stage.enemySpeed * dt;
        const amplitude = e.pattern === 'weave' ? 72 : e.pattern === 'diagonal' ? 100 : 44;
        if (['sine', 'weave', 'diagonal'].includes(e.pattern))
          e.sprite.y = Phaser.Math.Clamp(
            e.origin + Math.sin(e.age * (e.pattern === 'weave' ? 2.2 : 1.1)) * amplitude,
            WORLD.top + 28,
            WORLD.bottom - 28,
          );
        // Start the first countdown only when visible, so late formation members
        // cannot enter with an expired timer and fire without a readable warning.
        if (e.sprite.x < WORLD.width - 15) e.fire -= dt;
        if (
          e.fire < COMBAT.enemyTelegraph &&
          e.sprite.x < WORLD.width - 15 &&
          e.sprite.x > WORLD.playerX + COMBAT.minFireDistance
        )
          e.sprite.setTint(0xffb577);
        if (
          e.fire <= 0 &&
          e.sprite.x < WORLD.width - 15 &&
          e.sprite.x > WORLD.playerX + COMBAT.minFireDistance
        ) {
          e.fire = Math.max(2.1, 3.7 - this.stage.id * 0.065) * this.profile.attackInterval;
          const aim = Math.atan2(this.player.y - e.sprite.y, this.player.x - e.sprite.x);
          if (e.pattern === 'fan')
            for (const spread of [-0.32, 0, 0.32])
              this.enemyShot(e, Math.PI + spread, COMBAT.enemyBulletSpeed);
          else
            this.enemyShot(
              e,
              e.pattern === 'aimed' || e.pattern === 'stop' ? aim : Math.PI,
              COMBAT.enemyBulletSpeed,
            );
        }
      }
      if (e.sprite.x < -65) this.removeEnemy(e);
    }
  }
  private bossAttack(e: Enemy, attack: BossAttack) {
    const angle = Math.atan2((e.aimY ?? this.player.y) - e.sprite.y, WORLD.playerX - e.sprite.x);
    const speed = COMBAT.enemyBulletSpeed + 10;
    const phase = e.brain!.phase;
    if (attack === 'aim')
      for (let i = 0; i < 3; i++) this.enemyShot(e, angle + (i - 1) * 0.19, speed + phase * 5);
    else if (attack === 'fan')
      for (let i = 0; i < 5; i++) this.enemyShot(e, Math.PI - 0.85 + i * 0.425, speed);
    else if (attack === 'gate')
      for (const y of gateRows(this.bossGap))
        this.addBullet(e.sprite.x - 32, y, -speed, 0, COMBAT.bulletDamage, true, false);
    else if (attack === 'cross')
      for (const offset of [-115, 115]) {
        const y = Phaser.Math.Clamp(e.sprite.y + offset, WORLD.top + 20, WORLD.bottom - 20);
        const a = Math.atan2((e.aimY ?? 400) - y, WORLD.playerX - e.sprite.x);
        this.addBullet(
          e.sprite.x - 32,
          y,
          Math.cos(a) * speed,
          Math.sin(a) * speed,
          COMBAT.bulletDamage,
          true,
          false,
        );
      }
    else {
      const count = 12 + phase * 2;
      const gap = Math.atan2(this.bossGap - e.sprite.y, WORLD.playerX - e.sprite.x);
      for (let i = 0; i < count; i++) {
        const a = (i * Math.PI * 2) / count;
        if (Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))) > 0.45)
          this.enemyShot(e, a, speed - 15);
      }
    }
  }
  private enemyShot(e: Enemy, angle: number, speed: number) {
    this.addBullet(
      e.sprite.x - e.radius * 0.65,
      e.sprite.y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed,
      COMBAT.bulletDamage,
      true,
      false,
    );
  }
  private fireMain() {
    for (let i = 0; i < this.ship.spread; i++) {
      const offset = i - (this.ship.spread - 1) / 2;
      this.addBullet(
        this.player.x + 28,
        this.player.y + offset * 10,
        COMBAT.playerBulletSpeed,
        offset * (this.ship.id === 3 ? 45 : 0),
        this.ship.damage,
        false,
        false,
      );
    }
    runtime.audio.play('shot');
  }
  private fireMissiles(boost = false) {
    const count = boost ? BOOST.count : this.ship.missiles;
    for (let i = 0; i < count; i++) {
      const offset = i - (count - 1) / 2;
      const angle = offset * 0.13;
      const speed = boost ? BOOST.speed : MISSILE.speed;
      this.addBullet(
        this.player.x + 25,
        this.player.y + offset * 8,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        boost ? BOOST.damage : COMBAT.missileDamage,
        false,
        true,
        boost,
      );
    }
    runtime.audio.play('missile');
  }
  private addBullet(
    x: number,
    y: number,
    vx: number,
    vy: number,
    damage: number,
    enemy: boolean,
    missile: boolean,
    boost = false,
  ) {
    if (this.bullets.length >= WORLD.projectileCap) return;
    const color = boost
      ? 0x7bd6bd
      : enemy
        ? 0xffbb75
        : missile
          ? 0xffe3a6
          : Phaser.Display.Color.HexStringToColor(this.ship.color).color;
    const sprite = this.add
      .rectangle(x, y, missile ? 13 : enemy ? 8 : 13, missile ? 5 : enemy ? 8 : 3, color)
      .setDepth(6);
    if (enemy) sprite.setRotation(Math.PI / 4);
    else sprite.setRotation(Math.atan2(vy, vx));
    this.bullets.push({
      sprite,
      vx,
      vy,
      damage,
      enemy,
      missile,
      boost,
      heading: Math.atan2(vy, vx),
      trailDistance: 0,
      ttl: missile ? (boost ? BOOST.ttl : MISSILE.ttl) : 7,
    });
  }
  private updateBullets(dt: number) {
    for (const b of [...this.bullets]) {
      if (!this.bullets.includes(b)) continue;
      if (b.missile) {
        if (
          !b.target ||
          !this.enemies.includes(b.target) ||
          b.target.sprite.x < 0 ||
          b.target.sprite.x > WORLD.width + 20
        ) {
          b.target = undefined;
          let distance = Infinity;
          for (const e of this.enemies) {
            if (e.sprite.x < 0 || e.sprite.x > WORLD.width + 20) continue;
            const d = (e.sprite.x - b.sprite.x) ** 2 + (e.sprite.y - b.sprite.y) ** 2;
            if (d < distance) {
              distance = d;
              b.target = e;
            }
          }
        }
        const cfg = b.boost ? BOOST : MISSILE;
        // Keep the last heading without a target; TTL is never renewed by reacquisition.
        if (b.target)
          b.heading = turnTowards(
            b.heading,
            Math.atan2(b.target.sprite.y - b.sprite.y, b.target.sprite.x - b.sprite.x),
            cfg.turnRate * dt,
          );
        b.vx = Math.cos(b.heading) * cfg.speed;
        b.vy = Math.sin(b.heading) * cfg.speed;
        b.sprite.rotation = b.heading;
        b.trailDistance += cfg.speed * dt;
        const spacing = ASCII.spacing * (this.effects.budget < ASCII.cap ? 1.7 : 1);
        while (b.trailDistance >= spacing) {
          b.trailDistance -= spacing;
          const back = b.trailDistance / cfg.speed;
          if (b.boost) this.effects.trail(b.sprite.x - b.vx * back, b.sprite.y - b.vy * back);
          else this.effects.spark(b.sprite.x, b.sprite.y, 0xf5ca68, -15, 0, 0.15, 0);
        }
      }
      b.sprite.x += b.vx * dt;
      b.sprite.y += b.vy * dt;
      b.ttl -= dt;
      if (
        b.sprite.x < -35 ||
        b.sprite.x > WORLD.width + 40 ||
        b.sprite.y < WORLD.top - 50 ||
        b.sprite.y > WORLD.bottom + 45 ||
        b.ttl <= 0
      ) {
        this.removeBullet(b);
        continue;
      }
      if (b.enemy) {
        if (intersects(b.sprite.x, b.sprite.y, 5, this.player.x, this.player.y, 13)) {
          this.damagePlayer(b.damage);
          this.removeBullet(b);
        }
      } else {
        for (const enemy of [...this.enemies]) {
          if (
            intersects(
              b.sprite.x,
              b.sprite.y,
              b.missile ? 5 : 3,
              enemy.sprite.x,
              enemy.sprite.y,
              enemy.radius,
            )
          ) {
            this.damageEnemy(enemy, b.damage);
            if (b.missile) {
              this.effects.explode(b.sprite.x, b.sprite.y, 0xffce7d, 14);
              for (const other of [...this.enemies])
                if (
                  other !== enemy &&
                  intersects(
                    b.sprite.x,
                    b.sprite.y,
                    45,
                    other.sprite.x,
                    other.sprite.y,
                    other.radius,
                  )
                )
                  this.damageEnemy(other, b.damage * 0.45);
            }
            this.removeBullet(b);
            break;
          }
        }
      }
    }
  }
  damageEnemy(e: Enemy, amount: number) {
    if (!this.enemies.includes(e) || this.ended) return;
    e.hp -= amount;
    e.flash = 0.09;
    e.sprite.setTintFill(0xffffff);
    this.effects.spark(e.sprite.x - 20, e.sprite.y, 0xc8efff, -90, 0, 0.15);
    if (e.hp > 0) return;
    const x = e.sprite.x,
      y = e.sprite.y;
    runtime.campaign.score += e.boss ? 1000 + this.stage.id * 250 : 100 + this.stage.id * 10;
    this.kills++;
    this.effects.explode(x, y, e.boss ? 0xb8eaff : 0xffc48c, e.boss ? 65 : 18);
    runtime.audio.play('explosion');
    this.removeEnemy(e);
    if (e.boss) {
      this.boss = undefined;
      this.announcement.setText('ÓRBITA LIVRE');
      this.finish(true);
    } else if (this.kills % 4 === 0)
      this.drop(x, y, this.kills % 12 === 0 ? 'boost' : this.kills % 8 === 0 ? 'power' : 'heal');
  }
  damagePlayer(amount: number) {
    if (this.ended) return;
    const result = this.vital.hit(amount);
    if (result === 'ignored') return;
    runtime.audio.play('damage');
    this.cameras.main.shake(110, 0.003);
    runtime.campaign.lives = this.vital.lives;
    if (result === 'dead' || result === 'respawn') {
      this.boost.clear();
      for (const b of [...this.bullets]) if (b.boost) this.removeBullet(b);
    }
    if (result === 'dead') {
      this.effects.explode(this.player.x, this.player.y, 0xfb66c4, 50);
      this.player.setVisible(false);
      this.finish(false);
    } else if (result === 'respawn') {
      this.effects.explode(this.player.x, this.player.y, 0xfb66c4, 25);
      this.player.setPosition(WORLD.playerX, 400);
      this.power = 0;
      this.laserLeft = 0;
      for (const b of [...this.bullets]) if (b.enemy) this.removeBullet(b);
    }
  }
  drop(x: number, y: number, kind: Pickup['kind']) {
    if (this.pickups.length >= 6) return;
    const icon = this.add.image(0, 0, `item-${kind}`).setDisplaySize(28, 28);
    this.pickups.push({ sprite: this.add.container(x, y, [icon]).setDepth(6), kind, age: 0 });
  }
  collectPickup(kind: Pickup['kind']) {
    if (kind === 'heal') this.vital.heal(35);
    else if (kind === 'power') this.power = COMBAT.powerDuration;
    else this.boost.collect();
    runtime.audio.play('power');
    this.effects.collect(this.player.x, this.player.y);
  }
  private updatePickups(dt: number) {
    for (const p of [...this.pickups]) {
      p.age += dt;
      p.sprite.x -= COMBAT.pickupSpeed * dt;
      p.sprite.setAlpha(0.8 + Math.sin(p.age * 5) * 0.2);
      if (intersects(this.player.x, this.player.y, 25, p.sprite.x, p.sprite.y, 20)) {
        this.collectPickup(p.kind);
        p.sprite.destroy();
        this.pickups.splice(this.pickups.indexOf(p), 1);
      } else if (p.sprite.x < -30) {
        p.sprite.destroy();
        this.pickups.splice(this.pickups.indexOf(p), 1);
      }
    }
  }
  private removeBullet(b: Bullet) {
    const index = this.bullets.indexOf(b);
    if (index >= 0) {
      b.sprite.destroy();
      this.bullets.splice(index, 1);
    }
  }
  private removeEnemy(e: Enemy) {
    e.sprite.destroy();
    this.enemies = this.enemies.filter((x) => x !== e);
  }
  private finish(won: boolean) {
    if (this.ended) return;
    this.ended = true;
    this.boost.clear();
    this.laserLeft = 0;
    for (const b of [...this.bullets]) this.removeBullet(b);
    updateHud(this, this.boss);
    runtime.campaign.lives = this.vital.lives;
    if (won) runtime.campaign.score += Math.round(this.vital.health * 10) + this.vital.lives * 300;
    runtime.controls.show(false, this.ship.id, false);
    runtime.audio.play(won ? 'victory' : 'defeat');
    this.time.delayedCall(850, () => runtime.onResult(won));
  }
}
declare global {
  interface Window {
    __MARCYAN__?: { scene: BattleScene; runtime: typeof runtime };
  }
}
