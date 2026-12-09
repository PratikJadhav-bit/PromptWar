import { defineConfig } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

function findPlaywrightChrome(): string | undefined {
  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) return undefined;
  const msPlaywright = path.join(localAppData, 'ms-playwright');
  if (!existsSync(msPlaywright)) return undefined;
  const dirs = readdirSync(msPlaywright).filter((d) => d.startsWith('chromium-')).sort().reverse();
  for (const dir of dirs) {
    const exe = path.join(msPlaywright, dir, 'chrome-win64', 'chrome.exe');
    if (existsSync(exe)) return exe;
  }
  return undefined;
}

const executablePath = findPlaywrightChrome();

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  timeout: 45_000,
  fullyParallel: false,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:8091',
    headless: true,
    launchOptions: executablePath ? { executablePath } : {},
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: 'node dist/server/index.js',
    env: { PORT: '8091' },
    url: 'http://127.0.0.1:8091/healthz',
    reuseExistingServer: false,
    timeout: 20_000,
  },
});
