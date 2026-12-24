import { defineConfig } from '@playwright/test';

/**
 * End-to-end tests against the production build.
 * Run once with `npx playwright install chromium`, then `npm run test:e2e`.
 * Set BASE_URL to test a server that is already running (or a deployment).
 */
const external = process.env.BASE_URL;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 180_000,
  expect: { timeout: 20_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,
  use: {
    baseURL: external ?? 'http://localhost:4317',
    trace: 'retain-on-failure',
    // Use an already installed Chrome or Chromium instead of the bundled one.
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  webServer: external
    ? undefined
    : {
        command: 'npm run build && npm run preview -- --port 4317 --strictPort',
        url: 'http://localhost:4317',
        timeout: 180_000,
        reuseExistingServer: !process.env.CI,
      },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
