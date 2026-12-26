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

test('travel services page exposes the current Brazil hotel search and validates dates', async ({ page }) => {
  await page.route('https://tp-em.com/**', route => route.fulfill({ status: 200, contentType: 'application/javascript', body: 'window.__tp_smoke_loaded = true;' }));
  const response = await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  expect(response?.status()).toBeLessThan(400);
  await expect.poll(() => page.evaluate(() => window.__tp_smoke_loaded)).toBe(true);
  expect(await page.locator('head script[nowprocket][data-cmp-ab="2"]').count()).toBe(1);
  await page.locator('[data-page="stays"]').first().click();
  await expect(page.getByRole('heading', { name: /Planeje cada etapa da sua viagem/i })).toBeVisible();
  const hotelForm = page.locator('#ss-br-hotel-search');
  await expect(hotelForm).toBeVisible();
  await expect(hotelForm.locator('[name="destination"]')).toBeVisible();
  await expect(hotelForm.locator('small')).toContainText(/SwapStay ainda não exibe inventário nem tarifas próprias/i);
  await hotelForm.locator('[name="destination"]').fill('Gramado');
  await hotelForm.locator('[name="checkin"]').fill('2027-01-10');
  await hotelForm.locator('[name="checkout"]').fill('2027-01-09');
  await hotelForm.locator('button[type="submit"]').click();
  await expect(page.locator('body')).toContainText(/check-out precisa ser depois/i);
});

test('Club travel preference categories are searchable and filterable for guests', async ({ page }) => {
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.locator('[data-page="clubs"]').first().click();
  const search = page.locator('#clubCategorySearch');
  await expect(search).toBeVisible({ timeout: 20000 });
  await expect(page.locator('button[data-club-category="praia-e-sol"]')).toBeVisible();
  const cards = page.locator('.swap-club-card');
  const initialCount = await cards.count();
  expect(initialCount).toBeGreaterThan(0);
  console.log('CLUB_FILTER_DEBUG', JSON.stringify(await cards.evaluateAll(nodes => nodes.map(node => ({name: node.querySelector('h3')?.textContent, search: node.dataset.clubSearch, categories: node.dataset.clubCategories, families: node.dataset.clubFamilies, hidden: node.hidden})))));
  console.log('CATEGORY_CHIP_DEBUG', JSON.stringify(await page.locator('button[data-club-category]').evaluateAll(nodes => nodes.map(node => ({slug: node.dataset.clubCategory, disabled: node.disabled, count: node.textContent})).filter(x => !x.disabled))));
  await search.fill('alma');
  await expect.poll(() => page.locator('.swap-club-card:not([hidden])').count()).toBeGreaterThan(0);
  await search.fill('praia');
  await expect.poll(() => page.locator('.swap-club-card:not([hidden])').count()).toBeGreaterThan(0);
  expect(await page.locator('.swap-club-card:not([hidden])').count()).toBeLessThan(initialCount);
  await page.locator('#clubCategoryClear').click();
  await expect.poll(() => page.locator('.swap-club-card:not([hidden])').count()).toBe(initialCount);
});

test('Luma shows a retry action when the visitor AI endpoint is temporarily unavailable', async ({ page }) => {
  await page.route('**/functions/v1/swapstay-luma-visitor', route => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ error: 'A proteção da conversa está temporariamente indisponível.' }),
  }));
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const launcher = page.locator('#swapAiLauncher');
  await expect(launcher).toBeVisible({ timeout: 15000 });
  await launcher.click();
  await page.locator('#swapAiInput').fill('Oi, Luma');
  await page.locator('#swapAiComposer button[type="submit"]').click();
  await expect(page.getByRole('button', { name: 'Tentar novamente' })).toBeVisible({ timeout: 15000 });
});
