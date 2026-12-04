import { defineConfig } from '@playwright/test';
const base = process.env.DEPLOY_BASE || '/';
export default defineConfig({
  testDir: 'tests/browser',
  timeout: 60000,
  expect: { timeout: 10000 },
  workers: 1,
  use: {
    baseURL: `http://localhost:4175${base}`,
    headless: true,
    viewport: { width: 1440, height: 900 },
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: [
    {
      command: 'node node_modules/vite/bin/vite.js preview --host ::1 --port 4175',
      url: `http://localhost:4175${base}`,
      reuseExistingServer: true,
    },
    {
      command: 'node node_modules/vite/bin/vite.js --host ::1 --port 5175',
      url: `http://localhost:5175${base}`,
      reuseExistingServer: true,
    },
  ],
});
