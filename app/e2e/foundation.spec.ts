import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function loadSamples(page: Page) {
  await page.goto('dev?dev');
  await page.getByRole('button', { name: 'Load 30 sample Polaroids' }).click();
  await expect(page.getByRole('status')).toHaveText('Loaded 30 sample Polaroids.', { timeout: 30_000 });
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

test.describe('install', () => {
  test('the manifest opens full screen with navy splash and status bar', async ({ page, request }) => {
    await page.goto('');
    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    const manifest = await (await request.get(href!)).json();
    expect(manifest).toMatchObject({
      name: 'The Polaroid Fairy',
      display: 'standalone',
      start_url: '/polaroidfairy/',
      scope: '/polaroidfairy/',
      theme_color: '#151826',
      background_color: '#151826',
    });
    const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes);
    expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
    for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);

    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#151826');
    const touchIcon = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
    expect((await request.get(touchIcon!)).ok()).toBe(true);
    expect(await page.locator('link[rel="apple-touch-startup-image"]').count()).toBeGreaterThan(10);
  });

  test('a deep link loads the app (GitHub Pages fallback)', async ({ request }) => {
    const res = await request.get('404.html');
    expect(await res.text()).toContain('<div id="root">');
  });
});

test.describe('gallery foundation', () => {
  test('a fresh install shows the empty state', async ({ page }) => {
    await page.goto('');
    await expect(page.getByText('Your Polaroids will hang here')).toBeVisible();
    await axe(page);
  });

  test('sample data loads, every Polaroid is the same size at 88:107, and it survives a relaunch', async ({ page }) => {
    await loadSamples(page);
    await page.goto('');
    const frames = page.locator('.pf__card');
    await expect(frames).toHaveCount(30);

    // offsetWidth/offsetHeight ignore the hanging tilt, which would widen a bounding box.
    const boxes = await frames.evaluateAll((els) => els.map((e) => ({ w: (e as HTMLElement).offsetWidth, h: (e as HTMLElement).offsetHeight })));
    for (const b of boxes) {
      expect(b.w / b.h).toBeCloseTo(88 / 107, 2);
      expect(b.w).toBeCloseTo(boxes[0]!.w, 1);
    }

    await expect(page.getByRole('link', { name: /^Polaroid, .*colors: / }).first()).toBeVisible();
    await page.reload();
    await expect(frames).toHaveCount(30);
    await axe(page);
  });

  test('dev pages stay hidden without ?dev', async ({ page }) => {
    await page.goto('dev');
    await expect(page).toHaveURL(/\/polaroidfairy\/?$/);
    await expect(page.getByRole('link', { name: 'Dev', exact: true })).toHaveCount(0);
  });
});

test.describe('components page', () => {
  test('passes axe at normal size', async ({ page }) => {
    await page.goto('components?dev');
    await expect(page.getByRole('heading', { name: 'PolaroidFrame' })).toBeVisible();
    await axe(page);
  });

  test('at 200% text nothing overflows the screen', async ({ page }) => {
    await page.goto('components?dev');
    await page.getByLabel('200% text size').check();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const clipped = await page.locator('h1, h2, p, label, a, figcaption').evaluateAll((els) =>
      els.filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== 'ellipsis').map((e) => e.textContent),
    );
    expect(clipped).toEqual([]);
  });
});

test.describe('offline', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Playwright WebKit does not run service workers');

  test('the app shell opens with no network after the first visit', async ({ page, context }) => {
    await page.goto('');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'The Polaroid Fairy' })).toBeVisible();
    await context.setOffline(false);
  });
});

test('five taps on the title unlock the dev menu inside the installed app', async ({ page }) => {
  await page.goto('');
  await expect(page.getByRole('link', { name: 'Dev', exact: true })).toHaveCount(0);
  const title = page.getByRole('heading', { name: 'The Polaroid Fairy' });
  for (let i = 0; i < 5; i++) await title.click();
  await page.getByRole('link', { name: 'Dev', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dev menu' })).toBeVisible();
});
