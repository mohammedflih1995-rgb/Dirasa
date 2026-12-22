// Browser Native & Service Worker Notifications Manager
// Handles Web Notification API, Service Worker background alerts when exiting, locking screen, or opening the app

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

class BrowserNotificationManager {
  private swRegistration: ServiceWorkerRegistration | null = null;
  private pendingExitTimer: any = null;
  private isHidden = false;

  constructor() {
    this.initServiceWorker();
  }

  // Register service worker
  public async initServiceWorker(): Promise<ServiceWorkerRegistration | null> {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return null;
    }

    try {
      const reg = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
        updateViaCache: 'none',
      });
      this.swRegistration = reg;

      // Immediately check for updated SW (e.g. v5) so stale cached modules are purged
      reg.update().catch(() => {});

      if (
        typeof window !== 'undefined' &&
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

      // Listen for navigation messages from notification clicks
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data?.type === 'NAVIGATE_TAB' && event.data.tab) {
          window.dispatchEvent(
            new CustomEvent('taleb-navigate-tab', { detail: event.data.tab })
          );
        }
      });

      return reg;
    } catch (err) {
      console.warn('Service worker registration failed:', err);
      return null;
    }
  }

  // Check if browser notifications are supported
  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  // Current permission state
  public getPermission(): NotificationPermission | 'unsupported' {
    if (!this.isSupported()) return 'unsupported';
    return Notification.permission;
  }

  // Request browser permission
  public async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) return 'denied';
    try {
      const permission = await Notification.requestPermission();
      return permission;
    } catch {
      return 'denied';
    }
  }

  // User notification preferences
  public getPreferences(): NotificationPreferences {
    if (typeof localStorage === 'undefined') {
      return { exitAlerts: true, enterAlerts: true, sound: true, dailyReminders: true };
    }
    const saved = localStorage.getItem(PREFS_STORAGE_KEY);
    if (saved) {
      try {
        return {
          exitAlerts: true,
          enterAlerts: true,
          sound: true,
          dailyReminders: true,
          ...JSON.parse(saved),
        };
      } catch {}
    }
    return { exitAlerts: true, enterAlerts: true, sound: true, dailyReminders: true };
  }

  public savePreferences(prefs: Partial<NotificationPreferences>): NotificationPreferences {
    const current = this.getPreferences();
    const updated = { ...current, ...prefs };
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(updated));
      } catch {}
    }
    return updated;
  }

  // Daily Study Alarms
  public getDailyAlarms(): ScheduledDailyAlarm[] {
    if (typeof localStorage === 'undefined') return DEFAULT_DAILY_ALARMS;
    const saved = localStorage.getItem(DAILY_ALARMS_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return DEFAULT_DAILY_ALARMS;
  }

  public saveDailyAlarms(alarms: ScheduledDailyAlarm[]) {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(DAILY_ALARMS_STORAGE_KEY, JSON.stringify(alarms));
      } catch {}
    }
  }

  // Send native notification (either via Service Worker or direct Notification API)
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

    const notifOptions = {
      body: options?.body || 'تنبيه جديد من منصة طالب متفوق للبكالوريا',
      icon: options?.icon || '/logo.jpg',
      badge: '/logo.jpg',
      tag: options?.tag || 'taleb-companion-notif',
      renotify: true,
      vibrate: [250, 100, 250, 100, 250],
      data: {
        url: window.location.origin,
        actionTab: options?.actionTab || 'ai_assistant',
        timestamp: Date.now(),
        ...(options?.data || {}),
      },
    };

    // Try service worker first (best for mobile and background lock screen)
    if ('serviceWorker' in navigator) {
      try {
        const reg = this.swRegistration || (await navigator.serviceWorker.ready);
        if (reg && reg.showNotification) {
          await reg.showNotification(title, notifOptions as any);
          return true;
        }
      } catch (e) {
        console.warn('SW notification fallback to window.Notification:', e);
      }
    }

    // Direct Notification constructor fallback
    try {
      const n = new Notification(title, notifOptions);
      n.onclick = () => {
        window.focus();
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

  // Schedule notification when user leaves the application / locks the phone
  public scheduleExitNotification(studentName?: string, stream?: string) {
    const prefs = this.getPreferences();
    if (!prefs.exitAlerts) return;
    if (Notification.permission !== 'granted') return;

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

    // Send through ServiceWorker for real background OS notification support
    const dispatchToSw = async () => {
      try {
        let swTarget: ServiceWorker | null = null;
        if (navigator.serviceWorker) {
          if (navigator.serviceWorker.controller) {
            swTarget = navigator.serviceWorker.controller;
          } else {
            const reg = await navigator.serviceWorker.ready;
            swTarget = reg.active || null;
          }
        }

        if (swTarget) {
          swTarget.postMessage({
            type: 'SCHEDULE_NOTIFICATION',
            payload: {
              id: 'exit-alert',
              delayMs: 15 * 60 * 1000, // 15 minutes of inactivity before gentle check-in (not 2 seconds!)
              title: chosen.title,
              studentName: studentName || 'يا بطل',
              options: {
                body: chosen.body,
                tag: 'exit-reminder',
                icon: '/logo.jpg',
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
        this.cancelExitNotification();
        this.pendingExitTimer = setTimeout(() => {
          if (this.isHidden) {
            this.sendNativeNotification(chosen.title, {
              body: chosen.body,
              tag: 'exit-reminder',
              actionTab: 'ai_assistant',
            });
          }
        }, 15 * 60 * 1000);
      }
    });
  }

  // Cancel exit notification if the user quickly came back
  public async cancelExitNotification() {
    this.isHidden = false;
    if (this.pendingExitTimer) {
      clearTimeout(this.pendingExitTimer);
      this.pendingExitTimer = null;
    }
    try {
      if (navigator.serviceWorker) {
        let swTarget = navigator.serviceWorker.controller;
        if (!swTarget) {
          const reg = await navigator.serviceWorker.ready;
          swTarget = reg.active;
        }
        if (swTarget) {
          swTarget.postMessage({
            type: 'CANCEL_NOTIFICATION',
            payload: { id: 'exit-alert' },
          });
        }
      }
    } catch {}
  }

  // Trigger launch/enter notification when user opens the app ("تطبيق لما افتحه")
  public checkAndTriggerLaunchNotification(
    studentName?: string,
    stream?: string
  ): { title: string; message: string; actionTab: string } | null {
    const prefs = this.getPreferences();
    if (!prefs.enterAlerts) return null;

    const now = Date.now();
    const lastLaunchNotif = Number(localStorage.getItem(LAST_LAUNCH_NOTIF_KEY) || '0');
    const lastExit = Number(localStorage.getItem(LAST_EXIT_STORAGE_KEY) || '0');

    // Only trigger launch greeting if student was away for a real study break (at least 1 hour)
    // and no greeting was shown in the last 4 hours (preventing annoying repetitive spam)
    const timeSinceLastExit = lastExit > 0 ? now - lastExit : 0;
    const timeSinceLastLaunchNotif = now - lastLaunchNotif;

    if (timeSinceLastLaunchNotif < 4 * 3600 * 1000 || (lastExit > 0 && timeSinceLastExit < 3600 * 1000)) {
      return null;
    }

    try {
      localStorage.setItem(LAST_LAUNCH_NOTIF_KEY, now.toString());
    } catch {}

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

    // Send native system notification if permission granted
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
    actionTab: string = 'home'
  ): Promise<boolean> {
    if (!this.isSupported() || Notification.permission !== 'granted') {
      return false;
    }

    try {
      let swTarget: ServiceWorker | null = null;
      if (navigator.serviceWorker) {
        if (navigator.serviceWorker.controller) {
          swTarget = navigator.serviceWorker.controller;
        } else {
          const reg = await navigator.serviceWorker.ready;
          swTarget = reg.active || null;
        }
      }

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

    // Direct window fallback
    setTimeout(() => {
      this.sendNativeNotification(title, { body, tag: id, actionTab });
    }, delayMs);
    return true;
  }

  public async cancelBackgroundAlarm(id: string) {
    try {
      if (navigator.serviceWorker) {
        let swTarget = navigator.serviceWorker.controller;
        if (!swTarget) {
          const reg = await navigator.serviceWorker.ready;
          swTarget = reg.active;
        }
        if (swTarget) {
          swTarget.postMessage({
            type: 'CANCEL_BACKGROUND_ALARM',
            payload: { id },
          });
        }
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
