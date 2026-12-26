import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  BellRing,
  Smartphone,
  Moon,
  Sun,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  LogOut,
  LogIn,
  Volume2,
  X,
  HelpCircle,
  Sparkles,
  Zap,
  Info,
  Play,
  Check,
  Music,
} from 'lucide-react';
import {
  browserNotification,
  NotificationPreferences,
  ScheduledDailyAlarm,
} from '../utils/browserNotification';
import { screenWakeLock } from '../utils/wakeLock';
import { soundEngine, ALERT_TONES_LIST, AlertToneId } from '../utils/audio';
import {
  getLocalNotificationCapabilities,
  downloadStudyAlarmsICS,
  registerPeriodicAlarmSync,
  type LocalNotificationCapabilities,
} from '../utils/localNotificationBridge';

interface NotificationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentName?: string;
  currentStream?: string;
  onTriggerTestOpen?: () => void;
}

export const NotificationSettingsModal: React.FC<NotificationSettingsModalProps> = ({
  isOpen,
  onClose,
  studentName = 'يا بطل البكالوريا',
  currentStream = 'العلوم التجريبية',
  onTriggerTestOpen,
}) => {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    browserNotification.getPermission()
  );
  const [prefs, setPrefs] = useState<NotificationPreferences>(() =>
    browserNotification.getPreferences()
  );
  const [dailyAlarms, setDailyAlarms] = useState<ScheduledDailyAlarm[]>(() =>
    browserNotification.getDailyAlarms()
  );
  const [isWakeLockActive, setIsWakeLockActive] = useState<boolean>(() =>
    screenWakeLock.isActive()
  );
  const [testLockscreenMsg, setTestLockscreenMsg] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'warn' | 'info'; text: string } | null>(null);
  const [testCountdown, setTestCountdown] = useState<number | null>(null);
  const [activeGuideTab, setActiveGuideTab] = useState<'general' | 'android' | 'ios'>('general');
  const [selectedTone, setSelectedTone] = useState<AlertToneId>(() =>
    soundEngine.getSelectedAlertTone()
  );
  const [previewingToneId, setPreviewingToneId] = useState<AlertToneId | null>(null);
  const [localCaps, setLocalCaps] = useState<LocalNotificationCapabilities>(() =>
    getLocalNotificationCapabilities()
  );
  const [isSyncingLocal, setIsSyncingLocal] = useState(false);
  const [localMsg, setLocalMsg] = useState<{ type: 'success' | 'warn' | 'info'; text: string } | null>(null);
  const testTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lockMsgTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPermission(browserNotification.getPermission());
      setPrefs(browserNotification.getPreferences());
      setDailyAlarms(browserNotification.getDailyAlarms());
      setIsWakeLockActive(screenWakeLock.isActive());
      setSelectedTone(soundEngine.getSelectedAlertTone());
      setActionFeedback(null);
      setLocalMsg(null);
      setLocalCaps(getLocalNotificationCapabilities());
    }
    const onPermChange = (e: any) => {
      setPermission(e.detail || browserNotification.getPermission());
    };
    window.addEventListener('taleb-permission-changed', onPermChange);
    return () => {
      window.removeEventListener('taleb-permission-changed', onPermChange);
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (testTimerRef.current) clearInterval(testTimerRef.current);
      if (lockMsgTimerRef.current) clearTimeout(lockMsgTimerRef.current);
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    };
  }, []);

  const handleSelectTone = (toneId: AlertToneId) => {
    setSelectedTone(toneId);
    soundEngine.setSelectedAlertTone(toneId);
    setPreviewingToneId(toneId);
    soundEngine.playAlertTone(toneId);
    if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    previewTimerRef.current = setTimeout(() => {
      setPreviewingToneId(null);
    }, 2000);
  };

  const handlePreviewTone = (e: React.MouseEvent, toneId: AlertToneId) => {
    e.stopPropagation();
    setPreviewingToneId(toneId);
    soundEngine.playAlertTone(toneId);
    if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    previewTimerRef.current = setTimeout(() => {
      setPreviewingToneId(null);
    }, 2000);
  };

  if (!isOpen) return null;

  const showFeedback = (type: 'success' | 'warn' | 'info', text: string) => {
    setActionFeedback({ type, text });
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => {
      setActionFeedback((cur) => (cur?.text === text ? null : cur));
    }, 7000);
  };

  const handleRequestPermission = async () => {
    soundEngine.playSoftClick();
    if (!browserNotification.isSupported()) {
      setPermission('unsupported');
      showFeedback(
        'warn',
        'المتصفح الحالي أو نافذة المعاينة لا تدعم إشعارات النظام مباشرة؛ ثبّت التطبيق كتطبيق ويب (PWA) أو APK وستعمل إشعارات النظام فوراً. التنبيهات والصوت داخل التطبيق تعمل الآن!'
      );
      if (onTriggerTestOpen) onTriggerTestOpen();
      return;
    }

    showFeedback('info', 'جارٍ طلب إذن الإشعارات من المتصفح...');
    const res = await browserNotification.requestPermission();
    setPermission(res);
    if (res === 'granted') {
      const sent = await browserNotification.sendNativeNotification(
        'تم تفعيل إشعارات طالب متفوق بنجاح! 🎉',
        {
          body: 'ستصلك الآن التنبيهات ورسائل رفيقك الدراسي ومواعيد جدولك اليومي.',
          tag: 'perm-enabled',
        }
      );
      showFeedback(
        'success',
        sent
          ? 'تم تفعيل الإذن وإرسال إشعار تجريبي إلى نظام هاتفك الآن! ✅'
          : 'تم تفعيل الإذن بنجاح! (التنبيه يظهر داخل التطبيق الآن)'
      );
      if (onTriggerTestOpen) onTriggerTestOpen();
    } else if (res === 'denied') {
      soundEngine.playNotice();
      showFeedback(
        'warn',
        browserNotification.isInIframe()
          ? 'المتصفح يمنع طلب الإذن داخل نافذة المعاينة المدمجة. افتح التطبيق في نافذة مستقلة أو بعد تحويله إلى APK لتفعيل إشعارات شاشة القفل.'
          : 'الإشعارات محظورة حالياً في إعدادات المتصفح أو الهاتف. اضغط على أيقونة القفل بجانب الرابط واختر «السماح بالإشعارات»، ثم أعد التجربة.'
      );
    } else {
      showFeedback(
        'info',
        'لم يتم منح الإذن بعد — اضغط «السماح» عندما تظهر نافذة المتصفح، أو افتح التطبيق في متصفح خارجي.'
      );
    }
  };

  const handleTogglePref = (key: keyof NotificationPreferences) => {
    const updated = browserNotification.savePreferences({ [key]: !prefs[key] });
    setPrefs(updated);
    soundEngine.playCardFlip();
    showFeedback(
      'info',
      updated[key] ? 'تم تفعيل هذا الخيار وحفظه ✅' : 'تم إيقاف هذا الخيار وحفظه.'
    );
  };

  const handleToggleAlarm = (alarmId: string) => {
    const updated = dailyAlarms.map((a) =>
      a.id === alarmId ? { ...a, enabled: !a.enabled } : a
    );
    setDailyAlarms(updated);
    browserNotification.saveDailyAlarms(updated);
    soundEngine.playCardFlip();
    const target = updated.find((a) => a.id === alarmId);
    if (target) {
      showFeedback(
        target.enabled ? 'success' : 'info',
        target.enabled
          ? `تم تفعيل منبه «${target.label}» الساعة ${target.time} 🔔`
          : `تم إيقاف منبه «${target.label}»`
      );
    }
  };

  const handleToggleWakeLock = async () => {
    if (isWakeLockActive) {
      await screenWakeLock.releaseLock();
      setIsWakeLockActive(false);
      showFeedback('info', 'تم إيقاف إبقاء الشاشة مضيئة.');
    } else {
      const ok = await screenWakeLock.requestLock();
      setIsWakeLockActive(ok);
      if (ok) {
        soundEngine.playZenChime();
        showFeedback('success', 'الشاشة ستبقى مضيئة أثناء المذاكرة ✅');
      } else {
        showFeedback('warn', 'هذا المتصفح لا يسمح بمنع إطفاء الشاشة حالياً.');
      }
    }
  };

  const handleTestLockscreen = async () => {
    soundEngine.playSoftClick();
    if (testTimerRef.current) {
      clearInterval(testTimerRef.current);
      testTimerRef.current = null;
    }
    if (lockMsgTimerRef.current) {
      clearTimeout(lockMsgTimerRef.current);
      lockMsgTimerRef.current = null;
    }

    let currentPerm = permission;
    if (currentPerm === 'default' && browserNotification.isSupported()) {
      setTestLockscreenMsg('⏳ جارٍ طلب إذن الإشعارات أولاً...');
      currentPerm = await browserNotification.requestPermission();
      setPermission(currentPerm);
    }

    let remaining = 3;
    setTestCountdown(remaining);
    setTestLockscreenMsg('⏳ سيصل التنبيه التجريبي خلال 3 ثوانٍ — يمكنك قفل الشاشة الآن!');
    testTimerRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (testTimerRef.current) {
          clearInterval(testTimerRef.current);
          testTimerRef.current = null;
        }
        setTestCountdown(null);
        return;
      }
      setTestCountdown(remaining);
      setTestLockscreenMsg(`⏳ سيصل التنبيه التجريبي خلال ${remaining} ث...`);
    }, 1000);

    void browserNotification.scheduleTestExitNotification(studentName, currentStream, 3000, () => {
      if (testTimerRef.current) {
        clearInterval(testTimerRef.current);
        testTimerRef.current = null;
      }
      setTestCountdown(null);
      setTestLockscreenMsg(
        currentPerm === 'granted'
          ? '✅ تم إرسال إشعار قفل الشاشة الآن إلى نظام جهازك وصوت التنبيه يعمل!'
          : '✅ تم إطلاق التنبيه الصوتي وداخلياً! (لظهوره على شاشة القفل، فعّل الإذن أو افتح التطبيق المثبت / APK)'
      );
      if (onTriggerTestOpen) onTriggerTestOpen();
      else if (browserNotification.isSoundEnabled()) soundEngine.playAlertTone();
      lockMsgTimerRef.current = setTimeout(() => setTestLockscreenMsg(null), 6000);
    });
  };

  const handleTestOpenNow = async () => {
    let currentPerm = permission;
    if (currentPerm === 'default' && browserNotification.isSupported()) {
      showFeedback('info', 'جارٍ طلب إذن الإشعارات...');
      currentPerm = await browserNotification.requestPermission();
      setPermission(currentPerm);
    }

    let sentNative = false;
    if (currentPerm === 'granted') {
      const notif = browserNotification.checkAndTriggerLaunchNotification(studentName, currentStream, true);
      sentNative = Boolean(notif);
    }

    if (onTriggerTestOpen) {
      // Pass single in-app toast + tone via parent without firing a duplicate native notification
      onTriggerTestOpen();
    } else if (browserNotification.isSoundEnabled()) {
      soundEngine.playAlertTone();
    }

    showFeedback(
      sentNative ? 'success' : 'info',
      sentNative
        ? 'تم إرسال إشعار فتح التطبيق الآن إلى جهازك وداخل التطبيق مع الصوت! 🔔'
        : 'تم إطلاق التنبيه داخل التطبيق مع الصوت! لظهوره أيضاً في شريط إشعارات النظام، اسمح بالإشعارات أو ثبّت التطبيق.'
    );
  };

  const handleSyncLocalAlarms = async () => {
    if (isSyncingLocal) return;
    soundEngine.playSoftClick();
    setIsSyncingLocal(true);
    try {
      let currentPerm = permission;
      if (currentPerm === 'default' && browserNotification.isSupported()) {
        currentPerm = await browserNotification.requestPermission();
        setPermission(currentPerm);
      }

      const reg = await browserNotification.initServiceWorker();
      const periodicOk = await registerPeriodicAlarmSync(reg);
      browserNotification.savePreferences({ dailyReminders: true });
      setPrefs(browserNotification.getPreferences());
      browserNotification.syncDailyAlarms();
      setLocalCaps(getLocalNotificationCapabilities());

      const enabledCount = dailyAlarms.filter((a) => a.enabled).length;
      if (currentPerm === 'granted') {
        soundEngine.playSuccessPing();
        setLocalMsg({
          type: 'success',
          text: periodicOk
            ? `تم حفظ وجدولة (${enabledCount}) منبهات محلية وتفعيل المزامنة الدورية في الخلفية! ✅`
            : `تم حفظ وجدولة (${enabledCount}) منبهات محلية داخل التطبيق وخدمة الخلفية ✅`,
        });
      } else {
        setLocalMsg({
          type: 'warn',
          text: 'تم حفظ المنبهات محلياً. اسمح بإذن الإشعارات أو أضفها لتقويم الهاتف (.ics) لضمان الرنين عند قفل الشاشة.',
        });
      }
    } finally {
      setIsSyncingLocal(false);
    }
  };

  const handleExportCalendarAlarms = () => {
    soundEngine.playSoftClick();
    const res = downloadStudyAlarmsICS(dailyAlarms);
    setLocalMsg({
      type: res.ok ? 'success' : 'warn',
      text: res.message,
    });
    if (res.ok) soundEngine.playSuccessPing();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-xl max-h-[92vh] flex flex-col bg-white dark:bg-stone-900 rounded-3xl border border-teal-500/30 shadow-2xl overflow-hidden text-right">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-150 dark:border-stone-800 bg-gradient-to-r from-teal-600 via-teal-700 to-emerald-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center shadow-inner">
              <BellRing className="w-5 h-5 text-amber-300 animate-bounce" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black flex items-center gap-2">
                <span>مركز الإشعارات وتنبيهات الهاتف الذكية</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400 text-slate-900 font-extrabold">
                  جديد 🇩🇿
                </span>
              </h2>
              <p className="text-xs text-teal-100 font-medium">
                ضمان وصول التنبيهات عند قفل الشاشة أو عند فتح التطبيق
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 text-xs text-slate-700 dark:text-stone-300">
          {/* Permission Status Box */}
          <div
            className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
              permission === 'granted'
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : permission === 'denied'
                ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                : 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  permission === 'granted'
                    ? 'bg-emerald-600 text-white'
                    : permission === 'denied'
                    ? 'bg-rose-600 text-white'
                    : 'bg-amber-600 text-white'
                }`}
              >
                {permission === 'granted' ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : permission === 'denied' ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <Bell className="w-5 h-5" />
                )}
              </div>
              <div>
                <div className="font-extrabold text-sm flex items-center gap-2">
                  <span>
                    {permission === 'granted'
                      ? 'إذن الإشعارات مفعّل بنجاح ✅'
                      : permission === 'denied'
                      ? 'الإشعارات محظورة في إعدادات المتصفح ⚠️'
                      : 'الإشعارات بانتظار موافقتك 🔔'}
                  </span>
                </div>
                <p className="text-[11px] opacity-90 mt-0.5 leading-relaxed">
                  {permission === 'granted'
                    ? 'نظام التنبيهات جاهز لإرسال تذكيرات المذاكرة عند فتح التطبيق أو عند قفل الشاشة.'
                    : permission === 'denied'
                    ? 'انقر على أيقونة القفل 🔒 أو الإعدادات بجانب رابط الموقع في أعلى المتصفح واختر "السماح بالإشعارات".'
                    : 'اضغط الزر جانباً لمنح الإذن بنقرة واحدة لتصلك تذكيرات الامتياز في البكالوريا.'}
                </p>
              </div>
            </div>

            {permission !== 'granted' && (
              <button
                type="button"
                onClick={handleRequestPermission}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs shadow-md shadow-teal-500/20 transition cursor-pointer whitespace-nowrap self-stretch sm:self-auto flex items-center justify-center gap-1.5"
              >
                <Smartphone className="w-4 h-4" />
                <span>تفعيل الآن بنقرة واحدة 📲</span>
              </button>
            )}
          </div>

          {actionFeedback && (
            <div
              className={`p-3 rounded-2xl border text-xs font-bold leading-relaxed flex items-start gap-2 ${
                actionFeedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                  : actionFeedback.type === 'warn'
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                  : 'bg-teal-50 dark:bg-teal-950/40 border-teal-300 dark:border-teal-700 text-teal-900 dark:text-teal-200'
              }`}
            >
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{actionFeedback.text}</span>
            </div>
          )}

          {/* Zero-Key PWA / Android Local Notifications Panel */}
          <div className="p-4 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/80 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-xs text-indigo-950 dark:text-indigo-100">
                    إشعارات محلية جاهزة لـ PWA وتطبيق أندرويد (بدون مفاتيح أو خادم)
                  </h3>
                  <p className="text-[11px] text-indigo-800/90 dark:text-indigo-200/85 mt-0.5 leading-relaxed">
                    الوضع الحالي: <strong>{localCaps.modeLabel}</strong>
                  </p>
                </div>
              </div>
              <span className="self-start sm:self-center text-[10px] px-2 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 font-black whitespace-nowrap">
                جاهز بدون إعداد ✅
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isSyncingLocal}
                onClick={handleSyncLocalAlarms}
                className="py-2.5 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-sm cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5"
              >
                <BellRing className="w-4 h-4" />
                <span>{isSyncingLocal ? 'جارٍ الجدولة...' : 'تفعيل ومزامنة المنبهات المحلية'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportCalendarAlarms}
                className="py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-sm cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Clock className="w-4 h-4" />
                <span>إضافة لمنبه وتقويم الهاتف (.ics)</span>
              </button>
            </div>

            {localMsg && (
              <div
                className={`p-2.5 rounded-xl border text-[11px] font-bold leading-relaxed ${
                  localMsg.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                    : localMsg.type === 'warn'
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                    : 'bg-white/80 dark:bg-stone-900 border-indigo-200 dark:border-indigo-700 text-indigo-900 dark:text-indigo-200'
                }`}
              >
                {localMsg.text}
              </div>
            )}

            <p className="text-[10px] text-indigo-900/80 dark:text-indigo-200/80 leading-relaxed">
              لضمان الرنين حتى لو كان الهاتف مغلقاً أو مقفلاً أو دون إنترنت، استخدم زر <strong>«إضافة لمنبه وتقويم الهاتف (.ics)»</strong>. وعند تغليف التطبيق كـ APK (مثل Capacitor/Android)، ترتبط المنبهات تلقائياً بنظام الإشعارات الأصلي في الجهاز.
            </p>
          </div>

          {/* Quick Real Test Buttons */}
          <div className="space-y-2">
            <h3 className="font-extrabold text-xs text-slate-800 dark:text-white flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>جرّب وصول الإشعارات الآن مباشرة:</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleTestLockscreen}
                className="p-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-stone-800 dark:hover:bg-stone-750 border border-slate-200 dark:border-stone-700 text-right transition cursor-pointer flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                    <LogOut className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-extrabold text-slate-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400">
                      إشعار قفل الشاشة 📴
                    </div>
                    <div className="text-[10px] text-slate-500">انقر ثم أقفل شاشة الهاتف فوراً</div>
                  </div>
                </div>
                <span className="text-[10px] px-2 py-1 rounded-lg bg-teal-600/10 text-teal-700 dark:text-teal-300 font-black">
                  {testCountdown !== null ? `${testCountdown}ث...` : 'اختبار ⏱️'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleTestOpenNow}
                className="p-3 rounded-2xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/40 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800 text-right transition cursor-pointer flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold">
                    <LogIn className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-extrabold text-slate-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400">
                      إشعار فتح التطبيق 📲
                    </div>
                    <div className="text-[10px] text-teal-700 dark:text-teal-300">ترحيب فوري وتذكير بالهدف</div>
                  </div>
                </div>
                <span className="text-[10px] px-2 py-1 rounded-lg bg-teal-600 text-white font-black">
                  تشغيل 🚀
                </span>
              </button>
            </div>

            {testLockscreenMsg && (
              <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-center gap-2 animate-pulse">
                <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                <span>{testLockscreenMsg}</span>
              </div>
            )}
          </div>

          {/* Toggle Switches */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-stone-850 border border-slate-200 dark:border-stone-800 space-y-3">
            <h3 className="font-extrabold text-xs text-slate-800 dark:text-white flex items-center gap-1.5 mb-2">
              <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>تخصيص أنواع التنبيهات المفعلة:</span>
            </h3>

            {/* Enter Alerts */}
            <div className="flex items-center justify-between gap-3 py-1 border-b border-slate-200/60 dark:border-stone-800/80">
              <div className="flex items-center gap-2">
                <LogIn className="w-4 h-4 text-teal-600 shrink-0" />
                <div>
                  <div className="font-bold text-slate-800 dark:text-white">إشعار الترحيب عند فتح التطبيق</div>
                  <div className="text-[10px] text-slate-500">
                    يعرض لك عداد أيام البكالوريا وخطة المراجعة فور فتح المنصة
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleTogglePref('enterAlerts')}
                className={`w-11 h-6 rounded-full transition cursor-pointer p-0.5 relative shrink-0 ${
                  prefs.enterAlerts ? 'bg-teal-600' : 'bg-slate-300 dark:bg-stone-700'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    prefs.enterAlerts ? 'translate-x-0' : '-translate-x-5'
                  }`}
                />
              </button>
            </div>

            {/* Exit / Lock Alerts */}
            <div className="flex items-center justify-between gap-3 py-1 border-b border-slate-200/60 dark:border-stone-800/80">
              <div className="flex items-center gap-2">
                <LogOut className="w-4 h-4 text-amber-500 shrink-0" />
                <div>
                  <div className="font-bold text-slate-800 dark:text-white">
                    إشعار التذكير عند قفل الشاشة أو مغادرة المنصة
                  </div>
                  <div className="text-[10px] text-slate-500">
                    ينبهك في حال الانشغال أو نسيان المراجعة لتعود لمتابعة جدولك
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleTogglePref('exitAlerts')}
                className={`w-11 h-6 rounded-full transition cursor-pointer p-0.5 relative shrink-0 ${
                  prefs.exitAlerts ? 'bg-teal-600' : 'bg-slate-300 dark:bg-stone-700'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    prefs.exitAlerts ? 'translate-x-0' : '-translate-x-5'
                  }`}
                />
              </button>
            </div>

            {/* Sound alerts */}
            <div className="flex items-center justify-between gap-3 py-1 border-b border-slate-200/60 dark:border-stone-800/80">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-indigo-500 shrink-0" />
                <div>
                  <div className="font-bold text-slate-800 dark:text-white">أصوات التنبيه والنطق الصوتي الجزائري</div>
                  <div className="text-[10px] text-slate-500">تشغيل نغمات الإشعار وقراءة الرسالة بصوت المعلم</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleTogglePref('sound')}
                className={`w-11 h-6 rounded-full transition cursor-pointer p-0.5 relative shrink-0 ${
                  prefs.sound ? 'bg-teal-600' : 'bg-slate-300 dark:bg-stone-700'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    prefs.sound ? 'translate-x-0' : '-translate-x-5'
                  }`}
                />
              </button>
            </div>

            {/* Screen Wake Lock */}
            <div className="flex items-center justify-between gap-3 py-1">
              <div className="flex items-center gap-2">
                <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                <div>
                  <div className="font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                    <span>إبقاء شاشة الهاتف مضيئة أثناء المذاكرة</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 font-extrabold">
                      مهم 💡
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    يمنع إطفاء الشاشة التلقائي أثناء حل المسائل والمراجعة
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggleWakeLock}
                className={`w-11 h-6 rounded-full transition cursor-pointer p-0.5 relative shrink-0 ${
                  isWakeLockActive ? 'bg-amber-500' : 'bg-slate-300 dark:bg-stone-700'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    isWakeLockActive ? 'translate-x-0' : '-translate-x-5'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Alert Tones Menu for Timers & Study Notifications */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-indigo-50/30 dark:from-stone-850 dark:to-stone-900 border border-slate-200 dark:border-stone-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-teal-600/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                  <Volume2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span>نغمات التنبيه والمؤقتات الدراسية</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-teal-600 text-white font-extrabold">
                      جديد 🎵
                    </span>
                  </h3>
                  <p className="text-[10px] text-slate-500 dark:text-stone-400">
                    تُشغل عند انتهاء جلسات بومودورو، حصص المراجعة، والإشعارات التحفيزية
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {ALERT_TONES_LIST.map((tone) => {
                const isSelected = selectedTone === tone.id;
                const isPreviewing = previewingToneId === tone.id;

                return (
                  <div
                    key={tone.id}
                    onClick={() => handleSelectTone(tone.id)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer relative flex flex-col justify-between group ${
                      isSelected
                        ? `${tone.borderActiveClass} ring-2 ring-teal-500/30 shadow-sm`
                        : 'bg-white dark:bg-stone-800/80 hover:bg-slate-50 dark:hover:bg-stone-750 border-slate-200 dark:border-stone-700'
                    }`}
                  >
                    <div>
                      {/* Top Header Row */}
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xl" role="img" aria-label={tone.name}>
                            {tone.icon}
                          </span>
                          <div>
                            <span className="font-black text-xs text-slate-900 dark:text-white block group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                              {tone.name}
                            </span>
                            <span className="text-[9px] text-slate-400 dark:text-stone-400 block break-words whitespace-normal">
                              {tone.tagline}
                            </span>
                          </div>
                        </div>

                        {/* Active Radio Badge */}
                        <div className="shrink-0 flex items-center gap-1">
                          {isSelected ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-teal-600 text-white shadow-xs animate-in fade-in">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                              مفعلة
                            </span>
                          ) : (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-stone-700 text-slate-500 dark:text-stone-300 font-bold">
                              {tone.badge}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Description */}
                      <p className="text-[10px] text-slate-500 dark:text-stone-400 leading-relaxed mb-2.5">
                        {tone.description}
                      </p>
                    </div>

                    {/* Preview Button */}
                    <div className="pt-2 border-t border-slate-100 dark:border-stone-700/60 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={(e) => handlePreviewTone(e, tone.id)}
                        className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold flex items-center gap-1.5 transition cursor-pointer shadow-xs ${
                          isPreviewing
                            ? 'bg-amber-500 text-white animate-pulse'
                            : 'bg-slate-100 hover:bg-slate-200 dark:bg-stone-700 dark:hover:bg-stone-650 text-slate-700 dark:text-stone-200'
                        }`}
                        title="استمع لتجربة النغمة الآن"
                      >
                        {isPreviewing ? (
                          <>
                            <Volume2 className="w-3 h-3 animate-spin" />
                            <span>جارٍ الاستماع... 🔊</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-2.5 h-2.5 fill-current" />
                            <span>تجربة النغمة 🔊</span>
                          </>
                        )}
                      </button>

                      <span className="text-[9px] text-slate-400 dark:text-stone-500 font-medium">
                        {isSelected ? 'نغمة منبهك الحالية' : 'انقر للتفعيل'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Daily Study Alarms */}
          <div className="space-y-2">
            <h3 className="font-extrabold text-xs text-slate-800 dark:text-white flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>مواعيد منبهات البكالوريا اليومية التلقائية:</span>
              </div>
              <span className="text-[10px] text-teal-600 font-bold">3 جلسات مبرمجة</span>
            </h3>

            <div className="space-y-1.5">
              {dailyAlarms.map((alarm) => (
                <div
                  key={alarm.id}
                  className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition ${
                    alarm.enabled
                      ? 'bg-teal-50/50 dark:bg-teal-950/20 border-teal-200 dark:border-teal-800'
                      : 'bg-slate-50 dark:bg-stone-850 border-slate-200 dark:border-stone-800 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl shrink-0">{alarm.icon}</span>
                    <div>
                      <div className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{alarm.label}</span>
                        <span className="px-1.5 py-0.5 rounded-lg bg-teal-600 text-white text-[10px] font-mono font-bold">
                          {alarm.time}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5">{alarm.message}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleAlarm(alarm.id)}
                    className={`w-10 h-5 rounded-full transition cursor-pointer p-0.5 relative shrink-0 ${
                      alarm.enabled ? 'bg-teal-600' : 'bg-slate-300 dark:bg-stone-700'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                        alarm.enabled ? 'translate-x-0' : '-translate-x-5'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Device Troubleshooting Guide */}
          <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-xs text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-blue-600" />
                <span>دليل وصول الإشعارات عندما يكون الهاتف مطفأً أو مقفلاً:</span>
              </h3>
              <div className="flex items-center gap-1 text-[10px]">
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('general')}
                  className={`px-2 py-0.5 rounded-lg font-bold transition cursor-pointer ${
                    activeGuideTab === 'general'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white/80 dark:bg-stone-800 text-blue-800 dark:text-blue-300'
                  }`}
                >
                  عام
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('android')}
                  className={`px-2 py-0.5 rounded-lg font-bold transition cursor-pointer ${
                    activeGuideTab === 'android'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white/80 dark:bg-stone-800 text-blue-800 dark:text-blue-300'
                  }`}
                >
                  أندرويد 🤖
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('ios')}
                  className={`px-2 py-0.5 rounded-lg font-bold transition cursor-pointer ${
                    activeGuideTab === 'ios'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white/80 dark:bg-stone-800 text-blue-800 dark:text-blue-300'
                  }`}
                >
                  آيفون 🍏
                </button>
              </div>
            </div>

            {activeGuideTab === 'general' && (
              <div className="space-y-1.5 text-[11px] text-blue-950 dark:text-blue-200 leading-relaxed">
                <p>
                  💡 <strong>لماذا قد تتأخر الإشعارات عند قفل الهاتف؟</strong> تقوم أنظمة تشغيل الهواتف الحديثة بتفعيل وضع توفير الطاقة وتجميد المتصفحات بعد دقائق من إطفاء الشاشة.
                </p>
                <p>
                  ✅ <strong>الحل الذهبي:</strong> تثبيت المنصة كتطبيق على شاشتك الرئيسية (<bdi>Add to Home Screen</bdi>)، وتفعيل الإذن الكامل، مما يمنح التطبيق صلاحية الاستيقاظ وتنبيهك في الموعد المحدد.
                </p>
              </div>
            )}

            {activeGuideTab === 'android' && (
              <div className="space-y-1.5 text-[11px] text-blue-950 dark:text-blue-200 leading-relaxed">
                <p>
                  📱 <strong>لهواتف Xiaomi, Samsung, Oppo, Huawei:</strong>
                </p>
                <ol className="list-decimal list-inside space-y-1 pr-1">
                  <li>ادخل إعدادات الهاتف ← التطبيقات ← Chrome (أو المتصفح الذي تستخدمه).</li>
                  <li>اختر <strong>«توفير طاقة البطارية»</strong> وضع الخيار على <strong>«بدون قيود / No Restrictions»</strong>.</li>
                  <li>تأكد من تفعيل «التشغيل التلقائي / Autostart» والسماح بالإشعارات على شاشة القفل.</li>
                </ol>
              </div>
            )}

            {activeGuideTab === 'ios' && (
              <div className="space-y-1.5 text-[11px] text-blue-950 dark:text-blue-200 leading-relaxed">
                <p>
                  🍏 <strong>لهواتف iPhone (iOS 16.4 فما فوق):</strong>
                </p>
                <ol className="list-decimal list-inside space-y-1 pr-1">
                  <li>افتح الموقع في Safari، واضغط على زر المشاركة ⎋ في الأسفل.</li>
                  <li>اختر <strong>«إضافة إلى الصفحة الرئيسية / Add to Home Screen»</strong>.</li>
                  <li>افتح التطبيق من الأيقونة الجديدة واضغط «تفعيل الإشعارات»، وستصلك كأي تطبيق رسمي!</li>
                </ol>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-150 dark:border-stone-800 bg-slate-50 dark:bg-stone-850 flex items-center justify-between">
          <div className="text-[11px] text-slate-500 font-medium">
            طالب متفوق 🇩🇿 • رفيق البكالوريا الشامل
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-md shadow-teal-500/20 cursor-pointer"
          >
            حفظ وإغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
