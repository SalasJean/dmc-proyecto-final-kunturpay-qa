import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const cachedChrome = join(
  process.env.LOCALAPPDATA ?? '',
  'ms-playwright',
  'chromium-1255',
  'chrome-win64',
  'chrome.exe',
);

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 8_000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: '../../01-proyecto/05-etapa-05-ejecucion-defectos-evidencias/playwright-results.json' }],
  ],
  use: {
    baseURL: 'http://127.0.0.1:54321',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['iPhone 13'],
    browserName: 'chromium',
    ...(existsSync(cachedChrome) ? { launchOptions: { executablePath: cachedChrome } } : {}),
  },
  webServer: {
    command: 'node ../backend/src/server.ts',
    url: 'http://127.0.0.1:54321/health',
    reuseExistingServer: true,
    timeout: 15_000,
    stdout: 'pipe',
    stderr: 'pipe',
    env: {
      API_PORT: '54321',
      SILENT_LOGS: 'true',
    },
  },
});
