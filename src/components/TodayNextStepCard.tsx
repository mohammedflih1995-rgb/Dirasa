import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Brain,
  AlertTriangle,
  Target,
  Play,
  Layers,
  BookOpen,
} from 'lucide-react';
import type { AcademicYearType, StreamType } from '../types';
import { spacedRepetitionService } from '../utils/spacedRepetitionService';
import { readSavedMistakes, readUnitStats } from '../utils/studyProgressStore';
import { FLASHCARDS_DATA, type FlashcardItem } from '../data/flashcardsData';
import { getSubjectCoefficient } from '../utils/subjectCoefficients';

interface TodayNextStepCardProps {
  currentStream: StreamType;
  currentAcademicYear: AcademicYearType;
  onOpenRevisions: () => void;
  onOpenNotebookSubTab: (subTab: 'cheatsheets' | 'quiz_bank' | 'flashcards' | 'weekly_report') => void;
  onOpenTeachers: () => void;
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

export const TodayNextStepCard: React.FC<TodayNextStepCardProps> = React.memo(({
  currentStream,
  currentAcademicYear,
  onOpenRevisions,
  onOpenNotebookSubTab,
  onOpenTeachers,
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

    // Find weakest unit weighted by official subject coefficient
    const weakUnit = Object.values(unitStats)
      .filter((u) => u.attempts >= 2)
      .map((u) => {
        const accuracy = u.correct / u.attempts;
        const coef = getSubjectCoefficient(u.subject, currentAcademicYear, currentStream) || 1;
        const priority = (1 - accuracy) * (1 + coef * 0.15) * Math.log2(u.attempts + 1);
        return { ...u, accuracyPct: Math.round(accuracy * 100), coef, priority };
      })
      .filter((u) => u.accuracyPct < 65)
      .sort((a, b) => b.priority - a.priority)[0] || null;

    // Top mistake subject
    const subjectMistakeCounts = new Map<string, number>();
    for (const m of mistakes) {
      subjectMistakeCounts.set(m.subject, (subjectMistakeCounts.get(m.subject) || 0) + 1);
    }
    const topMistakeSubject = Array.from(subjectMistakeCounts.entries()).sort((a, b) => b[1] - a[1])[0] || null;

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
    };
  }, [currentStream, currentAcademicYear, tick]);

  const recommendation = useMemo<NextStepRecommendation>(() => {
    if (dueReviews > 0) {
      return {
        eyebrow: 'الخطوة المقترحة اليوم · أولوية عالية',
        title: `راجع ${dueReviews} ${dueReviews === 1 ? 'درساً مستحقاً' : 'دروس مستحقة'} للتثبيت`,
        reason: 'موعد التكرار المتباعد لهذه الدروس حان الآن للحفاظ على استقرارها في الذاكرة قبل النسيان.',
        ctaLabel: 'ابدأ مراجعات اليوم',
        accent: 'indigo',
        icon: 'brain',
        onAction: onOpenRevisions,
        secondaryLabel: 'فتح بنك التمارين',
        onSecondary: () => onOpenNotebookSubTab('quiz_bank'),
      };
    }

    if (stats.mistakesCount >= 2 && stats.topMistakeSubject) {
      const [subj, cnt] = stats.topMistakeSubject;
      return {
        eyebrow: 'الخطوة المقترحة اليوم · معالجة الأخطاء',
        title: `صحّح ${stats.mistakesCount} أخطاء محفوظة (أكثرها في ${subj})`,
        reason: `لديك ${cnt} أسئلة خاطئة مسجلة في ${subj}؛ إعادة حلها الآن ترفع دقّتك سريعاً قبل الامتحان.`,
        ctaLabel: 'مراجعة أخطائي الآن',
        accent: 'rose',
        icon: 'mistake',
        onAction: () => onOpenNotebookSubTab('quiz_bank'),
        secondaryLabel: 'عرض الملخصات',
        onSecondary: () => onOpenNotebookSubTab('cheatsheets'),
      };
    }

    if (stats.weakUnit) {
      return {
        eyebrow: 'الخطوة المقترحة اليوم · تقوية وحدة',
        title: `عزّز فهمك في: ${stats.weakUnit.unit}`,
        reason: `دقتك الحالية في هذه الوحدة من ${stats.weakUnit.subject} هي ${stats.weakUnit.accuracyPct}% (معامل ${stats.weakUnit.coef}).`,
        ctaLabel: 'تدريب موجّه على الأسئلة',
        accent: 'amber',
        icon: 'weak',
        onAction: () => onOpenNotebookSubTab('quiz_bank'),
        secondaryLabel: 'ملخصات المنهجية',
        onSecondary: () => onOpenNotebookSubTab('cheatsheets'),
      };
    }

    if (stats.unwatchedCount > 0) {
      return {
        eyebrow: 'الخطوة المقترحة اليوم · متابعة الشروحات',
        title: stats.firstUnwatchedTitle
          ? `أكمل مشاهدة: ${stats.firstUnwatchedTitle}`
          : `لديك ${stats.unwatchedCount} شروحات محفوظة بانتظار المشاهدة`,
        reason: 'أنت حفظت هذا الدرس في مكتبتك الخاصة؛ مشاهدته وتدوين ملاحظاته يُثبت الفهم بسرعة.',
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
        eyebrow: 'الخطوة المقترحة اليوم · تثبيت سريع',
        title: `أكمل دفعة جديدة من بطاقات الحفظ (${stats.masteredLevelCount}/${stats.totalLevelCards})`,
        reason: 'جلسة قصيرة من 10 بطاقات تساعدك على حفظ القوانين والتواريخ والمصطلحات بدون جهد كبير.',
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
      title: 'اطّلع على ملخصات منهجية الإجابة وحل وضعية نموذجية',
      reason: 'ابدأ بمراجعة منهجية المادة الأعلى معاملاً ثم اختبر نفسك في وضع الامتحان الرسمي بوقت وتنقيط.',
      ctaLabel: 'افتح الملخصات',
      accent: 'teal',
      icon: 'book',
      onAction: () => onOpenNotebookSubTab('cheatsheets'),
      secondaryLabel: 'بنك الأسئلة',
      onSecondary: () => onOpenNotebookSubTab('quiz_bank'),
    };
  }, [dueReviews, stats, onOpenRevisions, onOpenNotebookSubTab, onOpenTeachers]);

  const accentStyles = {
    indigo: {
      bar: 'border-r-4 border-r-indigo-600 dark:border-r-indigo-400',
      eyebrow: 'text-indigo-700 dark:text-indigo-300',
      iconBox: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300',
      cta: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    },
    rose: {
      bar: 'border-r-4 border-r-rose-600 dark:border-r-rose-400',
      eyebrow: 'text-rose-700 dark:text-rose-300',
      iconBox: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300',
      cta: 'bg-rose-600 hover:bg-rose-700 text-white',
    },
    amber: {
      bar: 'border-r-4 border-r-amber-500 dark:border-r-amber-400',
      eyebrow: 'text-amber-700 dark:text-amber-300',
      iconBox: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300',
      cta: 'bg-amber-600 hover:bg-amber-700 text-white',
    },
    teal: {
      bar: 'border-r-4 border-r-teal-600 dark:border-r-teal-400',
      eyebrow: 'text-teal-700 dark:text-teal-300',
      iconBox: 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300',
      cta: 'bg-teal-600 hover:bg-teal-700 text-white',
    },
    emerald: {
      bar: 'border-r-4 border-r-emerald-600 dark:border-r-emerald-400',
      eyebrow: 'text-emerald-700 dark:text-emerald-300',
      iconBox: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300',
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
      aria-label="متابعة اليوم والخطوة القادمة المقترحة"
      className={`mb-4 rounded-2xl border border-slate-200 dark:border-stone-800 ${accentStyles.bar} bg-white dark:bg-stone-900 p-4 sm:p-5`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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

      {/* Subtle numeric progress line (unboxed, clean typography) */}
      <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-stone-800 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-500 dark:text-stone-400 tabular-nums">
        <span>
          مراجعات مستحقة: <strong className="text-slate-800 dark:text-stone-100">{dueReviews}</strong>
        </span>
        <span>
          أخطاء محفوظة: <strong className="text-slate-800 dark:text-stone-100">{stats.mistakesCount}</strong>
        </span>
        <span>
          بطاقات متقَنة: <strong className="text-slate-800 dark:text-stone-100">{stats.masteredLevelCount}/{stats.totalLevelCards}</strong>
        </span>
        <span>
          ملخصات مكتملة: <strong className="text-slate-800 dark:text-stone-100">{stats.completedSheetsCount}</strong>
        </span>
        {stats.unwatchedCount > 0 && (
          <span>
            فيديوهات بانتظارك: <strong className="text-slate-800 dark:text-stone-100">{stats.unwatchedCount}</strong>
          </span>
        )}
      </div>
    </section>
  );
});
