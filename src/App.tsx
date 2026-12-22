import React, { useState, useEffect, useRef, useMemo, useCallback, Suspense, lazy } from 'react';
import { Navbar, ActiveTab } from './components/Navbar';
import { RealtimeNotificationToast } from './components/RealtimeNotificationToast';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ErrorBoundary } from './components/ErrorBoundary';

import { AIAssistant } from './components/AIAssistant';
import { TodayHomeHub } from './components/TodayHomeHub';
import { getSpaceForTab } from './utils/navigationSpaces';
import { WelcomeDedicationModal } from './components/DedicationView';
import { StreamSelectionModal } from './components/StreamSelectionModal';
import type { NotebookSubTab } from './components/StudyNotebook';

// Retry wrapper for lazy-loaded chunks to recover cleanly from transient network or dev-server reloads
function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  retries = 2,
  delayMs = 350
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await factory();
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
        }
      }
    }
    throw lastError;
  });
}

// Lazy-load secondary tabs and modals to speed up initial load on mobile devices
const NotificationsHub = lazyWithRetry(() => import('./components/NotificationsHub').then((m) => ({ default: m.NotificationsHub })));
const RealStudentChat = lazyWithRetry(() => import('./components/RealStudentChat').then((m) => ({ default: m.RealStudentChat })));
const CurriculumBrowser = lazyWithRetry(() => import('./components/CurriculumBrowser').then((m) => ({ default: m.CurriculumBrowser })));
const StudyPlanner = lazyWithRetry(() => import('./components/StudyPlanner').then((m) => ({ default: m.StudyPlanner })));
const FocusPomodoro = lazyWithRetry(() => import('./components/FocusPomodoro').then((m) => ({ default: m.FocusPomodoro })));
const GradeCalculator = lazyWithRetry(() => import('./components/GradeCalculator').then((m) => ({ default: m.GradeCalculator })));
const MotivationalCorner = lazyWithRetry(() => import('./components/MotivationalCorner').then((m) => ({ default: m.MotivationalCorner })));
const StudyNotebook = lazyWithRetry(() => import('./components/StudyNotebook').then((m) => ({ default: m.StudyNotebook })));
const RevisionArchive = lazyWithRetry(() => import('./components/RevisionArchive').then((m) => ({ default: m.RevisionArchive })));
const AchievementsTracker = lazyWithRetry(() => import('./components/AchievementsTracker').then((m) => ({ default: m.AchievementsTracker })));
const TrimesterStudyPlan = lazyWithRetry(() => import('./components/TrimesterStudyPlan').then((m) => ({ default: m.TrimesterStudyPlan })));
const GoogleWorkspaceHub = lazyWithRetry(() => import('./components/GoogleWorkspaceHub').then((m) => ({ default: m.GoogleWorkspaceHub })));
const AppReviewsHub = lazyWithRetry(() => import('./components/AppReviewsHub').then((m) => ({ default: m.AppReviewsHub })));
const StudentAccountModal = lazyWithRetry(() => import('./components/StudentAccountModal').then((m) => ({ default: m.StudentAccountModal })));
const BreathingModal = lazyWithRetry(() => import('./components/BreathingModal').then((m) => ({ default: m.BreathingModal })));
const OnboardingModal = lazyWithRetry(() => import('./components/OnboardingModal').then((m) => ({ default: m.OnboardingModal })));
const NotificationSettingsModal = lazyWithRetry(() => import('./components/NotificationSettingsModal').then((m) => ({ default: m.NotificationSettingsModal })));
const DedicationCard = lazyWithRetry(() => import('./components/DedicationView').then((m) => ({ default: m.DedicationCard })));
const TeachersHub = lazyWithRetry(() => import('./components/TeachersHub').then((m) => ({ default: m.TeachersHub })));

// Loading spinner fallback with clean Arabic copy and zero layout shift
const TabLoadingFallback: React.FC<{ label?: string }> = ({ label = 'جارٍ تحميل وتجهيز الشاشة الأكاديمية...' }) => (
  <div className="w-full min-h-[420px] flex flex-col items-center justify-center gap-3.5 p-8 rounded-3xl bg-white/60 dark:bg-stone-900/60 border border-slate-200/70 dark:border-stone-800 backdrop-blur-md shadow-sm animate-pulse my-4">
    <div className="w-14 h-14 rounded-2xl bg-teal-500/10 dark:bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-600 dark:text-teal-400">
      <Loader2 className="w-7 h-7 animate-spin" />
    </div>
    <div className="text-center space-y-1">
      <p className="text-sm font-black text-slate-800 dark:text-stone-200">{label}</p>
      <p className="text-xs text-slate-500 dark:text-stone-400">طالب متفوّق • رفيقك الأكاديمي نحو بكالوريا 2027 🇩🇿</p>
    </div>
  </div>
);
import { ScheduleSlot, StreamType, AcademicYearType, CompanionNotification, UserAccount, TechEngineeringBranch } from './types';
import { soundEngine } from './utils/audio';
import { browserNotification } from './utils/browserNotification';
import { screenWakeLock } from './utils/wakeLock';
import { spacedRepetitionService } from './utils/spacedRepetitionService';
import {
  sanitizeStoredNotifications,
  sortNotificationsCleanly,
  inferNotificationCreatedAt,
  isLegacyOrFakeNotification,
  getNotificationPriorityScore,
} from './utils/notificationUtils';
import { normalizeStudentId, generateRandomSuffix } from './utils/studentIdHelper';
import { syncStudentProfile, subscribeToFriendRequests, subscribeToIncomingDirectMessages, subscribeToScheduleSlots, saveScheduleSlotsToDb } from './services/firestoreService';
import { ensureAuth } from './firebase';
import { appLogo } from './assets/images';
import {
  Sparkles,
  Bot,
  Calendar,
  Timer,
  Calculator,
  BookOpen,
  Heart,
  Wind,
  CheckCircle2,
  GraduationCap,
  Users,
  BellRing,
  Smartphone,
  X,
  User,
  Volume2,
  Layers,
  HelpCircle,
  Settings,
  Loader2,
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('ai_assistant');
  const [notebookSubTab, setNotebookSubTab] = useState<NotebookSubTab>('cheatsheets');
  const [notebookSubTabTrigger, setNotebookSubTabTrigger] = useState<number>(0);
  const [isBreathingOpen, setIsBreathingOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isStreamModalOpen, setIsStreamModalOpen] = useState(false);
  const [isNotifSettingsOpen, setIsNotifSettingsOpen] = useState(false);
  const [isWakeLockActive, setIsWakeLockActive] = useState(() => screenWakeLock.isActive());
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    void ensureAuth();
  }, []);
  const [isDedicationWelcomeOpen, setIsDedicationWelcomeOpen] = useState<boolean>(() => {
    try {
      const seenThisSession = sessionStorage.getItem('taleb_opening_dedication_seen') === 'true';
      if (seenThisSession) return false;
      const seenEver = localStorage.getItem('taleb_dedication_seen_ever') === 'true';
      const showEveryLaunch = localStorage.getItem('taleb_intro_on_every_launch') === 'true';
      return !seenEver || showEveryLaunch;
    } catch {
      return true;
    }
  });

  const handleCloseDedicationWelcome = useCallback(() => {
    setIsDedicationWelcomeOpen(false);
    setActiveTab('ai_assistant');
    try {
      sessionStorage.setItem('taleb_opening_dedication_seen', 'true');
      localStorage.setItem('taleb_dedication_seen_ever', 'true');
    } catch {}
  }, []);

  // Student's chosen stream and academic year / grade level
  const [currentAcademicYear, setCurrentAcademicYear] = useState<AcademicYearType>(() => {
    const saved = localStorage.getItem('taleb_academic_year');
    return (saved as AcademicYearType) || '3as_bac';
  });

  const [currentStream, setCurrentStream] = useState<StreamType>(() => {
    const saved = localStorage.getItem('taleb_stream');
    return (saved as StreamType) || 'scientific';
  });

  const handleSetStream = useCallback((stream: StreamType) => {
    // In 1AS (الأولى ثانوي), only two official streams exist: scientific or literature
    let targetStream = stream;
    if (currentAcademicYear === '1as' && targetStream !== 'scientific' && targetStream !== 'literature') {
      targetStream = targetStream === 'languages' ? 'literature' : 'scientific';
    }
    setCurrentStream(targetStream);
    localStorage.setItem('taleb_stream', targetStream);
    setAccount((prev) => {
      const updated = { ...prev, stream: targetStream };
      try {
        localStorage.setItem('taleb_user_account', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, [currentAcademicYear]);

  const handleSetAcademicYear = useCallback((year: AcademicYearType) => {
    setCurrentAcademicYear(year);
    localStorage.setItem('taleb_academic_year', year);

    // Keep stream aligned with selected academic year rules
    if (year === '4am_bem') {
      if (currentStream !== 'middle_school') {
        setCurrentStream('middle_school');
        localStorage.setItem('taleb_stream', 'middle_school');
      }
    } else if (year === '1as') {
      if (currentStream !== 'scientific' && currentStream !== 'literature') {
        const normalizedStream: StreamType = currentStream === 'languages' ? 'literature' : 'scientific';
        setCurrentStream(normalizedStream);
        localStorage.setItem('taleb_stream', normalizedStream);
      }
    } else if (currentStream === 'middle_school') {
      setCurrentStream('scientific');
      localStorage.setItem('taleb_stream', 'scientific');
    }

    // Adapt account name and normalize student ID to match the new academic year prefix (BAC-2027 for 3as_bac)
    setAccount((prev) => {
      const rawName = (prev.name || '').trim();
      const isDefaultOrPlaceholder =
        !rawName ||
        rawName.includes('طالب بكالوريا') ||
        rawName.includes('طالب الأولى') ||
        rawName.includes('طالب الثانية') ||
        rawName.includes('طالب التعليم المتوسط') ||
        rawName.includes('طالب بيام') ||
        rawName.includes('بيام') ||
        rawName.includes('BEM') ||
        rawName.includes('طالب جامعي') ||
        rawName.includes('2025') ||
        rawName.includes('2027');

      let newName = prev.name;
      if (isDefaultOrPlaceholder || (year === '3as_bac' && (rawName.includes('بيام') || rawName.includes('BEM')))) {
        if (year === '1as') newName = 'طالب الأولى ثانوي (1AS)';
        else if (year === '2as') newName = 'طالب الثانية ثانوي (2AS)';
        else if (year === '4am_bem') newName = 'طالب شهادة BEM';
        else newName = 'طالب بكالوريا 2027';
      }

      // Always normalize student ID to the target year (e.g. BAC-2027 for baccalaureate) while keeping student's numeric digits
      const normalizedId = normalizeStudentId(prev.studentId, year);
      const updated = {
        ...prev,
        academicYear: year,
        name: newName,
        studentId: normalizedId,
      };
      localStorage.setItem('taleb_user_account', JSON.stringify(updated));
      syncStudentProfile(updated)
        .then((resolvedId) => {
          if (resolvedId && resolvedId !== updated.studentId) {
            setAccount((cur) => {
              if (cur.studentId === resolvedId) return cur;
              const nextAcc = { ...cur, studentId: resolvedId };
              try {
                localStorage.setItem('taleb_user_account', JSON.stringify(nextAcc));
              } catch {}
              return nextAcc;
            });
          }
        })
        .catch(() => {});
      return updated;
    });
  }, [currentStream]);

  // Student's engineering branch (when Technical Math stream is chosen)
  const [techBranch, setTechBranch] = useState<TechEngineeringBranch>(() => {
    const saved = localStorage.getItem('taleb_tech_branch');
    if (saved && ['methods', 'civil', 'mechanical', 'electrical'].includes(saved)) {
      return saved as TechEngineeringBranch;
    }
    try {
      const userAcc = JSON.parse(localStorage.getItem('taleb_user_account') || '{}');
      if (userAcc.techBranch && ['methods', 'civil', 'mechanical', 'electrical'].includes(userAcc.techBranch)) {
        return userAcc.techBranch;
      }
    } catch {}
    return 'methods';
  });

  const handleSetTechBranch = useCallback((branch: TechEngineeringBranch) => {
    setTechBranch(branch);
    localStorage.setItem('taleb_tech_branch', branch);
    setAccount((prev) => {
      const updated = { ...prev, techBranch: branch };
      try {
        localStorage.setItem('taleb_user_account', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  // Check if student completed onboarding
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<boolean>(() => {
    return !!localStorage.getItem('taleb_onboarding_completed');
  });

  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(() => {
    return !localStorage.getItem('taleb_onboarding_completed');
  });

  const handleCloseOnboarding = useCallback(() => {
    setIsOnboardingOpen(false);
    setHasCompletedOnboarding(true);
    localStorage.setItem('taleb_onboarding_completed', 'true');
  }, []);

  const isOpeningSequenceOpen = isDedicationWelcomeOpen || isOnboardingOpen;
  const isOpeningSequenceOpenRef = useRef(isOpeningSequenceOpen);
  const hasRunInitialSrCheckRef = useRef(false);

  useEffect(() => {
    isOpeningSequenceOpenRef.current = isOpeningSequenceOpen;
    if (isOpeningSequenceOpen) {
      setActiveToast(null);
    }
  }, [isOpeningSequenceOpen]);

  // Student Personal Account dynamically aligned to current academic year
  const [account, setAccount] = useState<UserAccount>(() => {
    const randomSuffix = generateRandomSuffix(8);
    const getDefaultName = (year: AcademicYearType) => {
      if (year === '1as') return 'طالب الأولى ثانوي (1AS)';
      if (year === '2as') return 'طالب الثانية ثانوي (2AS)';
      if (year === '4am_bem') return 'طالب شهادة BEM';
      return 'طالب بكالوريا 2027';
    };

    const saved = localStorage.getItem('taleb_user_account');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.name && parsed.name.includes('2025')) {
          parsed.name = parsed.name.replace('2025', '2027');
        }

        const rawName = (parsed.name || '').trim();
        const isPlaceholder =
          !rawName ||
          rawName.includes('طالب بكالوريا') ||
          rawName.includes('طالب الأولى') ||
          rawName.includes('طالب الثانية') ||
          rawName.includes('طالب التعليم المتوسط') ||
          rawName.includes('طالب بيام') ||
          rawName.includes('بيام') ||
          rawName.includes('BEM') ||
          rawName.includes('طالب جامعي') ||
          rawName.includes('2025') ||
          rawName.includes('2027');

        if (isPlaceholder || (currentAcademicYear === '3as_bac' && (rawName.includes('بيام') || rawName.includes('BEM')))) {
          parsed.name = getDefaultName(currentAcademicYear);
        }

        // Always guarantee student ID matches active academic year prefix with >=8-char suffix
        parsed.studentId = normalizeStudentId(parsed.studentId, currentAcademicYear);
        parsed.academicYear = currentAcademicYear;
        return parsed;
      } catch {}
    }

    return {
      id: `usr-${randomSuffix}`,
      studentId: normalizeStudentId(null, currentAcademicYear),
      name: getDefaultName(currentAcademicYear),
      username: `@taleb_${randomSuffix.toLowerCase()}`,
      stream: currentStream,
      techBranch: (localStorage.getItem('taleb_tech_branch') as TechEngineeringBranch) || 'methods',
      wilaya: 'الجزائر العاصمة',
      targetGrade: '17.50',
      bio: 'عازم على التفوق والنجاح الباهر وتحصيل أعلى النتائج إن شاء الله 🎯',
    };
  });

  // Keep student account and studentId strictly synchronized with current academic year
  useEffect(() => {
    setAccount((prev) => {
      const correctId = normalizeStudentId(prev.studentId, currentAcademicYear);
      const rawName = (prev.name || '').trim();
      const isPlaceholder =
        !rawName ||
        rawName.includes('طالب بكالوريا') ||
        rawName.includes('طالب الأولى') ||
        rawName.includes('طالب الثانية') ||
        rawName.includes('طالب التعليم المتوسط') ||
        rawName.includes('طالب جامعي') ||
        rawName.includes('2025') ||
        rawName.includes('2027');

      const newName = isPlaceholder
        ? (currentAcademicYear === '1as'
            ? 'طالب الأولى ثانوي (1AS)'
            : currentAcademicYear === '2as'
            ? 'طالب الثانية ثانوي (2AS)'
            : currentAcademicYear === '4am_bem'
            ? 'طالب شهادة BEM'
            : 'طالب بكالوريا 2027')
        : prev.name;

      if (prev.studentId === correctId && prev.academicYear === currentAcademicYear && prev.name === newName) {
        return prev;
      }

      const updated = {
        ...prev,
        academicYear: currentAcademicYear,
        name: newName,
        studentId: correctId,
      };
      localStorage.setItem('taleb_user_account', JSON.stringify(updated));
      syncStudentProfile(updated)
        .then((resolvedId) => {
          if (resolvedId && resolvedId !== updated.studentId) {
            setAccount((cur) => {
              if (cur.studentId === resolvedId) return cur;
              const nextAcc = { ...cur, studentId: resolvedId };
              try {
                localStorage.setItem('taleb_user_account', JSON.stringify(nextAcc));
              } catch {}
              return nextAcc;
            });
          }
        })
        .catch(() => {});
      return updated;
    });
  }, [currentAcademicYear]);

  // Dark mode
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return (
      localStorage.getItem('taleb_theme') === 'dark' ||
      (!('taleb_theme' in localStorage) &&
        window.matchMedia('(prefers-color-scheme: dark)').matches)
    );
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('taleb_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Smart Notifications System: zero fake seeds, numeric timestamps, clean unread-first & newest-first order
  const [notifications, setNotifications] = useState<CompanionNotification[]>(() => {
    try {
      const saved = localStorage.getItem('taleb_companion_notifications');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      const cleaned = sanitizeStoredNotifications(parsed);
      localStorage.setItem('taleb_companion_notifications', JSON.stringify(cleaned));
      return cleaned;
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const sorted = sortNotificationsCleanly(notifications).slice(0, 20);
    localStorage.setItem('taleb_companion_notifications', JSON.stringify(sorted));
  }, [notifications]);

  // Active Toast Popup for Realtime In-App Notification (Top floating banner)
  const [activeToast, setActiveToast] = useState<CompanionNotification | null>(null);

  // Helper: Add real, verified notification with clean aggregation & timestamp ordering
  const addSmartNotification = useCallback((incomingNotif: CompanionNotification, showToast: boolean = true) => {
    if (isLegacyOrFakeNotification(incomingNotif)) {
      return;
    }

    const createdAt = inferNotificationCreatedAt(incomingNotif);

    // Ephemeral test notifications only show toast without polluting persistent notification history
    if (incomingNotif.isTest) {
      const isDnd = typeof window !== 'undefined' && localStorage.getItem('taleb_notifs_dnd') === 'true';
      if (showToast && !isDnd && !isOpeningSequenceOpenRef.current) {
        setActiveToast({ ...incomingNotif, createdAt });
      }
      return;
    }

    let toastToDisplay: CompanionNotification = { ...incomingNotif, createdAt };

    setNotifications((prev) => {
      // 1. Deduplication check
      if (prev.some((n) => n.id === incomingNotif.id || (n.title === incomingNotif.title && n.message === incomingNotif.message))) {
        return prev;
      }

      const notifPriority = getNotificationPriorityScore(incomingNotif);
      const preparedNotif: CompanionNotification = {
        ...incomingNotif,
        createdAt,
        priority: notifPriority,
      };

      // 2. CASE 1: DIRECT MESSAGES (Aggregate by sender)
      if (
        preparedNotif.senderName &&
        (preparedNotif.type === 'message' || preparedNotif.type === 'group' || preparedNotif.actionTab === 'students_chat')
      ) {
        const existingSenderIndex = prev.findIndex(
          (n) =>
            n.senderName === preparedNotif.senderName &&
            !n.isRead &&
            (n.type === 'message' || n.type === 'group' || n.actionTab === 'students_chat')
        );

        if (existingSenderIndex !== -1) {
          const existing = prev[existingSenderIndex];
          const newCount = (existing.count || 1) + 1;
          const nowTs = Date.now();
          const aggregatedMessageNotif: CompanionNotification = {
            ...existing,
            id: `grouped-msg-${preparedNotif.senderName}-${nowTs}`,
            type: 'message',
            title: `💬 ${preparedNotif.senderName} (${newCount} رسائل جديدة)`,
            message: `آخر رسالة: "${preparedNotif.message}"`,
            time: 'الآن',
            createdAt: nowTs,
            isRead: false,
            count: newCount,
            badgeText: `${newCount} رسائل`,
            priority: 80,
            actionLabel: 'فتح المحادثة 💬',
            actionTab: 'students_chat',
          };

          toastToDisplay = aggregatedMessageNotif;
          const updated = [...prev];
          updated.splice(existingSenderIndex, 1);
          return sortNotificationsCleanly([aggregatedMessageNotif, ...updated]).slice(0, 20);
        }
      }

      // 3. CASE 2: STUDY & REVISION NOTIFICATIONS (Aggregate into one consolidated study card)
      const isStudyType =
        preparedNotif.type === 'spaced_repetition' ||
        preparedNotif.type === 'reminder' ||
        preparedNotif.type === 'pomodoro' ||
        preparedNotif.actionTab === 'revisions';

      if (isStudyType) {
        const existingStudyIndex = prev.findIndex(
          (n) =>
            !n.isRead &&
            (n.type === 'spaced_repetition' || n.type === 'reminder' || n.type === 'pomodoro' || n.actionTab === 'revisions')
        );

        if (existingStudyIndex !== -1) {
          const existing = prev[existingStudyIndex];
          const newCount = (existing.count || 1) + 1;
          const cleanSubjectTitle = preparedNotif.title.replace(/🧠|⏰|🚀|📚|💡|تذكير|مراجعة/g, '').trim();
          const nowTs = Date.now();

          const aggregatedStudyNotif: CompanionNotification = {
            ...existing,
            id: 'aggregated-study-card',
            type: 'spaced_repetition',
            title: `🧠 تذكيرات المذاكرة والمراجعة (${newCount})`,
            message: `لديك ${newCount} محاور ومواعيد مراجعة مستحقة. آخر تذكير: ${cleanSubjectTitle || preparedNotif.title}`,
            time: 'الآن',
            createdAt: nowTs,
            isRead: false,
            count: newCount,
            badgeText: `${newCount} محاور دراسية`,
            priority: 50,
            actionLabel: 'مراجعة المهام والمحاور 🧠',
            actionTab: preparedNotif.actionTab || 'revisions',
          };

          toastToDisplay = aggregatedStudyNotif;
          const updated = [...prev];
          updated.splice(existingStudyIndex, 1);
          return sortNotificationsCleanly([aggregatedStudyNotif, ...updated]).slice(0, 20);
        } else {
          preparedNotif.count = 1;
          preparedNotif.badgeText = 'تذكير مذاكرة';
        }
      }

      // 4. REAL EVENTS (Official verified news, friend requests, direct messages, tips)
      toastToDisplay = preparedNotif;
      return sortNotificationsCleanly([preparedNotif, ...prev]).slice(0, 20);
    });

    const isDnd = typeof window !== 'undefined' && localStorage.getItem('taleb_notifs_dnd') === 'true';
    if (showToast && !isDnd && !isOpeningSequenceOpenRef.current) {
      setActiveToast(toastToDisplay);
    }
  }, []);

  // Notification permission banner state
  const [showNotifBanner, setShowNotifBanner] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      browserNotification.isSupported() &&
      browserNotification.getPermission() === 'default' &&
      !sessionStorage.getItem('taleb_dismiss_notif_banner')
    );
  });

  // Background and Visibilitychange handler: Real events & exit/return OS notification hooks
  useEffect(() => {
    browserNotification.initServiceWorker();

    // 1. Spaced Repetition Due Alert Listener
    const handleSpacedRepetitionEvent = (e: any) => {
      if (e.detail) {
        const notif: CompanionNotification = {
          ...e.detail,
          createdAt: inferNotificationCreatedAt(e.detail),
        };
        if (notif.isTest) {
          const isDnd = typeof window !== 'undefined' && localStorage.getItem('taleb_notifs_dnd') === 'true';
          if (!isDnd && !isOpeningSequenceOpenRef.current) {
            setActiveToast(notif);
          }
          if (!isOpeningSequenceOpenRef.current) {
            soundEngine.playZenChime();
          }
          return;
        }
        addSmartNotification(notif, true);
        if (!isOpeningSequenceOpenRef.current) {
          soundEngine.playZenChime();
        }
      }
    };
    window.addEventListener('taleb-spaced-repetition-alert', handleSpacedRepetitionEvent);

    // 2. Notification click custom event listener
    const handleTabNav = (e: any) => {
      if (e.detail) {
        setActiveTab(e.detail as ActiveTab);
      }
    };
    window.addEventListener('taleb-navigate-tab', handleTabNav);

    // 3. PWA Before Install Prompt Listener
    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        browserNotification.recordExitTimestamp();
        browserNotification.scheduleExitNotification(account.name, currentStream);
      } else if (document.visibilityState === 'visible') {
        browserNotification.cancelExitNotification();
        screenWakeLock.handleVisibilityReacquire();
      }
    };

    const handlePageHide = () => {
      browserNotification.recordExitTimestamp();
      browserNotification.scheduleExitNotification(account.name, currentStream);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);

    return () => {
      window.removeEventListener('taleb-spaced-repetition-alert', handleSpacedRepetitionEvent);
      window.removeEventListener('taleb-navigate-tab', handleTabNav);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
    };
  }, [account.name, currentStream, addSmartNotification]);

  // Deferred initial Spaced Repetition toast: only for real student-scheduled due lessons
  useEffect(() => {
    if (isDedicationWelcomeOpen || isOnboardingOpen || hasRunInitialSrCheckRef.current) {
      return;
    }
    const timer = setTimeout(() => {
      if (isOpeningSequenceOpenRef.current || hasRunInitialSrCheckRef.current) return;
      hasRunInitialSrCheckRef.current = true;
      const due = spacedRepetitionService.getDueItems();
      if (due.length > 0) {
        const first = due[0];
        const notifId = `sr-due-${first.id}-${new Date().toDateString()}`;
        const notif: CompanionNotification = {
          ...spacedRepetitionService.makeCompanionNotification(first),
          id: notifId,
          createdAt: Date.now(),
        };
        addSmartNotification(notif, true);
      }
    }, 2200);
    return () => clearTimeout(timer);
  }, [isDedicationWelcomeOpen, isOnboardingOpen, addSmartNotification]);

  // Mark all notifications as read
  const handleMarkAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    soundEngine.playSuccessPing();
  }, []);

  // Real-time bidirectional friend requests & incoming direct chat messages listeners with onSnapshot
  const knownIncomingReqsRef = useRef<Set<string>>((() => {
    try {
      const saved = localStorage.getItem('taleb_seen_friend_req_ids');
      const parsed = saved ? JSON.parse(saved) : [];
      return new Set<string>(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set<string>();
    }
  })());

  useEffect(() => {
    if (!account.studentId) return;

    let isMounted = true;
    let unsubFriendReqs: (() => void) | null = null;
    let unsubDirectMsgs: (() => void) | null = null;

    const startSync = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      if (unsubFriendReqs || unsubDirectMsgs) return;

      await ensureAuth().catch(() => null);
      if (!isMounted || unsubFriendReqs || unsubDirectMsgs) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;

      // Sync student profile to Firestore (updates studentId if collision detected)
      syncStudentProfile(account)
        .then((resolvedId) => {
          if (isMounted && resolvedId && resolvedId !== account.studentId) {
            setAccount((cur) => {
              if (cur.studentId === resolvedId) return cur;
              const nextAcc = { ...cur, studentId: resolvedId };
              try {
                localStorage.setItem('taleb_user_account', JSON.stringify(nextAcc));
              } catch {}
              return nextAcc;
            });
          }
        })
        .catch(() => {});

      // 1. Friend Requests Listener
      unsubFriendReqs = subscribeToFriendRequests(
      account.studentId,
      ({ incoming, outgoing, newAcceptedNotification }) => {
        const pendingIncoming = incoming.filter((r) => r.status === 'pending');
        let seenChanged = false;
        for (const req of pendingIncoming) {
          const reqSeenKey = `${req.id}_${req.date || 'pending'}`;
          if (!knownIncomingReqsRef.current.has(reqSeenKey) && !knownIncomingReqsRef.current.has(req.id)) {
            knownIncomingReqsRef.current.add(reqSeenKey);
            seenChanged = true;
            soundEngine.playZenChime();
            const parsedTs = req.date ? Date.parse(req.date) : NaN;
            const notif: CompanionNotification = {
              id: `req-${req.id}-${Date.now()}`,
              title: 'طلب صداقة جديد من زميل 🤝',
              message: `أرسل لك الطالب ${req.senderName} (${req.senderId}) طلب صداقة للتواصل والمذاكرة.`,
              time: 'الآن',
              createdAt: Number.isFinite(parsedTs) && parsedTs > 0 ? parsedTs : Date.now(),
              isRead: false,
              type: 'friend_request',
              actionLabel: 'قبول وتفقد الطلب',
              actionTab: 'account',
            };
            addSmartNotification(notif, true);

            // Also send native browser/mobile notification if tab is hidden
            if (document.visibilityState === 'hidden') {
              browserNotification.sendNativeNotification(notif.title, {
                body: notif.message,
                tag: 'friend-req',
                actionTab: 'account',
              });
            }
          }
        }

        if (seenChanged) {
          try {
            const arr = Array.from(knownIncomingReqsRef.current).slice(-200);
            localStorage.setItem('taleb_seen_friend_req_ids', JSON.stringify(arr));
          } catch {}
        }

        if (newAcceptedNotification) {
          soundEngine.playZenChime();
          const notif: CompanionNotification = {
            id: `acc-${newAcceptedNotification.id}-${Date.now()}`,
            title: 'تم قبول طلب الصداقة! 🎉',
            message: `قبل الطالب ${newAcceptedNotification.name} (${newAcceptedNotification.studentId}) طلب صداقتك بنجاح! يمكنك الآن مراسلته والمذاكرة معه.`,
            time: 'الآن',
            createdAt: Date.now(),
            isRead: false,
            type: 'friend_request',
            actionLabel: 'تصفح قائمة الأصدقاء',
            actionTab: 'account',
          };
          addSmartNotification(notif, true);

          if (document.visibilityState === 'hidden') {
            browserNotification.sendNativeNotification(notif.title, {
              body: notif.message,
              tag: 'friend-accepted',
              actionTab: 'students_chat',
            });
          }
        }
      }
    );

    // 2. Real-time Incoming Direct Messages from real classmates
    unsubDirectMsgs = subscribeToIncomingDirectMessages(account.studentId, (incomingMsg) => {
      // If user is currently looking at the chat tab actively, just play gentle soft audio cue
      if (activeTab === 'students_chat' && document.visibilityState === 'visible') {
        soundEngine.playSoftClick();
        return;
      }

      soundEngine.playZenChime();
      const nowTs = Date.now();
      const notif: CompanionNotification = {
        id: `chat-msg-${incomingMsg.chatId}-${nowTs}`,
        title: `💬 رسالة جديدة من ${incomingMsg.senderName}`,
        message: incomingMsg.text,
        time: incomingMsg.timestamp || 'الآن',
        createdAt: nowTs,
        isRead: false,
        type: 'message',
        senderName: incomingMsg.senderName,
        actionLabel: 'فتح المحادثة 💬',
        actionTab: 'students_chat',
      };

      addSmartNotification(notif, true);

      // Send push notification if tab is hidden
      if (document.visibilityState === 'hidden') {
        browserNotification.sendNativeNotification(notif.title, {
          body: notif.message,
          tag: `chat-${incomingMsg.senderId}`,
          actionTab: 'students_chat',
        });
      }
    });
    };

    const stopSync = () => {
      if (unsubFriendReqs) {
        unsubFriendReqs();
        unsubFriendReqs = null;
      }
      if (unsubDirectMsgs) {
        unsubDirectMsgs();
        unsubDirectMsgs = null;
      }
    };

    startSync();
    window.addEventListener('online', startSync);
    window.addEventListener('offline', stopSync);

    return () => {
      isMounted = false;
      window.removeEventListener('online', startSync);
      window.removeEventListener('offline', stopSync);
      stopSync();
    };
  }, [account.studentId, activeTab, addSmartNotification]);

  // Trigger ephemeral sound & toast test notification (never saved into persistent notification history)
  const handleTriggerTestNotification = useCallback(() => {
    const nowTs = Date.now();
    const testToast: CompanionNotification = {
      id: `ephemeral-test-${nowTs}`,
      title: 'اختبار التنبيهات والصوت ناجح 🔔',
      message: 'هذا تنبيه تجريبي فوري للتأكد من عمل إشعارات التطبيق والصوت على جهازك.',
      time: 'الآن',
      createdAt: nowTs,
      isRead: false,
      isTest: true,
      type: 'pomodoro',
      actionLabel: 'بدء جلسة تركيز',
      actionTab: 'pomodoro',
    };

    soundEngine.playAlertTone();
    setActiveToast(testToast);

    browserNotification.sendNativeNotification(testToast.title, {
      body: testToast.message,
      tag: 'test-demo',
      actionTab: testToast.actionTab,
    });
  }, []);

  const normalizeScheduleSlotTimes = (list: ScheduleSlot[]): ScheduleSlot[] =>
    list.map((s) => ({
      ...s,
      time:
        s.time && !s.time.includes('من')
          ? s.time.replace(/(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})/, 'من $1 إلى $2')
          : s.time,
    }));

  // Schedule slots state with primary and backup storage recovery
  const [scheduleSlots, setScheduleSlots] = useState<ScheduleSlot[]>(() => {
    try {
      const saved = localStorage.getItem('taleb_schedule_slots') || localStorage.getItem('taleb_schedule_slots_backup');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? normalizeScheduleSlotTimes(parsed) : [];
    } catch {
      return [];
    }
  });

  // Listen to schedule updates dispatched from StudyPlanner or external generators
  useEffect(() => {
    const handleScheduleUpdate = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        setScheduleSlots(normalizeScheduleSlotTimes(e.detail));
      }
    };
    window.addEventListener('taleb-schedule-updated', handleScheduleUpdate);
    return () => window.removeEventListener('taleb-schedule-updated', handleScheduleUpdate);
  }, []);

  // Real-time Firestore sync for schedule slots
  useEffect(() => {
    if (!account.studentId) return;
    let isMounted = true;
    let unsub: (() => void) | null = null;

    const startScheduleSync = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      if (unsub) return;

      await ensureAuth().catch(() => null);
      if (!isMounted || unsub) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;

      unsub = subscribeToScheduleSlots((cloudSlots) => {
        if (cloudSlots && cloudSlots.length > 0) {
          const normalized = normalizeScheduleSlotTimes(cloudSlots);
          setScheduleSlots(normalized);
          try {
            const serialized = JSON.stringify(normalized);
            localStorage.setItem('taleb_schedule_slots', serialized);
            localStorage.setItem('taleb_schedule_slots_backup', serialized);
          } catch {}
        }
      });
    };

    const stopScheduleSync = () => {
      if (unsub) {
        unsub();
        unsub = null;
      }
    };

    startScheduleSync();
    window.addEventListener('online', startScheduleSync);
    window.addEventListener('offline', stopScheduleSync);

    return () => {
      isMounted = false;
      window.removeEventListener('online', startScheduleSync);
      window.removeEventListener('offline', stopScheduleSync);
      stopScheduleSync();
    };
  }, [account.studentId]);

  const handleApplySchedule = useCallback((slots: ScheduleSlot[]) => {
    const normalized = normalizeScheduleSlotTimes(slots);
    setScheduleSlots(normalized);
    try {
      const serialized = JSON.stringify(normalized);
      localStorage.setItem('taleb_schedule_slots', serialized);
      localStorage.setItem('taleb_schedule_slots_backup', serialized);
    } catch {}
    saveScheduleSlotsToDb(normalized).catch(() => {});
    window.dispatchEvent(new CustomEvent('taleb-schedule-updated', { detail: normalized }));
    setActiveTab('planner');
    soundEngine.playSuccessPing();
  }, []);

  const handleOpenNotification = useCallback((notif: CompanionNotification) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
    );
    if (notif.actionTab === 'account') {
      setIsAccountOpen(true);
    } else if (notif.actionTab) {
      setActiveTab(notif.actionTab as ActiveTab);
    } else if (notif.type === 'friend_request' || notif.type === 'group') {
      setIsAccountOpen(true);
    } else if (notif.type === 'official') {
      setActiveTab('notifications');
    } else {
      setActiveTab('ai_assistant');
    }
  }, []);

  const [chatInitialPrompt, setChatInitialPrompt] = useState<string>('');

  const handleAskAIAboutLesson = useCallback((topic: string, subject: string, unitTitle?: string) => {
    const isBac = currentAcademicYear === '3as_bac';
    const targetExam = isBac
      ? 'بالمنهجية الرسمية للبكالوريا'
      : currentAcademicYear === '2as'
      ? 'وفق مقرر السنة الثانية ثانوي (2AS)'
      : 'وفق مقرر السنة الأولى ثانوي (1AS)';
    const examTerm = isBac ? 'في الباك' : 'في الاختبارات والفروض الفصلية';

    const prompt = `سلام يا أستاذي ومرشدي العزيز! راني حاب تفهمني وتبسطلي هاد الدرس ${targetExam}:
- المادة: ${subject}
- الدرس: ${topic}
${unitTitle ? `- الوحدة: ${unitTitle}` : ''}

يا ريت تركزلي على:
1. المفاهيم الأساسية والقوانين اللي لازم نحفظها ونفهمها
2. الأخطاء الشائعة اللي يطيحو فيها التلاميذ ${examTerm} وكيفاش نتجنبها
3. كيفاش نضمن النقطة الكاملة في سلم التنقيط الرسمي.`;
    setChatInitialPrompt(prompt);
    setActiveTab('ai_assistant');
    soundEngine.playFocusStart();
  }, [currentAcademicYear]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-stone-950 text-slate-900 dark:text-stone-100 flex flex-col font-sans transition-colors duration-300">
      {/* Main Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAccount={() => setIsAccountOpen(true)}
        onOpenStreamModal={() => setIsStreamModalOpen(true)}
        onOpenGuide={() => setIsOnboardingOpen(true)}
        onOpenNotifSettings={() => setIsNotifSettingsOpen(true)}
        onOpenBreathing={() => setIsBreathingOpen(true)}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        currentStream={currentStream}
        currentAcademicYear={currentAcademicYear}
        techBranch={techBranch}
        notifications={notifications}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-28 md:pb-16 space-y-4">
        {/* Compact In-Space Sub-Navigation (shown only for Study / Path / Tools spaces) */}
        {(() => {
          const space = getSpaceForTab(activeTab);
          if (!space || space.tabs.length <= 1) return null;
          return (
            <nav
              aria-label={`أقسام ${space.label}`}
              className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-stone-900 border border-slate-200 dark:border-stone-800 overflow-x-auto w-full sm:w-fit"
            >
              {space.tabs.map((item) => {
                const isSubActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={isSubActive ? 'page' : undefined}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isSubActive
                        ? 'bg-white dark:bg-stone-800 text-teal-700 dark:text-teal-300 shadow-xs'
                        : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-100'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          );
        })()}

        {/* MAIN TABS WITH ERROR BOUNDARY AND SUSPENSE PROTECTION */}
        <ErrorBoundary fallbackTitle="شاشة المحتوى">
          <Suspense fallback={<TabLoadingFallback />}>
            {/* TAB 1: HOME & AI ASSISTANT — Kept mounted across tab switches so in-flight answers NEVER stop! */}
            <div
              className={activeTab === 'ai_assistant' ? 'block' : 'hidden'}
              aria-hidden={activeTab !== 'ai_assistant'}
            >
              <TodayHomeHub
                account={account}
                currentStream={currentStream}
                currentAcademicYear={currentAcademicYear}
                onOpenRevisions={() => setActiveTab('revisions')}
                onOpenNotebookSubTab={(sub) => {
                  setNotebookSubTab(sub);
                  setNotebookSubTabTrigger((n) => n + 1);
                  setActiveTab('files');
                }}
                onOpenTeachers={() => setActiveTab('teachers')}
                onOpenPomodoro={() => setActiveTab('pomodoro')}
              />
              <AIAssistant
                onApplyScheduleToPlanner={handleApplySchedule}
                currentStream={currentStream}
                currentAcademicYear={currentAcademicYear}
                techBranch={techBranch}
                initialChatPrompt={chatInitialPrompt}
                account={account}
                isActiveTab={activeTab === 'ai_assistant'}
                onBackgroundReply={(preview) => {
                  soundEngine.playSuccessPing();
                  setActiveToast({
                    id: `ai-bg-reply-${Date.now()}`,
                    title: '🤖 المرشد الذكي أكمل الإجابة عن سؤالك!',
                    message: preview || 'تم حفظ الإجابة في المحادثة والسجل بنجاح.',
                    time: 'الآن',
                    createdAt: Date.now(),
                    isRead: false,
                    type: 'reminder',
                    actionLabel: 'عرض الإجابة',
                    actionTab: 'ai_assistant',
                  });
                }}
              />
            </div>

          {/* TAB: NOTIFICATIONS & MESSAGES HUB (مركز الإشعارات والرسائل) */}
          {activeTab === 'notifications' && (
            <NotificationsHub
              notifications={notifications}
              academicYear={currentAcademicYear}
              onAddVerifiedOfficialNotification={(notif) => addSmartNotification(notif, false)}
              onOpenNotification={handleOpenNotification}
              onMarkAllRead={() => {
                setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
              }}
              onToggleRead={(id) => {
                setNotifications((prev) =>
                  prev.map((n) => (n.id === id ? { ...n, isRead: !n.isRead } : n))
                );
              }}
              onDeleteNotification={(id) => {
                setNotifications((prev) => prev.filter((n) => n.id !== id));
              }}
              onClearAll={() => setNotifications([])}
              onNavigateToTab={(tab) => {
                if (tab === 'account') {
                  setIsAccountOpen(true);
                } else {
                  setActiveTab(tab as ActiveTab);
                }
              }}
              onTriggerTestNotification={handleTriggerTestNotification}
            />
          )}

        {/* TAB: REAL STUDENT CHAT & STUDY GROUPS (شات مع أصدقاء و جروب) */}
        {activeTab === 'students_chat' && (
          <RealStudentChat
            account={account}
            currentStream={currentStream}
            currentAcademicYear={currentAcademicYear}
            onOpenAccountModal={() => setIsAccountOpen(true)}
          />
        )}

        {/* TAB: TRIMESTER STUDY PLAN (منهاج البكالوريا مرتب بالفصول الثلاثة) */}
        {activeTab === 'trimesters' && (
          <TrimesterStudyPlan
            currentStream={currentStream}
            currentAcademicYear={currentAcademicYear}
            techBranch={techBranch}
            onAskAIAboutLesson={handleAskAIAboutLesson}
            onStartPomodoroForLesson={(lessonTitle: string, subjectName: string) => {
              setActiveTab('pomodoro');
            }}
          />
        )}

        {/* TAB: GOOGLE WORKSPACE HUB (Classroom, Sheets, Calendar, Tasks) */}
        {activeTab === 'workspace' && (
          <GoogleWorkspaceHub
            currentStream={currentStream}
            currentAcademicYear={currentAcademicYear}
            techBranch={techBranch}
          />
        )}

        {/* TAB: PAST REVISIONS ARCHIVE (مراجعة سابقة والتكرار المتباعد) */}
        {activeTab === 'revisions' && (
          <RevisionArchive
            currentStream={currentStream}
            currentAcademicYear={currentAcademicYear}
            onAskAIAboutTopic={(topic: string, subject: string) => {
              handleAskAIAboutLesson(topic, subject);
            }}
            onStartPomodoroForTopic={() => {
              setActiveTab('pomodoro');
            }}
          />
        )}

        {/* TAB: ACADEMIC ACHIEVEMENTS & XP BADGES (الأوسمة والإنجازات) */}
        {activeTab === 'achievements' && <AchievementsTracker />}

        {/* TAB 2: OFFICIAL CURRICULUM BROWSER (فهرس محاور ووحدات المنهاج لكل شعبة) */}
        {activeTab === 'curriculum' && (
          <CurriculumBrowser
            currentStream={currentStream}
            currentAcademicYear={currentAcademicYear}
            techBranch={techBranch}
            onAskAIAboutUnit={(unitTitle: string, subName: string) => {
              handleAskAIAboutLesson(unitTitle, subName);
            }}
            onGoToTrimesters={() => setActiveTab('trimesters')}
            onShareToChat={(shareText: string) => {
              navigator.clipboard?.writeText(shareText);
              setActiveTab('students_chat');
              setActiveToast({
                id: `shared-${Date.now()}`,
                title: 'جاهز للمشاركة مع الأصدقاء! 🤝',
                message: 'تم نسخ نص الدرس، يمكنك الآن لصقه مباشرة في المحادثة مع أصدقائك أو فوجك الدراسي.',
                time: 'الآن',
                createdAt: Date.now(),
                isRead: false,
                type: 'tip',
                actionLabel: 'فتح الشات',
                actionTab: 'students_chat',
              });
            }}
          />
        )}

        {/* TAB 4: READY PDF FILES & SUMMARIES & OFFICIAL EXAMS */}
        {activeTab === 'files' && (
          <StudyNotebook
            currentStream={currentStream}
            currentAcademicYear={currentAcademicYear}
            techBranch={techBranch}
            initialSubTab={notebookSubTab}
            subTabTrigger={notebookSubTabTrigger}
          />
        )}

        {/* TAB 5: WEEKLY TIMETABLE & ALARMS */}
        {activeTab === 'planner' && (
          <StudyPlanner
            slots={scheduleSlots}
            setSlots={setScheduleSlots}
            studentId={account.studentId}
            onGoToAISchedule={() => setActiveTab('ai_assistant')}
            onStartFocusForSlot={(slot: any) => {
              setActiveTab('pomodoro');
            }}
            currentStream={currentStream}
            currentAcademicYear={currentAcademicYear}
          />
        )}

        {/* TAB 6: POMODORO & FOCUS ALARM */}
        {activeTab === 'pomodoro' && <FocusPomodoro />}

        {/* TAB 7: GRADE CALCULATOR & TARGET SIMULATOR */}
        {activeTab === 'grades' && (
          <GradeCalculator
            currentStream={currentStream}
            currentAcademicYear={currentAcademicYear}
            techBranch={techBranch}
          />
        )}

        {/* TAB 8: ZEN MOTIVATION & PSYCHOLOGY */}
        {activeTab === 'motivation' && (
          <MotivationalCorner onOpenBreathing={() => setIsBreathingOpen(true)} />
        )}

        {/* TAB 9: APP REVIEWS & RATINGS HUB (آراء وتقييمات مستخدمي التطبيق وإبداء الإعجاب والردود) */}
        {activeTab === 'reviews' && (
          <AppReviewsHub
            account={account}
            currentStream={currentStream}
            currentAcademicYear={currentAcademicYear}
          />
        )}

        {/* TAB 10: DEVELOPER ATTRIBUTION, GOAL, PRAYER & SPECIAL DEDICATION */}
        {activeTab === 'dedication' && (
          <DedicationCard
            variant="page"
            onEnterApp={() => setActiveTab('ai_assistant')}
            onReplayIntro={() => setIsDedicationWelcomeOpen(true)}
            onOpenGuide={() => setIsOnboardingOpen(true)}
          />
        )}

        {/* TAB: TEACHERS DIRECTORY & PERSONAL YOUTUBE LIBRARY */}
        {activeTab === 'teachers' && (
          <TeachersHub
            currentStream={currentStream}
            currentAcademicYear={currentAcademicYear}
            techBranch={techBranch}
            onAskAIAboutLesson={handleAskAIAboutLesson}
          />
        )}
          </Suspense>
        </ErrorBoundary>
      </main>

      {/* Lazy Modals with ErrorBoundary & Suspense protection */}
      {isAccountOpen && (
        <ErrorBoundary fallbackTitle="حساب الطالب الشخصي">
          <Suspense
            fallback={
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm">
                <div className="px-6 py-4 rounded-2xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-xl flex items-center gap-3">
                  <Loader2 className="w-5 h-5 animate-spin text-teal-600 dark:text-teal-400" />
                  <span className="text-sm font-bold text-slate-800 dark:text-stone-200">
                    جارٍ تحميل ملف الطالب...
                  </span>
                </div>
              </div>
            }
          >
            <StudentAccountModal
              isOpen={isAccountOpen}
              onClose={() => setIsAccountOpen(false)}
              currentStream={currentStream}
              currentAcademicYear={currentAcademicYear}
              techBranch={techBranch}
              onSelectTechBranch={handleSetTechBranch}
              account={account}
              onUpdateAccount={(updated: UserAccount) => setAccount(updated)}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {isStreamModalOpen && (
        <ErrorBoundary fallbackTitle="تحديد المستوى والشعبة" onReset={() => setIsStreamModalOpen(false)}>
          <StreamSelectionModal
            isOpen={isStreamModalOpen}
            onClose={() => setIsStreamModalOpen(false)}
            currentStream={currentStream}
            onSelectStream={handleSetStream}
            currentAcademicYear={currentAcademicYear}
            onSelectAcademicYear={handleSetAcademicYear}
            techBranch={techBranch}
            onSelectTechBranch={handleSetTechBranch}
          />
        </ErrorBoundary>
      )}

      {isNotifSettingsOpen && (
        <ErrorBoundary fallbackTitle="إعدادات الإشعارات" onReset={() => setIsNotifSettingsOpen(false)}>
          <Suspense fallback={null}>
            <NotificationSettingsModal
              isOpen={isNotifSettingsOpen}
              onClose={() => setIsNotifSettingsOpen(false)}
              studentName={account.name}
              currentStream={currentStream}
              onTriggerTestOpen={handleTriggerTestNotification}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {/* Realistic Real-time Floating Notification Banner (iOS/Android Push Style) */}
      <RealtimeNotificationToast
        notification={isOpeningSequenceOpen ? null : activeToast}
        onClose={() => setActiveToast(null)}
        onActionClick={(notif) => handleOpenNotification(notif)}
      />

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200/80 dark:border-stone-800 bg-white/60 dark:bg-stone-900/60 backdrop-blur-md pt-6 pb-28 md:pb-6 text-center text-xs text-slate-500 dark:text-stone-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="relative w-7 h-7 rounded-xl overflow-hidden shadow-sm border border-teal-500/30 shrink-0 bg-teal-900 flex items-center justify-center">
              <img
                src={appLogo || '/logo.jpg'}
                onError={(e) => {
                  e.currentTarget.src = '/logo.jpg';
                }}
                alt="شعار طالب متفوق"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="font-bold text-slate-800 dark:text-stone-200">
              طالب متفوّق
            </span>
            <span>• رفيقك الذكي ومنهاجك الوزاري نحو أعلى معدل في بكالوريا 2027</span>
          </div>

          <div className="flex items-center gap-4 text-[11px] flex-wrap justify-center">
            <button
              onClick={() => setIsOnboardingOpen(true)}
              className="text-teal-700 dark:text-teal-300 hover:underline transition cursor-pointer font-bold flex items-center gap-1"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>دليل ومقدمة التطبيق</span>
            </button>
            <button
              onClick={() => setIsAccountOpen(true)}
              className="hover:text-teal-600 dark:hover:text-teal-400 transition cursor-pointer font-bold"
            >
              بطاقتي ومعرف الـ <bdi>ID</bdi>
            </button>
            <button
              onClick={() => setActiveTab('curriculum')}
              className="hover:text-teal-600 dark:hover:text-teal-400 transition cursor-pointer"
            >
              محاور المنهاج 🇩🇿
            </button>
            <button
              onClick={() => setActiveTab('ai_assistant')}
              className="hover:text-teal-600 dark:hover:text-teal-400 transition cursor-pointer"
            >
              الذكاء الاصطناعي
            </button>

            <button
              onClick={() => setActiveTab('files')}
              className="hover:text-teal-600 dark:hover:text-teal-400 transition cursor-pointer"
            >
              ملفات <bdi>PDF</bdi>
            </button>
            <button
              onClick={() => setIsBreathingOpen(true)}
              className="hover:text-teal-600 dark:hover:text-teal-400 transition cursor-pointer"
            >
              تمرين التنفس
            </button>
            <button
              onClick={() => setIsOnboardingOpen(true)}
              className="hover:text-teal-600 dark:hover:text-teal-400 transition cursor-pointer font-bold"
            >
              دليل المنصّة
            </button>
            <button
              onClick={() => setActiveTab('dedication')}
              className="text-amber-600 dark:text-amber-300 hover:underline transition cursor-pointer font-bold flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>المطور (<bdi>MOHAMED AMIN</bdi>) • الإهداء والدعاء</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Launch Dedication & Prayer Screen + Onboarding Walkthrough & Breathing Modals */}
      <WelcomeDedicationModal
        isOpen={isDedicationWelcomeOpen}
        onClose={handleCloseDedicationWelcome}
        onOpenFullPage={() => setActiveTab('dedication')}
      />

      {isOnboardingOpen && !isDedicationWelcomeOpen && (
        <ErrorBoundary fallbackTitle="دليل البدء السريع" onReset={handleCloseOnboarding}>
          <Suspense fallback={null}>
            <OnboardingModal
              isOpen={isOnboardingOpen}
              onClose={handleCloseOnboarding}
              currentAcademicYear={currentAcademicYear}
              currentStream={currentStream}
              techBranch={techBranch}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onOpenStreamModal={() => setIsStreamModalOpen(true)}
              onReplayIntro={() => setIsDedicationWelcomeOpen(true)}
              onOpenAccount={() => setIsAccountOpen(true)}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {isBreathingOpen && (
        <ErrorBoundary fallbackTitle="تمرين التنفس" onReset={() => setIsBreathingOpen(false)}>
          <Suspense fallback={null}>
            <BreathingModal
              isOpen={isBreathingOpen}
              onClose={() => setIsBreathingOpen(false)}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {/* Floating Bottom App Bar for Mobile Phones */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAccount={() => setIsAccountOpen(true)}
        onOpenBreathing={() => setIsBreathingOpen(true)}
        onOpenGuide={() => setIsOnboardingOpen(true)}
      />
    </div>
  );
}
