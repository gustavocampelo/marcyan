import { test, expect, type Page } from '@playwright/test';
const base = process.env.DEPLOY_BASE || '/';
const dev = `http://localhost:5175${base}`;
async function ready(page: Page) {
  await page.locator('[data-action="briefing"]').click();
  await page.locator('[data-action="launch"]').click();
  if (await page.locator('[data-action="touch-ready"]').isVisible())
    await page.locator('[data-action="touch-ready"]').click();
  await expect(page.locator('.hud')).toBeVisible();
}
async function launch(page: Page) {
  await page.locator('[data-action="new"]').first().click();
  await ready(page);
}
async function seed(page: Page, ship = 3, completed = 10, touch = false) {
  await page.goto(dev);
  await page.evaluate(
    ({ ship, completed, touch }) => {
      localStorage.setItem(
        'marcyan.save.v2',
        JSON.stringify({
          version: 2,
          completed: Array.from({ length: completed }, (_, i) => i + 1),
          selected: ship,
          settings: { inputMode: touch ? 'touch' : 'keyboard' },
        }),
      );
    },
    { ship, completed, touch },
  );
  await page.reload();
}
async function sceneReady(page: Page) {
  await page.waitForFunction(() => Boolean(window.__MARCYAN__?.scene.player));
  await page.evaluate(() => {
    window.__MARCYAN__!.scene.vital.protection = 999;
  });
}

test('produção: navegação, campo vertical, pausa, PWA e offline', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  await expect(page.locator('.home h1')).toContainText('SOZINHO');
  const manifest = await (await page.request.get(`${base}manifest.webmanifest`)).json();
  expect(manifest).toMatchObject({
    start_url: base,
    scope: base,
    orientation: 'any',
    display: 'standalone',
  });
  await page.screenshot({ path: 'test-results/menu-desktop.png', fullPage: true });
  await page.locator('[data-action="hangar"]').click();
  await expect(page.locator('.ship-card')).toHaveCount(3);
  await expect(page.locator('[data-action="select"][data-value="3"]')).toBeDisabled();
  await page.locator('[data-action="settings"]').click();
  await page.locator('[data-setting="music"]').fill('20');
  await page.locator('[data-action="menu"]').first().click();
  await launch(page);
  const box = await page.locator('canvas').boundingBox();
  expect(box!.width / box!.height).toBeCloseTo(480 / 840, 2);
  await page.keyboard.down('Space');
  await page.waitForTimeout(4500);
  await page.keyboard.up('Space');
  await page.screenshot({ path: 'test-results/combat-desktop.png' });
  await page.keyboard.press('Escape');
  await expect(page.locator('.pause-panel')).toBeVisible();
  const score = await page.locator('#hud-score').textContent();
  await page.waitForTimeout(250);
  expect(await page.locator('#hud-score').textContent()).toBe(score);
  await page.locator('[data-action="resume"]').click();
  await expect(page.locator('.pause-panel')).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.locator('.pause-panel')).toBeVisible();
  await page.locator('[data-action="quit"]').click();
  await page.locator('[data-action="progress"]').first().click();
  await expect(page.locator('.mission-grid article')).toHaveCount(15);
  await expect(page.locator('[data-action="replay"]:enabled')).toHaveCount(1);
  await page.locator('[data-action="menu"]').first().click();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect(page.locator('#offline-label')).toContainText('DISPONÍVEL OFFLINE');
  await page.reload();
  await expect(page.locator('.home')).toBeVisible();
  const cache = await page.evaluate(async () =>
    (
      await Promise.all(
        (await caches.keys()).map(async (n) =>
          (await (await caches.open(n)).keys()).map((r) => r.url),
        ),
      )
    ).flat(),
  );
  for (const asset of [
    'nave-1.png',
    'nave-2.png',
    'nave-3.png',
    'npc-enemie.png',
    'boss-enemie.png',
    'pose-1.png',
    'pose-2.png',
    'ui/ascii.png',
    'ui/boost.png',
    'ui/panel.png',
    'ui/selected.png',
    'pixelify-sans-latin-400-normal.woff2',
  ])
    expect(
      cache.some((u) => u.includes(asset)),
      asset,
    ).toBe(true);
  expect(await page.evaluate(() => window.__MARCYAN__)).toBeUndefined();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.home')).toBeVisible();
  await launch(page);
  await expect(page.locator('canvas')).toBeVisible();
  await context.setOffline(false);
  expect(errors).toEqual([]);
});

test('campanha completa: 15 chefes, upgrades somente após 5/10/14, EX antes de 15', async ({
  page,
}) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(dev);
  await launch(page);
  for (let stage = 1; stage <= 15; stage++) {
    await sceneReady(page);
    expect(await page.evaluate(() => window.__MARCYAN__!.scene.stage.id)).toBe(stage);
    expect(await page.evaluate(() => window.__MARCYAN__!.scene.ship.id)).toBe(
      stage <= 5 ? 1 : stage <= 10 ? 2 : 3,
    );
    expect(await page.evaluate(() => window.__MARCYAN__!.runtime.campaign.finalEquipped)).toBe(
      stage === 15,
    );
    if (stage === 15)
      expect(await page.evaluate(() => window.__MARCYAN__!.scene.ship.missiles)).toBe(6);
    const count = await page.evaluate(() => window.__MARCYAN__!.scene.stage.waves.length);
    for (let wave = 0; wave < count; wave++) {
      await page.evaluate((i) => {
        const s = window.__MARCYAN__!.scene;
        s.elapsed = s.stage.waves[i].at + 0.1;
      }, wave);
      await page.waitForFunction((i) => window.__MARCYAN__!.scene.wave > i, wave);
      await page.evaluate(() => {
        const s = window.__MARCYAN__!.scene;
        for (const e of [...s.enemies]) s.damageEnemy(e, 10000);
      });
    }
    await page.evaluate(() => {
      const s = window.__MARCYAN__!.scene;
      s.elapsed = s.stage.waves.at(-1)!.at + 4;
    });
    await page.waitForFunction(() => window.__MARCYAN__!.scene.enemies.some((e) => e.boss));
    await page.evaluate(() => {
      const s = window.__MARCYAN__!.scene;
      for (const e of [...s.enemies]) s.damageEnemy(e, 10000);
    });
    await expect(page.locator('.result')).toBeVisible();
    const upgraded = [5, 10, 14].includes(stage);
    await expect(page.locator('.unlock')).toHaveCount(upgraded ? 1 : 0);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('marcyan.save.v2')!));
    expect(saved.completed).toHaveLength(stage);
    if (stage < 15) {
      await page.locator(`[data-action="${upgraded ? 'equip-reward' : 'next'}"]`).click();
      await ready(page);
    }
  }
  await expect(page.locator('h1')).toContainText('NOSSO');
  await page.screenshot({ path: 'test-results/victory.png', fullPage: true });
  await page.locator('[data-action="settings"]').click();
  await page.locator('[data-setting="music"]').fill('12');
  expect(await page.evaluate(() => window.__MARCYAN__!.runtime.audio.settings.music)).toBe(0.12);
  await page.reload();
  await page.locator('[data-action="progress"]').first().click();
  await expect(page.locator('.mission-grid .completed')).toHaveCount(15);
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('marcyan.save.v2')!).finalEquipped),
  ).toBe(true);
  expect(errors).toEqual([]);
});

test('boost em todas as naves, alvos, dano, expiração e pool ASCII limitado', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const ship of [1, 2, 3]) {
    await seed(page, ship);
    await launch(page);
    await sceneReady(page);
    await page.evaluate(() => {
      const s = window.__MARCYAN__!.scene;
      s.elapsed = 2.01;
    });
    await page.waitForFunction(() => window.__MARCYAN__!.scene.enemies.length > 1);
    await page.evaluate(() => {
      const s = window.__MARCYAN__!.scene;
      const e = s.enemies[0];
      e.sprite.setPosition(s.player.x + 200, s.player.y - 60);
      e.origin = e.sprite.y;
      e.hp = e.max = 10000;
      e.pattern = 'line';
      s.drop(s.player.x, s.player.y, 'boost');
    });
    await expect(page.locator('#hud-boost')).toContainText('H AUTO');
    await page.waitForFunction(() =>
      window.__MARCYAN__!.scene.bullets.some((b) => b.boost && b.target),
    );
    const start = await page.evaluate(() => {
      const s = window.__MARCYAN__!.scene;
      return { hp: s.enemies[0].hp, emitted: s.effects.emitted };
    });
    await page.waitForFunction(() => window.__MARCYAN__!.scene.enemies[0].hp < 10000);
    const after = await page.evaluate(() => {
      const s = window.__MARCYAN__!.scene;
      return {
        hp: s.enemies[0].hp,
        emitted: s.effects.emitted,
        pool: s.effects.particles.length,
        active: s.effects.activeCount,
      };
    });
    expect(after.hp).toBeLessThan(start.hp);
    expect(after.emitted).toBeGreaterThan(start.emitted);
    expect(after.pool).toBe(180);
    expect(after.active).toBeLessThanOrEqual(180);
    // Destroy the lock target, then verify a new valid target without extending TTL.
    await page.evaluate(() => {
      const s = window.__MARCYAN__!.scene;
      s.enemies[1].sprite.setPosition(430, 580);
      s.collectPickup('boost');
    });
    await page.waitForFunction(() => window.__MARCYAN__!.scene.bullets.some((b) => b.boost));
    await page.evaluate(() => {
      const s = window.__MARCYAN__!.scene;
      const b = s.bullets.find((b) => b.boost)!;
      b.sprite.setPosition(100, 350);
      b.heading = 0;
      b.ttl = 3;
      b.target = s.enemies[0];
      s.damageEnemy(s.enemies[0], 20000);
    });
    await page.waitForFunction(() =>
      window.__MARCYAN__!.scene.bullets.some(
        (b) => b.boost && b.target && window.__MARCYAN__!.scene.enemies.includes(b.target),
      ),
    );
    await page.evaluate(() => {
      const s = window.__MARCYAN__!.scene;
      s.boost.clear();
      for (const b of s.bullets.filter((b) => b.boost)) {
        b.target = undefined;
        b.ttl = 0.05;
      }
    });
    await page.waitForFunction(() => !window.__MARCYAN__!.scene.bullets.some((b) => b.boost));
    const pool = await page.evaluate(() => {
      const s = window.__MARCYAN__!.scene;
      const children = s.children.length;
      const textures = s.textures.getTextureKeys().length;
      for (let i = 0; i < 1500; i++) {
        s.effects.trail(200, 400);
        s.effects.update(1 / 60, s.player, s.ship.color, 0, false);
      }
      for (let i = 0; i < 120; i++) s.effects.sampleFrame(1 / 25);
      const low = s.effects.budget;
      s.effects.update(2, s.player, s.ship.color, 0, false);
      return {
        children: s.children.length - children,
        textures: s.textures.getTextureKeys().length - textures,
        active: s.effects.activeCount,
        low,
      };
    });
    expect(pool).toEqual({ children: 0, textures: 0, active: 0, low: 80 });
  }
  expect(errors).toEqual([]);
});

test('habilidades permanentes, chefe, morte limpa boost, Game Over e reinício', async ({
  page,
}) => {
  await seed(page);
  await launch(page);
  await sceneReady(page);
  await page.evaluate(() => {
    const s = window.__MARCYAN__!.scene;
    s.elapsed = 2.01;
  });
  await page.waitForFunction(() => window.__MARCYAN__!.scene.enemies.length > 0);
  await page.evaluate(() => {
    const s = window.__MARCYAN__!.scene;
    for (const e of [...s.enemies]) s.damageEnemy(e, 10000);
    s.wave = s.stage.waves.length;
    s.elapsed = s.stage.waves.at(-1)!.at + 4;
  });
  await page.waitForFunction(() => window.__MARCYAN__!.scene.enemies.some((e) => e.boss));
  await page.evaluate(() => {
    const s = window.__MARCYAN__!.scene;
    const b = s.enemies[0];
    b.sprite.setPosition(400, s.player.y);
    b.brain!.timer = 100;
    s.collectPickup('boost');
  });
  await page.waitForFunction(() => {
    const b = window.__MARCYAN__!.scene.enemies[0];
    return b.hp < b.max;
  });
  await page.keyboard.press('KeyQ', { delay: 80 });
  expect(await page.evaluate(() => window.__MARCYAN__!.scene.missile.remaining)).toBeGreaterThan(0);
  await page.evaluate(() => {
    const s = window.__MARCYAN__!.scene;
    s.player.y = s.enemies[0].sprite.y;
  });
  const before = await page.evaluate(() => window.__MARCYAN__!.scene.enemies[0].hp);
  await page.keyboard.press('KeyE', { delay: 80 });
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.__MARCYAN__!.scene.enemies[0].hp)).toBeLessThan(before);
  await page.evaluate(() => {
    const s = window.__MARCYAN__!.scene;
    s.vital.protection = 0;
    s.damagePlayer(999);
  });
  expect(await page.evaluate(() => window.__MARCYAN__!.scene.boost.remaining)).toBe(0);
  expect(await page.evaluate(() => window.__MARCYAN__!.scene.bullets.some((b) => b.boost))).toBe(
    false,
  );
  await page.evaluate(() => {
    const s = window.__MARCYAN__!.scene;
    s.damagePlayer(999);
  });
  expect(await page.evaluate(() => window.__MARCYAN__!.scene.vital.lives)).toBe(2);
  await page.evaluate(() => {
    const s = window.__MARCYAN__!.scene;
    s.vital.protection = 0;
    s.damagePlayer(999);
    s.vital.protection = 0;
    s.damagePlayer(999);
  });
  await expect(page.locator('h1')).toContainText('ESTRELAS');
  await launch(page);
  await sceneReady(page);
  expect(await page.evaluate(() => window.__MARCYAN__!.scene.vital.lives)).toBe(3);
  expect(await page.evaluate(() => window.__MARCYAN__!.runtime.controls.keys.size)).toBe(0);
  expect(await page.evaluate(() => window.__MARCYAN__!.scene.boost.remaining)).toBe(0);
});

test('migração v1 no navegador preserva recorde, corrige nave e não inventa vitórias', async ({
  page,
}) => {
  await page.goto(dev);
  await page.evaluate(() =>
    localStorage.setItem(
      'marcyan.save.v1',
      JSON.stringify({
        version: 1,
        completed: [1, 2, 3],
        selected: 3,
        best: 9000,
        settings: { music: 0.2 },
      }),
    ),
  );
  await page.reload();
  await page.locator('[data-action="hangar"]').click();
  await expect(page.locator('[data-value="3"][data-action="select"]')).toBeDisabled();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('marcyan.save.v2')!));
  expect(saved).toMatchObject({
    completed: [1, 2, 3],
    selected: 1,
    best: 9000,
    settings: { music: 0.2 },
    finalEquipped: false,
  });
});

test('touch: esquerda sobe, direita desce, sem teleporte, multitouch e perfil estável', async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await seed(page, 3, 10, true);
  await page.locator('[data-action="new"]').first().click();
  await page.locator('[data-action="briefing"]').click();
  await page.locator('[data-action="launch"]').click();
  await expect(page.locator('#touch-tutorial')).toContainText('ESQUERDA');
  await page.locator('[data-action="touch-ready"]').click();
  await sceneReady(page);
  await expect(page.locator('#touch')).toBeVisible();
  await expect(page.locator('#rotate')).toHaveCount(0);
  const pad = await page.locator('.drag-pad').boundingBox(),
    missile = await page.locator('[data-control="missile"]').boundingBox(),
    laser = await page.locator('[data-control="laser"]').boundingBox();
  if (!pad || !missile || !laser) throw Error('Controles ausentes');
  const cdp = await context.newCDPSession(page);
  let finger = { x: pad.x + pad.width * 0.65, y: pad.y + pad.height / 2, id: 1 };
  const m = { x: missile.x + missile.width / 2, y: missile.y + missile.height / 2, id: 2 };
  const l = { x: laser.x + laser.width / 2, y: laser.y + laser.height / 2, id: 3 };
  const initial = await page.evaluate(() => window.__MARCYAN__!.scene.player.y);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
  await page.waitForTimeout(120);
  expect(await page.evaluate(() => window.__MARCYAN__!.scene.player.y)).toBe(initial);
  finger = { ...finger, x: finger.x - 45 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [finger] });
  await expect
    .poll(() => page.evaluate(() => window.__MARCYAN__!.scene.player.y))
    .toBeLessThan(initial - 35);
  const up = await page.evaluate(() => window.__MARCYAN__!.scene.player.y);
  expect(up).toBeLessThan(initial - 35);
  finger = { ...finger, x: finger.x + 90 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [finger] });
  await expect
    .poll(() => page.evaluate(() => window.__MARCYAN__!.scene.player.y))
    .toBeGreaterThan(up + 60);
  expect(await page.evaluate(() => window.__MARCYAN__!.scene.player.y)).toBeGreaterThan(up + 60);
  expect(await page.evaluate(() => window.__MARCYAN__!.scene.player.x)).toBe(72);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger, m, l] });
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => window.__MARCYAN__!.runtime.controls.pointers.size)).toBe(3);
  expect(await page.evaluate(() => window.__MARCYAN__!.scene.missile.remaining)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.__MARCYAN__!.scene.laserLeft)).toBeGreaterThan(0);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [m] });
  expect(await page.evaluate(() => window.__MARCYAN__!.runtime.controls.pointers.size)).toBe(2);
  expect(await page.evaluate(() => window.__MARCYAN__!.runtime.controls.drag.active)).toBe(true);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [l] });
  expect(await page.evaluate(() => window.__MARCYAN__!.runtime.controls.pointers.size)).toBe(1);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  expect(await page.evaluate(() => window.__MARCYAN__!.runtime.controls.drag.active)).toBe(false);
  await page.screenshot({ path: 'test-results/mobile-portrait.png' });
  await page.locator('[data-action="pause"]').click();
  await expect(page.locator('.pause-panel')).toBeVisible();
  expect(await page.evaluate(() => window.__MARCYAN__!.runtime.controls.pointers.size)).toBe(0);
  await page.locator('[data-action="resume"]').click();
  for (const viewport of [
    { width: 844, height: 390 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.waitForTimeout(150);
    const box = await page.locator('canvas').boundingBox();
    expect(box!.width / box!.height).toBeCloseTo(480 / 840, 2);
    expect(box!.height).toBeLessThanOrEqual(viewport.height + 1);
    expect(await page.evaluate(() => window.__MARCYAN__!.runtime.paused)).toBe(false);
    expect(await page.evaluate(() => window.__MARCYAN__!.scene.profile.attackInterval)).toBe(0.86);
  }
  await page.screenshot({ path: 'test-results/touch-wide.png' });
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.locator('.pause-panel')).toBeVisible();
  expect(errors).toEqual([]);
  await context.close();
});

test('menus responsivos e detecção de entrada por capacidade, não largura', async ({ browser }) => {
  for (const touch of [false, true]) {
    const context = await browser.newContext({
      viewport: touch ? { width: 768, height: 1024 } : { width: 390, height: 844 },
      hasTouch: touch,
      isMobile: touch,
    });
    const page = await context.newPage();
    await page.goto(dev);
    for (const action of ['hangar', 'progress', 'settings', 'menu']) {
      await page.locator(`[data-action="${action}"]`).first().click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
    await page.screenshot({
      path: `test-results/menu-${touch ? 'tablet' : 'mobile'}.png`,
      fullPage: true,
    });
    await launch(page);
    await sceneReady(page);
    expect(await page.evaluate(() => window.__MARCYAN__!.runtime.campaign.mode)).toBe(
      touch ? 'touch' : 'keyboard',
    );
    await context.close();
  }
});

