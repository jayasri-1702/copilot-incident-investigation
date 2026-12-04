import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  fullyParallel: false,
  reporter: 'list',
  outputDir: 'artifacts/browser-tests',
  use: { baseURL: process.env.DEMO_URL ?? 'http://127.0.0.1:4175', viewport: { width: 1440, height: 1050 }, reducedMotion: 'reduce', screenshot: 'only-on-failure', trace: 'retain-on-failure' }
});