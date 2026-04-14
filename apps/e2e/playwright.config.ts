import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['list'],
  ],
  timeout: 30000,
  expect: {
    timeout: 10000,
  },
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'on',
    video: 'on',
    actionTimeout: 10000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  /* Start both backend and frontend before tests */
  webServer: [
    {
      command: 'cd ../backend && node dist/main',
      port: 3001,
      timeout: 15000,
      reuseExistingServer: true,
      env: {
        FINNHUB_API_KEY: process.env.FINNHUB_API_KEY || '',
        BACKEND_PORT: '3001',
      },
    },
    {
      command: 'cd ../frontend && npx vite --host',
      port: 5173,
      timeout: 15000,
      reuseExistingServer: true,
    },
  ],
});
