import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

// Serve a prior minimal worker, then the real production worker on the same origin.
// This exercises waiting -> explicit update -> new precache without touching dist.
test('PWA: atualização pendente durante combate preserva save e instala novos assets', async ({
  browser,
}) => {
  const base = process.env.DEPLOY_BASE || '/';
  let legacy = true;
  const directory = resolve('dist');
  const types: Record<string, string> = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.webmanifest': 'application/manifest+json',
    '.png': 'image/png',
    '.woff2': 'font/woff2',
  };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url!, 'http://localhost');
    if (!url.pathname.startsWith(base)) {
      res.writeHead(404).end();
      return;
    }
    const relative = decodeURIComponent(url.pathname.slice(base.length)) || 'index.html';
    if (relative === 'sw.js' && legacy) {
      res.writeHead(200, { 'Content-Type': 'application/javascript', 'Cache-Control': 'no-store' });
      res.end(
        "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));",
      );
      return;
    }
    const file = resolve(directory, relative);
    if (!file.startsWith(directory + sep)) {
      res.writeHead(403).end();
      return;
    }
    try {
      const data = await readFile(file);
      res.writeHead(200, {
        'Content-Type': types[extname(file)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '::1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw Error('Servidor indisponível');
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await page.goto(`http://localhost:${address.port}${base}`);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await expect(page.locator('.home')).toBeVisible();
    await page.evaluate(() =>
      localStorage.setItem(
        'marcyan.save.v2',
        JSON.stringify({ version: 2, completed: [1, 2, 3, 4, 5], selected: 2, best: 4321 }),
      ),
    );
    await page.reload();
    await page.locator('[data-action="new"]').first().click();
    await page.locator('[data-action="briefing"]').click();
    await page.locator('[data-action="launch"]').click();
    await expect(page.locator('.hud')).toBeVisible();
    legacy = false;
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      await reg.update();
    });
    await page.waitForFunction(async () =>
      Boolean((await navigator.serviceWorker.getRegistration())?.waiting),
    );
    await expect(page.locator('.hud')).toBeVisible();
    await expect(page.locator('[data-action="update"]')).toHaveCount(0);
    await page.locator('[data-action="pause"]').click();
    await page.locator('[data-action="quit"]').click();
    await expect(page.locator('[data-action="update"]')).toBeVisible();
    await Promise.all([page.waitForEvent('load'), page.locator('[data-action="update"]').click()]);
    await page.waitForFunction(
      async () => !(await navigator.serviceWorker.getRegistration())?.waiting,
    );
    await expect(page.locator('.home')).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(async () =>
          Boolean(await caches.match(`${location.pathname}ui/ascii.png`, { ignoreSearch: true })),
        ),
      )
      .toBe(true);
    const save = await page.evaluate(() => JSON.parse(localStorage.getItem('marcyan.save.v2')!));
    expect(save).toMatchObject({ completed: [1, 2, 3, 4, 5], selected: 2, best: 4321 });
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('.home')).toBeVisible();
  } finally {
    await context.close();
    await new Promise<void>((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
  }
});
