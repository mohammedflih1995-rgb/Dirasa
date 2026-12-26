import React, { useEffect, useState } from 'react';
import {
  BellRing,
  X,
  Volume2,
  Sparkles,
  Users,
  UserPlus,
  MessageSquare,
  Timer,
  Landmark,
  ArrowRight,
  Brain,
  CalendarClock,
} from 'lucide-react';
import { CompanionNotification } from '../types';
import { algerianTeacherVoice } from '../utils/teacherVoice';
import { soundEngine } from '../utils/audio';
import { browserNotification } from '../utils/browserNotification';
import { formatNotificationTime } from '../utils/notificationUtils';

interface RealtimeNotificationToastProps {
  notification: CompanionNotification | null;
  onClose: () => void;
  onActionClick: (notif: CompanionNotification) => void;
}

export const RealtimeNotificationToast: React.FC<RealtimeNotificationToastProps> = ({
  notification,
  onClose,
  onActionClick,
}) => {
  const [shrinking, setShrinking] = useState(false);

  useEffect(() => {
    if (!notification) return;

    setShrinking(false);

    // Play alert tone once on toast arrival (respects user's sound toggle unless explicitly flagged silent)
    if (browserNotification.isSoundEnabled() && !(notification as any)._soundPlayed) {
      soundEngine.playAlertTone();
    }

    const duration = 8000; // 8 seconds
    const rafId = requestAnimationFrame(() => {
      setShrinking(true);
    });

    const dismissTimeout = setTimeout(() => {
      onClose();
    }, duration);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(dismissTimeout);
    };
  }, [notification?.id]);

  if (!notification) return null;

  // Icon and badge based on notification type
  const getCategoryInfo = () => {
    if (notification.type === 'official') {
      return {
        icon: Landmark,
        label: 'إعلان رسمي • مصدر موثق',
        color: 'from-amber-500 to-rose-600',
        badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      };
    }
    if (notification.type === 'message' || (notification.type === 'group' && notification.actionTab === 'students_chat')) {
      return {
        icon: MessageSquare,
        label: 'رسالة من زميل',
        color: 'from-teal-500 to-emerald-600',
        badgeBg: 'bg-teal-500/20 text-teal-300 border-teal-500/40',
      };
    }
    if (notification.type === 'friend_request' || notification.actionTab === 'account') {
      return {
        icon: UserPlus,
        label: 'طلب صداقة وتواصل',
        color: 'from-sky-500 to-indigo-600',
        badgeBg: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
      };
    }
    if (notification.type === 'group') {
      return {
        icon: Users,
        label: 'نشاط الفوج الدراسي',
        color: 'from-indigo-500 to-teal-600',
        badgeBg: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
      };
    }
    if (notification.type === 'spaced_repetition') {
      return {
        icon: Brain,
        label: 'التكرار المتباعد',
        color: 'from-purple-500 to-indigo-600',
        badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
      };
    }
    if (notification.type === 'pomodoro') {
      return {
        icon: Timer,
        label: 'منبه التركيز والإنتاجية',
        color: 'from-purple-500 to-indigo-600',
        badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
      };
    }
    if (notification.type === 'reminder') {
      return {
        icon: CalendarClock,
        label: 'تنبيه دراسي',
        color: 'from-teal-500 to-cyan-600',
        badgeBg: 'bg-teal-500/20 text-teal-300 border-teal-500/40',
      };
    }
    return {
      icon: Sparkles,
      label: 'إشعار طالب متفوق',
      color: 'from-teal-500 to-indigo-600',
      badgeBg: 'bg-teal-500/20 text-teal-300 border-teal-500/40',
    };
  };

  const category = getCategoryInfo();
  const IconComponent = category.icon;
  const formattedTime = formatNotificationTime(notification.createdAt, notification.time);

  return (
    <div className="fixed top-4 sm:top-6 left-1/2 -translate-x-1/2 z-[999999] w-[94vw] max-w-lg animate-in slide-in-from-top-6 duration-300">
      <div className="relative overflow-hidden rounded-3xl bg-stone-900/95 dark:bg-stone-900/95 text-white border border-teal-500/40 shadow-2xl backdrop-blur-xl p-4 sm:p-5 space-y-3">
        {/* Top Header: Category Tag & Close */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <div className={`w-8 h-8 rounded-xl bg-gradient-to-tr ${category.color} flex items-center justify-center text-white shadow-md shrink-0`}>
              <IconComponent className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${category.badgeBg}`}>
                {category.label}
              </span>
              {(notification.type === 'official' || (notification.priority !== undefined && notification.priority >= 90)) && (
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-500 text-white shadow-xs">
                  أولوية قصوى 🏛️
                </span>
              )}
              {notification.count && notification.count > 1 ? (
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-indigo-500 text-white shadow-xs">
                  مجمّع ({notification.count})
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-stone-400 font-mono">{formattedTime}</span>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Message Content */}
        <div className="space-y-1 pr-1">
          <h4 className="text-xs sm:text-sm font-extrabold text-stone-100 flex items-center gap-1.5 flex-wrap">
            <span>{notification.title}</span>
          </h4>
          <p className="text-xs text-stone-300 leading-relaxed font-medium">
            {notification.message}
          </p>
        </div>

        {/* Bottom Interactive Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-stone-800/80 gap-2 flex-wrap">
          {/* Algerian Teacher Voice Readout */}
          <button
            type="button"
            onClick={() => algerianTeacherVoice.speak(notification.message)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-emerald-400 text-xs font-bold transition border border-stone-700 cursor-pointer"
            title="استمع للإشعار بصوت المعلم الجزائري"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>نطق بالصوت 🔊</span>
          </button>

          {/* Action Button */}
          <button
            type="button"
            onClick={() => {
              onActionClick(notification);
              onClose();
            }}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition shadow-md shadow-teal-500/20 cursor-pointer"
          >
            <span>{notification.actionLabel || 'عرض التفاصيل الآن'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Progress Bar (GPU-composited scaleX countdown — zero JS interval re-renders) */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-stone-800 overflow-hidden">
          <div
            className="h-full w-full origin-right bg-gradient-to-r from-teal-400 to-emerald-500 transition-transform ease-linear"
            style={{
              transform: shrinking ? 'scaleX(0)' : 'scaleX(1)',
              transitionDuration: shrinking ? '8000ms' : '0ms',
            }}
          />
        </div>
      </div>
    </div>
  );
};
