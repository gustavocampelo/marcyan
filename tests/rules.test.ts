import { describe, it, expect } from 'vitest';
import {
  defaults,
  validateSave,
  loadSave,
  writeSave,
  completeStage,
  unlockedShips,
  availableStages,
  finalUnlocked,
  SAVE_KEY,
  LEGACY_KEY,
} from '../src/systems/save';
import { Cooldown, Vitality, laserHits, intersects } from '../src/systems/combat';
import { Campaign } from '../src/systems/campaign';
import { BossBrain } from '../src/bosses/patterns';
import {
  STAGES,
  SHIPS,
  equippedShip,
  DIFFICULTY,
  WORLD,
  BOOST,
  TOUCH,
  type StageId,
} from '../src/config/game';
import { RelativeDrag } from '../src/controls/drag';
import { MissileBoost } from '../src/systems/boost';
import { turnTowards } from '../src/weapons/homing';
import { formationPositions, gateRows } from '../src/enemies/formations';

describe('campanha e migração v2', () => {
  it('concede upgrades apenas nas vitórias 5, 10 e 14, sem saltar fases', () => {
    let save = defaults();
    expect(completeStage(save, 5, 0).completed).toEqual([]);
    for (let id = 1; id <= 15; id++) {
      expect(availableStages(save).at(-1)).toBe(id);
      expect(unlockedShips(save)).toEqual(id <= 5 ? [1] : id <= 10 ? [1, 2] : [1, 2, 3]);
      expect(finalUnlocked(save)).toBe(id === 15);
      save = completeStage(save, id as StageId, id * 100);
      save = completeStage(save, id as StageId, 1);
      expect(save.completed).toHaveLength(id);
    }
    expect(availableStages(save)).toHaveLength(15);
    expect(save.best).toBe(1500);
    expect(equippedShip(3, true)).toMatchObject({ id: 3, missiles: 6, laserDuration: 3.2 });
    expect(equippedShip(3, true).laserCooldown).toBeLessThan(SHIPS[3].laserCooldown);
    expect(equippedShip(1, true)).toEqual(SHIPS[1]);
  });
  it('migra vitórias reais de v1, preserva recorde e áudio, corrige nave incompatível', () => {
    const data = new Map([
      [
        LEGACY_KEY,
        JSON.stringify({
          version: 1,
          selected: 3,
          completed: [1, 2, 3, 5],
          best: 12345,
          settings: { music: 0.12, muted: true, touch: true },
        }),
      ],
    ]);
    const save = loadSave({
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => {
        data.set(key, value);
      },
    });
    expect(save).toMatchObject({
      version: 2,
      selected: 1,
      completed: [1, 2, 3],
      best: 12345,
      finalEquipped: false,
      settings: { music: 0.12, muted: true, touch: true },
    });
    expect(availableStages(save)).toEqual([1, 2, 3, 4]);
    expect(JSON.parse(data.get(SAVE_KEY)!)).toEqual(save);
    expect(data.has(LEGACY_KEY)).toBe(true);
  });
  it('recusa dados não contíguos, seleção bloqueada e EX sem vitória 14', () => {
    expect(
      validateSave({ version: 2, completed: [2, 3], selected: 3, finalEquipped: true }),
    ).toMatchObject({ completed: [], selected: 1, finalEquipped: false });
    expect(validateSave({ version: 2, completed: [1, 3], selected: 2 }).completed).toEqual([1]);
    expect(
      validateSave({
        version: 2,
        completed: Array.from({ length: 14 }, (_, i) => i + 1),
        selected: 3,
        finalEquipped: true,
      }).finalEquipped,
    ).toBe(true);
  });
  it('recupera saves corrompidos e tolera armazenamento indisponível', () => {
    for (const raw of [
      null,
      5,
      'x',
      { version: 7 },
      { version: 1, best: NaN, settings: { master: NaN } },
    ])
      expect(validateSave(raw)).toEqual(defaults());
    expect(loadSave({ getItem: () => '{broken', setItem: () => {} })).toEqual(defaults());
    const storage = {
      getItem: () => {
        throw Error();
      },
      setItem: () => {
        throw Error();
      },
    };
    expect(loadSave(storage)).toEqual(defaults());
    expect(writeSave(storage, defaults())).toBe(false);
    expect(
      validateSave({ version: 2, settings: { music: 5, effects: -2, sensitivity: 99 } }).settings,
    ).toMatchObject({ music: 1, effects: 0, sensitivity: 2 });
  });
  it('preserva vidas e pontos entre as 15 missões, reinicia a campanha corretamente', () => {
    const c = new Campaign();
    c.start(1, 1);
    c.lives = 2;
    c.score = 800;
    for (let i = 0; i < 18; i++) c.next();
    expect(c.stage).toBe(15);
    expect(c.lives).toBe(2);
    expect(c.score).toBe(800);
    c.start(1, 1);
    expect(c.lives).toBe(3);
    expect(c.score).toBe(0);
  });
});

describe('arraste relativo horizontal', () => {
  it('começa sem teleporte, ignora tremores, esquerda sobe e direita desce', () => {
    const d = new RelativeDrag();
    d.begin(900);
    expect(d.step(1 / 60, 310)).toBe(0);
    d.move(901, 1);
    expect(d.step(1 / 60, 310)).toBe(0);
    d.move(850, 1);
    expect(d.step(1 / 60, 310)).toBeLessThan(0);
    d.clear();
    d.begin(10);
    d.move(60, 1);
    expect(d.step(1 / 60, 310)).toBeGreaterThan(0);
  });
  it('converte pixels da tela e sensibilidade sem ultrapassar a velocidade máxima', () => {
    const travel = (ratio: number, sensitivity: number, fps: number) => {
      const d = new RelativeDrag();
      d.begin(0);
      d.move(50, ratio, sensitivity);
      let distance = 0;
      for (let i = 0; i < fps * 3; i++) {
        const delta = d.step(1 / fps, 310);
        expect(Math.abs(delta)).toBeLessThanOrEqual(310 / fps + 1e-8);
        distance += delta;
      }
      return distance;
    };
    expect(travel(2, 1.5, 60)).toBeCloseTo(50 * 2 * 1.5 * TOUCH.sensitivity, 5);
    expect(travel(1, 1, 30)).toBeCloseTo(travel(1, 1, 120), 5);
  });
  it('cancelamento e limites zeram o movimento pendente imediatamente', () => {
    const d = new RelativeDrag();
    d.begin(0);
    d.move(1000, 1);
    d.step(1 / 60, 310);
    d.clamp();
    expect(d.step(1 / 60, 310)).toBe(0);
    d.move(-1000, 1);
    d.clear();
    expect(d.step(1 / 60, 310)).toBe(0);
    d.move(1000, 1);
    expect(d.step(1 / 60, 310)).toBe(0);
  });
});

describe('configuração de combate e padrões', () => {
  it('15 receitas distintas, boost em cada fase e formações dentro do campo', () => {
    const stages = Object.values(STAGES);
    expect(stages).toHaveLength(15);
    expect(
      new Set(
        stages.map((s) => s.waves.map((w) => `${w.pattern}/${w.formation}/${w.event}`).join('|')),
      ).size,
    ).toBe(15);
    for (const stage of stages) {
      expect(stage.waves.some((w) => w.event === 'boost')).toBe(true);
      expect(stage.attacks.length).toBeGreaterThanOrEqual(2);
      for (const w of stage.waves) {
        const points = formationPositions(w, w.count + 2);
        points.forEach((p) => {
          expect(p.y).toBeGreaterThan(WORLD.top + 24);
          expect(p.y).toBeLessThan(WORLD.bottom - 24);
        });
        // Entries are staggered in X, never an instantaneous wall across the player's lane.
        for (let i = 1; i < points.length; i++)
          expect(points[i].x - points[i - 1].x).toBeGreaterThan(60);
      }
    }
    for (let gap = WORLD.top + 80; gap <= WORLD.bottom - 80; gap += 10)
      gateRows(gap).forEach((y) => expect(Math.abs(y - gap)).toBeGreaterThan(76));
  });
  it('touch aumenta duas pressões, preservando o anúncio e a velocidade de evasão', () => {
    expect(DIFFICULTY.touch.attackInterval).toBe(0.86);
    expect(DIFFICULTY.touch.extraEnemies).toBe(1);
    const desktop = new BossBrain(STAGES[15], 'keyboard'),
      touch = new BossBrain(STAGES[15], 'touch');
    for (const b of [desktop, touch]) {
      expect(b.update(2, 0.2)).toBe(null);
      expect(b.state).toBe('telegraph');
      expect(b.phase).toBe(2);
      expect(b.update(0.94, 0.2)).toBe(null);
      expect(b.update(0.02, 0.2)).toBe(STAGES[15].attacks[2]);
      b.update(0.36, 0.2);
      expect(b.state).toBe('recover');
    }
    expect(touch.timer).toBeCloseTo(desktop.timer * 0.86);
  });
  it('mísseis respeitam velocidade angular e caminho curto através de ±pi', () => {
    expect(turnTowards(0, Math.PI, 0.1)).toBeCloseTo(0.1);
    expect(turnTowards(Math.PI - 0.02, -Math.PI + 0.02, 0.1)).toBeCloseTo(Math.PI + 0.02);
    for (const fps of [30, 60, 120]) {
      let heading = 0;
      for (let i = 0; i < fps; i++) heading = turnTowards(heading, Math.PI, BOOST.turnRate / fps);
      expect(heading).toBeCloseTo(BOOST.turnRate, 6);
    }
  });
  it('boost tem salvas independentes do FPS, renova 12s sem acumular e encerra', () => {
    const counts = [30, 60, 120].map((fps) => {
      const b = new MissileBoost();
      b.collect();
      let n = 0;
      for (let i = 0; i < fps * 14; i++) n += b.tick(1 / fps);
      expect(b.remaining).toBe(0);
      return n;
    });
    expect(counts).toEqual([10, 10, 10]);
    const b = new MissileBoost();
    b.collect();
    b.tick(4);
    b.collect();
    expect(b.remaining).toBe(12);
    b.clear();
    expect(b.tick(0.5)).toBe(0);
    expect(b.remaining).toBe(0);
  });
  it('dano, proteção, três vidas, cura e cooldowns', () => {
    const v = new Vitality(100);
    expect(v.hit(30)).toBe('hurt');
    expect(v.hit(30)).toBe('ignored');
    v.heal(99);
    expect(v.health).toBe(100);
    v.tick(1.4);
    expect(v.hit(100)).toBe('respawn');
    expect(v.lives).toBe(2);
    expect(v.hit(200)).toBe('ignored');
    v.tick(3);
    expect(v.hit(100)).toBe('respawn');
    v.tick(3);
    expect(v.hit(100)).toBe('dead');
    expect(v.lives).toBe(0);
    const c = new Cooldown();
    expect(c.activate(5)).toBe(true);
    expect(c.activate(5)).toBe(false);
    c.tick(5.01);
    expect(c.activate(5)).toBe(true);
    expect(laserHits(100, 100, 200, 100, 20)).toBe(true);
    expect(laserHits(100, 100, 50, 100, 20)).toBe(false);
    expect(laserHits(100, 100, 200, 140, 20)).toBe(false);
    expect(intersects(0, 0, 20, 50, 0, 20)).toBe(false);
  });
});
