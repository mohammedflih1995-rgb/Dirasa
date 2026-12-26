import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Brain,
  AlertTriangle,
  Target,
  Play,
  Layers,
  BookOpen,
  Calendar,
  HelpCircle,
  PlayCircle,
  BarChart3,
} from 'lucide-react';
import type { AcademicYearType, StreamType, UserAccount } from '../types';
import { getStreamInfoForYear } from '../data/streamsData';
import { spacedRepetitionService } from '../utils/spacedRepetitionService';
import { readSavedMistakes, readUnitStats } from '../utils/studyProgressStore';
import { FLASHCARDS_DATA, type FlashcardItem } from '../data/flashcardsData';
import { getSubjectCoefficient } from '../utils/subjectCoefficients';

interface TodayHomeHubProps {
  account: UserAccount;
  currentStream: StreamType;
  currentAcademicYear: AcademicYearType;
  onOpenRevisions: () => void;
  onOpenNotebookSubTab: (subTab: 'lessons' | 'cheatsheets' | 'quiz_bank' | 'flashcards' | 'weekly_report') => void;
  onOpenTeachers: () => void;
  onOpenPomodoro: () => void;
}

interface NextStepRecommendation {
  eyebrow: string;
  title: string;
  reason: string;
  ctaLabel: string;
  accent: 'indigo' | 'rose' | 'amber' | 'teal' | 'emerald';
  icon: 'brain' | 'mistake' | 'weak' | 'video' | 'cards' | 'book';
  onAction: () => void;
  secondaryLabel: string;
  onSecondary: () => void;
}

function readJsonArray<T = unknown>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function getMilestone(currentAcademicYear: AcademicYearType): { label: string; days: number } {
  const now = new Date();
  if (currentAcademicYear === '3as_bac') {
    const target = new Date(2027, 5, 7, 8, 0, 0);
    return { label: 'للبكالوريا', days: Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 86400000)) };
  }
  if (currentAcademicYear === '4am_bem') {
    const target = new Date(2027, 5, 1, 8, 0, 0);
    return { label: 'للبيام', days: Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 86400000)) };
  }
  if (currentAcademicYear === '1as' || currentAcademicYear === '2as') {
    let target: Date;
    let label: string;
    if (now < new Date(2026, 11, 4)) {
      target = new Date(2026, 11, 3);
      label = 'لامتحانات ف1';
    } else if (now < new Date(2027, 2, 4)) {
      target = new Date(2027, 2, 2);
      label = 'لامتحانات ف2';
    } else {
      target = new Date(2027, 4, 15);
      label = 'لامتحانات ف3';
    }
    return { label, days: Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 86400000)) };
  }
  const univYear = now.getMonth() >= 7 ? now.getFullYear() + 1 : now.getFullYear();
  const target = new Date(univYear, 0, 12);
  return { label: 'للامتحانات', days: Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 86400000)) };
}

function getGreetingName(account: UserAccount, currentAcademicYear: AcademicYearType): string {
  const raw = (account.name || '').trim();
  const isDefault =
    !raw ||
    raw.includes('طالب بكالوريا') ||
    raw.includes('طالب الأولى') ||
    raw.includes('طالب الثانية') ||
    raw.includes('طالب التعليم المتوسط') ||
    raw.includes('طالب جامعي') ||
    raw.includes('2025') ||
    raw.includes('2027') ||
    raw === 'طالبنا العزيز';
  if (!isDefault) return raw;
  if (currentAcademicYear === '4am_bem') return 'بطل البيام';
  if (currentAcademicYear === '1as') return 'بطل الأولى ثانوي';
  if (currentAcademicYear === '2as') return 'بطل الثانية ثانوي';
  if (currentAcademicYear === '3as_bac') return 'بطل البكالوريا';
  return 'طالبنا العزيز';
}

export const TodayHomeHub: React.FC<TodayHomeHubProps> = React.memo(({
  account,
  currentStream,
  currentAcademicYear,
  onOpenRevisions,
  onOpenNotebookSubTab,
  onOpenTeachers,
  onOpenPomodoro,
}) => {
  const [dueReviews, setDueReviews] = useState<number>(() => spacedRepetitionService.getDueItems().length);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const unsub = spacedRepetitionService.subscribe(() => {
      setDueReviews(spacedRepetitionService.getDueItems().length);
    });
    const refresh = () => setTick((n) => n + 1);
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      unsub();
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const milestone = useMemo(() => getMilestone(currentAcademicYear), [currentAcademicYear]);
  const streamInfo = useMemo(
    () => getStreamInfoForYear(currentStream, currentAcademicYear),
    [currentStream, currentAcademicYear]
  );
  const greetingName = useMemo(
    () => getGreetingName(account, currentAcademicYear),
    [account, currentAcademicYear]
  );

  const stats = useMemo(() => {
    const mistakes = readSavedMistakes();
    const unitStats = readUnitStats();
    const customVideos = readJsonArray<{ id: string; title?: string }>('taleb_custom_videos');
    const watchedIds = readJsonArray<string>('taleb_watched_videos');
    const masteredIds = readJsonArray<string>('taleb_flashcards_mastered');
    const completedSheets = readJsonArray<string>('taleb_completed_cheatsheets');
    const customCards = readJsonArray<FlashcardItem>('taleb_flashcards_custom');

    const levelCards = [...FLASHCARDS_DATA, ...customCards].filter((card) => {
      if (!card.academicYears.includes(currentAcademicYear)) return false;
      if (currentAcademicYear === '4am_bem') return card.stream.includes('middle_school');
      return card.stream.includes(currentStream);
    });
    const masteredSet = new Set(masteredIds);
    const masteredLevelCount = levelCards.filter((c) => masteredSet.has(c.id)).length;
    const remainingCards = Math.max(0, levelCards.length - masteredLevelCount);

    const watchedSet = new Set(watchedIds);
    const unwatchedVideos = customVideos.filter((v) => v?.id && !watchedSet.has(v.id));

    const weakUnit =
      Object.values(unitStats)
        .filter((u) => u.attempts >= 2)
        .map((u) => {
          const accuracy = u.correct / u.attempts;
          const coef = getSubjectCoefficient(u.subject, currentAcademicYear, currentStream) || 1;
          const priority = (1 - accuracy) * (1 + coef * 0.15) * Math.log2(u.attempts + 1);
          return { ...u, accuracyPct: Math.round(accuracy * 100), coef, priority };
        })
        .filter((u) => u.accuracyPct < 65)
        .sort((a, b) => b.priority - a.priority)[0] || null;

    const subjectMistakeCounts = new Map<string, number>();
    for (const m of mistakes) {
      subjectMistakeCounts.set(m.subject, (subjectMistakeCounts.get(m.subject) || 0) + 1);
    }
    const topMistakeSubject = Array.from(subjectMistakeCounts.entries()).sort((a, b) => b[1] - a[1])[0] || null;

    let qcmAnswered = 0;
    try {
      const raw = localStorage.getItem('taleb_qcm_stats');
      const parsed = raw ? JSON.parse(raw) : {};
      qcmAnswered = Number(parsed?.totalAnswered) || 0;
    } catch {}

    return {
      mistakesCount: mistakes.length,
      topMistakeSubject,
      weakUnit,
      unwatchedCount: unwatchedVideos.length,
      firstUnwatchedTitle: unwatchedVideos[0]?.title || '',
      masteredLevelCount,
      totalLevelCards: levelCards.length,
      remainingCards,
      completedSheetsCount: completedSheets.length,
      qcmAnswered,
    };
  }, [currentStream, currentAcademicYear, tick]);

  const recommendation = useMemo<NextStepRecommendation>(() => {
    if (dueReviews > 0) {
      return {
        eyebrow: 'الخطوة المقترحة الآن',
        title: `راجع ${dueReviews} ${dueReviews === 1 ? 'درساً مستحقاً' : 'دروس مستحقة'} للتثبيت`,
        reason: 'موعد التكرار المتباعد لهذه الدروس حان الآن للحفاظ عليها في ذاكرتك قبل النسيان.',
        ctaLabel: 'ابدأ المراجعة',
        accent: 'indigo',
        icon: 'brain',
        onAction: onOpenRevisions,
        secondaryLabel: 'جلسة تركيز',
        onSecondary: onOpenPomodoro,
      };
    }

    if (stats.mistakesCount >= 2 && stats.topMistakeSubject) {
      const [subj, cnt] = stats.topMistakeSubject;
      return {
        eyebrow: 'معالجة أخطائك',
        title: `صحّح ${stats.mistakesCount} أخطاء محفوظة (أكثرها في ${subj})`,
        reason: `لديك ${cnt} أسئلة خاطئة مسجلة في ${subj}؛ إعادة حلها الآن ترفع دقّتك سريعاً.`,
        ctaLabel: 'راجع أخطائي',
        accent: 'rose',
        icon: 'mistake',
        onAction: () => onOpenNotebookSubTab('quiz_bank'),
        secondaryLabel: 'فتح الملخصات',
        onSecondary: () => onOpenNotebookSubTab('cheatsheets'),
      };
    }

    if (stats.weakUnit) {
      return {
        eyebrow: 'تقوية وحدة ذات أولوية',
        title: `عزّز فهمك في: ${stats.weakUnit.unit}`,
        reason: `دقّتك الحالية في ${stats.weakUnit.subject} هي ${stats.weakUnit.accuracyPct}% (معامل ${stats.weakUnit.coef}).`,
        ctaLabel: 'تدرّب الآن',
        accent: 'amber',
        icon: 'weak',
        onAction: () => onOpenNotebookSubTab('quiz_bank'),
        secondaryLabel: 'ملخصات المنهجية',
        onSecondary: () => onOpenNotebookSubTab('cheatsheets'),
      };
    }

    if (stats.unwatchedCount > 0) {
      return {
        eyebrow: 'متابعة الشروحات',
        title: stats.firstUnwatchedTitle
          ? `أكمل مشاهدة: ${stats.firstUnwatchedTitle}`
          : `لديك ${stats.unwatchedCount} شروحات محفوظة بانتظارك`,
        reason: 'حفظت هذا الدرس في مكتبتك الخاصة؛ مشاهدته وتدوين ملاحظاته يُثبت الفهم بسرعة.',
        ctaLabel: 'فتح مكتبتي',
        accent: 'teal',
        icon: 'video',
        onAction: onOpenTeachers,
        secondaryLabel: 'بطاقات الحفظ',
        onSecondary: () => onOpenNotebookSubTab('flashcards'),
      };
    }

    if (stats.remainingCards > 0) {
      return {
        eyebrow: 'الخطوة المقترحة اليوم',
        title: `أكمل دفعة من بطاقات الحفظ (${stats.masteredLevelCount}/${stats.totalLevelCards})`,
        reason: '10 بطاقات سريعة يومياً تكفي لتثبيت القوانين والتواريخ والمصطلحات دون ضغط.',
        ctaLabel: 'ابدأ البطاقات',
        accent: 'emerald',
        icon: 'cards',
        onAction: () => onOpenNotebookSubTab('flashcards'),
        secondaryLabel: 'امتحان رسمي /20',
        onSecondary: () => onOpenNotebookSubTab('quiz_bank'),
      };
    }

    return {
      eyebrow: 'الخطوة المقترحة اليوم',
      title: 'راجع ملخصات منهجية الإجابة ثم جرّب امتحاناً رسمياً',
      reason: 'ابدأ بالمنهجية الرسمية للمواد الأعلى معاملاً ثم اختبر نفسك بالوقت والتنقيط.',
      ctaLabel: 'افتح الملخصات',
      accent: 'teal',
      icon: 'book',
      onAction: () => onOpenNotebookSubTab('cheatsheets'),
      secondaryLabel: 'جلسة تركيز',
      onSecondary: onOpenPomodoro,
    };
  }, [dueReviews, stats, onOpenRevisions, onOpenNotebookSubTab, onOpenTeachers, onOpenPomodoro]);

  const accentStyles = {
    indigo: {
      iconBox: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300',
      eyebrow: 'text-indigo-700 dark:text-indigo-300',
      cta: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    },
    rose: {
      iconBox: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300',
      eyebrow: 'text-rose-700 dark:text-rose-300',
      cta: 'bg-rose-600 hover:bg-rose-700 text-white',
    },
    amber: {
      iconBox: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300',
      eyebrow: 'text-amber-700 dark:text-amber-300',
      cta: 'bg-amber-600 hover:bg-amber-700 text-white',
    },
    teal: {
      iconBox: 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300',
      eyebrow: 'text-teal-700 dark:text-teal-300',
      cta: 'bg-teal-600 hover:bg-teal-700 text-white',
    },
    emerald: {
      iconBox: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
      eyebrow: 'text-emerald-700 dark:text-emerald-300',
      cta: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    },
  }[recommendation.accent];

  const IconEl = {
    brain: Brain,
    mistake: AlertTriangle,
    weak: Target,
    video: Play,
    cards: Layers,
    book: BookOpen,
  }[recommendation.icon];

  return (
    <section
      dir="rtl"
      aria-label="ملخص اليوم والخطوة المقترحة"
      className="mb-4 rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 overflow-hidden"
    >
      {/* Calm Header Bar: Greeting + Countdown */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-stone-900/80">
        <div className="flex items-center gap-2 text-right min-w-0">
          <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
            مرحباً، {greetingName}
          </h2>
          <span className="text-slate-300 dark:text-stone-700" aria-hidden="true">·</span>
          <span className="text-xs font-semibold text-slate-500 dark:text-stone-400 truncate">
            {streamInfo.shortName}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-stone-200 tabular-nums shrink-0">
          <Calendar className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
          <span className="text-teal-700 dark:text-teal-300 font-black">{milestone.days}</span>
          <span className="text-slate-500 dark:text-stone-400 font-medium">يوماً {milestone.label}</span>
        </div>
      </div>

      {/* Main Focal Area: Single Smart Next Step */}
      <div className="px-4 sm:px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0 text-right">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${accentStyles.iconBox}`}>
            <IconEl className="w-5 h-5" />
          </div>
          <div className="space-y-1 min-w-0">
            <p className={`text-xs font-extrabold ${accentStyles.eyebrow}`}>
              {recommendation.eyebrow}
            </p>
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
              {recommendation.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-stone-300 leading-relaxed max-w-2xl">
              {recommendation.reason}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={recommendation.onAction}
            className={`min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${accentStyles.cta}`}
          >
            <span>{recommendation.ctaLabel}</span>
            <ArrowLeft className="w-4 h-4 shrink-0" />
          </button>
          <button
            type="button"
            onClick={recommendation.onSecondary}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-800 dark:text-stone-100 text-xs sm:text-sm font-bold inline-flex items-center justify-center whitespace-nowrap cursor-pointer transition-colors"
          >
            {recommendation.secondaryLabel}
          </button>
        </div>
      </div>

      {/* Quiet Quick-Access Links Strip — Lessons, Summaries & Flashcards first */}
      <div className="px-4 sm:px-5 py-2.5 border-t border-slate-100 dark:border-stone-800 flex items-center gap-3 overflow-x-auto scrollbar-none text-xs font-bold text-slate-600 dark:text-stone-300 tabular-nums">
        <button
          type="button"
          onClick={() => onOpenNotebookSubTab('lessons')}
          className="inline-flex items-center gap-1.5 hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
        >
          <BookOpen className="w-3.5 h-3.5 opacity-75" />
          <span>الدروس</span>
        </button>
        <span className="text-slate-300 dark:text-stone-700 shrink-0" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => onOpenNotebookSubTab('cheatsheets')}
          className="inline-flex items-center gap-1.5 hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
        >
          <Target className="w-3.5 h-3.5 opacity-75" />
          <span>الملخصات ({stats.completedSheetsCount})</span>
        </button>
        <span className="text-slate-300 dark:text-stone-700 shrink-0" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => onOpenNotebookSubTab('flashcards')}
          className="inline-flex items-center gap-1.5 hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
        >
          <Layers className="w-3.5 h-3.5 opacity-75" />
          <span>البطاقات ({stats.masteredLevelCount}/{stats.totalLevelCards})</span>
        </button>
        <span className="text-slate-300 dark:text-stone-700 shrink-0" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => onOpenNotebookSubTab('quiz_bank')}
          className="inline-flex items-center gap-1.5 hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
        >
          <HelpCircle className="w-3.5 h-3.5 opacity-75" />
          <span>الأسئلة ({stats.qcmAnswered})</span>
        </button>
        <span className="text-slate-300 dark:text-stone-700 shrink-0" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={onOpenTeachers}
          className="inline-flex items-center gap-1.5 hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
        >
          <PlayCircle className="w-3.5 h-3.5 opacity-75" />
          <span>الأساتذة{stats.unwatchedCount > 0 ? ` (${stats.unwatchedCount})` : ''}</span>
        </button>
        <span className="text-slate-300 dark:text-stone-700 shrink-0" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => onOpenNotebookSubTab('weekly_report')}
          className="inline-flex items-center gap-1.5 hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
        >
          <BarChart3 className="w-3.5 h-3.5 opacity-75" />
          <span>تقريري</span>
        </button>
      </div>
    </section>
  );
});
