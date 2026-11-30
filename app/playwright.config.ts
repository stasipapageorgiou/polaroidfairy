import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/polaroidfairy/`,
    trace: 'retain-on-failure',
  },
  projects: [
    // Safari's engine with iPhone 13 size, touch, and user agent: the main target.
    { name: 'iphone-webkit', use: { ...devices['iPhone 13'] } },
    // Chromium with the same iPhone settings, for checks that need service workers.
    { name: 'iphone-chromium', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
  ],
  webServer: {
    // Tests run against the production build, so build first.
    command: `npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/polaroidfairy/`,
    reuseExistingServer: !process.env.CI,
  },
});
