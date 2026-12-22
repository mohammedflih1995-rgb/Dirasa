// Service Worker for Taleb Motafawiq (طالب متفوق)
// Handles background notifications (screen lock, exit, entry, scheduled study alarms, pomodoro completion), offline caching, and push events

const CACHE_NAME = 'taleb-motafawiq-v5';
const OFFLINE_CONTENT_CACHE = 'taleb-offline-content-v1';

const STATIC_PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/logo.jpg',
  '/study_workspace.jpg'
];

// Simple IndexedDB wrapper for persisting background alarms across service worker sleeps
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
  try {
    const db = await openDB();
    const tx = db.transaction('alarms', 'readwrite');
    tx.objectStore('alarms').put(alarm);
    return new Promise((resolve) => {
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

async function removeAlarm(id) {
  try {
    const db = await openDB();
    const tx = db.transaction('alarms', 'readwrite');
    tx.objectStore('alarms').delete(id);
    return new Promise((resolve) => {
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

async function getDueAlarms() {
  try {
    const db = await openDB();
    const tx = db.transaction('alarms', 'readonly');
    const store = tx.objectStore('alarms');
    const req = store.getAll();
    return new Promise((resolve) => {
      req.onsuccess = () => {
        const now = Date.now();
        const due = (req.result || []).filter((a) => a.triggerAt <= now);
        resolve(due);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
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
    const notifOptions = {
      icon: '/logo.jpg',
      badge: '/logo.jpg',
      vibrate: [300, 150, 300, 150, 300],
      tag: options?.tag || 'taleb-companion-notif',
      renotify: true,
      requireInteraction: options?.requireInteraction ?? true,
      data: {
        url: '/',
        actionTab: options?.actionTab || 'home',
        timestamp: Date.now(),
        ...(options?.data || {}),
      },
      actions: [
        { action: 'open', title: 'فتح المنصة 🚀' },
        { action: 'dismiss', title: 'تم الفهم' },
      ],
      ...options,
    };

    // If TimestampTrigger is supported in Android/Chromium, use OS-level alarm
    if (options?.showTimestamp && ('TimestampTrigger' in self || 'showTrigger' in Notification.prototype)) {
      try {
        notifOptions.showTrigger = new TimestampTrigger(options.showTimestamp);
      } catch (e) {
        console.warn('TimestampTrigger fallback to timer:', e);
      }
    }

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
      actionTab: alarm.actionTab || 'home',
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
  } else if (type === 'SCHEDULE_NOTIFICATION' || type === 'SCHEDULE_BACKGROUND_ALARM') {
    const {
      id = 'generic-alarm',
      delayMs = 2000,
      title,
      options,
      body,
      actionTab = 'home',
      studentName = 'يا بطل',
    } = payload || {};

    const notifTitle = title || 'تنبيه طالب متفوق 🇩🇿';
    const notifBody = body || options?.body || 'حان موعد الحصة والمراجعة يا بطل!';
    const notifActionTab = actionTab || options?.actionTab || 'home';

    if (scheduledTimers.has(id)) {
      clearTimeout(scheduledTimers.get(id));
      scheduledTimers.delete(id);
    }

    const scheduledTime = Date.now() + delayMs;

    // Persist to IndexedDB so even if Service Worker restarts, alarm is safe
    saveAlarm({
      id,
      triggerAt: scheduledTime,
      title: notifTitle,
      body: notifBody,
      actionTab: notifActionTab,
    });

    // Check if TimestampTrigger is supported by OS (Android lock screen support)
    if ('TimestampTrigger' in self) {
      try {
        const p = displayNotification(notifTitle, {
          ...options,
          body: notifBody,
          showTimestamp: scheduledTime,
          tag: id,
          actionTab: notifActionTab,
        });
        if (event.waitUntil) event.waitUntil(p);
        return;
      } catch (e) {
        console.warn('TimestampTrigger failed:', e);
      }
    }

    // Fallback timer with event.waitUntil to keep worker alive
    const p = new Promise((resolve) => {
      const timer = setTimeout(async () => {
        await displayNotification(notifTitle, {
          tag: id,
          body: notifBody,
          actionTab: notifActionTab,
          ...options,
        });
        await removeAlarm(id);
        scheduledTimers.delete(id);
        resolve(true);
      }, delayMs);
      scheduledTimers.set(id, timer);
    });

    if (event.waitUntil) {
      event.waitUntil(p);
    }
  } else if (type === 'CANCEL_NOTIFICATION' || type === 'CANCEL_BACKGROUND_ALARM') {
    const { id = 'generic-alarm' } = payload || {};
    if (scheduledTimers.has(id)) {
      clearTimeout(scheduledTimers.get(id));
      scheduledTimers.delete(id);
    }
    removeAlarm(id);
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
    body: data.body || data.message || 'حان وقت المراجعة والتركيز يا بطل!',
    tag: data.tag || 'taleb-companion-notif',
    actionTab: data.actionTab || 'home',
    data: {
      url: data.url || '/',
      actionTab: data.actionTab || 'home',
    },
  };

  event.waitUntil(displayNotification(title, options));
});

// Handle notification click to refocus or open the app
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  const actionTab = event.notification.data && event.notification.data.actionTab;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          if (actionTab && 'postMessage' in client) {
            client.postMessage({ type: 'NAVIGATE_TAB', tab: actionTab });
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
