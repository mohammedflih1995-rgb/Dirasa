import React, { useEffect, useState } from 'react';
import {
  Brain,
  BookOpen,
  HelpCircle,
  Layers,
  ChevronLeft,
  BarChart3,
} from 'lucide-react';
import { spacedRepetitionService } from '../utils/spacedRepetitionService';
import { AcademicYearType, StreamType } from '../types';
import { FLASHCARDS_DATA, FlashcardItem } from '../data/flashcardsData';

interface TodayTasksBarProps {
  currentStream: StreamType;
  currentAcademicYear: AcademicYearType;
  onOpenRevisions: () => void;
  onOpenNotebookSubTab: (subTab: 'cheatsheets' | 'quiz_bank' | 'flashcards' | 'weekly_report') => void;
}

function readJsonArrayLen(key: string): number {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

function readQcmSummary(): { answered: number; best: number } {
  try {
    const raw = localStorage.getItem('taleb_qcm_stats');
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      answered: Number(parsed?.totalAnswered) || 0,
      best: Number(parsed?.bestPercent) || 0,
    };
  } catch {
    return { answered: 0, best: 0 };
  }
}

export const TodayTasksBar: React.FC<TodayTasksBarProps> = React.memo(({
  currentStream,
  currentAcademicYear,
  onOpenRevisions,
  onOpenNotebookSubTab,
}) => {
  const [dueReviews, setDueReviews] = useState<number>(() => spacedRepetitionService.getDueItems().length);
  const [completedSheets, setCompletedSheets] = useState<number>(() => readJsonArrayLen('taleb_completed_cheatsheets'));
  const [qcm, setQcm] = useState<{ answered: number; best: number }>(() => readQcmSummary());
  const [masteredCards, setMasteredCards] = useState<number>(() => readJsonArrayLen('taleb_flashcards_mastered'));

  useEffect(() => {
    const unsub = spacedRepetitionService.subscribe(() => {
      setDueReviews(spacedRepetitionService.getDueItems().length);
    });
    const refresh = () => {
      setCompletedSheets(readJsonArrayLen('taleb_completed_cheatsheets'));
      setQcm(readQcmSummary());
      setMasteredCards(readJsonArrayLen('taleb_flashcards_mastered'));
    };
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      unsub();
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const customCards: FlashcardItem[] = (() => {
    try {
      const raw = localStorage.getItem('taleb_flashcards_custom');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();

  const totalLevelCards = [...FLASHCARDS_DATA, ...customCards].filter((card) => {
    if (!card.academicYears.includes(currentAcademicYear)) return false;
    if (currentAcademicYear === '4am_bem') return card.stream.includes('middle_school');
    return card.stream.includes(currentStream);
  }).length;

  return (
    <div
      className="mb-4 rounded-2xl border border-slate-200/80 dark:border-stone-800 bg-white/90 dark:bg-stone-900/90 p-3 shadow-xs"
      dir="rtl"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <button
          type="button"
          onClick={onOpenRevisions}
          className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/40 hover:border-indigo-400 transition text-right cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Brain className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold text-slate-800 dark:text-stone-100 truncate">
                مراجعات اليوم
              </div>
              <div className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                {dueReviews > 0 ? `${dueReviews} مستحقة الآن` : 'لا توجد متأخرات'}
              </div>
            </div>
          </div>
          <ChevronLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onOpenNotebookSubTab('cheatsheets')}
          className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/60 dark:border-teal-800/40 hover:border-teal-400 transition text-right cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold text-slate-800 dark:text-stone-100 truncate">
                الملخصات
              </div>
              <div className="text-[10px] font-bold text-teal-700 dark:text-teal-300">
                {completedSheets > 0 ? `${completedSheets} مكتمل` : 'ابدأ المراجعة'}
              </div>
            </div>
          </div>
          <ChevronLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onOpenNotebookSubTab('quiz_bank')}
          className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40 hover:border-emerald-400 transition text-right cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <HelpCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold text-slate-800 dark:text-stone-100 truncate">
                بنك QCM
              </div>
              <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                {qcm.answered > 0 ? `${qcm.answered} سؤال · أفضل ${qcm.best}%` : 'اختبر نفسك الآن'}
              </div>
            </div>
          </div>
          <ChevronLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onOpenNotebookSubTab('flashcards')}
          className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 hover:border-amber-400 transition text-right cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold text-slate-800 dark:text-stone-100 truncate">
                بطاقات الحفظ
              </div>
              <div className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                {masteredCards}/{totalLevelCards} بطاقة متقَنة
              </div>
            </div>
          </div>
          <ChevronLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onOpenNotebookSubTab('weekly_report')}
          className="col-span-2 lg:col-span-4 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50/90 dark:bg-stone-800/70 border border-slate-200/70 dark:border-stone-700/60 hover:border-indigo-400 transition text-right cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <BarChart3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span className="text-[11px] font-extrabold text-slate-700 dark:text-stone-200 truncate">
              عرض تقريري الأسبوعي لتقدمي في كل مادة والأخطاء المحفوظة
            </span>
          </div>
          <ChevronLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </button>
      </div>
    </div>
  );
});
