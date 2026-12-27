import { test, expect } from '@playwright/test';


const baseURL = process.env.SWAPSTAY_BASE_URL || 'https://rent-share-preview2.pages.dev';

async function allowLocalSupabaseCors(page) {
  const origin = new URL(baseURL).origin;
  await page.route('https://zefkspyjhpdcsqtyobck.supabase.co/**', async route => {
    const request = route.request();
    if (request.url().includes('/functions/v1/luma-analytics')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    }
    if (request.method() === 'OPTIONS') {
      return route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': origin,
          'access-control-allow-credentials': 'true',
          'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
          'access-control-allow-headers': request.headers()['access-control-request-headers'] || '*',
          'access-control-max-age': '600',
        },
      });
    }
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: {
        ...response.headers(),
        'access-control-allow-origin': origin,
        'access-control-allow-credentials': 'true',
      },
    });
  });
  await page.route('https://tp-em.com/**', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: 'window.__tp_smoke_loaded = true;',
  }));
}

test.beforeEach(async ({ page }) => {
  await allowLocalSupabaseCors(page);
});

for (const viewport of [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'mobile', width: 390, height: 844 },
]) {
  test(`public shell renders without a blank screen on ${viewport.name}`, async ({ browser }) => {
    const page = await browser.newPage({ viewport });
    await allowLocalSupabaseCors(page);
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
  const categoryButton = page.locator('button[data-club-category="praia-e-sol"]');
  await expect(categoryButton).toBeVisible();
  await expect(categoryButton).toBeEnabled();
  const cards = page.locator('.swap-club-card');
  const visibleCards = page.locator('.swap-club-card:not([hidden])');
  const initialCount = await cards.count();
  expect(initialCount).toBeGreaterThan(0);
  await expect(page.locator('.clubs-how-it-works')).toBeVisible();
  const groupIcons = page.locator('.clubs-directory-icon');
  expect(await groupIcons.count()).toBe(initialCount);
  for (let index = 0; index < initialCount; index++) {
    expect((await groupIcons.nth(index).innerText()).trim().length, 'every Club card must have a visible category icon').toBeGreaterThan(0);
  }
  await search.fill('praia');
  await expect.poll(() => visibleCards.count()).toBeGreaterThan(0);
  expect(await visibleCards.count()).toBeLessThan(initialCount);
  await page.locator('#clubCategoryClear').click();
  await expect.poll(() => visibleCards.count()).toBe(initialCount);
  await categoryButton.click();
  await expect.poll(() => visibleCards.count()).toBeGreaterThan(0);
  expect(await visibleCards.count()).toBeLessThan(initialCount);
  await page.locator('#clubCategoryClear').click();
  await expect.poll(() => visibleCards.count()).toBe(initialCount);
});

test('Club opens an interactive internal room without leaving the community page', async ({ page }) => {
  page.on('pageerror', error => console.log('CLUB_ROOM_PAGE_ERROR', error.message));
  page.on('console', message => { if (message.type() === 'error') console.log('CLUB_ROOM_CONSOLE_ERROR', message.text()); });
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.locator('[data-page="clubs"]').first().click();
  await expect(page.locator('#clubCategorySearch')).toBeVisible({ timeout: 20000 });
  const firstCard = page.locator('.swap-club-card').first();
  console.log('CLUB_ROOM_BEFORE_CLICK', JSON.stringify(await page.evaluate(() => ({ online: navigator.onLine, button: document.querySelector('[data-club-discuss]')?.getAttribute('data-club-discuss'), body: document.body.innerText.slice(0,300) }))));
  await firstCard.locator('[data-club-discuss]').click();
  await page.waitForTimeout(1500);
  console.log('CLUB_ROOM_AFTER_CLICK', JSON.stringify(await page.evaluate(() => ({ dialog: !!document.querySelector('#ssClubRoom'), body: document.body.innerText.slice(-500) }))));
  const room = page.locator('#ssClubRoom .ss-club-room[role="dialog"]');
  await expect(room).toBeVisible({ timeout: 20000 });
  await expect(room.locator('.ss-club-room-header h2')).toBeVisible();
  await room.locator('[data-room-tab="members"]').click();
  await expect(room.locator('[data-room-panel="members"]')).toBeVisible();
  await room.locator('[data-room-tab="challenges"]').click();
  await expect(room.locator('[data-room-panel="challenges"]')).toBeVisible();
  await room.locator('[data-room-tab="highlights"]').click();
  await expect(room.locator('[data-room-panel="highlights"]')).toBeVisible();
  await room.locator('[data-room-tab="offers"]').click();
  await expect(room.locator('[data-room-panel="offers"]')).toBeVisible();
  await room.locator('[data-room-close]').click();
  await expect(room).toHaveCount(0);
  await expect(page.locator('#clubCategorySearch')).toBeVisible();
});

test('Brazil vacation club directory and five-region resort highlights are visible', async ({ page }) => {
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await expect(page.locator('.home-destinations .home-destination')).toHaveCount(5, { timeout: 20000 });
  await page.locator('[data-page="clubs"]').first().click();
  await expect(page.locator('.clubs-directory-hero h1')).toBeVisible({ timeout: 10000 });
  console.log('CLUBS_DIRECTORY_DEBUG', await page.locator('main').innerText().then(value => value.slice(0, 1600)));
  await page.screenshot({ path: 'artifacts/swapstay-clubs-directory.png', fullPage: true });
  await expect(page.locator('#clubsNetworkDirectory h2')).toBeVisible({ timeout: 20000 });
  await expect.poll(() => page.locator('.ss-vacation-club-card').count()).toBeGreaterThanOrEqual(10);
  expect(await page.locator('.ss-vacation-club-resorts').count()).toBeGreaterThan(0);
  await expect(page.locator('.ss-exchange-links a')).toHaveCount(2);
  await expect.poll(() => page.locator('.ss-affiliated-resort').count()).toBeGreaterThan(0);
  await page.locator('#ssAffiliatedResortSearch').fill('DJ60');
  await expect(page.locator('.ss-affiliated-resort:visible')).toHaveCount(1);
  await expect(page.locator('.ss-affiliated-resort:visible')).toContainText('Wellness Beach Park Resort');
  await page.locator('#ssAffiliatedResortSearch').fill('');
  await page.locator('[data-affiliation-filter="Interval International"]').click();
  expect(await page.locator('.ss-affiliated-resort:visible').count()).toBeGreaterThan(0);
  await expect(page.locator('.ss-affiliated-resort:visible').first()).toHaveAttribute('data-affiliation-network', 'Interval International');
});

test('iPhone Safari receives the Add to Home Screen installation guide', async ({ browser }) => {
  const page = await browser.newPage({
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    viewport: { width: 390, height: 844 },
  });
  await allowLocalSupabaseCors(page);
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest');
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute('content', 'yes');
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/apple-touch-icon.png');
  await expect(page.locator('#swapstay-install-invite')).toBeVisible({ timeout: 15000 });
  await page.locator('#swapstay-install-invite [data-install-action]').click();
  await expect(page.locator('#swapstay-install-invite')).toContainText('Adicionar à Tela de Início');
  await page.close();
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
