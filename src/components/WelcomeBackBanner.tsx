import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Bot,
  Timer,
  BookOpen,
  Calendar,
  X,
  Flame,
  Award,
  ArrowRight,
  TrendingUp,
  ListOrdered,
} from 'lucide-react';
import { StreamType, AcademicYearType, UserAccount } from '../types';
import { STREAMS_LIST, getStreamInfoForYear } from '../data/streamsData';
import { normalizeStudentId } from '../utils/studentIdHelper';

interface WelcomeBackBannerProps {
  account: UserAccount;
  currentStream: StreamType;
  currentAcademicYear: AcademicYearType;
  onStartFocus: () => void;
  onAskAI: () => void;
  onViewCurriculum: () => void;
  onGoToTrimesters?: () => void;
}

const MOTIVATIONAL_QUOTES = [
  '«الامتياز لا يأتي صدفة؛ كل دقيقة تركيز اليوم تصنع معدلك العالي في البكالوريا غداً!»',
  '«لا تقلق بشأن ما فاتك، ركز على ما بين يديك الآن. خطوة بخطوة ستصل لهدفك 20/20!»',
  '«أنت أذكى وأقوى مما تظن، التكرار وحل التمارين بالمنهجية هما سر الأوائل كل سنة.»',
  '«فرحة والديك بك يوم إعلان النتائج تستحق كل قطرة جهد وتعب. واصل يا بطل!»',
  '«نظم وقتك، خذ نفساً عميقاً، ولا تسمح للتوتر أن يسرق حلمك الجامعي!»',
];

export const WelcomeBackBanner: React.FC<WelcomeBackBannerProps> = React.memo(({
  account,
  currentStream,
  currentAcademicYear,
  onStartFocus,
  onAskAI,
  onViewCurriculum,
  onGoToTrimesters,
}) => {
  const [isDismissed, setIsDismissed] = useState(() => {
    // Session-based dismissal or let user dismiss for the day
    const dismissedDate = sessionStorage.getItem('taleb_welcome_dismissed_today');
    return dismissedDate === 'true';
  });

  const isBac = currentAcademicYear === '3as_bac';

  const motivationalQuotes = isBac
    ? [
        '«الامتياز لا يأتي صدفة؛ كل دقيقة تركيز اليوم تصنع معدلك العالي في البكالوريا غداً!»',
        '«لا تقلق بشأن ما فاتك، ركز على ما بين يديك الآن. خطوة بخطوة ستصل لهدفك 20/20!»',
        '«أنت أذكى وأقوى مما تظن، التكرار وحل التمارين بالمنهجية هما سر الأوائل كل سنة.»',
        '«فرحة والديك بك يوم إعلان النتائج تستحق كل قطرة جهد وتعب. واصل يا بطل!»',
        '«نظم وقتك، خذ نفساً عميقاً، ولا تسمح للتوتر أن يسرق حلمك الجامعي!»',
      ]
    : currentAcademicYear === '2as'
    ? [
        '«السنة الثانية ثانوي هي عام تثبيت التخصص وبناء الأساس المتين؛ استثمر كل ساعة بذكاء!»',
        '«إتقانك لوحدات تخصصك وحل السلاسل الرياضية والتقنية يمنحك معدلاً فصلياً متألقاً.»',
        '«لا تؤجل مراجعة اليوم للغد؛ التكرار المستمر هو الفارق الحقيقي بين العادي والمتفوق.»',
        '«ثقتك بنفسك وتنظيمك لأوقات المذاكرة هما مفتاحك لتحقيق أعلى معدل في الفصل!»',
      ]
    : [
        '«المرحلة الثانوية انطلاقة كبرى؛ التأسيس المتين في الأولى ثانوي يصنع مستقبلك الدراسي!»',
        '«كل مفهوم تفهمه وتثبته اليوم يفتح أمامك أبواب التوجيه للشعبة التي تطمح إليها.»',
        '«النجاح عادة يومية تتكون من حل التمارين والاستفسار عن كل ما يشكل عليك.»',
        '«نظم جدولك واستغل وقتك بوعي، وستكون دائماً في مقدمة المتفوقين بإذن الله!»',
      ];

  const [quoteIndex, setQuoteIndex] = useState(0);

  useEffect(() => {
    const day = new Date().getDate();
    setQuoteIndex(day % motivationalQuotes.length);
  }, [currentAcademicYear]);

  if (isDismissed) return null;

  // Calculate exact milestone countdown dynamically for the 2026/2027 academic session
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-indexed (0 = Jan, 5 = June, 8 = Sept, 11 = Dec)

  const getMilestoneConfig = () => {
    if (currentAcademicYear === '3as_bac') {
      const targetDate = new Date(2027, 5, 7, 8, 0, 0); // June 7, 2027
      const diffTime = Math.max(0, targetDate.getTime() - now.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return {
        label: `العد التنازلي لباك 2027 🎯`,
        days: diffDays,
        sub: `انطلاق امتحان البكالوريا: 7 جوان 2027`,
        badge: `بكالوريا 2027 🇩🇿`,
      };
    }
    if (currentAcademicYear === '4am_bem') {
      const targetDate = new Date(2027, 5, 1, 8, 0, 0); // June 1, 2027
      const diffTime = Math.max(0, targetDate.getTime() - now.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return {
        label: `العد التنازلي لشهادة BEM 2027 🏅`,
        days: diffDays,
        sub: `انطلاق شهادة BEM: 1 جوان 2027`,
        badge: `شهادة BEM 2027 🏅`,
      };
    }
    if (currentAcademicYear === '1as' || currentAcademicYear === '2as') {
      const yearLabel = currentAcademicYear === '1as' ? '1AS' : '2AS';
      let examTarget: Date;
      let examName: string;
      let subText: string;

      if (now < new Date(2026, 11, 4)) {
        // Trimester 1: Dec 2026
        examTarget = new Date(2026, 11, 3);
        examName = `امتحانات الفصل الأول (${yearLabel}) 📝`;
        subText = `انطلاق الاختبارات: 3 ديسمبر 2026`;
      } else if (now < new Date(2027, 2, 4)) {
        // Trimester 2: March 2027
        examTarget = new Date(2027, 2, 2);
        examName = `امتحانات الفصل الثاني (${yearLabel}) 📝`;
        subText = `انطلاق الاختبارات: 2 مارس 2027`;
      } else {
        // Trimester 3: May 2027
        examTarget = new Date(2027, 4, 15);
        examName = `امتحانات الفصل الثالث (${yearLabel}) 📝`;
        subText = `انطلاق الاختبارات: 15 ماي 2027`;
      }

      const diffTime = Math.max(0, examTarget.getTime() - now.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return {
        label: examName,
        days: diffDays,
        sub: subText,
        badge: currentAcademicYear === '1as' ? 'السنة الأولى ثانوي (1AS) 📘' : 'السنة الثانية ثانوي (2AS) 📐',
      };
    }
    // University
    const univTargetYear = currentMonth >= 7 ? currentYear + 1 : currentYear;
    const targetDate = new Date(univTargetYear, 0, 12);
    const diffTime = Math.max(0, targetDate.getTime() - now.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return {
      label: 'امتحانات السداسي الأول 🎓',
      days: diffDays,
      sub: `انطلاق الامتحانات: جانفي ${univTargetYear}`,
      badge: 'الطور الجامعي 🎓',
    };
  };

  const milestone = getMilestoneConfig();
  const diffDays = milestone.days;

  const streamInfo = getStreamInfoForYear(currentStream, currentAcademicYear);

  const handleDismiss = () => {
    setIsDismissed(true);
    sessionStorage.setItem('taleb_welcome_dismissed_today', 'true');
  };

  // Dynamic greeting adapted strictly to the student's selected academic level
  const getGreetingName = () => {
    const rawName = (account.name || '').trim();
    // Check if it's default placeholder or includes previous/other academic titles
    const isDefaultTitle =
      !rawName ||
      rawName.includes('طالب بكالوريا') ||
      rawName.includes('طالب الأولى') ||
      rawName.includes('طالب الثانية') ||
      rawName.includes('طالب التعليم المتوسط') ||
      rawName.includes('طالب جامعي') ||
      rawName.includes('2025') ||
      rawName.includes('2027') ||
      rawName === 'طالبنا العزيز';

    if (!isDefaultTitle) {
      return rawName;
    }

    if (currentAcademicYear === '1as') {
      return 'طالب الأولى ثانوي (1AS)';
    }
    if (currentAcademicYear === '2as') {
      return 'طالب الثانية ثانوي (2AS)';
    }
    if (currentAcademicYear === '3as_bac') {
      return 'طالب بكالوريا 2027';
    }
    if (currentAcademicYear === '4am_bem') {
      return 'طالب شهادة BEM';
    }
    return 'طالبنا العزيز';
  };

  const yearConfig = {
    '3as_bac': {
      yearBadge: 'بكالوريا 2027 🇩🇿',
      countdownLabel: 'العد التنازلي لباك 2027',
    },
    '2as': {
      yearBadge: "السنة الثانية ثانوي \u200E(2AS)\u200E 📐",
      countdownLabel: 'التحضير للاختبارات الفصلية',
    },
    '1as': {
      yearBadge: "السنة الأولى ثانوي \u200E(1AS)\u200E 📘",
      countdownLabel: 'متابعة الفروض والتقويم',
    },
    '4am_bem': {
      yearBadge: "شهادة التعليم المتوسط \u200E(BEM)\u200E 🏅",
      countdownLabel: 'العد التنازلي لشهادة \u200EBEM\u200E',
    },
  }[currentAcademicYear] || {
    yearBadge: 'العام الدراسي 2026/2027',
    countdownLabel: 'متابعة الأهداف الدراسية',
  };

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-teal-900 via-slate-900 to-indigo-950 border border-teal-500/30 text-white p-5 sm:p-6 shadow-xl animate-fade-in transition-all">
      {/* Background Subtle Accent Gradients */}
      <div className="absolute -top-16 -left-16 w-48 h-48 bg-teal-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>

      {/* Dismiss Button */}
      <button
        onClick={handleDismiss}
        className="absolute top-3.5 left-3.5 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
        title="إغلاق الترحيب"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        {/* Left Side: Student Greeting and Details */}
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-teal-500/20 text-teal-300 border border-teal-500/30 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-teal-400" />
              مرحباً بعودتك يا بطل 🌟
            </span>

            {account.studentId && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-white/10 text-emerald-300 border border-white/10">
                معرفك: {normalizeStudentId(account.studentId, currentAcademicYear)}
              </span>
            )}

            <span className="text-[11px] font-bold text-indigo-200/90">
              {streamInfo.shortName}
            </span>

            <span className="text-slate-500">•</span>

            <span className="text-[11px] font-bold text-amber-200/90">
              {yearConfig.yearBadge}
            </span>
          </div>

          <h2 className="text-lg sm:text-2xl font-black tracking-tight text-white">
            جاهز لجلسة تفوق جديدة، {getGreetingName()}؟ 🎯
          </h2>

          <p className="text-xs sm:text-sm text-teal-100/80 leading-relaxed italic">
            {motivationalQuotes[quoteIndex]}
          </p>
        </div>

        {/* Right Side: Quick Stats & Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          {/* Target Countdown Pill */}
          <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-center min-w-[140px] flex flex-col justify-center">
            <span className="text-[10px] text-teal-300 font-bold flex items-center justify-center gap-1">
              <Calendar className="w-3 h-3" />
              {milestone.label}
            </span>
            <div className="flex items-baseline justify-center gap-1 mt-0.5">
              <span className="text-xl sm:text-2xl font-mono font-black text-white">
                {diffDays}
              </span>
              <span className="text-xs text-slate-300 font-bold">يوم</span>
            </div>
            <span className="text-[9px] text-teal-200/90 font-medium">{milestone.sub}</span>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-col gap-2">
            <button
              onClick={onStartFocus}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition shadow-md shadow-teal-500/25 cursor-pointer whitespace-nowrap"
            >
              <Timer className="w-4 h-4" />
              <span>بدء جلسة تركيز (بومودورو)</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={onAskAI}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition border border-white/15 cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5 text-teal-300" />
                <span>المرشد الذكي</span>
              </button>

              {onGoToTrimesters ? (
                <button
                  onClick={onGoToTrimesters}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/25 hover:bg-teal-500/35 text-white text-xs font-bold transition border border-teal-400/30 cursor-pointer"
                >
                  <ListOrdered className="w-3.5 h-3.5 text-teal-300" />
                  <span>الفصول الثلاثة</span>
                </button>
              ) : (
                <button
                  onClick={onViewCurriculum}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition border border-white/15 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-indigo-300" />
                  <span>المنهاج الرسمي</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
