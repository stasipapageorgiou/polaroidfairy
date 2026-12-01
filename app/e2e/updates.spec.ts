import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// Rebuilds the served app mid-test, so it only runs on its own: npm run e2e:updates
test.skip(!process.env.CHECK_UPDATES, 'Run with npm run e2e:updates');

test('an open app switches to a new deploy by itself', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Playwright WebKit does not run service workers');
  test.setTimeout(120_000);
  await page.goto('');
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 15000 }).toBe(true);
  const before = await page.evaluate(() => [...document.scripts].map((s) => s.src).find((s) => s.includes('index-')));

  // "Deploy" a new version into the folder being served, then put the source back.
  const file = 'src/features/gallery/Home.tsx';
  const original = readFileSync(file, 'utf8');
  try {
    writeFileSync(file, original.replace('Your Polaroids will hang here', 'Your Polaroids will hang here.'));
    execSync('npx vite build', { stdio: 'ignore' });
  } finally {
    writeFileSync(file, original);
  }

  try {
    const reloaded = page.waitForEvent('framenavigated', { timeout: 30000 });
    // Coming back to the app checks for a new version.
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await reloaded;
    await expect(page.getByText('Your Polaroids will hang here.')).toBeVisible();
    const after = await page.evaluate(() => [...document.scripts].map((s) => s.src).find((s) => s.includes('index-')));
    expect(after).not.toBe(before);
  } finally {
    execSync('npx vite build', { stdio: 'ignore' });
  }
});
