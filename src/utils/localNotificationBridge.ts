import type { ScheduledDailyAlarm } from './browserNotification';

export type LocalNotificationMode = 'android_native' | 'installed_pwa' | 'browser';

export interface LocalNotificationCapabilities {
  mode: LocalNotificationMode;
  modeLabel: string;
  supportsWebNotifications: boolean;
  supportsServiceWorker: boolean;
  supportsPeriodicSync: boolean;
  hasNativeAndroidBridge: boolean;
  isStandalone: boolean;
}

interface NativeLocalBridge {
  scheduleAlarm?: (payload: {
    id: string;
    triggerAtMs: number;
    title: string;
    body: string;
    actionTab?: string;
  }) => void;
  cancelAlarm?: (id: string) => void;
  syncDailyAlarms?: (jsonAlarms: string) => void;
  showNotification?: (title: string, body: string) => void;
}

interface CapacitorLocalNotificationsPlugin {
  requestPermissions?: () => Promise<{ display?: string }>;
  schedule?: (opts: {
    notifications: Array<{
      id: number;
      title: string;
      body: string;
      schedule?: {
        at?: Date;
        on?: { hour?: number; minute?: number };
        repeats?: boolean;
        every?: string;
        allowWhileIdle?: boolean;
      };
      extra?: Record<string, unknown>;
    }>;
  }) => Promise<unknown>;
  cancel?: (opts: { notifications: Array<{ id: number }> }) => Promise<unknown>;
}

interface TalebWindow extends Window {
  AndroidBridge?: NativeLocalBridge;
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      LocalNotifications?: CapacitorLocalNotificationsPlugin;
    };
  };
}

function getNumericNotificationId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(hash % 2147483000) || 1;
}

function getNativeBridge(): NativeLocalBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as TalebWindow;
  return w.AndroidBridge || null;
}

function getCapacitorLocalNotifications(): CapacitorLocalNotificationsPlugin | null {
  if (typeof window === 'undefined') return null;
  const w = window as TalebWindow;
  if (w.Capacitor?.isNativePlatform?.() && w.Capacitor?.Plugins?.LocalNotifications) {
    return w.Capacitor.Plugins.LocalNotifications;
  }
  return null;
}

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as { standalone?: boolean }).standalone === true
  );
}

export function getLocalNotificationCapabilities(): LocalNotificationCapabilities {
  const hasWebNotif = typeof window !== 'undefined' && 'Notification' in window;
  const hasSW = typeof window !== 'undefined' && 'serviceWorker' in navigator;
  const hasPeriodic =
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    typeof ServiceWorkerRegistration !== 'undefined' &&
    'periodicSync' in ServiceWorkerRegistration.prototype;
  const hasNative = Boolean(getNativeBridge() || getCapacitorLocalNotifications());
  const isStandalone = isRunningStandalone();

  let mode: LocalNotificationMode = 'browser';
  let modeLabel = 'متصفح الويب (إشعارات محلية)';
  if (hasNative) {
    mode = 'android_native';
    modeLabel = 'تطبيق أندرويد (منبهات الجهاز الأصلية)';
  } else if (isStandalone) {
    mode = 'installed_pwa';
    modeLabel = 'تطبيق مثبّت PWA (إشعارات محلية + Service Worker)';
  }

  return {
    mode,
    modeLabel,
    supportsWebNotifications: hasWebNotif,
    supportsServiceWorker: hasSW,
    supportsPeriodicSync: hasPeriodic,
    hasNativeAndroidBridge: hasNative,
    isStandalone,
  };
}

/**
 * Registers Periodic Background Sync on installed Android Chrome PWAs so the
 * Service Worker can periodically wake and deliver due local alarms from IndexedDB.
 * Requires zero VAPID keys and zero server calls.
 */
export async function registerPeriodicAlarmSync(
  reg: ServiceWorkerRegistration | null
): Promise<boolean> {
  if (!reg) return false;
  const periodicSync = (reg as ServiceWorkerRegistration & {
    periodicSync?: { register: (tag: string, opts: { minInterval: number }) => Promise<void> };
  }).periodicSync;
  if (!periodicSync?.register) return false;
  try {
    await periodicSync.register('taleb-daily-alarms', {
      minInterval: 60 * 60 * 1000, // 1 hour (minimum allowed by Chromium)
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Delegates a scheduled local alarm to Android/Capacitor native bridge when
 * the app is packaged as an APK, returning true if handled natively.
 */
export async function tryScheduleNativeLocalAlarm(payload: {
  id: string;
  delayMs: number;
  title: string;
  body: string;
  actionTab?: string;
}): Promise<boolean> {
  const triggerAtMs = Date.now() + Math.max(1000, payload.delayMs);

  const bridge = getNativeBridge();
  if (bridge?.scheduleAlarm) {
    try {
      bridge.scheduleAlarm({
        id: payload.id,
        triggerAtMs,
        title: payload.title,
        body: payload.body,
        actionTab: payload.actionTab,
      });
      return true;
    } catch {
      return false;
    }
  }

  const cap = getCapacitorLocalNotifications();
  if (cap?.schedule) {
    try {
      await cap.schedule({
        notifications: [
          {
            id: getNumericNotificationId(payload.id),
            title: payload.title,
            body: payload.body,
            schedule: { at: new Date(triggerAtMs), allowWhileIdle: true },
            extra: { actionTab: payload.actionTab || 'planner', alarmId: payload.id },
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }

  return false;
}

export async function tryCancelNativeLocalAlarm(id: string): Promise<void> {
  const bridge = getNativeBridge();
  if (bridge?.cancelAlarm) {
    try {
      bridge.cancelAlarm(id);
    } catch {}
  }

  const cap = getCapacitorLocalNotifications();
  if (cap?.cancel) {
    try {
      await cap.cancel({ notifications: [{ id: getNumericNotificationId(id) }] });
    } catch {}
  }
}

export function trySyncDailyAlarmsToNativeBridge(alarms: ScheduledDailyAlarm[]): boolean {
  const bridge = getNativeBridge();
  if (bridge?.syncDailyAlarms) {
    try {
      bridge.syncDailyAlarms(JSON.stringify(alarms));
      return true;
    } catch {
      return false;
    }
  }

  const cap = getCapacitorLocalNotifications();
  if (cap?.schedule) {
    const enabled = alarms.filter((a) => a.enabled);
    void (async () => {
      try {
        if (cap.requestPermissions) {
          const perm = await cap.requestPermissions();
          if (perm?.display && perm.display !== 'granted') return;
        }
        if (cap.cancel && alarms.length > 0) {
          await cap.cancel({
            notifications: alarms.map((a) => ({ id: getNumericNotificationId(`daily-${a.id}`) })),
          });
        }
        if (enabled.length === 0) return;

        const notifications = enabled
          .map((alarm) => {
            const [hStr = '8', mStr = '0'] = (alarm.time || '').split(':');
            const hour = parseInt(hStr, 10);
            const minute = parseInt(mStr, 10);
            if (Number.isNaN(hour) || Number.isNaN(minute)) return null;
            return {
              id: getNumericNotificationId(`daily-${alarm.id}`),
              title: alarm.label,
              body: alarm.message,
              schedule: {
                on: { hour, minute },
                repeats: true,
                allowWhileIdle: true,
              },
              extra: { actionTab: 'planner', alarmId: alarm.id },
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null);

        if (notifications.length > 0) {
          await cap.schedule?.({ notifications });
        }
      } catch {}
    })();
    return true;
  }

  return false;
}

function escapeICS(value: string): string {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatLocalICSDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(
    date.getHours()
  )}${pad(date.getMinutes())}00`;
}

/**
 * Generates a standard RFC 5545 recurring daily .ics calendar file containing
 * the student's enabled Baccalaureate study alarms. Importing it into Android
 * Calendar / Clock guarantees alerts ring even when the phone is locked, offline,
 * or the app is completely closed — with zero VAPID keys or backend servers.
 */
export function downloadStudyAlarmsICS(alarms: ScheduledDailyAlarm[]): {
  ok: boolean;
  count: number;
  message: string;
} {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { ok: false, count: 0, message: 'التصدير غير متاح في هذه البيئة.' };
  }

  const enabled = alarms.filter((a) => a.enabled);
  if (enabled.length === 0) {
    return {
      ok: false,
      count: 0,
      message: 'فعّل منبهاً واحداً على الأقل من المواعيد اليومية قبل التصدير إلى تقويم الهاتف.',
    };
  }

  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(
    now.getUTCDate()
  ).padStart(2, '0')}T${String(now.getUTCHours()).padStart(2, '0')}${String(
    now.getUTCMinutes()
  ).padStart(2, '0')}00Z`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Taleb Motafawiq//Baccalaureate Study Alarms//AR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:منبهات طالب متفوّق',
  ];

  enabled.forEach((alarm) => {
    const [hStr = '8', mStr = '0'] = (alarm.time || '').split(':');
    const h = Math.min(23, Math.max(0, parseInt(hStr, 10) || 0));
    const m = Math.min(59, Math.max(0, parseInt(mStr, 10) || 0));

    const start = new Date(now);
    start.setHours(h, m, 0, 0);
    if (start.getTime() <= now.getTime()) {
      start.setDate(start.getDate() + 1);
    }
    const end = new Date(start.getTime() + 30 * 60 * 1000);

    lines.push(
      'BEGIN:VEVENT',
      `UID:taleb-${escapeICS(alarm.id)}@taleb-motafawiq.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${formatLocalICSDateTime(start)}`,
      `DTEND:${formatLocalICSDateTime(end)}`,
      'RRULE:FREQ=DAILY',
      `SUMMARY:${escapeICS(`طالب متفوّق — ${alarm.label}`)}`,
      `DESCRIPTION:${escapeICS(alarm.message)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeICS(alarm.label)}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');

  try {
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'taleb-motafawiq-alarms.ics';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);

    return {
      ok: true,
      count: enabled.length,
      message: `تم تنزيل ملف (${enabled.length}) منبهات يومية ✅ افتحه لتتم إضافتها إلى تقويم أو منبه هاتفك وتعمل حتى عند قفل الهاتف أو انقطاع الإنترنت!`,
    };
  } catch {
    return {
      ok: false,
      count: 0,
      message: 'تعذر تنزيل ملف التقويم على هذا الجهاز.',
    };
  }
}
