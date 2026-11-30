import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function loadSamples(page: Page) {
  await page.goto('dev?dev');
  await page.getByRole('button', { name: 'Load 30 sample Polaroids' }).click();
  await expect(page.getByRole('status')).toHaveText('Loaded 30 sample Polaroids.', { timeout: 30_000 });
  await page.goto('');
  await expect(page.locator('.gallery__photo')).toHaveCount(30);
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

/** Sends a horizontal finger swipe as pointer events (Playwright has no touch drag). */
async function swipe(page: Page, selector: string, fromX: number, toX: number) {
  await page.evaluate(
    ({ selector, fromX, toX }) => {
      const el = document.querySelector(selector) as HTMLElement;
      const r = el.getBoundingClientRect();
      const y = r.top + r.height / 2;
      const at = (f: number) => r.left + r.width * f;
      const fire = (type: string, x: number) =>
        el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, button: 0 }));
      fire('pointerdown', at(fromX));
      for (let i = 1; i <= 6; i++) fire('pointermove', at(fromX + ((toX - fromX) * i) / 6));
      fire('pointerup', at(toX));
    },
    { selector, fromX, toX },
  );
}

const labels = (page: Page) => page.locator('.gallery__photo').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')!));

test.describe('hanging gallery', () => {
  test.beforeEach(async ({ page }) => loadSamples(page));

  test('hangs 3 Polaroids per string, all the same size at 88:107', async ({ page }) => {
    await expect(page.locator('.gallery__string')).toHaveCount(10);
    const perString = await page.locator('.gallery__string').evaluateAll((els) => els.map((e) => e.querySelectorAll('.gallery__slot').length));
    expect(perString).toEqual(Array(10).fill(3));
    const sizes = await page.locator('.gallery__photo .pf__card').evaluateAll((els) =>
      els.map((e) => ({ w: (e as HTMLElement).offsetWidth, h: (e as HTMLElement).offsetHeight })),
    );
    for (const s of sizes) {
      expect(s.w).toBe(sizes[0]!.w);
      expect(s.w / s.h).toBeCloseTo(88 / 107, 2);
    }
  });

  test('keeps every height and tilt the same after a relaunch', async ({ page }) => {
    const poses = () =>
      page.locator('.gallery__slot').evaluateAll((els) => els.map((e) => `${(e as HTMLElement).style.cssText}`));
    const before = await poses();
    expect(new Set(before).size).toBeGreaterThan(20);
    await page.reload();
    await expect(page.locator('.gallery__photo')).toHaveCount(30);
    expect(await poses()).toEqual(before);
  });

  test('reads each photo to VoiceOver and starts each year with a heading', async ({ page }) => {
    const first = (await labels(page))[0]!;
    expect(first).toMatch(/^Polaroid, (\w+ (\d+, )?)?2026(, [^,]+)?, colors: /);
    const years = await page.locator('.gallery h2').allTextContents();
    expect(years).toEqual(['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019']);
    await axe(page);
  });

  test('sorts by Newest, Oldest, and Recently added', async ({ page }) => {
    const newest = await labels(page);
    await page.getByRole('button', { name: 'Sort by Newest' }).click();
    await page.getByRole('menuitemradio', { name: 'Oldest' }).click();
    await expect(page.getByRole('button', { name: 'Sort by Oldest' })).toBeVisible();
    const oldest = await labels(page);
    expect(oldest[0]).toContain('2019');
    expect(oldest).not.toEqual(newest);

    await page.getByRole('button', { name: 'Sort by Oldest' }).click();
    await expect(page.getByRole('menuitemradio', { name: 'Oldest' })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('menuitemradio', { name: 'Recently added' }).click();
    const added = await labels(page);
    expect(added).not.toEqual(oldest);
    expect([...added].sort()).toEqual([...newest].sort());
  });

  test('keeps its place after coming back from Details', async ({ page }) => {
    const scroller = page.locator('.gallery__scroller');
    await scroller.evaluate((el) => el.scrollTo({ left: 600 }));
    await page.waitForTimeout(400);
    const before = await scroller.evaluate((el) => el.scrollLeft);
    expect(before).toBeGreaterThan(300);
    // Tap a photo that's fully on screen, so nothing scrolls to reach it.
    const center = await page.locator('.gallery__photo').evaluateAll((els) => {
      const r = els.map((e) => e.getBoundingClientRect()).find((b) => b.left >= 0 && b.right <= window.innerWidth)!;
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await page.mouse.click(center.x, center.y);
    await expect(page).toHaveURL(/\/p\//);
    await page.getByRole('button', { name: 'Gallery' }).click();
    await expect(page.locator('.gallery__photo')).toHaveCount(30);
    expect(await scroller.evaluate((el) => el.scrollLeft)).toBe(before);
  });
});

test.describe('large text', () => {
  test('at 200% text the gallery shows one string per screen, below the top bar, with nothing cut off', async ({ page }) => {
    await loadSamples(page);
    await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
    await page.waitForTimeout(300);
    const layout = await page.evaluate(() => {
      const bar = document.querySelector('.home__bar')!.getBoundingClientRect();
      const photo = document.querySelector('.gallery__photo')!.getBoundingClientRect();
      const title = document.querySelector('.home__title') as HTMLElement;
      return {
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        photoBelowBar: photo.top >= bar.bottom - 1,
        oneString: photo.width > window.innerWidth * 0.75,
        titleClipped: title.scrollWidth > title.clientWidth + 1,
      };
    });
    expect(layout).toEqual({ overflow: 0, photoBelowBar: true, oneString: true, titleClipped: false });
    await axe(page);
  });
});

test.describe('motion', () => {
  test('with Reduce Motion on, lights do not twinkle and photos do not sway', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await loadSamples(page);
    // Cross-fades are allowed; keyframe animations (twinkle, pulse) are not.
    const running = await page.evaluate(() =>
      document.getAnimations().filter((a) => a.playState === 'running' && 'animationName' in a).map((a) => (a as CSSAnimation).animationName),
    );
    expect(running).toEqual([]);
    await page.locator('.gallery__scroller').evaluate((el) => el.scrollBy({ left: 400 }));
    await page.waitForTimeout(50);
    expect(await page.locator('.gallery__scroller').evaluate((el) => el.style.getPropertyValue('--sway') || '0deg')).toBe('0deg');
  });

  test('with motion allowed, the lights twinkle', async ({ page }) => {
    await loadSamples(page);
    const lights = await page.evaluate(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName === 'hs-twinkle').length);
    expect(lights).toBeGreaterThan(0);
  });
});

test.describe('details', () => {
  test.beforeEach(async ({ page }) => loadSamples(page));

  test('opens a photo and swipes through the current order', async ({ page }) => {
    const order = await page.locator('.gallery__photo').evaluateAll((els) => els.map((e) => e.getAttribute('data-id')));
    await page.locator('.gallery__photo').first().click();
    await expect(page).toHaveURL(new RegExp(`/p/${order[0]}$`));
    await expect(page.getByText('1 of 30')).toBeVisible();

    // A swipe left shows the next photo.
    await swipe(page, '.details__photo', 0.8, 0.2);
    await expect(page).toHaveURL(new RegExp(`/p/${order[1]}$`));
    await expect(page.getByText('2 of 30')).toBeVisible();

    // Arrow keys move too.
    await page.keyboard.press('ArrowRight');
    await expect(page).toHaveURL(new RegExp(`/p/${order[2]}$`));
    await page.keyboard.press('ArrowLeft');
    await expect(page).toHaveURL(new RegExp(`/p/${order[1]}$`));
    await axe(page);
  });

  test('shows the date only as entered, never inventing a day', async ({ page }) => {
    const yearOnly = page.locator('.gallery__photo[aria-label^="Polaroid, 20"]').first();
    await yearOnly.click();
    await expect(page.locator('.details__date')).toHaveText(/^\d{4}$/);
  });

  test('delete confirms, offers Undo, and Undo puts it back', async ({ page }) => {
    const id = await page.locator('.gallery__photo').nth(4).getAttribute('data-id');
    await page.locator('.gallery__photo').nth(4).click();
    await page.getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('dialog', { name: "Delete this Polaroid? This can't be undone." })).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();

    await page.getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Polaroid deleted' })).toBeVisible();
    await expect(page.locator('.gallery__photo')).toHaveCount(29);

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.locator('.gallery__photo')).toHaveCount(30);
    await expect(page.locator(`.gallery__photo[data-id="${id}"]`)).toHaveCount(1);
  });

  test('a delete becomes final after 5 seconds', async ({ page }) => {
    await page.locator('.gallery__photo').first().click();
    await page.getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    const toast = page.getByRole('status').filter({ hasText: 'Polaroid deleted' });
    await expect(toast).toBeVisible();
    await expect(toast).toBeHidden({ timeout: 7000 });
    await page.reload();
    await expect(page.locator('.gallery__photo')).toHaveCount(29);
  });
});
