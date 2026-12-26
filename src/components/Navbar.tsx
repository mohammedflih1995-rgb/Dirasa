import React, { useState, useMemo } from 'react';
import {
  Bot,
  Calendar,
  Timer,
  Calculator,
  Heart,
  Moon,
  Sun,
  GraduationCap,
  Users,
  BellRing,
  FileCheck,
  Layers,
  History,
  Trophy,
  ListOrdered,
  Star,
  SlidersHorizontal,
  ChevronDown,
  Sparkles,
  BookOpen,
  PlayCircle,
} from 'lucide-react';
import { StreamType, AcademicYearType, CompanionNotification, TechEngineeringBranch } from '../types';
import {
  ACADEMIC_YEARS_LIST,
  TECH_MATH_BRANCHES,
  getStreamInfoForYear,
} from '../data/streamsData';
import { appLogo } from '../assets/images';
import { PWAInstallButton } from './PWAInstallButton';

export type ActiveTab =
  | 'ai_assistant'
  | 'notifications'
  | 'students_chat'
  | 'trimesters'
  | 'workspace'
  | 'revisions'
  | 'achievements'
  | 'curriculum'
  | 'files'
  | 'planner'
  | 'pomodoro'
  | 'grades'
  | 'motivation'
  | 'reviews'
  | 'teachers'
  | 'dedication';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenAccount: () => void;
  onOpenStreamModal: () => void;
  onOpenGuide?: () => void;
  onOpenNotifSettings?: () => void;
  onOpenBreathing?: () => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  currentStream: StreamType;
  currentAcademicYear: AcademicYearType;
  techBranch?: TechEngineeringBranch;
  notifications: CompanionNotification[];
}

export const Navbar: React.FC<NavbarProps> = React.memo(({
  activeTab,
  setActiveTab,
  onOpenAccount,
  onOpenStreamModal,
  onOpenGuide,
  onOpenNotifSettings,
  onOpenBreathing,
  darkMode,
  setDarkMode,
  currentStream,
  currentAcademicYear,
  techBranch = 'methods',
  notifications,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const currentStreamInfo = useMemo(
    () => getStreamInfoForYear(currentStream, currentAcademicYear),
    [currentStream, currentAcademicYear]
  );

  const currentYearInfo = useMemo(
    () => ACADEMIC_YEARS_LIST.find((y) => y.id === currentAcademicYear) || ACADEMIC_YEARS_LIST[0],
    [currentAcademicYear]
  );

  const currentBranchInfo = useMemo(
    () => TECH_MATH_BRANCHES[techBranch] || TECH_MATH_BRANCHES['methods'],
    [techBranch]
  );

  const unreadCount = useMemo(() => notifications.filter((n) => !n.isRead).length, [notifications]);

  const renderCompactYearLabel = () => {
    switch (currentAcademicYear) {
      case '3as_bac':
        return (
          <>
            <span className="hidden xl:inline">بكالوريا </span>
            <bdi>BAC</bdi>
          </>
        );
      case '2as':
        return (
          <>
            <span className="hidden xl:inline">2 ثانوي </span>
            <bdi>2AS</bdi>
          </>
        );
      case '1as':
        return (
          <>
            <span className="hidden xl:inline">1 ثانوي </span>
            <bdi>1AS</bdi>
          </>
        );
      case '4am_bem':
        return (
          <>
            <span className="hidden xl:inline">4 متوسط </span>
            <bdi>BEM</bdi>
          </>
        );
      default:
        return currentYearInfo.shortName;
    }
  };

  // 5 Clear Spaces matching MobileBottomNav and App.tsx sub-navigation
  const spaceTabs: Array<{
    id: string;
    label: string;
    defaultTab: ActiveTab;
    matchTabs: ActiveTab[];
    icon: any;
  }> = [
    {
      id: 'home',
      label: 'الرئيسية',
      defaultTab: 'ai_assistant',
      matchTabs: ['ai_assistant'],
      icon: Bot,
    },
    {
      id: 'study',
      label: 'الدراسة',
      defaultTab: 'files',
      matchTabs: ['files', 'teachers'],
      icon: BookOpen,
    },
    {
      id: 'path',
      label: 'مساري',
      defaultTab: 'curriculum',
      matchTabs: ['curriculum', 'trimesters', 'revisions'],
      icon: Layers,
    },
    {
      id: 'tools',
      label: 'أدواتي',
      defaultTab: 'planner',
      matchTabs: ['planner', 'pomodoro', 'grades', 'achievements', 'motivation'],
      icon: Calendar,
    },
    {
      id: 'peers',
      label: 'الزملاء',
      defaultTab: 'students_chat',
      matchTabs: ['students_chat'],
      icon: Users,
    },
  ];

  const utilityTabs: Array<{ id: ActiveTab; label: string; icon: any; badge?: string; isWorkspace?: boolean }> = [
    {
      id: 'notifications',
      label: 'الإشعارات',
      icon: BellRing,
      badge: unreadCount > 0 ? `${unreadCount}` : undefined,
    },
    { id: 'workspace', label: 'خدمات Google', icon: GraduationCap, isWorkspace: true },
    { id: 'reviews', label: 'تقييم التطبيق', icon: Star },
    { id: 'dedication', label: 'المطور والإهداء والدعاء', icon: Sparkles },
  ];

  return (
    <header
      className="sticky top-0 z-30 w-full backdrop-blur-xl bg-white/95 dark:bg-stone-900/95 border-b border-slate-200/80 dark:border-stone-800 transition-colors pt-[env(safe-area-inset-top,0px)]"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        {/* Top Row: Brand, Master Year/Stream Control, Notifications, Account & Menu */}
        <div className="flex items-center justify-between h-14 sm:h-16 gap-3">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('ai_assistant')}
            className="flex items-center gap-2.5 cursor-pointer group select-none shrink-0 text-right"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl overflow-hidden border border-teal-500/30 shrink-0 bg-teal-900 flex items-center justify-center">
              <img
                src={appLogo || '/logo.jpg'}
                onError={(e) => {
                  e.currentTarget.src = '/logo.jpg';
                }}
                alt="شعار طالب متفوق"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="font-extrabold text-base sm:text-lg text-slate-800 dark:text-white tracking-tight whitespace-nowrap">
              طالب متفوّق
            </span>
          </button>

          {/* Master Level, Stream & Branch Selector (Desktop lg+) */}
          <button
            type="button"
            onClick={onOpenStreamModal}
            className="hidden lg:flex group items-center gap-2.5 px-3.5 py-1.5 rounded-xl border border-teal-300/80 dark:border-teal-700/80 bg-teal-50/60 dark:bg-teal-950/40 hover:border-teal-500 dark:hover:border-teal-400 transition-colors cursor-pointer shrink-0"
            title="اختيار السنة الدراسية والشعبة والتخصص"
          >
            <GraduationCap className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0" />
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-stone-100 whitespace-nowrap">
              <span className="text-indigo-700 dark:text-indigo-300">
                {renderCompactYearLabel()}
              </span>
              <span className="text-slate-300 dark:text-stone-600" aria-hidden="true">·</span>
              <span className={currentStreamInfo.color}>
                {currentStreamInfo.shortName}
              </span>
              {currentStream === 'tech_math' && currentAcademicYear !== '1as' && currentAcademicYear !== '4am_bem' && (
                <>
                  <span className="text-slate-300 dark:text-stone-600" aria-hidden="true">·</span>
                  <span className="text-amber-700 dark:text-amber-300">
                    {currentBranchInfo.shortName}
                  </span>
                </>
              )}
            </div>
            <SlidersHorizontal className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
          </button>

          {/* Compact Right Controls: Notifications Bell, Dark Mode, Account & Utilities Menu */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              aria-label="الإشعارات"
              title="الإشعارات"
              className={`relative flex items-center justify-center h-9 w-9 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                activeTab === 'notifications'
                  ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300'
                  : 'border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-100 dark:hover:bg-stone-700'
              }`}
            >
              <BellRing className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -left-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="flex items-center justify-center h-9 w-9 rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-100 dark:hover:bg-stone-700 transition-colors cursor-pointer shrink-0"
              title={darkMode ? 'الوضع المضيء' : 'الوضع الليلي'}
              aria-label={darkMode ? 'الوضع المضيء' : 'الوضع الليلي'}
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setIsMenuOpen((v) => !v)}
                className="flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="حسابي وإعدادات التطبيق"
                aria-expanded={isMenuOpen}
              >
                <span>حسابي</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setIsMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute left-0 mt-2 w-60 p-2 rounded-2xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-xl z-40 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        onOpenAccount();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/50 hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors cursor-pointer text-right"
                    >
                      <Users className="w-4 h-4 shrink-0" />
                      <span>ملفي وبطاقة الطالب (<bdi>ID</bdi>)</span>
                    </button>

                    <PWAInstallButton onDone={() => setIsMenuOpen(false)} />

                    <div className="pt-1.5 mt-1 border-t border-slate-100 dark:border-stone-800 space-y-0.5">
                      {utilityTabs.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setIsMenuOpen(false);
                              setActiveTab(tab.id);
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer text-right ${
                              isActive
                                ? 'bg-slate-100 dark:bg-stone-800 text-teal-700 dark:text-teal-300'
                                : 'text-slate-700 dark:text-stone-300 hover:bg-slate-100 dark:hover:bg-stone-800'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <Icon className="w-4 h-4 shrink-0 opacity-80" />
                              <span>{tab.isWorkspace ? <>خدمات <bdi>Google</bdi></> : tab.label}</span>
                            </span>
                            {tab.badge && (
                              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-rose-500 text-white tabular-nums">
                                {tab.badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-1.5 mt-1 border-t border-slate-100 dark:border-stone-800 space-y-0.5">
                      {onOpenNotifSettings && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsMenuOpen(false);
                            onOpenNotifSettings();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-stone-300 hover:bg-slate-100 dark:hover:bg-stone-800 transition-colors cursor-pointer text-right"
                        >
                          <BellRing className="w-4 h-4 shrink-0 opacity-80" />
                          <span>إعدادات التنبيهات</span>
                        </button>
                      )}
                      {onOpenBreathing && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsMenuOpen(false);
                            onOpenBreathing();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-stone-300 hover:bg-slate-100 dark:hover:bg-stone-800 transition-colors cursor-pointer text-right"
                        >
                          <Heart className="w-4 h-4 shrink-0 opacity-80" />
                          <span>تمرين تنفس 4-7-8</span>
                        </button>
                      )}
                      {onOpenGuide && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsMenuOpen(false);
                            onOpenGuide();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-stone-300 hover:bg-slate-100 dark:hover:bg-stone-800 transition-colors cursor-pointer text-right"
                        >
                          <BookOpen className="w-4 h-4 shrink-0 opacity-80" />
                          <span>دليل الاستخدام</span>
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mobile/Tablet (< lg): Full-Width Level & Stream Selector */}
        <div className="lg:hidden py-1.5 border-t border-slate-100 dark:border-stone-800/70">
          <button
            type="button"
            onClick={onOpenStreamModal}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-teal-300/80 dark:border-teal-700/80 bg-teal-50/50 dark:bg-teal-950/40 hover:border-teal-500 transition-colors cursor-pointer"
            title="اختيار السنة الدراسية والشعبة والتخصص"
          >
            <div className="flex items-center gap-2 min-w-0 flex-1 text-right">
              <GraduationCap className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0" />
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-bold text-slate-800 dark:text-stone-100 leading-snug">
                <span className="text-indigo-700 dark:text-indigo-300">
                  {currentYearInfo.shortName}
                </span>
                <span className="text-slate-300 dark:text-stone-600" aria-hidden="true">·</span>
                <span className={currentStreamInfo.color}>
                  {currentStreamInfo.name}
                </span>
                {currentStream === 'tech_math' && currentAcademicYear !== '1as' && currentAcademicYear !== '4am_bem' && (
                  <>
                    <span className="text-slate-300 dark:text-stone-600" aria-hidden="true">·</span>
                    <span className="text-amber-700 dark:text-amber-300">
                      {currentBranchInfo.name}
                    </span>
                  </>
                )}
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-[11px] font-bold text-teal-700 dark:text-teal-300 shrink-0">
              <SlidersHorizontal className="w-3 h-3" />
              <span>تغيير</span>
            </span>
          </button>
        </div>

        {/* Clean Single Nav Row (md+ desktop/tablet): 5 Unmistakable Spaces */}
        <nav aria-label="الأقسام الرئيسية" className="hidden md:flex items-center gap-1 sm:gap-2 py-2 border-t border-slate-100 dark:border-stone-800/60">
          {spaceTabs.map((space) => {
            const Icon = space.icon;
            const isActive = space.matchTabs.includes(activeTab);
            return (
              <button
                key={space.id}
                type="button"
                onClick={() => {
                  setActiveTab(space.defaultTab);
                  setIsMenuOpen(false);
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60'
                    : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-100 hover:bg-slate-100/80 dark:hover:bg-stone-800/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{space.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
});
