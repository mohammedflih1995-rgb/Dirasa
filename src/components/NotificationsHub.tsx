import React, { useState, useEffect, useMemo } from 'react';
import {
  BellRing,
  CheckCheck,
  CheckCircle2,
  Trash2,
  Volume2,
  VolumeX,
  ExternalLink,
  MessageSquare,
  UserPlus,
  Landmark,
  Brain,
  Eye,
  EyeOff,
  Smartphone,
  Plus,
  Moon,
  BellOff,
  Activity,
  ShieldCheck,
  Search,
  Loader2,
  Link2,
  AlertCircle,
} from 'lucide-react';
import { AcademicYearType, CompanionNotification } from '../types';
import { algerianTeacherVoice } from '../utils/teacherVoice';
import { soundEngine } from '../utils/audio';
import { browserNotification } from '../utils/browserNotification';
import { authFetch, AUTH_ERROR_MESSAGE } from '../utils/authFetch';
import {
  formatNotificationTime,
  getNotificationGroupKind,
  isLegacyOrFakeNotification,
  sortNotificationsCleanly,
} from '../utils/notificationUtils';

interface NotificationsHubProps {
  notifications: CompanionNotification[];
  academicYear?: AcademicYearType;
  onAddVerifiedOfficialNotification?: (notif: CompanionNotification) => void;
  onOpenNotification: (notif: CompanionNotification) => void;
  onMarkAllRead?: () => void;
  onToggleRead?: (id: string) => void;
  onDeleteNotification?: (id: string) => void;
  onClearAll?: () => void;
  onNavigateToTab?: (tab: string) => void;
  onTriggerTestNotification?: () => void;
  onOpenNotifSettings?: () => void;
}

export type NotifCategory = 'unread' | 'all' | 'messages' | 'official' | 'study';

const OFFICIAL_PORTALS = [
  {
    name: 'وزارة التربية الوطنية',
    domain: 'education.gov.dz',
    url: 'https://www.education.gov.dz/',
  },
  {
    name: 'الديوان الوطني للامتحانات (ONEC)',
    domain: 'onec.dz',
    url: 'https://www.onec.dz/',
  },
  {
    name: 'بوابة البكالوريا الرسمية',
    domain: 'bac.onec.dz',
    url: 'https://bac.onec.dz/',
  },
  {
    name: 'بوابة التعليم المتوسط الرسمية',
    domain: 'bem.onec.dz',
    url: 'https://bem.onec.dz/',
  },
];

export const NotificationsHub: React.FC<NotificationsHubProps> = ({
  notifications,
  academicYear = '3as_bac',
  onAddVerifiedOfficialNotification,
  onOpenNotification,
  onMarkAllRead,
  onToggleRead,
  onDeleteNotification,
  onClearAll,
  onNavigateToTab,
  onTriggerTestNotification,
  onOpenNotifSettings,
}) => {
  const [activeCategory, setActiveCategory] = useState<NotifCategory>('all');
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [isDndEnabled, setIsDndEnabled] = useState<boolean>(() => {
    return localStorage.getItem('taleb_notifs_dnd') === 'true';
  });
  const [, setNowTick] = useState<number>(() => Date.now());

  // Refresh relative timestamps ("الآن" -> "منذ دقيقة"...) every 30s while viewing
  useEffect(() => {
    const interval = setInterval(() => setNowTick(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, []);

  // Live official news check state
  const [isCheckingNews, setIsCheckingNews] = useState(false);
  const [newsStatusMsg, setNewsStatusMsg] = useState<string | null>(null);
  const [newsErrorMsg, setNewsErrorMsg] = useState<string | null>(null);
  const [latestGroundings, setLatestGroundings] = useState<Array<{ title: string; url: string }>>([]);

  const toggleDnd = () => {
    const next = !isDndEnabled;
    setIsDndEnabled(next);
    localStorage.setItem('taleb_notifs_dnd', String(next));
    if (next) {
      soundEngine.playSoftClick();
    } else {
      soundEngine.playSuccessPing();
    }
  };

  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    browserNotification.getPermission()
  );
  const [permFeedback, setPermFeedback] = useState<string | null>(null);

  useEffect(() => {
    const onPermChange = (e: any) => {
      setBrowserPermission(e.detail || browserNotification.getPermission());
    };
    window.addEventListener('taleb-permission-changed', onPermChange);
    const unsub = algerianTeacherVoice.subscribe((st) => {
      if (!st.isSpeaking) {
        setSpeakingId(null);
      }
    });
    return () => {
      window.removeEventListener('taleb-permission-changed', onPermChange);
      unsub();
    };
  }, []);

  // Strict Zero-Fake & Chronological Ordering
  const activeNotifications = useMemo(
    () => sortNotificationsCleanly(notifications.filter((notif) => !isLegacyOrFakeNotification(notif))),
    [notifications]
  );

  const unreadCount = activeNotifications.filter((n) => !n.isRead).length;
  const messagesCount = activeNotifications.filter((n) => getNotificationGroupKind(n) === 'messages').length;
  const officialCount = activeNotifications.filter((n) => getNotificationGroupKind(n) === 'official').length;
  const studyCount = activeNotifications.filter((n) => getNotificationGroupKind(n) === 'study').length;

  const filteredNotifications = useMemo(() => {
    return activeNotifications.filter((notif) => {
      if (activeCategory === 'unread') return !notif.isRead;
      if (activeCategory === 'messages') return getNotificationGroupKind(notif) === 'messages';
      if (activeCategory === 'official') return getNotificationGroupKind(notif) === 'official';
      if (activeCategory === 'study') return getNotificationGroupKind(notif) === 'study';
      return true;
    });
  }, [activeNotifications, activeCategory]);

  const handleFetchVerifiedOfficialNews = async () => {
    setIsCheckingNews(true);
    setNewsStatusMsg(null);
    setNewsErrorMsg(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 35000);
    try {
      const res = await authFetch('/api/news/official-ministry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ academicYear }),
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);

      if (res.status === 401) {
        throw new Error(AUTH_ERROR_MESSAGE);
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'تعذر الاتصال بخدمة البحث عن الأخبار الرسمية.');
      }

      if (Array.isArray(data?.evidenceUrls)) {
        setLatestGroundings(data.evidenceUrls);
      }

      if (!data?.verified || !Array.isArray(data?.items) || data.items.length === 0) {
        setNewsStatusMsg(
          data?.message ||
            'لم تُرصد بلاغات رسمية جديدة بروابط تحقق مباشر في هذا البحث. راجع المواقع الرسمية المباشرة بالأسفل.'
        );
        soundEngine.playSoftClick();
        return;
      }

      let addedCount = 0;
      const checkedTimeStr = new Date().toLocaleTimeString('ar-DZ', {
        hour: '2-digit',
        minute: '2-digit',
      });

      for (const item of data.items) {
        if (!item?.sourceUrl || !String(item.sourceUrl).startsWith('http')) continue;
        const verifiedNotif: CompanionNotification = {
          id: `verified-official-${btoa(unescape(encodeURIComponent(item.title))).slice(0, 14)}-${Date.now()}-${addedCount}`,
          title: item.title,
          message: item.summary,
          time: item.publishedDate || 'مؤكد اليوم',
          createdAt: Date.now(),
          isRead: false,
          type: 'official',
          priority: 100,
          sourceName: item.sourceName || 'مصدر رسمي موثق',
          sourceUrl: item.sourceUrl,
          verifiedAt: `تم التحقق الساعة ${checkedTimeStr}`,
          evidenceUrls: Array.isArray(item.evidenceUrls) ? item.evidenceUrls : data.evidenceUrls,
          actionLabel: 'فتح المصدر الرسمي',
        };
        if (onAddVerifiedOfficialNotification) {
          onAddVerifiedOfficialNotification(verifiedNotif);
          addedCount++;
        }
      }

      if (addedCount > 0) {
        setActiveCategory('official');
        setNewsStatusMsg(`تم جلب وتوثيق ${addedCount} بيان/خبر رسمي مع رابط المصدر والدليل المباشر.`);
        soundEngine.playSuccessPing();
      } else {
        setNewsStatusMsg('لم يتم قبول أي خبر بدون رابط دليل رسمي مباشر.');
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setNewsStatusMsg(
          'استغرق البحث المباشر عن البلاغات الرسمية وقتاً أطول من المعتاد. يرجى استخدام روابط البوابات الرسمية أدناه أو المحاولة لاحقاً.'
        );
      } else {
        setNewsErrorMsg(err?.message || 'حدث خطأ أثناء التحقق من المصادر الرسمية.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsCheckingNews(false);
    }
  };

  const handleSpeak = (notif: CompanionNotification) => {
    if (speakingId === notif.id) {
      algerianTeacherVoice.stop();
      setSpeakingId(null);
      return;
    }

    setSpeakingId(notif.id);
    algerianTeacherVoice.speak(`${notif.title}. ${notif.message}`, {
      onEnd: () => setSpeakingId(null),
    });
  };

  const handleActionClick = (notif: CompanionNotification) => {
    onOpenNotification(notif);
    if (notif.actionTab && onNavigateToTab) {
      onNavigateToTab(notif.actionTab);
    }
  };

  const handleRequestPermission = async () => {
    soundEngine.playSoftClick();
    if (!browserNotification.isSupported()) {
      setBrowserPermission('unsupported');
      setPermFeedback(
        'هذا المتصفح لا يدعم إشعارات النظام حالياً. بعد تثبيت التطبيق (PWA / APK) ستصلك الإشعارات خارج التطبيق أيضاً.'
      );
      if (onTriggerTestNotification) onTriggerTestNotification();
      return;
    }

    setPermFeedback('جارٍ طلب إذن الإشعارات من المتصفح...');
    const perm = await browserNotification.requestPermission();
    setBrowserPermission(perm);
    if (perm === 'granted') {
      if (onTriggerTestNotification) {
        onTriggerTestNotification();
      } else {
        await browserNotification.sendNativeNotification('تم تفعيل الإشعارات بنجاح 🔔', {
          body: 'ستصلك تنبيهات المراجعة ورسائل زملائك ومواعيد جدولك الدراسي.',
          tag: 'perm-enabled',
        });
      }
      setPermFeedback('تم تفعيل الإشعارات وإرسال إشعار تجريبي إلى جهازك الآن! ✅');
    } else if (perm === 'denied') {
      soundEngine.playNotice();
      setPermFeedback(
        browserNotification.isInIframe()
          ? 'المتصفح يحظر طلب إذن الإشعارات داخل نافذة المعاينة. افتح التطبيق في نافذة جديدة أو بعد تحويله إلى APK لتعمل إشعارات النظام.'
          : 'الإشعارات محظورة من إعدادات المتصفح. افتح أيقونة القفل بجانب الرابط واسمح بالإشعارات ثم اضغط مرة أخرى.'
      );
    } else {
      setPermFeedback('لم يتم منح الإذن بعد. اضغط «السماح» عند ظهور نافذة المتصفح.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-20">
      {/* Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-teal-900 via-slate-900 to-indigo-950 border border-teal-500/30 text-white p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-bold text-teal-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>مركز الإشعارات الموثقة · لا مكان للإشاعات أو الأخبار الكاذبة</span>
            </div>

            <h2 className="text-xl sm:text-2xl md:text-3xl font-black leading-tight">
              الإشعارات والأخبار الرسمية بالمصدر والدليل
            </h2>

            <p className="text-xs sm:text-sm text-teal-100/85 leading-relaxed">
              لا تُنشر هنا أي أخبار وزارية وهمية أو إشاعات. كل خبر رسمي يظهر فقط بعد البحث الحي ويحمل رابط المصدر والدليل للتحقق المباشر، إلى جانب رسائل زملائك ومنبهات جدولك الدراسي.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleFetchVerifiedOfficialNews}
              disabled={isCheckingNews}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-stone-950 font-black text-xs transition cursor-pointer shadow-sm"
            >
              {isCheckingNews ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Search className="w-4 h-4 shrink-0" />
              )}
              <span>{isCheckingNews ? 'جارٍ البحث في المصادر الرسمية...' : 'جلب آخر الأخبار الرسمية بالدليل'}</span>
            </button>

            <button
              type="button"
              onClick={toggleDnd}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                isDndEnabled
                  ? 'bg-amber-400 text-stone-900 font-black'
                  : 'bg-white/10 hover:bg-white/20 text-teal-100 border border-white/15'
              }`}
              title="كتم التنبيهات المشتتة والتركيز التام في المذاكرة"
            >
              {isDndEnabled ? <BellOff className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDndEnabled ? 'عدم الإزعاج مفعل' : 'وضع عدم الإزعاج'}</span>
            </button>

            {unreadCount > 0 && onMarkAllRead && (
              <button
                type="button"
                onClick={() => {
                  onMarkAllRead();
                  soundEngine.playSuccessPing();
                }}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs transition cursor-pointer"
              >
                <CheckCheck className="w-4 h-4" />
                <span>تحديد الكل كمقروء ({unreadCount})</span>
              </button>
            )}

            {onTriggerTestNotification && (
              <button
                type="button"
                onClick={onTriggerTestNotification}
                className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-teal-100 border border-white/10 font-bold text-xs transition cursor-pointer"
                title="تجربة نغمة وإشعار تذكير المذاكرة على جهازك"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>تجربة نغمة تذكير المذاكرة</span>
              </button>
            )}

            {onOpenNotifSettings && (
              <button
                type="button"
                onClick={onOpenNotifSettings}
                className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-bold text-xs transition cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>إعدادات المنبهات والنغمات</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mt-6 pt-6 border-t border-white/10 relative z-10 text-center">
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
            <span className="text-[10px] text-teal-300 font-bold block">إجمالي الوارد</span>
            <span className="text-xl font-black font-mono tabular-nums mt-0.5 block">{activeNotifications.length}</span>
          </div>

          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20">
            <span className="text-[10px] text-rose-300 font-bold block">غير المقروءة</span>
            <span className="text-xl font-black font-mono tabular-nums mt-0.5 block text-rose-300">
              {unreadCount}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
            <span className="text-[10px] text-indigo-300 font-bold block">رسائل وطلبات الزملاء</span>
            <span className="text-xl font-black font-mono tabular-nums mt-0.5 block text-indigo-300">
              {messagesCount}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20">
            <span className="text-[10px] text-amber-300 font-bold block">رسمية موثقة</span>
            <span className="text-xl font-black font-mono tabular-nums mt-0.5 block text-amber-300">
              {officialCount}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-purple-500/10 border border-purple-500/20 col-span-2 sm:col-span-1">
            <span className="text-[10px] text-purple-300 font-bold block">المذاكرة والتكرار</span>
            <span className="text-xl font-black font-mono tabular-nums mt-0.5 block text-purple-300">
              {studyCount}
            </span>
          </div>
        </div>
      </div>

      {/* Verification Search Feedback */}
      {newsStatusMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm space-y-2">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <p className="font-bold leading-relaxed">{newsStatusMsg}</p>
          </div>
          {latestGroundings.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">روابط التحقق المرصودة:</span>
              {latestGroundings.slice(0, 4).map((g, idx) => (
                <a
                  key={idx}
                  href={g.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-stone-900 border border-emerald-300 dark:border-emerald-700 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline"
                >
                  <Link2 className="w-3 h-3" />
                  <span>{g.title}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {newsErrorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 text-xs sm:text-sm flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <p className="font-bold">{newsErrorMsg}</p>
        </div>
      )}

      {/* Official Portals Direct Verification Box */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-stone-900 border border-slate-200/80 dark:border-stone-800 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Landmark className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <h3 className="text-sm font-black text-slate-800 dark:text-white">
              المصادر الرسمية المعتمدة للتحقق المباشر
            </h3>
          </div>
          <span className="text-[11px] font-bold text-slate-500 dark:text-stone-400">
            تحقق بنفسك مباشرة من المواقع الحكومية الرسمية
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {OFFICIAL_PORTALS.map((portal) => (
            <a
              key={portal.domain}
              href={portal.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-stone-800/70 hover:bg-teal-50 dark:hover:bg-teal-950/40 border border-slate-200 dark:border-stone-700 hover:border-teal-400 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-slate-800 dark:text-stone-100 truncate">
                  {portal.name}
                </div>
                <div className="text-[11px] font-mono text-teal-700 dark:text-teal-400" dir="ltr">
                  {portal.domain}
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
            </a>
          ))}
        </div>
      </div>

      {/* Do Not Disturb Active Notice */}
      {isDndEnabled && (
        <div className="p-4 rounded-3xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs sm:text-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BellOff className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <span className="font-black block">وضع عدم الإزعاج مفعل (<bdi>Do Not Disturb</bdi>)</span>
              <span className="text-xs opacity-90 block">
                تم كتم الإشعارات المنبثقة أثناء المذاكرة وتُحفظ الرسائل هنا.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleDnd}
            className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 cursor-pointer"
          >
            إلغاء الكتم
          </button>
        </div>
      )}

      {/* Browser Notification Activation Card */}
      {browserPermission !== 'granted' && (
        <div className="p-4 sm:p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-black text-amber-900 dark:text-amber-200">
                تفعيل إشعارات الهاتف والمتصفح
              </h4>
              <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-0.5">
                لتصلك تنبيهات رسائل زملائك ومواعيد التكرار المتباعد وجدولك الدراسي.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRequestPermission}
            className="px-5 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs transition cursor-pointer shrink-0 flex items-center justify-center gap-1.5"
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>السماح بالإشعارات</span>
          </button>
        </div>
      )}

      {permFeedback && (
        <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-300 dark:border-teal-700 text-teal-900 dark:text-teal-200 text-xs font-bold leading-relaxed flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{permFeedback}</span>
        </div>
      )}

      {/* Categories Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap py-1">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-teal-600 text-white'
                : 'bg-white dark:bg-stone-900 text-slate-600 dark:text-stone-300 border border-slate-200 dark:border-stone-800'
            }`}
          >
            الكل ({activeNotifications.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveCategory('unread')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeCategory === 'unread'
                ? 'bg-rose-500 text-white'
                : 'bg-white dark:bg-stone-900 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60'
            }`}
          >
            <span>غير المقروءة ({unreadCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveCategory('official')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeCategory === 'official'
                ? 'bg-amber-600 text-white'
                : 'bg-white dark:bg-stone-900 text-slate-600 dark:text-stone-300 border border-slate-200 dark:border-stone-800'
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            <span>أخبار رسمية موثقة ({officialCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveCategory('messages')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeCategory === 'messages'
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-stone-900 text-slate-600 dark:text-stone-300 border border-slate-200 dark:border-stone-800'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>رسائل وطلبات الزملاء ({messagesCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveCategory('study')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeCategory === 'study'
                ? 'bg-purple-600 text-white'
                : 'bg-white dark:bg-stone-900 text-slate-600 dark:text-stone-300 border border-slate-200 dark:border-stone-800'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            <span>المذاكرة والتكرار ({studyCount})</span>
          </button>
        </div>

        {onClearAll && activeNotifications.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs text-slate-400 hover:text-rose-500 font-bold transition cursor-pointer flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>مسح الإشعارات</span>
          </button>
        )}
      </div>

      {/* Notifications Cards List — Organized cleanly: Unread first (newest -> oldest), then Read (newest -> oldest) */}
      <div className="space-y-4">
        {filteredNotifications.length === 0 ? (
          <div className="py-16 text-center bg-white dark:bg-stone-900 rounded-3xl border border-slate-200 dark:border-stone-800 p-8 space-y-3">
            <CheckCircle2 className="w-12 h-12 text-teal-500 mx-auto" />
            <h4 className="text-base font-black text-slate-800 dark:text-white">
              {activeCategory === 'official'
                ? 'لا توجد أخبار رسمية محفوظة حالياً'
                : activeCategory === 'unread'
                ? 'لقد قرأت جميع الإشعارات والرسائل'
                : activeCategory === 'messages'
                ? 'لا توجد رسائل أو طلبات صداقة حالياً'
                : 'لا توجد إشعارات في هذا القسم حالياً'}
            </h4>
            <p className="text-xs text-slate-500 dark:text-stone-400 max-w-md mx-auto">
              {activeCategory === 'official'
                ? 'اضغط على «جلب آخر الأخبار الرسمية بالدليل» بالأعلى للبحث المباشر عن البلاغات المؤكدة بروابط مصادرها الرسمية.'
                : 'تظهر هنا الإشعارات الحقيقية فقط: رسائل أصدقائك وطلبات الصداقة المباشرة، ومواعيد المذاكرة التي أضفتها، والبلاغات الرسمية الموثقة بالمصدر.'}
            </p>
          </div>
        ) : (
          (() => {
            const unreadItems = filteredNotifications.filter((n) => !n.isRead);
            const readItems = filteredNotifications.filter((n) => n.isRead);
            const showSectionHeaders = activeCategory === 'all' && unreadItems.length > 0 && readItems.length > 0;

            const renderNotificationCard = (notif: CompanionNotification) => {
              const isOfficial = notif.type === 'official';
              const isFriendReq = notif.type === 'friend_request' || notif.actionTab === 'account';
              const isDirectMsg = notif.type === 'message' || (notif.type === 'group' && notif.actionTab === 'students_chat');
              const isStudy = getNotificationGroupKind(notif) === 'study';
              const isSpeaking = speakingId === notif.id;
              const formattedTime = isOfficial && notif.time && notif.time !== 'الآن'
                ? notif.time
                : formatNotificationTime(notif.createdAt, notif.time);

              const badgeLabel = isOfficial
                ? 'بيان رسمي موثق'
                : isFriendReq
                ? 'طلب صداقة'
                : isDirectMsg
                ? 'رسالة زميل'
                : isStudy
                ? 'مذاكرة وتكرار'
                : 'تنبيه';

              return (
                <div
                  key={notif.id}
                  className={`p-5 rounded-3xl border transition relative space-y-3 ${
                    notif.isRead
                      ? 'bg-white dark:bg-stone-900 border-slate-200/80 dark:border-stone-800 opacity-85'
                      : 'bg-white dark:bg-stone-900 border-teal-400 dark:border-teal-600 shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isOfficial
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                            : isFriendReq
                            ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30'
                            : isDirectMsg
                            ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30'
                            : isStudy
                            ? 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30'
                            : 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/30'
                        }`}
                      >
                        {isOfficial ? (
                          <Landmark className="w-5 h-5" />
                        ) : isFriendReq ? (
                          <UserPlus className="w-5 h-5" />
                        ) : isDirectMsg ? (
                          <MessageSquare className="w-5 h-5" />
                        ) : isStudy ? (
                          <Brain className="w-5 h-5" />
                        ) : (
                          <Activity className="w-5 h-5" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm sm:text-base font-black text-slate-800 dark:text-white">
                            {notif.title}
                          </h4>
                          <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-stone-800 text-[10px] font-bold text-slate-600 dark:text-stone-300">
                            {badgeLabel}
                          </span>
                          {!notif.isRead && (
                            <span className="px-2 py-0.5 rounded-lg bg-teal-500/15 text-teal-700 dark:text-teal-300 text-[10px] font-black">
                              جديد
                            </span>
                          )}
                          {isOfficial && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>موثّق بالمصدر</span>
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400">
                            · {formattedTime}
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-600 dark:text-stone-300 leading-relaxed break-words whitespace-pre-wrap">
                          {notif.message}
                        </p>

                        {/* Proof & Source Box (Mandatory on official items) */}
                        {isOfficial && notif.sourceUrl && (
                          <div className="mt-2 p-3 rounded-2xl bg-slate-50 dark:bg-stone-800/70 border border-slate-200 dark:border-stone-700 space-y-2 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="space-y-0.5">
                                <div className="font-extrabold text-slate-800 dark:text-stone-100">
                                  المصدر الرسمي: {notif.sourceName || 'بيان رسمي موثق'}
                                </div>
                                {notif.verifiedAt && (
                                  <div className="text-[11px] text-slate-500 dark:text-stone-400">
                                    {notif.verifiedAt}
                                  </div>
                                )}
                              </div>

                              <a
                                href={notif.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 font-black text-xs transition"
                              >
                                <Link2 className="w-3.5 h-3.5" />
                                <span>فتح الدليل والمصدر الأصلي</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>

                            {notif.evidenceUrls && notif.evidenceUrls.length > 1 && (
                              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200 dark:border-stone-700/70">
                                <span className="text-[10px] font-bold text-slate-500 dark:text-stone-400">
                                  مصادر إضافية للتحقق:
                                </span>
                                {notif.evidenceUrls.slice(0, 3).map((ev, idx) => (
                                  <a
                                    key={idx}
                                    href={ev.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[11px] font-bold text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1"
                                  >
                                    <span>{ev.title}</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {onToggleRead && (
                        <button
                          type="button"
                          onClick={() => onToggleRead(notif.id)}
                          className="p-2 rounded-xl text-slate-400 hover:text-teal-600 hover:bg-slate-100 dark:hover:bg-stone-800 transition cursor-pointer"
                          title={notif.isRead ? 'تعليم كغير مقروء' : 'تعليم كمقروء'}
                        >
                          {notif.isRead ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      )}
                      {onDeleteNotification && (
                        <button
                          type="button"
                          onClick={() => onDeleteNotification(notif.id)}
                          className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-stone-800 transition cursor-pointer"
                          title="حذف هذا الإشعار"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-stone-800 text-xs">
                    <button
                      type="button"
                      onClick={() => handleSpeak(notif)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition cursor-pointer font-bold text-xs ${
                        isSpeaking
                          ? 'bg-rose-500 text-white'
                          : 'bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-200 hover:bg-slate-200'
                      }`}
                    >
                      {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      <span>{isSpeaking ? 'إيقاف النطق' : 'استمع بصوت الأستاذ'}</span>
                    </button>

                    {isOfficial && notif.sourceUrl ? (
                      <a
                        href={notif.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition"
                      >
                        <span>تحقق من المصدر</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleActionClick(notif)}
                        className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition cursor-pointer"
                      >
                        <span>{notif.actionLabel || 'عرض التفاصيل'}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            };

            return (
              <>
                {unreadItems.length > 0 && (
                  <div className="space-y-3">
                    {showSectionHeaders && (
                      <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-black text-teal-700 dark:text-teal-300">
                          جديدة وغير مقروءة ({unreadItems.length})
                        </span>
                        <span className="text-[11px] text-slate-400">مرتبة من الأحدث إلى الأقدم</span>
                      </div>
                    )}
                    {unreadItems.map(renderNotificationCard)}
                  </div>
                )}

                {readItems.length > 0 && (
                  <div className="space-y-3">
                    {showSectionHeaders && (
                      <div className="flex items-center justify-between px-1 pt-2">
                        <span className="text-xs font-black text-slate-500 dark:text-stone-400">
                          إشعارات سابقة مقروءة ({readItems.length})
                        </span>
                        <span className="text-[11px] text-slate-400">مرتبة من الأحدث إلى الأقدم</span>
                      </div>
                    )}
                    {readItems.map(renderNotificationCard)}
                  </div>
                )}
              </>
            );
          })()
        )}
      </div>
    </div>
  );
};
