// Browser Native & Service Worker Notifications Manager
// Handles Web Notification API, Service Worker background alerts, Periodic Sync, and Android/APK Local Notification Bridges

import {
  registerPeriodicAlarmSync,
  tryScheduleNativeLocalAlarm,
  tryCancelNativeLocalAlarm,
  trySyncDailyAlarmsToNativeBridge,
} from './localNotificationBridge';

export interface NotificationPreferences {
  exitAlerts: boolean; // إشعار عند مغادرة/قفل شاشة الهاتف
  enterAlerts: boolean; // إشعار ترحيبي عند فتح التطبيق
  sound: boolean; // تشغيل صوت التنبيه
  dailyReminders: boolean; // تذكيرات المذاكرة اليومية (الفجر، العصر، المساء)
}

export interface ScheduledDailyAlarm {
  id: string;
  label: string;
  time: string; // "HH:MM"
  icon: string;
  enabled: boolean;
  message: string;
}

const PREFS_STORAGE_KEY = 'taleb_notification_preferences';
const DAILY_ALARMS_STORAGE_KEY = 'taleb_daily_study_alarms';
const DAILY_ALARMS_FIRED_KEY = 'taleb_daily_alarms_fired_date';
const LAST_EXIT_STORAGE_KEY = 'taleb_last_exit_time';
const LAST_LAUNCH_NOTIF_KEY = 'taleb_last_launch_notif_time';

export const DEFAULT_DAILY_ALARMS: ScheduledDailyAlarm[] = [
  {
    id: 'fajr_study',
    label: 'جلسة الفجر الذهبية 🌅',
    time: '05:30',
    icon: '🌅',
    enabled: true,
    message: 'صباح الامتياز يا بطل! 30 دقيقة حفظ أو مراجعة في وقت الفجر ترسخ المفاهيم بنسبة 300% في الذاكرة.',
  },
  {
    id: 'afternoon_study',
    label: 'حصة ما بعد الثانوية 🎒',
    time: '17:00',
    icon: '🎒',
    enabled: true,
    message: 'استرح قليلاً ثم انطلق لحل تمرين بكالوريا بالمنهجية الرسمية. رفيقك الدراسي جاهز لمساعدتك!',
  },
  {
    id: 'evening_focus',
    label: 'جلسة التفوق الليلية 🌙',
    time: '20:30',
    icon: '🌙',
    enabled: true,
    message: 'وقت التركيز العميق! جدول المذاكرة ومنبه بومودورو بانتظارك لختام يومك بنجاح باهر.',
  },
];

function withRaceTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), timeoutMs);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(null);
      });
  });
}

class BrowserNotificationManager {
  private swRegistration: ServiceWorkerRegistration | null = null;
  private swInitPromise: Promise<ServiceWorkerRegistration | null> | null = null;
  private swMessageListenerBound = false;
  private pendingExitTimer: any = null;
  private pendingTestExitTimer: any = null;
  private dailyAlarmInterval: ReturnType<typeof setInterval> | null = null;
  private fallbackAlarmTimers = new Map<string, any>();
  private scheduledAlarmSignatures = new Map<string, string>();
  private cachedPrefs: NotificationPreferences | null = null;
  private cachedAlarms: ScheduledDailyAlarm[] | null = null;
  private isHidden = false;

  constructor() {
    this.initServiceWorker();
  }

  private async getSwRegistration(timeoutMs = 1500): Promise<ServiceWorkerRegistration | null> {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
    if (this.swRegistration && this.swRegistration.active) {
      return this.swRegistration;
    }
    const reg = await withRaceTimeout(navigator.serviceWorker.ready, timeoutMs);
    if (reg) this.swRegistration = reg;
    return reg;
  }

  private async getActiveServiceWorker(timeoutMs = 1200): Promise<ServiceWorker | null> {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
    if (navigator.serviceWorker.controller) {
      return navigator.serviceWorker.controller;
    }
    const reg = await this.getSwRegistration(timeoutMs);
    return reg?.active || null;
  }

  // Register service worker (idempotent: never attaches duplicate listeners or spams update())
  public initServiceWorker(): Promise<ServiceWorkerRegistration | null> {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return Promise.resolve(null);
    }

    if (this.swInitPromise) {
      return this.swInitPromise;
    }

    if (!this.swMessageListenerBound) {
      this.swMessageListenerBound = true;
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data?.type === 'NAVIGATE_TAB' && event.data.tab) {
          window.dispatchEvent(
            new CustomEvent('taleb-navigate-tab', {
              detail: {
                tab: event.data.tab === 'home' ? 'ai_assistant' : event.data.tab,
                targetFriendUid: event.data.targetFriendUid,
                targetGroupId: event.data.targetGroupId,
                senderName: event.data.senderName,
              },
            })
          );
        }
      });
    }

    this.swInitPromise = (async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
          updateViaCache: 'none',
        });
        this.swRegistration = reg;

        if (
          'caches' in window &&
          (window.location.hostname === 'localhost' ||
            window.location.hostname === '127.0.0.1' ||
            window.location.hostname.startsWith('ais-dev-'))
        ) {
          caches.keys().then((keys) => {
            keys.forEach((key) => {
              if (key.startsWith('taleb-motafawiq-')) {
                caches.delete(key).catch(() => {});
              }
            });
          }).catch(() => {});
        }

        // Register periodic background sync if available on installed Android Chrome / PWA
        void registerPeriodicAlarmSync(reg);

        // Flush any due alarms that elapsed while the app was closed
        this.checkDueAlarms();

        return reg;
      } catch (err) {
        this.swInitPromise = null;
        console.warn('Service worker registration failed:', err);
        return null;
      }
    })();

    return this.swInitPromise;
  }

  public checkDueAlarms() {
    this.getActiveServiceWorker(800).then((swTarget) => {
      if (swTarget) {
        try {
          swTarget.postMessage({ type: 'CHECK_DUE_ALARMS' });
        } catch {}
      }
    });
  }

  // Check if browser notifications are supported
  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  // Check if running inside a cross-origin/embedded preview iframe
  public isInIframe(): boolean {
    try {
      return typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      return true;
    }
  }

  // Current permission state
  public getPermission(): NotificationPermission | 'unsupported' {
    if (!this.isSupported()) return 'unsupported';
    return Notification.permission;
  }

  // Request browser permission safely (supports both Promise and legacy callback signatures, never hangs)
  public async requestPermission(): Promise<NotificationPermission | 'unsupported'> {
    if (!this.isSupported()) return 'unsupported';
    try {
      const permPromise = new Promise<NotificationPermission>((resolve) => {
        let settled = false;
        const done = (val: NotificationPermission) => {
          if (!settled) {
            settled = true;
            resolve(val);
          }
        };
        try {
          const maybePromise = Notification.requestPermission((cbPerm) => {
            done(cbPerm);
          });
          if (maybePromise && typeof (maybePromise as Promise<NotificationPermission>).then === 'function') {
            (maybePromise as Promise<NotificationPermission>)
              .then(done)
              .catch(() => done(Notification.permission));
          }
        } catch {
          done(Notification.permission);
        }
      });

      const result = await withRaceTimeout(permPromise, 8000);
      const finalPerm: NotificationPermission = result || Notification.permission;
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('taleb-permission-changed', { detail: finalPerm }));
      }
      if (finalPerm === 'granted') {
        this.syncDailyAlarms();
      }
      return finalPerm;
    } catch {
      const fallback = this.getPermission();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('taleb-permission-changed', { detail: fallback }));
      }
      return fallback;
    }
  }

  // User notification preferences (cached in memory to avoid repeated localStorage JSON.parse)
  public getPreferences(): NotificationPreferences {
    if (this.cachedPrefs) return this.cachedPrefs;
    const defaults: NotificationPreferences = {
      exitAlerts: false, // معطل افتراضياً لمنع التنبيهات العشوائية غير الحقيقية
      enterAlerts: false, // معطل افتراضياً لمنع التنبيهات العشوائية غير الحقيقية
      sound: true,
      dailyReminders: true,
    };
    if (typeof localStorage === 'undefined') {
      this.cachedPrefs = defaults;
      return defaults;
    }
    const saved = localStorage.getItem(PREFS_STORAGE_KEY);
    if (saved) {
      try {
        const parsed: NotificationPreferences = { ...defaults, ...JSON.parse(saved) };
        this.cachedPrefs = parsed;
        return parsed;
      } catch {}
    }
    this.cachedPrefs = defaults;
    return defaults;
  }

  public isSoundEnabled(): boolean {
    return this.getPreferences().sound !== false;
  }

  public savePreferences(prefs: Partial<NotificationPreferences>): NotificationPreferences {
    const current = this.getPreferences();
    const updated = { ...current, ...prefs };
    this.cachedPrefs = updated;
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(updated));
      } catch {}
    }
    this.syncDailyAlarms();
    return updated;
  }

  // Daily Study Alarms (cached in memory)
  public getDailyAlarms(): ScheduledDailyAlarm[] {
    if (this.cachedAlarms) return this.cachedAlarms;
    if (typeof localStorage === 'undefined') return DEFAULT_DAILY_ALARMS;
    const saved = localStorage.getItem(DAILY_ALARMS_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.cachedAlarms = parsed;
          return parsed;
        }
      } catch {}
    }
    this.cachedAlarms = DEFAULT_DAILY_ALARMS;
    return DEFAULT_DAILY_ALARMS;
  }

  public saveDailyAlarms(alarms: ScheduledDailyAlarm[]) {
    this.cachedAlarms = alarms;
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(DAILY_ALARMS_STORAGE_KEY, JSON.stringify(alarms));
      } catch {}
    }
    this.syncDailyAlarms();
  }

  private getFiredDailyKeys(): Set<string> {
    try {
      const saved = localStorage.getItem(DAILY_ALARMS_FIRED_KEY);
      if (!saved) return new Set();
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return new Set(parsed);
    } catch {}
    return new Set();
  }

  private saveFiredDailyKeys(keys: Set<string>) {
    try {
      const arr = Array.from(keys).slice(-30);
      localStorage.setItem(DAILY_ALARMS_FIRED_KEY, JSON.stringify(arr));
    } catch {}
  }

  // Schedule upcoming daily alarms in background SW & cancel disabled ones
  public syncDailyAlarms() {
    if (typeof window === 'undefined') return;
    const prefs = this.getPreferences();
    const alarms = this.getDailyAlarms();
    const now = new Date();

    // Sync full list to Android native bridge if running inside an APK wrapper
    trySyncDailyAlarmsToNativeBridge(prefs.dailyReminders ? alarms : []);

    alarms.forEach((alarm) => {
      const swId = `daily-${alarm.id}`;
      if (!prefs.dailyReminders || !alarm.enabled) {
        this.cancelBackgroundAlarm(swId);
        return;
      }
      const [hStr, mStr] = (alarm.time || '').split(':');
      const h = parseInt(hStr, 10);
      const m = parseInt(mStr, 10);
      if (Number.isNaN(h) || Number.isNaN(m)) return;

      const target = new Date(now);
      target.setHours(h, m, 0, 0);
      let diffMs = target.getTime() - now.getTime();
      if (diffMs <= 0) {
        // Schedule for tomorrow
        diffMs += 24 * 60 * 60 * 1000;
      }
      this.scheduleBackgroundAlarm(
        swId,
        diffMs,
        `${alarm.label}`,
        alarm.message,
        'planner'
      );
    });
  }

  // Foreground checker for the 3 daily study alarms so they always ring & toast while app is open
  public startDailyAlarmsScheduler() {
    if (typeof window === 'undefined') return;
    this.syncDailyAlarms();
    if (this.dailyAlarmInterval) return;

    const checkNow = () => {
      const prefs = this.getPreferences();
      if (!prefs.dailyReminders) return;
      const alarms = this.getDailyAlarms();
      const now = new Date();
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const fired = this.getFiredDailyKeys();

      for (const alarm of alarms) {
        if (!alarm.enabled) continue;
        const [hStr = '0', mStr = '0'] = (alarm.time || '').split(':');
        const normalizedTime = `${hStr.padStart(2, '0')}:${mStr.padStart(2, '0')}`;
        const firedKey = `${alarm.id}_${dateStr}`;
        if (normalizedTime === timeStr && !fired.has(firedKey)) {
          fired.add(firedKey);
          this.saveFiredDailyKeys(fired);
          this.sendNativeNotification(alarm.label, {
            body: alarm.message,
            tag: `daily-${alarm.id}`,
            actionTab: 'planner',
          });
          window.dispatchEvent(
            new CustomEvent('taleb-daily-alarm-alert', {
              detail: {
                id: `daily-alarm-${alarm.id}-${Date.now()}`,
                title: alarm.label,
                message: alarm.message,
                time: 'الآن',
                createdAt: Date.now(),
                isRead: false,
                type: 'reminder',
                actionLabel: 'فتح الجدول الدراسي 📅',
                actionTab: 'planner',
              },
            })
          );
        }
      }
    };

    checkNow();
    this.dailyAlarmInterval = setInterval(checkNow, 15000);
  }

  public stopDailyAlarmsScheduler() {
    if (this.dailyAlarmInterval) {
      clearInterval(this.dailyAlarmInterval);
      this.dailyAlarmInterval = null;
    }
  }

  // Send native notification (with strict timeout so it never hangs on SW readiness)
  public async sendNativeNotification(
    title: string,
    options?: {
      body?: string;
      tag?: string;
      icon?: string;
      actionTab?: string;
      data?: any;
    }
  ): Promise<boolean> {
    if (!this.isSupported()) return false;
    if (Notification.permission !== 'granted') return false;

    const swNotifOptions = {
      body: options?.body || 'تنبيه جديد من منصة طالب متفوق للبكالوريا',
      icon: options?.icon || '/icons/icon-192x192.png',
      badge: '/icons/icon-192x192.png',
      tag: options?.tag || 'taleb-companion-notif',
      renotify: true,
      requireInteraction: false,
      vibrate: [250, 100, 250],
      data: {
        url: window.location.origin,
        actionTab: options?.actionTab || 'ai_assistant',
        timestamp: Date.now(),
        ...(options?.data || {}),
      },
    };

    // Try Service Worker first with a 1.5s timeout (never hangs indefinitely!)
    if ('serviceWorker' in navigator) {
      try {
        const reg = await this.getSwRegistration(1500);
        if (reg && reg.showNotification) {
          const shown = await withRaceTimeout(
            reg.showNotification(title, swNotifOptions as any).then(() => true),
            2000
          );
          if (shown) return true;
        }
      } catch (e) {
        console.warn('SW notification fallback to window.Notification:', e);
      }
    }

    // Direct Notification constructor fallback (omit SW-only fields like vibrate/renotify/badge so Safari/WebViews don't throw)
    try {
      const n = new Notification(title, {
        body: swNotifOptions.body,
        icon: swNotifOptions.icon,
        tag: swNotifOptions.tag,
        data: swNotifOptions.data,
      });
      n.onclick = () => {
        try {
          window.focus();
        } catch {}
        if (options?.actionTab || options?.data?.targetFriendUid || options?.data?.targetGroupId) {
          const targetTab =
            options?.actionTab === 'home'
              ? 'ai_assistant'
              : options?.actionTab || 'ai_assistant';
          window.dispatchEvent(
            new CustomEvent('taleb-navigate-tab', {
              detail: {
                tab: targetTab,
                targetFriendUid: options?.data?.targetFriendUid,
                targetGroupId: options?.data?.targetGroupId,
                senderName: options?.data?.senderName,
              },
            })
          );
        }
        n.close();
      };
      return true;
    } catch (e) {
      console.warn('Native notification failed:', e);
      return false;
    }
  }

  // Record exit timestamp
  public recordExitTimestamp() {
    this.isHidden = true;
    try {
      localStorage.setItem(LAST_EXIT_STORAGE_KEY, Date.now().toString());
    } catch {}
  }

  // Schedule notification when user leaves the application / locks the phone (15 minutes delay for real exits)
  public scheduleExitNotification(studentName?: string, stream?: string, customDelayMs?: number) {
    const prefs = this.getPreferences();
    if (!customDelayMs && !prefs.exitAlerts) return;
    if (!this.isSupported() || Notification.permission !== 'granted') return;

    const delayMs = customDelayMs ?? 15 * 60 * 1000;
    this.recordExitTimestamp();

    const exitMessages = [
      {
        title: 'يا بطل، راك غادرت التطبيق؟ 💡 متنساش ترجع تكمل مراجعتك!',
        body: `رفيقك الجزائري ينتظرك يا ${studentName || 'بطل البكالوريا'}! خصص 20 دقيقة لحل تمارين شعبة ${stream || 'بكالوريا'} ولن تندم! 🇩🇿`,
      },
      {
        title: 'الرفيق الدراسي الذكي: رانا نستناو فيك! 📚',
        body: 'الامتياز في البكالوريا يحتاج استمرارية! ارجع نكملوا الدرس أو نراجعوا القوانين مع بعض.',
      },
      {
        title: 'تذكير البكالوريا: كل دقيقة تركيز تقربك من معدل 16+! 🎯',
        body: 'لا تدع التشتت يسرق وقتك. ارجع إلى منصة طالب متفوق لنكمل خطة اليوم.',
      },
    ];

    const chosen = exitMessages[Math.floor(Math.random() * exitMessages.length)];

    const dispatchToSw = async () => {
      try {
        const swTarget = await this.getActiveServiceWorker(1200);
        if (swTarget) {
          swTarget.postMessage({
            type: 'SCHEDULE_NOTIFICATION',
            payload: {
              id: 'exit-alert',
              delayMs,
              title: chosen.title,
              studentName: studentName || 'يا بطل',
              options: {
                body: chosen.body,
                tag: 'exit-reminder',
                icon: '/icons/icon-192x192.png',
                requireInteraction: false,
                actionTab: 'ai_assistant',
              },
            },
          });
          return true;
        }
      } catch (err) {
        console.warn('Dispatching exit notification to SW failed:', err);
      }
      return false;
    };

    dispatchToSw().then((sent) => {
      if (!sent) {
        if (this.pendingExitTimer) clearTimeout(this.pendingExitTimer);
        this.pendingExitTimer = setTimeout(() => {
          if (this.isHidden || customDelayMs) {
            this.sendNativeNotification(chosen.title, {
              body: chosen.body,
              tag: 'exit-reminder',
              actionTab: 'ai_assistant',
            });
          }
        }, delayMs);
      }
    });
  }

  // Dedicated 3-second test for lock-screen / background notification button (always fires!)
  public async scheduleTestExitNotification(
    studentName?: string,
    stream?: string,
    delayMs = 3000,
    onFired?: () => void
  ) {
    if (this.pendingTestExitTimer) {
      clearTimeout(this.pendingTestExitTimer);
      this.pendingTestExitTimer = null;
    }

    const title = `📴 اختبار إشعار قفل الشاشة نجح! (${studentName || 'يا بطل'})`;
    const body = `هذا إشعار تجريبي وصل كما سيصلك عند قفل الشاشة لمتابعة مراجعة شعبة ${stream || 'البكالوريا'} 🎯`;

    let swAccepted = false;
    if (this.getPermission() === 'granted') {
      const swTarget = await this.getActiveServiceWorker(1000);
      if (swTarget) {
        try {
          swTarget.postMessage({
            type: 'SCHEDULE_NOTIFICATION',
            payload: {
              id: 'test-exit-alert',
              delayMs,
              title,
              options: {
                body,
                tag: 'test-exit-reminder',
                icon: '/icons/icon-192x192.png',
                requireInteraction: false,
                actionTab: 'ai_assistant',
              },
            },
          });
          swAccepted = true;
        } catch {}
      }
    }

    this.pendingTestExitTimer = setTimeout(() => {
      this.pendingTestExitTimer = null;
      // Only send fallback window notification if SW did NOT already schedule the exact same notification
      if (!swAccepted && this.getPermission() === 'granted') {
        this.sendNativeNotification(title, {
          body,
          tag: 'test-exit-reminder',
          actionTab: 'ai_assistant',
        });
      }
      onFired?.();
    }, delayMs);
  }

  // Cancel exit notification if the user quickly came back
  public async cancelExitNotification() {
    this.isHidden = false;
    if (this.pendingExitTimer) {
      clearTimeout(this.pendingExitTimer);
      this.pendingExitTimer = null;
    }
    try {
      const swTarget = await this.getActiveServiceWorker(800);
      if (swTarget) {
        swTarget.postMessage({
          type: 'CANCEL_NOTIFICATION',
          payload: { id: 'exit-alert' },
        });
      }
    } catch {}
  }

  // Trigger launch/enter notification when user opens the app
  public checkAndTriggerLaunchNotification(
    studentName?: string,
    stream?: string,
    force = false
  ): { title: string; message: string; actionTab: string } | null {
    const prefs = this.getPreferences();
    if (!force && !prefs.enterAlerts) return null;

    const now = Date.now();
    if (!force) {
      const lastLaunchNotif = Number(localStorage.getItem(LAST_LAUNCH_NOTIF_KEY) || '0');
      const lastExit = Number(localStorage.getItem(LAST_EXIT_STORAGE_KEY) || '0');
      const timeSinceLastExit = lastExit > 0 ? now - lastExit : 0;
      const timeSinceLastLaunchNotif = now - lastLaunchNotif;

      if (timeSinceLastLaunchNotif < 4 * 3600 * 1000 || (lastExit > 0 && timeSinceLastExit < 3600 * 1000)) {
        return null;
      }
      try {
        localStorage.setItem(LAST_LAUNCH_NOTIF_KEY, now.toString());
      } catch {}
    }

    const enterMessages = [
      {
        title: `مرحباً بك يا ${studentName || 'بطل البكالوريا'}! 🎓🇩🇿`,
        message: `منصة طالب متفوق جاهزة لمساعدتك في شعبة ${stream || 'البكالوريا'}. استمرارك اليوم هو سر نجاحك بمعدل 16+!`,
        actionTab: 'ai_assistant',
      },
      {
        title: 'طالب متفوق: انطلاق جلسة المراجعة والتركيز! 🚀',
        message: 'كل دقيقة تستثمرها في فهم الدروس وحل التمارين تقربك من التخصص الجامعي الذي تحلم به. انطلق بقوة!',
        actionTab: 'planner',
      },
      {
        title: 'الرفيق الدراسي الذكي: يوم جديد نحو التفوق 🎯',
        message: 'جدول المراجعة، الاستوديو التعليمي، ومنبه بومودورو بانتظارك. ما هي المادة التي سنبدأ بها الآن؟',
        actionTab: 'ai_assistant',
      },
    ];

    const chosen = enterMessages[Math.floor(Math.random() * enterMessages.length)];

    if (this.getPermission() === 'granted') {
      this.sendNativeNotification(chosen.title, {
        body: chosen.message,
        tag: 'enter-welcome',
        actionTab: chosen.actionTab,
      });
    }

    return chosen;
  }

  // Schedule a background alarm (e.g. Pomodoro timer end, scheduled study task)
  public async scheduleBackgroundAlarm(
    id: string,
    delayMs: number,
    title: string,
    body: string,
    actionTab: string = 'ai_assistant'
  ): Promise<boolean> {
    if (!this.isSupported() || Notification.permission !== 'granted') {
      return false;
    }

    const targetMinuteBucket = Math.round((Date.now() + delayMs) / 60000);
    const sig = `${targetMinuteBucket}|${title}|${body}|${actionTab}`;
    if (this.scheduledAlarmSignatures.get(id) === sig) {
      return true;
    }
    this.scheduledAlarmSignatures.set(id, sig);

    if (this.fallbackAlarmTimers.has(id)) {
      clearTimeout(this.fallbackAlarmTimers.get(id));
      this.fallbackAlarmTimers.delete(id);
    }

    // If packaged as Android APK (Capacitor / AndroidBridge), schedule exact native local alarm
    const handledNatively = await tryScheduleNativeLocalAlarm({
      id,
      delayMs,
      title,
      body,
      actionTab,
    });
    if (handledNatively) {
      return true;
    }

    try {
      const swTarget = await this.getActiveServiceWorker(1200);
      if (swTarget) {
        swTarget.postMessage({
          type: 'SCHEDULE_BACKGROUND_ALARM',
          payload: {
            id,
            delayMs,
            title,
            body,
            actionTab,
          },
        });
        return true;
      }
    } catch (e) {
      console.warn('Failed to dispatch background alarm to SW:', e);
    }

    // Direct window fallback (capped safely to prevent 32-bit setTimeout overflow)
    if (delayMs > 0 && delayMs <= 2147483000) {
      const timer = setTimeout(() => {
        this.fallbackAlarmTimers.delete(id);
        this.scheduledAlarmSignatures.delete(id);
        this.sendNativeNotification(title, { body, tag: id, actionTab });
      }, delayMs);
      this.fallbackAlarmTimers.set(id, timer);
    }
    return true;
  }

  public async cancelBackgroundAlarm(id: string) {
    this.scheduledAlarmSignatures.delete(id);
    if (this.fallbackAlarmTimers.has(id)) {
      clearTimeout(this.fallbackAlarmTimers.get(id));
      this.fallbackAlarmTimers.delete(id);
    }
    await tryCancelNativeLocalAlarm(id);
    try {
      const swTarget = await this.getActiveServiceWorker(800);
      if (swTarget) {
        swTarget.postMessage({
          type: 'CANCEL_BACKGROUND_ALARM',
          payload: { id },
        });
      }
    } catch {}
  }

  public async triggerTestExitNotification(
    studentName?: string,
    stream?: string
  ): Promise<{ success: boolean; message: string }> {
    const res = await this.sendNativeNotification(
      `🇩🇿 نراك قريباً يا بطل! (${studentName || 'طالب بكالوريا'})`,
      {
        body: `لا تنسَ مراجعة ملخصات شعبة ${stream || 'الباك'} وحل تمرين اليوم لتحافظ على وتيرة تفوقك!`,
        tag: 'test-exit-notification',
      }
    );
    return {
      success: res,
      message: res
        ? 'تم إرسال إشعار الخروج التجريبي بنجاح إلى شاشة هاتفك.'
        : 'تعذر إرسال الإشعار، يرجى التأكد من تفعيل إذن الإشعارات.',
    };
  }

  public async triggerEnterNotification(
    studentName?: string,
    stream?: string
  ): Promise<{ success: boolean; message: string }> {
    const res = await this.sendNativeNotification(
      `مرحباً بك مجدداً ${studentName || ''}! ✨`,
      {
        body: `أهلاً بك في رفيقك الدراسي لشعبة ${stream || 'الباك'}، دعنا نبدأ جلسة مراجعة ممتعة ومثمرة اليوم.`,
        tag: 'enter-notification',
      }
    );
    return {
      success: res,
      message: res
        ? 'تم إرسال إشعار الدخول بنجاح.'
        : 'تعذر إرسال الإشعار، يرجى التأكد من تفعيل إذن الإشعارات.',
    };
  }
}

export const browserNotification = new BrowserNotificationManager();
