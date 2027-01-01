/* SwapStay service worker: offline app shell + push.
   Never cache authenticated Supabase/API responses or private user data. */
const SHELL_CACHE = 'swapstay-shell-v100';
const SHELL_ASSETS = ['/', '/index.html', '/app.js?v=20270101-global-v27', '/assets/vendor/supabase-2.121.0.js', '/manifest.webmanifest', '/icon-192.svg', '/icon-512.svg', '/icon-maskable.svg', '/icon.svg', '/brand-wordmark.svg', '/apple-touch-icon.svg', '/apple-touch-icon.png'];

function canStore(response) {
  return response.ok && !response.redirected &&
    !/(?:no-store|private)/i.test(response.headers.get('cache-control') || '');
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await Promise.all(SHELL_ASSETS.map(async path => {
      try {
        const response = await fetch(path, { cache: 'reload' });
        if (canStore(response)) await cache.put(path, response);
      } catch (_) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('swapstay-shell-') && key !== SHELL_CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.headers.has('authorization')) return;
  if (/^\/(?:admin-crm|luma-crm|luma-intelligence)(?:[./]|$)/i.test(url.pathname)) return;
  // Session return links and queries with personal parameters must never enter Cache Storage.
  if (url.search && !/^\?v=[a-zA-Z0-9_.-]{1,64}$/.test(url.search)) return;

  // Never intercept or cache authentication, database, storage, realtime or Edge Function data.
  if (/^\/(functions|rest|auth|storage|realtime)\//.test(url.pathname)) return;

  if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
    event.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE);
      try {
        const response = await fetch(request);
        if (canStore(response) && ['/', '/index.html'].includes(url.pathname)) await cache.put('/index.html', response.clone());
        return response;
      } catch (_) {
        return (await cache.match('/index.html')) || (await cache.match('/')) || Response.error();
      }
    })());
    return;
  }

  // JavaScript must be fresh: stale application bundles can keep fatal runtime errors alive.
  if (/\.js$/i.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE);
      try {
        const response = await fetch(request, { cache: 'no-store' });
        if (canStore(response)) await cache.put(request, response.clone());
        return response;
      } catch (_) {
        return (await cache.match(request)) || Response.error();
      }
    })());
    return;
  }

  // Stale-while-revalidate for other same-origin static assets only.
  if (/\.(?:css|svg|png|webp|avif|woff2?|ico|webmanifest)$/i.test(url.pathname)) {
    const opened = caches.open(SHELL_CACHE);
    const update = fetch(request).then(async response => {
      if (canStore(response)) await (await opened).put(request, response.clone());
      return response;
    }).catch(() => Response.error());
    event.waitUntil(update.then(() => undefined));
    event.respondWith(opened.then(async cache => (await cache.match(request)) || update));
  }
});

async function confirmPush(event,receipt){
  if(!receipt)return;
  try{
    await fetch('https://zefkspyjhpdcsqtyobck.supabase.co/functions/v1/push-track',{
      method:'POST', credentials:'omit',cache:'no-store',redirect:'error',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({event,receipt}),signal:AbortSignal.timeout(6000)
    });
  }catch{/* Offline or expired. Display and navigation are independent. */}
}

self.addEventListener('push', event => {
  let payload = {};
  try { payload = event.data?.json() || {}; } catch (_) {}
  const title = payload.title || 'SwapStay';
  const options = {
    body: payload.body || 'Você tem uma nova atualização.',
    icon: '/icon-192.svg',
    badge: '/icon-192.svg',
    data: { openReceipt: payload.receipts?.opened, url: payload.url || '/', notificationId: payload.notificationId || null },
    tag: payload.notificationId ? 'swapstay-' + payload.notificationId : 'swapstay-update',
    renotify: false
  };
  // Provider acceptance alone is not a device delivery. Do not acknowledge
  // a failed display or block the notification on the tracking request.
  event.waitUntil((async()=>{
    await self.registration.showNotification(title, options);
    if(payload.receipts?.delivered)await confirmPush('delivered',payload.receipts.delivered);
  })());
});

// Older dispatchers still build absolute Pages links. Reconstruct only their
// three notification routes on the official site, never an arbitrary redirect.
function notificationTarget(raw){
  const root=new URL('/',self.location.origin);
  let target;
  try{target=new URL(raw||'/',root)}catch{return root}
  if(target.username||target.password)return root;
  if(target.origin===root.origin)return target;
  if(root.origin!=='https://swapstay.com.br'||target.origin!=='https://rent-share-preview2.pages.dev'||
     target.pathname!=='/'||target.hash)return root;
  const params=[...target.searchParams];
  if(params.length!==1)return root;
  const [name,value]=params[0];
  const valid=name==='openNotifications'?value==='1':
    (name==='openChat'||name==='openListing')&&/^[a-z0-9_-]{1,128}$/i.test(value);
  if(valid)root.searchParams.set(name,value);
  return root;
}

self.addEventListener('notificationclick', event => {
  const openReceipt=event.notification.data?.openReceipt;
  if(openReceipt)event.waitUntil(confirmPush('opened',openReceipt));
  event.notification.close();
  const target=notificationTarget(event.notification.data?.url);
  event.waitUntil((async () => {
    const clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clientsList) {
      if (new URL(client.url).origin===self.location.origin && 'focus' in client) {
        await client.focus();
        if ('navigate' in client && client.url !== target.href) await client.navigate(target.href);
        if (!openReceipt && event.notification.data?.notificationId) client.postMessage({ type: 'SWAPSTAY_PUSH_OPENED', notificationId: event.notification.data.notificationId });
        return;
      }
    }
    if (self.clients.openWindow) {
      const notificationId = event.notification.data?.notificationId;
      if (!openReceipt && notificationId) target.searchParams.set('pushNotificationId', notificationId);
      await self.clients.openWindow(target.href);
    }
  })());
});
