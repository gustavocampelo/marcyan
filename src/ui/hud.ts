import type { BattleScene } from '../scenes/BattleScene';
import type { Enemy } from '../entities/types';
import { runtime } from '../systems/runtime';
export function updateHud(scene: BattleScene, bossEnemy?: Enemy) {
  const set = (id: string, text: string) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set('hud-score', String(runtime.campaign.score).padStart(6, '0'));
  set('hud-health', `${Math.ceil(scene.vital.health)} / ${scene.vital.max}`);
  set('hud-lives', '◆ '.repeat(scene.vital.lives) + '◇ '.repeat(3 - scene.vital.lives));
  set(
    'hud-wave',
    scene.bossSpawned
      ? 'CHEFE EM COMBATE'
      : `HORDA ${Math.max(1, scene.wave)} / ${scene.stage.waves.length}`,
  );
  set('hud-boost', scene.boost.remaining > 0 ? `H AUTO ${Math.ceil(scene.boost.remaining)}s` : '');
  set('hud-power', scene.power > 0 ? `PULSO ${Math.ceil(scene.power)}s` : '');
  set(
    'hud-missile',
    scene.ship.missiles
      ? scene.missile.remaining > 0
        ? `Q ${scene.missile.remaining.toFixed(1)}s`
        : `Q MÍSSEIS`
      : '',
  );
  set(
    'hud-laser',
    !scene.ship.laserDuration
      ? ''
      : scene.laserLeft > 0
        ? 'E ATIVO'
        : scene.laser.remaining > 0
          ? `E ${scene.laser.remaining.toFixed(1)}s`
          : 'E LASER',
  );
  const hp = document.getElementById('health-fill');
  if (hp) hp.style.width = `${(scene.vital.health / scene.vital.max) * 100}%`;
  const boss = document.getElementById('boss-hud');
  if (boss) {
    boss.hidden = !bossEnemy;
    if (bossEnemy) {
      set(
        'boss-name',
        scene.stage.bossName + (bossEnemy.hp / bossEnemy.max < 0.45 ? ' · NÚCLEO EXPOSTO' : ''),
      );
      const bar = document.getElementById('boss-fill');
      if (bar) bar.style.width = `${Math.max(0, bossEnemy.hp / bossEnemy.max) * 100}%`;
    }
  }
  runtime.controls.cooldown('missile', scene.missile.remaining);
  runtime.controls.cooldown('laser', scene.laser.remaining);
}
