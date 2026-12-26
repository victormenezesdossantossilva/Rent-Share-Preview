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

test('hotel discovery is public, responsive and does not load affiliate code before consent', async ({ page }) => {
  await page.route('https://tp-em.com/**', route => route.fulfill({ status: 200, contentType: 'application/javascript', body: 'window.__tp_smoke_loaded = true;' }));
  const response = await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  expect(response?.status()).toBeLessThan(400);
  await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
  await page.locator('[data-page="stays"]').first().click();
  await expect(page.getByRole('heading', { name: /O mundo está esperando por você/i })).toBeVisible();
  await expect(page.locator('#staysSearchForm')).toBeVisible();
  await expect(page.locator('#staysDestination')).toBeVisible();
  await expect(page.locator('#enableTravelpayouts')).toBeVisible();
  expect(await page.locator('script[src*="tp-em.com"]').count()).toBe(0);

  await page.locator('#staysAffiliateConsent').check();
  await page.locator('#enableTravelpayouts').click();
  await expect.poll(() => page.evaluate(() => window.__tp_smoke_loaded)).toBe(true);

  await page.locator('#staysDestination').fill('Gramado');
  await page.locator('#staysCheckin').fill('2027-01-10');
  await page.locator('#staysCheckout').fill('2027-01-09');
  await page.locator('#staysSearchForm button[type="submit"]').click();
  await expect(page.locator('#staysFormFeedback')).toContainText(/check-out precisa ser depois/i);
});
