import { test, expect } from '@playwright/test';

const baseURL = process.env.SWAPSTAY_BASE_URL || 'https://rent-share-preview2.pages.dev';

for (const viewport of [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'mobile', width: 390, height: 844 },
]) {
  test(`public shell renders without a blank screen on ${viewport.name}`, async ({ browser }) => {
    const page = await browser.newPage({ viewport });
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    const response = await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    expect(response, 'site must return a document').not.toBeNull();
    expect(response.status(), 'site HTTP response must be successful').toBeLessThan(400);

    await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(2500);

    const snapshot = await page.evaluate(() => ({
      title: document.title,
      bodyText: (document.body?.innerText || '').trim(),
      bodyHTMLLength: document.body?.innerHTML?.length || 0,
      viewportWidth: window.innerWidth,
      documentHeight: document.documentElement.scrollHeight,
    }));

    expect(snapshot.title.toLowerCase()).toContain('swapstay');
    expect(snapshot.bodyText.length, 'visible page text must not be empty').toBeGreaterThan(40);
    expect(snapshot.bodyHTMLLength, 'document must contain rendered UI').toBeGreaterThan(500);
    expect(snapshot.documentHeight, 'page must have a rendered layout').toBeGreaterThan(200);
    expect(pageErrors, 'uncaught JavaScript errors indicate a broken application shell').toEqual([]);

    await page.screenshot({ path: `artifacts/swapstay-${viewport.name}.png`, fullPage: true });
    await page.close();
  });
}
