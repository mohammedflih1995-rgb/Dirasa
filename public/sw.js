// Service Worker for Taleb Motafawiq (طالب متفوق)
// Handles background notifications (screen lock, exit, entry, scheduled study alarms, pomodoro completion), offline caching, and push events

const CACHE_NAME = 'taleb-motafawiq-v9';
const OFFLINE_CONTENT_CACHE = 'taleb-offline-content-v1';

const STATIC_PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/apple-touch-icon.png',
  '/logo.jpg',
  '/study_workspace.jpg'
];

// IndexedDB helper for persisting background alarms across service worker sleeps (closes connection cleanly)
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('taleb_sw_alarms_db', 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('alarms')) {
        db.createObjectStore('alarms', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveAlarm(alarm) {
  let db = null;
  try {
    db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction('alarms', 'readwrite');
      tx.objectStore('alarms').put(alarm);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    });
  } catch {
    return false;
  } finally {
    if (db) {
      try { db.close(); } catch {}
    }
  }
}

async function removeAlarm(id) {
  let db = null;
  try {
    db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction('alarms', 'readwrite');
      tx.objectStore('alarms').delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    });
  } catch {
    return false;
  } finally {
    if (db) {
      try { db.close(); } catch {}
    }
  }
}

async function getDueAlarms() {
  let db = null;
  try {
    db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction('alarms', 'readonly');
      const store = tx.objectStore('alarms');
      const req = store.getAll();
      req.onsuccess = () => {
        const now = Date.now();
        const due = (req.result || []).filter((a) => a && typeof a.triggerAt === 'number' && a.triggerAt <= now);
        resolve(due);
      };
      req.onerror = () => resolve([]);
      tx.onabort = () => resolve([]);
    });
  } catch {
    return [];
  } finally {
    if (db) {
      try { db.close(); } catch {}
    }
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_PRECACHE_URLS).catch((err) => {
        console.warn('Pre-cache partial fail, continuing:', err);
      });
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.keys().then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (key !== CACHE_NAME && key !== OFFLINE_CONTENT_CACHE) {
              return caches.delete(key);
            }
          })
        )
      ),
      checkAndFireDueAlarms(),
    ])
  );
});

// Offline-First / Network-First with Cache Storage fallback
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Skip non-GET requests, local API endpoints, and all external Google & Firebase cloud traffic
  if (request.method !== 'GET') return;
  if (url.pathname.startsWith('/api/')) return;
  if (url.origin !== self.location.origin) return;

  // NEVER intercept Vite dev server internals, raw TS/TSX source modules, or dynamic dev imports
  const isDevHost =
    url.hostname === 'localhost' ||
    url.hostname === '127.0.0.1' ||
    url.hostname.startsWith('ais-dev-');
  const isViteOrSourceModule =
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/@vite/') ||
    url.pathname.startsWith('/@fs/') ||
    url.pathname.startsWith('/@id/') ||
    url.pathname.startsWith('/@react-refresh') ||
    url.pathname.endsWith('.ts') ||
    url.pathname.endsWith('.tsx') ||
    url.pathname.endsWith('.jsx') ||
    url.searchParams.has('t') ||
    url.searchParams.has('v') ||
    url.searchParams.has('import');

  if (isDevHost || isViteOrSourceModule) return;

  if (
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('firebaseapp.com') ||
    url.hostname.includes('google.com') ||
    url.hostname.includes('gstatic.com')
  ) {
    return;
  }

  // For navigational requests (HTML pages)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const indexFallback = await caches.match('/index.html');
          if (indexFallback) return indexFallback;
          const rootFallback = await caches.match('/');
          return rootFallback || new Response('التطبيق متاح دون إنترنت', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        })
    );
    return;
  }

  // Network-First for JS/CSS chunks so newly deployed dynamic imports never fail from stale cache
  const isCodeAsset =
    request.destination === 'script' ||
    request.destination === 'style' ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.mjs') ||
    url.pathname.endsWith('.css');

  if (isCodeAsset) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, responseToCache));
          }
          return networkResponse;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || new Response(null, { status: 503, statusText: 'Service Unavailable Offline' });
        })
    );
    return;
  }

  // For static media/documents (images, fonts, PDFs, offline content)
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => cache.put(request, networkResponse));
            }
          })
          .catch(() => {});
        return cachedResponse;
      }

      return fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            const targetCache = url.pathname.includes('/data/') || url.pathname.endsWith('.pdf')
              ? OFFLINE_CONTENT_CACHE
              : CACHE_NAME;
            caches.open(targetCache).then((cache) => {
              cache.put(request, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          if (request.destination === 'image') {
            return caches.match('/logo.jpg');
          }
          return new Response(null, { status: 503, statusText: 'Service Unavailable Offline' });
        });
    })
  );
});

// Map of in-memory background timers
const scheduledTimers = new Map();

// Helper to show notification safely
async function displayNotification(title, options) {
  try {
    const mergedOptions = options || {};
    const notifOptions = {
      body: mergedOptions.body || 'تنبيه جديد من منصة طالب متفوق',
      icon: mergedOptions.icon || '/icons/icon-192x192.png',
      badge: mergedOptions.badge || '/icons/icon-192x192.png',
      vibrate: mergedOptions.vibrate || [250, 100, 250],
      tag: mergedOptions.tag || 'taleb-companion-notif',
      renotify: mergedOptions.renotify ?? true,
      requireInteraction: mergedOptions.requireInteraction ?? false,
      data: {
        url: mergedOptions.data?.url || '/',
        actionTab: mergedOptions.actionTab || mergedOptions.data?.actionTab || 'ai_assistant',
        timestamp: Date.now(),
        ...(mergedOptions.data || {}),
      },
      actions: mergedOptions.actions || [
        { action: 'open', title: 'فتح المنصة 🚀' },
        { action: 'dismiss', title: 'تم' },
      ],
    };

    await self.registration.showNotification(title || 'طالب متفوق 🇩🇿', notifOptions);
    return true;
  } catch (err) {
    console.warn('ServiceWorker showNotification failed:', err);
    return false;
  }
}

async function checkAndFireDueAlarms() {
  const due = await getDueAlarms();
  for (const alarm of due) {
    await displayNotification(alarm.title, {
      body: alarm.body,
      tag: alarm.id,
      actionTab: alarm.actionTab || 'ai_assistant',
      data: alarm.data || {},
    });
    await removeAlarm(alarm.id);
  }
}

// Listen to messages from the web application (App.tsx / browserNotification.ts)
self.addEventListener('message', (event) => {
  const data = event.data || {};
  const { type, payload } = data;
  if (!type) return;

  if (type === 'SHOW_NOTIFICATION') {
    const { title, options } = payload || {};
    const p = displayNotification(title, options);
    if (event.waitUntil) event.waitUntil(p);
  } else if (type === 'CHECK_DUE_ALARMS') {
    if (event.waitUntil) event.waitUntil(checkAndFireDueAlarms());
    else checkAndFireDueAlarms();
  } else if (type === 'SCHEDULE_NOTIFICATION' || type === 'SCHEDULE_BACKGROUND_ALARM') {
    const {
      id = 'generic-alarm',
      delayMs = 2000,
      title,
      options,
      body,
      actionTab = 'ai_assistant',
    } = payload || {};

    const safeDelayMs = Math.max(0, Number(delayMs) || 0);
    const notifTitle = title || 'تنبيه طالب متفوق 🇩🇿';
    const notifBody = body || options?.body || 'حان موعد الحصة والمراجعة!';
    const notifActionTab = actionTab || options?.actionTab || 'ai_assistant';

    if (scheduledTimers.has(id)) {
      clearTimeout(scheduledTimers.get(id));
      scheduledTimers.delete(id);
    }

    const scheduledTime = Date.now() + safeDelayMs;

    // Persist to IndexedDB so if the Service Worker restarts, due alarms fire on next wake
    const persistPromise = saveAlarm({
      id,
      triggerAt: scheduledTime,
      title: notifTitle,
      body: notifBody,
      actionTab: notifActionTab,
    });

    const fireTimer = () =>
      new Promise((resolve) => {
        // Guard against 32-bit setTimeout overflow (~24.8 days)
        if (safeDelayMs > 2147483000) {
          resolve(false);
          return;
        }
        const timer = setTimeout(async () => {
          scheduledTimers.delete(id);
          await displayNotification(notifTitle, {
            ...(options || {}),
            tag: options?.tag || id,
            body: notifBody,
            actionTab: notifActionTab,
          });
          await removeAlarm(id);
          resolve(true);
        }, safeDelayMs);
        scheduledTimers.set(id, timer);
      });

    // Only keep the SW message event alive for short delays (<= 60s) to avoid Chromium killing/throttling the worker.
    if (safeDelayMs <= 60000) {
      const p = persistPromise.then(() => fireTimer());
      if (event.waitUntil) event.waitUntil(p);
    } else {
      if (event.waitUntil) event.waitUntil(persistPromise);
      fireTimer();
    }
  } else if (type === 'CANCEL_NOTIFICATION' || type === 'CANCEL_BACKGROUND_ALARM') {
    const { id = 'generic-alarm' } = payload || {};
    if (scheduledTimers.has(id)) {
      clearTimeout(scheduledTimers.get(id));
      scheduledTimers.delete(id);
    }
    const p = removeAlarm(id);
    if (event.waitUntil) event.waitUntil(p);
  }
});

// Periodic background sync if available on mobile
self.addEventListener('periodicsync', (event) => {
  event.waitUntil(checkAndFireDueAlarms());
});

// Background sync on reconnect / wake
self.addEventListener('sync', (event) => {
  event.waitUntil(checkAndFireDueAlarms());
});

// Handle incoming Web Push events from server if subscribed
self.addEventListener('push', (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch {
      data = { title: 'طالب متفوق 🇩🇿', body: event.data.text() };
    }
  }

  const title = data.title || 'الرفيق الدراسي الذكي 💡';
  const options = {
    body: data.body || data.message || 'تنبيه جديد من منصة طالب متفوق',
    tag: data.tag || 'taleb-companion-notif',
    actionTab: data.actionTab || 'ai_assistant',
    data: {
      url: data.url || '/',
      actionTab: data.actionTab || 'ai_assistant',
      targetFriendUid: data.targetFriendUid,
      targetGroupId: data.targetGroupId,
      senderName: data.senderName,
    },
  };

  event.waitUntil(displayNotification(title, options));
});

// Handle notification click to refocus or open the app straight to the right tab/chat
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'dismiss') return;

  const data = event.notification.data || {};
  const actionTab = data.actionTab && data.actionTab !== 'home' ? data.actionTab : 'ai_assistant';
  const baseUrl = data.url && /^(\/|https?:)/i.test(data.url) ? data.url : '/';
  const sep = baseUrl.includes('?') ? '&' : '?';
  const params = new URLSearchParams();
  params.set('tab', actionTab);
  if (data.targetFriendUid) params.set('friendUid', String(data.targetFriendUid));
  if (data.targetGroupId) params.set('groupId', String(data.targetGroupId));
  const deepUrl = `${baseUrl}${sep}${params.toString()}`;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          if ('postMessage' in client) {
            client.postMessage({
              type: 'NAVIGATE_TAB',
              tab: actionTab,
              targetFriendUid: data.targetFriendUid,
              targetGroupId: data.targetGroupId,
              senderName: data.senderName,
            });
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(deepUrl);
      }
    })
  );
});
