import React, { useMemo, useState } from 'react';
import {
  Bot,
  Layers,
  FileCheck,
  Calendar,
  Users,
  Timer,
  Calculator,
  History,
  ListOrdered,
  Heart,
  BellRing,
  Sparkles,
  BookOpen,
  Compass,
  CheckCircle2,
  SlidersHorizontal,
  Play,
  X,
  ArrowLeft,
  WifiOff,
  GraduationCap,
  PlayCircle,
} from 'lucide-react';
import { soundEngine } from '../utils/audio';
import { appLogo } from '../assets/images';
import type { ActiveTab } from './Navbar';
import type { AcademicYearType, StreamType, TechEngineeringBranch } from '../types';
import {
  ACADEMIC_YEARS_LIST,
  TECH_MATH_BRANCHES,
  getStreamInfoForYear,
} from '../data/streamsData';
import { CHEATSHEETS_DATA } from '../data/cheatsheets';
import { QCM_BANK } from '../data/qcmBank';
import { FLASHCARDS_DATA } from '../data/flashcardsData';

export const INTRO_EVERY_LAUNCH_KEY = 'taleb_intro_on_every_launch';

type GuideSection = 'overview' | 'map' | 'start' | 'tips';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAcademicYear?: AcademicYearType;
  currentStream?: StreamType;
  techBranch?: TechEngineeringBranch;
  onNavigateTab?: (tab: ActiveTab) => void;
  onOpenStreamModal?: () => void;
  onReplayIntro?: () => void;
  onOpenAccount?: () => void;
}

const GUIDE_SECTIONS: Array<{ id: GuideSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'نظرة سريعة', icon: Compass },
  { id: 'map', label: 'أقسام المنصّة', icon: Layers },
  { id: 'start', label: 'خطوات البدء', icon: CheckCircle2 },
  { id: 'tips', label: 'نصائح والمقدمة', icon: BookOpen },
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  onClose,
  currentAcademicYear = '3as_bac',
  currentStream = 'scientific',
  techBranch = 'methods',
  onNavigateTab,
  onOpenStreamModal,
  onReplayIntro,
  onOpenAccount,
}) => {
  const [activeSection, setActiveSection] = useState<GuideSection>('overview');
  const [introEveryLaunch, setIntroEveryLaunch] = useState<boolean>(() => {
    try {
      return localStorage.getItem(INTRO_EVERY_LAUNCH_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const yearInfo = useMemo(
    () => ACADEMIC_YEARS_LIST.find((y) => y.id === currentAcademicYear) || ACADEMIC_YEARS_LIST[0],
    [currentAcademicYear]
  );

  const streamInfo = useMemo(
    () => getStreamInfoForYear(currentStream, currentAcademicYear),
    [currentStream, currentAcademicYear]
  );

  const branchInfo = useMemo(
    () => TECH_MATH_BRANCHES[techBranch] || TECH_MATH_BRANCHES['methods'],
    [techBranch]
  );

  const showTechBranch =
    currentStream === 'tech_math' &&
    currentAcademicYear !== '1as' &&
    currentAcademicYear !== '4am_bem';

  const stats = useMemo(
    () => ({
      cheatsheets: CHEATSHEETS_DATA.length,
      qcm: QCM_BANK.length,
      flashcards: FLASHCARDS_DATA.length,
    }),
    []
  );

  if (!isOpen) return null;

  const finishAndClose = () => {
    try {
      localStorage.setItem('taleb_onboarding_completed', 'true');
    } catch {}
    soundEngine.playZenChime();
    onClose();
  };

  const handleJumpToTab = (tab: ActiveTab) => {
    finishAndClose();
    onNavigateTab?.(tab);
  };

  const handleOpenStream = () => {
    finishAndClose();
    onOpenStreamModal?.();
  };

  const handleReplayIntro = () => {
    try {
      localStorage.setItem('taleb_onboarding_completed', 'true');
    } catch {}
    onClose();
    onReplayIntro?.();
  };

  const handleToggleIntroPreference = () => {
    const next = !introEveryLaunch;
    setIntroEveryLaunch(next);
    try {
      localStorage.setItem(INTRO_EVERY_LAUNCH_KEY, String(next));
    } catch {}
  };

  const toolGroups: Array<{
    title: string;
    items: Array<{
      tab: ActiveTab;
      label: string;
      desc: string;
      icon: React.ComponentType<{ className?: string }>;
    }>;
  }> = [
    {
      title: 'الدراسة الأساسية',
      items: [
        {
          tab: 'ai_assistant',
          label: 'المرشد الذكي',
          desc: 'حل التمارين خطوة بخطوة مع الشرح الصوتي بالمنهجية الرسمية.',
          icon: Bot,
        },
        {
          tab: 'files',
          label: 'الملخصات والأسئلة',
          desc: `${stats.cheatsheets} ملخصاً منظماً حسب الوحدات، مع ${stats.qcm} سؤالاً و${stats.flashcards} بطاقة حفظ.`,
          icon: FileCheck,
        },
        {
          tab: 'curriculum',
          label: 'المنهاج الرسمي',
          desc: 'المحاور والوحدات والدروس المقررة مع معاملات المواد وتتبع التقدم.',
          icon: Layers,
        },
        {
          tab: 'trimesters',
          label: 'الفصول الثلاثة',
          desc: 'توزيع الدروس حسب الفصول لتنظيم وتيرة الحفظ والمراجعة.',
          icon: ListOrdered,
        },
        {
          tab: 'teachers',
          label: 'دليل الأساتذة ويوتيوب',
          desc: 'بحث مباشر عن دروس الأساتذة وحفظ روابطك الخاصة مع ملاحظاتك.',
          icon: PlayCircle,
        },
      ],
    },
    {
      title: 'التنظيم والتركيز',
      items: [
        {
          tab: 'planner',
          label: 'الجدول الأسبوعي',
          desc: 'تنظيم حصص المراجعة اليومية وربطها بالتنبيهات الذكية.',
          icon: Calendar,
        },
        {
          tab: 'revisions',
          label: 'الأرشيف والمراجعة',
          desc: 'تذكير بالتكرار المتباعد كي لا تنسى ما درسته بعد أسابيع.',
          icon: History,
        },
        {
          tab: 'pomodoro',
          label: 'منبه التركيز',
          desc: 'جلسات بومودورو هادئة مع متابعة ساعات التركيز اليومية.',
          icon: Timer,
        },
        {
          tab: 'grades',
          label: 'حاسبة المعدل',
          desc: 'حساب المعدل الفصلي أو معدل الشهادة وفق معاملاتك الرسمية.',
          icon: Calculator,
        },
      ],
    },
    {
      title: 'المجتمع والراحة والتطبيق',
      items: [
        {
          tab: 'students_chat',
          label: 'الزملاء والأفواج',
          desc: 'مراجعة جماعية مع زملائك باستخدام معرّف الطالب الفريد.',
          icon: Users,
        },
        {
          tab: 'motivation',
          label: 'واحة السكينة',
          desc: 'رسائل تحفيزية وتهدئة القلق قبل الفروض والامتحانات الرسمية.',
          icon: Heart,
        },
        {
          tab: 'notifications',
          label: 'الإشعارات والأخبار',
          desc: 'تنبيهات الجدول الدراسي وأخبار رسمية موثقة بالمصادر المباشرة.',
          icon: BellRing,
        },
        {
          tab: 'dedication',
          label: 'المطور والإهداء',
          desc: 'رسالة المطور والدعاء وإمكانية إعادة عرض المقدمة السينمائية.',
          icon: Sparkles,
        },
      ],
    },
  ];

  const examContextLabel =
    currentAcademicYear === '4am_bem'
      ? 'شهادة التعليم المتوسط'
      : currentAcademicYear === '3as_bac'
      ? 'شهادة البكالوريا'
      : currentAcademicYear === '2as'
      ? 'السنة الثانية ثانوي'
      : 'السنة الأولى ثانوي';

  return (
    <div
      className="fixed inset-0 z-[999999] flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md animate-fade-in overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) finishAndClose();
      }}
    >
      <div className="relative w-full max-w-3xl rounded-2xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden my-auto">
        {/* Header */}
        <div className="shrink-0 px-5 sm:px-6 pt-5 pb-4 border-b border-slate-200 dark:border-stone-800 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden border border-slate-200 dark:border-stone-700 shrink-0 bg-teal-900 flex items-center justify-center">
                <img
                  src={appLogo || '/logo.jpg'}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/logo.jpg';
                  }}
                  alt="شعار طالب متفوق"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0 text-right">
                <h2
                  id="app-guide-title"
                  className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-tight text-balance"
                >
                  دليل استخدام منصّة طالب متفوّق
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-stone-400 mt-1">
                  <span>{yearInfo.shortName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{streamInfo.shortName}</span>
                  {showTechBranch && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{branchInfo.shortName}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>الجزائر</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={finishAndClose}
              className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 hover:text-slate-900 dark:text-stone-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-stone-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="إغلاق الدليل"
              title="إغلاق الدليل"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Interactive Section Switcher */}
          <div
            role="tablist"
            aria-label="أقسام دليل التطبيق"
            className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-stone-800/90 overflow-x-auto"
          >
            {GUIDE_SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveSection(sec.id)}
                  className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-white dark:bg-stone-900 text-teal-700 dark:text-teal-300 shadow-sm'
                      : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 text-right">
          {activeSection === 'overview' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-bold text-teal-700 dark:text-teal-300">
                  مسارك الحالي · {examContextLabel}
                </p>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug text-balance">
                  كل ما تحتاجه للدراسة المنظمة والمراجعة السريعة في مكان واحد
                </h3>
                <p className="text-sm text-slate-600 dark:text-stone-300 leading-relaxed max-w-2xl">
                  تدعم المنصّة سنوات التعليم المتوسط والثانوي (<bdi>4AM · 1AS · 2AS · 3AS</bdi>) وجميع الشعب بما فيها تخصصات تقني رياضي الأربعة، وتكيّف المحتوى تلقائياً بمجرد تغيير سنتك أو شعبتك.
                </p>
              </div>

              {/* Clean unboxed typographic stats strip */}
              <div className="grid grid-cols-3 gap-4 py-4 border-y border-slate-200 dark:border-stone-800">
                <div className="text-center space-y-0.5">
                  <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                    {stats.cheatsheets}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-stone-400 font-medium">
                    ملخصاً حسب الوحدات
                  </div>
                </div>
                <div className="text-center space-y-0.5 border-x border-slate-200 dark:border-stone-800 px-2">
                  <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                    {stats.qcm}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-stone-400 font-medium">
                    سؤالاً تدريبياً
                  </div>
                </div>
                <div className="text-center space-y-0.5">
                  <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                    {stats.flashcards}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-stone-400 font-medium">
                    بطاقة حفظ سريعة
                  </div>
                </div>
              </div>

              {/* Four core pillars separated by hairline spacing */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => handleJumpToTab('ai_assistant')}
                  className="text-right p-4 rounded-xl bg-slate-50 dark:bg-stone-800/60 hover:bg-slate-100 dark:hover:bg-stone-800 border border-slate-200/80 dark:border-stone-700/80 transition-colors cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-sm">
                    <Bot className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>المرشد الذكي بالصوت والشرح</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-stone-300 leading-relaxed">
                    اطرح سؤالك أو اكتب التمرين لتحصل على حل مفصّل بالمنهجية الرسمية وسلم التنقيط.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleJumpToTab('files')}
                  className="text-right p-4 rounded-xl bg-slate-50 dark:bg-stone-800/60 hover:bg-slate-100 dark:hover:bg-stone-800 border border-slate-200/80 dark:border-stone-700/80 transition-colors cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-sm">
                    <FileCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>ملخصات وبطاقات دون إنترنت</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-stone-300 leading-relaxed">
                    تصفّح الملخصات المصنّفة بالمحاور والوحدات الرسمية مع جداول مقارنة وأمثلة محلولة وفخاخ شائعة.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleJumpToTab('curriculum')}
                  className="text-right p-4 rounded-xl bg-slate-50 dark:bg-stone-800/60 hover:bg-slate-100 dark:hover:bg-stone-800 border border-slate-200/80 dark:border-stone-700/80 transition-colors cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-sm">
                    <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>منهاج رسمي ومتابعة التقدّم</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-stone-300 leading-relaxed">
                    علّم الدروس التي أنجزتها وتابع توزيع الفصول الثلاثة ومعاملات كل مادة حسب شعبتك.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleJumpToTab('planner')}
                  className="text-right p-4 rounded-xl bg-slate-50 dark:bg-stone-800/60 hover:bg-slate-100 dark:hover:bg-stone-800 border border-slate-200/80 dark:border-stone-700/80 transition-colors cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-sm">
                    <Timer className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>تخطيط، تركيز، وحاسبة معدل</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-stone-300 leading-relaxed">
                    رتّب أسبوعك بمنبه بومودورو والمراجعة المتباعدة، واحسب معدلك بسهولة في أي وقت.
                  </p>
                </button>
              </div>
            </div>
          )}

          {activeSection === 'map' && (
            <div className="space-y-6">
              <p className="text-sm text-slate-600 dark:text-stone-300 leading-relaxed">
                اضغط على أي قسم للانتقال إليه مباشرةً من الدليل:
              </p>

              {toolGroups.map((group, gIdx) => (
                <div
                  key={group.title}
                  className={gIdx > 0 ? 'pt-5 border-t border-slate-200 dark:border-stone-800 space-y-3' : 'space-y-3'}
                >
                  <h3 className="text-xs font-extrabold text-slate-500 dark:text-stone-400">
                    {group.title}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.tab}
                          type="button"
                          onClick={() => handleJumpToTab(item.tab)}
                          className="group min-h-[56px] p-3 rounded-xl border border-slate-200 dark:border-stone-800 hover:border-teal-400 dark:hover:border-teal-600 hover:bg-slate-50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer text-right flex items-start gap-3"
                        >
                          <Icon className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-1" />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-slate-900 dark:text-white">
                                {item.label}
                              </span>
                              <ArrowLeft className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400 shrink-0 transition-transform group-hover:-translate-x-0.5" />
                            </div>
                            <p className="text-xs text-slate-500 dark:text-stone-400 leading-relaxed">
                              {item.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeSection === 'start' && (
            <div className="space-y-5">
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  3 خطوات عملية لتبدأ بقوة اليوم
                </h3>
                <p className="text-sm text-slate-600 dark:text-stone-300 leading-relaxed">
                  اتبع هذا الترتيب البسيط للحصول على أقصى فائدة من المنصّة خلال 5 دقائق فقط.
                </p>
              </div>

              <ol className="divide-y divide-slate-200 dark:divide-stone-800 border-y border-slate-200 dark:border-stone-800">
                <li className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 text-right">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                      <span className="tabular-nums text-teal-600 dark:text-teal-400">01.</span>
                      <span>اضبط سنتك الدراسية وشعبتك</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-stone-300 leading-relaxed">
                      الاختيار الحالي: {yearInfo.shortName} · {streamInfo.name}
                      {showTechBranch ? ` · ${branchInfo.name}` : ''}. يمكنك تغييره في أي وقت من الشريط العلوي.
                    </p>
                  </div>
                  {onOpenStreamModal && (
                    <button
                      type="button"
                      onClick={handleOpenStream}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800 text-xs font-bold text-slate-800 dark:text-stone-100 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>اختيار المستوى</span>
                    </button>
                  )}
                </li>

                <li className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 text-right">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                      <span className="tabular-nums text-teal-600 dark:text-teal-400">02.</span>
                      <span>افتح أول وحدة وملخصها المنظم</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-stone-300 leading-relaxed">
                      اختر المادة ثم الوحدة الرسمية لقراءة الملخص المنسق وحل أسئلة الاختبار السريع.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleJumpToTab('files')}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800 text-xs font-bold text-slate-800 dark:text-stone-100 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    <FileCheck className="w-3.5 h-3.5" />
                    <span>تصفح الملخصات</span>
                  </button>
                </li>

                <li className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 text-right">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                      <span className="tabular-nums text-teal-600 dark:text-teal-400">03.</span>
                      <span>نظّم جدولك أو أنشئ حسابك لمزامنة تقدّمك</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-stone-300 leading-relaxed">
                      أضف حصصك في الجدول الأسبوعي، أو افتح بطاقة الطالب للحصول على معرّف <bdi>ID</bdi> والانضمام لأفواج المراجعة.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleJumpToTab('planner')}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800 text-xs font-bold text-slate-800 dark:text-stone-100 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>الجدول</span>
                    </button>
                    {onOpenAccount && (
                      <button
                        type="button"
                        onClick={() => {
                          finishAndClose();
                          onOpenAccount();
                        }}
                        className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800 text-xs font-bold text-slate-800 dark:text-stone-100 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        <GraduationCap className="w-3.5 h-3.5" />
                        <span>حسابي</span>
                      </button>
                    )}
                  </div>
                </li>
              </ol>
            </div>
          )}

          {activeSection === 'tips' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  نصائح مهمة للاستفادة القصوى
                </h3>
                <div className="space-y-3 text-sm text-slate-600 dark:text-stone-300 leading-relaxed">
                  <div className="flex items-start gap-2.5">
                    <WifiOff className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-1" />
                    <p>
                      <strong className="text-slate-900 dark:text-white">المراجعة دون إنترنت:</strong>{' '}
                      الملخصات المنظمة، بطاقات الحفظ، وبنك الأسئلة التدريبية تعمل محلياً حتى عند انقطاع الشبكة.
                    </p>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-1" />
                    <p>
                      <strong className="text-slate-900 dark:text-white">إعادة فتح هذا الدليل لاحقاً:</strong>{' '}
                      يمكنك فتح الدليل في أي وقت من قائمة «أقسام أخرى» على الحاسوب، أو «المزيد» على الهاتف، أو من أسفل الصفحة.
                    </p>
                  </div>
                </div>
              </div>

              {/* Intro playback control */}
              <div className="pt-5 border-t border-slate-200 dark:border-stone-800 space-y-4">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  إعدادات المقدمة السينمائية
                </h3>

                <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-stone-800/60 border border-slate-200 dark:border-stone-700 cursor-pointer">
                  <div className="space-y-0.5 text-right">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      عرض المقدمة عند كل فتح جديد
                    </div>
                    <p className="text-xs text-slate-500 dark:text-stone-400">
                      عند إيقاف هذا الخيار، تظهر المقدمة تلقائياً في الزيارة الأولى فقط للدخول الأسرع.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={introEveryLaunch}
                    onClick={handleToggleIntroPreference}
                    className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                      introEveryLaunch ? 'bg-teal-600' : 'bg-slate-300 dark:bg-stone-600'
                    }`}
                  >
                    <span
                      className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        introEveryLaunch ? 'right-6' : 'right-1'
                      }`}
                    />
                  </button>
                </label>

                {onReplayIntro && (
                  <button
                    type="button"
                    onClick={handleReplayIntro}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800 text-xs font-bold text-slate-800 dark:text-stone-100 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>إعادة عرض المقدمة السينمائية الآن</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-5 sm:px-6 py-4 border-t border-slate-200 dark:border-stone-800 bg-slate-50/80 dark:bg-stone-900/95 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-stone-400 text-center sm:text-right">
            يمكنك إعادة فتح الدليل لاحقاً من القائمة في أي وقت.
          </p>
          <button
            type="button"
            onClick={finishAndClose}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>ابدأ الدراسة الآن</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
