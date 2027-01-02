import { test, expect } from '@playwright/test';


const baseURL = process.env.SWAPSTAY_BASE_URL || 'https://swapstay.com.br';

const offlineQA = process.env.SWAPSTAY_OFFLINE_QA === '1' || (process.env.SWAPSTAY_OFFLINE_QA === undefined && ['127.0.0.1','localhost','[::1]'].includes(new URL(baseURL).hostname));
if (offlineQA && !['127.0.0.1','localhost','[::1]'].includes(new URL(baseURL).hostname)) {
  throw new Error('Offline QA requires a loopback SWAPSTAY_BASE_URL');
}
if (offlineQA) test.use({ serviceWorkers: 'block' });

async function allowLocalSupabaseCors(page) {
  if (offlineQA) {
    // Later, more specific routes fulfill the simulated services first.
    await page.route('**/*', route => new URL(route.request().url()).origin === new URL(baseURL).origin
      ? route.continue() : route.abort('blockedbyclient'));
    await page.routeWebSocket('**/*', socket => socket.close());
  }
  const origin = new URL(baseURL).origin;
  const clubIds = [
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111112',
    '11111111-1111-4111-8111-111111111113',
    '11111111-1111-4111-8111-111111111114',
    '11111111-1111-4111-8111-111111111115',
    '11111111-1111-4111-8111-111111111116',
  ];
  const categorySlugs = [
    'praia-e-sol','frio-e-montanha','gastronomia','viajar-em-familia','viajar-bem-gastando-menos',
    'multipropriedade','viajando-sozinho-solo','turma-de-amigos','terceira-idade-ativa','viagem-com-pets',
    'luxo-e-all-inclusive','trabalho-remoto-nomades','esportes-e-bem-estar','destinos-culturais',
    'aventura-e-ecoturismo','viagens-romanticas','cruzeiros','praias-urbanas','viagens-internacionais','viagens-sustentaveis',
  ];
  const categoryIds = categorySlugs.map((_,i)=>'22222222-2222-4222-8222-'+String(i+1).padStart(12,'0'));
  const resorts = [
    {id:'44444444-4444-4444-8444-444444444441',name:'Salinas Park Resort',city:'Salinópolis',state:'PA',country:'BR',is_catalog:true,cover_url:'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=85'},
    {id:'44444444-4444-4444-8444-444444444442',name:'Acqua Beach Park Resort',city:'Aquiraz',state:'CE',country:'BR',is_catalog:true,cover_url:'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=85'},
    {id:'44444444-4444-4444-8444-444444444443',name:'Encontro das Águas Thermas Resort',city:'Caldas Novas',state:'GO',country:'BR',is_catalog:true,cover_url:'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=85'},
    {id:'44444444-4444-4444-8444-444444444444',name:'Aldeia das Águas Park Resort',city:'Barra do Piraí',state:'RJ',country:'BR',is_catalog:true,cover_url:'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=85'},
    {id:'44444444-4444-4444-8444-444444444445',name:'Costão do Santinho Resort',city:'Florianópolis',state:'SC',country:'BR',is_catalog:true,cover_url:'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=85'},
    {id:'44444444-4444-4444-8444-444444444446',name:'Wellness Beach Park Resort',city:'Aquiraz',state:'CE',country:'BR',is_catalog:true,cover_url:'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=85'},
  ];
  const vacationClubIds = Array.from({length:10},(_,i)=>'33333333-3333-4333-8333-'+String(i+1).padStart(12,'0'));
  const vacationNames = [
    'Aviva Vacation Club','Beach Park Vacation Club','Brasil Tropical Vacation Club','Costão Vacation Club',
    'GAV Vacation Club','Jurema Vacation Club','Mabu Vacation Club','Manhattan Vacation Club','Mydest Club','Residence Club',
  ];
  const vacationClubs = vacationNames.map((name,i)=>({
    id:vacationClubIds[i],name,operator:name.split(' ')[0],program_type:'Clube de férias por pontos',
    exchange_network:i===4?null:'RCI',official_url:'https://example.com/',description:'Programa de férias compartilhadas.',
    home_resort_id:resorts[i%resorts.length].id,city:resorts[i%resorts.length].city,state:resorts[i%resorts.length].state,status:'active',
  }));
  const clubs = [
    {id:clubIds[0],slug:'alma-praiana',name:'Alma Praiana',description:'Praias, sol e viagens à beira-mar.',emoji:'🏖️',accent:'#237f8a',sort_order:1,is_active:true},
    {id:clubIds[1],slug:'frio-montanha',name:'Frio & Montanha',description:'Serra, natureza e aventura.',emoji:'🏔️',accent:'#477b8e',sort_order:2,is_active:true},
    {id:clubIds[2],slug:'sabores-do-mundo',name:'Sabores do Mundo',description:'Gastronomia e cultura.',emoji:'🍽️',accent:'#b77946',sort_order:3,is_active:true},
    {id:clubIds[3],slug:'viajar-em-familia',name:'Viajar em Família',description:'Viagens para todas as gerações.',emoji:'👨‍👩‍👧',accent:'#527f65',sort_order:4,is_active:true},
    {id:clubIds[4],slug:'viajar-bem-gastando-menos',name:'Viajar Bem Gastando Menos',description:'Dicas de economia e planejamento.',emoji:'🧭',accent:'#6380a2',sort_order:5,is_active:true},
    {id:clubIds[5],slug:'universo-multipropriedade',name:'Universo da Multipropriedade',description:'Trocas, semanas e férias compartilhadas.',emoji:'🏨',accent:'#8066a4',sort_order:6,is_active:true},
  ];
  const categories = categorySlugs.map((slug,i)=>({
    id:categoryIds[i],slug,name:slug.replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase()),
    family:'travel',icon:['🏖️','🏔️','🍽️','👨‍👩‍👧','💸','🏨','🧳','👥','🌿','🐾','✨','💻','⚽','🏛️','🌲','❤️','🚢','🌊','🌍','♻️'][i],
    sort_order:i+1,is_active:true,
  }));
  const categoryMap = categoryIds.map((category_id,i)=>({
    category_id,club_id:clubIds[i===0?0:i===1?1:i===2?2:i===3?3:i===4?4:i===5?5:i%6],is_primary:i<6,
  }));
  const affiliations = [
    {resort_id:resorts[1].id,network:'RCI',resort_code:'C792',source_url:'https://www.rci.com/resort-directory/resort-directory/list-view'},
    {resort_id:resorts[5].id,network:'RCI',resort_code:'DJ60',source_url:'https://www.rci.com/resort-directory/resort-directory/list-view'},
    {resort_id:resorts[4].id,network:'Interval International',resort_code:'PHR',source_url:'https://www.intervalworld.com/web/cs?a=1502&areaCode=917'},
  ];
  const fixtures = {
    swapstay_clubs:clubs,
    swapstay_club_categories:categories,
    swapstay_club_category_map:categoryMap,
    swapstay_club_members:[],
    resorts,
    vacation_clubs:vacationClubs,
    resort_exchange_affiliations:affiliations,
    vacation_club_resorts:[
      {vacation_club_id:vacationClubIds[1],resort_id:resorts[5].id},
      {vacation_club_id:vacationClubIds[1],resort_id:resorts[1].id},
      {vacation_club_id:vacationClubIds[3],resort_id:resorts[4].id},
    ],
    posts:[],post_likes:[],comments:[],stories:[],profiles:[],notifications:[],post_media:[],
    follows:[],user_preferences:[],user_events:[],saved_posts:[],club_helpful_marks:[],
    swapstay_daily_challenge_completions:[],
  };
  const stats=clubs.map(c=>({club_id:c.id,member_count:0}));
  const headers={
    'access-control-allow-origin':origin,
    'access-control-allow-credentials':'true',
    'access-control-allow-methods':'GET,POST,PUT,PATCH,DELETE,OPTIONS,HEAD',
    'access-control-allow-headers':'*',
    'access-control-expose-headers':'content-range',
    'content-type':'application/json',
  };
  await page.route('https://zefkspyjhpdcsqtyobck.supabase.co/**', async route => {
    const request=route.request(),url=new URL(request.url()),method=request.method();
    if(method==='OPTIONS')return route.fulfill({status:204,headers:{...headers,'access-control-allow-headers':request.headers()['access-control-request-headers']||'*'}});
    if(url.pathname.includes('/functions/v1/luma-analytics'))return route.fulfill({status:200,headers,body:'{}'});
    if(url.pathname.includes('/functions/v1/swapstay-luma-visitor'))return route.fulfill({status:503,headers,body:JSON.stringify({error:'A proteção da conversa está temporariamente indisponível.'})});
    if(url.pathname.includes('/functions/v1/'))return route.fulfill({status:200,headers,body:'{}'});
    if(url.pathname.includes('/auth/v1/'))return route.fulfill({status:200,headers,body:JSON.stringify({user:null})});
    if(url.pathname.includes('/rest/v1/rpc/')){
      const rpc=url.pathname.split('/').pop();
      const body=rpc==='get_swapstay_club_stats'?stats:[];
      return route.fulfill({status:200,headers,'content-range':'0-0/'+body.length,body:JSON.stringify(body)});
    }
    if(url.pathname.includes('/rest/v1/')){
      const table=url.pathname.split('/').pop(),body=fixtures[table]||[];
      return route.fulfill({status:200,headers,'content-range':'0-'+Math.max(0,body.length-1)+'/'+body.length,body:method==='HEAD'?'':JSON.stringify(body)});
    }
    return route.fulfill({status:200,headers,body:'{}'});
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

async function enterPublicApp(page) {
  await page.waitForFunction(() => !document.querySelector('#app')?.classList.contains('hidden'), null, { timeout: 5000 });
}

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
  await enterPublicApp(page);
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
  await enterPublicApp(page);
  expect(response?.status()).toBeLessThan(400);
  expect(await page.locator('head script[nowprocket][data-cmp-ab="2"]').count()).toBe(1);
  await page.locator('[data-page="stays"]').first().click();
  await expect.poll(() => page.evaluate(() => window.__tp_smoke_loaded)).toBe(true);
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
  await enterPublicApp(page);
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

test('guests can search public traveler profiles and community groups', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  await page.locator('[data-page="clubs"]').first().click();
  await expect(page.locator('[data-social-search]')).toBeVisible({ timeout: 20000 });
  await page.locator('[data-social-search]').click();
  await expect(page.locator('#socialSearchInput')).toBeVisible();
  await expect(page.locator('#ssCustomGroupResults')).toBeVisible();
  await page.locator('#socialSearchInput').fill('praia');
  await page.locator('#socialSearchForm').locator('button[type="submit"]').click();
  await expect(page.locator('#ssCustomGroupResults')).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('Club opens an interactive internal room without leaving the community page', async ({ page }) => {
  page.on('pageerror', error => console.log('CLUB_ROOM_PAGE_ERROR', error.message));
  page.on('console', message => { if (message.type() === 'error') console.log('CLUB_ROOM_CONSOLE_ERROR', message.text()); });
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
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
  await enterPublicApp(page);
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
  await enterPublicApp(page);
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
  await enterPublicApp(page);
  const launcher = page.locator('#swapAiLauncher');
  await expect(launcher).toBeVisible({ timeout: 15000 });
  await launcher.click();
  await page.locator('#swapAiInput').fill('Oi, Luma');
  await page.locator('#swapAiComposer button[type="submit"]').click();
  await expect(page.getByRole('button', { name: 'Tentar novamente' })).toBeVisible({ timeout: 15000 });
});


test('help center opens for guests and the manual search filters practical guidance', async ({ page }) => {
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  await page.locator('[data-page="help"]').first().click();
  await expect(page.getByRole('heading', { name: /Viajar fica mais simples/i })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Como usar o SwapStay/i })).toBeVisible();
  const search = page.locator('#helpSearch');
  await expect(search).toBeVisible();
  await search.fill('troca');
  await expect(page.locator('[data-help-topic]:visible').filter({ hasText: /Solicitar uma troca/i })).toHaveCount(1);
});

test('brand intro no longer blocks entry into the app', async ({ page }) => {
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await expect(page.locator('#brandIntro')).toBeHidden({ timeout: 5000 });
  await expect(page.locator('#main')).toBeVisible();
  await expect(page.locator('[data-page="help"]').first()).toBeEnabled();
});


test('primary navigation renders crisp vector icons', async ({ page }) => {
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  const icons = page.locator('.navbtn .nav-icon');
  await expect(icons.first()).toBeVisible();
  expect(await icons.count()).toBeGreaterThan(5);
});


test('Supabase SDK failures show a retry screen instead of a blank app', async ({ page }) => {
  await page.route('**/assets/vendor/supabase-2.121.0.js', route => route.abort());
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm', route => route.abort());
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0', route => route.abort());
  await page.route('https://unpkg.com/@supabase/supabase-js@2.121.0', route => route.abort());
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await expect(page.locator('#main')).toContainText(/Não foi possível iniciar o SwapStay/i, { timeout: 12000 });
  await expect(page.locator('#main button')).toBeVisible();
});



 
test('header inbox and notification actions use modern vector icons', async ({ page }) => {
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  await expect(page.locator('header button[data-page="chat"] svg.header-action-icon')).toBeVisible();
  await expect(page.locator('header button[data-page="notifications"] svg.header-action-icon')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#bottom [data-mobile-more] svg.nav-icon')).toBeVisible();
});


test('capture mobile homepage CSS rule usage for safe stylesheet splitting', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await allowLocalSupabaseCors(page);
  const cdp = await context.newCDPSession(page);
  const styleSheets = new Map();
  cdp.on('CSS.styleSheetAdded', event => styleSheets.set(event.header.styleSheetId, event.header));
  await cdp.send('Page.enable');
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  await cdp.send('CSS.startRuleUsageTracking');
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1800);
  const { ruleUsage } = await cdp.send('CSS.stopRuleUsageTracking');
  const headers = [...styleSheets.values()];
  const unused = [];
  for (const header of headers) {
    const sheet = await cdp.send('CSS.getStyleSheetText', { styleSheetId: header.styleSheetId }).catch(() => null);
    if (!sheet?.text) continue;
    const rules = ruleUsage.filter(rule => rule.styleSheetId === header.styleSheetId && !rule.used);
    for (const rule of rules) {
      const snippet = sheet.text.slice(rule.startOffset, rule.endOffset).trim();
      if (snippet) unused.push({ sourceURL: header.sourceURL || '', title: header.title || '', startOffset: rule.startOffset, endOffset: rule.endOffset, bytes: rule.endOffset - rule.startOffset, rule: snippet.slice(0, 1200) });
    }
  }
  const selectorAudit = await page.evaluate(() => {
    const splitSelectors = value => {
      const parts = []; let start = 0, round = 0, square = 0, quote = '', escaped = false;
      for (let i = 0; i < value.length; i++) {
        const ch = value[i];
        if (escaped) { escaped = false; continue; }
        if (ch === '\\\\') { escaped = true; continue; }
        if (quote) { if (ch === quote) quote = ''; continue; }
        if (ch === '"' || ch === "'") { quote = ch; continue; }
        if (ch === '(') round++; else if (ch === ')') round = Math.max(0, round - 1);
        else if (ch === '[') square++; else if (ch === ']') square = Math.max(0, square - 1);
        else if (ch === ',' && round === 0 && square === 0) { parts.push(value.slice(start, i).trim()); start = i + 1; }
      }
      parts.push(value.slice(start).trim());
      return parts.filter(Boolean);
    };
    const unused = []; let ruleCount = 0, selectorCount = 0, unknownCount = 0;
    const stripInteractive = selector => selector
      .replace(/::(?:before|after|placeholder|marker|selection)/g, '')
      .replace(/:(?:focus-visible|focus-within|focus|hover|active|visited|checked|disabled|enabled|target)(?![a-z0-9_-])/gi, '');
    const walk = (rules, source, parents = []) => {
      for (const rule of rules) {
        if (rule.type === 1 && rule.selectorText) {
          ruleCount++;
          for (const selector of splitSelectors(rule.selectorText)) {
            selectorCount++;
            try {
              if (!document.querySelector(stripInteractive(selector))) {
                unused.push({ source, selector, declaration: rule.style?.cssText || '', context: parents });
              }
            } catch (error) { unknownCount++; }
          }
        } else if (rule.cssRules) {
          const label = rule.conditionText ? '@' + (rule.cssText.split('{')[0] || '').trim() : rule.cssText.split('{')[0].trim();
          walk(rule.cssRules, source, parents.concat(label));
        }
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      try { walk(sheet.cssRules, sheet.href || 'inline'); } catch (error) { unknownCount++; }
    }
    return { stylesheetCount: document.styleSheets.length, ruleCount, selectorCount, unknownCount, unusedSelectorCount: unused.length, unusedSelectors: unused };
  });
  const fs = await import('node:fs/promises');
  await fs.mkdir('artifacts', { recursive: true });
  await fs.writeFile('artifacts/css-coverage-mobile.json', JSON.stringify({
    viewport: { width: 390, height: 844 },
    styleSheetCount: headers.length,
    ruleUsageCount: ruleUsage.length,
    unusedRuleCount: unused.length,
    unusedBytes: unused.reduce((sum, item) => sum + item.bytes, 0),
    unusedRules: unused.sort((a, b) => b.bytes - a.bytes),
    selectorAudit,
  }, null, 2));
  await context.close();
});


test('probe resized Tripadvisor image variants without changing production content', async ({ page }) => {
  test.skip(offlineQA, 'External image diagnostic');
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  const base = 'https://dynamic-media-cdn.tripadvisor.com/media/photo-o/23/38/8a/be/dom-pedro-laguna.jpg';
  const variants = [
    ['640x480', '?w=640&h=480&s=1'],
    ['640x500', '?w=640&h=500&s=1'],
    ['640x360', '?w=640&h=360&s=1'],
    ['600x333', '?w=600&h=333&s=1'],
    ['500x278', '?w=500&h=278&s=1'],
    ['480x267', '?w=480&h=267&s=1'],
  ];
  const sourcePath = 'dynamic-media-cdn.tripadvisor.com/media/photo-o/23/38/8a/be/dom-pedro-laguna.jpg';
  const proxyVariants = [
    ['weserv', 'https://images.weserv.nl/?url=' + encodeURIComponent(sourcePath) + '&w=480&h=320&fit=cover&output=webp&q=75'],
    ['wsrv', 'https://wsrv.nl/?url=' + encodeURIComponent(sourcePath) + '&w=480&h=320&output=webp&q=75'],
  ];
  const responses = [];
  page.on('response', response => {
    if (response.url().includes('dynamic-media-cdn.tripadvisor.com/media/photo-o/23/38/8a/be/') || /(?:images\.weserv\.nl|wsrv\.nl)/.test(response.url())) {
      responses.push({ url: response.url(), status: response.status(), contentLength: response.headers()['content-length'] || null, contentType: response.headers()['content-type'] || null });
    }
  });
  const results = await page.evaluate(async ({ base, variants }) => Promise.all(variants.map(([label, query]) => new Promise(resolve => {
    const image = new Image();
    const timer = setTimeout(() => resolve({ label, loaded: false, timeout: true }), 9000);
    image.onload = () => { clearTimeout(timer); resolve({ label, loaded: true, width: image.naturalWidth, height: image.naturalHeight }); };
    image.onerror = () => { clearTimeout(timer); resolve({ label, loaded: false, error: true }); };
    image.src = base + query;
  }))), { base, variants });
  const proxyResults = await page.evaluate(async ({ proxyVariants }) => Promise.all(proxyVariants.map(([label, url]) => new Promise(resolve => {
    const image = new Image();
    const timer = setTimeout(() => resolve({ label, loaded: false, timeout: true }), 12000);
    image.onload = () => { clearTimeout(timer); resolve({ label, loaded: true, width: image.naturalWidth, height: image.naturalHeight }); };
    image.onerror = () => { clearTimeout(timer); resolve({ label, loaded: false, error: true }); };
    image.src = url;
  }))), { proxyVariants });
  const fs = await import('node:fs/promises');
  await fs.mkdir('artifacts', { recursive: true });
  await fs.writeFile('artifacts/tripadvisor-image-variants.json', JSON.stringify({ results, proxyResults, responses }, null, 2));
  expect(results.length).toBe(variants.length);
  expect(proxyResults.length).toBe(proxyVariants.length);
});


test('loads translation dictionaries only when the visitor selects another language', async ({ page }) => {
  const dictionaryRequests = [];
  page.on('request', request => {
    if (request.url().endsWith('/translations.js')) dictionaryRequests.push(request.url());
  });
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  await expect(page.locator('.sub')).toContainText('Compartilhe a liberdade');
  expect(dictionaryRequests).toHaveLength(0);
  const dictionaryResponse = page.waitForResponse(response => response.url().endsWith('/translations.js') && response.status() === 200);
  await page.locator('[data-language="en"]').click();
  await dictionaryResponse;
  await expect(page.locator('.sub')).toContainText('Share the freedom');
  await page.locator('[data-language="pt"]').click();
  await expect(page.locator('.sub')).toContainText('Compartilhe a liberdade');
  expect(dictionaryRequests).toHaveLength(1);
});


test('loads Luma panel styles only when the assistant is opened', async ({ page }) => {
  const styleRequests = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.endsWith('/luma.20261227.css')) styleRequests.push(request.url());
  });
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  await expect(page.locator('#swapAiLauncher')).toBeVisible({ timeout: 20000 });
  expect(styleRequests).toHaveLength(0);
  const stylesheetResponse = page.waitForResponse(response => new URL(response.url()).pathname.endsWith('/luma.20261227.css') && response.status() === 200);
  await page.locator('#swapAiLauncher').click();
  await stylesheetResponse;
  await expect(page.locator('#swapAiPanel')).toBeVisible({ timeout: 20000 });
  expect(styleRequests).toHaveLength(1);
  expect(await page.locator('link[data-swapstay-luma-styles]').count()).toBe(1);
  await expect(page.locator('#swapAiLauncher')).toHaveAttribute('aria-expanded','true');
  await expect(page.locator('#swapAiMessages')).toHaveAttribute('role','log');
  await page.locator('#swapAiInput').focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('#swapAiLauncher')).toBeFocused();
  await expect(page.locator('#swapAiLauncher')).toHaveAttribute('aria-expanded','false');
});


test('loads secondary screen styles only after leaving the homepage', async ({ page }) => {
  const styleRequests = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.endsWith('/secondary.20261227-v5.css')) styleRequests.push(request.url());
  });
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  expect(styleRequests).toHaveLength(0);
  const stylesheetResponse = page.waitForResponse(response => new URL(response.url()).pathname.endsWith('/secondary.20261227-v5.css') && response.status() === 200);
  await page.locator('[data-page="clubs"]:visible').first().click();
  await stylesheetResponse;
  await expect(page.locator('.clubs-directory-page')).toBeVisible({ timeout: 20000 });
  expect(styleRequests).toHaveLength(1);
  expect(await page.locator('link[data-swapstay-secondary-styles]').count()).toBe(1);
});


test('loads authentication workflow only when the sign-in form is submitted', async ({ page }) => {
  const authRequests = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/auth-screens.20261227.js') authRequests.push(request.url());
  });
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  expect(authRequests).toHaveLength(0);
  await page.locator('[data-authopen]:visible').first().click();
  await expect(page.locator('#auth')).toBeVisible();
  expect(authRequests).toHaveLength(0);
  await page.route(/\/auth\/v1\/token\?grant_type=password/, route => route.fulfill({
    status: 400,
    contentType: 'application/json',
    body: JSON.stringify({ error: 'invalid_grant', error_description: 'Invalid login credentials' })
  }));
  await page.locator('#authemail').fill('smoke@example.com');
  await page.locator('#authpass').fill('WrongPassword123!');
  const authModuleResponse = page.waitForResponse(response => new URL(response.url()).pathname === '/auth-screens.20261227.js' && response.status() === 200);
  const authApiResponse = page.waitForResponse(response => response.url().includes('/auth/v1/token?grant_type=password'));
  await page.locator('#authsubmit').click();
  await authModuleResponse;
  await authApiResponse;
  await expect(page.locator('#authmsg')).not.toBeEmpty();
  expect(authRequests).toHaveLength(1);
});

test('optimized resort thumbnails retain a working original-image fallback', async ({ page }) => {
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  const optimized = await page.evaluate(() => {
    const original = 'https://www.buziosresort.com.br/public/images/galeria/buzios-beach-resort-piscina-noite88.webp';
    return {
      src: window.resortResponsiveImageUrl(original),
      attrs: window.resortResponsiveImageAttrs(original)
    };
  });
  expect(optimized.src).toContain('wsrv.nl');
  expect(optimized.src).toContain('output=webp');
  expect(optimized.attrs).toContain('srcset="');
  expect(optimized.attrs).toContain('220w');
  expect(optimized.attrs).toContain('360w');
  expect(optimized.attrs).toContain('data-fallback-src="https://www.buziosresort.com.br/');
  expect(optimized.attrs).toContain('onerror=');
  const tripAdvisor = await page.evaluate(() => {
    const url = 'https://dynamic-media-cdn.tripadvisor.com/media/photo-o/23/38/8a/be/dom-pedro-laguna.jpg?w=900&h=500&s=1';
    return { src: window.resortResponsiveImageUrl(url), attrs: window.resortResponsiveImageAttrs(url) };
  });
  expect(tripAdvisor.src).toContain('output=webp');
  expect(tripAdvisor.attrs).toContain('output=webp');
  expect(tripAdvisor.attrs).toContain('220w');
  expect(tripAdvisor.attrs).toContain('360w');
  if (offlineQA) return;
  try {
    const probe = await page.request.get('https://wsrv.nl/?url=dynamic-media-cdn.tripadvisor.com%2Fmedia%2Fphoto-o%2F23%2F38%2F8a%2Fbe%2Fdom-pedro-laguna.jpg&w=360&h=260&fit=cover&output=webp&q=45', { timeout: 15000 });
    const body = await probe.body();
    console.log('SWAPSTAY_WEBP_PROXY_PROBE', JSON.stringify({ status: probe.status(), contentType: probe.headers()['content-type'], bytes: body.length }));
  } catch (error) {
    console.log('SWAPSTAY_WEBP_PROXY_PROBE', JSON.stringify({ error: String(error).slice(0, 180) }));
  }
});

test('loads the world geocoder only when a destination field receives focus', async ({ page }) => {
  const requests = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/world-geocoder.20261227.js') requests.push(request.url());
  });
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  const city = page.locator('#homeSearchInput');
  await expect(city).toBeVisible({ timeout: 20000 });
  expect(requests).toHaveLength(0);
  const response = page.waitForResponse(item => new URL(item.url()).pathname === '/world-geocoder.20261227.js' && item.status() === 200);
  await city.focus();
  await response;
  await expect(city).toHaveAttribute('data-world-geocoder', '1');
  expect(requests).toHaveLength(1);
});

test('loads the emoji picker module only when an emoji-enabled input is opened', async ({ page }) => {
  const requests = [];
  page.on('request', request => {
    if (request.url().endsWith('/emoji-picker.20261227.js')) requests.push(request.url());
  });
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  expect(requests).toHaveLength(0);
  const response = page.waitForResponse(item => item.url().endsWith('/emoji-picker.20261227.js') && item.status() === 200);
  await page.evaluate(() => {
    const input = document.createElement('textarea');
    input.id = 'emoji-lazy-load-smoke';
    document.body.appendChild(input);
    window.attachEmojiPicker(input);
  });
  await response;
  await expect(page.locator('#emoji-lazy-load-smoke').locator('xpath=following-sibling::div[contains(@class,"emoji-tools")]')).toBeVisible();
  expect(requests).toHaveLength(1);
});

test('diagnostic: report unused initial homepage CSS selectors', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const client = await page.context().newCDPSession(page);
  await client.send('DOM.enable');
  await client.send('CSS.enable');
  const styleSheets = new Map();
  client.on('CSS.styleSheetAdded', event => styleSheets.set(event.header.styleSheetId, event.header));
  await client.send('CSS.startRuleUsageTracking');
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  await expect(page.locator('#main .home-hero')).toBeVisible({ timeout: 20000 });
  await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const { ruleUsage } = await client.send('CSS.stopRuleUsageTracking');
  let diagnostic = null;
  for (const [styleSheetId, header] of styleSheets) {
    try {
      const result = await client.send('CSS.getStyleSheetText', { styleSheetId });
      const css = result.text || '';
      if (!css.includes('--n:#081d3d')) continue;
      const unused = ruleUsage
        .filter(rule => rule.styleSheetId === styleSheetId && !rule.used)
        .map(rule => {
          const brace = css.indexOf('{', rule.startOffset);
          return brace >= 0 ? css.slice(rule.startOffset, brace).trim().replace(/\\s+/g, ' ') : '';
        })
        .filter(selector => selector && !selector.startsWith('@'));
      const unique = [...new Set(unused)].sort();
      diagnostic = { source: header.sourceURL || 'inline', total: unique.length, selectors: unique.slice(0, 300) };
      break;
    } catch (error) {
      console.warn('CSS coverage sheet read failed', String(error).slice(0, 160));
    }
  }
  console.log('SWAPSTAY_UNUSED_CSS_DIAGNOSTIC', JSON.stringify(diagnostic || { error: 'base inline stylesheet not found' }));
  await client.detach();
});


test('authenticated traveler can publish a photo and caption to the community feed', async ({ page }) => {
  const origin = new URL(baseURL).origin;
  const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const postId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  let savedPost = null;
  let savedMedia = [];
  const headers = {
    'access-control-allow-origin': origin,
    'access-control-allow-credentials': 'true',
    'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS,HEAD',
    'access-control-allow-headers': '*',
    'content-type': 'application/json',
  };

  await page.route('https://zefkspyjhpdcsqtyobck.supabase.co/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.pathname.includes('/storage/v1/object/post-media/') && method === 'POST') {
      return route.fulfill({ status: 200, headers, body: JSON.stringify({ Key: url.pathname }) });
    }
    if (url.pathname.endsWith('/rest/v1/posts') && method === 'POST') {
      const payload = request.postDataJSON();
      savedPost = {
        id: postId, ...payload, created_at: new Date().toISOString(),
        profiles: { full_name: 'Viajante de Teste', username: 'viajante_teste', avatar_url: null },
      };
      return route.fulfill({ status: 201, headers, body: JSON.stringify(savedPost) });
    }
    if (url.pathname.endsWith('/rest/v1/post_media') && method === 'POST') {
      savedMedia = request.postDataJSON().map((item, index) => ({
        id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', ...item, position: index,
      }));
      return route.fulfill({ status: 201, headers, body: JSON.stringify(savedMedia) });
    }
    if (url.pathname.endsWith('/rest/v1/posts') && method === 'GET') {
      return route.fulfill({ status: 200, headers, body: JSON.stringify(savedPost ? [savedPost] : []) });
    }
    if (url.pathname.endsWith('/rest/v1/post_media') && method === 'GET') {
      return route.fulfill({ status: 200, headers, body: JSON.stringify(savedMedia) });
    }
    return route.fallback();
  });

  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  await page.evaluate(({ userId }) => {
    window.user = { id: userId, email: 'smoke@example.com' };
    window.profile = { id: userId, full_name: 'Viajante de Teste', username: 'viajante_teste', avatar_url: null };
    window.sb.auth.getSession = async () => ({
      data: { session: { access_token: 'swapstay-smoke-token', user: { id: userId } } }, error: null,
    });
  }, { userId });

  await page.locator('[data-page="community"]:visible').first().click();
  await expect(page.locator('#quickpost')).toBeVisible({ timeout: 20000 });
  await page.locator('#quickpost').fill('Minha viagem publicada no SwapStay!');
  await page.locator('#quickpostfile').setInputFiles({
    name: 'viagem.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pWQAAAAASUVORK5CYII=', 'base64'),
  });
  await expect(page.locator('#postPreview img.post-preview-main-media')).toBeVisible();
  await page.locator('.composer-footer [data-publishquick]').click();
  await expect(page.locator('#toast')).toContainText('Publicação enviada com sucesso!', { timeout: 20000 });
  await expect(page.locator('#socialposts')).toContainText('Minha viagem publicada no SwapStay!', { timeout: 20000 });
  expect(savedPost?.author_id).toBe(userId);
  expect(savedMedia).toHaveLength(1);
  expect(savedMedia[0].post_id).toBe(postId);
});

test('authenticated traveler can create a post directly from their own profile', async ({ page }) => {
  const origin = new URL(baseURL).origin;
  const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const postId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  let savedPost = null;
  let savedMedia = [];
  const headers = {
    'access-control-allow-origin': origin,
    'access-control-allow-credentials': 'true',
    'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS,HEAD',
    'access-control-allow-headers': '*',
    'content-type': 'application/json',
  };

  await page.route('https://zefkspyjhpdcsqtyobck.supabase.co/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.pathname.includes('/storage/v1/object/post-media/') && method === 'POST') {
      return route.fulfill({ status: 200, headers, body: JSON.stringify({ Key: url.pathname }) });
    }
    if (url.pathname.endsWith('/rest/v1/posts') && method === 'POST') {
      const payload = request.postDataJSON();
      savedPost = {
        id: postId, ...payload, created_at: new Date().toISOString(),
        profiles: { full_name: 'Viajante de Teste', username: 'viajante_teste', avatar_url: null },
      };
      return route.fulfill({ status: 201, headers, body: JSON.stringify(savedPost) });
    }
    if (url.pathname.endsWith('/rest/v1/post_media') && method === 'POST') {
      savedMedia = request.postDataJSON().map((item, index) => ({
        id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', ...item, position: index,
      }));
      return route.fulfill({ status: 201, headers, body: JSON.stringify(savedMedia) });
    }
    if (url.pathname.endsWith('/rest/v1/posts') && method === 'GET') {
      return route.fulfill({ status: 200, headers, body: JSON.stringify(savedPost ? [savedPost] : []) });
    }
    if (url.pathname.endsWith('/rest/v1/post_media') && method === 'GET') {
      return route.fulfill({ status: 200, headers, body: JSON.stringify(savedMedia) });
    }
    if (['/rest/v1/profiles','/rest/v1/profile_directory'].includes(url.pathname) && method === 'GET') {
      return route.fulfill({ status: 200, headers, body: JSON.stringify([{
        id: userId, full_name: 'Viajante de Teste', username: 'viajante_teste',
        avatar_url: null, bio: 'Perfil de teste', city: 'Fortaleza', state: 'CE', country: 'BR',
      }]) });
    }
    return route.fallback();
  });

  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  await page.evaluate(({ userId }) => {
    window.user = { id: userId, email: 'smoke@example.com' };
    window.profile = { id: userId, full_name: 'Viajante de Teste', username: 'viajante_teste', avatar_url: null };
    window.sb.auth.getSession = async () => ({
      data: { session: { access_token: 'swapstay-smoke-token', user: { id: userId } } }, error: null,
    });
  }, { userId });

  await page.locator('[data-page="profile"]:visible').first().click();
  await expect(page.locator('.my-social-profile')).toBeVisible({ timeout: 20000 });
  await page.locator('.my-social-profile [data-newpost]').first().click();
  await expect(page.locator('#quickPostModalForm')).toBeVisible({ timeout: 10000 });
  await page.locator('#quickpost').fill('Publicação criada diretamente pelo meu perfil.');
  await page.locator('#quickpostfile').setInputFiles({
    name: 'perfil.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pWQAAAAASUVORK5CYII=', 'base64'),
  });
  await expect(page.locator('#postPreview img.post-preview-main-media')).toBeVisible();
  await page.locator('#quickPostModalForm button[type="submit"]').click();
  await expect(page.locator('#toast')).toContainText('Publicação enviada com sucesso!', { timeout: 20000 });
  await expect(page.locator('.my-profile-grid')).toContainText('↗ Ver publicação', { timeout: 20000 });
  expect(savedPost?.author_id).toBe(userId);
  expect(savedMedia).toHaveLength(1);
  expect(savedMedia[0].post_id).toBe(postId);
});

test('authenticated traveler can publish a story with media from the story composer', async ({ page }) => {
  const origin = new URL(baseURL).origin;
  const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const storyId = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
  let savedStories = [];
  let uploadedPaths = [];
  const headers = {
    'access-control-allow-origin': origin,
    'access-control-allow-credentials': 'true',
    'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS,HEAD',
    'access-control-allow-headers': '*',
    'content-type': 'application/json',
  };

  await page.route('https://zefkspyjhpdcsqtyobck.supabase.co/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.pathname.includes('/storage/v1/object/post-media/') && method === 'POST') {
      uploadedPaths.push(url.pathname);
      return route.fulfill({ status: 200, headers, body: JSON.stringify({ Key: url.pathname }) });
    }
    if (url.pathname.endsWith('/rest/v1/stories') && method === 'POST') {
      const payload = request.postDataJSON();
      savedStories = payload.map((item, index) => ({
        id: storyId, ...item, created_at: new Date().toISOString(),
      }));
      return route.fulfill({ status: 201, headers, body: JSON.stringify(savedStories) });
    }
    if (url.pathname.endsWith('/rest/v1/stories') && method === 'GET') {
      return route.fulfill({ status: 200, headers, body: JSON.stringify(savedStories) });
    }
    return route.fallback();
  });

  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  await page.evaluate(({ userId }) => {
    window.user = { id: userId, email: 'smoke@example.com' };
    window.profile = { id: userId, full_name: 'Viajante de Teste', username: 'viajante_teste', avatar_url: null };
    window.sb.auth.getSession = async () => ({
      data: { session: { access_token: 'swapstay-smoke-token', user: { id: userId } } }, error: null,
    });
  }, { userId });

  await page.evaluate(async () => { await go('community'); });
  await expect(page.locator('[data-newstory]')).toBeVisible({ timeout: 10000 });
  await page.locator('[data-newstory]').click();
  await expect(page.locator('#storyform')).toBeVisible({ timeout: 10000 });
  await page.locator('#storyform input[name="media"]').setInputFiles({
    name: 'story.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pWQAAAAASUVORK5CYII=', 'base64'),
  });
  await expect(page.locator('#storyMediaPreview img')).toBeVisible();
  await page.locator('#storyform button[type="submit"]').click();
  await expect(page.locator('#toast')).toContainText('Story publicado por 24 horas!', { timeout: 20000 });
  expect(uploadedPaths).toHaveLength(1);
  expect(savedStories).toHaveLength(1);
  expect(savedStories[0].author_id).toBe(userId);
  expect(savedStories[0].media_type).toBe('image');
  expect(savedStories[0].expires_at).toBeTruthy();
});

test('post composer preview uses the same media state exposed by the app', async ({ page }) => {
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  const preview = await page.evaluate(async () => {
    const api = await window.__swapstayEnsureSecondaryScreens();
    const file = new File(['swapstay-test-image'], 'post-preview.png', { type: 'image/png' });
    window.selectedPostFiles = [file];
    const host = document.createElement('div');
    host.id = 'postPreview';
    document.body.appendChild(host);
    api.renderPostPreview();
    return {
      sharedState: window.selectedPostFiles.length,
      previewImage: !!host.querySelector('img.post-preview-main-media'),
      previewCounter: host.querySelector('.post-preview-counter')?.textContent || '',
    };
  });
  expect(preview.sharedState).toBe(1);
  expect(preview.previewImage).toBe(true);
  expect(preview.previewCounter).toBe('1 / 1');
});

test('explore falls back to the destination catalog when no member offers match', async ({ page }) => {
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await enterPublicApp(page);
  await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1200);
  await page.evaluate(async () => {
    window.user = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', email: 'fallback-smoke@example.com' };
    window.profile = { id: window.user.id, full_name: 'Viajante de Teste', username: 'viajante_teste' };
    window.searchText = 'Aquiraz';
    window.filterType = 'Todos';
    const screens = await window.__swapstayEnsureSecondaryScreens();
    await screens.explore();
  });
  await expect(page.locator('.explore-catalog-fallback')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('.explore-catalog-fallback')).toContainText('Ainda não temos trocas diretas de usuários para Aquiraz.');
  await expect(page.locator('.explore-catalog-fallback')).toContainText('Acqua Beach Park Resort');
  await expect(page.locator('.explore-catalog-fallback')).toContainText('Wellness Beach Park Resort');
  await expect(page.locator('.explore-catalog-fallback .resort-card')).toHaveCount(2);
});

test('feed opens with accessible social navigation and combines search with following', async ({ page }) => {
  const origin = new URL(baseURL).origin;
  const author = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const other = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const rows = Array.from({length:15}, (_, i) => ({
    id: 'cccccccc-cccc-4ccc-8ccc-'+String(i+1).padStart(12,'0'),
    author_id:i===0?author:other, content:i===0?'Praia de São Miguel':'Montanha '+i,
    location:i===0?'São Miguel':'Minas Gerais', hashtags:[], created_at:new Date(Date.now()-i*1000).toISOString(),
    profiles:{full_name:i===0?'Ana':'Bruno',username:i===0?'ana':'bruno',avatar_url:null}
  }));
  const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS','content-type':'application/json'};
  await page.route('https://zefkspyjhpdcsqtyobck.supabase.co/rest/v1/posts?**', route=>{
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    return route.fulfill({status:200,headers,body:JSON.stringify(rows)});
  });
  await page.route('https://zefkspyjhpdcsqtyobck.supabase.co/rest/v1/follows?**', route=>{
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    return route.fulfill({status:200,headers,body:JSON.stringify([{following_id:author}])});
  });
  await page.goto(baseURL,{waitUntil:'domcontentloaded'});
  await enterPublicApp(page);
  await expect(page.locator('.navbtn[data-page="community"]')).toBeVisible();
  await page.evaluate(()=>{window.user={id:'dddddddd-dddd-4ddd-8ddd-dddddddddddd',email:'fixture@example.com'};window.profile={full_name:'Viajante de Teste'};});
  await page.locator('.navbtn[data-page="community"]').click();
  await expect(page.locator('.ss-social-feed #socialposts .post-card:visible')).toHaveCount(12);
  await page.locator('#feedShowMore').click();
  await expect(page.locator('#socialposts .post-card:visible')).toHaveCount(15);
  await page.locator('[data-feedfilter="following"]').click();
  await expect(page.locator('#socialposts .post-card:visible')).toHaveCount(1);
  await page.locator('#feedsearch').fill('Montanha');
  await expect(page.locator('#feedNoMatches')).toBeVisible();
  await page.locator('#feedsearch').fill('sao miguel');
  await expect(page.locator('#socialposts .post-card:visible')).toHaveCount(1);
  await page.locator('.ss-feed-create').click();
  await expect(page.locator('#quickpost')).toBeFocused();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#bottom [data-page="community"]')).toBeVisible();
  await expect(page.locator('#bottom [data-page="profile"]')).toBeVisible();
});

test('new traveler without CPF can follow back from Notifications', async ({page})=>{
  await page.goto(baseURL,{waitUntil:'domcontentloaded'});
  await enterPublicApp(page);
  await expect(page.locator('#homeSearchInput')).toBeVisible();
  await page.evaluate(async()=>{
    const me='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
    const actor='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    window.user={id:me};
    window.profile={id:me,full_name:'Viajante',cpf_registered:false,account_roles:['traveler']};
    window.writes=[];
    window.sb.from=table=>{
      const data=table==='notifications'?[{id:'test',type:'follow',actor_id:actor,user_id:me,created_at:new Date().toISOString()}]:
        ['profiles','profile_directory'].includes(table)?[{id:actor,username:'ana',full_name:'Ana'}]:[];
      const query={select:()=>query,eq:()=>query,order:()=>query,limit:()=>query,in:()=>query,
        insert:async row=>{if(table==='follows')window.writes.push(row);return {error:null}},
        then:done=>done({data,error:null})};
      return query;
    };
    window.sb.rpc=async()=>({data:null,error:null});
    await window.go('notifications');
  });
  const follow=page.locator('[data-follow-back]');
  await expect(follow).toHaveText('Seguir de volta');
  await follow.click();
  await expect(follow).toHaveText('Seguindo');
  expect(await page.evaluate(()=>window.writes)).toEqual([{
    follower_id:'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    following_id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  }]);
  await expect(page.locator('#cpfRegistrationForm')).toHaveCount(0);
});

test('CPF duplicate protection, group owner access and public Places results',async({page})=>{
  await page.goto(baseURL,{waitUntil:'domcontentloaded'});
  await enterPublicApp(page);
  await expect(page.locator('#homeSearchInput')).toBeVisible();
  await page.evaluate(async()=>{
    await window.__swapstayEnsureSecondaryScreens();window.user={id:'a'};window.profile={id:'a',username:'tester',full_name:'QA'};const users=[window.profile];
    const sb=window.sb;sb.auth.getSession=async()=>({data:{session:{user:window.user,access_token:'mock'}}});
    window.tables={profile_directory:users,profiles:users,swapstay_custom_groups:[],swapstay_custom_group_members:[],posts:[{id:'p',content:'Vista',location:'Praia do Futuro',visibility:'public'},{id:'q',location:'Praia do Futuro',visibility:'private'}],story_interactions:[]};
    window.saves=0;const tables=window.tables;
    sb.rpc=async(name,args)=>{
     if(name==='register_my_cpf_with_consent'){saves++;await new Promise(r=>setTimeout(r,250));return saves===1?{error:{message:'Failed to fetch'},status:0}:{data:true}}
     if(name==='create_swapstay_custom_group'){tables.swapstay_custom_groups.push({id:'g',name:args.p_name,creator_id:'a',visibility:'private'});tables.swapstay_custom_group_members.push({group_id:'g',user_id:'a',role:'owner',status:'active'});return {data:'g'}}
     if(name==='search_public_places')return {data:[{id:'p'},{id:'q'}]};
     return {data:[]};
    };
    sb.from=table=>{
     let rows=tables[table]||[],one=false;
     const chain=new Proxy({},{get(_,k){if(k==='then')return done=>done({data:one?rows[0]:rows,count:rows.length,error:null});return (key,v)=>{
     if(k==='eq')rows=rows.filter(r=>r[key]===v);if(k==='in')rows=rows.filter(r=>v.includes(r[key]));if(k==='insert')rows.push(key);
     if(k==='maybeSingle'||k==='single')one=true;return chain}}});return chain
    };

    await window.go('clubs');
  });
  await page.locator('[data-create-custom-group]').first().click();
  await page.locator('#ssGroupName').fill('Praia QA');
  await page.locator('#ssCreateGroupSubmit').click();
  await expect(page.locator('#ssGroupPostForm')).toBeVisible();
  await page.locator('[data-close]').first().click();
  await page.evaluate(()=>window.go('clubs'));
  await expect(page.locator('#ssMyGroups button')).toHaveCount(1);
  await page.locator('#ssMyGroups button').click();
  await expect(page.locator('#ssGroupPostForm')).toBeVisible();
  await page.locator('[data-close]').first().click();
  await page.evaluate(()=>window.go('socialsearch'));
  await page.locator('#socialSearchInput').fill('Praia');
  await page.locator('#ssPlaceTab').click();
  await expect(page.locator('#ssPlaces [data-profilepost="p"]')).toBeVisible();
  await expect(page.locator('#ssPlaces [data-profilepost="q"]')).toHaveCount(0);

  await page.evaluate(()=>window.go('settings'));
  await page.locator('#trustStart').click();
  await page.locator('#cpfNumber').fill('52998224725');
  await page.locator('[name=cpfConsent]').check();
  await page.locator('#cpfRegistrationForm').evaluate(form=>{for(let n=0;n<3;n++)form.requestSubmit()});
  await expect(page.locator('#cpfStatus')).toContainText('conexão');
  expect(await page.evaluate(()=>window.saves)).toBe(1);
  await page.locator('#cpfRegistrationForm button').click();
  await expect(page.locator('#cpfRegistrationForm')).toHaveCount(0);
  expect(await page.evaluate(()=>window.saves)).toBe(2);
});

test('public group directory includes other owners, search and results past page one',async({page})=>{
  await page.goto(baseURL,{waitUntil:'domcontentloaded'});
  await enterPublicApp(page);
  await page.waitForFunction(()=>!!window.go);
  await page.evaluate(async()=>{
    await window.__swapstayEnsureSecondaryScreens();
    const groups=Array.from({length:29},(_,i)=>({id:String(i),name:'Destino '+i,description:'Turma',creator_id:'b',visibility:i===0?'private':'public',join_policy:'open'}));
    const from=window.sb.from.bind(window.sb);
    window.sb.from=name=>{
      if(name!=='swapstay_custom_groups')return from(name);
      let rows=groups;
      const query={
        select(){return this},order(){return this},
        eq(k,v){rows=rows.filter(x=>x[k]===v);return this},
        or(filter){rows=rows.filter(g=>g.name.includes(filter.split('*')[1]));return this},
        range(a,b){return {data:rows.slice(a,b+1)}}
      };return query
    };
    await window.go('clubs');
  });
  const cards=page.locator('#ssCustomGroupResults .ss-custom-group-card');
  await expect(cards).toHaveCount(24);
  await page.getByRole('button',{name:'Ver mais grupos'}).click();
  await expect(cards).toHaveCount(28);
  await expect(page.locator('#ssCustomGroupResults')).not.toContainText('Destino 0');
  await page.locator('#groupPublicFilter').fill('Destino 27');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('Destino 27');
});

test('profile editor handles duplicate usernames, private fields and small viewports',async({page})=>{
  await page.goto(baseURL,{waitUntil:'domcontentloaded'});
  await enterPublicApp(page);
  await page.waitForFunction(()=>!!window.go);
  await page.evaluate(async()=>{
    await window.__swapstayEnsureSecondaryScreens();
    window.user={id:'a'};window.profile={id:'a',username:'lucia',full_name:'Lucia',bio:'Serra'};
    window.sb.from=()=>{let name='';const q={select:()=>q,eq:(k,v)=>{name=v;return q},neq:()=>q,limit:()=>({data:name==='ocupado'?[{id:'b'}]:[]})};return q};
    const button=document.createElement('button');button.setAttribute('data-editprofile','');document.body.append(button);button.click();
  });
  const form=page.locator('#profileform'),handle=form.locator('#profileUsername');
  await expect(form).toBeVisible();
  await expect(form.locator('[name=cpf],[type=password],[name=phone]')).toHaveCount(0);
  await handle.fill('ocupado');await expect(form.locator('#handleStatus')).toContainText('em uso');
  expect(await handle.evaluate(x=>x.checkValidity())).toBe(false);
  await handle.fill('NOVA');await expect(form.locator('#handleStatus')).toContainText('disponível');
  await expect(handle).toHaveValue('nova');
  await form.locator('#profileBio').fill('Recife');await expect(form.locator('#profileBioCount')).toHaveText('6/500');
  for(const [width,height] of [[1440,900],[390,844],[320,568],[568,320]]){
    await page.setViewportSize({width,height});
    await expect(form.locator('[type=submit]')).toBeInViewport({ratio:0.97});
    expect(await form.evaluate(f=>f.scrollWidth<=f.clientWidth+1)).toBeTruthy();
  }
});
async function prepareSingleNight(page){
 test.skip(!offlineQA,'Local listing services');
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await expect(page.locator('#homeSearchInput')).toBeVisible();
 await page.waitForFunction(()=>typeof window.__swapstayEnsureSecondaryScreens==='function',null,{timeout:10000});
 // Exercise the staged API only against the service doubles below.
 await page.evaluate(()=>{document.head.querySelector('meta[name="swapstay-services"]').content='stay_categories'});
 await page.waitForFunction(()=>!!window.go);
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.user={id:'aa'};window.profile={id:'aa',account_roles:['host']};
  window.sb.auth.getSession=async()=>({data:{session:{user:window.user,access_token:'test-only'}}});
  window.stayUploads=[];window.stayInserts=[];
  window.sb.rpc=async()=>({data:[]});
  window.sb.from=t=>{
   const data=t==='stay_categories'?[{code:'apartment',pt:'Apartamento',en:'Apartment',es:'Departamento',minimum_nights:1},{code:'multiproperty',pt:'Multipropriedade',minimum_nights:7}]:[];
   const q=new Proxy({},{get(o,k){if(k==='then')return done=>done({data,error:null});return (...args)=>{if(t==='host_properties'&&k==='insert')window.stayInserts.push(args[0]);if(k==='single')return {data:{id:'save1'}};return q}}});return q;
  };
  window.sb.storage.from=()=>({upload:async path=>{window.stayUploads.push(path);return {error:null}},getPublicUrl:()=>({data:{publicUrl:'https://example.invalid/room.png'}})});
  await window.go('explore');
 });
 await page.locator('#community-stays button').filter({hasText:'Anunciar hospedagem'}).click();
 const form=page.locator('#stay-editor');
 const category=form.locator('[name=property_type]');
 await expect(category).toHaveValue('multiproperty');
 await expect(form.locator('[name=min_nights]')).toHaveValue('7');
 await category.selectOption('apartment');
 await form.locator('[name=min_nights]').fill('1');
 for(const [code,label] of [['en','Apartment'],['es','Departamento'],['pt','Apartamento']]){
  await page.evaluate(code=>translateSwapStay(code,false,document.getElementById('stay-editor')),code);
  await expect(form.locator('[name=property_type] option:checked')).toHaveText(label);
  await expect(form.locator('[name=property_type]')).toHaveValue('apartment');
 }
 await form.locator('[name=title]').fill('Casa da Serra');
 await form.locator('[name=city]').fill('Gramado');await form.locator('[name=country]').fill('Brasil');
 await form.locator('[name=offer_mode]').selectOption('both');
 await form.locator('[name=nightly_rate]').fill('99.90');
 await form.locator('[name=available_from]').fill('2030-01-05');await form.locator('[name=available_to]').fill('2030-01-06');
 await form.locator('[name=photo]').setInputFiles('apple-touch-icon.png');await form.locator('[name=rights]').check();
 await expect(form.locator('[name=rights]')).toBeChecked();
 expect(await form.evaluate(f=>[...f.querySelectorAll(':invalid')].map(el=>el.name))).toEqual([]);
 return form;
}
test('host can prepare a one-night apartment for both modes and keep week-only flow separate',async({page})=>{
 const form=await prepareSingleNight(page);
 await form.locator('[type=submit]').click();
 await expect.poll(()=>page.evaluate(()=>({
   error:document.querySelector('#stay-error')?.textContent||'',
   uploads:window.stayUploads.length,inserts:window.stayInserts.length
 }))).toEqual({error:'',uploads:1,inserts:1});
 const {payload,path}=await page.evaluate(()=>({payload:stayInserts[0],path:stayUploads[0]}));
 expect(path).toMatch(/^aa\/host-properties\/[a-f0-9-]+\.png$/);
 expect(payload).toMatchObject({property_type:'apartment',offer_mode:'both',nightly_rate:99.9,min_nights:1,owner_id:'aa',photo_urls:['https://example.invalid/room.png']});
});
for(const action of ['close','switch','repeat']){
 test('stay photo validation handles '+action+' while decoding',async({page})=>{
  const form=await prepareSingleNight(page);
  await form.evaluate(f=>{
   const decode=window.createImageBitmap.bind(window);
   window.createImageBitmap=async photo=>{
    await new Promise(done=>{window.allowDecode=done});
    return decode(photo);
   };
   f.requestSubmit();f.requestSubmit();
  });
  await page.waitForFunction(()=>!!window.allowDecode);
  const result=await form.evaluate(async(f,action)=>{
   if(action==='close')window.closeModal();
   if(action==='switch')window.user={id:'bb'};
   window.allowDecode();
   await new Promise(done=>{
    if(!f.dataset.inflight)return done();
    const obs=new MutationObserver(()=>{if(!f.dataset.inflight){obs.disconnect();done()}});
    obs.observe(f,{attributes:true});
   });
   return [stayUploads.length,stayInserts.length];
  },action);
  expect(result).toEqual(action==='repeat'?[1,1]:[0,0]);
 });
}
test('catalog defers later cards, labels illustrations and handles unavailable photos',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.waitForFunction(()=>!!window.go);
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.searchText='Roma';
  window.resorts=Array.from({length:50},(_,i)=>({id:String(i),name:'Stay '+i,city:'Roma',is_catalog:true,cover_url:i===0?'https://example.invalid/no-image.jpg':null}));
  await window.go('explore');
 });
 const grid=page.locator('.explore-resort-grid'),cards=grid.locator('.resort-card');
 await expect(cards).toHaveCount(24);
 await cards.first().scrollIntoViewIfNeeded();
 await expect(cards.first().locator('.ss-landscape')).toContainText('Imagem ilustrativa');
 await page.locator('.ss-more-stays').click();
 await expect(cards).toHaveCount(48);
 await page.locator('.ss-more-stays').click();
 await expect(cards).toHaveCount(50);
 await expect(page.locator('.ss-more-stays')).toHaveCount(0);
});

test('account erasure requires typed confirmation and matching fresh credentials',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.waitForFunction(()=>typeof window.__swapstayEnsureSecondaryScreens==='function',null,{timeout:10000});
 // Exercise the staged API only against the service doubles below.
 await page.evaluate(()=>{document.head.querySelector('meta[name="swapstay-services"]').content='erase-account'});
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.user={id:'a'};window.profile={id:'a',username:'tester',full_name:'QA'};
  window.sb.auth.getSession=async()=>({data:{session:{user:window.user,access_token:'mock'}}});
  window.sb.auth.getUser=async()=>({data:{user:{id:'a',email:'qa@example.test'}}});
  window.sb.from=()=>{const q=new Proxy({},{get:(_,key)=>key==='then'?done=>done({data:[],count:0}):()=>q});return q};
  await window.go('settings');
  window.supabase.createClient=()=>({auth:{
   signInWithPassword:async({password})=>({data:{session:{user:{id:password==='test-a'?'a':'b'},access_token:'fresh-test'}}}),
   signOut:async()=>({})
  }});
 });
 const requests=[];
 let review=false;
 await page.route('**/functions/v1/erase-account',async r=>{
  if(r.request().method()==='POST')requests.push(r.request().postDataJSON());
  await r.fulfill({status:r.request().method()==='POST'?(review?202:409):200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type,apikey'},json:{code:review?'files_review':'groups'}});
 });
 await page.locator('#eraseAccount').click();
 const form=page.locator('#eraseForm'),submit=form.locator('[type=submit]');
 await expect(submit).toBeDisabled();await form.locator('[type=password]').fill('test-b');
 await expect(submit).toBeDisabled();await form.locator('#eraseWord').fill('EXCLUIR');
 await submit.click();await expect(form.locator('[role=alert]')).toContainText('senha');
 expect(requests).toHaveLength(0);await form.locator('[type=password]').fill('test-a');
 await form.evaluate(f=>{f.requestSubmit();f.requestSubmit()});
 await expect(form.locator('[role=alert]')).toContainText('grupos');
 expect(requests).toEqual([{confirm:'EXCLUIR'}]);
 await expect(form.locator('[type=password]')).toHaveValue('');
 await expect(submit).toBeDisabled();
 review=true;
 await page.setViewportSize({width:360,height:640});
 await form.locator('[type=password]').fill('test-a');
 await submit.click();
 await expect(form.locator('[role=alert]')).toContainText('Sua conta e suas fotos continuam disponíveis');
 await expect(form.locator('[role=alert]')).toBeInViewport();
 await expect(submit).toBeDisabled();
 await expect(form.locator('#eraseWord')).toHaveValue('');
 await expect(form.locator('[type=password]')).toHaveValue('');
 expect(await page.evaluate(()=>[window.user?.id,sessionStorage.getItem('ss-erased')])).toEqual(['a',null]);
 expect(requests).toHaveLength(2);
 await form.locator('[data-close]').click();await expect(form).toHaveCount(0);
});

test('usage metrics require account consent and a matching session, even during changes',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 const result=await page.evaluate(async()=>{
  const sent=[],fetchOriginal=window.fetch;
  window.fetch=(url,init)=>{
   if(String(url).endsWith('/functions/v1/luma-analytics')){
    sent.push(JSON.parse(init.body));return Promise.resolve(new Response('{}'));
   }
   return fetchOriginal(url,init);
  };
  localStorage.setItem('swapstay:metrics','yes'); // obsolete shared preference
  const click=()=>window.ssTravelMetric('br-booking-search','Booking.com');
  let owner='a';
  const session=()=>({data:{session:{user:{id:owner},access_token:'synthetic'}}});
  window.sb.auth.getSession=async()=>session();
  window.user={id:'a'};await click();
  const before=sent.length;
  window.ssSetMetrics('a',true);await click();
  window.user={id:'b'};owner='b';await click();
  const switched=sent.length;
  window.ssSetMetrics('b',true);await click();
  owner='a';await click();
  let resume;
  window.sb.auth.getSession=()=>new Promise(resolve=>{resume=resolve});
  const request=click();window.ssSetMetrics('b',false);
  owner='b';resume(session());await request;
  Object.defineProperty(navigator,'globalPrivacyControl',{value:true,configurable:true});
  window.sb.auth.getSession=async()=>session();window.ssSetMetrics('b',true);await click();
  return {before,switched,sent,allowed:window.ssMetricsAllowed()};
 });
 expect(result.before).toBe(0);expect(result.switched).toBe(1);
 expect(result.sent).toHaveLength(2);expect(result.allowed).toBe(false);
 expect(result.sent[0].session_id).not.toEqual(result.sent[1].session_id);
 for(const event of result.sent)expect(event.metadata).toEqual({service:'br-booking-search',brand:'Booking.com'});
});

test('tab resume restores only the current account and page and excludes private fields',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 const result=await page.evaluate(()=>{
  const key='swapstay:resume-snapshot:v1';
  window.user={id:'a'};window.page='explore';
  document.querySelector('#main').innerHTML='<input id="destination" value="Recife"><input id="phone" value="protected"><input id="pass" type="password" value="protected">';
  window.dispatchEvent(new Event('pagehide'));
  const snap=JSON.parse(sessionStorage.getItem(key));
  const field=document.querySelector('#destination');field.value='';
  function restore(id,page){
   window.user={id};window.page=page;
   window.dispatchEvent(new Event('ss-account-change'));
   window.__swapstayRestoreSnapshot();return field.value;
  }
  const other=restore('b','explore'),otherPage=restore('a','home'),same=restore('a','explore');
  window.page='chatroom';window.dispatchEvent(new Event('pagehide'));
  return {saved:snap.fields.map(x=>x.id),other,otherPage,same,privateFields:JSON.parse(sessionStorage.getItem(key)).fields};
 });
 expect(result).toEqual({saved:['destination'],other:'',otherPage:'',same:'Recife',privateFields:[]});
});

test('activity tracking respects consent and never saves search or social location text',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 const rows=await page.evaluate(async()=>{
  const rows=[];window.user={id:'a'};
  window.sb.from=table=>({insert:async row=>{rows.push([table,row])}});
  await window.track('view_listing','not authorized');
  window.ssSetMetrics('a',true);
  await window.track('search','private text');
  await window.track('post_like','private location');
  window.user={id:'b'};await window.track('search','different account');
  return rows;
 });
 expect(rows).toHaveLength(2);
 for(const [table,row] of rows){
  expect(table).toEqual('user_events');expect(row.user_id).toBe('a');expect(row.destination).toBeNull();
 }
});

test('logout disconnects just this browser and clears private tab state',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 const loggedOut=page.waitForURL(/login=1/,{waitUntil:'commit'});
 await page.evaluate(()=>{
  window.user={id:'a'};
  const state=['swapstay-active-chat','swapstay-selected-listing','swapstay-selected-resort','swapstay-search-text','swapstay:resume-snapshot:v1','swapstay_luma_visitor_history'];
  for(const key of state)sessionStorage.setItem(key,'sensitive');
  localStorage.setItem('swapstay:bookings:v1:a','old');
  localStorage.setItem('swapstay:bookings:v1:b','other');
  const filters=[];
  const sub={endpoint:'https://test.invalid/device',unsubscribe:async()=>{sessionStorage.setItem('qa.unsubscribed','yes');return true}};
  Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{getRegistration:async()=>({pushManager:{getSubscription:async()=>sub}})}});
  window.sb.from=table=>({delete(){return this},eq(k,v){filters.push([table,k,v]);return this}});
  window.sb.auth.signOut=async options=>{sessionStorage.setItem('qa.scope',String(options?.scope));sessionStorage.setItem('qa.filters',JSON.stringify(filters));return {}};
  void window.signOut();
 });
 await loggedOut;
 await page.waitForLoadState('domcontentloaded');
 const after=await page.evaluate(()=>({
   calls:JSON.parse(sessionStorage.getItem('qa.filters')),detached:sessionStorage.getItem('qa.unsubscribed'),
   sensitive:Object.values(sessionStorage).includes('sensitive'),
   a:localStorage.getItem('swapstay:bookings:v1:a'),b:localStorage.getItem('swapstay:bookings:v1:b')
 }));
 expect(await page.evaluate(()=>sessionStorage.getItem('qa.scope'))).toBe('local');
 expect(after).toEqual({calls:[['push_subscriptions','user_id','a'],['push_subscriptions','endpoint','https://test.invalid/device']],detached:'yes',sensitive:false,a:null,b:'other'});
});

test('first screen keeps the account menu aligned before and after lazy navigation',async({page})=>{
 await page.setViewportSize({width:1366,height:768});
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 const header=page.locator('#app>.top');
 await expect(header.locator('#accountbtn')).toBeVisible();
 await expect(page.locator('link[href*="secondary.20261227"]')).toHaveCount(0);
 await page.evaluate(()=>window.dispatchEvent(new Event('beforeinstallprompt',{cancelable:true})));
 const close=page.locator('[data-install-close]');
 await expect(close).toBeVisible({timeout:8000});
 const check=async width=>{
  await page.setViewportSize({width,height:768});
  const layout=await header.evaluate(el=>{
   const bounds=el.getBoundingClientRect();
   const items=Array.from(el.querySelectorAll('.row>*')).map(i=>i.getBoundingClientRect()).filter(r=>r.width);
   const centers=items.map(r=>r.y+r.height/2);
   return {height:bounds.height,edge:Math.max(...items.map(r=>r.right)),logo:el.querySelector('img').width,
    delta:Math.max(...centers)-Math.min(...centers),overflow:el.scrollWidth-el.clientWidth};
  });
  expect(layout.delta).toBeLessThan(2);expect(layout.height).toBeLessThan(96);
  expect(layout.overflow).toBeLessThanOrEqual(1);expect(layout.edge).toBeLessThanOrEqual(width);
  expect(layout.logo).toBeGreaterThanOrEqual(80);
  return layout.height;
 };
 const desktop=await check(1366);
 for(const width of [1366,1024,768,390,320]){
  await check(width);
  await close.click({trial:true,timeout:1800});
  if(offlineQA&&[1366,390,320].includes(width))await page.screenshot({path:'artifacts/header-'+width+'.png'});
 }
 await close.click();await expect(close).toHaveCount(0);
 await page.setViewportSize({width:1366,height:768});
 await page.locator('#accountbtn').click();
 await expect(page.locator('#auth')).toBeVisible();
 await page.locator('#closeauth').click();
 await expect(page.locator('#auth')).toBeHidden();
 await page.locator('.home-hero [data-page="explore"]').first().click();
 await expect(page.locator('.explore-resort-grid')).toBeVisible();
 expect(await check(1366)).toBe(desktop);
});

test('the catalog serves the ten credited photos locally without inventing inventory',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(()=>window.go('explore'));
 const guides=page.locator('.explore-resort-grid [data-resort^="guide-"]');
 await expect(guides).toHaveCount(10);
 expect(await guides.locator('img').evaluateAll(async images=>Promise.all(images.map(async img=>{
  img.loading='eager';await img.decode();
  return new URL(img.src).origin===location.origin&&img.naturalWidth>0;
 })))).toEqual(Array(10).fill(true));
 if(offlineQA)await page.screenshot({path:'artifacts/guides.png'});
 await guides.first().click();
 await expect(page.locator('.ss-photo-credit')).toHaveAttribute('href',/^\/creditos\.html#.+/);
 await expect(page.locator('#main')).not.toContainText('Entre na sua conta para consultar semanas');
 await expect(page.locator('#main [data-listing]')).toHaveCount(0);
});
test('photo fallback stays within the selected property and skips duplicates',async({page})=>{
 const image='https://example.invalid/gallery/';
 await page.route(image+'**',r=>r.request().url()===image+'ok.png'
  ?r.fulfill({path:'apple-touch-icon.png',contentType:'image/png'}):r.fulfill({status:404,body:''}));
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(async src=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.searchText='Ficticia';
  window.resorts=[{id:'one',name:'Pousada Ficticia',city:'Ficticia',is_catalog:true,cover_url:src+'bad.jpg',
   gallery_urls:[src+'bad.jpg',src+'again.jpg',src+'again.jpg',null,src+'ok.png']},
   {id:'two',name:'Hotel Ficticia',city:'Ficticia',is_catalog:true,gallery_urls:[src+'ok.png']},
   {id:'three',name:'Casa Ficticia',city:'Ficticia',is_catalog:true}];
  await window.go('explore');
 },image);
 const grid=page.locator('.explore-resort-grid');
 for(const id of ['one','two']){
  const photo=grid.locator('[data-resort="'+id+'"] img');
  await photo.scrollIntoViewIfNeeded();await expect(photo).toHaveAttribute('src',image+'ok.png');
  await expect.poll(()=>photo.evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
 }
 await expect(grid.locator('[data-resort="three"] .ss-landscape')).toBeVisible();
 await grid.locator('[data-resort="one"]').click();
 await expect(page.locator('.resort-detail-card img')).toHaveAttribute('src',image+'ok.png');
});

test('a catalog import takes over its guide without losing the local photo or credits',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  const record={id:'catalog-qa',name:'Hotel Unique',city:'Sao Paulo',country:'Brasil',is_catalog:true,
    cover_url:'https://rent-share-preview2.pages.dev/assets/stays/unique.jpg'};
  window.resorts=[record];
  window.searchText='Hotel Unique';
  await window.go('explore');
 });
 const grid=page.locator('.explore-resort-grid');
 await expect(grid.locator('[data-resort="guide-unique"]')).toHaveCount(0);
 const card=grid.locator('[data-resort="catalog-qa"]');
 await expect(card.locator('img')).toHaveAttribute('src',new URL('/assets/stays/unique.jpg',baseURL).href);
 await card.click();
 await expect(page.locator('.ss-photo-credit')).toHaveAttribute('href','/creditos.html#unique');
 await expect(page.locator('#main')).toContainText('Semanas para aluguel e troca');
 await expect(page.locator('.resort-gallery img')).toHaveCount(0);
});

test('reviewed catalog pairs keep both offer IDs, old links and the richer photo',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.resorts=[
   {id:'old',name:'Salinas Exclusive Resort',city:'Salinopolis',country:'BR',is_catalog:true},
   {id:'new',name:'Salinas Exclusive Resort',city:'Salinópolis',country:'Brasil',is_catalog:true,cover_url:'https://example.invalid/salinas.jpg'}
  ];
  window.searchText='Salinas Exclusive';
  await window.go('explore');
 });
 const grid=page.locator('.explore-resort-grid');
 await expect(grid.locator('.resort-card')).toHaveCount(1);
 await expect(grid.locator('[data-resort="new"]')).toBeVisible();
 const initial=await page.evaluate(()=>JSON.stringify(window.resorts));
 await page.evaluate(async()=>{
  window.user={id:'tester'};window.profile={id:'tester',full_name:'Teste'};
  window.sb.rpc=async name=>({data:name==='marketplace_listings'?['old','new','other'].map((id,i)=>({
   resort_id:id,listing_id:'offer-'+id,title:'Semana '+i,listing_type:'exchange',
   owner_id:'host',start_date:'2030-06-01',end_date:'2030-06-08'
  })):[]});
  window.selectedResortId='old';
  await window.go('resort');
 });
 await expect(page.locator('.resort-detail-card h1')).toHaveText('Salinas Exclusive Resort');
 for(const id of ['old','new'])await expect(page.locator('[data-listing="offer-'+id+'"]').first()).toBeVisible();
 await expect(page.locator('[data-listing="offer-other"]')).toHaveCount(0);
 expect(await page.evaluate(()=>JSON.stringify(window.resorts))).toBe(initial);
});

test('new property photos stay on matching catalog rows and every local credit opens',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  const row={name:'Marriott’s Grande Vista',city:'Orlando',country:'USA',is_catalog:true};
  window.resorts=[{...row,id:'match'}, {...row,id:'elsewhere',country:'BR'}];
  window.searchText='Grande Vista';await window.go('explore');
 });
 const grid=page.locator('.explore-resort-grid'),card=grid.locator('[data-resort="match"]');
 await expect(card.locator('img')).toHaveAttribute('src',/\/assets\/stays\/grande-vista\.jpg$/);
 await expect(grid.locator('[data-resort="elsewhere"] .ss-landscape')).toBeVisible();
 await card.click();
 await expect(page.locator('.ss-photo-credit')).toHaveCount(3);
 await expect(page.locator('.ss-photo-credit').first()).toContainText('Arquivo 2015');
 await expect(page.locator('.resort-gallery img')).toHaveCount(2);
 await page.goto(new URL('/creditos.html',baseURL).href);
 const articles=page.locator('article');
 expect(await articles.count()).toBeGreaterThanOrEqual(43);
 const missing=await articles.evaluateAll(async list=>{
  const result=await Promise.all(list.map(async a=>{
   const img=a.querySelector('img');img.loading='eager';
   try{await img.decode()}catch{return a.id}
   return img.naturalWidth>0&&img.src.endsWith('/'+a.id+'.jpg')&&a.querySelector('a[href^="https://commons.wikimedia.org/"]')?null:a.id;
  }));
  return result.filter(Boolean);
 });
 expect(missing).toEqual([]);
});

test('recovery button requests an email once and keeps its cooldown on reopening',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.locator('[data-authopen]:visible').first().click();
 await page.evaluate(()=>{
  window.recoveryAttempts=0;
  window.sb.auth.resetPasswordForEmail=async()=>{
   window.recoveryAttempts++;return {error:{status:429,message:'Please wait 30 seconds'}};
  };
 });
 const button=page.locator('#forgot');
 await button.click();
 await expect(page.locator('#authmsg')).toContainText(/e-mail/i,{timeout:2200});
 await page.locator('#authemail').fill('user@example.invalid');
 await button.evaluate(b=>{b.click();b.click()});
 await expect.poll(()=>page.evaluate(()=>window.recoveryAttempts),{timeout:2400}).toBe(1);
 await expect(button).toBeDisabled();
 await expect(page.locator('#authmsg')).toContainText('30');
 await page.evaluate(()=>window.openAuth());
 await expect(button).toBeDisabled();
 await expect(page.locator('#sendotp')).toBeDisabled();
});

test('recovery retries a failed request and displays a neutral success message',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.locator('[data-authopen]:visible').first().click();
 await page.evaluate(()=>{
  window.sent=[];
  window.sb.auth.resetPasswordForEmail=async(email,config)=>{
   window.sent.push([email,config.redirectTo]);
   if(window.sent.length===1)throw new Error('network');
   return {error:null};
  };
 });
 const button=page.locator('#forgot');
 await page.locator('#authemail').fill('USER@EXAMPLE.INVALID');
 await button.click();
 await expect(page.locator('#authmsg')).toContainText('conexão');
 await expect(button).toBeEnabled();
 await button.click();
 await expect(page.locator('#authmsg')).toContainText('Se houver uma conta');
 await expect(button).toBeDisabled();
 const sent=await page.evaluate(()=>window.sent);
 expect(sent).toHaveLength(2);
 expect(sent[1][0]).toBe('user@example.invalid');
 // Keep the configured Auth return address even from a temporary preview.
 expect(sent[1][1]).toBe('https://rent-share-preview2.pages.dev/');
 await expect(page.locator('#authmsg')).toHaveClass(/success/);
});

test('avatar preview requires a decoded photo and never uploads on selection',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.user={id:'a'};window.profile={id:'a',username:'lucia',full_name:'Lucia'};
  const b=document.createElement('button');b.dataset.editprofile='';document.body.append(b);b.click();
 });
 const file=page.locator('#profileAvatarFile'),status=page.locator('#profilePhotoStatus');
 const writes=[];
 page.on('request',r=>{if(r.url().includes('/storage/v1/')&&r.method()==='POST')writes.push(r.url())});
 for(const bytes of [Buffer.from('invalid'),Buffer.from([137,80,78,71,13,10,26,10])]){
  await file.setInputFiles({name:'foto.png',mimeType:'image/png',buffer:bytes});
  await expect(file).toHaveValue('');
  await expect(status).toContainText('válida');
 }
 await file.setInputFiles('apple-touch-icon.png');
 await expect(status).toContainText('Prévia pronta');
 await expect(page.locator('#profileEditPreview')).toHaveAttribute('src',/^blob:/);
 expect(writes).toHaveLength(0);
});

test('week rental confirms cents and year, refreshes a changed offer and requires a new decision',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.waitForFunction(()=>typeof window.__swapstayEnsureSecondaryScreens==='function',null,{timeout:10000});
 // Exercise the staged API only against the service doubles below.
 await page.evaluate(()=>{document.head.querySelector('meta[name="swapstay-services"]').content='rent_listing_quoted'});
 const listing={listing_id:'33333333-3333-4333-8333-333333333333',owner_id:'host',title:'Férias no sul',listing_type:'rental',
  start_date:'2030-03-01',end_date:'2030-03-08',currency:'BRL',price:987.65};
 const dialogs=[],requests=[];
 let accept=false;
 page.on('dialog',async d=>{dialogs.push(d.message());if(accept)await d.accept();else await d.dismiss()});
 await page.route('**/functions/v1/rent-share-api?op=*',async r=>{
  const post=r.request().method()==='POST';
  if(post)requests.push({op:new URL(r.request().url()).searchParams.get('op'),body:r.request().postDataJSON()});
  await r.fulfill({status:!post?200:requests.length===1?409:200,
   headers:{'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type,apikey'},
   json:requests.length<=1?{error:'rental_quote_changed'}:{booking:{listing_id:listing.listing_id,renter_id:'guest',status:'pending'}}});
 });
 await page.evaluate(async l=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.user={id:'guest'};window.profile={id:'guest',full_name:'Viajante'};window.market=[l];
  window.sb.auth.getSession=async()=>({data:{session:{user:window.user,access_token:'mock'}}});
  window.sb.rpc=async fn=>({data:fn==='marketplace_listings'?[{...l,price:990.05}]:[]});
  window.tripRoutes=[];
  Object.defineProperty(window,'go',{value:async name=>window.tripRoutes.push(name)});
 },listing);
 const request=()=>page.evaluate(id=>window.rentListing(id),listing.listing_id);
 await request();
 expect(requests).toHaveLength(0);
 expect(dialogs[0]).toContain('987,65');expect(dialogs[0]).toContain('2030');
 accept=true;
 await page.evaluate(id=>Promise.all([window.rentListing(id),window.rentListing(id)]),listing.listing_id);
 await expect(page.locator('#toast')).toContainText('oferta mudou');
 expect(requests).toEqual([{op:'rent_listing_quoted',body:{listing_id:listing.listing_id,renter_id:'guest',price:987.65,currency:'BRL',start_date:listing.start_date,end_date:listing.end_date}}]);
 expect(await page.evaluate(()=>window.tripRoutes)).not.toContain('trips');
 await request();
 expect(dialogs).toHaveLength(3);
 expect(dialogs[2]).toContain('990,05');
 expect(requests).toHaveLength(2);
 expect(requests[1].body.price).toBe(990.05);
 await expect(page.locator('#toast')).toContainText('Solicitação enviada');
 expect(await page.evaluate(()=>window.tripRoutes)).toContain('trips');
});

test('rental cannot silently switch to an unquoted operation or claim an uncertain result',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.waitForFunction(()=>typeof window.__swapstayEnsureSecondaryScreens==='function',null,{timeout:10000});
 // Exercise the staged API only against the service doubles below.
 await page.evaluate(()=>{document.head.querySelector('meta[name="swapstay-services"]').content='rent_listing_quoted'});
 const id='33333333-3333-4333-8333-333333333333';
 page.on('dialog',d=>d.accept());
 const ops=[];
 await page.route('**/functions/v1/rent-share-api?op=*',async r=>{
  const post=r.request().method()==='POST';
  if(post)ops.push(new URL(r.request().url()).searchParams.get('op'));
  await r.fulfill({status:post&&ops.length===1?404:200,
   headers:{'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type,apikey'},
   json:ops.length===1?{error:'unknown_operation'}:{}});
 });
 await page.evaluate(async id=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.user={id:'guest'};
  window.market=[{listing_id:id,owner_id:'host',listing_type:'rental',price:1299,currency:'BRL',start_date:'2030-10-01',end_date:'2030-10-08'}];
  window.sb.auth.getSession=async()=>({data:{session:{user:window.user,access_token:'mock'}}});
 },id);
 await page.evaluate(id=>window.rentListing(id),id);
 await expect(page.locator('#toast')).toContainText('indisponível');
 expect(ops).toEqual(['rent_listing_quoted']);
 await page.evaluate(id=>window.rentListing(id),id);
 await expect(page.locator('#toast')).toContainText('Não foi possível confirmar o resultado');
 expect(ops).toEqual(['rent_listing_quoted','rent_listing_quoted']);
});

async function pushFixture(page){
 await page.setViewportSize({width:390,height:844});
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.user={id:'guest-a'};window.profile={id:'guest-a',username:'teste',full_name:'Viajante'};
  window.sb.auth.getSession=async()=>({data:{session:{user:window.user,access_token:'mock'}}});
  const state=window.pushFixture={permission:'granted',attached:true,saved:true,enabled:true,expired:false,
   prompts:0,shows:[],written:[],api:[],unread:true,failRead:false};
  const endpoint='https://example.invalid/device-A';
  const sub={endpoint,get expirationTime(){return state.expired?1:null},
   toJSON:()=>({endpoint,keys:{auth:'fixture',p256dh:'fixture'}}),
   unsubscribe:async()=>{state.attached=false;return true}};
  const reg={active:true,pushManager:{getSubscription:async()=>state.attached?sub:null,
   subscribe:async()=>{state.attached=true;state.expired=false;return sub}},
   showNotification:async(title,options)=>{
    if(state.rejectDisplay)throw new Error('blocked');
    state.shows.push([title,options]);
   }};
  Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{getRegistration:async()=>reg,register:async()=>reg,ready:Promise.resolve(reg)}});
  Object.defineProperty(window,'PushManager',{configurable:true,value:class{}});
  Object.defineProperty(window,'Notification',{configurable:true,value:{
   get permission(){return state.permission},requestPermission:async()=>{state.prompts++;return state.permission='granted'}
  }});
  const original=window.fetch;
  window.fetch=async(url,options)=>{
   if(String(url).includes('/functions/v1/push-')){
    state.api.push(String(url).split('/').pop());
    if(String(url).includes('public-key'))return Response.json({publicKey:'AQID'});
    if(String(url).includes('push-register')){
     if(JSON.parse(options.body).permission_state!=='granted')return Response.json({registered:false});
     if(state.rejectRegistration)return Response.json({registered:false},{status:503});
     state.saved=true;state.enabled=true;return Response.json({registered:true,push_enabled:true});
    }
    throw new Error('unexpected push request');
   }
   return original(url,options);
  };
  window.sb.from=table=>{
   const filters={},result=()=>{
    if(table==='push_subscriptions'&&state.failRead)return {error:{message:'offline'}};
    if(table==='push_subscriptions')return {data:state.saved&&filters.user_id==='guest-a'&&filters.endpoint===endpoint?{id:'fixture'}:null};
    if(table==='notification_preferences')return {data:{push_enabled:state.enabled,push_consent_at:'2026-12-01T00:00:00Z'}};
    if(table==='notifications'&&state.unread)return {data:[{id:'n',user_id:'guest-a',message:'Alerta de teste',type:'booking',created_at:new Date().toISOString()}]};
    if(['luma_contact_preferences','profiles'].includes(table))return {data:null};
    return {data:[],count:0};
   };
   const q=new Proxy({},{get:(_,key)=>{
    if(key==='then')return done=>done(result());
    if(key==='eq')return (name,value)=>{filters[name]=value;return q};
    if(['upsert','delete','update'].includes(key))return row=>{
     state.written.push([table,key,row,filters]);
     if(table==='notifications')state.unread=false;
     if(table==='push_subscriptions')state.saved=false;
     return q;
    };
    return ()=>q;
   }});
   return q;
  };
  window.sb.rpc=async()=>({data:[]});
  await window.go('notifications');
 });
}

test('device push shows a local test only by choice and scopes disabling to this endpoint',async({page})=>{
 await pushFixture(page);
 const panel=page.locator('.device-push');
 await expect(panel).toHaveAttribute('data-state','active');
 for(const width of [320,390,780,1366]){
  await page.setViewportSize({width,height:820});
  expect(await panel.evaluate(x=>x.scrollWidth<=x.clientWidth+1&&x.getBoundingClientRect().right<=innerWidth)).toBe(true);
 }
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'artifacts/push-panel.png'});
 expect(await page.evaluate(()=>window.pushFixture.shows.length)).toBe(0);
 await panel.locator('[data-local-display]').click();
 await expect(panel).toContainText('servidor não foi testado');
 const state=await page.evaluate(()=>window.pushFixture);
 expect(state.shows).toHaveLength(1);expect(state.shows[0][1].data).toEqual({url:'/?openNotifications=1'});
 expect(state.api).toEqual([]);expect(state.written).toEqual([]);
 await page.evaluate(()=>window.pushFixture.rejectDisplay=true);
 await panel.locator('[data-local-display]').click();
 await expect(panel).toContainText('Não foi possível confirmar');
 await panel.locator('[data-disablepush]').click();
 await expect(panel).toHaveAttribute('data-state','missing');
 expect(await page.evaluate(()=>window.pushFixture.written)).toEqual([['push_subscriptions','delete',undefined,{user_id:'guest-a',endpoint:'https://example.invalid/device-A'}]]);
 await page.locator('[data-readall]').click();
 await expect(page.locator('[data-readall]')).toHaveCount(0);
 await expect(page.locator('.notifications-toolbar')).toContainText('em dia');
});

test('device push separates blocked, expired, paused, missing and unavailable states',async({page})=>{
 await pushFixture(page);
 const panel=page.locator('.device-push');
 for(const [change,expected] of [[{permission:'denied'},'denied'],[{permission:'default'},'permission'],
  [{permission:'granted',expired:true},'expired'],[{expired:false,failRead:true},'unknown'],
  [{failRead:false,enabled:false},'paused'],[{saved:false,enabled:true},'missing']]){
  await page.evaluate(async patch=>{Object.assign(window.pushFixture,patch);await window.go('notifications')},change);
  await expect(panel).toHaveAttribute('data-state',expected);
  await expect(panel.locator('[data-local-display]')).toHaveCount(0);
 }
 expect(await page.evaluate(()=>[window.pushFixture.prompts,window.pushFixture.api])).toEqual([0,[]]);
 await panel.locator('[data-enablepush]').evaluate(b=>{b.click();b.click()});
 await expect(panel).toHaveAttribute('data-state','active');
 expect(await page.evaluate(()=>window.pushFixture.api)).toEqual(['push-dispatch?action=public-key','push-register']);
});

test('device push preferences do not request permission or enroll a second device when saving other settings',async({page})=>{
 await pushFixture(page);
 await page.evaluate(async()=>{Object.assign(window.pushFixture,{permission:'default',attached:false,saved:false});await window.go('notifications')});
 await page.locator('[data-open-push-settings]').click();
 const form=page.locator('#notificationPreferencesForm');
 await expect(form).toBeVisible();await expect(form.locator('[name=push_enabled]')).toBeChecked();
 await form.evaluate(f=>f.requestSubmit());
 await expect.poll(()=>page.evaluate(()=>window.pushFixture.written.length)).toBe(1);
 const state=await page.evaluate(()=>window.pushFixture);
 expect(state.prompts).toBe(0);expect(state.api).toEqual([]);
 expect(state.written[0][2].push_consent_at).toBe('2026-12-01T00:00:00Z');
});

test('device push points iPhone users to installation before any permission prompt',async({page})=>{
 await pushFixture(page);
 await page.evaluate(async()=>{
  Object.defineProperty(navigator,'userAgent',{configurable:true,value:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)'});
  await window.go('notifications');
 });
 const panel=page.locator('.device-push');
 await expect(panel).toHaveAttribute('data-state','install');
 await panel.locator('[data-install-app]').click();
 await expect(page.locator('#modalroot')).toContainText('Adicionar à Tela de Início');
 expect(await page.evaluate(()=>window.pushFixture.prompts)).toBe(0);
});

test('device push stays unregistered after a rejected registration and can retry',async({page})=>{
 await pushFixture(page);
 await page.evaluate(async()=>{
  Object.assign(window.pushFixture,{saved:false,attached:false,rejectRegistration:true});
  await window.go('notifications');
 });
 const panel=page.locator('.device-push');
 await panel.locator('[data-enablepush]').click();
 await expect(page.locator('#toast')).toContainText('503');
 await expect(panel).toHaveAttribute('data-state','missing');
 await expect(panel.locator('[data-local-display]')).toHaveCount(0);
 await page.evaluate(()=>window.pushFixture.rejectRegistration=false);
 await panel.locator('[data-enablepush]').click();
 await expect(panel).toHaveAttribute('data-state','active');
});

test('device push checks this browser from home and ignores the previous account on a delayed load',async({page})=>{
 await pushFixture(page);
 await page.evaluate(()=>window.go('home'));
 const invitation=page.locator('.home-clubs-welcome [data-page="notifications"]');
 await expect(page.locator('#homeSearchInput')).toBeVisible();
 await expect(invitation).toHaveCount(0);
 await page.evaluate(async()=>{window.pushFixture.attached=false;await window.go('home')});
 await expect(invitation).toBeVisible();
 await invitation.click();
 await expect(page.locator('.device-push')).toHaveAttribute('data-state','missing');
 await page.evaluate(async()=>{
  const original=window.sb.from;
  window.sb.from=table=>{
   if(table!=='notifications')return original(table);
   const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>new Promise(resolve=>window.finishOldRead=resolve)};
   return q;
  };
  window.delayedRead=window.renderNotifications();
 });
 await page.waitForFunction(()=>window.finishOldRead);
 await page.evaluate(async()=>{
  window.user={id:'guest-b'};
  document.querySelector('#main').textContent='Nova conta';
  window.finishOldRead({data:[{message:'antiga',created_at:new Date().toISOString()}]});
  await window.delayedRead;
 });
 await expect(page.locator('#main')).toHaveText('Nova conta');
});

test('device push respects denial and updates when the permission is changed outside the app',async({page})=>{
 await pushFixture(page);
 await page.evaluate(async()=>{
  const state=window.pushFixture;
  Object.assign(state,{permission:'default',attached:false,saved:false});
  window.Notification.requestPermission=async()=>{state.prompts++;return state.permission='denied'};
  await window.go('notifications');
 });
 const panel=page.locator('.device-push');
 await panel.locator('[data-enablepush]').click();
 await expect(panel).toHaveAttribute('data-state','denied');
 await expect(panel.locator('[data-enablepush]')).toHaveCount(0);
 await page.evaluate(()=>{window.pushFixture.permission='granted';document.dispatchEvent(new Event('visibilitychange'))});
 await expect(panel).toHaveAttribute('data-state','missing');
 expect(await page.evaluate(()=>window.pushFixture.prompts)).toBe(1);
 expect(await page.evaluate(()=>window.pushFixture.api)).toEqual(['push-register']);
 await panel.locator('[data-enablepush]').click();
 await expect(panel).toHaveAttribute('data-state','active');
 await page.evaluate(()=>{window.pushFixture.permission='denied';document.dispatchEvent(new Event('visibilitychange'))});
 await expect(panel).toHaveAttribute('data-state','denied');
 await expect(panel.locator('[data-local-display]')).toHaveCount(0);
 expect(await page.evaluate(()=>window.pushFixture.prompts)).toBe(1);
});

test('bell shows recent activity first and opens the device panel only through the full list',async({page})=>{
 await pushFixture(page);
 await page.evaluate(()=>window.go('home'));
 const bell=page.locator('header [data-page="notifications"]:visible').first();
 await bell.click();
 const recent=page.locator('#swapstayNoticePopover');
 await expect(recent).toBeVisible();
 await expect(page.locator('.device-push')).toHaveCount(0);
 await recent.locator('.swapstay-notice-all').click();
 await expect(page.locator('.device-push')).toHaveAttribute('data-state','active');
 await expect(recent).toHaveCount(0);
 expect(await page.evaluate(()=>[window.pushFixture.prompts,window.pushFixture.api,window.pushFixture.shows])).toEqual([0,[],[]]);
});

test('current service contract hides unavailable settings and avoids absent catalog tables',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 const result=await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.user={id:'a'};window.profile={id:'a',username:'tester',full_name:'QA'};
  window.sb.auth.getSession=async()=>({data:{session:{user:window.user,access_token:'mock'}}});
  window.sb.auth.getUser=async()=>({data:{user:{id:'a',email:'qa@example.test'}}});
  // Reproduce a deployment whose schema predates the new category directory.
  document.head.querySelector('meta[name="swapstay-services"]').content='rent_listing';
  const reads=[];
  window.sb.from=table=>{reads.push(table);const q=new Proxy({},{get:(_,key)=>key==='then'?done=>done({data:[],count:0}):()=>q});return q};
  await window.go('settings');
  const stays=await import('/stays.js');
  return {types:await stays.getTypes(window.sb),reads};
 });
 expect(result.types).toEqual([]);
 expect(result.reads).not.toContain('stay_categories');
 await expect(page.locator('#ssMetrics')).toHaveCount(1);
 await expect(page.locator('#eraseAccount')).toHaveCount(0);
});

test('current service contract rechecks the week and session before a single rental request',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 const listing={listing_id:'33333333-3333-4333-8333-333333333333',week_id:'w',resort_id:'r',owner_id:'host',listing_type:'rental',
  start_date:'2030-03-01',end_date:'2030-03-08',currency:'BRL',price:987.65};
 const requests=[],dialogs=[];
 page.on('dialog',async d=>{dialogs.push(d.message());await d.accept()});
 await page.route('**/functions/v1/rent-share-api?op=*',async r=>{
  if(r.request().method()==='POST')requests.push({op:new URL(r.request().url()).searchParams.get('op'),body:r.request().postDataJSON()});
  await r.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type,apikey'},
   json:{booking:{listing_id:listing.listing_id,renter_id:'guest',status:'pending',amount:990.05,start_date:listing.start_date,end_date:listing.end_date}}});
 });
 await page.evaluate(async l=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.user={id:'guest'};window.profile={id:'guest',full_name:'Viajante'};window.market=[l];
  window.sb.auth.getSession=async()=>({data:{session:{user:{id:window.qaSession},access_token:'mock'}}});
  window.sb.rpc=async fn=>fn!=='marketplace_listings'?{data:[]}:window.qaUnavailable?{error:{}}:{data:[{...l,price:990.05}]};
  window.tripRoutes=[];window.qaSession='guest';window.qaUnavailable=true;
  Object.defineProperty(window,'go',{value:async name=>window.tripRoutes.push(name)});
 },listing);
 const request=()=>page.evaluate(id=>window.rentListing(id),listing.listing_id);
 await request();
 await page.evaluate(()=>{window.qaUnavailable=false});
 await request();
 await expect(page.locator('#toast')).toContainText('oferta mudou');
 await page.evaluate(()=>{window.qaSession='other'});
 await request();
 expect(requests).toHaveLength(0);
 await page.evaluate(()=>{window.qaSession='guest'});
 await page.evaluate(id=>Promise.all([window.rentListing(id),window.rentListing(id)]),listing.listing_id);
 expect(dialogs).toHaveLength(4);
 expect(dialogs[1]).toContain('987,65');expect(dialogs[3]).toContain('990,05');
 expect(requests).toEqual([{op:'rent_listing',body:{listing_id:listing.listing_id}}]);
 await expect(page.locator('#toast')).toContainText('Solicitação enviada');
 expect(await page.evaluate(()=>window.tripRoutes)).toContain('trips');
});

test('Explore separates the city of Rio de Janeiro from dated nights and saved searches on mobile',async({page})=>{
 await page.setViewportSize({width:360,height:780});
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.user={id:'guest'};window.profile={id:'guest',full_name:'QA'};
  const place={id:'rio',city:'Rio de Janeiro',name:'Hotel da Orla',state:'RJ',country:'Brasil',is_catalog:true};
  window.resorts=[place,{...place,id:'sul',city:'Rio do Sul',state:'SC'}];
  const week=(id,city,start,end)=>({listing_id:id,city,title:'Férias '+id,resort_name:'Hotel da Orla',
   listing_type:'exchange',owner_id:'host',start_date:start,end_date:end});
  const rows=[week('mar',place.city,'2030-03-04','2030-03-11'),week('out',place.city,'2029-12-25','2030-01-01'),
   week('jan',place.city,'2029-12-30','2030-01-06'),week('other','Rio do Sul','2030-01-03','2030-01-10')];
  window.sb.rpc=async name=>({data:name==='marketplace_listings'?rows:[]});
  const from=window.sb.from.bind(window.sb);
  window.sb.from=table=>table==='saved_searches'?{upsert:async row=>{window.savedQA=row;return {error:null}}}:from(table);
  window.searchText='Rio de Janeiro';window.filterType='Todos';
  await window.go('explore');
 });
 const results=page.locator('.explore-offer-grid [data-listing]');
 await expect(results).toHaveCount(3);
 await expect(page.locator('[data-listing="mar"]')).toBeVisible();
 await page.locator('#saveTravelSearch').click();
 await expect.poll(()=>page.evaluate(()=>window.savedQA)).toMatchObject({month:null,search_terms:['rio de janeiro']});
 const search=page.locator('#exploresearch');
 await search.fill('Rio de Janeiro em janeiro');
 await expect(results).toHaveCount(1);
 await expect(page.locator('[data-listing="jan"]')).toBeVisible();
 await page.locator('#saveTravelSearch').click();
 await expect.poll(()=>page.evaluate(()=>window.savedQA.month)).toEqual('01');
 await search.fill('Rio de Janeiro em julho');
 await expect(page.locator('.explore-catalog-fallback')).toBeVisible();
 await expect(page.locator('.explore-catalog-fallback')).toContainText('A disponibilidade precisa ser confirmada');
 await expect(page.locator('.explore-catalog-fallback [data-resort="rio"]')).toHaveCount(1);
 await expect(page.locator('.explore-catalog-fallback [data-resort="sul"]')).toHaveCount(0);
 await expect(results).toHaveCount(0);
});

test('Explore restricts themed searches to the named city across weeks, homes and catalog cards',async({page})=>{
 await page.setViewportSize({width:320,height:720});
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.user={id:'guest'};window.profile={id:'guest',full_name:'QA'};
  const places=[{id:'for',city:'Fortaleza',state:'CE'},{id:'nat',city:'Natal',state:'RN'}];
  window.resorts=places.map(p=>({...p,name:'Praia Hotel',country:'Brasil',is_catalog:true}));
  const weeks=places.map(p=>({...p,title:'Praia e descanso',resort_id:p.id,listing_id:p.id,owner_id:'host',
    listing_type:'rental',price:1000,currency:'BRL',start_date:'2030-07-05',end_date:'2030-07-12'}));
  window.sb.rpc=async name=>({data:name==='marketplace_listings'?weeks:[]});
  const from=window.sb.from.bind(window.sb);
  const homes=places.map(p=>({...p,title:'Casa na praia',property_type:'house',owner_id:'host',country:'Brasil'}));
  const pending=new Proxy({},{get:(_,key)=>key==='then'?done=>done({data:homes}):()=>pending});
  window.sb.from=table=>table==='host_properties'?pending:from(table);
  window.searchText='praia em Fortaleza';window.filterType='Todos';
  await window.go('explore');
 });
 for(const field of ['listing','host-property','resort']){
  await expect(page.locator('#main [data-'+field+'="for"]').first()).toBeVisible();
  await expect(page.locator('#main [data-'+field+'="nat"]')).toHaveCount(0);
 }
 await page.locator('#exploresearch').fill('Natal');
 await expect(page.locator('#main .market-card-photo[data-listing="nat"]')).toBeVisible();
 await expect(page.locator('#main [data-listing="for"]')).toHaveCount(0);
});

test('Explore lets a phone select the right Santa Maria without losing dates or offer type',async({page})=>{
 await page.setViewportSize({width:320,height:720});
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.user={id:'guest'};window.profile={id:'guest',full_name:'QA'};
  const locations=[{id:'south',state:'Rio Grande do Sul'},{id:'north',state:'RN'}];
  window.resorts=locations.map(row=>({...row,name:'Estada de teste',city:'Santa Maria',country:'Brasil',is_catalog:true}));
  const weeks=locations.map(row=>({...row,city:'Santa Maria',title:'Apartamento',resort_id:row.id,listing_id:row.id,
   owner_id:'host',listing_type:'rental',price:970,currency:'BRL',start_date:'2030-07-05',end_date:'2030-07-12'}));
  weeks.push({...weeks[0],listing_id:'august',start_date:'2030-08-01',end_date:'2030-08-08'},
   {...weeks[0],listing_id:'swap',listing_type:'exchange'});
  window.sb.rpc=async name=>({data:name==='marketplace_listings'?weeks:[]});
  const from=window.sb.from.bind(window.sb);window.saves=[];
  window.sb.from=table=>table==='saved_searches'?{upsert:async row=>{window.saves.push(row);return {error:null}}}:from(table);
  window.searchText='aluguel em Santa Maria em julho';window.filterType='Todos';
  await window.go('explore');
 });
 const locations=page.locator('.ss-state-options');
 await expect(locations.getByRole('button')).toHaveCount(2);
 const listings=page.locator('.market-card-photo[data-listing]');
 await expect(listings).toHaveCount(2);
 expect(await locations.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.getBoundingClientRect().right<=innerWidth)).toBe(true);
 await locations.scrollIntoViewIfNeeded();
 await page.screenshot({path:'artifacts/state-picker.png'});
 await locations.getByRole('button',{name:/Rio Grande do Sul/}).click();
 const input=page.locator('#exploresearch');
 await expect(input).toHaveValue('aluguel em Santa Maria em julho, RS');
 await expect(input).toHaveAttribute('data-world-geocoder','1');
 await expect(page.locator('.explore-search-wrap .world-place-menu.open')).toHaveCount(0);
 await expect(listings).toHaveCount(1);await expect(listings).toHaveAttribute('data-listing','south');
 await expect(page.locator('.explore-resort-grid [data-resort="north"]')).toHaveCount(0);
 await expect(page.locator('.explore-resort-grid [data-resort="south"]')).toHaveCount(1);
 await page.locator('#saveTravelSearch').click();
 await expect.poll(()=>page.evaluate(()=>window.saves.length)).toBe(1);
 const previous=await page.evaluate(()=>window.saves[0]);
 expect(previous).not.toHaveProperty('destination_filter');
 expect(previous.search_terms).toContain('santa maria rs');expect(previous.search_terms).not.toContain('santa maria');
 await page.evaluate(()=>{document.querySelector('meta[name="swapstay-services"]').content+=' saved_search_destination'});
 await input.fill('Santa Maria/RN em julho');
 await expect(listings).toHaveAttribute('data-listing','north');
 await page.locator('#saveTravelSearch').click();
 await expect.poll(()=>page.evaluate(()=>window.saves[1])).toMatchObject({month:'07',destination_filter:{city:'santa maria',state:'rn',country:'brasil'}});
 expect(previous).toMatchObject({month:'07',listing_type:'rental'});
 await page.locator('#exploreclear').click();
 await expect(locations).toHaveCount(0);
 await expect(listings).toHaveCount(4);
});

test('saving the same search once, retrying after a failure and changing accounts',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.user={id:'traveler'};window.profile={id:'traveler',full_name:'QA'};
  const from=window.sb.from.bind(window.sb);window.savedAttempts=[];
  window.sb.from=table=>table==='saved_searches'?{upsert:row=>new Promise(done=>{
   window.savedAttempts.push(row);window.resolveSave=done;
  })}:from(table);
  window.searchText='Aquiraz';await window.go('explore');
 });
 const save=page.locator('#saveTravelSearch');
 await save.evaluate(el=>{el.click();el.click()});
 await expect(save).toBeDisabled();
 expect(await page.evaluate(()=>window.savedAttempts.length)).toBe(1);
 await page.evaluate(()=>window.resolveSave({error:{message:'synthetic'}}));
 await expect(page.locator('#toast')).toContainText('Não foi possível salvar');
 await expect(save).toBeEnabled();
 await save.click();
 await page.evaluate(()=>{
  window.user={id:'another'};document.querySelector('#toast').textContent='Outra conta';
  window.resolveSave({error:null});
 });
 expect(await page.evaluate(()=>window.savedAttempts.map(row=>row.user_id))).toEqual(['traveler','traveler']);
 await expect(page.locator('#toast')).toHaveText('Outra conta');
});

async function savedSearchFixture(page,{width=360,count=2,fail=false,delay=false}={}){
 await pushFixture(page);
 await page.setViewportSize({width,height:780});
 await page.evaluate(async({count,fail,delay})=>{
  const earlier=window.sb.from;
  const state=window.searchQA={fail,delay,writes:[],reads:[],rows:Array.from({length:count},(_,i)=>({
   id:'search-'+i,user_id:'guest-a',query:i===0?'Aquiraz em julho':i===1?'São Paulo <img src=x> '+('abc'.repeat(20)):'Busca '+i,
   active:i!==1,listing_type:i===0?'rental':'exchange',month:i===0?'07':null,updated_at:'2030-01-01T00:00:00Z'
  }))};
  window.sb.from=table=>{
   if(table!=='saved_searches')return earlier(table);
   const filters={};let mode='read',values;
   const q={
    select:()=>q,eq:(key,value)=>{filters[key]=value;return q},order:()=>q,
    async range(first,last){
     state.reads.push([first,last,filters.user_id]);
     if(state.delay)await new Promise(resolve=>window.releaseSearchRead=resolve);
     if(state.fail)throw new Error('offline');
     return {data:state.rows.filter(row=>row.user_id===filters.user_id).slice(first,last+1).map(row=>({...row}))};
    },
    update:data=>{mode='update';values=data;return q},delete:()=>{mode='delete';return q},
    async maybeSingle(){
     state.writes.push({mode,filters,values});
     if(state.delayWrite)await new Promise(resolve=>window.releaseSearchWrite=resolve);
     if(state.rejectWrite)return {error:{message:'network'}};
     const i=state.rows.findIndex(row=>Object.entries(filters).every(([key,value])=>row[key]===value));
     if(i<0)return {data:null};
     const row=state.rows[i];
     if(mode==='delete')state.rows.splice(i,1);
     else Object.assign(row,values);
     return {data:mode==='delete'?{id:row.id}:{id:row.id,active:row.active,updated_at:row.updated_at}};
    }
   };return q;
  };
  await window.go('settings');
 },{count,fail,delay});
}

test('saved alerts on a small phone pause, resume, cancel removal and reopen the right search',async({page})=>{
 await savedSearchFixture(page,{width:320});
 const root=page.locator('#savedSearchPreferenceList'),cards=root.locator('.ss-saved-search'),a=cards.first();
 await expect(cards).toHaveCount(2);await expect(root.locator('img')).toHaveCount(0);
 await expect(a).toContainText('Aluguel · julho');
 await expect(a.locator('.ss-search-state')).toHaveText('Ativa');
 await root.scrollIntoViewIfNeeded();
 await page.screenshot({path:'artifacts/saved-alerts-phone.png'});
 expect(await root.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.getBoundingClientRect().right<=innerWidth)).toBe(true);
 await a.locator('[data-search-action="toggle"]').evaluate(b=>{b.click();b.click()});
 await expect(a.locator('.ss-search-state')).toHaveText('Pausada');
 expect(await page.evaluate(()=>window.searchQA.writes.length)).toBe(1);
 await a.getByRole('button',{name:/Reativar/}).click();
 await expect(a.locator('.ss-search-state')).toHaveText('Ativa');
 await cards.nth(1).locator('[data-search-action="remove"]').click();
 await expect(cards.nth(1).getByRole('button',{name:/Cancelar/})).toBeFocused();
 await cards.nth(1).getByRole('button',{name:/Cancelar/}).click();
 expect(await page.evaluate(()=>window.searchQA.writes.length)).toBe(2);
 await cards.nth(1).locator('[data-search-action="remove"]').click();
 await cards.nth(1).locator('[data-search-action="confirm"]').click();
 await expect(cards).toHaveCount(1);
 const result=await page.evaluate(()=>({state:window.searchQA,otherWrites:window.pushFixture.written}));
 expect(result.state.rows[0]).toMatchObject({id:'search-0',active:true});
 expect(result.state.writes[2]).toMatchObject({mode:'delete',filters:{user_id:'guest-a',id:'search-1',updated_at:'2030-01-01T00:00:00Z'}});
 expect(result.otherWrites).toHaveLength(0);
 await a.locator('[data-search-action="open"]').click();
 await expect(page.locator('#exploresearch')).toHaveValue('Aquiraz em julho');
 expect(await page.evaluate(()=>window.filterType)).toBe('Aluguel');
});

test('saved search retries leave notification preferences usable and reject stale writes',async({page})=>{
 await savedSearchFixture(page,{fail:true});
 const root=page.locator('#savedSearchPreferenceList'),retry=root.locator('[data-search-action="retry"]');
 await expect(retry).toBeVisible();
 const form=page.locator('#notificationPreferencesForm');
 await expect(form).not.toHaveAttribute('inert','');
 await expect(form.locator('[name=push_enabled]')).toBeChecked();
 await form.evaluate(f=>f.requestSubmit());
 await expect.poll(()=>page.evaluate(()=>window.pushFixture.written.length)).toBe(1);
 await page.evaluate(()=>{window.searchQA.fail=false});await retry.click();
 const first=root.locator('article').first();await expect(first).toHaveAttribute('data-active','true');
 await page.evaluate(()=>{window.searchQA.rows[0].updated_at='2030-08-01T12:00:00Z'});
 await first.locator('[data-search-action="toggle"]').click();
 await expect(root.getByRole('status')).toContainText('Não foi possível confirmar');
 await expect(first).toHaveAttribute('data-active','true');
 await expect(first.locator('[data-search-action="toggle"]')).toBeDisabled();
 await retry.click();
 await page.evaluate(()=>{window.searchQA.rejectWrite=true});
 await first.locator('[data-search-action="remove"]').click();
 await first.locator('[data-search-action="confirm"]').click();
 await expect(retry).toBeVisible();await expect(root.locator('article')).toHaveCount(2);
 expect(await page.evaluate(()=>window.searchQA.rows.length)).toBe(2);
});

test('saved alert pagination can reach the 31st item and removal leaves an actionable empty list',async({page})=>{
 await savedSearchFixture(page,{width:1280,count:31});
 const root=page.locator('#savedSearchPreferenceList'),cards=root.locator('article');
 await expect(cards).toHaveCount(8);
 for(const size of [16,24,31]){
  await root.locator('[data-search-action="more"]').click();
  await expect(cards).toHaveCount(size);
 }
 await expect(cards.last()).toContainText('Busca 30');
 await expect(root.locator('[data-search-action="more"]')).toHaveCount(0);
 await page.evaluate(async()=>{window.searchQA.rows.length=1;await window.go('settings')});
 await expect(cards).toHaveCount(1);
 await root.locator('[data-search-action="remove"]').click();
 await root.locator('[data-search-action="confirm"]').click();
 await expect(cards).toHaveCount(0);
 await root.locator('[data-search-action="explore"]').click();
 await expect(page.locator('#exploresearch')).toHaveValue('');
});

test('saved alerts discard a late list or write when the account changes',async({page})=>{
 await savedSearchFixture(page,{delay:true});
 const root=page.locator('#savedSearchPreferenceList');
 await page.evaluate(async()=>{
  window.user={id:'guest-b'};window.releaseSearchRead();
  await new Promise(r=>requestAnimationFrame(r));
 });
 await expect(root).not.toContainText('Aquiraz');
 await page.evaluate(async()=>{
  window.user={id:'guest-a'};Object.assign(window.searchQA,{delay:false,delayWrite:true});await window.go('settings');
 });
 await root.locator('[data-search-action="toggle"]').first().click();
 await page.evaluate(()=>{window.user={id:'guest-b'};window.releaseSearchWrite()});
 await expect(root).toBeEmpty();
 expect(await page.evaluate(()=>window.searchQA.writes[0].filters.user_id)).toBe('guest-a');
});

test('a delayed settings profile cannot replace the next account or start loading its saved searches',async({page})=>{
 await pushFixture(page);
 await page.evaluate(()=>{
  const from=window.sb.from;
  window.pendingReads=[];
  window.sb.from=table=>{
   if(table==='saved_searches')window.pendingReads.push(table);
   if(!['profiles','profile_directory'].includes(table))return from(table);
   const q={select:()=>q,eq:()=>q,maybeSingle:()=>new Promise(resolve=>window.returnPriorProfile=resolve)};
   return q;
  };
  window.staleSettings=window.go('settings');
 });
 await page.waitForFunction(()=>typeof window.returnPriorProfile==='function');
 const result=await page.evaluate(async()=>{
  window.user={id:'guest-b'};window.profile={id:'guest-b',full_name:'Second'};
  window.returnPriorProfile({data:{id:'guest-a',full_name:'First'}});
  await window.staleSettings;
  return {profile:window.profile,reads:window.pendingReads};
 });
 expect(result).toEqual({profile:{id:'guest-b',full_name:'Second'},reads:[]});
 await expect(page.locator('#savedSearchPreferenceList')).toHaveCount(0);
});

async function openExploreResults(page,{member=false,width=360,count=68}={}){
 await page.setViewportSize({width,height:780});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(async({member,count})=>{
  await window.__swapstayEnsureSecondaryScreens();
  if(member){
   window.user={id:'reader'};window.profile={id:'reader',full_name:'Viajante'};
   window.sb.rpc=async()=>({data:[]});
  }
  window.resorts=Array.from({length:count},(_,i)=>({id:'res-'+i,name:'Pousada '+i,city:'Maceió',state:'AL',country:'BR',is_catalog:true}));
  window.searchText='Maceio';window.filterType='Troca';
  await window.go('explore');
 },{member,count});
}
async function openFromResults(page,selector){
 const button=page.locator(selector);
 await button.evaluate(b=>{
  b.scrollIntoView({block:'center',behavior:'instant'});
  // The browser may reposition a lazily laid out card as it focuses the button.
  b.addEventListener('click',()=>{window.cardTopAtClick=b.getBoundingClientRect().top},{once:true});
 });
 await button.click();
 await expect(page.locator('#main > [data-page="explore"]')).toBeVisible();
 return page.evaluate(()=>window.cardTopAtClick);
}
async function expectReturn(page,selector,top,count,filter='Troca'){
 await expect(page.locator('#exploresearch')).toHaveValue('Maceio');
 await expect(page.locator('[data-filter="'+filter+'"]')).toHaveClass(/active/);
 await expect(page.locator('.explore-resort-grid .resort-card')).toHaveCount(count);
 await expect(page.locator(selector)).toBeFocused();
 await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
 await expect.poll(()=>page.locator(selector).evaluate(b=>b.getBoundingClientRect().top).then(y=>Math.abs(y-top))).toBeLessThan(4);
}
test('Explore return restores the expanded guest catalog at the same card after data reordering',async({page})=>{
 await openExploreResults(page,{width:320});
 await page.locator('.ss-more-stays').click();
 const selector='.explore-resort-grid [data-resort="res-36"]';
 const top=await openFromResults(page,selector);
 await page.evaluate(()=>{window.resorts=[{...window.resorts[0],id:'inserted',name:'Pousada nova'},...window.resorts]});
 await page.locator('#main > [data-page="explore"]').click();
 await expectReturn(page,selector,top,48);
 await expect(page.locator('[data-resort="inserted"]')).toHaveCount(1);
 await page.locator('.ss-more-stays').click();
 await expect(page.locator('.explore-resort-grid .resort-card')).toHaveCount(69);
});

test('Explore return on browser Back and Forward restores member fallback plus stay filters',async({page})=>{
 await openExploreResults(page,{member:true,width:390});
 await page.evaluate(async()=>{
  document.querySelector('meta[name="swapstay-services"]').content+=' stay_categories';
  const from=window.sb.from.bind(window.sb);
  window.sb.from=t=>t==='stay_categories'?{select:()=>({order:async()=>({data:[{code:'apartment',pt:'Apartamento'}]})})}:from(t);
  await window.go('explore');
 });
 await expect(page.locator('.explore-catalog-fallback .resort-card')).toHaveCount(8);
 const form=page.locator('#stay-filters');
 await page.locator('.stay-filter summary').click();
 await form.locator('[name="kind"]').selectOption('apartment');
 await form.locator('[name="people"]').fill('3');
 await form.locator('[name="max"]').fill('430');
 await form.locator('[type="submit"]').click();
 await expect(form).toBeHidden();
 await page.locator('.stay-filter summary').click();
 await page.locator('.ss-more-stays').click();
 const sel='.explore-catalog-fallback [data-resort="res-23"]';
 const top=await openFromResults(page,sel);
 const historyState=await page.evaluate(()=>JSON.stringify(history.state));
 expect(historyState).not.toContain('Maceio');expect(historyState).not.toContain('reader');
 await page.goBack();
 await expectReturn(page,sel,top,32);
 await expect(form).toBeVisible();
 await expect(form.locator('[name="people"]')).toHaveValue('3');
 await expect(form.locator('[name="max"]')).toHaveValue('430');
 await expect(form.locator('[name="kind"]')).toHaveValue('apartment');
 await page.goForward();
 await expect(page.locator('.resort-detail-card h1')).toHaveText('Pousada 23');
 await page.locator('#main > [data-page="explore"]').click();
 await expectReturn(page,sel,top,32);
 await page.locator('#exploreclear').click();
 await expect(page.locator('.explore-resort-grid .resort-card')).toHaveCount(24);
 await expect(form.locator('[name="people"]')).toHaveValue('');
});

test('Explore return restores a specific listing action, even with browser history unavailable',async({page})=>{
 await openExploreResults(page,{member:true,width:1280});
 await page.evaluate(async()=>{
  window.filterType='Aluguel';
  window.sb.rpc=async name=>({data:name!=='marketplace_listings'?[]:Array.from({length:20},(_,i)=>({
   listing_id:'week-'+i,owner_id:'other',listing_type:'rental',price:799,currency:'BRL',title:'Oferta '+i,city:'Maceió',state:'AL',resort_id:'res-'+i,
   start_date:'2032-03-01',end_date:'2032-03-08'
  }))});
  await window.go('explore');
  history.pushState=()=>{throw new Error('disabled')};
 });
 await page.locator('.ss-more-stays').click();
 const sel='.explore-offer-grid .content button[data-listing="week-12"]';
 const top=await openFromResults(page,sel);
 await expect(page.locator('.offer-detail')).toBeVisible();
 await page.locator('#main > [data-page="explore"]').click();
 await expectReturn(page,sel,top,48,'Aluguel');
});

test('Explore return discards the previous account and does not revive a removed stay',async({page})=>{
 await openExploreResults(page,{member:true});
 await page.locator('.ss-more-stays').click();
 const sel='.explore-resort-grid [data-resort="res-21"]';
 await openFromResults(page,sel);
 await page.evaluate(()=>{window.resorts=window.resorts.filter(r=>r.id!=='res-21')});
 await page.locator('#main > [data-page="explore"]').click();
 await expect(page.locator('.explore-resort-grid .resort-card')).toHaveCount(32);
 await expect(page.locator(sel)).toHaveCount(0);
 await expect(page.locator('.explore-resort-grid [data-resort="res-22"]')).toBeInViewport();
 await openFromResults(page,'.explore-resort-grid [data-resort="res-22"]');
 await page.evaluate(()=>{window.user={id:'other'};window.dispatchEvent(new Event('ss-account-change'))});
 await page.locator('#main > [data-page="explore"]').click();
 await expect(page.locator('#exploresearch')).toHaveValue('');
 await expect(page.locator('[data-filter="Todos"]')).toHaveClass(/active/);
 await expect(page.locator('.explore-resort-grid .resort-card')).toHaveCount(24);
});

test('Explore return ignores detail responses that arrive after Back',async({page})=>{
 await openExploreResults(page,{member:true,width:360});
 await page.locator('.ss-more-stays').click();
 const sel='.explore-resort-grid [data-resort="res-22"]';
 await page.evaluate(()=>{
  let first=true;
  window.sb.rpc=async name=>{
   if(name==='marketplace_listings'&&first){first=false;return new Promise(done=>{window.releaseOldDetail=()=>done({data:[{listing_id:'stale'}]})})}
   return {data:[]};
  };
 });
 await page.locator(sel).click();
 await page.waitForFunction(()=>typeof window.releaseOldDetail==='function');
 await page.goBack();
 await expect(page.locator(sel)).toBeFocused();
 await page.evaluate(async()=>{
  window.releaseOldDetail();
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
 });
 await expect(page.locator('.resort-detail-card')).toHaveCount(0);
 await expect(page.locator('.explore-resort-grid .resort-card')).toHaveCount(32);
 expect(await page.evaluate(()=>window.market)).toEqual([]);
});

test('Explore return handles animated navigation and a card moved beyond its original batch',async({page})=>{
 await openExploreResults(page,{width:1280,count:66});
 await page.emulateMedia({reducedMotion:'no-preference'});
 const selector='.explore-resort-grid [data-resort="res-13"]';
 const top=await openFromResults(page,selector);
 await page.evaluate(()=>{
  const items=window.resorts.slice(),row=items.splice(13,1)[0];
  items.splice(51,0,row);window.resorts=items;
 });
 await page.locator('#main > [data-page="explore"]').evaluate(b=>{b.click();b.click()});
 await expectReturn(page,selector,top,66);
 await expect(page.locator('.ss-more-stays')).toHaveCount(0);
 await expect.poll(()=>page.evaluate(()=>history.scrollRestoration)).toBe('auto');
});

test('Explore return keeps the horizontal position of featured destinations',async({page})=>{
 await openExploreResults(page,{width:390,count:0});
 await page.evaluate(async()=>{
  window.searchText='';window.filterType='Todos';await window.go('explore');
 });
 const strip=page.locator('.ss-destinations');
 const card=strip.locator('[data-resort]').nth(5);
 await card.evaluate(b=>b.scrollIntoView({behavior:'instant',inline:'center',block:'center'}));
 await expect(card).toBeInViewport();
 const position=await card.evaluate(b=>{
  b.addEventListener('click',()=>{window.railOffset=b.parentElement.scrollLeft},{once:true});
  return b.dataset.resort;
 });
 await card.click();
 await page.locator('#main > [data-page="explore"]').click();
 await expect(strip.locator('[data-resort="'+position+'"]')).toBeFocused();
 expect(await page.evaluate(()=>window.railOffset)).toBeGreaterThan(0);
 await expect.poll(()=>strip.evaluate(el=>Math.abs(el.scrollLeft-window.railOffset))).toBeLessThan(3);
});

test('official domain is used for search, previews and public discovery', async ({ page, request }) => {
  const official = 'https://swapstay.com.br/';
  await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', official);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', official);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', official + 'apple-touch-icon.png');
  for (const path of ['robots.txt', 'sitemap.xml', 'llms.txt', '.well-known/ard.json']) {
    const response = await request.get(new URL('/' + path, baseURL).href);
    expect(response.ok()).toBe(true);
    const body = await response.text();
    expect(body).not.toContain('rent-share-preview2.pages.dev');
    expect(body).toContain(official);
    if (path === 'sitemap.xml') expect(body).toContain('<loc>' + official + '</loc>');
    if (path === 'robots.txt') expect(body).toContain('Sitemap: ' + official + 'sitemap.xml');
    if (path.endsWith('.json')) expect(JSON.parse(body).entries[0].url).toBe(official);
  }
});

test('sharing a post from another origin preserves the post and omits the current query', async ({ page }) => {
  await page.goto(new URL('/?source=test', baseURL).href, { waitUntil: 'domcontentloaded' });
  await enterPublicApp(page);
  const url = await page.evaluate(async () => {
    const screens = await window.__swapstayEnsureSecondaryScreens();
    let captured;
    Object.defineProperty(navigator, 'share', { configurable: true, value: async data => { captured = data.url; } });
    await screens.sharePost('qa-123');
    return captured;
  });
  expect(url).toBe('https://swapstay.com.br/?post=qa-123#post-qa-123');
});

test('Luma uses the official domain for offer and resort cards', async ({ page }) => {
  await page.route('**/functions/v1/swapstay-luma-visitor', route => route.fulfill({
    json: { answer: 'Confira as opções.', marketplace: { active_listings: [{ id: 'offer&1' }] },
      catalog_resorts: [{ id: 'resort+2', name: 'Resort de teste' }] }
  }));
  await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
  await enterPublicApp(page);
  await page.locator('#swapAiLauncher').click();
  await page.locator('#swapAiInput').fill('Quais as opções?');
  await page.locator('#swapAiComposer button[type="submit"]').click();
  const links = page.locator('.swap-ai-offer-link');
  await expect(links.nth(0)).toHaveAttribute('href', 'https://swapstay.com.br/?openListing=offer%261');
  await expect(links.nth(1)).toHaveAttribute('href', 'https://swapstay.com.br/?openResort=resort%2B2');
});

async function prepareExploreReload(page,{member=false,width=320}={}){
  await page.setViewportSize({width,height:765});
  await page.emulateMedia({reducedMotion:'reduce'});
  if(member) {
    // Stick to the local HTTP fixture. No account or remote token is used.
    test.skip(!offlineQA,'Local session fixture');
    await page.addInitScript(()=>{
      const id=sessionStorage.getItem('fixture-owner')||'reader';
      localStorage.setItem('sb-zefkspyjhpdcsqtyobck-auth-token',JSON.stringify({
        access_token:'local-fixture-only',refresh_token:'local-fixture-only',
        expires_at:Math.floor(Date.now()/1000)+3600,user:{id,user_metadata:{}}
      }));
    });
  }
  const rows=Array.from({length:64},(_,i)=>({id:'res-'+i,name:'Pousada '+i,city:'Maceió',state:'AL',country:'BR',is_catalog:true}));
  const headers={'access-control-allow-origin':new URL(baseURL).origin,'access-control-allow-methods':'GET, OPTIONS'};
  await page.route('**/rest/v1/resorts?*',async route=>{
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{...headers,
      'access-control-allow-headers':route.request().headers()['access-control-request-headers']||'*'}});
    return route.fulfill({json:rows,headers});
  });
  await page.goto(baseURL,{waitUntil:'domcontentloaded'});
  await enterPublicApp(page);
  await page.waitForFunction(member=>window.resorts?.length===64&&!!window.user===member,member,{timeout:6000});
  await page.evaluate(async()=>{
    window.searchText='Maceio';window.filterType='Troca';
    await window.go('explore');
  });
  await page.locator('.ss-more-stays').click();
  await expect(page.locator('.explore-resort-grid .resort-card')).toHaveCount(member?32:48);
  return rows;
}

test('Explore resume restores a guest after a tab reload with a reordered catalog',async({page})=>{
  const rows=await prepareExploreReload(page);
  const anchor=page.locator('.explore-resort-grid [data-resort="res-35"]');
  const top=await anchor.evaluate(button=>{
    button.scrollIntoView({block:'center',behavior:'instant'});
    return button.getBoundingClientRect().top;
  });
  rows.unshift({...rows[0],id:'new',name:'Pousada nova'});
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('#exploresearch')).toHaveValue('Maceio');
  await expect(page.locator('[data-filter="Troca"]')).toHaveClass(/active/);
  await expect(page.locator('.explore-resort-grid .resort-card')).toHaveCount(48);
  await expect(page.locator('.explore-resort-grid [data-resort="new"]')).toHaveCount(1);
  await expect.poll(()=>anchor.evaluate(b=>b.getBoundingClientRect().top).then(y=>Math.abs(y-top))).toBeLessThan(5);
  await expect(page.locator('#exploresearch')).not.toBeFocused();
});

test('Explore resume restores member results after reloading a detail and tapping Back',async({page})=>{
  await prepareExploreReload(page,{member:true,width:390});
  const selector='.explore-resort-grid [data-resort="res-21"]';
  const top=await openFromResults(page,selector);
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('.resort-detail-card h1')).toHaveText('Pousada 21');
  await page.locator('#main > [data-page="explore"]').click();
  await expectReturn(page,selector,top,32);
});

test('Explore resume ignores expired or future snapshots and the old unscoped search',async({page})=>{
  await prepareExploreReload(page,{member:true});
  for(const hours of [-13,1]){
    await page.evaluate(h=>{
      const key='swapstay:resume-snapshot:v1';
      window.dispatchEvent(new Event('pagehide'));
      const data=JSON.parse(sessionStorage.getItem(key));
      data.savedAt=Date.now()+3600000*h;
      sessionStorage.setItem('fixture-expired',JSON.stringify(data));
    },hours);
    // The real pagehide event saves a fresh snapshot. Age it on the next document.
    await page.addInitScript(()=>{
      const modified=sessionStorage.getItem('fixture-expired');
      if(!modified)return;
      sessionStorage.setItem('swapstay:resume-snapshot:v1',modified);
      sessionStorage.setItem('swapstay-search-text','Maceio');
      sessionStorage.removeItem('fixture-expired');
    });
    await page.reload({waitUntil:'domcontentloaded'});
    await expect(page.locator('#exploresearch')).toHaveValue('');
    await expect(page.locator('[data-filter="Todos"]')).toHaveClass(/active/);
    expect(await page.evaluate(()=>sessionStorage.getItem('swapstay-search-text'))).toBeNull();
    await page.evaluate(async()=>{window.searchText='Maceio';window.filterType='Troca';await window.go('explore')});
  }
});

test('Explore resume never reopens the previous account search or stores arbitrary form fields',async({page})=>{
  await prepareExploreReload(page,{member:true});
  const snapshot=await page.evaluate(()=>{
    document.querySelector('#main').insertAdjacentHTML('beforeend','<input id="custom" value="private-fixture">');
    window.dispatchEvent(new Event('pagehide'));
    sessionStorage.setItem('fixture-owner','second-reader');
    return sessionStorage.getItem('swapstay:resume-snapshot:v1');
  });
  expect(snapshot).toContain('Maceio');
  expect(snapshot).not.toContain('private-fixture');
  expect(snapshot).not.toContain('Pousada');
  expect(snapshot).not.toContain('selector');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.user?.id==='second-reader');
  await enterPublicApp(page);
  await page.evaluate(()=>window.go('explore'));
  await expect(page.locator('#exploresearch')).toHaveValue('');
  await expect(page.locator('[data-filter="Todos"]')).toHaveClass(/active/);
  expect(await page.evaluate(()=>JSON.stringify(sessionStorage))).not.toContain('Maceio');
});

test('Explore resume gives a direct resort link priority over a previous guest search',async({page})=>{
  await prepareExploreReload(page);
  await page.goto(new URL('/?openResort=res-11',baseURL).href,{waitUntil:'domcontentloaded'});
  await expect(page.locator('.resort-detail-card h1')).toHaveText('Pousada 11');
  await expect(page.locator('#exploresearch')).toHaveCount(0);
});

test('Explore resume keeps the applied filters separate from unfinished edits',async({page})=>{
  await page.addInitScript(()=>{
    document.addEventListener('DOMContentLoaded',()=>{
      document.querySelector('meta[name="swapstay-services"]').content+=' stay_categories';
    });
  });
  await page.route('**/rest/v1/stay_categories?*',route=>{
    const headers={'access-control-allow-origin':new URL(baseURL).origin,'access-control-allow-methods':'GET, OPTIONS',
      'access-control-allow-headers':route.request().headers()['access-control-request-headers']||'*'};
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    return route.fulfill({headers,json:[{code:'apartment',pt:'Apartamento'}]});
  });
  await prepareExploreReload(page,{member:true});
  const form=page.locator('#stay-filters');
  await page.locator('.stay-filter summary').click();
  await form.locator('[name="people"]').fill('3');
  await form.locator('[name="kind"]').selectOption('apartment');
  await form.locator('[type="submit"]').click();
  await expect(form).toBeHidden();
  await page.locator('.stay-filter summary').click();
  await form.locator('[name="people"]').fill('5');
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(form).toBeVisible();
  await expect(form.locator('[name="people"]')).toHaveValue('5');
  await expect(form.locator('[name="kind"]')).toHaveValue('apartment');
  await expect(page.locator('[data-filter="Troca"]')).toHaveClass(/active/);
  await page.evaluate(()=>window.go('explore'));
  await expect(form.locator('[name="people"]')).toHaveValue('3');
});

test('Explore resume preserves a pending search without replaying stale results or stealing focus',async({page})=>{
  await prepareExploreReload(page);
  await page.locator('#exploresearch').fill('Paris');
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('#exploresearch')).toHaveValue('Paris');
  await expect(page.locator('[data-filter="Troca"]')).toHaveClass(/active/);
  await expect(page.locator('.explore-resort-grid [data-resort="res-0"]')).toHaveCount(0);
  await expect(page.locator('#exploresearch')).not.toBeFocused();
  await page.locator('#exploreclear2').or(page.locator('#exploreclear')).first().click();
  await expect(page.locator('#exploresearch')).toHaveValue('');
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('#exploresearch')).toHaveValue('');
});

test('Explore resume uses cached directory entries when the mobile connection stalls',async({page})=>{
  const rows=await prepareExploreReload(page);
  await page.evaluate(rows=>{
    localStorage.setItem('swapstay:public-resort-catalog:v3',JSON.stringify({rows,savedAt:Date.now()}));
  },rows);
  let release;
  const paused=new Promise(resolve=>{release=resolve});
  await page.route('**/rest/v1/resorts?*',async route=>{
    if(route.request().method()==='OPTIONS')return route.fallback();
    await paused;
    return route.abort().catch(()=>{});
  });
  try {
    await page.reload({waitUntil:'domcontentloaded'});
    await expect(page.locator('.explore-resort-grid .resort-card')).toHaveCount(48,{timeout:7000});
    await expect(page.locator('#exploresearch')).toHaveValue('Maceio');
  } finally {release()}
});

test('Explore resume yields to navigation while the public catalog is still loading',async({page})=>{
  await prepareExploreReload(page);
  let release,started;
  const paused=new Promise(resolve=>{release=resolve});
  const pending=new Promise(resolve=>{started=resolve});
  await page.route('**/rest/v1/resorts?*',async route=>{
    if(route.request().method()==='OPTIONS')return route.fallback();
    started();await paused;return route.fallback();
  });
  try {
    await page.reload({waitUntil:'domcontentloaded'});
    await pending;
    await page.evaluate(()=>window.go('help'));
    await expect(page.locator('#helpSearch')).toBeVisible();
  } finally {release()}
  await page.waitForFunction(()=>window.resorts?.length===64);
  await expect(page.locator('#helpSearch')).toBeVisible();
  await expect(page.locator('#exploresearch')).toHaveCount(0);
});

test('Explore public link opens results on launch and from another screen, then permits reload',async({page})=>{
  await page.goto(new URL('/#explore',baseURL).href,{waitUntil:'domcontentloaded'});
  await expect(page.locator('#exploresearch')).toBeVisible();
  await page.evaluate(()=>window.go('help'));
  await expect(page.locator('#helpSearch')).toBeVisible();
  await page.evaluate(()=>{location.hash='explore'});
  await expect(page.locator('#exploresearch')).toBeVisible();
  await page.locator('[data-filter="Aluguel"]').click();
  await expect(page.locator('[data-filter="Aluguel"]')).toHaveClass(/active/);
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('[data-filter="Aluguel"]')).toHaveClass(/active/);
});

test('Explore public link on a new document takes priority over the previous member screen',async({page})=>{
  await prepareExploreReload(page,{member:true});
  await page.evaluate(()=>window.go('help'));
  await page.goto(new URL('/?source=directory#explore',baseURL).href,{waitUntil:'domcontentloaded'});
  await expect(page.locator('#exploresearch')).toHaveValue('');
  await expect(page.locator('[data-filter="Todos"]')).toHaveClass(/active/);
  await expect(page.locator('#helpSearch')).toHaveCount(0);
});

test('Explore interrupted connection offers one retry and restores the latest results',async({page})=>{
  let disconnected=true,reads=0,hosts=0;
  await page.route('**/rest/v1/resorts?*',route=>{
    if(route.request().method()==='OPTIONS')return route.fallback();
    reads++;
    return disconnected?route.abort('internetdisconnected'):route.fallback();
  });
  await page.route('**/rest/v1/host_properties?*',route=>{
    if(route.request().method()==='OPTIONS')return route.fallback();
    hosts++;
    return disconnected?route.abort('internetdisconnected'):route.fallback();
  });
  await page.goto(new URL('/#explore',baseURL).href,{waitUntil:'domcontentloaded'});
  const retry=page.locator('#exploreRetryCatalog');
  await expect(retry).toBeVisible();
  await expect(page.locator('#exploreRetryHosts')).toBeVisible();
  expect([reads,hosts]).toEqual([1,1]);
  await expect(page.locator('.explore-resort-grid .resort-card').first()).toBeVisible();
  await expect(page.locator('.explore-offer-grid .market-card')).toHaveCount(0);
  await retry.click();
  await expect(page.locator('#exploreCatalogStatus [role="status"]')).toContainText('Confira sua conexão');
  await expect(retry).toBeEnabled();
  expect(reads).toBe(2);
  await page.locator('#exploresearch').fill('Aquiraz');
  await page.locator('#exploresearch').press('Tab');
  await expect(page.locator('.explore-resort-grid .resort-card')).toHaveCount(0);
  disconnected=false;
  await retry.evaluate(b=>{b.click();b.click()});
  await expect(retry).toHaveCount(0);
  await expect(page.locator('#exploreRetryHosts')).toHaveCount(0);
  await expect(page.locator('#exploresearch')).toHaveValue('Aquiraz');
  await expect(page.locator('.explore-resort-grid')).toContainText('Beach Park');
  expect(reads).toBe(3);
});

test('Explore interrupted connection keeps the cached view and ignores a late retry after navigation',async({page})=>{
  const rows=await prepareExploreReload(page);
  await page.evaluate(rows=>{
    localStorage.setItem('swapstay:public-resort-catalog:v3',JSON.stringify({rows,savedAt:Date.now()}));
  },rows);
  let count=0,release,started;
  const paused=new Promise(resolve=>{release=resolve});
  const pending=new Promise(resolve=>{started=resolve});
  await page.route('**/rest/v1/resorts?*',async route=>{
    if(route.request().method()==='OPTIONS')return route.fallback();
    if(++count===1)return route.abort('internetdisconnected');
    started();await paused;return route.fallback();
  });
  await page.reload({waitUntil:'domcontentloaded'});
  const retry=page.locator('#exploreRetryCatalog');
  await expect(retry).toBeVisible();
  await expect(page.locator('.explore-resort-grid .resort-card')).toHaveCount(48);
  const finished=page.waitForResponse(r=>r.url().includes('/rest/v1/resorts?')&&r.request().method()==='GET');
  try {
    await retry.click();
    await pending;
    await expect(retry).toBeDisabled();
    await page.evaluate(()=>window.go('help'));
  } finally {release()}
  await finished;
  await page.waitForFunction(()=>!window.catalogUnavailable);
  await expect(page.locator('#helpSearch')).toBeVisible();
  await expect(page.locator('#exploresearch')).toHaveCount(0);
  expect(count).toBe(2);
});

async function installEvent(page){
  await page.evaluate(()=>{
    const event=new Event('beforeinstallprompt',{cancelable:true});
    window.promptCount=0;
    event.prompt=async()=>{window.promptCount++};
    event.userChoice=new Promise(resolve=>{window.finishInstall=outcome=>resolve({outcome})});
    window.dispatchEvent(event);
  });
  await expect(page.locator('#swapstay-install-invite')).toBeVisible({timeout:7000});
}

test('install flow consumes one native event even after two rapid touches or a second entry point',async({page})=>{
  await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
  await installEvent(page);
  await page.evaluate(()=>{
    const b=document.querySelector('[data-install-action]');b.click();b.click();
  });
  expect(await page.evaluate(()=>window.promptCount)).toBe(1);
  await page.evaluate(()=>window.finishInstall('dismissed'));
  await expect(page.locator('#swapstay-install-invite')).toHaveCount(0);
  await page.locator('#installAppBtn').click();
  await expect(page.locator('#modalroot .install-guide-card')).toBeVisible();
  await expect(page.locator('[data-run-install]')).toHaveCount(0);
  expect(await page.evaluate(()=>window.promptCount)).toBe(1);
});

test('install flow switches from guide to installed state without keeping an invitation',async({page})=>{
  await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
  await installEvent(page);
  await page.locator('#installAppBtn').click();
  await expect(page.locator('[data-run-install]')).toBeVisible();
  await expect(page.locator('#swapstay-install-invite')).toHaveCount(0);
  await page.locator('[data-run-install]').click();
  await page.evaluate(()=>{window.finishInstall('accepted');window.dispatchEvent(new Event('appinstalled'))});
  await expect(page.locator('#installAppBtn')).toBeHidden();
  await expect(page.locator('#modalroot [role=dialog]')).toHaveCount(0);
  expect(await page.evaluate(()=>window.promptCount)).toBe(1);
});

test('install flow recognizes iPad desktop mode before asking for permission',async({page})=>{
  await pushFixture(page);
  await page.evaluate(async()=>{
    Object.defineProperty(navigator,'userAgent',{configurable:true,value:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) Safari/605.1'});
    Object.defineProperty(navigator,'maxTouchPoints',{configurable:true,value:5});
    await window.go('notifications');
  });
  await page.locator('.device-push [data-install-app]').click();
  await expect(page.locator('#modalroot .install-guide-card')).toContainText('Adicionar à Tela de Início');
  await expect(page.locator('#modalroot')).not.toContainText('Computador');
  expect(await page.evaluate(()=>window.pushFixture.prompts)).toBe(0);
});

test('device push rechecks this phone on resume even when permission is unchanged',async({page})=>{
  await pushFixture(page);
  const panel=page.locator('.device-push');
  await expect(panel).toHaveAttribute('data-state','active');
  for(const [change,expected] of [[{expired:true},'expired'],[{expired:false,saved:false},'missing'],
    [{saved:true,enabled:false},'paused'],[{enabled:true},'active']]){
    await page.evaluate(patch=>{
      Object.assign(window.pushFixture,patch);
      document.dispatchEvent(new Event('visibilitychange'));
    },change);
    await expect(panel).toHaveAttribute('data-state',expected);
  }
  expect(await page.evaluate(()=>[window.pushFixture.prompts,window.pushFixture.api])).toEqual([0,[]]);
});

test('device push shows a missing enrollment when permission succeeded but registration failed',async({page})=>{
  await pushFixture(page);
  await page.evaluate(async()=>{
    Object.assign(window.pushFixture,{permission:'default',saved:false,attached:false,rejectRegistration:true});
    await window.go('notifications');
  });
  const panel=page.locator('.device-push');
  await expect(panel).toHaveAttribute('data-state','permission');
  await panel.locator('[data-enablepush]').click();
  await expect(panel).toHaveAttribute('data-state','missing');
  await expect(panel.locator('[data-local-display]')).toHaveCount(0);
  await page.evaluate(()=>window.pushFixture.rejectRegistration=false);
  await panel.locator('[data-enablepush]').click();
  await expect(panel).toHaveAttribute('data-state','active');
  expect(await page.evaluate(()=>window.pushFixture.prompts)).toBe(1);
});

test('install flow on standalone iOS hides installation and waits for the notification gesture',async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'standalone',{configurable:true,value:true});
    Object.defineProperty(navigator,'userAgent',{configurable:true,value:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)'});
  });
  await pushFixture(page);
  await expect(page.locator('#installAppBtn')).toBeHidden();
  await page.evaluate(async()=>{
    Object.assign(window.pushFixture,{permission:'default',attached:false,saved:false});
    window.dispatchEvent(new Event('beforeinstallprompt',{cancelable:true}));
    await window.go('notifications');
  });
  const panel=page.locator('.device-push');
  await expect(panel).toHaveAttribute('data-state','permission');
  expect(await page.evaluate(()=>window.pushFixture.prompts)).toBe(0);
  await panel.locator('[data-enablepush]').click();
  await expect(panel).toHaveAttribute('data-state','active');
  expect(await page.evaluate(()=>window.pushFixture.prompts)).toBe(1);
  await expect(page.locator('#swapstay-install-invite')).toHaveCount(0);
});

test('install flow on iPhone explains activation from home in the selected language',async({page})=>{
  await pushFixture(page);
  await page.setViewportSize({width:320,height:640});
  await page.evaluate(async()=>{
    Object.defineProperty(navigator,'userAgent',{configurable:true,value:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)'});
    window.appLanguage='es';
    await window.go('home');
  });
  const action=page.locator('.home-clubs-welcome [data-install-app]');
  await expect(action).toHaveText('Cómo instalar');
  await action.click();
  const dialog=page.locator('#modalroot [role=dialog]');
  await expect(dialog).toContainText('Añadir a pantalla de inicio');
  await expect(dialog).toContainText('Notificaciones');
  expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  expect(await page.evaluate(()=>window.pushFixture.prompts)).toBe(0);
});

test('install flow on Android offers manual steps if the browser prompt cannot open',async({page})=>{
  await page.setViewportSize({width:360,height:700});
  await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'userAgent',{configurable:true,value:'Mozilla/5.0 (Linux; Android 14)'});
    const event=new Event('beforeinstallprompt',{cancelable:true});
    event.prompt=async()=>{throw Error('unavailable')};
    window.dispatchEvent(event);
  });
  await page.locator('#swapstay-install-invite [data-install-action]').click({timeout:7000});
  const dialog=page.locator('#modalroot [role=dialog]');
  await expect(dialog).toContainText('Adicionar à tela inicial');
  await expect(dialog).not.toContainText('iPhone');
  await expect(dialog.locator('[data-run-install]')).toHaveCount(0);
  await expect(page.locator('#installAppBtn')).toBeEnabled();
});

// Use the shipped Auth SDK and a loopback fixture. Never send an email or edit a real account.
const resetFragment='#access_token=fixture-only&refresh_token=fixture-local&expires_in=3600&token_type=bearer&type=recovery';
async function recoveryFixture(page,{invalid=false,language='pt',existing=false,slow=false,legacy=false}={}){
 test.skip(!offlineQA,'Requires a local callback fixture');
 const state={updates:0,logouts:[],rest:0};
 const account={id:'reader-28',email:'reader@example.invalid',user_metadata:{}};
 const origin=legacy?'https://rent-share-preview2.pages.dev':new URL(baseURL).origin;
 await page.setViewportSize({width:320,height:640});
 await page.addInitScript(({language,existing})=>{
  localStorage.setItem('swapstay-language',language);
  if(existing)localStorage.setItem('sb-zefkspyjhpdcsqtyobck-auth-token',JSON.stringify({
   access_token:'local-fixture-only',refresh_token:'local-fixture-only',
   expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'prior-user',user_metadata:{}}
  }));
 },{language,existing});
 if(legacy){
  await page.route(origin+'/**',async route=>{
   const u=new URL(route.request().url());
   const target=new URL(u.pathname+u.search,baseURL);
   if(target.origin!==new URL(baseURL).origin)return route.abort();
   const response=await page.request.get(target.href,{maxRedirects:0});
   return route.fulfill({response});
  });
 }
 await page.route('**/rest/v1/**',route=>{state.rest++;return route.fallback()});
 await page.route('**/auth/v1/**',async route=>{
  const r=route.request(),url=new URL(r.url());
  const headers={'access-control-allow-origin':origin,'access-control-allow-methods':'GET, PUT, POST, OPTIONS',
   'access-control-allow-headers':r.headers()['access-control-request-headers']||'*'};
  if(r.method()==='OPTIONS')return route.fulfill({status:204,headers});
  if(url.pathname.endsWith('/logout')){
   state.logouts.push(url.searchParams.get('scope'));
   if(state.failLogout)return route.fulfill({status:400,headers,json:{message:'offline fixture'}});
   return route.fulfill({status:204,headers});
  }
  if(!url.pathname.endsWith('/user'))return route.fallback();
  if(invalid)return route.fulfill({status:401,headers,json:{message:'fixture invalid'}});
  if(r.method()==='PUT'){
   state.updates++;
   if(state.interrupted)return route.abort('internetdisconnected');
   if(slow)await new Promise(resolve=>setTimeout(resolve,260));
   if(state.reject)return route.fulfill({status:422,headers:{...headers,'x-supabase-api-version':'2024-01-01','access-control-expose-headers':'x-supabase-api-version'},json:{code:'same_password',message:'raw service error'}});
  }
  return route.fulfill({headers,json:account});
 });
 await page.goto(origin+'/'+resetFragment,{waitUntil:'domcontentloaded'});
 return state;
}
test('password recovery takes priority over startup and submits once on mobile',async({page})=>{
 const state=await recoveryFixture(page,{slow:true});
 const form=page.locator('#recoverywrap'),pass=page.locator('#newpassword');
 await expect(form).toBeVisible();
 await expect(page.locator('#brandIntro')).toHaveCount(0);
 await expect(page.locator('#authform')).toBeHidden();
 await expect(page.locator('#app')).toBeHidden();
 await expect(pass).toBeFocused();
 await expect(page.locator('#savepassword')).toBeInViewport({ratio:0.99});
 expect(await page.evaluate(()=>location.hash||location.search)).toBe('');
 expect(await form.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
 expect(state.rest).toBe(0);
 await pass.fill('short');
 await pass.press('Enter');
 await expect(page.locator('#authmsg')).toContainText('8');
 expect(state.updates).toBe(0);
 await pass.fill('LocalTest28!');
 await pass.press('Enter');
 await form.evaluate(el=>el.requestSubmit());
 await expect(page.locator('#auth')).toBeHidden();
 await enterPublicApp(page);
 expect(state.updates).toBe(1);
 expect(state.logouts).toEqual([]);
 await expect(pass).toHaveValue('');
});
test('recovery rejects incomplete or refused links without reusing another session',async({page})=>{
 const state=await recoveryFixture(page,{invalid:true,existing:true});
 await expect(page.locator('#authmsg')).toBeVisible();
 await expect(page.locator('#authmsg')).toContainText(/link/i);
 await expect(page.locator('#newpassword')).toBeHidden();
 expect(await page.evaluate(()=>location.hash)).toBe('');
 expect(state.updates).toBe(0);
 expect(state.rest).toBe(0);
 expect(state.logouts).toEqual([]);
 await page.locator('#closeauth').click();
 await expect(page.locator('#auth')).toBeHidden();
 await expect.poll(()=>state.rest).toBeGreaterThan(0);
});
test('recovery explains an expired link without repeating service details',async({page})=>{
 await page.goto(baseURL+'/#error=access_denied&error_code=otp_expired&error_description=raw+service+error');
 await expect(page.locator('#authmsg')).toContainText(/Esqueci minha senha/i);
 await expect(page.locator('#authmsg')).not.toContainText('raw service error');
 await expect(page.locator('#forgot')).toBeEnabled();
 await expect(page.locator('#newpassword')).toBeHidden();
 expect(await page.evaluate(()=>location.hash)).toBe('');
});
test('recovery retries a refused password and supports the Spanish interface',async({page})=>{
 const state=await recoveryFixture(page,{language:'es'});
 state.reject=true;
 await expect(page.locator('#savepassword')).toHaveText('Guardar contraseña');
 await page.locator('#newpassword').fill('LocalTest28!');
 await page.locator('#savepassword').click();
 await expect(page.locator('#authmsg')).toContainText(/diferente/);
 await expect(page.locator('#savepassword')).toBeEnabled();
 state.reject=false;
 await page.locator('#newpassword').fill('LocalTest29!');
 await page.locator('#savepassword').click();
 await expect(page.locator('#auth')).toBeHidden();
 expect(state.updates).toBe(2);
});
test('recovery cancellation clears the form and signs out this session only',async({page})=>{
 const state=await recoveryFixture(page,{language:'en'});
 await expect(page.locator('#savepassword')).toHaveText('Save password');
 await page.locator('#newpassword').fill('LocalTest28!');
 await page.keyboard.press('Escape');
 await expect(page.locator('#authform')).toBeVisible();
 await expect(page.locator('#newpassword')).toHaveValue('');
 expect(state.updates).toBe(0);
 expect(state.logouts).toEqual(['local']);
});
test('recovery aborts if the signed-in account has changed',async({page})=>{
 const state=await recoveryFixture(page);
 await expect(page.locator('#newpassword')).toBeVisible();
 await page.evaluate(()=>{
  window.sb.auth.getSession=async()=>({data:{session:{user:{id:'other-account'}}}});
 });
 await page.locator('#newpassword').fill('LocalTest28!');
 await page.locator('#savepassword').click();
 await expect(page.locator('#newpassword')).toBeHidden();
 expect(state.updates).toBe(0);
 expect(state.logouts).toEqual([]);
});
test('recovery on the prior site returns to the official login without forwarding credentials',async({page})=>{
 const requests=[];
 await page.route('https://swapstay.com.br/**',async route=>{
  requests.push(route.request().url());
  return route.fulfill({contentType:'text/html',body:'<title>SwapStay QA</title>'});
 });
 const state=await recoveryFixture(page,{legacy:true});
 await expect(page.locator('#newpassword')).toBeVisible();
 await page.locator('#newpassword').fill('LocalTest28!');
 await page.locator('#savepassword').click();
 await expect(page).toHaveURL('https://swapstay.com.br/?login=1');
 expect(requests).toEqual(['https://swapstay.com.br/?login=1']);
 expect(state.updates).toBe(1);
 expect(state.logouts).toEqual(['local']);
});
test('recovery can retry after losing the network and fits landscape phones',async({page})=>{
 const state=await recoveryFixture(page);
 await page.setViewportSize({width:568,height:320});
 await expect(page.locator('#savepassword')).toBeInViewport({ratio:0.99});
 expect(await page.locator('#auth').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
 state.interrupted=true;
 await page.locator('#newpassword').fill('LocalTest28!');
 await page.locator('#savepassword').click();
 await expect(page.locator('#authmsg')).toContainText(/Não foi possível salvar|conexão/);
 await expect(page.locator('#savepassword')).toBeEnabled();
 expect(state.updates).toBe(1);
 state.interrupted=false;
 await page.locator('#savepassword').click();
 await expect(page.locator('#auth')).toBeHidden();
 expect(state.updates).toBe(2);
});
test('recovery lets the user return to login when sign-out is local but the server is unavailable',async({page})=>{
 const state=await recoveryFixture(page);
 state.failLogout=true;
 await expect(page.locator('#newpassword')).toBeVisible();
 await page.locator('#closeauth').click();
 await expect(page.locator('#authform')).toBeVisible();
 await expect(page.locator('#newpassword')).toBeHidden();
 expect(state.updates).toBe(0);
 expect(state.logouts).toEqual(['local']);
});

// Loopback fixtures exercise the bundled Auth client without contacting the real service.
const tabAuthKey='sb-zefkspyjhpdcsqtyobck-auth-token';
async function openSessionTab(page){
 test.skip(!offlineQA,'Local sessions only');
 await page.setViewportSize({width:390,height:780});
 await page.addInitScript(key=>{
  if(sessionStorage.getItem('seeded-tab'))return;
  sessionStorage.setItem('seeded-tab','yes');
  localStorage.setItem(key,JSON.stringify({access_token:'local-access',refresh_token:'local-refresh',
   expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'reader-a',user_metadata:{}}}));
 },tabAuthKey);
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});
 await enterPublicApp(page);
 await page.waitForFunction(()=>window.user?.id==='reader-a'&&!!document.querySelector('#main [data-page]')&&document.querySelector('#signout:not(.hidden)'));
 await page.evaluate(async()=>{
  await window.boot();
  window.page='chatroom';
  document.querySelector('#main').innerHTML='<input id="private-draft" value="local draft">';
  sessionStorage.setItem('swapstay-active-chat','previous-chat');
  sessionStorage.setItem('swapstay-current-page','chatroom');
  sessionStorage.setItem('swapstay_luma_visitor_history','previous-history');
 });
}
async function tabVisibility(page,hidden){
 await page.evaluate(hidden=>{
  Object.defineProperty(document,'hidden',{configurable:true,value:hidden});
  Object.defineProperty(document,'visibilityState',{configurable:true,value:hidden?'hidden':'visible'});
  document.dispatchEvent(new Event('visibilitychange'));
 },hidden);
}
test('session resume keeps the same draft on a repeated sign-in notification',async({page})=>{
 await openSessionTab(page);
 await page.route('**/auth/v1/token**',async route=>{
  const r=route.request(),headers={'access-control-allow-origin':new URL(baseURL).origin,'access-control-allow-methods':'POST, OPTIONS',
   'access-control-allow-headers':r.headers()['access-control-request-headers']||'*'};
  if(r.method()==='OPTIONS')return route.fulfill({status:204,headers});
  return route.fulfill({headers,json:{access_token:'second-local',refresh_token:'local-refresh',expires_in:3600,token_type:'bearer',user:{id:'reader-a',user_metadata:{}}}});
 });
 const id=await page.evaluate(async()=>{
  const {data}=await window.sb.auth.signInWithPassword({email:'a@example.invalid',password:'FakeSignIn29!'});
  return data.user?.id;
 });
 expect(id).toBe('reader-a');
 await expect(page.locator('#private-draft')).toHaveValue('local draft');
 await expect(page.locator('#private-draft')).toBeVisible();
});
test('session resume checks a suspended tab before displaying its private UI and keeps live fields',async({page})=>{
 await openSessionTab(page);
 await page.evaluate(()=>{
  window.savedSessionReader=window.sb.auth.getSession.bind(window.sb.auth);
  window.sb.auth.getSession=()=>new Promise(resolve=>{window.resumeRead=()=>resolve({data:{session:{user:{id:'reader-a'}}}})});
 });
 await tabVisibility(page,true);
 await tabVisibility(page,false);
 await expect(page.locator('#private-draft')).toBeHidden();
 await page.waitForFunction(()=>!!window.resumeRead);
 await page.evaluate(()=>{window.sb.auth.getSession=window.savedSessionReader;window.resumeRead()});
 await expect(page.locator('#private-draft')).toBeVisible();
 await expect(page.locator('#private-draft')).toHaveValue('local draft');
 expect(await page.evaluate(()=>sessionStorage.getItem('swapstay-active-chat'))).toBe('previous-chat');
});
for(const next of ['reader-b',null])test('session resume detects a missed account event in a second tab '+(next||'logout'),async({page,context})=>{
 await openSessionTab(page);
 const second=await context.newPage();await allowLocalSupabaseCors(second);
 await second.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(second);
 await tabVisibility(page,true);
 await second.evaluate(({key,next})=>{
  if(!next)localStorage.removeItem(key);
  else localStorage.setItem(key,JSON.stringify({access_token:'other-local',refresh_token:'local-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:next,user_metadata:{}}}));
 },{key:tabAuthKey,next});
 await tabVisibility(page,false);
 await expect(page.locator('#private-draft')).toBeHidden();
 if(next)await page.waitForFunction(id=>window.user?.id===id,next,{timeout:6000});
 else await expect(page.locator('#authform')).toBeVisible();
 const state=await page.evaluate(()=>[window.user?.id||null,sessionStorage.getItem('swapstay-active-chat'),sessionStorage.getItem('swapstay_luma_visitor_history')]);
 expect(state).toEqual([next,null,null]);
});
test('session resume after browser Back validates the account without reloading the page',async({page})=>{
 await openSessionTab(page);
 await page.evaluate(()=>{
  window.sessionReads=0;
  window.sb.auth.getSession=async()=>{window.sessionReads++;return {data:{session:{user:{id:'reader-a'}}}}};
  window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
  window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
 });
 await page.waitForFunction(()=>window.sessionReads>0,null,{timeout:3000});
 await expect(page.locator('#private-draft')).toHaveValue('local draft');
 await expect(page.locator('#private-draft')).toBeVisible();
});
test('session resume recovers from a failed session read without logging the user out',async({page})=>{
 await openSessionTab(page);
 await page.evaluate(()=>{
  window.savedSessionReader=window.sb.auth.getSession.bind(window.sb.auth);
  window.sb.auth.getSession=async()=>({data:{session:null},error:{message:'offline fixture'}});
 });
 await tabVisibility(page,true);await tabVisibility(page,false);
 await expect(page.locator('#private-draft')).toBeHidden();
 await expect(page.locator('#resumeSessionRetry')).toBeVisible();
 await page.evaluate(()=>{window.sb.auth.getSession=window.savedSessionReader});
 await page.locator('#resumeSessionRetry').click();
 await expect(page.locator('#private-draft')).toBeVisible();
 await expect(page.locator('#private-draft')).toHaveValue('local draft');
});
test('session resume snapshots omit contact fields, payment details and private drafts',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 const fields=await page.evaluate(()=>{
  window.page='community';
  document.querySelector('#main').innerHTML='<input id="destination" value="Recife"><input type="email" name="address" value="fixture@example.invalid"><input type="tel" name="contact" value="private"><input id="number" autocomplete="cc-number" value="private"><textarea id="quickpost">private</textarea>';
  window.dispatchEvent(new Event('pagehide'));
  return JSON.parse(sessionStorage.getItem('swapstay:resume-snapshot:v1')).fields.map(x=>x.id||x.name);
 });
 expect(fields).toEqual(['destination']);
});
test('session resume ignores a delayed read from an earlier foreground cycle',async({page})=>{
 await openSessionTab(page);
 await page.evaluate(()=>{
  // Only delay the two foreground checks. Background tasks use the same Auth client.
  window.readers=[];
  const auth=window.sb.auth,original=auth.getSession;
  try{
   for(const hidden of [true,false,true,false]){
    Object.defineProperty(document,'hidden',{configurable:true,value:hidden});
    Object.defineProperty(document,'visibilityState',{configurable:true,value:hidden?'hidden':'visible'});
    auth.getSession=hidden?original:()=>new Promise(resolve=>window.readers.push(resolve));
    document.dispatchEvent(new Event('visibilitychange'));
   }
  }finally{auth.getSession=original}
 });
 expect(await page.evaluate(()=>window.readers.length)).toBe(2);
 await page.evaluate(()=>window.readers[0]({data:{session:{user:{id:'reader-a'}}}}));
 await expect(page.locator('#private-draft')).toBeHidden();
 await page.evaluate(()=>window.readers[1]({data:{session:{user:{id:'reader-a'}}}}));
 await expect(page.locator('#private-draft')).toHaveValue('local draft');
 await expect(page.locator('#private-draft')).toBeVisible();
});
test('session resume gets a fresh login in both tabs after signing out locally',async({page,context})=>{
 await openSessionTab(page);
 const second=await context.newPage();await allowLocalSupabaseCors(second);
 await second.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(second);
 await second.waitForFunction(()=>window.user?.id==='reader-a');
 await second.evaluate(()=>{
  document.querySelector('#main').innerHTML='<input id="other-draft" value="second tab">';
  sessionStorage.setItem('swapstay-active-chat','other-chat');
 });
 await page.evaluate(()=>{void window.signOut()});
 for(const current of [page,second]){
  await expect(current.locator('#authform')).toBeVisible({timeout:9000});
  await expect(current.locator('#private-draft,#other-draft')).toHaveCount(0);
  expect(await current.evaluate(key=>[localStorage.getItem(key),sessionStorage.getItem('swapstay-active-chat')],tabAuthKey)).toEqual([null,null]);
 }
});

async function prepareProfileHandoff(page,waitFor){
  test.skip(!offlineQA,'Local profile services');
  await page.setViewportSize({width:360,height:760});
  await page.goto(baseURL,{waitUntil:'domcontentloaded'});
  await enterPublicApp(page);
  await expect(page.locator('#homeSearchInput')).toBeVisible();
  await page.evaluate(waitFor=>{
    const me='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
    const ana='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const bia='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const clara='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
    window.user={id:me};
    window.profile={id:me,username:'viajante',cpf_registered:true};
    let release;
    const gate=new Promise(done=>{release=done});
    const f=window.handoff={me,ana,bia,clara,release,writes:[],blocked:false,settled:false};
    const person=id=>({id,username:id===ana?'ana':id===bia?'bia':'clara',full_name:id===ana?'Ana':id===bia?'Bia':'Clara'});
    const wait=async kind=>{
      if(waitFor===kind&&!f.blocked){f.blocked=true;await gate;f.settled=true}
    };
    window.sb.rpc=async()=>({data:null,error:null});
    window.sb.from=table=>{
      const filter={};
      let ids=[],head=false;
      const q={
        select:(fields,options)=>{head=options?.head;return q},
        eq:(k,v)=>{filter[k]=v;return q},in:(k,v)=>{ids=v;return q},
        gt:()=>q,order:()=>q,limit:()=>q,range:()=>q,
        maybeSingle:async()=>{
          if(['profiles','profile_directory'].includes(table)&&filter.id===ana)await wait('profile');
          return {error:null,data:['profiles','profile_directory'].includes(table)?person(filter.id):null};
        },
        insert:async row=>{if(table==='follows'){f.writes.push(row);await wait('follow')}return {error:null}},
        then:async done=>{
          let data=[];
          if(table==='follows'&&!head&&filter.following_id===ana)data=[{follower_id:clara}];
          if(table==='follows'&&!head&&filter.follower_id===ana)data=[{following_id:bia}];
          if(['profiles','profile_directory'].includes(table)&&ids.length){if(ids.includes(clara))await wait('people');data=ids.map(person)}
          if(table==='posts'&&filter.author_id===ana&&waitFor==='media')data=[{id:'post1',content:'Memórias'}];
          if(table==='post_media')await wait('media');
          done({data,error:null,count:1});
        }
      };
      return q;
    };
  },waitFor);
}

for(const stage of ['profile','media']){
  test('profile handoff keeps the latest traveler on a late '+stage+' response',async({page})=>{
    await prepareProfileHandoff(page,stage);
    await page.evaluate(()=>{handoff.first=window.publicProfileModal(handoff.ana)});
    await page.waitForFunction(()=>handoff.blocked);
    await page.evaluate(()=>window.publicProfileModal(handoff.bia));
    await expect(page.locator('.public-profile-handle')).toHaveText('@bia');
    await page.evaluate(()=>{handoff.release();return handoff.first});
    await expect(page.locator('.public-profile-handle')).toHaveText('@bia');
    expect(await page.evaluate(()=>sessionStorage.getItem('swapstay-public-profile')===handoff.bia)).toBe(true);
  });
}

for(const change of ['route','account']){
  test('profile handoff discards a pending profile after changing '+change,async({page})=>{
    await prepareProfileHandoff(page,'profile');
    await page.evaluate(()=>{handoff.first=window.publicProfileModal(handoff.ana)});
    await page.waitForFunction(()=>handoff.blocked);
    await page.evaluate(async change=>{
      if(change==='route')await window.go('help');
      else window.user={id:handoff.bia};
      handoff.release();await handoff.first;
    },change);
    await expect(page.locator('.public-profile-handle')).toHaveCount(0);
    expect(await page.evaluate(()=>sessionStorage.getItem('swapstay-public-profile'))).toBeNull();
  });
}

test('profile handoff ignores a connection list for the previous account',async({page})=>{
  await prepareProfileHandoff(page,'people');
  await page.evaluate(()=>window.publicProfileModal(handoff.ana));
  await page.locator('.public-profile-stats [role=button]').first().click();
  await page.waitForFunction(()=>handoff.blocked);
  await page.evaluate(()=>{window.user={id:handoff.bia};handoff.release()});
  await page.waitForFunction(()=>handoff.settled);
  await expect(page.locator('#ssPeople .ss-person')).toHaveCount(0);
});

test('profile handoff keeps the selected connections tab and opens the chosen traveler',async({page})=>{
  await prepareProfileHandoff(page,'people');
  await page.evaluate(()=>window.publicProfileModal(handoff.ana));
  await page.locator('.public-profile-stats [role=button]').first().click();
  await page.waitForFunction(()=>handoff.blocked);
  await page.locator('.ss-tabs button').nth(1).click();
  await expect(page.locator('#ssPeople .ss-person')).toContainText('@bia');
  await page.evaluate(()=>handoff.release());
  await page.waitForFunction(()=>handoff.settled);
  await page.locator('#ssPeople [data-publicprofile]').click();
  await expect(page.locator('.public-profile-handle')).toHaveText('@bia');
  await expect(page.locator('#ssPeople')).not.toBeVisible();
});

test('profile handoff isolates follow actions by account and suppresses repeated taps',async({page})=>{
  await prepareProfileHandoff(page,'follow');
  await page.evaluate(()=>window.publicProfileModal(handoff.ana));
  await page.evaluate(()=>{handoff.first=window.followUser(handoff.ana,false)});
  await page.waitForFunction(()=>handoff.blocked);
  await page.evaluate(async()=>{
    await window.followUser(handoff.ana,false);
    window.user={id:handoff.bia};
    await window.publicProfileModal(handoff.ana);
    await window.followUser(handoff.ana,false);
    handoff.release();await handoff.first;
  });
  expect(await page.evaluate(()=>handoff.writes.map(w=>w.follower_id))).toEqual(await page.evaluate(()=>[handoff.me,handoff.bia]));
  await expect(page.locator('.public-follow-button')).toHaveAttribute('data-following','true');
  await expect(page.locator('[data-followers-count]')).toHaveText('2');
});

for(const action of ['dismiss','switch']){
 test('profile handoff stops a late notification after '+action,async({page})=>{
  await prepareProfileHandoff(page,'unused');
  await page.evaluate(async()=>{
    const initial=sb.from;
    handoff.readOwners=[];
    sb.from=table=>{
      if(table!=='notifications')return initial(table);
      let writing=false;
      const q={
        select:()=>q,order:()=>q,limit:()=>q,is:()=>q,
        update:()=>{writing=true;return q},
        eq:(key,value)=>{if(key==='user_id')handoff.readOwners.push(value);return q},
        then:async done=>{
          if(writing)await new Promise(resolve=>{handoff.finish=resolve});
          done({data:[{id:'m1',actor_id:handoff.ana,type:'message',conversation_id:'late',created_at:new Date().toISOString()}],error:null,count:1});
        }
      };return q;
    };
    await window.openSwapstayNoticePopover();
  });
  await page.locator('[data-pop-notice]').first().click();
  await page.waitForFunction(()=>!!handoff.finish);
  const result=await page.evaluate(async action=>{
    if(action==='switch')window.user={id:handoff.bia};
    else window.closeSwapstayNoticePopover();
    handoff.finish();
    await new Promise(r=>setTimeout(r,0));
    return {owners:handoff.readOwners,active:window.page,me:handoff.me};
  },action);
  expect(result.owners).toEqual([result.me,result.me]);
  expect(result.active).toBe('home');
 });
}
test('profile handoff restores the count and allows a retry after a failed follow',async({page})=>{
 await prepareProfileHandoff(page,'unused');
 await page.evaluate(()=>window.publicProfileModal(handoff.ana));
 const failed=await page.evaluate(async()=>{
   const original=sb.from;
   sb.from=t=>t==='follows'?{insert:async()=>({error:Error('offline')})}:original(t);
   try{await window.followUser(handoff.ana,false);return false}
   catch(e){return e.message==='offline'}finally{sb.from=original}
 });
 expect(failed).toBe(true);
 await expect(page.locator('.public-follow-button')).toHaveAttribute('data-following','false');
 await expect(page.locator('[data-followers-count]')).toHaveText('1');
 await page.locator('.public-follow-button').click();
 await expect(page.locator('[data-followers-count]')).toHaveText('2');
 expect(await page.evaluate(()=>handoff.writes.length)).toBe(1);
});

async function lumaIdentity(page,mode){
  test.skip(!offlineQA,'Local Luma services');
  await page.goto(baseURL,{waitUntil:'domcontentloaded'});
  await enterPublicApp(page);
  await expect(page.locator('#homeSearchInput')).toBeVisible();
  await page.evaluate(async mode=>{
    const l=window.lumaTest={calls:[],consents:[],reads:[],mode,owner:'alice'};
    const hold=async stage=>{if(mode===stage)await new Promise(done=>{l.release=done})};
    window.user={id:'alice'};
    const session=()=>({data:{session:{user:{id:l.owner},access_token:'fake-'+l.owner,expires_at:4102444800}}});
    sb.auth.getSession=async()=>session();
    sb.auth.refreshSession=async()=>{await hold('refresh');return session()};
    Object.defineProperty(sb,'functions',{value:{},configurable:true});
    sb.functions.invoke=async(name,{body,headers})=>{
      l.calls.push({name,action:body.action,id:body.conversation_id,token:headers?.Authorization});
      if(body.action==='history'){
        await hold('history');
        return {data:{conversation:{id:'alice-thread'},messages:[{role:'assistant',content:'Histórico de Alice'}]}};
      }
      if(mode==='refresh'&&l.calls.length===2)return {error:{status:401}};
      await hold('chat');
      return {data:{conversation_id:'answer-thread',answer:'Resposta privada de Alice'}};
    };
    const previous=sb.from;
    sb.from=t=>t!=='luma_personalization_consents'?previous(t):{
      select:()=>({eq:(_,id)=>({maybeSingle:async()=>{l.reads.push(id);return {data:mode==='consent'?null:{consented:false}}}})}),
      upsert:async row=>{l.consents.push(row);return {error:null}}
    };
    l.api=await window.__swapstayEnsureLuma();
    l.switchAccount=()=>{
      window.user={id:'bob'};l.owner='bob';
      window.dispatchEvent(new Event('ss-account-change'));
    };
    l.open=l.api.launch();
    if(mode!=='history')await l.open;
  },mode);
}

test('Luma identity ignores delayed history and clears private drafts on account switch',async({page})=>{
 await lumaIdentity(page,'history');
 await page.waitForFunction(()=>!!lumaTest.release);
 const state=await page.evaluate(async()=>{
   const l=lumaTest;
   document.querySelector('#swapAiInput').value='Rascunho de Alice';
   l.switchAccount();l.release();await l.open;
   return [document.querySelector('#swapAiMessages').textContent,document.querySelector('#swapAiInput').value,l.reads];
 });
 expect(state).toEqual(['','',[]]);
 await expect(page.locator('#swapAiPanel')).not.toHaveClass(/\bopen\b/);
});
test('Luma identity never retries the former conversation with a different token owner',async({page})=>{
 await lumaIdentity(page,'refresh');
 await page.locator('#swapAiInput').fill('Meu roteiro');
 await page.locator('#swapAiComposer').evaluate(f=>f.requestSubmit());
 await page.waitForFunction(()=>!!lumaTest.release);
 await page.evaluate(()=>{lumaTest.owner='bob';lumaTest.release()});
 await expect(page.locator('#swapAiInput')).toBeEnabled();
 expect(await page.evaluate(()=>lumaTest.calls.map(c=>c.token))).toEqual(['Bearer fake-alice','Bearer fake-alice']);
 await expect(page.locator('#swapAiMessages')).not.toContainText('Resposta privada de Alice');
});
test('Luma identity discards the previous answer after starting a new conversation',async({page})=>{
 await lumaIdentity(page,'chat');
 await page.locator('#swapAiInput').fill('Meu roteiro');
 await page.locator('#swapAiComposer').evaluate(f=>f.requestSubmit());
 await page.waitForFunction(()=>!!lumaTest.release);
 await page.evaluate(async()=>{
   document.querySelector('#swapAiNew').click();lumaTest.release();
   await new Promise(r=>setTimeout(r,0));
 });
 await expect(page.locator('#swapAiInput')).toBeEnabled();
 await expect(page.locator('#swapAiMessages')).not.toContainText('Resposta privada de Alice');
 await page.evaluate(()=>{lumaTest.switchAccount()});
 await expect(page.locator('#swapAiMessages')).toBeEmpty();
});
test('Luma identity keeps one consent prompt and prevents an old choice after sign-in changes',async({page})=>{
 await lumaIdentity(page,'consent');
 await page.evaluate(()=>lumaTest.api.launch());
 await expect(page.locator('.swap-ai-consent')).toHaveCount(1);
 const writes=await page.evaluate(()=>{
   const old=document.querySelector('.swap-ai-consent-yes');
   lumaTest.switchAccount();old.click();return lumaTest.consents;
 });
 expect(writes).toEqual([]);
});
test('Luma identity records one refusal in the active account and keeps chat available',async({page})=>{
 await lumaIdentity(page,'consent');
 await page.evaluate(()=>{const n=document.querySelector('.swap-ai-consent-no');n.click();n.click()});
 await expect(page.locator('.swap-ai-consent')).toHaveCount(0);
 expect(await page.evaluate(()=>lumaTest.consents)).toEqual([expect.objectContaining({user_id:'alice',consented:false,accepted_at:null})]);
 await page.locator('#swapAiInput').fill('Meu roteiro');
 await page.locator('#swapAiComposer').evaluate(f=>f.requestSubmit());
 await expect(page.locator('#swapAiMessages')).toContainText('Resposta privada de Alice');
 expect(await page.evaluate(()=>lumaTest.calls.at(-1))).toMatchObject({action:'chat',id:'alice-thread',token:'Bearer fake-alice'});
});

test('Luma identity keeps consent readable in three languages and saves a single approval',async({page})=>{
 await lumaIdentity(page,'consent');
 for(const [code,label] of [['en','Yes, save them'],['es','Sí, guardar'],['pt','Sim, pode guardar']]){
  await page.evaluate(async code=>{
   await window.translateSwapStay(code,false);
   await lumaTest.api.launch();
  },code);
  await expect(page.locator('.swap-ai-consent-yes')).toHaveText(label);
 }
 await page.locator('.swap-ai-consent-yes').click();
 await expect(page.locator('.swap-ai-consent')).toHaveCount(0);
 expect(await page.evaluate(()=>lumaTest.consents)).toEqual([expect.objectContaining({user_id:'alice',consented:true,revoked_at:null})]);
});
test('Luma identity retries once when the renewed session belongs to the same member',async({page})=>{
 await lumaIdentity(page,'refresh');
 await page.locator('#swapAiInput').fill('Meu roteiro');
 await page.locator('#swapAiComposer').evaluate(f=>f.requestSubmit());
 await page.waitForFunction(()=>!!lumaTest.release);
 await page.evaluate(()=>lumaTest.release());
 await expect(page.locator('#swapAiMessages')).toContainText('Resposta privada de Alice');
 expect(await page.evaluate(()=>lumaTest.calls.map(c=>c.token))).toEqual(Array(3).fill('Bearer fake-alice'));
});

for(const mode of ['native','fallback']){
 test('location suggestions preserve mobile focus and selection during a delayed load '+mode,async({page})=>{
  test.skip(!offlineQA,'Local geocoder fixture');
  await page.setViewportSize({width:360,height:760});
  if(mode==='fallback')await page.addInitScript(()=>{Element.prototype.moveBefore=undefined});
  let resume;
  const blocked=new Promise(r=>resume=r);
  await page.route('**/world-geocoder.20261227.js*',async route=>{await blocked;await route.continue()});
  await page.goto(baseURL,{waitUntil:'domcontentloaded'});
  await enterPublicApp(page);
  await expect(page.locator('#homeSearchInput')).toBeVisible();
  await page.evaluate(()=>{
   window.modal('Anúncio','<label>Cidade<input name="city"></label><label>País<input name="country"></label>');
   const form=document.querySelector('#modalroot');
   form.querySelector('[name=city]').focus();
   const field=form.querySelector('[name=country]');
   field.focus();field.value='Brazil';field.setSelectionRange(3,4);
  });
  resume();
  const field=page.locator('#modalroot input[name=country]');
  await expect(field).toHaveAttribute('data-world-geocoder','1');
  expect(await field.evaluate(f=>[f===document.activeElement,f.selectionStart,f.selectionEnd])).toEqual([true,3,4]);
  await page.keyboard.type('s');
  await expect(field).toHaveValue('Brasil');
 });
}

async function clubIdentity(page,stage,policy='open'){
 test.skip(!offlineQA,'Local membership fixture');
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});
 await enterPublicApp(page);
 await expect(page.locator('#homeSearchInput')).toBeVisible();
 await page.evaluate(async({stage,policy})=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.user={id:'alice'};
  const club=window.clubTest={writes:[],reads:[],member:false};
  const wait=async name=>{if(name===stage&&!club.release)await new Promise(r=>club.release=r)};
  const data=id=>({id,name:'Clube '+id,creator_id:'admin',visibility:'public',join_policy:policy});
  sb.from=table=>{
   const fields={};
   const q={select:()=>q,eq:(k,v)=>{fields[k]=v;return q},order:()=>q,limit:()=>q,in:()=>q,range:()=>q,
    maybeSingle:async()=>{
     if(table==='swapstay_custom_groups'){
       club.reads.push(fields.id);
       if(fields.id==='A')await wait('group');
       return {data:data(fields.id)};
     }
     return {data:club.member?{status:'active',role:'member'}:null};
    },
    insert:async row=>{
     club.writes.push(row);
     if(row.status==='active')club.member=true;
     await wait('write');
     return {error:null};
    },
    then:async done=>{
     if(table==='swapstay_custom_group_posts')await wait('wall');
     done({data:table==='swapstay_custom_groups'?[data('A')]:table==='swapstay_custom_group_posts'?(club.posts||[]):[]});
    }
   };
   return q;
  };
 },{stage,policy});
}
test('Club identity cancels joining when the account changes during lookup',async({page})=>{
 await clubIdentity(page,'group');
 await page.evaluate(()=>{clubTest.job=window.joinCustomGroup('A')});
 await page.waitForFunction(()=>!!clubTest.release);
 await page.evaluate(()=>{window.user={id:'bob'};clubTest.release();return clubTest.job});
 expect(await page.evaluate(()=>clubTest.writes)).toEqual([]);
});
test('Club identity keeps the most recent group when an older room finishes last',async({page})=>{
 await clubIdentity(page,'group');
 await page.evaluate(()=>{clubTest.job=window.openCustomGroupRoom('A')});
 await page.waitForFunction(()=>!!clubTest.release);
 await page.evaluate(async()=>{await window.openCustomGroupRoom('B');clubTest.release();await clubTest.job});
 await expect(page.locator('#modalroot h2').first()).toContainText('Clube B');
});
test('Club identity does not display a previous account wall after a switch',async({page})=>{
 await clubIdentity(page,'wall');
 await page.evaluate(()=>{clubTest.member=true;clubTest.job=window.openCustomGroupRoom('A')});
 await page.waitForFunction(()=>!!clubTest.release);
 await page.evaluate(()=>{window.user={id:'bob'};clubTest.release();return clubTest.job});
 await expect(page.locator('.ss-group-room')).toHaveCount(0);
});
for(const policy of ['open','approval']){
 test('Club identity updates membership after two quick taps for '+policy,async({page})=>{
  await clubIdentity(page,'write',policy);
  await page.evaluate(async()=>{
   document.querySelector('#main').innerHTML='<div id="ssCustomGroupResults"></div>';
   await window.loadCustomGroupSearch();
   const btn=document.querySelector('[data-custom-group-join]');
   btn.click();btn.click();
  });
  await page.waitForFunction(()=>!!clubTest.release);
  await page.evaluate(()=>clubTest.release());
  const btn=page.locator('#ssCustomGroupResults .ss-soft-action').first();
  if(policy==='open'){
   await expect(btn).toBeEnabled();
   await btn.click();
   await expect(page.locator('#ssGroupPostForm')).toBeVisible();
  }else{
   await expect(btn).toContainText('Solicitação enviada');
   await expect(btn).toBeDisabled();
  }
  expect(await page.evaluate(()=>clubTest.writes)).toEqual([{group_id:'A',user_id:'alice',role:'member',status:policy==='open'?'active':'pending'}]);
 });
}

async function prepareMailbox(page){
 test.skip(!offlineQA,'Local messaging fixture');
 await page.setViewportSize({width:360,height:760});
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});
 await enterPublicApp(page);
 await expect(page.locator('#homeSearchInput')).toBeVisible();
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.user={id:'viewer'};
  const m=window.mailbox={sent:[],read:[],notices:[],channels:{},blocked:false};
  m.delay=stage=>{m.stage=stage;m.blocked=false;m.gate=new Promise(r=>m.release=r)};
  async function gate(stage){
   if(!m.blocked&&stage===m.stage){m.blocked=true;await m.gate}
  }
  m.visit=async id=>{window.activeChat=id;await window.go('chatroom')};
  sb.rpc=async(name,args)=>{
   if(name==='my_conversations'){
    await gate('list');
    return {data:['A','B'].map(id=>({conversation_id:id,other_user_id:'user'+id,other_user_name:id==='A'?'Ana':'Bia'}))};
   }
   if(name==='send_message'){
    m.sent.push(args);const key='sent'+m.sent.length;
    await gate('send');
    if(m.fail)return {error:{message:'offline'}};
    return {data:key};
   }
   if(name==='mark_conversation_read')m.read.push(args.p_conversation_id);
   if(name==='start_conversation'){await gate('start');return {data:args.p_other_user_id.slice(-1)}}
   return {data:[]};
  };
  sb.from=table=>{
   const fields={};
   const q={select:()=>q,eq:(k,v)=>{fields[k]=v;return q},neq:()=>q,in:()=>q,is:()=>q,order:()=>q,limit:()=>q,
    update:()=>q,maybeSingle:async()=>({data:{}}),
    then:async done=>{
     if(table==='notifications')m.notices.push([fields.user_id,fields.conversation_id]);
     if(table==='messages'&&fields.conversation_id){
      await gate('messages');
      return done({data:[{id:'old'+fields.conversation_id,sender_id:'other',content:'Mensagem de '+fields.conversation_id,created_at:new Date().toISOString()}]});
     }
     done({data:[],count:0});
    }
   };
   return q;
  };
  sb.removeChannel=async()=>{};
  sb.channel=name=>{
   const listener=m.channels[name]={};
   const channel={on:(kind,filter,fn)=>{listener.receive=fn;return channel},subscribe:fn=>{listener.status=fn;return channel}};
   return channel;
  };
 });
}

test('mailbox keeps the latest room and marks only its messages as read',async({page})=>{
 await prepareMailbox(page);
 const result=await page.evaluate(async()=>{
  const m=mailbox;m.delay('messages');m.old=m.visit('A');
  while(!m.blocked)await new Promise(r=>setTimeout(r,5));
  await m.visit('B');m.release();await m.old;
  return [m.read,m.notices];
 });
 expect(result).toEqual([['B'],[['viewer','B']]]);
 await expect(page.locator('.chat-room-person b')).toHaveText('Bia');
 await expect(page.locator('#msglist')).toContainText('Mensagem de B');
 await expect(page.locator('#msglist')).not.toContainText('Mensagem de A');
});
test('mailbox does not submit the previous composer into the next room while it loads',async({page})=>{
 await prepareMailbox(page);
 await page.evaluate(async()=>{
  const m=mailbox;await m.visit('A');
  const f=document.querySelector('#sendform');
  document.querySelector('#messageinput').value='Somente para Ana';
  m.delay('messages');const next=m.visit('B');
  while(!m.blocked)await new Promise(r=>setTimeout(r,5));
  f.requestSubmit();m.release();await next;
 });
 expect(await page.evaluate(()=>mailbox.sent)).toEqual([]);
 await expect(page.locator('#messageinput')).toHaveValue('');
});
test('mailbox discards the send confirmation and channel events from a previous room',async({page})=>{
 await prepareMailbox(page);
 await page.evaluate(async()=>{
  const m=mailbox;await m.visit('A');m.delay('send');
  document.querySelector('#messageinput').value='Texto privado de Ana';
  document.querySelector('#sendform').requestSubmit();
  await m.visit('B');
  const draft=document.querySelector('#messageinput');
  draft.value='Para Bia';
  m.channels['chat-B'].status('SUBSCRIBED');
  m.channels['chat-A'].status('CHANNEL_ERROR');
  m.release();await new Promise(r=>setTimeout(r,0));
 });
 await expect(page.locator('#messageinput')).toHaveValue('Para Bia');
 await expect(page.locator('#msglist')).not.toContainText('Texto privado de Ana');
 await expect(page.locator('#chatConnectionStatus')).toHaveAttribute('data-state','online');
 expect(await page.evaluate(()=>mailbox.sent)).toEqual([{p_conversation_id:'A',p_content:'Texto privado de Ana'}]);
});
test('mailbox prevents duplicate submits and keeps the next draft while sending',async({page})=>{
 await prepareMailbox(page);
 const writes=await page.evaluate(async()=>{
  const m=mailbox;await m.visit('A');m.delay('send');
  const f=document.querySelector('#sendform'),input=document.querySelector('#messageinput');
  input.value='Primeira mensagem';
  f.requestSubmit();f.requestSubmit();input.value='Segundo texto';
  m.release();await new Promise(r=>setTimeout(r,0));return m.sent;
 });
 expect(writes).toEqual([{p_conversation_id:'A',p_content:'Primeira mensagem'}]);
 await expect(page.locator('#messageinput')).toHaveValue('Segundo texto');
 await expect(page.locator('#msglist .sent')).toHaveCount(1);
});
test('mailbox avoids rendering or marking private messages after account switch',async({page})=>{
 await prepareMailbox(page);
 await page.evaluate(()=>{mailbox.delay('messages');mailbox.old=mailbox.visit('A')});
 await page.waitForFunction(()=>mailbox.blocked);
 await page.evaluate(()=>{window.user={id:'new'};mailbox.release();return mailbox.old});
 expect(await page.evaluate(()=>[mailbox.read,mailbox.notices])).toEqual([[],[]]);
 await expect(page.locator('#msglist')).toHaveCount(0);
});
test('mailbox drops a delayed inbox after the user navigates away',async({page})=>{
 await prepareMailbox(page);
 await page.evaluate(()=>{mailbox.delay('list');mailbox.old=window.go('chat')});
 await page.waitForFunction(()=>mailbox.blocked);
 await page.evaluate(async()=>{await window.go('help');mailbox.release();await mailbox.old});
 await expect(page.locator('.chat-list-panel')).toHaveCount(0);
 expect(await page.evaluate(()=>window.page)).toBe('help');
});
test('mailbox does not reopen a superseded conversation request',async({page})=>{
 await prepareMailbox(page);
 await page.evaluate(()=>{mailbox.delay('start');mailbox.old=window.openChat('userA')});
 await page.waitForFunction(()=>mailbox.blocked);
 await page.evaluate(async()=>{await window.openChat('userB');mailbox.release();await mailbox.old});
 await expect(page.locator('.chat-room-person b')).toHaveText('Bia');
 expect(await page.evaluate(()=>mailbox.read)).toEqual(['B']);
});
test('mailbox keeps a draft on reconnect, drops duplicate realtime messages and ignores stale channels',async({page})=>{
 await prepareMailbox(page);
 await page.evaluate(async()=>{
  const m=mailbox;await m.visit('A');
  document.querySelector('#messageinput').value='Rascunho em andamento';
  const stale=m.channels['chat-A'];
  await window.chatroom();
  const fresh=m.channels['chat-A'];
  fresh.status('SUBSCRIBED');stale.status('CLOSED');
  const item={new:{id:'real1',conversation_id:'A',sender_id:'other',content:'Recebi',created_at:new Date().toISOString()}};
  await stale.receive({new:{...item.new,id:'stale'}});
  await fresh.receive(item);await fresh.receive(item);
 });
 await expect(page.locator('#messageinput')).toHaveValue('Rascunho em andamento');
 await expect(page.locator('#msglist [data-message-id="real1"]')).toHaveCount(1);
 await expect(page.locator('#msglist [data-message-id="stale"]')).toHaveCount(0);
 await expect(page.locator('#chatConnectionStatus')).toHaveAttribute('data-state','online');
});
test('mailbox preserves an unsent draft for a deliberate retry',async({page})=>{
 await prepareMailbox(page);
 await page.evaluate(async()=>{await mailbox.visit('A');mailbox.fail=true});
 const input=page.locator('#messageinput'),button=page.locator('#sendform button[type=submit]');
 await input.fill('Mensagem a reenviar');await button.click();
 await expect(button).toBeEnabled();
 await expect(input).toHaveValue('Mensagem a reenviar');
 await expect(page.locator('#msglist .sent')).toHaveCount(0);
 await page.evaluate(()=>{mailbox.fail=false});await button.click();
 await expect(input).toHaveValue('');
 await expect(page.locator('#msglist .sent')).toHaveCount(1);
 expect(await page.evaluate(()=>mailbox.sent.map(w=>w.p_conversation_id))).toEqual(['A','A']);
});

async function prepareDecisions(page){
 test.skip(!offlineQA,'Local decisions only');
 await prepareMailbox(page);
 await page.evaluate(async()=>{
  const m=mailbox,call=sb.rpc;
  m.operations=[];m.approvals=0;
  window.confirm=()=>{m.approvals++;return true};
  sb.rpc=async(name,args)=>{
   m.operations.push(name);
   if(name===m.stage){m.blocked=true;await m.gate}
   if(name==='respond_exchange_request')return {data:{requester_id:'userA'}};
   if(name==='confirm_rental_completion')return {data:true};
   if(name==='check_early_exchange')return {data:'normal'};
   if(name==='confirm_exchange_completion')return {data:false};
   if(['send_exchange_request','cancel_exchange_request','cancel_rental_booking'].includes(name))return {data:true};
   return call(name,args);
  };
  m.next=()=>{window.user={id:'other'};window.dispatchEvent(new Event('ss-account-change'))};
  m.settle=async()=>{m.release();await m.job};
 });
}

for(const [action,operation] of [['cancelRental','cancel_rental_booking'],['cancelExchange','cancel_exchange_request']]){
 test('travel decision prevents duplicate '+action+' and ignores a late answer in the next account',async({page})=>{
  await prepareDecisions(page);
  await page.evaluate(({action,operation})=>{
   const m=mailbox;m.delay(operation);
   m.job=Promise.all([window[action]('sample'),window[action]('sample')]);
  },{action,operation});
  await page.waitForFunction(()=>mailbox.blocked);
  const state=await page.evaluate(async()=>{mailbox.next();await mailbox.settle();return [mailbox.operations,mailbox.approvals,window.page]});
  expect(state).toEqual([[operation],1,'home']);
 });
}

for(const change of ['member','route']){
 test('travel decision stops an accepted exchange before opening another chat after changing '+change,async({page})=>{
  await prepareDecisions(page);
  await page.evaluate(()=>{mailbox.delay('respond_exchange_request');mailbox.job=window.respondExchange('demo','accepted','userA')});
  await page.waitForFunction(()=>mailbox.blocked);
  const state=await page.evaluate(async change=>{
   if(change==='member')mailbox.next();else await window.go('help');
   await mailbox.settle();return [mailbox.operations,window.page];
  },change);
  expect(state).toEqual([['respond_exchange_request'],change==='member'?'home':'help']);
 });
}

test('travel decision opens the existing requester chat after a single acceptance',async({page})=>{
 await prepareDecisions(page);
 await page.evaluate(async()=>{await Promise.all([window.respondExchange('demo','accepted','userA'),window.respondExchange('demo','accepted','userA')])});
 expect(await page.evaluate(()=>mailbox.operations.filter(x=>x==='respond_exchange_request'||x==='start_conversation'))).toEqual(['respond_exchange_request']);
 await expect(page.locator('.chat-room-person b')).toHaveText('Ana');
});
test('travel decision keeps a newer dialog open after an older proposal resolves',async({page})=>{
 await prepareDecisions(page);
 await page.evaluate(()=>{
  mailbox.delay('send_exchange_request');window.modal('Proposta','<p>Primeira</p>');
  mailbox.job=window.sendExchange('demo',null,'Mensagem de teste');
 });
 await page.waitForFunction(()=>mailbox.blocked);
 await page.evaluate(async()=>{window.modal('Outra janela','<p>Segunda</p>');await mailbox.settle()});
 await expect(page.locator('#modalroot')).toContainText('Outra janela');
 expect(await page.evaluate(()=>window.page)).toBe('home');
});
for(const [action,op] of [['confirmRentalCompletion','confirm_rental_completion'],['confirmExchangeCompletion','confirm_exchange_completion']]){
 test('travel decision avoids rendering a different account after '+action,async({page})=>{
  await prepareDecisions(page);
  await page.evaluate(({action,op})=>{mailbox.delay(op);mailbox.job=window[action]('demo')},{action,op});
  await page.waitForFunction(()=>mailbox.blocked);
  await page.evaluate(async()=>{mailbox.next();await mailbox.settle()});
  expect(await page.evaluate(()=>window.page)).toBe('home');
 });
}
test('travel decision does not retry a rental response after token ownership changes',async({page})=>{
 await prepareDecisions(page);
 const calls=[];
 await page.route('**/functions/v1/rent-share-api?op=respond_rental_booking',async r=>{
  if(r.request().method()==='POST')calls.push(r.request().headers().authorization);
  await r.fulfill({status:r.request().method()==='OPTIONS'?204:401,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type,apikey'},json:{error:'expired'}});
 });
 await page.evaluate(async()=>{
  const session=id=>({data:{session:{user:{id},access_token:'test-'+id}}});
  sb.auth.getSession=async()=>session('viewer');
  sb.auth.refreshSession=async()=>session('other');
  await window.respondRental('demo','confirmed');
 });
 expect(calls).toEqual(['Bearer test-viewer']);
});

async function prepareReview(page,type='host'){
 await prepareDecisions(page);
 await page.evaluate(async type=>{
  const m=mailbox,from=sb.from;
  m.reviews=[];m.profiles=0;m.delay('review');
  sb.from=table=>{
   if(['profiles','profile_directory'].includes(table))m.profiles++;
   const q=from(table);
   if(table==='user_reviews')q.insert=async row=>{
    m.reviews.push(row);await m.gate;
    return m.failure?{error:{code:'23505',message:'internal review key'}}:{};
   };
   return q;
  };
  await window.reviewModal('trip','guest',type);
  m.form=document.getElementById('userReviewForm');
  m.form.querySelector('select').value='4';
  m.form.querySelector('input').value='Boa experiência';
  m.form.querySelector('textarea').value='Excelente localização e recepção.';
  m.send=()=>m.form.dispatchEvent(new Event('submit',{cancelable:true}));
 },type);
}
test('review handoff clears the private draft and blocks submission on account change',async({page})=>{
 await prepareReview(page);
 const result=await page.evaluate(()=>{mailbox.next();if(mailbox.form.isConnected)mailbox.send();return [mailbox.form.isConnected,mailbox.reviews.length]});
 expect(result).toEqual([false,0]);
});
for(const change of ['member','route','dialog','error']){
 test('review handoff ignores a delayed review result after '+change,async({page})=>{
  await prepareReview(page);
  const outcome=await page.evaluate(async change=>{
   const m=mailbox;m.failure=change==='error';m.send();
   if(change==='member'||change==='error')m.next();
   if(change==='route')window.navigationVersion++;
   window.modal('Outra tela','<p id="keepDialog">Nova mensagem</p>');
   document.getElementById('toast').textContent='';
   m.release();await new Promise(resolve=>setTimeout(resolve,0));
   return [m.reviews.length,m.profiles,!!document.getElementById('keepDialog'),document.getElementById('toast').textContent];
  },change);
  expect(outcome).toEqual([1,0,true,'']);
 });
}
for(const type of ['host','traveler']){
 test('review handoff binds a single '+type+' review to the original trip and author',async({page})=>{
  await prepareReview(page,type);
  await page.evaluate(()=>{mailbox.send();mailbox.send();mailbox.release()});
  await expect(page.locator('#userReviewForm')).toHaveCount(0);
  expect(await page.evaluate(()=>mailbox.reviews)).toEqual([{listing_id:'trip',reviewer_id:'viewer',reviewed_user_id:'guest',review_type:type,rating:4,title:'Boa experiência',review:'Excelente localização e recepção.'}]);
 });
}
test('review handoff keeps validation local and hides internal errors on duplicate reviews',async({page})=>{
 await prepareReview(page);
 await page.evaluate(()=>{mailbox.form.querySelector('input').value='   ';mailbox.send()});
 expect(await page.evaluate(()=>mailbox.reviews.length)).toBe(0);
 await page.evaluate(()=>{mailbox.form.querySelector('input').value='Bom';mailbox.failure=true;mailbox.send();mailbox.release()});
 await expect(page.locator('#toast')).toContainText('Você já avaliou');
 await expect(page.locator('#reviewSubmit')).toBeEnabled();
});
for(const kind of ['post','comment']){
 test('Club identity sends one wall '+kind+' despite a repeated tap and ignores a late response',async({page})=>{
  await clubIdentity(page,'write');
  await page.evaluate(async kind=>{
   clubTest.member=true;
   clubTest.posts=[{id:'entry',group_id:'A',author_id:'alice',created_at:new Date().toISOString(),content:'Boas viagens'}];
   await window.openCustomGroupRoom('A');
   const form=document.querySelector(kind==='post'?'#ssGroupPostForm':'[data-group-comment]');
   form.querySelector('[name=content]').value='  Olá, pessoal!  ';
   form.requestSubmit();form.requestSubmit();
  },kind);
  expect(await page.evaluate(()=>clubTest.writes)).toEqual([{[kind==='post'?'group_id':'post_id']:kind==='post'?'A':'entry',author_id:'alice',content:'Olá, pessoal!'}]);
  await page.evaluate(async()=>{
   window.user={id:'bob'};window.dispatchEvent(new Event('ss-account-change'));
   clubTest.release();await new Promise(resolve=>setTimeout(resolve,0));
  });
  await expect(page.locator('.ss-group-room')).toHaveCount(0);
  expect(await page.evaluate(()=>clubTest.reads)).toEqual(['A']);
 });
}
test('review handoff shows only host ratings on an offer',async({page})=>{
 await prepareDecisions(page);
 await page.evaluate(async()=>{
  const from=sb.from;
  sb.from=table=>{
   const q=from(table);
   if(table==='user_reviews'){
    const rows=[{rating:5,review_type:'host',review:'Ótimo anfitrião'},{rating:1,review_type:'traveler',review:'Como viajante'}];
    let role;
    q.eq=(key,value)=>{if(key==='review_type')role=value;return q};
    q.then=done=>done({data:rows.filter(r=>!role||role===r.review_type)});
   }
   return q;
  };
  window.selectedListing='offer';window.market=[{listing_id:'offer',owner_id:'owner',title:'Exemplo',listing_type:'rental'}];
  await window.details();
 });
 await expect(page.locator('.host-rating-summary b')).toHaveText('★ 5.0');
 await expect(page.locator('.host-review-row')).toHaveCount(1);
});
test('review handoff labels rating and text fields in all three languages on mobile',async({page})=>{
 await prepareDecisions(page);
 for(const [lang,rating,title,comment,submit] of [
  ['pt','Nota de 1 a 5 estrelas','Título','Comentário','Publicar avaliação'],
  ['en','Rating from 1 to 5 stars','Title','Comment','Post review'],
  ['es','Puntuación de 1 a 5 estrellas','Título','Comentario','Publicar valoración']
 ]){
  await page.evaluate(async lang=>{await window.translateSwapStay(lang);await window.reviewModal('trip','guest','host')},lang);
  const form=page.locator('#userReviewForm');
  await expect(form.getByLabel(rating,{exact:true})).toBeVisible();
  await expect(form.getByLabel(title,{exact:true})).toBeVisible();
  await expect(form.getByLabel(comment,{exact:true})).toBeVisible();
  await expect(form.getByRole('button',{name:submit})).toBeVisible();
  expect(await form.evaluate(f=>f.scrollWidth<=f.clientWidth+1)).toBe(true);
 }
});

async function prepareMedia(page,stage){
 await prepareDecisions(page);
 await page.evaluate(stage=>{
  const m=mailbox;
  m.writes=[];m.removals=[];m.paths=[];m.delay(stage);
  const wait=async key=>{if(stage===key){m.blocked=true;await m.gate}};
  sb.auth.getSession=async()=>{
   await wait('session');
   return {data:{session:{access_token:'local',user:{id:stage==='wrong'?'someone':user.id}}}};
  };
  const from=sb.from;
  sb.from=table=>{
   const q=from(table);
   q.insert=rows=>{
    m.writes.push([table,rows]);
    q.single=async()=>{await wait(table);return {data:{...rows,id:'new-post'}}};
    q.then=async done=>{await wait(table);return done({data:rows})};
    return q;
   };
   return q;
  };
  sb.storage.from=()=>({getPublicUrl:path=>({data:{publicUrl:'https://example.invalid/'+path}}),remove:async paths=>{m.removals.push(paths);return {}}});
  window.XMLHttpRequest=class{
   upload={};
   open(_,url){this.url=url}
   setRequestHeader(){}
   abort(){this.aborted=true;this.onabort?.();this.onloadend?.()}
   async send(){m.paths.push(this.url);await wait('upload');if(this.aborted)return;this.status=200;this.responseText='{}';this.onload();this.onloadend?.()}
  };
  window.selectedPostFiles=[new File(['unit'],'test.png',{type:'image/png'})];
  window.activeDailyChallenge={prompt:'private'};
  m.start=kind=>{
   if(kind==='stories'){
    window.modal('Story','<form id="storyform"><input name="storyPlace"><input name="caption" value="Private"><input type="file" name="media"></form>');
    const list=new DataTransfer();list.items.add(window.selectedPostFiles[0]);
    document.querySelector('#storyform [name=media]').files=list.files;
   }
   m.job=(kind==='stories'?window.createStory():window.publishPost('Roteiro',window.selectedPostFiles)).catch(()=>{m.rejected=true});
  };
 },stage);
}
for(const [kind,stage] of [['posts','session'],['posts','upload'],['posts','posts'],['posts','post_media'],['stories','upload'],['stories','stories']]){
 test('media handoff stops '+kind+' after switching accounts during '+stage,async({page})=>{
  await prepareMedia(page,stage);
  await page.evaluate(kind=>mailbox.start(kind),kind);
  await page.waitForFunction(()=>mailbox.blocked,null,{timeout:4000});
  const state=await page.evaluate(async()=>{
   const m=mailbox;m.next();window.modal('Outra conta','<p id="nextAccount">Olá</p>');window.posts=[];
   m.release();await m.job;
   return [m.paths.length,m.writes.map(w=>w[0]),m.removals.length,!!document.getElementById('nextAccount'),window.selectedPostFiles.length,!!window.activeDailyChallenge,window.posts.length];
  });
  expect(state).toEqual([stage==='session'?0:1,stage==='posts'?['posts']:stage==='post_media'?['posts','post_media']:stage==='stories'?['stories']:[],0,true,0,false,0]);
 });
}
for(const kind of ['stories','posts']){
 test('media handoff checks token owner before uploading '+kind,async({page})=>{
  await prepareMedia(page,'wrong');
  const writes=await page.evaluate(async kind=>{mailbox.start(kind);await mailbox.job;return [mailbox.paths.length,mailbox.writes.length]},kind);
  expect(writes).toEqual([0,0]);
 });
}
for(const change of [true,false]){
 test('media handoff '+(change?'cancels an active document upload on account change':'keeps a document under the submitting account'),async({page})=>{
  test.skip(!offlineQA,'Synthetic files only');
  await pushFixture(page);
  await page.evaluate(async()=>{
   await window.go('settings');
   const state=window.attachment={writes:[],aborts:0};
   const from=sb.from;
   sb.from=t=>t==='documents'?{insert:async row=>{state.writes.push(row);return {}}}:from(t);
   window.XMLHttpRequest=class{
    upload={};
    open(_,url){state.url=url}
    setRequestHeader(){}
    abort(){state.aborts++;this.onabort?.();this.onloadend?.()}
    send(){state.finish=()=>{this.status=200;this.responseText='{}';this.onload();this.onloadend?.()}}
   };
  });
  await page.locator('#documentform input[type=file]').setInputFiles({name:'ExamplePersonalName.pdf',mimeType:'application/pdf',buffer:Buffer.from('synthetic')});
  await page.locator('#documentform').evaluate(f=>f.requestSubmit());
  await page.waitForFunction(()=>!!window.attachment.finish,null,{timeout:5000});
  await page.evaluate(change=>{
   if(change){window.user={id:'guest-b'};window.dispatchEvent(new Event('ss-account-change'))}
   if(!attachment.aborts)attachment.finish();
  },change);
  await page.waitForFunction(()=>attachment.aborts||attachment.writes.length,null,{timeout:4000});
  const {writes,aborts,url}=await page.evaluate(()=>({writes:attachment.writes,aborts:attachment.aborts,url:attachment.url}));
  expect(url).not.toContain('ExamplePersonalName');
  expect(aborts).toBe(change?1:0);
  expect(writes).toHaveLength(change?0:1);
  if(!change)expect(writes[0]).toMatchObject({user_id:'guest-a',document_type:'identity',storage_path:expect.stringMatching(/^guest-a\/[0-9a-f-]+\.pdf$/)});
 });
}

for(const view of ['card','details']){
 test('offer photos recover from broken covers and repeated links on the '+view,async({page})=>{
  const url='https://example.invalid/offer/';
  const seen=[];
  await page.route(url+'**',route=>{
   seen.push(route.request().url());
   return seen.at(-1)===url+'good.png'?route.fulfill({path:'apple-touch-icon.png',contentType:'image/png'}):route.fulfill({status:404,body:''});
  });
  await prepareDecisions(page);
  await page.evaluate(async({url,view})=>{
   const listing={listing_id:'one',owner_id:'owner',title:'Oferta A',listing_type:'rental',cover_url:url+'missing.png',
    image_urls:[null,url+'missing.png','http://example.invalid/insecure.png',url+'again.png',url+'again.png',url+'good.png']};
   window.market=[listing];window.selectedListing=listing.listing_id;
   if(view==='details')await window.details();
   else document.getElementById('main').innerHTML=window.listingCard(listing);
  },{url,view});
  const image=page.locator(view==='card'?'.market-card-photo img':'.offer-detail-image img');
  await expect(image).toHaveAttribute('src',url+'good.png');
  await expect(image).toHaveAttribute('alt','Oferta A');
  await expect.poll(()=>image.evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
  expect(seen).toEqual(['missing.png','again.png','good.png'].map(name=>url+name));
 });
}
test('offer photos never borrow a nearby listing or catalog photo and skip malformed galleries',async({page})=>{
 await prepareDecisions(page);
 await page.evaluate(()=>{
  const cards=[{listing_id:'one',image_urls:'invalid'},{listing_id:'two',cover_url:'https://example.invalid/none.jpg'},
   {listing_id:'three',image_urls:['https://example.invalid/good.jpg']}];
  window.market=cards;
  window.resorts=[{id:'two',cover_url:'https://example.invalid/good.jpg'}];
  document.getElementById('main').innerHTML=cards.slice(0,2).map(item=>window.listingCard({...item,title:'Viagem'})).join('');
 });
 await expect(page.locator('.market-card-photo .ss-landscape')).toHaveCount(2);
 await expect(page.locator('.market-card-photo img')).toHaveCount(0);
});
test('offer photos keep Club preview labels readable when all images fail',async({page})=>{
 await prepareDecisions(page);
 await page.evaluate(()=>{
  const item={cover_url:'https://example.invalid/404.png',title:'Hospedagem para toda a família'};
  document.getElementById('main').innerHTML=['ss-club-room-offer','swap-club-offer'].map(name=>
   '<button style="width:280px" class="'+name+'">'+window.offerPhoto(item,true)+'<span><b>'+item.title+'</b><small>Fortaleza</small></span></button>').join('');
 });
 await expect(page.locator('#main .swap-club-offer-placeholder')).toHaveCount(2);
 for(const label of await page.locator('#main button>span:last-child').all()){
  expect(await label.evaluate(el=>el.offsetWidth>130&&el.scrollHeight<=el.clientHeight+1)).toBe(true);
 }
});
test('compact navigation fits 320px in each language without losing the destination label',async({page})=>{
 test.skip(!offlineQA,'Local mobile dictionaries');
 await page.setViewportSize({width:320,height:768});
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await expect(page.locator('#homeSearchInput')).toBeVisible();
 for(const [lang,labels,explore,hint] of [
  ['pt',['Início','Feed','Explorar','Perfil','Menu'],'Explorar destinos','Destino ou tipo de viagem'],
  ['en',['Home','Feed','Explore','Profile','Menu'],'Explore destinations','Destination or trip style'],
  ['es',['Inicio','Social','Explorar','Perfil','Menú'],'Explorar destinos','Destino o tipo de viaje'],
  ['pt',['Início','Feed','Explorar','Perfil','Menu'],'Explorar destinos','Destino ou tipo de viagem']
 ]){
  await page.evaluate(lang=>window.translateSwapStay(lang),lang);
  await expect(page.locator('#bottom button>span')).toHaveText(labels);
  await expect(page.locator('#bottom [data-page=explore]')).toHaveAccessibleName(explore);
  await expect(page.locator('#homeSearchInput')).toHaveAttribute('placeholder',hint);
  expect(await page.evaluate(()=>{
   const el=document.getElementById('homeSearchInput'),css=getComputedStyle(el),ctx=document.createElement('canvas').getContext('2d');
   ctx.font=css.fontSize+' '+css.fontFamily;
   return Array.from(document.querySelectorAll('#bottom button>span')).every(s=>s.scrollWidth<=s.clientWidth+1)&&
     ctx.measureText(el.placeholder).width<el.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
  })).toBe(true);
 }
});

test('composer resilience keeps the next caption and location while the previous upload finishes',async({page})=>{
 await prepareMedia(page,'upload');
 await page.evaluate(()=>{
  document.getElementById('main').innerHTML='<textarea id="quickpost">Roteiro</textarea><input id="quickpostlocation" value="Gramado">';
  mailbox.start('posts');
 });
 await page.waitForFunction(()=>mailbox.blocked);
 const result=await page.evaluate(async()=>{
  const caption=document.getElementById('quickpost'),location=document.getElementById('quickpostlocation');
  caption.value='Minha segunda viagem';location.value='Fortaleza';
  caption.dispatchEvent(new Event('input',{bubbles:true}));location.dispatchEvent(new Event('input',{bubbles:true}));
  mailbox.release();await mailbox.job;
  const row=mailbox.writes.find(([key])=>key==='posts')[1];
  return [row.content,row.location,document.getElementById('quickpost')?.value,document.getElementById('quickpostlocation')?.value];
 });
 expect(result).toEqual(['Roteiro','Gramado','Minha segunda viagem','Fortaleza']);
});
test('composer resilience keeps the original draft and file available after an interrupted upload',async({page})=>{
 await prepareMedia(page,'upload');
 const result=await page.evaluate(async()=>{
  document.getElementById('main').innerHTML='<textarea id="quickpost">Roteiro</textarea>';
  window.XMLHttpRequest=class{upload={};open(){}setRequestHeader(){}send(){this.onerror();this.onloadend?.()}};
  mailbox.start('posts');await mailbox.job;
  return [mailbox.writes.length,mailbox.removals.length,document.getElementById('quickpost')?.value,selectedPostFiles.length,mailbox.rejected];
 });
 expect(result).toEqual([0,0,'Roteiro',1,true]);
});
test('composer resilience preserves a newly selected file without reposting the uploaded one',async({page})=>{
 await prepareMedia(page,'upload');
 await page.evaluate(()=>{
  document.getElementById('main').innerHTML='<textarea id="quickpost">Roteiro</textarea><div id="postPreview"></div>';
  mailbox.start('posts');
 });
 await page.waitForFunction(()=>mailbox.blocked);
 const result=await page.evaluate(async()=>{
  const newFile=new File(['second'],'next.png',{type:'image/png'});
  selectedPostFiles.push(newFile);
  mailbox.release();await mailbox.job;
  return [mailbox.paths.length,mailbox.writes.map(([key])=>key),document.getElementById('quickpost')?.value,selectedPostFiles.map(f=>f.name)];
 });
 expect(result).toEqual([1,['posts','post_media'],'',['next.png']]);
});

async function travelerFixture(page){
 await prepareDecisions(page);
 await page.setViewportSize({width:320,height:740});
 await page.evaluate(async()=>{
  window.profile={id:'viewer',full_name:'Destino',city:'Reservas'};
  await window.go('traveler');
 });
 await expect(page.locator('#tc-plan-form')).toBeVisible();
}

test('traveler center rejects failed writes and keeps the next draft while deleting a plan',async({page})=>{
 await travelerFixture(page);
 const dest=page.locator('#tc-plan-form [name=destination]'),save=page.locator('#tc-plan-form button');
 const docs=page.locator('[data-tc-check="docs"]');
 await page.evaluate(()=>{
  const set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){
   if(key.startsWith('swapstay:traveler-center:')&&window.rejectPlan)throw new DOMException('full','QuotaExceededError');
   set.call(this,key,value);
  };
  window.rejectPlan=true;
 });
 await dest.fill('Recife');
 await save.click();
 await expect(dest).toHaveValue('Recife');
 await docs.click();
 const rolledBack=await docs.isChecked();
 await page.evaluate(()=>{window.rejectPlan=false});
 await save.click();
 await expect(page.locator('.tc-plan')).toHaveCount(1);
 expect(rolledBack).toBe(false);
 await dest.fill('Manaus');
 await docs.check();
 await expect(page.locator('#tc-check-count')).toHaveText('1/6');
 await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow','1');
 await page.getByRole('button',{name:'Excluir roteiro Recife'}).click();
 await expect(dest).toHaveValue('Manaus');
 await expect(dest).toBeFocused();
 await page.evaluate(()=>window.go('traveler'));
 await expect(docs).toBeChecked();
 await expect(page.locator('.tc-plan')).toHaveCount(0);
});

test('traveler center keeps data and labels separate across languages and validates dates at 320px',async({page})=>{
 await travelerFixture(page);
 const form=page.locator('#tc-plan-form'),dest=form.locator('[name=destination]');
 await dest.fill('Reservas');
 await form.locator('[name=start]').fill('2027-09-05');
 await form.locator('[name=end]').fill('2027-09-04');
 await form.locator('button').click();
 await expect(page.locator('.tc-plan')).toHaveCount(0);
 await form.locator('[name=end]').fill('2027-09-06');
 await form.locator('button').click();
 await dest.fill('x'.repeat(100));
 await form.locator('button').click();
 await dest.fill('Salvador');
 for(const [lang,title,button,label,people] of [
  ['en','Traveler Center','Save itinerary','Delete itinerary Reservas','2 people'],
  ['es','Centro del viajero','Guardar itinerario','Eliminar itinerario Reservas','2 personas'],
  ['pt','Central do Viajante','Salvar roteiro','Excluir roteiro Reservas','2 pessoas']
 ]){
  await page.evaluate(lang=>window.translateSwapStay(lang),lang);
  await expect(page.locator('.tc-hero h1')).toHaveText(title);
  await expect(form.getByRole('button',{name:button})).toBeVisible();
  await expect(form.locator('option[value="2"]')).toHaveText(people);
  await expect(page.getByRole('button',{name:label})).toBeVisible();
  await expect(page.locator('.tc-plan h3').last()).toHaveText('Reservas');
  await expect(dest).toHaveValue('Salvador');
  expect(await page.locator('.traveler-center').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 }
});

test('traveler center clears private markup and ignores detached controls on account switch',async({page})=>{
 await travelerFixture(page);
 await page.locator('#tc-plan-form [name=destination]').fill('Porto');
 const old=await page.evaluate(()=>{
  const f=document.querySelector('#tc-plan-form'),docs=document.querySelector('[data-tc-check="docs"]');
  mailbox.next();
  f.dispatchEvent(new Event('submit',{cancelable:true}));
  docs.click();
  return localStorage.getItem('swapstay:traveler-center:v1:viewer');
 });
 expect(old).toBeNull();
 await expect(page.locator('.traveler-center')).toHaveCount(0);
 await page.evaluate(()=>window.go('traveler'));
 await expect(page.locator('#tc-plan-count')).toHaveText('0');
 await expect(page.locator('#tc-check-count')).toHaveText('0/6');
});

async function clubRoomFixture(page){
 await prepareDecisions(page);
 await page.evaluate(async()=>{
  await window.go('clubs');
  const trigger=document.createElement('button');
  trigger.id='testClubOpener';trigger.textContent='Abrir';document.body.append(trigger);trigger.focus();
  document.body.style.overflow='auto';
  const rpc=sb.rpc;
  sb.rpc=async(name,args)=>{
   if(name==='swapstay_club_merit'&&args?.p_club_id==='slow'){
    mailbox.blocked=true;await mailbox.gate;
   }
   return rpc(name,args);
  };
  mailbox.open=(id,member=false)=>window.openClubRoom(id,'feed',{name:id,isMember:member});
 });
}

test('Club room identity ignores a delayed room and restores keyboard focus and scrolling',async({page})=>{
 await clubRoomFixture(page);
 await page.evaluate(()=>{mailbox.delay('room');mailbox.pending=mailbox.open('slow')});
 await page.waitForFunction(()=>mailbox.blocked);
 await page.evaluate(async()=>{await mailbox.open('Reservas');mailbox.release();await mailbox.pending});
 const room=page.locator('#ssClubRoom');
 await expect(room).toHaveCount(1);
 await expect(room.locator('h2')).toContainText('Reservas');
 const close=room.locator('[data-room-close]');
 await expect(close).toBeFocused();
 await page.keyboard.press('Shift+Tab');
 expect(await room.evaluate(root=>root.contains(document.activeElement))).toBe(true);
 await page.keyboard.press('Tab');
 await expect(close).toBeFocused();
 await room.locator('[data-room-tab=members]').click();
 await expect(room.locator('[data-room-tab=members]')).toHaveAttribute('aria-pressed','true');
 await page.keyboard.press('Escape');
 await expect(room).toHaveCount(0);
 await expect(page.locator('#testClubOpener')).toBeFocused();
 expect(await page.evaluate(()=>document.body.style.overflow)).toBe('auto');
});

for(const action of ['account','route','cancel']){
 test('Club room identity cancels pending content on '+action,async({page})=>{
  await clubRoomFixture(page);
  await page.evaluate(()=>{mailbox.delay('room');mailbox.pending=mailbox.open('slow')});
  await page.waitForFunction(()=>mailbox.blocked);
  await page.evaluate(async action=>{
   if(action==='account')mailbox.next();
   if(action==='route')await go('home');
   if(action==='cancel')window.closeClubRoom();
   mailbox.release();await mailbox.pending;
  },action);
  await expect(page.locator('#ssClubRoom')).toHaveCount(0);
  expect(await page.evaluate(()=>mailbox.channels['club-room-slow'])).toBeUndefined();
 });
}

test('Club room identity protects post drafts, localizes controls and closes on account switch',async({page})=>{
 await clubRoomFixture(page);
 await page.evaluate(async()=>{
  await window.translateSwapStay('es');
  await mailbox.open('Reservas',true);
  const from=sb.from;
  mailbox.delay('post');mailbox.writes=0;
  sb.from=table=>{
   const q=from(table);
   if(table==='posts'){
    q.insert=values=>{mailbox.writes++;return q};
    q.single=async()=>{mailbox.blocked=true;await mailbox.gate;return {data:{id:'original',content:'Texto A'}}};
   }
   return q;
  };
 });
 const room=page.locator('#ssClubRoom'),form=room.locator('#ssClubRoomPostForm');
 await expect(room.locator('[data-room-close]')).toHaveAccessibleName('Cerrar');
 await expect(room.locator('[data-room-tab=members]')).toHaveText('Viajeros');
 await expect(room.locator('h2')).toContainText('Reservas');
 await form.getByLabel('Comparte algo con este grupo').fill('Texto A');
 await form.evaluate(f=>{f.requestSubmit();f.requestSubmit()});
 await page.waitForFunction(()=>mailbox.blocked);
 expect(await page.evaluate(()=>mailbox.writes)).toBe(1);
 await page.evaluate(()=>{mailbox.next();mailbox.release()});
 await expect(room).toHaveCount(0);
 expect(await page.evaluate(()=>({cached:posts.some(p=>p.id==='original'),overflow:document.body.style.overflow}))).toEqual({cached:false,overflow:'auto'});
});

test('Club room identity updates the room link after joining without a reload',async({page})=>{
 await clubRoomFixture(page);
 await page.evaluate(async()=>{
  const from=sb.from;
  mailbox.joins=[];
  sb.from=table=>{
   const q=from(table);
   if(table==='swapstay_club_members')q.insert=async values=>{mailbox.joins.push(values);return {data:null}};
   return q;
  };
  const card=document.createElement('article');
  card.innerHTML='<button data-club-join="qa-club">Entrar</button><button data-club-discuss="qa-club" data-club-member="false">Abrir</button>';
  document.querySelector('#main').append(card);
  await window.joinClubFromButton(card.firstElementChild,new Set());
 });
 await expect(page.locator('[data-club-discuss="qa-club"]')).toHaveAttribute('data-club-member','true');
 expect(await page.evaluate(()=>mailbox.joins)).toEqual([{club_id:'qa-club',user_id:'viewer'}]);
 await page.locator('[data-club-discuss="qa-club"]').click();
 await expect(page.locator('#ssClubRoomPostForm')).toBeVisible();
});

test('Club room identity keeps a new draft when the first post returns late',async({page})=>{
 await clubRoomFixture(page);
 await page.evaluate(async()=>{
  await window.translateSwapStay('en');
  await mailbox.open('QA',true);
  const from=sb.from;mailbox.delay('post');
  sb.from=table=>{
   const q=from(table);
   if(table==='posts'){
    q.insert=values=>{mailbox.original=values.content;return q};
    q.single=async()=>{mailbox.blocked=true;await mailbox.gate;return {data:{id:'sent',content:mailbox.original}}};
   }
   return q;
  };
 });
 const composer=page.getByLabel('Share something with this group');
 await composer.fill('Old draft');
 await page.locator('#ssClubRoomPostForm button').click();
 await page.waitForFunction(()=>mailbox.blocked);
 await composer.fill('Next draft');
 await page.evaluate(()=>mailbox.release());
 await expect(page.locator('#ssClubRoomPostForm button')).toBeEnabled();
 await expect(composer).toHaveValue('Next draft');
 expect(await page.evaluate(()=>mailbox.original)).toBe('Old draft');
});

test('traveler center preserves changes saved in a second tab',async({page})=>{
 await travelerFixture(page);
 const key='swapstay:traveler-center:v1:viewer';
 const value=JSON.stringify({plans:[{destination:'Natal'}],checks:['docs']});
 await page.evaluate(([key,value])=>localStorage.setItem(key,value),[key,value]);
 const input=page.locator('#tc-plan-form [name=destination]');
 await input.fill('Salvador');
 await page.locator('#tc-plan-form button').click();
 await expect(input).toHaveValue('Salvador');
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(value);
 await page.evaluate(()=>window.go('traveler'));
 await expect(page.locator('.tc-plan h3')).toHaveText('Natal');
});

test('archive credit follows the visible photo after a broken cover and never duplicates the gallery',async({page})=>{
 test.skip(!offlineQA,'Local catalog fixture');
 await page.setViewportSize({width:320,height:720});
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.resorts=[{id:'qa-archive',is_catalog:true,name:'The Grandview at Las Vegas',city:'Las Vegas',country:'USA',
   cover_url:'https://example.invalid/broken-cover.jpg',gallery_urls:['https://example.invalid/broken-second.jpg']}];
  window.selectedResortId='qa-archive';await window.go('resort');
 });
 const cover=page.locator('.resort-detail-card'),gallery=page.locator('.resort-gallery');
 await expect(cover.locator('img')).toHaveAttribute('src',/\/grandview\.jpg$/);
 await expect(cover.locator('.ss-photo-credit')).toHaveCount(1);
 await expect(cover.locator('.ss-photo-credit')).toHaveAttribute('href','/creditos.html#grandview');
 await expect(cover.locator('.ss-photo-credit')).toContainText('Arquivo 2009');
 await gallery.scrollIntoViewIfNeeded();
 await expect(gallery.locator('img')).toHaveCount(1);
 await expect(gallery.locator('img')).toHaveAttribute('src',/\/grandview-2\.jpg$/);
 await expect(gallery.locator('.ss-photo-credit')).toContainText('Arquivo 2025');
 await expect(gallery.locator('.ss-photo-credit')).toHaveAttribute('href','/creditos.html#grandview-2');
 expect(await gallery.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
});

test('archive credit labels the complex, not an individual unit, in three languages',async({page})=>{
 test.skip(!offlineQA,'Local catalog fixture');
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  const row={name:'Anfi Resorts',city:'Mogan',country:'Spain',is_catalog:true};
  window.resorts=[{...row,id:'qa'}, {...row,id:'other',city:'Madrid'}];
  window.selectedResortId='qa';await window.go('resort');
 });
 const credit=page.locator('.resort-detail-card .ss-photo-credit');
 for(const [lang,text] of [['pt','Vista do complexo Anfi del Mar'],['en','View of the Anfi del Mar complex'],['es','Vista del complejo Anfi del Mar']]){
  await page.evaluate(lang=>window.translateSwapStay(lang),lang);
  await expect(credit).toContainText(text);
  await expect(credit).toContainText('2011');
  await expect(credit).toHaveAttribute('href','/creditos.html#anfi-del-mar');
 }
 await page.evaluate(async()=>{window.selectedResortId='other';await window.go('resort')});
 await expect(page.locator('.ss-photo-credit')).toHaveCount(0);
 await expect(page.locator('.resort-detail-card .ss-landscape')).toBeVisible();
});

test('archive credit and broken thumbnail leave together without affecting another photo',async({page})=>{
 test.skip(!offlineQA,'Local catalog fixture');
 await page.route('**/assets/stays/ko-olina-2.jpg',r=>r.fulfill({status:404,body:''}));
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  window.resorts=[{id:'qa-k',name:"Marriott's Ko Olina Beach Club",city:'Kapolei',country:'USA',is_catalog:true}];
  window.selectedResortId='qa-k';await window.go('resort');
 });
 const gallery=page.locator('.resort-gallery');
 await gallery.scrollIntoViewIfNeeded();
 await expect(gallery.locator('img')).toHaveCount(1);
 await expect(gallery.locator('img')).toHaveAttribute('src',/\/ko-olina-3\.jpg$/);
 await expect(gallery.locator('.ss-photo-credit')).toHaveAttribute('href','/creditos.html#ko-olina-3');
 await expect(page.locator('a[href="/creditos.html#ko-olina-2"]')).toHaveCount(0);
 await expect(page.locator('.resort-detail-card .ss-photo-credit')).toHaveAttribute('href','/creditos.html#ko-olina');
});

async function panelFixture(page){
 await prepareDecisions(page);
 await page.evaluate(()=>{
  const m=mailbox;
  window.profile={id:'viewer',full_name:'Membro fictício'};
  window.isLumaAdmin=true;
  m.calls=[];m.version='A';
  m.switchPanel=()=>{window.isLumaAdmin=false;m.next()};
  m.pause=async name=>{
   if(name===m.stage&&!m.blocked){m.blocked=true;await m.gate}
  };
  const from=sb.from;
  sb.from=table=>{
   const q=from(table);
   let titles=false;
   q.in=()=>{titles=true;return q};
   q.then=async resolve=>{
    if(table==='rental_bookings'){
     await m.pause('history');
     return resolve({data:[{id:'demo',status:'confirmed',listing_id:'demoA',renter_id:'viewer',start_date:'2027-02-01',end_date:'2027-02-08'}],count:1});
    }
    if(table==='listings'&&titles){
     await m.pause('titles');
     return resolve({data:[{id:'demoA',owner_id:'host',title:'Reserva fictícia A'}]});
    }
    resolve({data:[],count:0});
   };
   return q;
  };
  Object.defineProperty(sb,'functions',{configurable:true,value:{invoke:async(name,{body})=>{
   const id=m.version,key=body.action;
   m.calls.push(key);
   await m.pause(key);
   if(m.fail===key)return {error:{message:'synthetic service failure'}};
   if(key==='classification_records')return {data:{records:[{full_name:'Cliente fictício '+(body.search||id)}],total:60}};
   if(key==='support_cases')return {data:{cases:[{subject:'Caso fictício '+id,id:'case-demo',priority:'normal',status:'open',created_at:'2027-01-01T11:00:00Z'}]}};
   return {data:{metrics:{total_users:0}}};
  }}});
 });
}

for(const point of ['history','titles'])test('dashboard handoff ignores a late '+point+' response after a session change',async({page})=>{
 await panelFixture(page);
 await page.evaluate(point=>{mailbox.delay(point);mailbox.pending=window.go('dashboard')},point);
 await page.waitForFunction(()=>mailbox.blocked);
 await page.evaluate(async()=>{
  mailbox.switchPanel();
  document.querySelector('#main').textContent='Nova sessão';
  mailbox.release();await mailbox.pending;
 });
 await expect(page.locator('#main')).toHaveText('Nova sessão');
 expect(await page.evaluate(()=>localStorage.getItem('swapstay:bookings:v1:viewer'))).toBeNull();
});

test('dashboard handoff keeps the latest screen during a late customer dashboard response',async({page})=>{
 await panelFixture(page);
 await page.evaluate(()=>{mailbox.delay('titles');mailbox.pending=window.go('dashboard')});
 await page.waitForFunction(()=>mailbox.blocked);
 await page.evaluate(async()=>{await window.go('help');mailbox.release();await mailbox.pending});
 await expect(page.locator('#helpSearch')).toBeVisible();
});

test('dashboard handoff clears the rendered history and only replays offline data of its owner',async({page})=>{
 await panelFixture(page);
 await page.evaluate(()=>window.go('dashboard'));
 await expect(page.locator('.customer-reservation-history')).toContainText('Reserva fictícia A');
 await page.evaluate(async()=>{
  Object.defineProperty(navigator,'onLine',{value:false,configurable:true});
  await window.go('dashboard');
 });
 await expect(page.locator('#main')).toContainText('Reserva fictícia A');
 await page.evaluate(()=>mailbox.switchPanel());
 await expect(page.locator('#main')).not.toContainText('Reserva fictícia A');
 await page.evaluate(()=>window.go('dashboard'));
 await expect(page.locator('#main')).not.toContainText('Reserva fictícia A');
 await expect(page.locator('#main')).toContainText('Nenhuma reserva salva');
});

test('dashboard handoff keeps the newer executive refresh and discards the earlier one',async({page})=>{
 await panelFixture(page);
 await page.evaluate(()=>{mailbox.delay('dashboard');mailbox.pending=window.go('executive')});
 await page.waitForFunction(()=>mailbox.blocked);
 await page.evaluate(async()=>{mailbox.version='B';await window.executivePage();mailbox.release();await mailbox.pending});
 await expect(page.locator('#crmRecordList')).toContainText('Cliente fictício B');
 await expect(page.locator('.sac-case')).toContainText('Caso fictício B');
});

test('dashboard handoff cancels the CRM debounce and removes rendered rows after account switch',async({page})=>{
 await panelFixture(page);
 await page.evaluate(()=>window.go('executive'));
 await expect(page.locator('#crmRecordList')).toContainText('Cliente fictício A');
 await page.locator('#crmRecordSearch').fill('anterior');
 await page.evaluate(()=>mailbox.switchPanel());
 await page.waitForTimeout(420);
 expect(await page.evaluate(()=>mailbox.calls.filter(x=>x==='classification_records').length)).toBe(1);
 await expect(page.locator('#crmRecordList,.sac-case')).toHaveCount(0);
});

test('dashboard handoff ignores old CRM search results after leaving and reopening the panel',async({page})=>{
 await panelFixture(page);
 await page.evaluate(async()=>{await go('executive');mailbox.delay('classification_records')});
 await page.locator('#crmRecordSearch').fill('anterior');
 await page.waitForFunction(()=>mailbox.blocked);
 await page.evaluate(async()=>{await go('help');mailbox.version='B';await go('executive');mailbox.release()});
 await expect(page.locator('#crmRecordList')).toContainText('Cliente fictício B');
 await expect(page.locator('#crmRecordSearch')).toHaveValue('');
});

test('dashboard handoff leaves help intact on a late support update and submits once',async({page})=>{
 await panelFixture(page);
 await page.evaluate(async()=>{await go('executive');mailbox.delay('update_support_case')});
 await page.locator('.sac-case-form').evaluate(f=>{f.requestSubmit();f.requestSubmit()});
 await page.waitForFunction(()=>mailbox.blocked);
 await page.evaluate(async()=>{await go('help');mailbox.release()});
 await expect(page.locator('#helpSearch')).toBeVisible();
 expect(await page.evaluate(()=>mailbox.calls.filter(x=>x==='update_support_case').length)).toBe(1);
});

test('dashboard handoff distinguishes an unavailable metric from a real zero',async({page})=>{
 await panelFixture(page);
 await page.evaluate(async()=>{mailbox.fail='dashboard';await go('executive')});
 const metric=page.locator('.executive-metric strong').first();
 await expect(metric).toHaveText('—');
 await expect(page.locator('#main')).not.toContainText('synthetic service failure');
 await page.evaluate(async()=>{mailbox.fail=null;await window.executivePage()});
 await expect(metric).toHaveText('0');
});

test('dashboard handoff ignores an old query before the next CRM debounce fires',async({page})=>{
 await panelFixture(page);
 await page.evaluate(async()=>{await go('executive');mailbox.delay('classification_records')});
 const field=page.locator('#crmRecordSearch');
 await field.fill('primeiro');
 await page.waitForFunction(()=>mailbox.blocked);
 await page.evaluate(async()=>{
  const field=document.querySelector('#crmRecordSearch');
  field.value='segundo';field.dispatchEvent(new Event('input'));
  mailbox.release();
  await new Promise(resolve=>setTimeout(resolve,0));
  mailbox.interim=document.querySelector('#crmRecordList').textContent;
 });
 expect(await page.evaluate(()=>mailbox.interim)).not.toContain('primeiro');
 await expect(page.locator('#crmRecordList')).toContainText('Cliente fictício segundo');
});

test('dashboard handoff keeps unrelated metrics visible when the CRM list is unavailable',async({page})=>{
 await panelFixture(page);
 await page.evaluate(async()=>{mailbox.fail='classification_records';await go('executive')});
 await expect(page.locator('#crmRecordList')).toContainText('Não foi possível carregar');
 await expect(page.locator('#crmNextPage')).toBeDisabled();
 await expect(page.locator('.executive-metric strong').first()).toHaveText('0');
 await expect(page.locator('.sac-case')).toContainText('Caso fictício A');
 await page.evaluate(()=>{mailbox.fail=null});
 await page.locator('#crmRecordSearch').fill('nova');
 await expect(page.locator('#crmRecordList')).toContainText('Cliente fictício nova');
});

test('dashboard handoff drops an executive response on account transition',async({page})=>{
 await panelFixture(page);
 await page.evaluate(()=>{mailbox.delay('support_cases');mailbox.pending=go('executive')});
 await page.waitForFunction(()=>mailbox.blocked);
 await page.evaluate(async()=>{mailbox.switchPanel();mailbox.release();await mailbox.pending});
 await expect(page.locator('.executive-hero,#crmRecordList,.sac-case')).toHaveCount(0);
});

async function homePreferenceFixture(page){
 await prepareDecisions(page);
 await page.evaluate(()=>{
  const from=sb.from,m=mailbox;
  window.resorts=[{id:'private-match',name:'Casa QA',city:'Cidade Teste',country:'BR',is_catalog:true}];
  m.owners=[];
  sb.from=table=>{
   const q=from(table);
   if(table==='luma_personalization_consents'||table==='luma_travel_profiles'){
    q.eq=(key,id)=>{if(key==='user_id')m.owners.push([table,id]);return q};
    q.maybeSingle=async()=>{
     if(table===m.stage){m.blocked=true;await m.gate}
     return table==='luma_personalization_consents'?{data:{consented:true}}:{data:{travel_preferences:{dream_destination:'Cidade Teste'}}};
    };
   }
   return q;
  };
 });
}

for(const stage of ['luma_personalization_consents','luma_travel_profiles'])test('home recommendations discard delayed '+stage+' after an account change',async({page})=>{
 await homePreferenceFixture(page);
 await page.evaluate(stage=>{mailbox.delay(stage);mailbox.pending=go('home')},stage);
 await page.waitForFunction(()=>mailbox.blocked);
 await page.evaluate(async()=>{
  mailbox.next();document.querySelector('#main').textContent='Outra conta';
  mailbox.release();await mailbox.pending;
 });
 expect(await page.evaluate(()=>mailbox.owners.every(([,owner])=>owner==='viewer'))).toBe(true);
 await expect(page.locator('#main')).toHaveText('Outra conta');
});

test('home recommendations appear for the consenting owner and clear on account change',async({page})=>{
 await homePreferenceFixture(page);
 await page.evaluate(()=>window.go('home'));
 const card=page.locator('[data-resort="private-match"]');
 await expect(card).toBeVisible();
 await page.evaluate(()=>mailbox.next());
 await expect(card).toHaveCount(0);
});

test('help manual finds unaccented multiword searches and restores expanded topics after clearing',async({page})=>{
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(()=>window.go('help'));
 const input=page.locator('#helpSearch'),topics=page.locator('[data-help-topic]');
 await topics.first().locator('summary').click();
 await input.fill('notificacoes mensagens');
 await expect(page.locator('[data-help-topic]:visible')).toHaveCount(1);
 await expect(page.locator('[data-help-topic]:visible')).toContainText('Inbox e notificações');
 await input.fill('xxx-sem-resultado-xyz');
 await expect(page.locator('#helpMatchStatus')).toContainText('Nenhum resultado');
 await page.locator('#helpClear').click();
 await expect(input).toBeFocused();
 await expect(input).toHaveValue('');
 await expect(page.locator('[data-help-topic][open]')).toHaveCount(1);
 await expect(topics.first()).toHaveAttribute('open','');
});

test('help manual keeps search and translated steps together at 320px',async({page})=>{
 await page.setViewportSize({width:320,height:760});
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(()=>window.go('help'));
 const input=page.locator('#helpSearch');
 await input.fill('RCI');
 for(const [language,label,title,question,detail] of [
  ['en','Search the guide','How to use SwapStay','Request an exchange','review your proposal'],
  ['es','Buscar en la guía','Cómo usar SwapStay','Solicitar un intercambio','revisar tu propuesta'],
  ['pt','Buscar no manual','Como usar o SwapStay','Solicitar uma troca','analisar a proposta']
 ]){
  await page.evaluate(lang=>window.translateSwapStay(lang),language);
  await expect(input).toHaveValue('RCI');
  await expect(input).toHaveAccessibleName(label);
  await expect(page.locator('.help-manual h2')).toHaveText(title);
  const card=page.locator('[data-help-topic]:visible');
  await expect(card).toHaveCount(1);
  await expect(card.locator('summary b')).toHaveText(question);
  await expect(card.locator('p')).toContainText(detail);
  expect(await page.locator('.help-manual').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 }
 await page.evaluate(()=>window.translateSwapStay('es'));
 await input.fill('contrasena restablecer');
 await expect(page.locator('[data-help-topic]:visible')).toHaveCount(1);
 await expect(page.locator('[data-help-topic]:visible summary')).toContainText('Recuperar');
});

test('help manual explains local plans separately from booking and offers a working Luma shortcut',async({page})=>{
 test.skip(!offlineQA,'Local help fixture');
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(()=>window.go('help'));
 const input=page.locator('#helpSearch');
 await input.fill('roteiro checklist');
 await expect(page.locator('[data-help-topic]:visible p')).toContainText('neste navegador');
 await expect(page.locator('[data-help-topic]:visible p')).toContainText('não confirma uma reserva');
 await page.locator('#helpTalkLumaBottom').click();
 await expect(page.locator('#swapAiComposer')).toBeVisible();
});

test('partner directory keeps all 28 links and a typed search intact in three languages',async({page})=>{
 test.skip(!offlineQA,'Local partner fixture');
 await page.setViewportSize({width:320,height:720});
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
 await page.evaluate(()=>window.go('stays'));
 const form=page.locator('#ss-br-hotel-search'),links=page.locator('[data-affiliate-service]');
 await expect(links).toHaveCount(28);
 const urls=await links.evaluateAll(items=>items.map(el=>el.href));
 await form.locator('[name=destination]').fill('Foz do Iguaçu');
 await form.locator('[name=guests]').selectOption('3');
 for(const [lang,heading,prompt,guests,action,disclosure] of [
  ['en','Plan every part of your trip.','Destination','3 guests','Explore','commission'],
  ['es','Planifica cada etapa de tu viaje.','Destino','3 huéspedes','Explorar','comisión'],
  ['pt','Planeje cada etapa da sua viagem.','Destino','3 hóspedes','Explorar','comissão']
 ]){
  await page.evaluate(lang=>window.translateSwapStay(lang),lang);
  await expect(page.locator('.ss-travel-intro h1')).toHaveText(heading);
  await expect(form.getByLabel(prompt,{exact:true})).toHaveValue('Foz do Iguaçu');
  await expect(form.locator('option:checked')).toHaveText(guests);
  await expect(page.locator('.ss-travel-disclosure')).toContainText(disclosure);
  const state=await links.evaluateAll(items=>items.map(a=>({url:a.href,brand:a.dataset.affiliateBrand,label:a.getAttribute('aria-label'),rel:a.rel})));
  expect(state.map(x=>x.url)).toEqual(urls);
  for(const link of state){
   expect(link.label).toContain(action+' '+link.brand);
   expect(link.url).toMatch(/^https:\/\//);
   expect(link.rel).toContain('noopener');
   expect(link.rel).toContain('noreferrer');
  }
  expect(await form.evaluate(f=>f.scrollWidth<=f.clientWidth+1)).toBe(true);
 }
});

for(const [lang,code] of [['pt','pt-br'],['en','en'],['es','es']]){
 test('partner directory uses '+lang+' for hotel search without sending account details',async({page})=>{
  test.skip(!offlineQA,'Booking navigation intercepted locally');
  const calls=[];
  await page.route('https://www.booking.com/**',route=>{
   calls.push(route.request().url());return route.fulfill({body:'<title>Local fixture</title>',contentType:'text/html'});
  });
  await page.goto(baseURL,{waitUntil:'domcontentloaded'});await enterPublicApp(page);
  await page.evaluate(async lang=>{await go('stays');await window.translateSwapStay(lang)},lang);
  const f=page.locator('#ss-br-hotel-search');
  await f.locator('[name=destination]').fill('São Paulo & região');
  await f.locator('[name=guests]').selectOption('4');
  await f.locator('[name=checkin]').fill('2030-04-09');
  await f.locator('[name=checkout]').fill('2030-04-09');
  await f.locator('button').click();
  await expect(f.locator('[name=checkout]')).toBeFocused();
  expect(calls).toHaveLength(0);
  await f.locator('[name=checkout]').fill('2030-04-12');
  await f.locator('button').click();
  await expect.poll(()=>calls.length).toBe(1);
  const url=new URL(calls[0]);
  expect(url.pathname).toBe('/searchresults.html');
  expect(Object.fromEntries(url.searchParams)).toEqual({ss:'São Paulo & região',checkin:'2030-04-09',checkout:'2030-04-12',group_adults:'4',no_rooms:'1',group_children:'0',lang:code});
 });
}

async function prepareSaved(page){
 await prepareDecisions(page);
 await page.evaluate(()=>{
  const m=mailbox;
  m.listing={listing_id:'week1',owner_id:'host',resort_name:'Hotel Exemplo',listing_type:'exchange'};
  m.post={id:'post1',author_id:'host',content:'Momento fictício',profiles:{full_name:'Conta fictícia'},likes:2};
  m.calls=[];
  window.posts=[{...m.post}];
  m.wait=async stage=>{if(!m.blocked&&m.stage===stage){m.blocked=true;await m.gate}};
  sb.rpc=async name=>{
   await m.wait(name);
   return {data:name==='marketplace_listings'?[m.listing]:[]};
  };
  sb.from=table=>{
   let op='read',record={};
   const q={select:()=>q,eq:(k,v)=>{record[k]=v;return q},order:()=>q,limit:()=>q,in:()=>q,range:()=>q,
    insert:v=>{op='insert';record=v;return q},upsert:v=>{op='upsert';record=v;return q},delete:()=>{op='delete';return q},
    maybeSingle:()=>{op='single';return q},
    then:async done=>{
     m.calls.push([table,op,record.user_id||record.author_id||record.reporter_id]);
     await m.wait(table);
     if(m.failure===table)return done({error:{code:m.code||'TEST',message:'Interrupção simulada'}});
     const items={posts:[m.post],saved_posts:[{post_id:'post1'}],saved_listings:[{listing_id:'week1'}],weeks:[{id:'private'}],notifications:[{id:'notice'}]};
     const data=items[table]||[];
     done({data:op==='single'?data[0]||null:data,count:2});
    }};
   return q;
  };
  m.newScreen=()=>{m.next();document.getElementById('main').textContent='Outra conta'};
 });
}
for(const stage of ['marketplace_listings','saved_posts','post_media']){
 test('saved handoff stops reading private rows after a switch at '+stage,async({page})=>{
  await prepareSaved(page);
  await page.evaluate(stage=>{mailbox.delay(stage);mailbox.job=go('saved')},stage);
  await page.waitForFunction(()=>mailbox.blocked);
  const result=await page.evaluate(async()=>{
   const before=mailbox.calls.length;
   mailbox.newScreen();await mailbox.settle();
   return [document.getElementById('main').textContent,mailbox.calls.slice(before)];
  });
  expect(result).toEqual(['Outra conta',[]]);
 });
}
test('saved handoff discards delayed base data including a return to the same member',async({page})=>{
 await prepareSaved(page);
 await page.evaluate(()=>{mailbox.delay('saved_listings');mailbox.job=loadBase({deferCatalog:true})});
 await page.waitForFunction(()=>mailbox.blocked);
 const data=await page.evaluate(async()=>{
  mailbox.next();window.user={id:'viewer'};window.dispatchEvent(new Event('ss-account-change'));
  window.savedListingIds=['new'];window.weeks=[];window.notifications=[];
  await mailbox.settle();return [savedListingIds,weeks,notifications];
 });
 expect(data).toEqual([['new'],[],[]]);
});
for(const table of ['saved_listings','saved_posts','post_likes']){
 test('saved handoff limits repeated writes and ignores old receipts for '+table,async({page})=>{
  await prepareSaved(page);
  await page.evaluate(table=>{
   const m=mailbox;m.delay(table);
   const perform=()=>table==='saved_listings'?toggleSavedListing('week1'):table==='saved_posts'?savePost('post1',false):likePost('post1',false);
   m.job=Promise.all([perform(),perform()]);
  },table);
  await page.waitForFunction(()=>mailbox.blocked);
  const data=await page.evaluate(async table=>{
   mailbox.newScreen();window.savedListingIds=['new'];window.posts=[{...mailbox.post}];
   document.getElementById('main').innerHTML='<button data-like="post1" data-postsave="post1">Outra conta</button>';
   await mailbox.settle();
   return [mailbox.calls.filter(x=>x[0]===table),savedListingIds,document.getElementById('main').textContent];
  },table);
  expect(data).toEqual([[[table,'insert','viewer']],['new'],'Outra conta']);
 });
}
test('saved handoff preserves a draft, focus and both card states on save and retry',async({page})=>{
 await prepareSaved(page);
 const state=await page.evaluate(async()=>{
  const m=mailbox,main=document.getElementById('main');
  main.innerHTML='<input id="draft" value="Viagem de teste">'+listingCard(m.listing).repeat(2);
  const button=main.querySelector('[data-save-listing]');button.focus();
  m.failure='saved_listings';
  let failed=false;try{await toggleSavedListing('week1')}catch{failed=true}
  const size=savedListingIds.length;
  m.code='23505';await toggleSavedListing('week1');
  return [failed,size,savedListingIds,document.activeElement===button,document.getElementById('draft')?.value,
   [...main.querySelectorAll('[data-save-listing]')].map(b=>b.getAttribute('aria-pressed'))];
 });
 expect(state).toEqual([true,0,['week1'],true,'Viagem de teste',['true','true']]);
});
test('saved handoff removes only the selected items, translates empty states and clears on logout',async({page})=>{
 await prepareSaved(page);
 await page.setViewportSize({width:320,height:720});
 await page.evaluate(async()=>{window.savedListingIds=['week1'];window.posts[0].saved=true;await go('saved')});
 await expect(page.locator('.saved-social-post')).toHaveCount(1);
 await page.locator('[data-save-listing]').click();
 await expect(page.locator('.saved-section .empty')).toHaveCount(1,{timeout:2500});
 await page.evaluate(()=>savePost('post1',true));
 await expect(page.locator('.saved-section .empty')).toHaveCount(2,{timeout:2500});
 for(const [lang,title] of [['en','Saved offers'],['es','Ofertas guardadas'],['pt','Ofertas salvas']]){
  await page.evaluate(lang=>document.querySelector('[data-language="'+lang+'"]').click(),lang);
  await expect(page.locator('.saved-section h2').first()).toHaveText(title,{timeout:2000});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await page.evaluate(()=>mailbox.next());
 await expect(page.locator('.saved-section')).toHaveCount(0);
});
for(const action of ['switch','edit','leave']){
 test('saved handoff preserves the active feed preferences screen on '+action,async({page})=>{
  await prepareSaved(page);
  await page.evaluate(()=>{
   document.getElementById('main').innerHTML='<input id="feedprefdest" value="Praia"><input id="feedprefinterest"><input id="feedprefresort">';
   mailbox.delay('user_preferences');mailbox.job=Promise.all([saveFeedPreferences(),saveFeedPreferences()]);
  });
  await page.waitForFunction(()=>mailbox.blocked);
  const result=await page.evaluate(async action=>{
   if(action==='leave')await go('help');
   else if(action==='switch')mailbox.newScreen();
   else document.getElementById('feedprefdest').value='Serra';
   const current=document.getElementById('main').firstChild;
   await mailbox.settle();
   return [mailbox.calls.filter(x=>x[0]==='user_preferences').length,current.isConnected,window.page];
  },action);
  expect(result).toEqual([1,true,action==='leave'?'help':'home']);
 });
}

for(const stage of ['posts','comments']){
 test('social handoff cancels post details when the viewer changes during '+stage,async({page})=>{
  await prepareSaved(page);
  await page.evaluate(stage=>{mailbox.delay(stage);mailbox.job=openPostDetail('post1')},stage);
  await page.waitForFunction(()=>mailbox.blocked);
  const result=await page.evaluate(async()=>{
   const before=mailbox.calls.length;
   mailbox.next();window.posts=[];await mailbox.settle();
   return [document.querySelectorAll('.post-detail-modal').length,posts.length,mailbox.calls.slice(before)];
  });
  expect(result).toEqual([0,0,[]]);
 });
}
for(const form of ['commentform','postReportForm']){
 for(const change of ['switch','replace']){
  test('social handoff protects the next dialog after '+change+' on '+form,async({page})=>{
   await prepareSaved(page);
   await page.evaluate(async form=>{
    const m=mailbox;
    if(form==='commentform')await commentModal('post1');else await reportPostModal('post1');
    const el=document.getElementById(form);
    el.querySelector('textarea').value='Teste privado';
    if(el.elements.reason)el.elements.reason.value='spam';
    m.table=form==='commentform'?'comments':'post_reports';m.delay(m.table);
    const send=()=>el.onsubmit({preventDefault(){},target:el,currentTarget:el});
    m.job=Promise.all([send(),send()]);
   },form);
   await page.waitForFunction(()=>mailbox.blocked);
   const result=await page.evaluate(async change=>{
    if(change==='switch')mailbox.next();
    const cleared=!document.querySelector('#postReportForm,#commentform');
    modal('Nova conversa','<p id="nextDraft">Novo rascunho</p>');
    await mailbox.settle();
    return [mailbox.calls.filter(x=>x[0]===mailbox.table&&x[1]==='insert').length,cleared,!!document.getElementById('nextDraft')];
   },change);
   expect(result).toEqual([1,change==='switch',true]);
  });
 }
}
test('social handoff still opens public details and keeps likes and save state in sync',async({page})=>{
 await prepareSaved(page);
 await page.evaluate(()=>{window.user=null;window.dispatchEvent(new Event('ss-account-change'));return openPostDetail('post1')});
 await expect(page.locator('.post-detail-caption-text')).toHaveText('Momento fictício',{timeout:2200});
 expect(await page.evaluate(()=>mailbox.calls.some(x=>x[0]==='saved_posts'))).toBe(false);
 await page.evaluate(async()=>{mailbox.next();await openPostDetail('post1')});
 await page.locator('.post-detail-modal [data-like]').click();
 await expect(page.locator('[data-post-like-count]')).toContainText('3',{timeout:2000});
 await page.locator('.post-detail-modal [data-postsave]').click();
 await expect(page.locator('.post-detail-modal [data-postsave]')).toHaveAttribute('aria-pressed','false');
 await page.evaluate(()=>mailbox.next());
 await expect(page.locator('.post-detail-modal')).toHaveCount(0);
});
test('social handoff allows comment retry and a completed report for the active viewer',async({page})=>{
 await prepareSaved(page);
 const result=await page.evaluate(async()=>{
  const m=mailbox;
  const submit=el=>el.onsubmit({preventDefault(){},currentTarget:el,target:el});
  await commentModal('post1');
  const form=document.getElementById('commentform');
  form.elements.content.value='Teste local';m.failure='comments';
  await submit(form);
  const retry=form.isConnected&&form.elements.content.value==='Teste local'&&!form.querySelector('[type=submit]').disabled;
  m.failure=null;await submit(form);
  const opened=!!document.querySelector('.post-detail-caption-text');
  await reportPostModal('post1');
  const report=document.getElementById('postReportForm');
  report.elements.reason.value='spam';await submit(report);
  return [retry,opened,report.isConnected,m.calls.filter(row=>row[1]==='insert').map(row=>row[0])];
 });
 expect(result).toEqual([true,true,false,['comments','comments','post_reports']]);
});

async function prepareOwnerActions(page,stage){
 await prepareMedia(page,stage);
 await page.evaluate(()=>{
  const m=mailbox,from=sb.from;
  m.base=SUPA_URL+'/storage/v1/object/public/post-media/';
  m.path='viewer/stories/previous.jpg';
  m.items={
   stories:{id:'s1',author_id:'viewer',media_type:'image',caption:'Story de teste',media_url:m.base+m.path},
   posts:{id:'p1',author_id:'viewer',content:'Post de teste',location:'Natal',media_url:m.base+'viewer/posts/cover.jpg'}
  };
  m.extra=[{media_url:m.items.posts.media_url},{media_url:m.base+'viewer/posts/image%202.jpg'},
   {media_url:m.base+'other/posts/other.jpg'},{media_url:m.base+'viewer/stories/another.jpg'},
   {media_url:m.base+'viewer/posts/%2Fother.jpg'},{media_url:'https://example.invalid/storage/v1/object/public/post-media/viewer/posts/unknown.jpg'}];
  m.requests=[];
  sb.from=table=>{
   if(!['posts','stories','post_media'].includes(table))return from(table);
   let op='read',one=false,fields={},payload;
   const q={select:()=>q,eq:(key,value)=>{fields[key]=value;return q},gt:()=>q,order:()=>q,
    single:()=>{one=true;return q},maybeSingle:()=>{one=true;return q},
    update:data=>{payload=data;op='update';return q},delete:()=>{op='delete';return q},
    then:async done=>{
     m.requests.push([table,op,fields,payload]);
     if(op===m.stage&&!m.blocked){m.blocked=true;await m.gate}
     if(op==='delete'&&m.missing)return done({data:null,count:0});
     if(op==='update'&&m.refuse)return done({error:{message:'Falha simulada',code:'TEST'}});
     const rows=table==='post_media'?m.extra:[m.items[table]];
     done({data:one?rows[0]:rows,count:rows.length});
    }
   };return q;
  };
  sb.storage.from=()=>({
   getPublicUrl:path=>({data:{publicUrl:m.base+path}}),
   remove:async paths=>{m.removals.push(paths);if(m.cleanupFails)throw new Error('Teste de rede');return {}}
  });
  m.edit=async(kind,media=false)=>{
   if(kind==='posts')await editPostModal('p1');else await editStoryModal('s1');
   const form=m.form=document.querySelector('#editpostform,#editstoryform');
   if(media){
    const list=new DataTransfer();
    list.items.add(new File(['unit'],'ensaio.jpg',{type:'image/jpeg'}));
    form.elements.media.files=list.files;
   }
   form.querySelector('textarea').value='Viagem #Sol #sol';
   return form;
  };
  m.submit=()=>m.form.onsubmit({preventDefault(){},target:m.form,currentTarget:m.form});
  m.confirm=async kind=>{
   if(kind==='posts')await deleteOwnPostModal('p1');else await deleteOwnStory('s1');
   return document.querySelector('#confirmDeleteOwnPost,#confirmDeleteOwnStory');
  };
  m.replace=()=>modal('Novo diálogo','<p id="newDialog">Outro assunto</p>');
 });
}

for(const method of ['editPostModal','editStoryModal','deleteOwnPostModal','deleteOwnStory','openStory']){
 test('owner handoff keeps delayed '+method+' out of the next session',async({page})=>{
  await prepareOwnerActions(page,'read');
  await page.evaluate(method=>{mailbox.job=window[method](method.includes('Post')?'p1':'s1')},method);
  await page.waitForFunction(()=>mailbox.blocked,null,{timeout:5000});
  const result=await page.evaluate(async()=>{
   const m=mailbox,reads=m.requests.length;m.next();m.replace();await m.settle();
   return [!!document.getElementById('newDialog'),m.requests.length-reads,window.storyQueue.length];
  });
  expect(result).toEqual([true,0,0]);
 });
}
for(const kind of ['posts','stories']){
 test('owner handoff prevents double submission and preserves new '+kind+' edits',async({page})=>{
  await prepareOwnerActions(page,'update');
  await page.evaluate(async kind=>{
   const m=mailbox;await m.edit(kind);m.job=Promise.all([m.submit(),m.submit()]);
  },kind);
  await page.waitForFunction(()=>mailbox.blocked,null,{timeout:5000});
  const result=await page.evaluate(async()=>{
   const m=mailbox;
   m.form.querySelector('textarea').value='Rascunho posterior';
   await m.settle();
   const updates=m.requests.filter(r=>r[1]==='update');
   return [updates.length,updates[0][2].author_id,m.form.isConnected,m.form.querySelector('textarea').value,updates[0][3]];
  });
  expect(result.slice(0,4)).toEqual([1,'viewer',true,'Rascunho posterior']);
  if(kind==='stories')expect(result[4]).toMatchObject({caption:'Viagem #Sol #sol',media_type:'image'});
  else expect(result[4]).toMatchObject({content:'Viagem #Sol #sol',location:'Natal',hashtags:['sol']});
 });
 test('owner handoff invalidates detached '+kind+' edit and removal controls',async({page})=>{
  await prepareOwnerActions(page,'none');
  const result=await page.evaluate(async kind=>{
   const m=mailbox;await m.edit(kind);const button=await m.confirm(kind);
   m.next();const dismissed=!button.isConnected;
   m.replace();await m.submit();await button.onclick();
   return [dismissed,m.requests.filter(r=>r[1]!=='read').length,m.removals.length,!!document.getElementById('newDialog')];
  },kind);
  expect(result).toEqual([true,0,0,true]);
 });
 test('owner handoff stops after a pending '+kind+' removal changes accounts',async({page})=>{
  await prepareOwnerActions(page,'delete');
  await page.evaluate(async kind=>{const m=mailbox,b=await m.confirm(kind);m.job=Promise.all([b.onclick(),b.onclick()])},kind);
  await page.waitForFunction(()=>mailbox.blocked,null,{timeout:5000});
  const result=await page.evaluate(async()=>{
   const m=mailbox;m.next();m.replace();await m.settle();
   return [m.requests.filter(r=>r[1]==='delete').length,m.removals.length,!!document.getElementById('newDialog')];
  });
  expect(result).toEqual([1,0,true]);
 });
}
test('owner handoff requires a returned row and restricts cleanup to confirmed post paths',async({page})=>{
 await prepareOwnerActions(page,'none');
 const result=await page.evaluate(async()=>{
  const m=mailbox;m.missing=true;
  const button=await m.confirm('posts');await button.onclick();
  const first=[button.isConnected,!button.disabled,m.removals.length];m.missing=false;
  if(button.isConnected)await button.onclick();
  return [first,m.removals];
 });
 expect(result).toEqual([[true,true,0],[['viewer/posts/cover.jpg','viewer/posts/image 2.jpg']]]);
});
test('owner handoff retains the new story file after an old media cleanup error',async({page})=>{
 await prepareOwnerActions(page,'none');
 const result=await page.evaluate(async()=>{
  const m=mailbox;m.cleanupFails=true;await m.edit('stories',true);
  try{await m.submit()}catch{m.threw=true}
  return [m.paths.length,m.requests.filter(x=>x[1]==='update').length,m.removals,!!m.threw];
 });
 expect(result).toEqual([1,1,[['viewer/stories/previous.jpg']],false]);
});
test('owner handoff lets a viewer type another private story reply while sending',async({page})=>{
 await prepareOwnerActions(page,'reply');
 const result=await page.evaluate(async()=>{
  const m=mailbox,from=sb.from;
  m.items.stories.author_id='host';m.items.stories.media_url='/apple-touch-icon.png';
  sb.from=table=>{
   if(table!=='story_interactions')return from(table);
   const q={select:()=>q,eq:()=>q,maybeSingle:async()=>({data:null}),
    insert:async row=>{m.sent.push(row.body);await m.gate;return {}}};
   return q;
  };
  await openStory('s1');
  const input=document.querySelector('.ss-replies input'),send=document.querySelector('.ss-replies [data-send]');
  input.value='Primeira mensagem';const pending=send.onclick();
  input.value='Novo texto';m.release();await pending;
  const next=input.value;m.next();await send.onclick();
  return [next,m.sent,!!document.querySelector('.story-viewer'),storyQueue.length];
 });
 expect(result).toEqual(['Novo texto',['Primeira mensagem'],false,0]);
});
test('owner handoff confirms the selected story only once in the viewer',async({page})=>{
 await prepareOwnerActions(page,'none');
 const data=await page.evaluate(async()=>{
  const m=mailbox;m.items.stories.media_url='/apple-touch-icon.png';
  await openStory('s1');await storyOptionsModal('s1');await confirmDeleteStory();
  const b=document.getElementById('confirmDeleteStory');await Promise.all([b.onclick(),b.onclick()]);
  return [m.requests.filter(r=>r[1]==='delete').length,storyQueue.length,m.removals.length,!!document.querySelector('#confirmDeleteStory')];
 });
 expect(data).toEqual([1,0,0,false]);
});
test('owner handoff cancels the replacement upload when the editor changes accounts',async({page})=>{
 await prepareOwnerActions(page,'upload');
 await page.evaluate(async()=>{await mailbox.edit('stories',true);mailbox.job=mailbox.submit()});
 await page.waitForFunction(()=>mailbox.blocked,null,{timeout:5000});
 const result=await page.evaluate(async()=>{
  const m=mailbox;m.next();m.replace();await m.settle();
  return [m.paths.length,m.paths[0].includes('ensaio'),m.requests.some(row=>row[1]==='update'),m.removals.length,!!document.getElementById('newDialog')];
 });
 expect(result).toEqual([1,false,false,0,true]);
});
for(const [lang,caption,save,story] of [['en','Caption','Save changes','Edit story'],['es','Descripción','Guardar cambios','Editar historia'],['pt','Legenda','Salvar alterações','Editar story']]){
 test('owner handoff keeps the editor draft in '+lang,async({page})=>{
  await prepareOwnerActions(page,'none');
  await page.evaluate(async lang=>{
   await mailbox.edit('stories');document.querySelector('[data-language="'+lang+'"]').click();
  },lang);
  await expect(page.locator('#editstoryform label').first()).toHaveText(caption,{timeout:2800});
  await expect(page.locator('#editstoryform button[type="submit"]')).toHaveText(save,{timeout:2000});
  await expect(page.locator('#modalroot h2')).toHaveText(story,{timeout:2000});
  await expect(page.locator('#editstoryform textarea')).toHaveValue('Viagem #Sol #sol');
  await page.evaluate(()=>mailbox.edit('posts').then(()=>{}));
  await expect(page.locator('#editpostform label').first()).toHaveText(caption,{timeout:2000});
  await expect(page.locator('#editpostform button[type=submit]')).toHaveText(save,{timeout:2000});
 });
}
for(const kind of ['posts','stories']){
 test('owner handoff keeps the '+kind+' editor usable after a rejected save through the real button',async({page})=>{
  await prepareOwnerActions(page,'none');
  await page.evaluate(async kind=>{mailbox.refuse=true;await mailbox.edit(kind)},kind);
  const button=page.locator('[data-owner-dialog] button[type=submit]');
  await button.click();
  await expect(button).toBeEnabled({timeout:2500});
  await expect(page.locator('[data-owner-dialog] textarea')).toHaveValue('Viagem #Sol #sol');
  await page.evaluate(()=>{mailbox.refuse=false});
  await button.click();
  await expect(button).toHaveCount(0,{timeout:3000});
  expect(await page.evaluate(()=>mailbox.requests.filter(r=>r[1]==='update').map(r=>r[2].author_id))).toEqual(['viewer','viewer']);
 });
}

async function preparePeriods(page,stage='none'){
 await prepareMedia(page,stage);
 await page.evaluate(()=>{
  const m=mailbox,from=sb.from;
  m.resort={id:'r1',name:'Resort da Serra',city:'Gramado',state:'RS',is_catalog:true};
  m.own={id:'o1',owner_id:'viewer',resort_id:'r1',resorts:m.resort,unit_identifier:'Unidade fictícia',ownership_type:'fractional'};
  m.week={id:'w1',ownership_id:'o1',ownerships:m.own,status:'available',start_date:'2032-02-26',end_date:'2032-03-04'};
  m.listing={id:'l1',owner_id:'viewer',week_id:'w1',listing_type:'exchange',status:'active',desired_regions:['Fortaleza'],date_flexibility_days:0};
  window.resorts=[m.resort];window.weeks=[m.week];m.history=[];m.complete=false;
  m.wait=async point=>{if(point===m.stage&&!m.blocked){m.blocked=true;await m.gate}};
  sb.from=table=>{
   if(!['weeks','ownerships','resorts','listings'].includes(table))return from(table);
   let op='read',payload={},where={},single=false;
   const q={select:()=>q,eq:(k,v)=>{where[k]=v;return q},order:()=>q,range:()=>q,limit:()=>q,
    single:()=>{single=true;return q},maybeSingle:()=>{single=true;return q},
    update:r=>{op='update';payload=r;return q},insert:r=>{op='insert';payload=r;return q},
    then:async done=>{
     const tag=op+'-'+table;
     m.history.push([tag,payload,where]);await m.wait(tag);
     if(m.reject===tag)return done({status:400,error:{message:'Erro fictício',code:'TEST'}});
     const records={weeks:[m.week,...(m.more||[])],ownerships:[m.own],resorts:[m.resort],listings:[m.listing]};
     const rows=op==='read'?records[table]:[{...payload,id:table==='ownerships'?'newOwner':'newItem'}];
     done({data:single?rows[0]:rows,error:null});
    }};
   return q;
  };
  sb.rpc=async(name,args)=>{
   m.history.push([name,args]);await m.wait(name);
   if(name===m.reject)return {status:400,error:{message:'Erro fictício',code:'TEST'}};
   if(name==='marketplace_listings'&&m.marketError)throw new Error('Atualização indisponível');
   return {data:name==='create_listing'?{id:'newListing'}:[]};
  };
  m.replace=()=>{m.next();modal('Nova conta','<p id="newDialog">Outro assunto</p>');document.getElementById('main').textContent='Outra conta'};
  m.register=async()=>{
   await ownershipModal();
   const form=document.getElementById('ownershipform'),f=form.elements;
   f.resort_search.value=m.resort.name;f.resort_id.value='r1';f.unit_identifier.value='Cota fictícia';
   f.start_date.value=m.week.start_date;f.end_date.value=m.week.end_date;f.ownership_declaration.checked=true;
   return form;
  };
  m.publish=async(withFile=false)=>{
   await publishModal('w1');
   const form=document.getElementById('publishform'),f=form.elements;
   f.title.value='Oferta fictícia';f.price.value='2100';
   if(withFile){const list=new DataTransfer();list.items.add(new File(['unit'],'imagem-privada.png',{type:'image/png'}));f.listing_image.files=list.files}
   return form;
  };
 });
}
for(const [stage,method] of [['read-weeks','renderWeeks'],['read-listings','editExchangePreferences'],['swapstay_find_exchange_matches','findExchangeMatches']]){
 test('period handoff ignores delayed '+method+' after switching accounts',async({page})=>{
  await preparePeriods(page,stage);
  await page.evaluate(method=>{mailbox.job=method==='renderWeeks'?go('weeks'):window[method]('l1')},method);
  await page.waitForFunction(()=>mailbox.blocked,null,{timeout:5000});
  const state=await page.evaluate(async()=>{
   const m=mailbox;m.replace();window.weeks=[];await m.settle();
   return [!!document.getElementById('newDialog'),document.getElementById('main').textContent,weeks.length];
  });
  expect(state).toEqual([true,'Outra conta',0]);
 });
}
test('period handoff shows only owned periods and clears their details when the account changes',async({page})=>{
 await preparePeriods(page);
 const state=await page.evaluate(async()=>{
  const m=mailbox;m.more=[{...m.week,id:'w2',ownership_id:'o2',ownerships:{...m.own,id:'o2',owner_id:'other'}}];
  await go('weeks');const before=[...document.querySelectorAll('[data-weekstatus]')].map(b=>b.dataset.weekstatus);
  m.next();return [before,!!document.querySelector('.week-period-card,.week-property-card'),weeks.length];
 });
 expect(state).toEqual([['w1'],false,0]);
});
for(const stage of ['insert-ownerships','insert-weeks','create_listing','update-listings']){
 test('period handoff stops stale writes and UI updates at '+stage,async({page})=>{
  await preparePeriods(page,stage);
  await page.evaluate(async stage=>{
   const m=mailbox;
   let form;
   if(stage==='create_listing')form=await m.publish(true);
   else if(stage==='update-listings'){await editExchangePreferences('l1');form=document.getElementById('matchpreferencesform')}
   else form=await m.register();
   m.form=form;form.requestSubmit();
  },stage);
  await page.waitForFunction(()=>mailbox.blocked,null,{timeout:5000});
  const before=await page.evaluate(()=>{
   const m=mailbox;m.next();const detached=!m.form.isConnected;
   modal('Outra conta','<p id="newDialog">Novo formulário</p>');m.release();return [detached,m.history.length];
  });
  await page.waitForFunction(()=>mailbox.form.dataset.busySubmit!=='1',null,{timeout:5000});
  const after=await page.evaluate(()=>[!!document.getElementById('newDialog'),mailbox.history.length,mailbox.removals.length]);
  expect([before[0],...after]).toEqual([true,true,before[1],0]);
 });
}
test('period handoff starts ownership with a newly registered noncatalog resort',async({page})=>{
 await preparePeriods(page);
 await page.evaluate(async()=>{
  await resortModal();const f=document.getElementById('resortform');
  f.elements.name.value='Hotel de teste';f.elements.city.value='Fortaleza';f.requestSubmit();
 });
 await expect(page.locator('#ownershipResortId')).toHaveValue('newItem',{timeout:2500});
 await expect(page.locator('#ownershipResortSearch')).toHaveValue('Hotel de teste');
 await page.locator('#ownershipResortSearch').fill('serra');
 await page.locator('[data-resort-choice="r1"]').press('Enter');
 await expect(page.locator('#ownershipResortId')).toHaveValue('r1',{timeout:2200});
});
test('period handoff preserves the accepted photo after refresh failure and avoids a second listing',async({page})=>{
 await preparePeriods(page);
 await page.evaluate(async()=>{
  const m=mailbox;m.marketError=true;const form=m.form=await m.publish(true);
  form.requestSubmit();form.requestSubmit();
 });
 await page.waitForFunction(()=>mailbox.form.dataset.busySubmit!=='1',null,{timeout:5000});
 const state=await page.evaluate(()=>[mailbox.history.filter(row=>row[0]==='create_listing').length,mailbox.removals,mailbox.paths[0]?.includes('imagem-privada'),mailbox.form.isConnected]);
 expect(state).toEqual([1,[],false,false]);
});
test('period handoff only discards an unaccepted offer image once on a definite rejection',async({page})=>{
 await preparePeriods(page);
 await page.evaluate(async()=>{
  const m=mailbox;m.reject='create_listing';m.form=await m.publish(true);m.form.requestSubmit();
 });
 await page.waitForFunction(()=>mailbox.form.dataset.busySubmit!=='1',null,{timeout:5000});
 expect(await page.evaluate(()=>[mailbox.removals.length,mailbox.form.isConnected,mailbox.form.elements.title.value])).toEqual([1,true,'Oferta fictícia']);
});
for(const [type,end,allowed] of [['fractional','2032-03-03',false],['fractional','2032-03-04',true],['other','2032-02-27',true],['timeshare','2032-02-28',true]]){
 test('period handoff checks formal weeks separately for '+type+' ending '+end,async({page})=>{
  await preparePeriods(page);
  await page.evaluate(async({type,end})=>{
   const m=mailbox;m.own.ownership_type=type;m.week.end_date=end;
   const form=m.form=await m.publish();
   const f=form.elements;f.listing_type.value='exchange';f.listing_type.dispatchEvent(new Event('change'));
   f.date_flexibility_days.value='0';f.desired_regions.value='Gramado, Fortaleza';
   form.requestSubmit();
  },{type,end});
  await page.waitForFunction(()=>mailbox.form.dataset.busySubmit!=='1',null,{timeout:5000});
  const writes=await page.evaluate(()=>mailbox.history.filter(row=>row[0]==='create_listing'));
  expect(writes).toHaveLength(allowed?1:0);
  if(allowed)expect(writes[0][1]).toMatchObject({p_price:null,p_listing_type:'exchange',p_date_flexibility_days:0,p_desired_regions:['Gramado','Fortaleza']});
  else await expect(page.locator('#publishform')).toBeVisible();
 });
}
test('period handoff blocks a zero-length week without blocking an adjacent period',async({page})=>{
 await preparePeriods(page);
 const values=await page.evaluate(async()=>{
  const m=mailbox;await weekModal('o1');
  const form=m.form=document.getElementById('weekform');
  form.elements.start_date.value=m.week.end_date;form.elements.end_date.value=m.week.end_date;
  form.requestSubmit();await new Promise(resolve=>setTimeout(resolve,0));
  return [m.history.filter(r=>r[0]==='insert-weeks').length,form.isConnected];
 });
 expect(values).toEqual([0,true]);
 await page.evaluate(()=>{mailbox.form.elements.end_date.value='2032-03-11';mailbox.form.requestSubmit()});
 await page.waitForFunction(()=>!mailbox.form.isConnected,null,{timeout:3500});
 expect(await page.evaluate(()=>mailbox.history.filter(r=>r[0]==='insert-weeks').length)).toBe(1);
});
test('period handoff keeps the selected ownership type and avoids reusing an old declaration',async({page})=>{
 await preparePeriods(page);
 await page.evaluate(async()=>{
  const m=mailbox;m.form=await m.register();m.form.elements.ownership_type.value='timeshare';
  m.form.elements.ownership_declaration.checked=false;m.form.requestSubmit();
 });
 expect(await page.evaluate(()=>mailbox.history.some(row=>row[0]==='insert-ownerships'))).toBe(false);
 await page.evaluate(()=>{mailbox.form.elements.ownership_declaration.checked=true;mailbox.form.requestSubmit()});
 await page.waitForFunction(()=>!mailbox.form.isConnected,null,{timeout:3000});
 const writes=await page.evaluate(()=>mailbox.history.filter(row=>row[0].startsWith('insert-')));
 expect(writes.map(x=>x[0])).toEqual(['insert-ownerships','insert-weeks']);
 expect(writes[0][1]).toMatchObject({ownership_type:'timeshare',owner_id:'viewer'});
 expect(writes[1][1].ownership_id).toBe('newOwner');
});
test('period handoff prevents overlapping dates only for the same registered share',async({page})=>{
 await preparePeriods(page);
 const attempts=await page.evaluate(async()=>{
  const m=mailbox;
  for(const id of ['o1','o2']){
   await weekModal(id);
   const f=document.getElementById('weekform');
   f.elements.start_date.value=m.week.start_date;f.elements.end_date.value=m.week.end_date;
   f.requestSubmit();await new Promise(resolve=>setTimeout(resolve,0));
  }
  return m.history.filter(row=>row[0]==='insert-weeks').map(row=>row[1].ownership_id);
 });
 expect(attempts).toEqual(['o2']);
});
test('period handoff aborts an interrupted listing image upload before the RPC',async({page})=>{
 await preparePeriods(page,'upload');
 await page.evaluate(async()=>{const m=mailbox;m.form=await m.publish(true);m.form.requestSubmit()});
 await page.waitForFunction(()=>mailbox.blocked,null,{timeout:4000});
 await page.evaluate(()=>{mailbox.replace();mailbox.release()});
 await page.waitForFunction(()=>mailbox.form.dataset.busySubmit!=='1',null,{timeout:5000});
 expect(await page.evaluate(()=>[!!document.getElementById('newDialog'),mailbox.history.some(r=>r[0]==='create_listing'),mailbox.removals.length])).toEqual([true,false,0]);
});
for(const kind of ['resort','offer']){
 test('period handoff previews a local '+kind+' image before sending, then releases it on close',async({page})=>{
  await preparePeriods(page);
  await page.setViewportSize({width:320,height:710});
  await page.evaluate(async kind=>{
   const m=mailbox;
   m.revoked=[];const revoke=URL.revokeObjectURL.bind(URL);
   URL.revokeObjectURL=url=>{m.revoked.push(url);revoke(url)};
   if(kind==='resort')await resortModal();else await m.publish();
  },kind);
  const file=page.locator('#modalroot input[type=file]');
  await file.setInputFiles({name:'foto.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==','base64')});
  const preview=page.locator('#modalroot [data-offer-preview]');
  await expect(preview).toBeVisible({timeout:2400});
  const url=await preview.evaluate(async image=>{await image.decode();return image.src});
  expect(await page.evaluate(()=>[mailbox.paths.length,document.documentElement.scrollWidth<=innerWidth])).toEqual([0,true]);
  await page.locator('#modalroot button[data-close]').click();
  await page.waitForFunction(url=>mailbox.revoked.includes(url),url,{timeout:2500});
 });
}

test('mailbox keeps composer and send button inside a compact viewport',async({page})=>{
 await prepareMailbox(page);
 await page.evaluate(()=>mailbox.visit('A'));
 for(const [width,height] of [[360,760],[320,490],[390,350],[660,320]]){
  await page.setViewportSize({width,height});
  await expect.poll(()=>page.evaluate(()=>{
   const nav=document.querySelector('#bottom')?.getBoundingClientRect();
   const end=nav?.height?nav.top:innerHeight;
   return ['#messageinput','#sendform button[type=submit]'].every(selector=>{
    const el=document.querySelector(selector),r=el.getBoundingClientRect();
    return r.width>=44&&r.height>=40&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=end+1&&
      el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   });
  })).toBe(true);
 }
});
test('profile story circles constrain portrait and landscape thumbnails',async({page})=>{
 test.skip(!offlineQA,'Local layout fixture');
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});
 await enterPublicApp(page);
 await page.evaluate(async()=>{
  await window.__swapstayEnsureSecondaryScreens();
  document.querySelector('#main').innerHTML='<div class="my-profile-highlights"><button class="my-highlight add"><span>+</span><small>Novo story</small></button>'+
   ['40 100','200 60'].map(size=>'<button class="my-highlight"><span class="my-highlight-ring"><img src="data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+'"/>')+'"></span><small>Meu story (1)</small></button>').join('')+'</div>';
 });
 await expect.poll(()=>page.evaluate(()=>[...document.querySelectorAll('.my-highlight img')].every(el=>{
  const r=el.getBoundingClientRect(),ring=el.parentNode.getBoundingClientRect();
  return r.width>0&&Math.abs(r.width-r.height)<1&&ring.width===ring.height&&ring.width===document.querySelector('.my-highlight.add span').getBoundingClientRect().width&&
   r.top>=ring.top&&r.bottom<=ring.bottom&&r.bottom<=el.parentNode.nextElementSibling.getBoundingClientRect().top&&getComputedStyle(el).objectFit==='cover';
 }))).toBe(true);
});

test('Luma renders catalog links for members without exposing unsafe sources',async({page})=>{
 await lumaIdentity(page,'catalog');
 await page.evaluate(()=>{
  sb.functions.invoke=async()=>({data:{conversation_id:'alice-thread',answer:'Opções de catálogo',catalog_resorts:[
   {id:'example',name:'Chalé da Serra',website_url:'javascript:void(0)',cover_url:'data:text/html,blocked'},
   {id:'example2',name:'Pousada da Serra',website_url:'https://example.org/'}
  ]}});
 });
 await page.locator('#swapAiInput').fill('Me manda fotos e links');
 await page.locator('#swapAiComposer').evaluate(f=>f.requestSubmit());
 const cards=page.locator('.swap-ai-resort-card');
 await expect(cards).toHaveCount(2);
 await expect(cards.first().locator('a')).toHaveAttribute('href','https://swapstay.com.br/?openResort=example');
 await expect(cards.first().locator('img')).toHaveCount(0);
 await expect(cards.last().locator('a').last()).toHaveAttribute('href','https://example.org/');
});
